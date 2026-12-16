/**
 * Planche d'étiquettes : un code-barres Code 128 par produit (son numéro),
 * avec image, nom et prix. À imprimer et coller sur les présentoirs.
 */
(async () => {
  const grid = document.getElementById('grid');
  const filter = document.getElementById('filter');
  const cfg = window.APP_CONFIG.products;
  const data = await fetch(cfg.catalogUrl).then((r) => r.json());
  const products = data.products.filter((p) => !p.retire);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  grid.innerHTML = products.map((p) => `
    <div class="lbl" data-name="${esc(p.name.toLowerCase())} ${p.code}">
      ${p.image ? `<img src="${cfg.baseUrl + p.image}" alt="">` : ''}
      <div class="num">${p.code}</div>
      <div class="name">${esc(p.name)}</div>
      <div class="price">${Money.format(p.price)} DT / ${p.mode === 'weight' ? (p.ref_g === 1000 ? 'kg' : p.ref_g + ' g') : esc(p.unit_label)}</div>
      <svg class="bc" data-code="${esc(p.code)}"></svg>
    </div>`).join('');

  grid.querySelectorAll('svg.bc').forEach((svg) => {
    JsBarcode(svg, svg.dataset.code, { format: 'CODE128', width: 3, height: 60, margin: 6, displayValue: false });
  });

  filter.addEventListener('input', () => {
    const q = filter.value.trim().toLowerCase();
    grid.querySelectorAll('.lbl').forEach((el) => { el.hidden = q && !el.dataset.name.includes(q); });
  });
})();
