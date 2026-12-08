// AUTO-GENERATED from backend/data/menu.csv — do not edit by hand.
// Regenerate: python3 tools/kudu_build_menu_ts.py
// Baked in as a static module because Vercel deploys only frontend/.

export type Service = "dinein" | "pickup" | "carpickup" | "delivery";

export type Dish = {
  name: string;
  desc: string;
  image: string;
  veg: boolean;
  cal: number;
  popular: boolean;
  available: { dinein: boolean; pickup: boolean; carpickup: boolean; delivery: boolean };
  price: { dinein: number | null; pickup: number | null; carpickup: number | null; delivery: number | null };
};
export type Category = { name: string; items: Dish[] };

export const CURRENCY = "SAR";

export const MENU: Category[] = [
  {
    "name": "Sandwiches",
    "items": [
      {
        "name": "Chicken Burger Sandwich",
        "desc": "Chicken Burger Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748483717_KTYWz.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 21.0,
          "pickup": 21.0,
          "carpickup": 21.0,
          "delivery": 23.0
        }
      },
      {
        "name": "Chicken Wrap Plus Sandwich",
        "desc": "Chicken Wrap Plus Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1783517511283_v13aL.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 21.0,
          "pickup": 21.0,
          "carpickup": 21.0,
          "delivery": 26.0
        }
      },
      {
        "name": "Club Sandwich",
        "desc": "Club Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748511021_of4tW.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 26.0,
          "pickup": 26.0,
          "carpickup": 26.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Kudu Beef Sandwich",
        "desc": "Kudu Beef Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748503075_dwyOu.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Kudu Chicken Sandwich",
        "desc": "Kudu Chicken Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748494048_CQzhl.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 28.0
        }
      },
      {
        "name": "Kudu Spicy Chicken Sandwich",
        "desc": "Kudu Spicy Chicken Sandwich, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748214696_Fl4rE.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Lafino Chicken Sandwich",
        "desc": "Lafino Chicken Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748299953_5noIr.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 28.0
        }
      },
      {
        "name": "Lafino Philly Steak Sandwich",
        "desc": "Lafino Philly Steak Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770273058724_oBs9F.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Muraba'a Sandwich",
        "desc": "Muraba'a Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1780293027246_cJyYX.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Muthalatha Sandwich",
        "desc": "Muthalatha Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746806206_K8ftN.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Philly Steak Sandwich",
        "desc": "Philly Steak Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770273715667_KR2dg.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Quattro Chicken Sandwich",
        "desc": "Quattro Chicken Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748283757_u0qCq.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 28.0
        }
      },
      {
        "name": "Quattro Extra Spicy",
        "desc": "Quattro Extra Spicy, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1768199828472_DVsP9.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Quattro Non-Spicy Sandwich",
        "desc": "Quattro Non-Spicy Sandwich, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1768199818206_4VGjM.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 28.0
        }
      },
      {
        "name": "Smokey Sandwich",
        "desc": "Smokey Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770274238106_ugxbw.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 28.0,
          "pickup": 28.0,
          "carpickup": 28.0,
          "delivery": 31.0
        }
      },
      {
        "name": "Tortilla Kudu Sandwich",
        "desc": "Tortilla Kudu Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1768374858994_SDwcL.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 17.0
        }
      },
      {
        "name": "Tortilla KuduSandwich",
        "desc": "Tortilla KuduSandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1767253753760_vCJAg.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 15.0,
          "pickup": 15.0,
          "carpickup": 15.0,
          "delivery": null
        }
      }
    ]
  },
  {
    "name": "Combos",
    "items": [
      {
        "name": "Chicken Burger Combo",
        "desc": "Chicken Burger Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748334969_xf8JK.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 21.0,
          "pickup": 21.0,
          "carpickup": 21.0,
          "delivery": 29.0
        }
      },
      {
        "name": "Chicken Wrap Plus Combo",
        "desc": "Chicken Wrap Plus Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1783517246379_FR8Mj.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 21.0,
          "pickup": 21.0,
          "carpickup": 21.0,
          "delivery": 32.0
        }
      },
      {
        "name": "Club Sandwich Combo",
        "desc": "Club Sandwich Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778340346343_N5PU4.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 26.0,
          "pickup": 26.0,
          "carpickup": 26.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Grilled Chicken Combo",
        "desc": "Grilled Chicken Combo — served as a combo with a side and a drink, flame-grilled.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1713875471084_gWK3s.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 23.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Kudu Beef Combo",
        "desc": "Kudu Beef Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748343670_rnMuh.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Kudu Chicken Combo",
        "desc": "Kudu Chicken Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784092807955_Pme4y.jpg",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 34.0
        }
      },
      {
        "name": "Kudu Spicy Chicken Combo",
        "desc": "Kudu Spicy Chicken Combo — served as a combo with a side and a drink, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748204995_t6wWy.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Lafino Chicken Combo",
        "desc": "Lafino Chicken Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748292374_RJ0Fb.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 34.0
        }
      },
      {
        "name": "Lafino Philly Steak Combo",
        "desc": "Lafino Philly Steak Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770273450845_Z5Ixw.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Muraba'a Combo",
        "desc": "Muraba'a Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1780292973285_1uQJr.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Muthalatha Combo",
        "desc": "Muthalatha Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746731208_HSfQS.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Philly Steak Combo",
        "desc": "Philly Steak Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770273547206_vPFYA.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Quattro Chicken Combo",
        "desc": "Quattro Chicken Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784092835069_9WoXR.jpg",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 33.0
        }
      },
      {
        "name": "Quattro Extra Spicy Combo",
        "desc": "Quattro Extra Spicy Combo — served as a combo with a side and a drink, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1767875892155_3xire.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 25.0,
          "pickup": 25.0,
          "carpickup": 25.0,
          "delivery": 34.0
        }
      },
      {
        "name": "Quattro Non-Spicy Combo",
        "desc": "Quattro Non-Spicy Combo — served as a combo with a side and a drink, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1767875870048_mynyZ.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 33.0
        }
      },
      {
        "name": "Smokey Combo",
        "desc": "Smokey Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770274146953_Ai3eh.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 28.0,
          "pickup": 28.0,
          "carpickup": 28.0,
          "delivery": 36.0
        }
      },
      {
        "name": "Tortilla Kudu Combo",
        "desc": "Tortilla Kudu Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1768374841463_jGJLH.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 14.0,
          "pickup": 14.0,
          "carpickup": 14.0,
          "delivery": 23.0
        }
      }
    ]
  },
  {
    "name": "Khafayef",
    "items": [
      {
        "name": "Jalapeno Cheese Melt Combo",
        "desc": "Jalapeno Cheese Melt Combo — served as a combo with a side and a drink, with a spicy kick, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747349903_x7Ige.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 13.0,
          "pickup": 13.0,
          "carpickup": 13.0,
          "delivery": 23.0
        }
      },
      {
        "name": "Jalapeno Cheese Melt Sandwich",
        "desc": "Jalapeno Cheese Melt Sandwich, with a spicy kick, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747339776_k2UVq.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 8.0,
          "pickup": 8.0,
          "carpickup": 8.0,
          "delivery": null
        }
      },
      {
        "name": "Junior Burger",
        "desc": "Junior Burger.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770276121035_dhdRS.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": 6.0
        }
      },
      {
        "name": "Junior Burger Combo",
        "desc": "Junior Burger Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770276069570_ueOrA.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 10.0,
          "pickup": 10.0,
          "carpickup": 10.0,
          "delivery": 16.0
        }
      },
      {
        "name": "Kudulicious Chicken Combo",
        "desc": "Kudulicious Chicken Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747387289_GPeFj.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 14.0,
          "pickup": 14.0,
          "carpickup": 14.0,
          "delivery": 21.0
        }
      },
      {
        "name": "Kudulicious Chicken Sandwich",
        "desc": "Kudulicious Chicken Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747368624_YNUZ4.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 14.0,
          "pickup": 14.0,
          "carpickup": 14.0,
          "delivery": 15.0
        }
      },
      {
        "name": "Veggie Combo",
        "desc": "Veggie Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748093072_KMOeu.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 13.0,
          "pickup": 13.0,
          "carpickup": 13.0,
          "delivery": 21.0
        }
      },
      {
        "name": "Veggie Sandwich",
        "desc": "Veggie Sandwich.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748084048_sQ5Wl.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 14.0,
          "pickup": 14.0,
          "carpickup": 14.0,
          "delivery": 15.0
        }
      }
    ]
  },
  {
    "name": "Breakfast",
    "items": [
      {
        "name": "Cheese Omelet Combo",
        "desc": "Cheese Omelet Combo — served as a combo with a side and a drink, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748170274_nzXrt.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 17.0,
          "pickup": 17.0,
          "carpickup": 17.0,
          "delivery": 21.0
        }
      },
      {
        "name": "Cheese Omelet Combo Brown Bread",
        "desc": "Cheese Omelet Combo Brown Bread — served as a combo with a side and a drink, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/CHEESE-OMELET-BROWN-COMBO.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 18.0,
          "pickup": 17.0,
          "carpickup": 17.0,
          "delivery": null
        }
      },
      {
        "name": "Cheese Omelet Sandwich",
        "desc": "Cheese Omelet Sandwich — from the breakfast menu, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778339633393_fohVX.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 13.0,
          "pickup": 13.0,
          "carpickup": 13.0,
          "delivery": 18.0
        }
      },
      {
        "name": "Club Breakfast",
        "desc": "Club Breakfast — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748427817_IfwxB.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 26.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Club combo breakfast",
        "desc": "Club combo breakfast — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748003553_JvKua.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 30.0,
          "pickup": 30.0,
          "carpickup": 30.0,
          "delivery": null
        }
      },
      {
        "name": "Club combo breakfast (White toast)",
        "desc": "Club combo breakfast (White toast) — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747820402_AVLlp.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 31.0
        }
      },
      {
        "name": "Combo Egg and Hotdog Wrap",
        "desc": "Combo Egg and Hotdog Wrap — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748101162_bmxhP.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 15.0,
          "pickup": 15.0,
          "carpickup": 15.0,
          "delivery": null
        }
      },
      {
        "name": "Egg & Chicken Breakfast",
        "desc": "Egg & Chicken Breakfast — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778392712594_J1eDg.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 27.0,
          "pickup": 27.0,
          "carpickup": 27.0,
          "delivery": 31.0
        }
      },
      {
        "name": "Egg & Chicken Wrap",
        "desc": "Egg & Chicken Wrap — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770528817595_uXfC3.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 10.0,
          "pickup": 10.0,
          "carpickup": 10.0,
          "delivery": 13.0
        }
      },
      {
        "name": "Egg & Chicken Wrap Meal",
        "desc": "Egg & Chicken Wrap Meal — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778392439680_KCnZA.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 14.0,
          "pickup": 14.0,
          "carpickup": 14.0,
          "delivery": 17.0
        }
      },
      {
        "name": "Egg Wrap",
        "desc": "Egg Wrap — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1783413513883_42MsA.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": 8.0
        }
      },
      {
        "name": "Egg Wrap Combo",
        "desc": "Egg Wrap Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1783413543839_2IKGN.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 11.0,
          "pickup": 11.0,
          "carpickup": 11.0,
          "delivery": 13.0
        }
      },
      {
        "name": "Egg and Hotdog Wrap",
        "desc": "Egg and Hotdog Wrap — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770274002712_4mL9L.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 11.0,
          "pickup": 11.0,
          "carpickup": 11.0,
          "delivery": 18.0
        }
      },
      {
        "name": "Egg and Hotdog Wrap Sandwich",
        "desc": "Egg and Hotdog Wrap Sandwich — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747731699_2Es1c.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 14.0
        }
      },
      {
        "name": "Kudu Breakfast",
        "desc": "Kudu Breakfast — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778339651867_Kbq5G.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 26.0,
          "pickup": 26.0,
          "carpickup": 26.0,
          "delivery": 30.0
        }
      },
      {
        "name": "Maple Pancakes",
        "desc": "Maple Pancakes — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748448496_SlVgP.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 15.0,
          "pickup": 15.0,
          "carpickup": 15.0,
          "delivery": 18.0
        }
      },
      {
        "name": "Maple Waffles",
        "desc": "Maple Waffles — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748437062_0vf4T.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 12.0,
          "pickup": 12.0,
          "carpickup": 12.0,
          "delivery": 15.0
        }
      },
      {
        "name": "Nuttela Waffles",
        "desc": "Nuttela Waffles — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/WAFFLE-NUTELLA.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 16.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Nuttella Pancake",
        "desc": "Nuttella Pancake — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/PANCAKE-NUTELLA.png",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 19.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Steak & Eggs Breakfast",
        "desc": "Steak & Eggs Breakfast — from the breakfast menu.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778339665532_4BdqH.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 27.0,
          "pickup": 27.0,
          "carpickup": 27.0,
          "delivery": 31.0
        }
      }
    ]
  },
  {
    "name": "Kudu Fit",
    "items": [
      {
        "name": "Chicken Caesar Salad",
        "desc": "Chicken Caesar Salad — from the lighter Kudu Fit range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746414957_a1F6X.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 27.0
        }
      },
      {
        "name": "Diet Grilled Chicken Meal",
        "desc": "Diet Grilled Chicken Meal — from the lighter Kudu Fit range, flame-grilled.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748241009_VUn9v.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 31.0,
          "pickup": 31.0,
          "carpickup": 31.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Grilled Chicken Meal",
        "desc": "Grilled Chicken Meal — from the lighter Kudu Fit range, flame-grilled.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748474843_zGm2C.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 31.0,
          "pickup": 31.0,
          "carpickup": 31.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Kudu Chicken Salad",
        "desc": "Kudu Chicken Salad — from the lighter Kudu Fit range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748376610_fbC4Z.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 26.0
        }
      },
      {
        "name": "Kudu Salad",
        "desc": "Kudu Salad — from the lighter Kudu Fit range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748418189_EPhd2.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 17.0,
          "pickup": 17.0,
          "carpickup": 17.0,
          "delivery": 20.0
        }
      }
    ]
  },
  {
    "name": "Gathering",
    "items": [
      {
        "name": "Cheese Nacho Bucket",
        "desc": "Cheese Nacho Bucket — a sharing box made for a group, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746704515_6D85w.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 39.0,
          "pickup": 39.0,
          "carpickup": 39.0,
          "delivery": 43.0
        }
      },
      {
        "name": "Chicken Bite Bucket Combo",
        "desc": "Chicken Bite Bucket Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746485211_a5fD8.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 66.0,
          "pickup": 66.0,
          "carpickup": 66.0,
          "delivery": null
        }
      },
      {
        "name": "Chicken Bite Bucket Combo spicy",
        "desc": "Chicken Bite Bucket Combo spicy — served as a combo with a side and a drink, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746462222_HOqO8.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 66.0,
          "pickup": 66.0,
          "carpickup": 66.0,
          "delivery": null
        }
      },
      {
        "name": "Chicken Strips Bucket",
        "desc": "Chicken Strips Bucket — a sharing box made for a group.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746687598_0qtLU.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 45.0,
          "pickup": 45.0,
          "carpickup": 45.0,
          "delivery": 49.0
        }
      },
      {
        "name": "Chicken Strips Bucket Combo",
        "desc": "Chicken Strips Bucket Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746668720_Mkzmo.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 66.0,
          "pickup": 66.0,
          "carpickup": 66.0,
          "delivery": null
        }
      },
      {
        "name": "Chicken Wings Bucket",
        "desc": "Chicken Wings Bucket — a sharing box made for a group.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1733315559400_rhYmT.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 36.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Chicken Wings Bucket Combo",
        "desc": "Chicken Wings Bucket Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1733315588416_AVvhF.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 56.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "KUDU Burger Box",
        "desc": "KUDU Burger Box — a sharing box made for a group.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1765704090158_SKJvp.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 60.0,
          "pickup": 60.0,
          "carpickup": 60.0,
          "delivery": 70.0
        }
      },
      {
        "name": "KUDU Chicken Box",
        "desc": "KUDU Chicken Box — a sharing box made for a group.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746649988_JM2XZ.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 99.0,
          "pickup": 99.0,
          "carpickup": 99.0,
          "delivery": 107.0
        }
      }
    ]
  },
  {
    "name": "Kids Meal",
    "items": [
      {
        "name": "Kids Chicken Burger",
        "desc": "Kids Chicken Burger — a kids' portion with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784092863082_VyLBG.jpg",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 17.0,
          "pickup": 17.0,
          "carpickup": 17.0,
          "delivery": 17.0
        }
      },
      {
        "name": "Kids Chicken Nuggets",
        "desc": "Kids Chicken Nuggets — a kids' portion with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748195068_vsLqI.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 17.0,
          "pickup": 17.0,
          "carpickup": 17.0,
          "delivery": 17.0
        }
      },
      {
        "name": "Kids Chicken Strips",
        "desc": "Kids Chicken Strips — a kids' portion with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746444011_a2IGk.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 17.0,
          "pickup": 17.0,
          "carpickup": 17.0,
          "delivery": 17.0
        }
      }
    ]
  },
  {
    "name": "E-Gamers",
    "items": [
      {
        "name": "E-Gamers Muthalatha Bundle",
        "desc": "E-Gamers Muthalatha Bundle.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784526278202_BpsIy.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 32.0,
          "pickup": 32.0,
          "carpickup": 32.0,
          "delivery": 35.0
        }
      },
      {
        "name": "E-Gamers OG Burger Bundle",
        "desc": "E-Gamers OG Burger Bundle.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784526315348_JhYJI.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 28.0,
          "pickup": 28.0,
          "carpickup": 28.0,
          "delivery": 33.0
        }
      },
      {
        "name": "E-Gamers Wrap Bundle",
        "desc": "E-Gamers Wrap Bundle.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784526229805_HvzGe.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 29.0,
          "pickup": 29.0,
          "carpickup": 29.0,
          "delivery": 35.0
        }
      },
      {
        "name": "Heroes Chicken Burger Bundle",
        "desc": "Heroes Chicken Burger Bundle.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1757568699549_kFxNR.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 27.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      }
    ]
  },
  {
    "name": "Sides",
    "items": [
      {
        "name": "Cheese Fries",
        "desc": "Cheese Fries — a side to go with your order, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748232167_rmgAr.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 12.0,
          "pickup": 12.0,
          "carpickup": 12.0,
          "delivery": 14.0
        }
      },
      {
        "name": "Cheese Nachos",
        "desc": "Cheese Nachos — a side to go with your order, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748359570_pdhyl.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 12.0,
          "pickup": 12.0,
          "carpickup": 12.0,
          "delivery": 13.0
        }
      },
      {
        "name": "Chicken Bite Regular 6pcs",
        "desc": "Chicken Bite Regular 6pcs — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748034637_X99TX.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 13.0,
          "pickup": 13.0,
          "carpickup": 13.0,
          "delivery": 14.0
        }
      },
      {
        "name": "Chicken Bite Spicy 6pcs",
        "desc": "Chicken Bite Spicy 6pcs — a side to go with your order, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747979706_zpstd.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 13.0,
          "pickup": 13.0,
          "carpickup": 13.0,
          "delivery": 14.0
        }
      },
      {
        "name": "Chicken Nuggets",
        "desc": "Chicken Nuggets — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748410279_zw9TZ.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 13.0,
          "pickup": 13.0,
          "carpickup": 13.0,
          "delivery": 14.0
        }
      },
      {
        "name": "Chicken Strips Duo",
        "desc": "Chicken Strips Duo — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747419190_QjRq7.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 8.0,
          "pickup": 8.0,
          "carpickup": 8.0,
          "delivery": 10.0
        }
      },
      {
        "name": "Creamy Cheese Bites",
        "desc": "Creamy Cheese Bites — a side to go with your order, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777267817368_Jyqsr.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 12.0,
          "pickup": 12.0,
          "carpickup": 12.0,
          "delivery": null
        }
      },
      {
        "name": "Hash Brown",
        "desc": "Hash Brown — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748307467_2Mhik.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 4.0
        }
      },
      {
        "name": "KUDU Nachos Platter",
        "desc": "KUDU Nachos Platter — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770275524580_7hLoe.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 15.0,
          "pickup": 15.0,
          "carpickup": 15.0,
          "delivery": 17.0
        }
      },
      {
        "name": "Large Fries",
        "desc": "Large Fries — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748143645_6inMr.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 11.0
        }
      },
      {
        "name": "Large KUDU Nachos Platter",
        "desc": "Large KUDU Nachos Platter — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770275661891_tOLb0.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 24.0,
          "pickup": 24.0,
          "carpickup": 24.0,
          "delivery": 26.0
        }
      },
      {
        "name": "Medium Fries",
        "desc": "Medium Fries — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748392907_LziBw.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 8.0,
          "pickup": 8.0,
          "carpickup": 8.0,
          "delivery": null
        }
      },
      {
        "name": "Potato Crisps",
        "desc": "Potato Crisps — a side to go with your order.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748384039_d3Js4.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 8.0,
          "pickup": 8.0,
          "carpickup": 8.0,
          "delivery": 11.0
        }
      }
    ]
  },
  {
    "name": "Sauces",
    "items": [
      {
        "name": "1000 Island Sauce",
        "desc": "1000 Island Sauce — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747526787_I549r.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Burrito Dip",
        "desc": "Burrito Dip — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746816508_C0KeW.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Cheddar Cheese Sauce",
        "desc": "Cheddar Cheese Sauce — a dip to go alongside, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748049908_8ipkQ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 4.0,
          "pickup": 4.0,
          "carpickup": 4.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Guacamole",
        "desc": "Guacamole — a dip to go alongside.",
        "image": "",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": null
        }
      },
      {
        "name": "Italian Dressing",
        "desc": "Italian Dressing — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747970393_xrLwb.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 3.0
        }
      },
      {
        "name": "KUDU Dressing",
        "desc": "KUDU Dressing — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747438744_YEauc.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 4.0,
          "pickup": 4.0,
          "carpickup": 4.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Maple Syrup",
        "desc": "Maple Syrup — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747471167_5cGmC.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Sweet Dynamite Dip",
        "desc": "Sweet Dynamite Dip — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746824958_Cmtbl.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Tortilla Sauce",
        "desc": "Tortilla Sauce — a dip to go alongside.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747463093_HrNON.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 3.0
        }
      }
    ]
  },
  {
    "name": "Dessert",
    "items": [
      {
        "name": "Brownies Cheesecake",
        "desc": "Brownies Cheesecake — something sweet to finish, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747745859357_p2vqH.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 16.0,
          "pickup": 16.0,
          "carpickup": 16.0,
          "delivery": 18.0
        }
      },
      {
        "name": "Chocolate Chip Muffin",
        "desc": "Chocolate Chip Muffin — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748178275_CLbHJ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 6.0
        }
      },
      {
        "name": "Chocolate Muffin",
        "desc": "Chocolate Muffin — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748178275_CLbHJ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": null
        }
      },
      {
        "name": "Cone",
        "desc": "Cone — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1751279997205_HvG8Z.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 2.5,
          "pickup": 2.5,
          "carpickup": 2.5,
          "delivery": null
        }
      },
      {
        "name": "San Sebastian Cheesecake",
        "desc": "San Sebastian Cheesecake — something sweet to finish, with melted cheese.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746387636_VMujO.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 14.0,
          "pickup": 14.0,
          "carpickup": 14.0,
          "delivery": 16.0
        }
      },
      {
        "name": "Sundae Chocolate",
        "desc": "Sundae Chocolate — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1751279978588_qb2rO.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": null
        }
      },
      {
        "name": "Sundae Strawberry",
        "desc": "Sundae Strawberry — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1751279986804_FH6G0.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": null
        }
      },
      {
        "name": "Vanilla Muffin",
        "desc": "Vanilla Muffin — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748042634_t3oEi.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 5.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Waffle Cone Chocolate",
        "desc": "Waffle Cone Chocolate — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747870193_x0uSw.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 4.0,
          "pickup": 4.0,
          "carpickup": 4.0,
          "delivery": null
        }
      },
      {
        "name": "Waffle Cone Vanilla",
        "desc": "Waffle Cone Vanilla — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747862809_bO15F.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 4.0,
          "pickup": 4.0,
          "carpickup": 4.0,
          "delivery": null
        }
      }
    ]
  },
  {
    "name": "Ice Cream",
    "items": [
      {
        "name": "Sundae Passion Fruit",
        "desc": "Sundae Passion Fruit — something sweet to finish.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1770275450551_BkQuQ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": null
        }
      }
    ]
  },
  {
    "name": "Drinks",
    "items": [
      {
        "name": "7 Up",
        "desc": "7 Up — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747301403_bPKTc.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 7.0,
          "pickup": 7.0,
          "carpickup": 7.0,
          "delivery": null
        }
      },
      {
        "name": "7 Up Large",
        "desc": "7 Up Large — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1771435108527_t3J4G.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": null,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": null
        }
      },
      {
        "name": "Americano",
        "desc": "Americano — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777814531316_GdUIu.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 5.0
        }
      },
      {
        "name": "Apple Juice",
        "desc": "Apple Juice — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747745377406_47Rd2.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 8.0
        }
      },
      {
        "name": "Cafe Latte",
        "desc": "Cafe Latte — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778398958047_Yd9q7.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": null
        }
      },
      {
        "name": "Cappuccino",
        "desc": "Cappuccino — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778398854290_0vYEm.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 5.0
        }
      },
      {
        "name": "Coffee of the Day",
        "desc": "Coffee of the Day — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778398835913_aWmMe.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 7.0,
          "pickup": 7.0,
          "carpickup": 7.0,
          "delivery": null
        }
      },
      {
        "name": "Espresso",
        "desc": "Espresso — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777814562492_9IjTt.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 4.0,
          "pickup": 4.0,
          "carpickup": 4.0,
          "delivery": 4.0
        }
      },
      {
        "name": "Espresso Single",
        "desc": "Espresso Single — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778398869161_3UeAB.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": null
        }
      },
      {
        "name": "Hot Chocolate",
        "desc": "Hot Chocolate — a drink from our drinks range, with a spicy kick.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777814576046_zXWdy.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 5.0
        }
      },
      {
        "name": "Iced Americano",
        "desc": "Iced Americano — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747183915_qlp0Z.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 9.0
        }
      },
      {
        "name": "Iced Caramel Latte",
        "desc": "Iced Caramel Latte — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747192447_BjNDH.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 11.0
        }
      },
      {
        "name": "Iced Karkade",
        "desc": "Iced Karkade — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747746542936_2C7aZ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 11.0
        }
      },
      {
        "name": "Iced Latte",
        "desc": "Iced Latte — a drink from our drinks range.",
        "image": "",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": null,
          "pickup": 12.0,
          "carpickup": 12.0,
          "delivery": null
        }
      },
      {
        "name": "KUDU Passion",
        "desc": "KUDU Passion — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747745989312_1GFlE.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 11.0
        }
      },
      {
        "name": "Karak Tea",
        "desc": "Karak Tea — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777814592222_FcY9s.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 5.0
        }
      },
      {
        "name": "Latte",
        "desc": "Latte — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777814606532_b1zmM.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 5.0
        }
      },
      {
        "name": "Lipton Ice Tea Peach",
        "desc": "Lipton Ice Tea Peach — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747172354_w8BRQ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": 6.0
        }
      },
      {
        "name": "Lipton Ice Tea Red Fruits",
        "desc": "Lipton Ice Tea Red Fruits — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747164502_ssFZv.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": 6.0
        }
      },
      {
        "name": "Matcha latte",
        "desc": "Matcha latte — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1752567299676_Q500b.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": false,
          "carpickup": false,
          "delivery": false
        },
        "price": {
          "dinein": 9.0,
          "pickup": null,
          "carpickup": null,
          "delivery": null
        }
      },
      {
        "name": "Merinda Orange Large",
        "desc": "Merinda Orange Large — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1771435019447_5c6Ne.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": null,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": null
        }
      },
      {
        "name": "Mirinda Orange",
        "desc": "Mirinda Orange — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747291421_ecnPM.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 7.0,
          "pickup": 7.0,
          "carpickup": 7.0,
          "delivery": null
        }
      },
      {
        "name": "Mochaccino",
        "desc": "Mochaccino — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1777814618737_nKrNL.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 5.0,
          "pickup": 5.0,
          "carpickup": 5.0,
          "delivery": 5.0
        }
      },
      {
        "name": "Mountain Dew",
        "desc": "Mountain Dew — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747274954_i9TZI.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 7.0,
          "pickup": 7.0,
          "carpickup": 7.0,
          "delivery": null
        }
      },
      {
        "name": "Mountain Dew Large",
        "desc": "Mountain Dew Large — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1771435045009_9rpzB.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": null,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": null
        }
      },
      {
        "name": "Orange Juice",
        "desc": "Orange Juice — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747748265688_hZqpA.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 8.0
        }
      },
      {
        "name": "Pepsi",
        "desc": "Pepsi — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747310950_XNKoN.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 7.0,
          "pickup": 7.0,
          "carpickup": 7.0,
          "delivery": null
        }
      },
      {
        "name": "Pepsi Large",
        "desc": "Pepsi Large — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1771435140087_QZepB.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": null,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": null
        }
      },
      {
        "name": "Pepsi Max Zero Sugar Large",
        "desc": "Pepsi Max Zero Sugar Large — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1771435078734_8DObw.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": null,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": null
        }
      },
      {
        "name": "Pepsi Zero",
        "desc": "Pepsi Zero — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747283851_lZv4n.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 7.0,
          "pickup": 7.0,
          "carpickup": 7.0,
          "delivery": null
        }
      },
      {
        "name": "Sunset Punch",
        "desc": "Sunset Punch — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1776662415671_gy9zu.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 9.0,
          "pickup": 9.0,
          "carpickup": 9.0,
          "delivery": 11.0
        }
      },
      {
        "name": "Tea",
        "desc": "Tea — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1778398982026_O1qKc.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 4.0,
          "pickup": 4.0,
          "carpickup": 4.0,
          "delivery": 3.0
        }
      },
      {
        "name": "Water",
        "desc": "Water — a drink from our drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747202162_tLYO6.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 3.0,
          "pickup": 3.0,
          "carpickup": 3.0,
          "delivery": 2.0
        }
      }
    ]
  },
  {
    "name": "Cold Drinks",
    "items": [
      {
        "name": "7 Up Can",
        "desc": "7 Up Can — a drink from our cold drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747244990_iqctT.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": 6.0,
          "pickup": 6.0,
          "carpickup": 6.0,
          "delivery": 6.0
        }
      },
      {
        "name": "Merinda Orange Can",
        "desc": "Merinda Orange Can — a drink from our cold drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747234740_LZ0Jj.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 6.0
        }
      },
      {
        "name": "Mountain Dew Can",
        "desc": "Mountain Dew Can — a drink from our cold drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747214465_xZEhN.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 6.0
        }
      },
      {
        "name": "Pepsi Can",
        "desc": "Pepsi Can — a drink from our cold drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747257174_J8saU.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 6.0
        }
      },
      {
        "name": "Pepsi Night Edition",
        "desc": "Pepsi Night Edition — a drink from our cold drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1783338850116_1pyLZ.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 6.0
        }
      },
      {
        "name": "Pepsi Zero Can",
        "desc": "Pepsi Zero Can — a drink from our cold drinks range.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1747747224469_kJIgu.webp",
        "veg": true,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 6.0
        }
      }
    ]
  },
  {
    "name": "Special Offers",
    "items": [
      {
        "name": "2 Muraba'a Medium Combo",
        "desc": "2 Muraba'a Medium Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1781156460576_OO1Eg.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 59.0
        }
      },
      {
        "name": "2 Muthalatha Medium Combo",
        "desc": "2 Muthalatha Medium Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1781156441862_whTrs.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 59.0
        }
      },
      {
        "name": "Chicken Wrap Plus large Combo + 6 Nuggets",
        "desc": "Chicken Wrap Plus large Combo + 6 Nuggets — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784486604268_WXO8E.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 29.0
        }
      },
      {
        "name": "Lrg Nacho Platter & 2 Sunset",
        "desc": "Lrg Nacho Platter & 2 Sunset.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1781156479743_QS6uW.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 45.0
        }
      },
      {
        "name": "Nachos & Karkade Combo",
        "desc": "Nachos & Karkade Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1784029700242_flMzX.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 19.0,
          "pickup": 19.0,
          "carpickup": 19.0,
          "delivery": null
        }
      },
      {
        "name": "Regular Americano",
        "desc": "Regular Americano.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1775564575572_R99V2.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": true,
          "pickup": true,
          "carpickup": true,
          "delivery": false
        },
        "price": {
          "dinein": 1.0,
          "pickup": 1.0,
          "carpickup": 1.0,
          "delivery": null
        }
      },
      {
        "name": "Tortilla Combo w/ 4 Nuggets",
        "desc": "Tortilla Combo w/ 4 Nuggets — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1769424378847_K3pu7.webp",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": false,
          "carpickup": false,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": null,
          "carpickup": null,
          "delivery": 25.0
        }
      }
    ]
  },
  {
    "name": "Combo Offer",
    "items": [
      {
        "name": "Philly Chicken Combo",
        "desc": "Philly Chicken Combo — served as a combo with a side and a drink.",
        "image": "https://d15pngy0ricipl.cloudfront.net/1677660675782.png",
        "veg": false,
        "cal": 0,
        "popular": false,
        "available": {
          "dinein": false,
          "pickup": true,
          "carpickup": true,
          "delivery": true
        },
        "price": {
          "dinein": null,
          "pickup": 19.0,
          "carpickup": 19.0,
          "delivery": 19.0
        }
      }
    ]
  }
];
