#!/usr/bin/env python3
"""Generate frontend/app/menu.ts from backend/data/menu.csv.

The frontend ships standalone (Vercel deploys only frontend/), so the menu is a
static module rather than a fetch. Re-run whenever menu.csv changes.
"""
from __future__ import annotations
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "backend" / "data" / "menu.csv"
OUT = ROOT / "frontend" / "app" / "menu.ts"

# Order the grid the way a drive-thru guest scans it: mains, then extras.
ORDER = ["SANDWICHES", "COMBOS", "KHAFAYEF", "BREAKFAST", "KUDU FIT", "GATHERING",
         "KIDS MEAL", "E-GAMERS", "SIDES", "SAUCES", "DESSERT", "ICE CREAM",
         "DRINKS", "COLD DRINKS", "HOT DRINKS", "SPECIAL OFFERS", "COMBO OFFER"]

def title(c: str) -> str:
    return {"KUDU FIT": "Kudu Fit", "E-GAMERS": "E-Gamers"}.get(c, c.title())

SERVICES = ("dinein", "pickup", "carpickup", "delivery")


def _available(r: dict, service: str) -> bool:
    return (r.get(f"available_{service}") or "").strip().lower() == "true"


def _price(r: dict, service: str) -> float | None:
    """This service's price, or None when the dish isn't carried on it.

    Never fall back to another service's price: the CSV is three independent
    menus and 86 of the 163 dishes are genuinely priced differently.
    """
    if not _available(r, service):
        return None
    return float(r[f"price_{service}"])


def main() -> int:
    rows = list(csv.DictReader(SRC.open(encoding="utf-8")))
    groups: dict[str, list] = {}
    for r in rows:
        groups.setdefault(r["dish_type"], []).append({
            "name": r["dish_name"],
            "desc": r["dish_description"],
            # Absolute CloudFront URL from Kudu's export, or "" for the two dishes
            # that have none. The card falls back to its placeholder on "" and on
            # any load failure, so a rotted URL can never show a broken-image icon.
            "image": (r.get("image_url") or "").strip(),
            "veg": r["is_veg"] == "True",
            "cal": 0,                       # Kudu supplied none; never invented
            "popular": False,
            # Availability is a per-dish flag rather than three separate arrays,
            # mirroring how the backend reads the one file as three menus.
            "available": {s: _available(r, s) for s in SERVICES},
            "price": {s: _price(r, s) for s in SERVICES},
        })
    seen = [c for c in ORDER if c in groups] + [c for c in groups if c not in ORDER]
    payload = [{"name": title(c), "items": sorted(groups[c], key=lambda d: d["name"])}
               for c in seen]

    OUT.write_text(
        "// AUTO-GENERATED from backend/data/menu.csv — do not edit by hand.\n"
        "// Regenerate: python3 tools/kudu_build_menu_ts.py\n"
        "// Baked in as a static module because Vercel deploys only frontend/.\n\n"
        "export type Service = \"dinein\" | \"pickup\" | \"carpickup\" | \"delivery\";\n\n"
        "export type Dish = {\n  name: string;\n  desc: string;\n  image: string;\n"
        "  veg: boolean;\n  cal: number;\n  popular: boolean;\n"
        "  available: { dinein: boolean; pickup: boolean; carpickup: boolean; delivery: boolean };\n"
        "  price: { dinein: number | null; pickup: number | null; carpickup: number | null; delivery: number | null };\n};\n"
        "export type Category = { name: string; items: Dish[] };\n\n"
        'export const CURRENCY = "SAR";\n\n'
        f"export const MENU: Category[] = {json.dumps(payload, indent=2, ensure_ascii=False)};\n",
        encoding="utf-8")
    n = sum(len(g["items"]) for g in payload)
    print(f"wrote {OUT.name}  ({len(payload)} categories, {n} dishes)")
    for g in payload: print(f"   {g['name']}: {len(g['items'])}")
    for s in SERVICES:
        avail = sum(1 for g in payload for d in g["items"] if d["available"][s])
        cats = sum(1 for g in payload if any(d["available"][s] for d in g["items"]))
        print(f"   available[{s}]: {avail} dishes in {cats} non-empty categories")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())