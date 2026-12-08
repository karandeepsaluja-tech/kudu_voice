#!/usr/bin/env python3
"""Turn Kudu's live item export into Galadari's menu.csv schema.

WHY THIS SHAPE: the Galadari agent reads a 17-column menu.csv. Producing exactly
that means agent.py, order.py, menu_rag.py and the whole cart/confirm flow work
unchanged -- only the data and the frontend need touching.

CHANNEL: we are pitching DRIVE-THRU. Kudu's export has no drive-thru channel;
it has delivery / curbside / pickup / dinein. Drive-thru is commercially a
collect-in-person channel, so we price off PICKUP (falling back to CURBSIDE,
then DINEIN). We deliberately exclude DELIVERY, whose prices run ~5 higher --
quoting those at a drive-thru window would be wrong on every item.

DEDUP: the export is denormalised one row per (item x channel), so 1043 rows
collapse to ~163 unique names. Within a channel the same itemId can still carry
two prices (a price change caught mid-export), so we take the MODAL price and
report every case we had to arbitrate.

AUTHORED vs LEFT BLANK -- the important distinction:
  authored  dish_description, embedding_text, tags, ingredients, is_veg,
            spice_level, meal_time, min_num_people_serves
            (derivable from the item name with reasonable confidence)
  BLANK     allergens_present, total_calorie, total_protein
            Kudu supplied none of these. Inventing an allergen list is a safety
            issue and invented nutrition is misleading, so they stay empty and
            the system prompt tells the agent to say it cannot confirm them.
"""
from __future__ import annotations

import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

SRC = Path("kudu-prod-items-live-data.json")
OUT = Path("menu.csv")

CHANNEL_PREFERENCE = ["pickup", "curbside", "dinein"]  # delivery deliberately excluded

GALADARI_COLUMNS = [
    "dish_name", "dish_description", "tags", "price", "dish_type", "ingredients",
    "total_calorie", "total_protein", "is_veg", "allergens_present", "spice_level",
    "meal_time", "popularity_category", "embedding_text", "tags_sentiment",
    "base_combo_pairing", "min_num_people_serves",
]

# --- vocabulary for deriving fields from the item name ----------------------
MEAT = ["chicken", "beef", "burger", "steak", "philly", "zinger", "nugget", "strip",
        "patty", "shawarma", "meat", "bacon", "pepperoni", "tuna", "fish", "shrimp",
        "seafood", "grill", "kofta", "mutton", "lamb"]
VEG_STRONG = ["veggie", "vegetable", "falafel", "cheese melt", "halloumi", "corn",
              "fries", "potato", "salad", "juice", "water", "tea", "coffee", "soda",
              "cola", "pepsi", "sprite", "mirinda", "ice cream", "cake", "brownie",
              "cookie", "muffin", "pie", "sundae", "shake", "smoothie", "mojito",
              "lemonade", "hash brown", "mushroom", "onion ring"]
HOT = ["spicy", "jalapeno", "hot ", "chilli", "chili", "buffalo", "fiery", "flamin",
       "peri", "harissa", "sriracha"]
MILD_SWEET = ["ice cream", "cake", "dessert", "sundae", "shake", "juice", "cookie",
              "brownie", "muffin", "pie", "chocolate", "vanilla", "strawberry"]

CATEGORY_MEALTIME = {
    "Breakfast": ["breakfast"],
    "Hot drinks": ["breakfast", "anytime"],
    "Cold Drinks": ["anytime"],
    "Drinks": ["anytime"],
    "Dessert": ["anytime"],
    "Ice Cream": ["anytime"],
    "Kids Meal": ["lunch", "dinner"],
    "Gathering": ["lunch", "dinner"],
    "Sandwiches": ["lunch", "dinner"],
    "Combos": ["lunch", "dinner"],
    "Sides": ["anytime"],
    "Sauces": ["anytime"],
}

# category name -> cleaned display category (fixes the case-duplicate and blanks)
CATEGORY_FIX = {"Cold drinks": "Cold Drinks", "": "Sides", None: "Sides"}


