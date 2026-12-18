/**
 * Reçu en image (PNG) dessiné sur un <canvas> : logo, lignes, total,
 * code-barres. Partage via la feuille de partage iOS ("Enregistrer l'image").
 */
const Receipt = (() => {
  const W = 720;           // largeur en px (image nette sur iPhone)
  const PAD = 40;

  function loadImage(src) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = src;
    });
  }

  /** Coupe un texte trop long pour tenir dans maxW. */
  function fit(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  async function build(state) {
    const rtl = I18n.lang === 'ar';
    const font = rtl ? '"El Messiri", Nunito, sans-serif' : 'Nunito, sans-serif';
    const SEA = '#0b4f6c', GOLD = '#e8a33d', INK = '#17323f';
    const lines = state.lines;
    const logo = await loadImage('img/logo.png');
    const bc = document.createElement('canvas');
    const oldTotal = state.oldTotal ?? state.total;
    // Le code-barres contient le total aux anciens prix ; c'est écrit au-dessus.
    TotalBarcode.render(bc, oldTotal, { width: 3, height: 150, fontSize: 24 });

    const logoW = 340;
    const logoH = logo ? Math.round(logo.height * logoW / logo.width) : 0;
    const H = logoH + 2 * PAD + 90 + lines.length * 64 + 140 + 150 + bc.height + PAD + 30;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    const start = rtl ? W - PAD : PAD;
    const end = rtl ? PAD : W - PAD;
    const alignStart = rtl ? 'right' : 'left';
    const alignEnd = rtl ? 'left' : 'right';

    let y = PAD;
    // Bandeau mer avec le logo (texte du logo clair : il lui faut un fond foncé)
    ctx.fillStyle = SEA; ctx.fillRect(0, 0, W, logoH + 2 * PAD - 10);
    if (logo) ctx.drawImage(logo, (W - logoW) / 2, PAD - 5, logoW, logoH);
    y = logoH + 2 * PAD + 10;

    ctx.fillStyle = INK;
    ctx.font = `600 24px ${font}`;
    ctx.textAlign = 'center';
    const d = new Date(state.closedAt || Date.now());
    ctx.fillText(d.toLocaleString(rtl ? 'ar-TN' : 'fr-TN'), W / 2, y + 24);
    y += 50;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.setLineDash([3, 7]);
    ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
    y += 20;

    lines.forEach((l) => {
      const qty = l.mode === 'weight' ? `${l.grams} g` : `${l.qty} × ${Money.format(l.price)}`;
      ctx.textAlign = alignStart; ctx.fillStyle = SEA;
      ctx.font = `700 26px ${font}`;
      ctx.fillText(fit(ctx, l.name, W - 2 * PAD - 190), start, y + 26);
      ctx.font = `400 20px ${font}`; ctx.fillStyle = '#777';
      ctx.fillText(`#${l.code} · ${qty} · ${I18n.t('oldPriceShort')} ${Money.format(Cart.oldSubtotal(l))}`, start, y + 52);
      ctx.textAlign = alignEnd; ctx.fillStyle = INK;
      ctx.font = `800 26px ${font}`;
      ctx.fillText(Money.format(Cart.subtotal(l)), end, y + 26);
      y += 64;
    });

    y += 10;
    ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
    y += 60;
    ctx.textAlign = alignStart; ctx.fillStyle = SEA; ctx.font = `800 34px ${font}`;
    ctx.fillText(I18n.t('total'), start, y);
    ctx.textAlign = alignEnd; ctx.fillStyle = SEA; ctx.font = `800 44px ${font}`;
    ctx.fillText(Money.formatWithSymbol(state.total), end, y);
    // Comparaison avec les anciens prix
    y += 50;
    ctx.font = `600 26px ${font}`; ctx.fillStyle = INK;
    ctx.textAlign = alignStart; ctx.fillText(I18n.t('oldPricesTotal'), start, y);
    ctx.textAlign = alignEnd; ctx.fillText(Money.formatWithSymbol(oldTotal), end, y);
    y += 40;
    ctx.textAlign = alignStart; ctx.fillText(I18n.t('difference'), start, y);
    ctx.textAlign = alignEnd; ctx.fillText((state.total - oldTotal >= 0 ? '+' : '') + Money.formatWithSymbol(state.total - oldTotal), end, y);
    y += 60;
    ctx.textAlign = 'center'; ctx.fillStyle = SEA; ctx.font = `800 24px ${font}`;
    ctx.fillText(I18n.t('barcodeIsOld'), W / 2, y);
    y += 14;
    const bw = Math.min(bc.width, W - 2 * PAD);
    const bh = bc.height * bw / bc.width;
    ctx.drawImage(bc, (W - bw) / 2, y, bw, bh);
    return new Promise((res) => cv.toBlob(res, 'image/png'));
  }

  /** Génère et propose l'enregistrement (partage iOS ou téléchargement). */
  async function saveImage(state) {
    const blob = await build(state);
    const name = `recu-douja-${(state.closedAt || '').slice(0, 16).replace(/[:T]/g, '-')}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: I18n.t('receipt') }); return; } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.target = '_blank';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  return { build, saveImage };
})();
