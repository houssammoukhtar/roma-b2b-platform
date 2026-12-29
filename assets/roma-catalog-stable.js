(() => {
  'use strict';
  const shell = document.querySelector('.roma-catalog-stable');
  if (!shell) return;

  const view = shell.querySelector('.roma-view-switch');
  const grid = shell.querySelector('.product-grid');
  if (grid) {
    view.hidden = false;
    view.addEventListener('click', event => {
      const button = event.target.closest('[data-view]');
      if (!button) return;
      grid.classList.toggle('roma-product-list', button.dataset.view === 'list');
      for (const option of view.querySelectorAll('button')) option.setAttribute('aria-pressed', String(option === button));
    });
  }
})();
