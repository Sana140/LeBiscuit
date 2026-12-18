#!/usr/bin/env python3
"""
Export du catalogue Le Biscuit vers le dossier products/.

Source : API publique WooCommerce Store de https://boutique.lebiscuit.tn
Sortie :
  products/products.json        -> liste des produits avec leur numéro (code-barres)
  products/images/<code>.jpg    -> vignette 300x300 de chaque produit

Les numéros sont STABLES : si products/products.json existe déjà, chaque
produit garde son numéro (clé = id WooCommerce). Les nouveaux produits
reçoivent le numéro libre suivant. Un produit disparu du site garde sa ligne
(marqué "retire": true) pour ne jamais réattribuer son numéro.

Usage :  python3 tools/export_products.py
Dépendance : Pillow (pip install pillow)
"""
import html
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image

API = "https://boutique.lebiscuit.tn/wp-json/wc/store/v1/products?per_page=100&page={page}"
ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "products" / "products.json"
OUT_IMG = ROOT / "products" / "images"
IMG_SIZE = 300


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "biscuit-export/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def fetch_all():
    items, page = [], 1
    while True:
        batch = json.loads(fetch(API.format(page=page)))
        if not batch:
            break
        items += batch
        if len(batch) < 100:
            break
        page += 1
    return items


def clean(text):
    """Retire les balises HTML et décode les entités (&rsquo; ...)."""
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\[/?vc_[^\]]*\]", " ", text)  # shortcodes WPBakery [vc_row]...
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def parse_unit(price_html):
    """
    Lit l'unité affichée par le site ("/ 100g", "/ kg", "/ pièce", "/ Coffret"...).
    Renvoie (mode, ref_grammes, libellé) :
      - "/ 100g" ou "/ kg"  -> vendu au poids, prix pour 100 g ou 1000 g
      - "/ 250g", "/ 400g"  -> paquet de poids fixe, vendu à l'unité
      - autre               -> vendu à l'unité
    """
    m = re.search(r'class="uom">([^<]*)<', price_html or "")
    label = clean(m.group(1)).lstrip("/").strip() if m else "pièce"
    g = re.fullmatch(r"(\d+)\s*g", label, re.I)
    if re.fullmatch(r"kg", label, re.I):
        return "weight", 1000, "kg"
    if g and int(g.group(1)) == 100:
        return "weight", 100, "100 g"
    if g:
        return "unit", None, f"{g.group(1)} g"
    return "unit", None, label.lower()


def to_millimes(prices):
    """Prix WooCommerce (entier en unité mineure) -> millimes (entier)."""
    raw = prices.get("price") or "0"
    minor = int(prices.get("currency_minor_unit", 3))
    return int(raw) * 10 ** (3 - minor)


def save_image(url, dest):
    img = Image.open(io.BytesIO(fetch(url))).convert("RGBA")
    bg = Image.new("RGBA", img.size, (255, 255, 255, 255))
    bg.alpha_composite(img)
    out = bg.convert("RGB")
    out.thumbnail((IMG_SIZE, IMG_SIZE))
    out.save(dest, "JPEG", quality=82, optimize=True, progressive=True)


def main():
    old = {}
    if OUT_JSON.exists():
        for p in json.loads(OUT_JSON.read_text("utf-8"))["products"]:
            old[p["wc_id"]] = p
    next_code = max([int(p["code"]) for p in old.values()] or [0]) + 1

    items = sorted(fetch_all(), key=lambda p: p["id"])  # ordre stable
    seen, products = set(), []
    for it in items:
        wc_id = it["id"]
        seen.add(wc_id)
        if wc_id in old:
            code = old[wc_id]["code"]
        else:
            code = str(next_code)
            next_code += 1
        mode, ref_g, unit_label = parse_unit(it.get("price_html"))
        img_file = None
        if it.get("images"):
            img = it["images"][0]
            img_file = f"images/{code}.jpg"
            try:
                save_image(img.get("thumbnail") or img["src"], OUT_IMG / f"{code}.jpg")
            except Exception as e:  # image manquante : on continue
                print(f"  ! image {code} : {e}", file=sys.stderr)
                img_file = None
        products.append({
            "code": code,
            "wc_id": wc_id,
            "name": clean(it["name"]),
            "category": ", ".join(clean(c["name"]) for c in it.get("categories", [])),
            "description": clean(it.get("short_description") or it.get("description")),
            "price": to_millimes(it["prices"]),   # millimes (pour ref_g grammes si au poids)
            "mode": mode,                          # "unit" | "weight"
            "ref_g": ref_g,                        # 100 ou 1000 si mode = weight
            "unit_label": unit_label,
            "image": img_file,
            "url": it.get("permalink"),
        })
        print(f"{code:>4}  {products[-1]['name']}")

    for wc_id, p in old.items():  # produits retirés du site : on garde le numéro
        if wc_id not in seen:
            products.append({**p, "retire": True})

    products.sort(key=lambda p: int(p["code"]))
    OUT_JSON.write_text(json.dumps({
        "source": "https://boutique.lebiscuit.tn/nos-produits/",
        "currency": "DT (prix en millimes)",
        "products": products,
    }, ensure_ascii=False, indent=1), "utf-8")
    print(f"\n{len(products)} produits -> {OUT_JSON}")
    print("Pensez à relancer tools/make_prices.py pour les fichiers de prix.")


if __name__ == "__main__":
    main()
