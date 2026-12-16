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
    const font = rtl ? 'Almarai, "DM Sans", sans-serif' : '"DM Sans", sans-serif';
    const lines = state.lines;
    const logo = await loadImage('img/logo.png');
    const bc = document.createElement('canvas');
    TotalBarcode.render(bc, state.total, { width: 3, height: 150, fontSize: 24 });

    const logoH = logo ? Math.round(logo.height * 260 / logo.width) : 0;
    const H = PAD + logoH + 90 + lines.length * 64 + 140 + bc.height + PAD + 30;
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
    if (logo) { ctx.drawImage(logo, (W - 260) / 2, y, 260, logoH); y += logoH + 20; }

    ctx.fillStyle = '#303133';
    ctx.font = `500 24px ${font}`;
    ctx.textAlign = 'center';
    const d = new Date(state.closedAt || Date.now());
    ctx.fillText(d.toLocaleString(rtl ? 'ar-TN' : 'fr-TN'), W / 2, y + 24);
    y += 50;
    ctx.strokeStyle = '#eaeaea'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
    y += 20;

    lines.forEach((l) => {
      const qty = l.mode === 'weight' ? `${l.grams} g` : `${l.qty} × ${Money.format(l.price)}`;
      ctx.textAlign = alignStart; ctx.fillStyle = '#303133';
      ctx.font = `500 26px ${font}`;
      ctx.fillText(fit(ctx, l.name, W - 2 * PAD - 190), start, y + 26);
      ctx.font = `400 20px ${font}`; ctx.fillStyle = '#777';
      ctx.fillText(`#${l.code} · ${qty}`, start, y + 52);
      ctx.textAlign = alignEnd; ctx.fillStyle = '#303133';
      ctx.font = `700 26px ${font}`;
      ctx.fillText(Money.format(Cart.subtotal(l)), end, y + 26);
      y += 64;
    });

    y += 10;
    ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
    y += 60;
    ctx.textAlign = alignStart; ctx.fillStyle = '#303133'; ctx.font = `700 34px ${font}`;
    ctx.fillText(I18n.t('total'), start, y);
    ctx.textAlign = alignEnd; ctx.fillStyle = '#d72128'; ctx.font = `700 44px ${font}`;
    ctx.fillText(Money.formatWithSymbol(state.total), end, y);
    y += 50;
    const bw = Math.min(bc.width, W - 2 * PAD);
    const bh = bc.height * bw / bc.width;
    ctx.drawImage(bc, (W - bw) / 2, y, bw, bh);
    return new Promise((res) => cv.toBlob(res, 'image/png'));
  }

  /** Génère et propose l'enregistrement (partage iOS ou téléchargement). */
  async function saveImage(state) {
    const blob = await build(state);
    const name = `recu-biscuit-${(state.closedAt || '').slice(0, 16).replace(/[:T]/g, '-')}.png`;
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
