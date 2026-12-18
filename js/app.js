/**
 * Contrôleur principal : relie le scanner, la recherche produit,
 * le panier et l'écran de fermeture.
 */
(() => {
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const el = {
    viewCart: $('#view-cart'), viewClosed: $('#view-closed'),
    btnLang: $('#btn-lang'), btnCamera: $('#btn-camera'),
    readerWrap: $('#reader-wrap'), placeholder: $('#reader-placeholder'),
    manualForm: $('#manual-form'), manualInput: $('#manual-input'), datalist: $('#product-list'),
    lastScan: $('#last-scan'), lines: $('#cart-lines'), empty: $('#cart-empty'),
    count: $('#cart-count'), total: $('#cart-total'), oldTotal: $('#cart-old-total'),
    btnClear: $('#btn-clear'), btnClose: $('#btn-close'),
    closedTotal: $('#closed-total'), closedOld: $('#closed-old-total'), closedDiff: $('#closed-diff'),
    closedLines: $('#closed-lines'),
    barcode: $('#total-barcode'), barcodeError: $('#barcode-error'),
    btnBright: $('#btn-bright'), btnReceipt: $('#btn-receipt'), btnNew: $('#btn-new'),
    overlay: $('#bright-overlay'), wakeNote: $('#wake-note'), toast: $('#toast'),
  };

  /* ------------------------------------------------------------------
   *  Petits utilitaires d'interface
   * ------------------------------------------------------------------ */
  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
  }

  /** Confirmation stylée (bilingue). Renvoie une promesse booléenne. */
  function confirmDlg(text) {
    const dlg = $('#dlg-confirm');
    $('#confirm-text').textContent = text;
    return new Promise((res) => {
      dlg.addEventListener('close', () => res(dlg.returnValue === 'ok'), { once: true });
      dlg.returnValue = '';
      dlg.showModal();
    });
  }

  /** Libellé de l'unité de prix : "/ 100 g", "/ kg", "/ pièce"... */
  function unitText(p) {
    if (p.mode === 'weight') return p.refG === 1000 ? 'kg' : `${p.refG} g`;
    return p.unitLabel && p.unitLabel !== 'pièce' ? p.unitLabel : I18n.t('perPiece');
  }

  const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;

  /* ------------------------------------------------------------------
   *  Scan / saisie -> ajout au panier
   * ------------------------------------------------------------------ */
  let busy = false;    // un dialogue est ouvert : on ignore les scans

  async function handleCode(raw, fromCamera = false) {
    const code = String(raw).trim();
    if (!code || busy || !Cart.isOpen()) return;
    busy = true;
    try {
      const product = await Products.getProductByBarcode(code);
      if (fromCamera) {
        Feedback.beep(!!product);
        Feedback.vibrate();
        Feedback.flash(el.readerWrap, product ? 'flash-ok' : 'flash-ko');
      }
      if (!product) { await askUnknown(code); return; }
      if (product.mode === 'weight') {
        const grams = await askWeight(product);
        if (!grams) return;
        Cart.add(product, grams);
      } else {
        Cart.add(product);
      }
      showLastScan(product);
    } finally {
      busy = false;
    }
  }

  /** Carte "dernier article" avec l'image du produit. */
  let lastTimer;
  function showLastScan(p) {
    el.lastScan.innerHTML = `
      ${p.image ? `<img src="${esc(p.image)}" alt="">` : '<div class="noimg"></div>'}
      <div>
        <span class="badge">✓ ${esc(I18n.t('added'))}</span>
        <strong>${esc(p.name)}</strong>
        <span class="muted">#${ltr(p.code)} · ${ltr(Money.formatWithSymbol(p.price))} / ${esc(unitText(p))}</span>
      </div>`;
    el.lastScan.hidden = false;
    Feedback.flash(el.lastScan, 'pop');
    clearTimeout(lastTimer);
    lastTimer = setTimeout(() => { el.lastScan.hidden = true; }, 3500);
  }

  /** Dialogue poids : renvoie le poids en grammes, ou null. */
  function askWeight(p) {
    const dlg = $('#dlg-weight');
    const input = $('#weight-input');
    const preview = $('#weight-preview');
    $('#weight-product').innerHTML = `
      ${p.image ? `<img src="${esc(p.image)}" alt="">` : ''}
      <div><strong>${esc(p.name)}</strong>
      <span class="muted">${ltr(Money.formatWithSymbol(p.price))} / ${esc(unitText(p))}</span></div>`;
    input.value = '';
    preview.textContent = '';
    const update = () => {
      const g = parseInt(input.value, 10);
      preview.innerHTML = g > 0 ? `${esc(I18n.t('subtotal'))} : ${ltr(Money.formatWithSymbol(Money.byWeight(p.price, g, p.refG)))}` : '';
    };
    input.oninput = update;
    return new Promise((res) => {
      dlg.addEventListener('close', () => {
        const g = parseInt(input.value, 10);
        res(dlg.returnValue === 'ok' && g > 0 ? g : null);
      }, { once: true });
      dlg.returnValue = '';
      dlg.showModal();
      setTimeout(() => input.focus(), 50);
    });
  }

  /** Article introuvable : saisie + mémorisation locale. */
  function askUnknown(code) {
    const dlg = $('#dlg-unknown');
    const name = $('#unknown-name');
    const price = $('#unknown-price');
    const weight = $('#unknown-weight');
    const weightWrap = $('#unknown-weight-wrap');
    const err = $('#unknown-error');
    const priceLabel = $('#unknown-price-label');
    const oldPrice = $('#unknown-old-price');
    const oldLabel = $('#unknown-old-label');
    $('#unknown-code').textContent = code;
    name.value = ''; price.value = ''; weight.value = ''; oldPrice.value = '';
    err.hidden = true;
    dlg.querySelector('input[value="unit"]').checked = true;
    const syncMode = () => {
      const w = dlg.querySelector('input[name="unknown-mode"]:checked').value === 'weight';
      weightWrap.hidden = !w;
      weight.required = w;
      priceLabel.dataset.i18n = w ? 'pricePerKg' : 'priceDT';
      priceLabel.textContent = I18n.t(priceLabel.dataset.i18n);
      oldLabel.dataset.i18n = w ? 'oldPricePerKgOptional' : 'oldPriceOptional';
      oldLabel.textContent = I18n.t(oldLabel.dataset.i18n);
    };
    dlg.querySelectorAll('input[name="unknown-mode"]').forEach((r) => { r.onchange = syncMode; });
    syncMode();

    // Validation avant fermeture (prix au format DT).
    const okBtn = dlg.querySelector('button[value="ok"]');
    okBtn.onclick = (e) => {
      const m = Money.parse(price.value);
      if (!name.value.trim()) { e.preventDefault(); err.textContent = I18n.t('required'); err.hidden = false; name.focus(); return; }
      if (m === null) { e.preventDefault(); err.textContent = I18n.t('invalidPrice'); err.hidden = false; price.focus(); return; }
      if (oldPrice.value.trim() && Money.parse(oldPrice.value) === null) {
        e.preventDefault(); err.textContent = I18n.t('invalidPrice'); err.hidden = false; oldPrice.focus();
      }
    };

    return new Promise((res) => {
      dlg.addEventListener('close', () => {
        if (dlg.returnValue === 'ok') {
          const mode = dlg.querySelector('input[name="unknown-mode"]:checked').value;
          const newP = Money.parse(price.value);
          // Ancien prix facultatif : à défaut, identique au nouveau.
          const oldP = oldPrice.value.trim() ? Money.parse(oldPrice.value) : newP;
          const p = { code, name: name.value.trim(), price: newP, oldPrice: oldP, mode };
          Products.saveLocalProduct(p);
          const full = { ...p, refG: mode === 'weight' ? 1000 : null, unitLabel: mode === 'weight' ? 'kg' : '', image: null };
          Cart.add(full, mode === 'weight' ? parseInt(weight.value, 10) : undefined);
          showLastScan(full);
        }
        res();
      }, { once: true });
      dlg.returnValue = '';
      dlg.showModal();
      setTimeout(() => name.focus(), 50);
    });
  }

  /* ------------------------------------------------------------------
   *  Caméra
   * ------------------------------------------------------------------ */
  async function toggleCamera() {
    Feedback.unlock();
    if (Scanner.running) {
      await Scanner.stop();
    } else {
      if (!window.isSecureContext) { toast(I18n.t('cameraNeedsHttps')); return; }
      try {
        el.btnCamera.disabled = true;
        await Scanner.start('reader', (code) => handleCode(code, true));
      } catch (e) {
        console.error(e);
        toast(I18n.t('cameraError'));
      } finally {
        el.btnCamera.disabled = false;
      }
    }
    syncCameraUi();
  }

  function syncCameraUi() {
    el.btnCamera.dataset.i18n = Scanner.running ? 'stopCamera' : 'startCamera';
    el.btnCamera.textContent = I18n.t(el.btnCamera.dataset.i18n);
    el.btnCamera.classList.toggle('btn-primary', !Scanner.running);
    el.btnCamera.classList.toggle('btn-ghost', Scanner.running);
    el.placeholder.hidden = Scanner.running;
    el.readerWrap.classList.toggle('live', Scanner.running);
  }

  /* ------------------------------------------------------------------
   *  Saisie manuelle : code exact, sinon recherche par nom
   * ------------------------------------------------------------------ */
  async function onManualSubmit(e) {
    e.preventDefault();
    Feedback.unlock();
    const text = el.manualInput.value.trim();
    if (!text) return;
    el.manualInput.value = '';
    el.manualInput.blur();
    const direct = await Products.getProductByBarcode(text);
    if (direct || /^[\d\s-]+$/.test(text)) { handleCode(text); return; }
    const found = await Products.search(text);
    if (found.length >= 1) handleCode(found[0].code);
    else toast(I18n.t('notFoundSearch'));
  }

  async function fillDatalist() {
    const list = await Products.all();
    el.datalist.innerHTML = list.map((p) => `<option value="${esc(p.code)}">${esc(p.name)}</option>`).join('');
  }

  /* ------------------------------------------------------------------
   *  Rendu du panier (mise à jour sans perdre le focus des champs)
   * ------------------------------------------------------------------ */
  function lineTemplate(l) {
    const weight = l.mode === 'weight';
    return `
      <div class="line-head">
        ${l.image ? `<img src="${esc(l.image)}" alt="" loading="lazy">` : '<div class="noimg"></div>'}
        <div class="line-title">
          <input class="f-name" type="text" aria-label="${esc(I18n.t('description'))}">
          <span class="muted">${esc(I18n.t('barcode'))} ${ltr(l.code)}</span>
        </div>
        <button class="icon-btn del" type="button" aria-label="${esc(I18n.t('delete'))}">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h1.5v-8H10Zm3.5 0v8H15v-8h-1.5Z"/></svg>
        </button>
      </div>
      <div class="line-fields">
        <label class="fld"><span>${esc(weight ? `${I18n.t('pricePer')} ${unitText(l)}` : I18n.t('unitPrice'))}</span>
          <input class="f-price" type="text" inputmode="decimal" dir="ltr"></label>
        ${weight
          ? `<label class="fld"><span>${esc(I18n.t('weight'))}</span>
               <input class="f-grams" type="number" inputmode="numeric" min="0" step="1" dir="ltr"></label>`
          : `<div class="fld"><span>${esc(I18n.t('quantity'))}</span>
               <div class="stepper" dir="ltr">
                 <button type="button" class="minus" aria-label="−">−</button>
                 <input class="f-qty" type="number" inputmode="numeric" min="0" step="1">
                 <button type="button" class="plus" aria-label="+">+</button>
               </div></div>`}
        <div class="fld sub"><span>${esc(I18n.t('subtotal'))}</span><strong class="f-sub amount"></strong>
          <small class="f-oldsub muted"></small></div>
      </div>`;
  }

  /** Met à jour les valeurs d'une ligne, sauf le champ en cours d'édition. */
  function fillLine(li, l) {
    const set = (sel, v) => { const i = li.querySelector(sel); if (i && i !== document.activeElement) i.value = v; };
    set('.f-name', l.name);
    set('.f-price', Money.toInput(l.price));
    set('.f-qty', l.qty);
    set('.f-grams', l.grams ?? '');
    li.querySelector('.f-sub').innerHTML = ltr(Money.formatWithSymbol(Cart.subtotal(l)));
    li.querySelector('.f-oldsub').innerHTML = `${esc(I18n.t('oldPriceShort'))} : ${ltr(Money.format(Cart.oldSubtotal(l)))}`;
    li.querySelector('.f-price').classList.remove('invalid');
  }

  function renderCart() {
    const { lines } = Cart.state;
    const existing = new Map([...el.lines.children].map((li) => [li.dataset.id, li]));
    lines.forEach((l, idx) => {
      let li = existing.get(l.id);
      if (!li || li.dataset.mode !== l.mode) {
        li = document.createElement('li');
        li.className = 'line card';
        li.dataset.id = l.id;
        li.dataset.mode = l.mode;
        li.innerHTML = lineTemplate(l);
      }
      existing.delete(l.id);
      fillLine(li, l);
      if (el.lines.children[idx] !== li) el.lines.insertBefore(li, el.lines.children[idx] || null);
    });
    existing.forEach((li) => li.remove());

    const n = lines.reduce((s, l) => s + (l.mode === 'weight' ? 1 : l.qty), 0);
    el.count.textContent = lines.length ? `(${n} ${I18n.t('items')})` : '';
    el.empty.hidden = lines.length > 0;
    el.total.innerHTML = ltr(Money.formatWithSymbol(Cart.total()));
    el.oldTotal.innerHTML = ltr(Money.formatWithSymbol(Cart.oldTotal()));
    el.btnClose.disabled = lines.length === 0;
    el.btnClear.disabled = lines.length === 0;
  }

  /** Éditions dans le panier : délégation d'évènements. */
  function bindCartEvents() {
    el.lines.addEventListener('input', (e) => {
      const li = e.target.closest('.line');
      if (!li) return;
      const id = li.dataset.id;
      const t = e.target;
      if (t.classList.contains('f-name')) Cart.update(id, { name: t.value });
      if (t.classList.contains('f-qty')) Cart.update(id, { qty: Math.max(0, parseInt(t.value, 10) || 0) });
      if (t.classList.contains('f-grams')) Cart.update(id, { grams: Math.max(0, parseInt(t.value, 10) || 0) });
      if (t.classList.contains('f-price')) {
        const m = Money.parse(t.value);
        t.classList.toggle('invalid', m === null);
        if (m !== null) Cart.update(id, { price: m });
      }
    });
    // À la sortie d'un champ, on réaffiche la valeur normalisée.
    el.lines.addEventListener('focusout', () => setTimeout(renderCart, 0));
    el.lines.addEventListener('click', async (e) => {
      const li = e.target.closest('.line');
      if (!li) return;
      const line = Cart.state.lines.find((l) => l.id === li.dataset.id);
      if (!line) return;
      if (e.target.closest('.plus')) Cart.update(line.id, { qty: line.qty + 1 });
      if (e.target.closest('.minus')) Cart.update(line.id, { qty: Math.max(0, line.qty - 1) });
      if (e.target.closest('.del') && await confirmDlg(I18n.t('confirmDelete'))) Cart.remove(line.id);
    });
  }

  /* ------------------------------------------------------------------
   *  Fermeture du panier
   * ------------------------------------------------------------------ */
  let wakeLock = null;
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        wakeLock = await navigator.wakeLock.request('screen');
        el.wakeNote.hidden = true;
        return;
      }
    } catch (e) { console.warn('Wake Lock', e); }
    el.wakeNote.hidden = false;
  }
  function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }

  function renderClosed() {
    const s = Cart.state;
    const oldTotal = s.oldTotal ?? s.total;   // paniers fermés avant l'ajout des deux prix
    el.closedTotal.innerHTML = ltr(Money.formatWithSymbol(s.total));
    el.closedOld.innerHTML = ltr(Money.formatWithSymbol(oldTotal));
    el.closedDiff.innerHTML = ltr((s.total - oldTotal >= 0 ? '+' : '') + Money.formatWithSymbol(s.total - oldTotal));
    el.barcodeError.hidden = true;
    try {
      // Le code-barres contient le total aux ANCIENS prix (étiquette visible au-dessus).
      TotalBarcode.render(el.barcode, oldTotal);
    } catch (e) {
      console.error(e);
      el.barcode.innerHTML = '';
      el.barcodeError.textContent = `${I18n.t('barcodeError')} (${e.message})`;
      el.barcodeError.hidden = false;
    }
    el.closedLines.innerHTML = s.lines.map((l) => `
      <li><span>${esc(l.name)} <small class="muted">${l.mode === 'weight' ? ltr(l.grams + ' g') : ltr('× ' + l.qty)}</small></span>
      <span class="sum-amounts">${ltr(Money.format(Cart.subtotal(l)))}
      <small class="muted">${esc(I18n.t('oldPriceShort'))} ${ltr(Money.format(Cart.oldSubtotal(l)))}</small></span></li>`).join('');
  }

  async function showView() {
    const open = Cart.isOpen();
    el.viewCart.hidden = !open;
    el.viewClosed.hidden = open;
    document.body.classList.toggle('is-closed', !open);
    if (open) {
      releaseWakeLock();
      renderCart();
    } else {
      if (Scanner.running) { await Scanner.stop(); syncCameraUi(); }
      renderClosed();
      requestWakeLock();
      window.scrollTo(0, 0);
    }
  }

  function openBrightOverlay() {
    const s = Cart.state;
    const oldTotal = s.oldTotal ?? s.total;
    try { TotalBarcode.render($('#bright-barcode'), oldTotal, { width: 4, height: 220 }); } catch { /* erreur déjà affichée */ }
    $('#bright-total').innerHTML = ltr(Money.formatWithSymbol(oldTotal));
    el.overlay.hidden = false;
  }

  /* ------------------------------------------------------------------
   *  Démarrage
   * ------------------------------------------------------------------ */
  function syncLangButton() {
    el.btnLang.textContent = I18n.lang === 'ar' ? 'Français' : 'عربي';
  }

  function init() {
    I18n.apply();
    syncLangButton();
    bindCartEvents();

    el.btnLang.addEventListener('click', () => {
      I18n.set(I18n.lang === 'ar' ? 'fr' : 'ar');
      syncLangButton();
      syncCameraUi();
      el.lines.innerHTML = '';        // re-génère les libellés des lignes
      showView();
    });
    el.btnCamera.addEventListener('click', toggleCamera);
    el.manualForm.addEventListener('submit', onManualSubmit);

    el.btnClear.addEventListener('click', async () => {
      if (await confirmDlg(I18n.t('confirmClear'))) Cart.clear();
    });
    el.btnClose.addEventListener('click', async () => {
      if (!Cart.state.lines.length) return;
      if (await confirmDlg(I18n.t('confirmClose'))) Cart.close();
    });
    el.btnNew.addEventListener('click', async () => {
      if (await confirmDlg(I18n.t('confirmNew'))) Cart.clear();
    });
    el.btnBright.addEventListener('click', openBrightOverlay);
    el.overlay.addEventListener('click', () => { el.overlay.hidden = true; });
    el.btnReceipt.addEventListener('click', async () => {
      el.btnReceipt.disabled = true;
      try { await Receipt.saveImage(Cart.state); } catch (e) { console.error(e); toast(e.message); }
      el.btnReceipt.disabled = false;
    });

    // Le Wake Lock est perdu quand l'app passe en arrière-plan : on le reprend.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !Cart.isOpen()) requestWakeLock();
      if (document.visibilityState === 'hidden' && Scanner.running) { Scanner.stop().then(syncCameraUi); }
    });

    let lastStatus = Cart.state.status;
    Cart.onChange((s) => {
      if (s.status !== lastStatus) { lastStatus = s.status; showView(); } else if (Cart.isOpen()) renderCart();
    });

    showView();
    fillDatalist();

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
    }
  }

  init();
})();
