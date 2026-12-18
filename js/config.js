/**
 * ============================================================
 *  CONFIGURATION — le seul fichier à modifier pour adapter l'app
 * ============================================================
 *  - devise et affichage des montants
 *  - scanner (formats, anti-doublon)
 *  - source des produits
 *  - FORMAT DU CODE-BARRES DU TOTAL (lu par la caisse)
 */
window.APP_CONFIG = {

  /* ---------- Devise ----------
   * Tous les montants sont stockés et calculés en ENTIERS de millimes
   * (1 DT = 1000 millimes) : aucune erreur d'arrondi possible. */
  currency: {
    symbol: { fr: 'DT', ar: 'د.ت' },
    decimals: 3,               // 3 décimales -> 12,500
    subunitsPerUnit: 1000,     // millimes par dinar
    decimalSeparator: ',',
    thousandsSeparator: ' ',
  },

  /* ---------- Scanner ----------
   * Formats lus par la caméra (bibliothèque html5-qrcode / ZXing). */
  scanner: {
    formats: ['EAN_13', 'EAN_8', 'UPC_A', 'UPC_E', 'CODE_128', 'QR_CODE'],
    fps: 12,
    // Anti-doublon : un même code est ignoré pendant ce délai (ms).
    // Le délai repart tant que le code reste devant la caméra.
    dedupMs: 2500,
    beep: true,
    vibrate: true,
  },

  /* ---------- Produits ----------
   * Dossier exporté du site (tools/export_products.py).
   * Pour changer de source, remplacez getProductByBarcode() dans js/products.js. */
  products: {
    catalogUrl: 'products/products.json',
    baseUrl: 'products/',      // préfixe des chemins d'images du JSON
  },

  /* ---------- Les deux listes de prix (projet scolaire) ----------
   *  new : prix affichés et utilisés partout dans l'app (panier, reçu).
   *  old : prix de référence. Le total à ces prix est affiché à côté du
   *        nouveau total (écran final et reçu) et c'est lui que contient
   *        le code-barres, avec une étiquette visible qui le dit.
   *  Fichiers générés par tools/make_prices.py (format { "numéro": millimes }). */
  prices: {
    new: 'products/prices-new.json',
    old: 'products/prices-old.json',
  },

  /* ---------- Code-barres du TOTAL (anciens prix) ----------
   * Format du montant encodé. Modifiez ici uniquement.
   *
   *  format   : symbologie JsBarcode : 'CODE128', 'EAN13', 'CODE39', 'ITF'...
   *  unit     : 'millimes' (12,500 DT -> 12500) | 'dinars' (-> 12.500 avec decimalChar)
   *  prefix   : texte placé avant le montant (ex. '99')
   *  suffix   : texte placé après le montant
   *  length   : longueur fixe du MONTANT (0 = libre). Complété à gauche par padChar.
   *  padChar  : caractère de remplissage (souvent '0')
   *  decimalChar : séparateur si unit = 'dinars' ('' pour aucun)
   *  showText : afficher le texte lisible sous les barres
   *  custom   : fonction optionnelle (millimes) => chaîne, prioritaire sur le reste.
   *
   *  Exemples :
   *   - Code 128 « 0012500 »  -> { format:'CODE128', length:7 }
   *   - EAN-13 interne « 2X » -> { format:'EAN13', prefix:'29', length:10 }
   *     (2 + 10 = 12 chiffres, JsBarcode ajoute la clé de contrôle)
   */
  totalBarcode: {
    format: 'CODE128',
    unit: 'millimes',
    prefix: '',
    suffix: '',
    length: 0,
    padChar: '0',
    decimalChar: '.',
    showText: true,
    custom: null,
  },

  /* ---------- Divers ---------- */
  storagePrefix: 'biscuit.',   // clés localStorage (inchangé : garde le panier et les articles déjà mémorisés)
  defaultLang: 'fr',           // 'fr' ou 'ar'
};
