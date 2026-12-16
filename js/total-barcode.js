/**
 * Encodage du total pour la caisse, piloté par APP_CONFIG.totalBarcode.
 * Ne modifiez pas ce fichier : changez la configuration dans js/config.js.
 */
const TotalBarcode = (() => {
  /** Millimes -> chaîne encodée dans le code-barres. */
  function encode(millimes) {
    const c = window.APP_CONFIG.totalBarcode;
    if (typeof c.custom === 'function') return String(c.custom(millimes));
    let amount;
    if (c.unit === 'dinars') {
      const cur = window.APP_CONFIG.currency;
      const units = Math.floor(millimes / cur.subunitsPerUnit);
      const sub = String(millimes % cur.subunitsPerUnit).padStart(cur.decimals, '0');
      amount = units + (c.decimalChar || '') + sub;
    } else {
      amount = String(millimes);
    }
    if (c.length > 0) {
      if (amount.length > c.length) throw new Error('Montant trop long pour length=' + c.length);
      amount = amount.padStart(c.length, c.padChar || '0');
    }
    return (c.prefix || '') + amount + (c.suffix || '');
  }

  /** Dessine le code-barres dans un <svg> ou <canvas>. */
  function render(target, millimes, opts = {}) {
    const c = window.APP_CONFIG.totalBarcode;
    const value = encode(millimes);
    let valid = true;
    JsBarcode(target, value, {
      format: c.format,
      displayValue: c.showText,
      width: 3,
      height: 140,
      margin: 16,
      fontSize: 22,
      background: '#ffffff',
      lineColor: '#000000',
      valid: (v) => { valid = v; },
      ...opts,
    });
    if (!valid) throw new Error('Valeur invalide pour ' + c.format + ' : ' + value);
    return value;
  }

  return { encode, render };
})();
