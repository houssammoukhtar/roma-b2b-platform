/* Product display only. Native links, filters, and view switch retain their behavior. */
(() => {
  'use strict';
  const root = document.querySelector('.roma-catalog-stable') || document.querySelector('body.roma-catalog-product .site-shell');
  if (!root || !window.RomaUI?.icon) return;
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
