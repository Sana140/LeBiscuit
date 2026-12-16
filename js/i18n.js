/**
 * Traductions : français et arabe tunisien (derja, écriture arabe, RTL).
 * Usage HTML : data-i18n="cle" (texte), data-i18n-ph="cle" (placeholder),
 *              data-i18n-aria="cle" (aria-label).
 */
const I18n = (() => {
  const dict = {
    fr: {
      appName: 'Biscuit Scan',
      scan: 'Scanner',
      startCamera: 'Démarrer la caméra',
      stopCamera: 'Arrêter la caméra',
      cameraHint: 'Visez le code-barres dans le cadre',
      cameraError: "Impossible d'accéder à la caméra. Autorisez la caméra pour ce site dans Réglages › Safari, puis réessayez.",
      cameraNeedsHttps: 'La caméra nécessite une connexion HTTPS.',
      manualPlaceholder: 'Code ou nom du produit',
      add: 'Ajouter',
      cart: 'Panier',
      emptyCart: 'Le panier est vide. Scannez un article pour commencer.',
      items: 'articles',
      total: 'Total',
      closeCart: 'Fermer le panier',
      clearCart: 'Vider le panier',
      confirmClose: 'Fermer le panier ? Il ne sera plus modifiable.',
      confirmClear: 'Vider tout le panier ?',
      confirmDelete: 'Supprimer cet article ?',
      description: 'Description',
      barcode: 'Code',
      unitPrice: 'Prix unitaire',
      pricePer: 'Prix pour',
      quantity: 'Quantité',
      weight: 'Poids (g)',
      subtotal: 'Sous-total',
      delete: 'Supprimer',
      perPiece: 'pièce',
      added: 'Ajouté',
      weightTitle: 'Poids de l’article',
      weightPrompt: 'Entrez le poids en grammes',
      ok: 'Valider',
      cancel: 'Annuler',
      unknownTitle: 'Article introuvable',
      unknownText: 'Ce code n’est pas dans le catalogue. Saisissez-le : il sera mémorisé pour les prochains scans.',
      soldBy: 'Vendu',
      byUnit: 'à la pièce',
      byWeight: 'au kilo',
      priceDT: 'Prix (DT)',
      pricePerKg: 'Prix au kg (DT)',
      save: 'Enregistrer',
      invalidPrice: 'Prix invalide',
      invalidWeight: 'Poids invalide',
      required: 'Champ obligatoire',
      closedTitle: 'Total à payer',
      scanAtCheckout: 'Présentez ce code-barres à la caisse',
      maxBrightness: 'Luminosité max',
      brightnessTip: 'Montez la luminosité au maximum (Centre de contrôle : glissez depuis le coin en haut à droite) pour que la caisse lise le code.',
      saveReceipt: 'Enregistrer le reçu',
      newCart: 'Nouveau panier',
      confirmNew: 'Commencer un nouveau panier ? Le panier actuel sera effacé.',
      receipt: 'Reçu',
      date: 'Date',
      labels: 'Planche d’étiquettes',
      offlineReady: 'Disponible hors ligne',
      notFoundSearch: 'Aucun produit trouvé',
      wakeLockOff: 'Mise en veille non bloquée : gardez l’écran actif.',
      receiptSaved: 'Reçu prêt',
      barcodeError: 'Montant incompatible avec le format du code-barres (voir config.js).',
    },
    ar: {
      appName: 'بيسكوي سكان',
      scan: 'سكاني',
      startCamera: 'شعّل الكاميرا',
      stopCamera: 'طفّي الكاميرا',
      cameraHint: 'حط الكود-بار وسط الإطار',
      cameraError: 'ما نجمتش نحلّ الكاميرا. اسمح بالكاميرا للموقع هذا في Réglages › Safari وعاود.',
      cameraNeedsHttps: 'الكاميرا تستحق HTTPS.',
      manualPlaceholder: 'الكود ولا إسم المنتوج',
      add: 'زيد',
      cart: 'السلّة',
      emptyCart: 'السلّة فارغة. سكاني منتوج باش تبدا.',
      items: 'منتوجات',
      total: 'المجموع',
      closeCart: 'سكّر السلّة',
      clearCart: 'فرّغ السلّة',
      confirmClose: 'تحب تسكّر السلّة؟ ما عادش تنجم تبدّل فيها.',
      confirmClear: 'تحب تفرّغ السلّة الكل؟',
      confirmDelete: 'تحب تفسّخ المنتوج هذا؟',
      description: 'الإسم',
      barcode: 'الكود',
      unitPrice: 'سوم الحبّة',
      pricePer: 'السوم لـ',
      quantity: 'العدد',
      weight: 'الوزن (غ)',
      subtotal: 'المجموع الفرعي',
      delete: 'فسّخ',
      perPiece: 'حبّة',
      added: 'تزاد',
      weightTitle: 'وزن المنتوج',
      weightPrompt: 'اكتب الوزن بالغرام',
      ok: 'تمّ',
      cancel: 'بطّل',
      unknownTitle: 'المنتوج موش موجود',
      unknownText: 'الكود هذا موش في القائمة. اكتب الإسم والسوم، باش نتفكروه المرة الجاية.',
      soldBy: 'يتباع',
      byUnit: 'بالحبّة',
      byWeight: 'بالكيلو',
      priceDT: 'السوم (د.ت)',
      pricePerKg: 'سوم الكيلو (د.ت)',
      save: 'سجّل',
      invalidPrice: 'السوم موش صحيح',
      invalidWeight: 'الوزن موش صحيح',
      required: 'لازم تعمّرها',
      closedTitle: 'المجموع الي لازم يتخلّص',
      scanAtCheckout: 'ورّي الكود-بار هذا في الكاسة',
      maxBrightness: 'الضوّ على الآخر',
      brightnessTip: 'طلّع ضوّ التليفون للآخر (من Centre de contrôle، اسحب من الركن الفوقاني على اليمين) باش الكاسة تقرا الكود.',
      saveReceipt: 'سجّل الوصل تصويرة',
      newCart: 'سلّة جديدة',
      confirmNew: 'تحب تبدا سلّة جديدة؟ السلّة هذي باش تتفسخ.',
      receipt: 'وصل',
      date: 'التاريخ',
      labels: 'ورقة الإتيكيتات',
      offlineReady: 'يخدم بلاش إنترنت',
      notFoundSearch: 'حتى منتوج ما لقيناه',
      wakeLockOff: 'الشاشة تنجم تطفى: خلّيها شاعلة.',
      receiptSaved: 'الوصل حاضر',
      barcodeError: 'المبلغ ما يمشيش مع شكل الكود-بار (شوف config.js).',
    },
  };

  const KEY = () => window.APP_CONFIG.storagePrefix + 'lang';
  let lang = localStorage.getItem(KEY()) || window.APP_CONFIG.defaultLang || 'fr';

  const t = (key) => (dict[lang] && dict[lang][key]) || dict.fr[key] || key;

  /** Applique la langue à tout le document. */
  function apply(root = document) {
    document.documentElement.lang = lang === 'ar' ? 'ar-TN' : 'fr';
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  }

  function set(newLang) {
    lang = newLang;
    localStorage.setItem(KEY(), lang);
    apply();
  }

  return { t, apply, set, get lang() { return lang; } };
})();
