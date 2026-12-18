/**
 * ============================================================
 *  SOURCE DES PRODUITS — module unique et remplaçable
 * ============================================================
 *  API publique du module :
 *    Products.getProductByBarcode(code) -> Promise<Produit|null>
 *    Products.saveLocalProduct(produit)  -> mémorise un article saisi à la main
 *    Products.search(texte)              -> recherche par nom (saisie manuelle)
 *
 *  Format d'un Produit :
 *    { code, name, price (millimes, NOUVEAU prix), oldPrice (millimes, ancien prix),
 *      mode: 'unit'|'weight',
 *      refG (grammes du prix si mode weight), unitLabel, image (URL|null) }
 *
 *  Pour brancher une autre source (API, autre fichier...), il suffit de
 *  réécrire loadCatalog() / getProductByBarcode() en gardant ce format.
 */
const Products = (() => {
  const cfg = () => window.APP_CONFIG;
  const LOCAL_KEY = () => cfg().storagePrefix + 'localProducts';
  let catalog = null;          // Map code -> produit
  let loading = null;

  /** Convertit une entrée de products.json en Produit. */
  function fromCatalog(p, newPrices, oldPrices) {
    const code = String(p.code);
    const oldPrice = oldPrices[code] ?? p.price;
    return {
      code,
      name: p.name,
      price: newPrices[code] ?? oldPrice,   // prix affiché partout
      oldPrice,                             // prix de référence (code-barres)
      mode: p.mode === 'weight' ? 'weight' : 'unit',
      refG: p.ref_g || null,
      unitLabel: p.unit_label || '',
      image: p.image ? cfg().products.baseUrl + p.image : null,
      source: 'catalog',
    };
  }

  /** Charge products.json une seule fois (mis en cache par le service worker). */
  function loadCatalog() {
    if (catalog) return Promise.resolve(catalog);
    if (!loading) {
      const getJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' HTTP ' + r.status); return r.json(); });
      loading = Promise.all([
        getJson(cfg().products.catalogUrl),
        getJson(cfg().prices.new),
        getJson(cfg().prices.old),
      ])
        .then(([data, newPrices, oldPrices]) => {
          catalog = new Map();
          data.products.filter((p) => !p.retire).forEach((p) => catalog.set(String(p.code), fromCatalog(p, newPrices, oldPrices)));
          return catalog;
        })
        .catch((e) => { loading = null; console.error('Catalogue', e); catalog = null; return new Map(); });
    }
    return loading;
  }

  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY())) || {}; } catch { return {}; }
  }

  /** Normalise un code scanné ("  007 " -> "7" pour les petits numéros). */
  function normalize(code) {
    const c = String(code).trim();
    return /^\d{1,6}$/.test(c) ? String(parseInt(c, 10)) : c;
  }

  /**
   * Recherche un article par code-barres.
   * Ordre : catalogue exporté du site, puis articles mémorisés localement.
   */
  async function getProductByBarcode(code) {
    const raw = String(code).trim();
    const norm = normalize(raw);
    const cat = await loadCatalog();
    const hit = cat.get(raw) || cat.get(norm);
    if (hit) return { ...hit };
    const local = readLocal();
    const loc = local[raw] || local[norm];
    return loc ? { ...loc, oldPrice: loc.oldPrice ?? loc.price, source: 'local' } : null;
  }

  /** Mémorise un article saisi manuellement (introuvable dans le catalogue). */
  function saveLocalProduct(p) {
    const local = readLocal();
    local[String(p.code).trim()] = {
      code: String(p.code).trim(), name: p.name, price: p.price, oldPrice: p.oldPrice ?? p.price,
      mode: p.mode, refG: p.mode === 'weight' ? 1000 : null,
      unitLabel: p.mode === 'weight' ? 'kg' : '', image: null,
    };
    localStorage.setItem(LOCAL_KEY(), JSON.stringify(local));
  }

  /** Recherche par nom (sans accents, insensible à la casse). */
  async function search(text, limit = 8) {
    const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const q = fold(text.trim());
    if (!q) return [];
    const cat = await loadCatalog();
    const all = [...cat.values(), ...Object.values(readLocal())];
    return all.filter((p) => fold(p.name).includes(q)).slice(0, limit);
  }

  async function all() { return [...(await loadCatalog()).values()]; }

  return { getProductByBarcode, saveLocalProduct, search, all, loadCatalog };
})();
