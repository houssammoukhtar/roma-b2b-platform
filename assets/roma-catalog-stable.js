(() => {
  'use strict';
  const shell = document.querySelector('.roma-catalog-stable');
  if (!shell) return;

  const view = shell.querySelector('.roma-view-switch');
  const grid = shell.querySelector('.product-grid');
  if (view && grid) {
    const setting = 'roma.catalog.view';
    const render = mode => {
      grid.classList.toggle('roma-product-list', mode === 'list');
      for (const option of view.querySelectorAll('[data-view]')) {
        option.setAttribute('aria-pressed', String(option.dataset.view === mode));
      }
    };
    const restore = () => {
      try { render(localStorage.getItem(setting) === 'list' ? 'list' : 'grid'); }
      catch { /* The default markup also works when browser storage is restricted. */ }
    };
    restore();
    window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
    view.hidden = false;
    view.addEventListener('click', event => {
      const button = event.target.closest('[data-view]');
      if (!button) return;
      render(button.dataset.view);
      try { localStorage.setItem(setting, button.dataset.view); }
      catch { /* Display mode still works on this page. */ }
    });
  }

  const form = shell.querySelector('#romaCatalogFiltersForm');
  const category = form?.querySelector('select[name="category"]');
  const brand = form?.querySelector('select[name="brand"]');
  if (category && brand) {
    const choices = [...category.querySelectorAll('option[data-brands]')];
    const valid = new Map(choices.map(option => [option.value, new Set(JSON.parse(option.dataset.brands))]));
    const update = () => {
      for (const option of choices) {
        option.disabled = Boolean(brand.value && !option.selected && !valid.get(option.value).has(brand.value));
      }
      const makers = valid.get(category.value);
      for (const option of brand.options) {
        option.disabled = Boolean(makers && option.value && !option.selected && !makers.has(option.value));
      }
    };
    update();
    form.addEventListener('change', update);
    window.addEventListener('pageshow', update);
  }
})();
