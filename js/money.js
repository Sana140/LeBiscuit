/**
 * Montants en millimes (entiers). Aucun calcul en virgule flottante
 * sur les montants : on ne manipule que des entiers.
 */
const Money = (() => {
  const C = () => window.APP_CONFIG.currency;

  /** Entier de millimes -> "12,500" (sans symbole). */
  function format(millimes) {
    const c = C();
    const neg = millimes < 0;
    const abs = Math.abs(Math.round(millimes));
    const units = Math.floor(abs / c.subunitsPerUnit);
    const sub = String(abs % c.subunitsPerUnit).padStart(c.decimals, '0');
    const unitsStr = String(units).replace(/\B(?=(\d{3})+(?!\d))/g, c.thousandsSeparator);
    return (neg ? '-' : '') + unitsStr + (c.decimals ? c.decimalSeparator + sub : '');
  }

  /** Avec symbole de la langue courante. */
  function formatWithSymbol(millimes) {
    const sym = C().symbol[I18n.lang] || C().symbol.fr;
    return format(millimes) + ' ' + sym;
  }

  /**
   * Chaîne saisie ("4,9" / "4.900" / "12") -> millimes, sans flottant.
   * Renvoie null si invalide.
   */
  function parse(text) {
    const c = C();
    const s = String(text).trim().replace(/\s/g, '').replace(',', '.');
    const m = s.match(/^(\d*)(?:\.(\d*))?$/);
    if (!m || (m[1] === '' && !m[2])) return null;
    const units = parseInt(m[1] || '0', 10);
    const dec = (m[2] || '').slice(0, c.decimals).padEnd(c.decimals, '0');
    return units * c.subunitsPerUnit + parseInt(dec || '0', 10);
  }

  /** Millimes -> valeur pour un champ de saisie ("4.900"). */
  function toInput(millimes) {
    return format(millimes).replace(/\s/g, '');
  }

  /** Prix pour refGrammes * grammes -> millimes, arrondi au millime. */
  function byWeight(price, grams, refGrams) {
    // Entiers uniquement : arrondi "au plus proche" sur division entière.
    return Math.floor((price * grams * 2 + refGrams) / (refGrams * 2));
  }

  return { format, formatWithSymbol, parse, toInput, byWeight };
})();
