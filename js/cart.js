/**
 * Panier : état + persistance localStorage.
 * Ligne : { id, code, name, price (millimes, nouveau prix), oldPrice (ancien prix),
 *           mode 'unit'|'weight',
 *           refG, unitLabel, image, qty (pièces), grams (si poids) }
 */
const Cart = (() => {
  const KEY = () => window.APP_CONFIG.storagePrefix + 'cart';
  const listeners = new Set();
  let state = load();

  function empty() { return { status: 'open', lines: [], closedAt: null, total: 0, oldTotal: 0 }; }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY()));
      if (s && Array.isArray(s.lines)) return s;
    } catch { /* données corrompues : panier neuf */ }
    return empty();
  }

  function save() {
    localStorage.setItem(KEY(), JSON.stringify(state));
    listeners.forEach((fn) => fn(state));
  }

  /** Sous-total d'une ligne, en millimes, au prix donné (nouveau par défaut). */
  function subtotal(l, price = l.price) {
    if (l.mode === 'weight') return Money.byWeight(price, l.grams || 0, l.refG || 1000);
    return price * (l.qty || 0);
  }
  /** Sous-total aux anciens prix. */
  const oldSubtotal = (l) => subtotal(l, l.oldPrice ?? l.price);

  const total = () => state.lines.reduce((s, l) => s + subtotal(l), 0);
  const oldTotal = () => state.lines.reduce((s, l) => s + oldSubtotal(l), 0);
  const isOpen = () => state.status === 'open';
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /**
   * Ajoute un produit. À la pièce : +1 sur la ligne existante du même code.
   * Au poids : nouvelle ligne avec le poids donné.
   */
  function add(product, grams) {
    if (!isOpen()) return null;
    if (product.mode !== 'weight') {
      const existing = state.lines.find((l) => l.code === product.code && l.mode === 'unit');
      if (existing) { existing.qty += 1; move(existing); save(); return existing; }
    }
    const line = {
      id: uid(), code: product.code, name: product.name, price: product.price,
      oldPrice: product.oldPrice ?? product.price,
      mode: product.mode, refG: product.refG, unitLabel: product.unitLabel,
      image: product.image, qty: product.mode === 'weight' ? 1 : 1,
      grams: product.mode === 'weight' ? grams : null,
    };
    state.lines.unshift(line);
    save();
    return line;
  }

  /** Remonte une ligne en tête (dernier article scanné visible). */
  function move(line) {
    state.lines = [line, ...state.lines.filter((l) => l !== line)];
  }

  function update(id, patch) {
    if (!isOpen()) return;
    const l = state.lines.find((x) => x.id === id);
    if (!l) return;
    Object.assign(l, patch);
    save();
  }

  function remove(id) {
    if (!isOpen()) return;
    state.lines = state.lines.filter((l) => l.id !== id);
    save();
  }

  function clear() { state = empty(); save(); }

  /** Ferme le panier : fige le total et la date. */
  function close() {
    state.status = 'closed';
    state.total = total();
    state.oldTotal = oldTotal();
    state.closedAt = new Date().toISOString();
    save();
  }

  return {
    get state() { return state; },
    subtotal, oldSubtotal, total, oldTotal, isOpen, add, update, remove, clear, close,
    onChange: (fn) => listeners.add(fn),
  };
})();