def norm_ws(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").strip())


def is_veg(name: str, cat: str) -> bool:
    n = name.lower()
    if any(w in n for w in MEAT):
        return False
    if any(w in n for w in VEG_STRONG):
        return True
    # drinks, sauces and desserts are vegetarian by default; food is not assumed
    return cat in {"Drinks", "Cold Drinks", "Hot drinks", "Dessert", "Ice Cream", "Sauces"}


def spice(name: str, cat: str) -> str:
    n = name.lower()
    if any(w in n for w in HOT):
        return "Hot"
    if any(w in n for w in MILD_SWEET) or cat in {"Dessert", "Ice Cream", "Drinks",
                                                  "Cold Drinks", "Hot drinks"}:
        return "None"
    return "Mild"


def serves(name: str, cat: str) -> int:
    n = name.lower()
    if cat == "Gathering" or any(w in n for w in ["family", "party", "bucket", "box",
                                                  "sharing", "platter", "feast"]):
        return 4
    if "duo" in n or "double" in n:
        return 2
    return 1


def descriptor(name: str, cat: str, price: float) -> str:
    """One appetising line, built from what the name actually tells us."""
    n = name.lower()
    bits = []
    if any(w in n for w in HOT):
        bits.append("with a spicy kick")
    if "cheese" in n:
        bits.append("with melted cheese")
    if "crispy" in n or "crunch" in n:
        bits.append("crispy-fried")
    if "grill" in n:
        bits.append("flame-grilled")
    if "bbq" in n or "barbecue" in n:
        bits.append("in smoky BBQ sauce")
    if "ranch" in n:
        bits.append("with ranch")

    if "combo" in n or cat in {"Combos", "Combo Offer"}:
        base = f"{name} — served as a combo with a side and a drink"
    elif cat == "Kids Meal":
        base = f"{name} — a kids' portion with a side and a drink"
    elif cat == "Gathering":
        base = f"{name} — a sharing box made for a group"
    elif cat in {"Drinks", "Cold Drinks", "Hot drinks"}:
        base = f"{name} — a drink from our {cat.lower()} range"
    elif cat == "Dessert" or cat == "Ice Cream":
        base = f"{name} — something sweet to finish"
    elif cat == "Sauces":
        base = f"{name} — a dip to go alongside"
    elif cat == "Sides":
        base = f"{name} — a side to go with your order"
    elif cat == "Breakfast":
        base = f"{name} — from the breakfast menu"
    elif cat == "Kudu Fit":
        base = f"{name} — from the lighter Kudu Fit range"
    else:
        base = name

    return base + ((", " + ", ".join(bits[:2])) if bits else "") + "."


def embedding_text(name: str, cat: str, ar: str, veg: bool, sp: str) -> str:
    """The routing surface. Deliberately packed with the words a CUSTOMER says --
    'burger' for a sandwich, 'coke' for a cola, 'spicy' for anything hot -- because
    similarity is matched against the guest's sentence, not the menu's wording."""
    n = name.lower()
    words = [name, cat]
    if ar:
        words.append(ar)  # Arabic name: guests may order in Arabic

    if "sandwich" in n or "burger" in n:
        words += ["burger", "sandwich", "bun", "something in a bun", "handheld"]
    if "combo" in n or cat in {"Combos", "Combo Offer"}:
        words += ["combo", "meal", "meal deal", "with fries and a drink", "full meal"]
    if "chicken" in n:
        words += ["chicken", "poultry", "chicken burger", "chicken sandwich"]
    if "beef" in n or "steak" in n or "philly" in n:
        words += ["beef", "steak", "red meat", "beef burger"]
    if "fish" in n or "shrimp" in n or "tuna" in n or "seafood" in n:
        words += ["fish", "seafood", "prawns", "shrimp"]
    if any(w in n for w in HOT):
        words += ["spicy", "hot", "with heat", "something spicy", "fiery"]
    if "cheese" in n:
        words += ["cheesy", "cheese", "melted cheese"]
    if "fries" in n or "potato" in n:
        words += ["fries", "chips", "potato", "side of fries"]
    if cat in {"Drinks", "Cold Drinks", "Hot drinks"}:
        words += ["drink", "beverage", "something to drink", "thirsty"]
    if "coffee" in n or "latte" in n or "cappuccino" in n:
        words += ["coffee", "hot coffee", "caffeine"]
    if "tea" in n:
        words += ["tea", "hot tea"]
    if "juice" in n:
        words += ["juice", "fresh juice", "fruit drink"]
    if any(w in n for w in ["cola", "pepsi", "sprite", "mirinda", "7up", "soda"]):
        words += ["soft drink", "fizzy drink", "soda", "coke"]
    if cat in {"Dessert", "Ice Cream"}:
        words += ["dessert", "sweet", "something sweet", "pudding", "afters"]
    if cat == "Breakfast":
        words += ["breakfast", "morning", "early", "brekkie"]
    if cat == "Kids Meal":
        words += ["kids meal", "for my child", "children", "kids portion", "for a kid"]
    if cat == "Gathering":
        words += ["for a group", "sharing", "family", "for four", "party", "feeding a crowd"]
    if cat == "Kudu Fit":
        words += ["healthy", "lighter", "low calorie", "fit", "something light"]
    if cat == "Sauces":
        words += ["sauce", "dip", "dipping sauce", "extra sauce"]
    if veg:
        words += ["vegetarian", "veg", "no meat", "meat free"]
    if sp == "Hot":
        words += ["extra hot", "very spicy"]

    seen, out = set(), []
    for w in words:
        k = w.lower()
        if k not in seen:
            seen.add(k)
            out.append(w)
    return ". ".join(out) + "."


def tags(name: str, cat: str, veg: bool, sp: str) -> list[str]:
    t = [cat.lower()]
    n = name.lower()
    for w in ["chicken", "beef", "cheese", "combo", "sandwich", "fries", "spicy"]:
        if w in n:
            t.append(w)
    t.append("vegetarian" if veg else "non-veg")
    if sp == "Hot":
        t.append("spicy")
    return list(dict.fromkeys(t))[:6]


def ingredients(name: str, cat: str) -> list[str]:
    """Only what the NAME states outright. No guessing at recipes -- an invented
    ingredient list is an allergen claim by another route."""
    n = name.lower()
    found = [w for w in ["chicken", "beef", "cheese", "jalapeno", "lettuce", "tomato",
                         "onion", "bacon", "egg", "potato", "rice", "mushroom", "fish",
                         "shrimp", "chocolate", "vanilla", "strawberry", "coffee", "tea"]
             if w in n]
    return found


def main() -> int:
    rows = json.loads(SRC.read_text(encoding="utf-8"))
    print(f"source rows: {len(rows)}")

    # --- pick the drive-thru-appropriate channel per item --------------------
    by_channel: dict[str, list] = defaultdict(list)
    for r in rows:
        by_channel[(r.get("servicesAvailable") or "").strip().lower()].append(r)
    print("channels:", {k: len(v) for k, v in by_channel.items()})

    chosen: dict[str, list] = {}
    used_channel = Counter()
    for ch in CHANNEL_PREFERENCE:
        for r in by_channel.get(ch, []):
            key = norm_ws(r.get("nameEnglish"))
            if not key:
                continue
            chosen.setdefault(key, []).append(r)
            if len(chosen[key]) == 1:
                used_channel[ch] += 1

    print(f"unique items after channel filter: {len(chosen)}")
    print("first-seen channel:", dict(used_channel))

    # --- resolve price conflicts within the chosen rows ----------------------
    arbitrated = []
    out_rows = []
    for name, group in sorted(chosen.items()):
        prices = [float(g["price"]) for g in group if g.get("price") not in (None, "")]
        if not prices:
            continue
        counts = Counter(prices)
        price = counts.most_common(1)[0][0]
        if len(counts) > 1:
            arbitrated.append((name, sorted(counts.items())))

        cats = [(g.get("categoryDetails") or {}).get("titleEnglish") for g in group]
        cat = Counter(c for c in cats if c).most_common(1)
        cat = cat[0][0] if cat else ""
        cat = CATEGORY_FIX.get(cat, cat) or "Sides"

        ar = norm_ws(group[0].get("nameArabic"))
        veg = is_veg(name, cat)
        sp = spice(name, cat)

        out_rows.append({
            "dish_name": name,
            "dish_description": descriptor(name, cat, price),
            "tags": str(tags(name, cat, veg, sp)),
            "price": f"{price:g}",
            "dish_type": cat.upper(),
            "ingredients": str(ingredients(name, cat)),
            "total_calorie": "",       # Kudu supplied none -- never invented
            "total_protein": "",       # ditto
            "is_veg": "True" if veg else "False",
            "allergens_present": "[]",  # ditto: an invented allergen list is unsafe
            "spice_level": sp,
            "meal_time": str(CATEGORY_MEALTIME.get(cat, ["anytime"])),
            "popularity_category": "regular",
            "embedding_text": embedding_text(name, cat, ar, veg, sp),
            "tags_sentiment": "",
            "base_combo_pairing": "NA",
            "min_num_people_serves": serves(name, cat),
        })

    with OUT.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=GALADARI_COLUMNS)
        w.writeheader()
        w.writerows(out_rows)

    print(f"\nwrote {OUT}  ({len(out_rows)} dishes, {len(GALADARI_COLUMNS)} columns)")
    cats = Counter(r["dish_type"] for r in out_rows)
    print("categories:", dict(cats.most_common()))
    print(f"vegetarian: {sum(1 for r in out_rows if r['is_veg'] == 'True')}/{len(out_rows)}")
    ps = [float(r["price"]) for r in out_rows]
    print(f"price range: {min(ps):g} - {max(ps):g}")
    if arbitrated:
        print(f"\nprice conflicts arbitrated (took the modal price): {len(arbitrated)}")
        for n, c in arbitrated[:8]:
            print(f"   {n[:40]:40} {c}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())