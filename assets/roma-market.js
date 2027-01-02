/* Product display only. Native links, filters, and view switch retain their behavior. */
(() => {
  'use strict';
  const root = document.querySelector('.roma-catalog-stable') || document.querySelector('body.roma-catalog-product .site-shell');
  if (!root || !window.RomaUI?.icon) return;
  const lang = document.documentElement.lang.split('-')[0];
  const labels = {
    ar: ['الأقسام السابقة', 'الأقسام التالية', 'عرض الصنف'],
    ur: ['پچھلے زمرے', 'اگلے زمرے', 'مصنوعات دیکھیں'],
    es: ['Categorías anteriores', 'Categorías siguientes', 'Ver producto'],
    fr: ['Catégories précédentes', 'Catégories suivantes', 'Voir le produit'],
    de: ['Vorherige Kategorien', 'Nächste Kategorien', 'Artikel ansehen'],
    en: ['Previous categories', 'Next categories', 'View product']
  };
  const [back, forward, details] = labels[lang] || labels.en;
  const [enlarge, close, viewLabel] = ({
    ar: ['تكبير صورة الصنف', 'إغلاق الصورة', 'طريقة عرض الأصناف'],
    ur: ['تصویر بڑی کریں', 'تصویر بند کریں', 'مصنوعات دکھانے کا طریقہ'],
    es: ['Ampliar imagen', 'Cerrar imagen', 'Vista de productos'],
    fr: ['Agrandir la photo', 'Fermer la photo', 'Affichage des produits'],
    de: ['Produktbild vergrößern', 'Bild schließen', 'Produktansicht'],
    en: ['Enlarge product image', 'Close image', 'Product display']
  })[lang] || ['Enlarge product image', 'Close image', 'Product display'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const view = root.querySelector('.roma-view-switch');
  const grid = root.querySelector('.product-grid');
  if (view && grid) {
    grid.id ||= 'roma-market-products';
    view.setAttribute('role', 'group');
    view.setAttribute('aria-label', viewLabel);
    view.querySelectorAll('button').forEach(button => button.setAttribute('aria-controls', grid.id));
  }
  const search = root.querySelector('.roma-catalog-search input:not([type=hidden])');
  if (search) {
    search.enterKeyHint = 'search';
    search.autocapitalize = 'off';
    search.spellcheck = false;
    const full = search.placeholder;
    const compact = { ar: 'الصنف أو SKU', en: 'Item or SKU', ur: 'مصنوعہ یا SKU' };
    if (!search.getAttribute('aria-label') && !search.labels?.length) search.setAttribute('aria-label', full);
    const small = matchMedia('(min-width: 360px) and (max-width: 520px)');
    const refresh = () => { search.placeholder = small.matches ? (compact[lang] || full) : full; };
    small.addEventListener('change', refresh);
    refresh();
  }
  const rail = root.querySelector('.roma-browse-categories');
  if (rail && rail.children.length > 1) {
    rail.id ||= 'roma-market-categories';
    const bar = document.createElement('div');
    bar.className = 'market-rail';
    const rtl = getComputedStyle(rail).direction === 'rtl';
    const choices = [...rail.querySelectorAll('a')];
    const step = rtl ? -1 : 1;
    const align = (index, animate = false) => {
      // Measure distances between actual chips so fractional gaps never accumulate.
      const first = choices[0].getBoundingClientRect();
      const target = choices[index].getBoundingClientRect();
      rail.scrollTo({ left: target.left - first.left, behavior: animate && !reduced.matches ? 'smooth' : 'instant' });
    };
    const button = (label, delta) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.title = label;
      control.setAttribute('aria-label', label);
      control.setAttribute('aria-controls', rail.id);
      control.append(window.RomaUI.icon('chevron'));
      control.addEventListener('click', () => {
        const stride = Math.abs(choices[1].offsetLeft - choices[0].offsetLeft) || 1;
        const index = Math.round(Math.abs(rail.scrollLeft) / stride);
        const count = Math.max(1, Math.round(rail.clientWidth / stride));
        align(Math.max(0, Math.min(index + delta * count, choices.length - 1)), true);
      });
      return control;
    };
    const prev = button(back, -1);
    const next = button(forward, 1);
    rail.before(bar);
    bar.append(prev, rail, next);
    const sync = () => {
      const pos = Math.abs(rail.scrollLeft);
      const limit = rail.scrollWidth - rail.clientWidth;
      if (prev.disabled !== (pos < 2)) prev.disabled = pos < 2;
      if (next.disabled !== (pos >= limit - 2)) next.disabled = pos >= limit - 2;
    };
    rail.addEventListener('scroll', sync, { passive: true });
    rail.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const current = choices.indexOf(event.target);
      if (current < 0) return;
      const index = { Home: 0, End: choices.length - 1, ArrowLeft: current - step, ArrowRight: current + step }[event.key];
      if (!Number.isInteger(index)) return;
      event.preventDefault();
      choices[index]?.focus();
    });
    if (window.ResizeObserver) new ResizeObserver(sync).observe(rail);
    const selected = rail.querySelector('a[aria-current="page"]');
    if (selected && selected !== rail.firstElementChild) align(choices.indexOf(selected));
    sync();
  }
  // Reuse the displayed photo only. No alternative image endpoint or third-party viewer.
  const stage = root.querySelector('.product-main .photo-stage');
  const image = stage?.querySelector('img.product-photo-main');
  if (image && 'HTMLDialogElement' in window && !stage.querySelector('.market-enlarge')) {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'market-enlarge';
    trigger.title = enlarge;
    trigger.setAttribute('aria-label', enlarge);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.append(window.RomaUI.icon('search'));
    const available = () => { trigger.hidden = !image.naturalWidth; };
    image.addEventListener('load', available);
    image.addEventListener('error', available);
    available();
    stage.append(trigger);
    trigger.addEventListener('click', () => {
      if (!image.naturalWidth) return;
      const dialog = document.createElement('dialog');
      dialog.className = 'market-photo-dialog';
      dialog.setAttribute('aria-label', root.querySelector('h1')?.textContent.trim() || enlarge);
      const dismiss = document.createElement('button');
      dismiss.type = 'button';
      dismiss.autofocus = true;
      dismiss.setAttribute('aria-label', close);
      dismiss.title = close;
      dismiss.append(window.RomaUI.icon('close'));
      const photo = new Image();
      photo.alt = image.alt;
      const full = new URL(image.currentSrc || image.src, location.href);
      if (full.origin === location.origin && full.pathname === '/roma-media.php') full.searchParams.delete('w');
      photo.src = full.href;
      photo.addEventListener('error', () => { photo.src = image.currentSrc || image.src; }, {once:true});
      dialog.append(dismiss, photo);
      document.body.append(dialog);
      dismiss.addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
      dialog.addEventListener('close', () => dialog.remove(), {once:true});
      dialog.showModal();
    });
  }
  for (const link of root.querySelectorAll('.p-bottom .round-btn')) {
    if (/[\p{L}\p{N}]/u.test(link.textContent)) continue;
    link.textContent = details;
    const name = link.closest('.p-card')?.querySelector('h3')?.textContent.trim();
    link.setAttribute('aria-label', name ? details + ' · ' + name : details);
  }
  function decorate(selector, name, append = false) {
    for (const element of root.querySelectorAll(selector)) {
      if (element.querySelector(':scope > svg')) continue;
      const icon = window.RomaUI.icon(name);
      if (!icon) continue;
      icon.classList.add('market-icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.setAttribute('focusable', 'false');
      if (element.matches('.roma-view-switch button,.roma-catalog-search button')) {
        const label = element.textContent.trim();
        if (!element.hasAttribute('aria-label')) element.setAttribute('aria-label', label);
        if (!element.title) element.title = label;
      }
      if (append) element.append(icon);
      else element.prepend(icon);
    }
  }
  if (!root.querySelector('.trade-segments')) decorate('.roma-browse-intro', 'box', true);
  for (const node of root.querySelectorAll('[data-market]')) {
    const key = node.dataset.market;
    const glyph = window.RomaUI.icon(node.hasAttribute('aria-current') ? 'check' : 'store');
    const line = {
      dining: 'M4 3v5a4 4 0 0 0 8 0V3M8 3v18M19 21V3c-2 1-3.5 5-3.5 9H19',
      hotels: 'M2 19h20M4 16a8 8 0 0 1 16 0H4ZM12 8V5M10 5h4'
    }[key];
    if (line && !node.hasAttribute('aria-current')) glyph.querySelector('path').setAttribute('d', line);
    node.prepend(glyph);
  }
  decorate('.roma-catalog-search button', 'search');
  decorate('.roma-stable-filter', 'filter');
  decorate('.roma-filter-fields button', 'check');
  decorate('.roma-applied-filters a', 'rotate');
  decorate('.roma-browse-categories a:first-child', 'layers');
  decorate('.roma-browse-categories a[aria-current="page"]:not(:first-child)', 'check');
  decorate('.roma-view-switch [data-view="grid"]', 'grid');
  decorate('.roma-view-switch [data-view="list"]', 'list');
  decorate('.p-bottom .round-btn', 'eye');
  decorate('.product-info .eyebrow', 'tag');
  decorate('.spec-list .sku', 'hash');
  decorate('.product-info .spec-list > div:nth-child(2) > span', 'bottle');
  decorate('.product-info .spec-list .roma-carton-units > span', 'box');
  decorate('.product-info .actions .action-primary', 'grid');
  decorate('.product-info .actions .action-ghost', 'layers');
  decorate('.roma-product-description summary', 'info');
})();
