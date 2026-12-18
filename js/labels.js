/**
 * Planche d'étiquettes : un code-barres Code 128 par produit (son numéro),
 * avec image, nom et prix. À imprimer et coller sur les présentoirs.
 */
(async () => {
  const grid = document.getElementById('grid');
  const filter = document.getElementById('filter');
  const cfg = window.APP_CONFIG.products;
  const get = (u) => fetch(u).then((r) => r.json());
  const [data, newPrices, oldPrices] = await Promise.all([
    get(cfg.catalogUrl), get(window.APP_CONFIG.prices.new), get(window.APP_CONFIG.prices.old),
  ]);
  const products = data.products.filter((p) => !p.retire);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  grid.innerHTML = products.map((p) => `
    <div class="lbl" data-name="${esc(p.name.toLowerCase())} ${p.code}">
      ${p.image ? `<img src="${cfg.baseUrl + p.image}" alt="">` : ''}
      <div class="num">${p.code}</div>
      <div class="name">${esc(p.name)}</div>
      <div class="price"><strong>${Money.format(newPrices[p.code] ?? p.price)} DT</strong> / ${p.mode === 'weight' ? (p.ref_g === 1000 ? 'kg' : p.ref_g + ' g') : esc(p.unit_label)}
        <br><small>Ancien prix : ${Money.format(oldPrices[p.code] ?? p.price)} DT</small></div>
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
