/* Product display only. Native links, filters, and view switch retain their behavior. */
(() => {
  'use strict';
  const root = document.querySelector('.roma-catalog-stable') || document.querySelector('body.roma-catalog-product .site-shell');
  if (!root || !window.RomaUI?.icon) return;
  const lang = document.documentElement.lang.split('-')[0];
  const labels = {
    ar: ['الأقسام السابقة', 'الأقسام التالية', 'عرض الصنف'],
    ur: ['پچھلے زمرے', 'اگلے زمرے', 'مصنوعات دیکھیں'],
    en: ['Previous categories', 'Next categories', 'View product']
  };
  const [back, forward, details] = labels[lang] || labels.en;
  const search = root.querySelector('.roma-catalog-search input:not([type=hidden])');
  if (search) {
    const full = search.placeholder;
    const compact = { ar: 'الصنف أو SKU', en: 'Item or SKU', ur: 'مصنوعہ یا SKU' };
    if (!search.getAttribute('aria-label') && !search.labels?.length) search.setAttribute('aria-label', full);
    const small = matchMedia('(max-width: 520px)');
    const refresh = () => { search.placeholder = small.matches ? (compact[lang] || full) : full; };
    small.addEventListener('change', refresh);
    refresh();
  }
  const rail = root.querySelector('.roma-browse-categories');
  if (rail && rail.children.length > 1) {
    const bar = document.createElement('div');
    bar.className = 'market-rail';
    const rtl = getComputedStyle(rail).direction === 'rtl';
    const step = rtl ? -1 : 1;
    const button = (label, delta) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.title = label;
      control.setAttribute('aria-label', label);
      control.append(window.RomaUI.icon('chevron'));
      control.addEventListener('click', () => {
        const motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        rail.scrollBy({ left: step * delta * Math.max(110, rail.clientWidth * .72), behavior: motion ? 'instant' : 'smooth' });
      });
      return control;
    };
    const prev = button(back, -1);
    const next = button(forward, 1);
    rail.before(bar);
    bar.append(prev, rail, next);
    const sync = () => {
      const pos = Math.abs(rail.scrollLeft);
      prev.disabled = pos < 2;
      next.disabled = pos >= rail.scrollWidth - rail.clientWidth - 2;
      bar.classList.toggle('at-start', prev.disabled);
      bar.classList.toggle('at-end', next.disabled);
    };
    rail.addEventListener('scroll', sync, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(sync).observe(rail);
    const selected = rail.querySelector('a[aria-current="page"]');
    if (selected && selected !== rail.firstElementChild) {
      const item = selected.getBoundingClientRect();
      const frame = rail.getBoundingClientRect();
      rail.scrollLeft += item.left - frame.left - (frame.width - item.width) / 2;
    }
    sync();
  }
  for (const link of root.querySelectorAll('.p-bottom .round-btn')) {
    if (link.textContent.trim() !== '↗') continue;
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
  decorate('.roma-browse-intro', 'box', true);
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
