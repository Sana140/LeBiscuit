# Douja Scan

Panier de scan pour iPhone (PWA, sans serveur), au style « pâtisserie de Zarzis ».
Vous scannez les articles, ajustez le panier, puis vous le fermez : l'app affiche
le total et un code-barres de ce total, que la caisse peut lire.

## 1. Activer GitHub Pages (HTTPS, indispensable pour la caméra)
1. Poussez ce dossier à la racine du dépôt `Sana140/LeBiscuit` (branche `main`).
2. Sur GitHub, ouvrez **Settings › Pages**.
3. Sous *Build and deployment*, choisissez **Source : Deploy from a branch**, puis **Branch : `main`**, dossier **`/ (root)`** › **Save**.
4. Après 1 à 2 minutes, l'app est en ligne sur **https://sana140.github.io/LeBiscuit/**

## 2. Ajouter l'app à l'écran d'accueil (iPhone)
1. Ouvrez l'adresse ci-dessus dans **Safari**.
2. Touchez **Partager** (carré avec une flèche) › **Sur l'écran d'accueil** › **Ajouter**.
3. Lancez l'app depuis l'icône, puis touchez **Démarrer la caméra** et autorisez la caméra.
4. Ouvrez l'app une fois avec Internet : elle fonctionne ensuite **hors ligne**, catalogue et images compris.

## Utilisation
- **Étiquettes** : chaque produit du site a un numéro fixe (1 à 156). La page
  **Planche d'étiquettes** (`labels.html`, lien en bas du panier) les imprime en
  Code 128, avec l'image, le nom et le prix.
- **Produits au poids** (prix « / 100 g » ou « / kg ») : l'app demande le poids
  en grammes. Les paquets à poids fixe (250 g, 300 g, 400 g) et les coffrets se vendent à la pièce.
- **Code inconnu** : saisissez le nom et le prix. L'article est mémorisé sur le téléphone pour les prochains scans.
- Le panier est enregistré automatiquement et retrouvé après une fermeture de l'app.
- Bouton **FR / عربي** : interface en français ou en arabe tunisien.

## Design
- Couleurs de Zarzis : mer profonde `#0b4f6c`, lagon turquoise `#1aa6a6`, sable `#f6e7c8`,
  murs blanchis `#fffdf8`, or du couchant `#e8a33d`, palmier `#3f7d4e` (variables en haut de `css/style.css`).
- Esprit pâtisserie : cartes « tartelette » à liseré pointillé, bords festonnés, boutons en relief.
- Polices : Fraunces (titres), Nunito (texte), El Messiri (arabe).
- Logo : médaillon festonné (soleil couchant sur la mer, palmier). Source dans `tools/logo/` :
  `node tools/logo/render.js $(pwd)/tools/logo $(pwd)` regénère `img/logo.png` et `img/mark.png`.

## Deux listes de prix (projet scolaire)
- `products/prices-old.json` : prix actuels (ceux du site).
- `products/prices-new.json` : prix actuels + 1,500 DT (sur le prix affiché : par pièce, par 100 g ou par kg).
- Générés par `python3 tools/make_prices.py` (variable `INCREASE` pour changer l'écart).
- L'app affiche et calcule avec les **nouveaux prix** (panier, sous-totaux, total).
- L'écran final et le reçu affichent **les deux totaux et l'écart**, avec une étiquette claire.
  Le **code-barres contient le total aux anciens prix**, et c'est écrit juste au-dessus.
- Chaque ligne du panier et du reçu indique aussi son sous-total à l'ancien prix.
- Article inconnu : on saisit le nouveau prix et, si on veut, l'ancien (par défaut identique).

## Configuration : `js/config.js`
- `currency` : devise et 3 décimales. Tous les montants sont des **entiers en millimes**.
- `scanner` : formats lus et délai anti-doublon.
- `products` : emplacement du catalogue.
- `prices` : emplacement des deux fichiers de prix.
- **`totalBarcode` : format du code-barres du total pour la caisse.** Vous pouvez y régler la symbologie, l'unité (millimes ou dinars), le préfixe, le suffixe et la longueur fixe. Une fonction `custom` permet aussi un format entièrement libre. Par défaut : Code 128, montant en millimes (12,500 DT → `12500`).

## Catalogue produits
`products/products.json` (numéro, nom, prix en millimes, mode de vente, image) +
`products/images/<numéro>.jpg`, exportés depuis https://boutique.lebiscuit.tn/nos-produits/.
Pour mettre à jour : `pip install pillow && python3 tools/export_products.py`.
Les numéros existants sont conservés ; les nouveaux produits reçoivent les numéros suivants.

La recherche d'article est isolée dans `js/products.js` (`getProductByBarcode`) : remplacez ce module pour changer de source.

Après une modification du code, augmentez `VERSION` dans `sw.js` pour forcer la mise à jour sur l'iPhone.

## Limites iOS à connaître
- Safari ne permet pas de **régler la luminosité** : le bouton affiche le code en plein écran blanc et rappelle de monter la luminosité.
- `navigator.vibrate` n'existe pas sur iPhone : l'app tente un retour haptique (iOS 18 et plus) ; le bip et le flash fonctionnent partout.
- Le maintien de l'écran allumé (Wake Lock) nécessite iOS 16.4 ou plus.
- En mode écran d'accueil, iOS peut redemander l'autorisation de la caméra.

## Fichiers
```
index.html, labels.html, manifest.json, sw.js
css/style.css      js/config.js  js/app.js  js/products.js  js/cart.js
js/money.js        js/i18n.js    js/scanner.js  js/total-barcode.js  js/receipt.js  js/labels.js
vendor/            html5-qrcode (ZXing) et JsBarcode, copiés en local
products/          catalogue exporté + images
tools/             script d'export
```
