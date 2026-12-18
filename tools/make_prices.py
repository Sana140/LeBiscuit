#!/usr/bin/env python3
"""
Génère les deux fichiers de prix à partir de products/products.json :
  products/prices-old.json  -> prix actuels (ceux du site)
  products/prices-new.json  -> prix actuels + INCREASE

Format : { "<numéro>": prix_en_millimes, ... }
Usage : python3 tools/make_prices.py   (à relancer après export_products.py)
"""
import json
from pathlib import Path

INCREASE = 1500  # +1,500 DT, en millimes

ROOT = Path(__file__).resolve().parent.parent
products = json.loads((ROOT / "products" / "products.json").read_text("utf-8"))["products"]
old = {p["code"]: p["price"] for p in products if not p.get("retire")}
new = {code: price + INCREASE for code, price in old.items()}

for name, data in (("prices-old.json", old), ("prices-new.json", new)):
    (ROOT / "products" / name).write_text(json.dumps(data, indent=1), "utf-8")
    print(f"{name} : {len(data)} prix")
