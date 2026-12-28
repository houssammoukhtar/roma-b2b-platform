(() => {
  'use strict';

  const words = {
    ar: {
      filters: 'البحث والتصفية', results: 'منتجات الجملة', grid: 'شبكة', list: 'قائمة',
      reset: 'إزالة الفلاتر', home: 'الرئيسية', catalog: 'كتالوج الجملة',
      search: 'بحث', categories: 'الأصناف', showFilters: 'الفلاتر',
      apply: 'فتح حساب أعمال', tracking: 'متابعة الطلب', review: 'مراجعة الطلبات',
      integrations: 'مركز التكاملات', desk: 'لوحة روما للأعمال', customer: 'حسابات الأعمال',
    },
    en: {
      filters: 'Search and filters', results: 'Wholesale products', grid: 'Grid', list: 'List',
      reset: 'Clear filters', home: 'Home', catalog: 'Wholesale catalog',
      search: 'Search', categories: 'Categories', showFilters: 'Filters',
      apply: 'Apply for an account', tracking: 'Track application', review: 'Review applications',
      integrations: 'Integrations', desk: 'Roma business dashboard', customer: 'Business accounts',
    },
    fr: {filters:'Recherche et filtres',results:'Produits de gros',grid:'Grille',list:'Liste',reset:'Effacer les filtres',search:'Rechercher',categories:'Catégories',showFilters:'Filtres'},
    de: {filters:'Suche und Filter',results:'Großhandelsprodukte',grid:'Raster',list:'Liste',reset:'Filter löschen',search:'Suchen',categories:'Kategorien',showFilters:'Filter'},
    es: {filters:'Búsqueda y filtros',results:'Productos al por mayor',grid:'Cuadrícula',list:'Lista',reset:'Borrar filtros',search:'Buscar',categories:'Categorías',showFilters:'Filtros'},
    ur: {
      filters: 'تلاش اور فلٹر', results: 'تھوک مصنوعات', grid: 'گرڈ', list: 'فہرست',
      reset: 'فلٹر صاف کریں', home: 'مرکزی صفحہ', catalog: 'تھوک کیٹلاگ',
      search: 'تلاش کریں', categories: 'اقسام', showFilters: 'فلٹرز',
      apply: 'کاروباری اکاؤنٹ کی درخواست', tracking: 'درخواست کی پیروی', review: 'درخواستوں کا جائزہ',
      integrations: 'انضمام کا مرکز', desk: 'روما کاروباری ڈیش بورڈ', customer: 'کاروباری اکاؤنٹس',
    },
  };
  const language = document.documentElement.lang.slice(0, 2) || 'ar';
  const text = {...words.en,...words[language]};
  const element = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  };

  const filters = document.querySelector('.site-shell .filters');
  if (filters && /\/catalog\/?$/.test(location.pathname)) {
    const listing = filters.closest('section');
    const form = filters.querySelector('form');
    const grid = listing?.querySelector('.product-grid');
    if (listing && form && !listing.classList.contains('roma-catalog-layout')) {
      const results = element('div', 'roma-catalog-results');
      const toolbar = element('div', 'roma-catalog-toolbar');
      const browse = element('div', 'roma-catalog-browse');
      const query = new URLSearchParams(location.search);
      const input = form.querySelector('[name="q"]');
      if (input) {
        form.id = 'romaCatalogFiltersForm';
        input.setAttribute('form', form.id);
        const search = element('div', 'roma-catalog-search');
        const submit = element('button', '', text.search);
        submit.type = 'submit';
        submit.setAttribute('form', form.id);
        search.append(input, submit);
        browse.append(search);
      }
      const category = form.querySelector('[name="category"]');
      if (category?.options.length > 1) {
        const categories = element('nav', 'roma-category-links');
        categories.setAttribute('aria-label', text.categories);
        for (const option of category.options) {
          const url = new URL(location.href);
          if (option.value) url.searchParams.set('category', option.value);
          else url.searchParams.delete('category');
          url.searchParams.delete('page');
          url.searchParams.delete('p');
          const link = element('a', '', option.textContent);
          link.href = url.pathname + url.search;
          if (option.selected) link.setAttribute('aria-current', 'page');
          categories.append(link);
        }
        browse.append(categories);
      }
      filters.id = 'romaCatalogFilters';
      const filterToggle = element('button', 'roma-catalog-filter-toggle', text.showFilters);
      filterToggle.type = 'button';
      filterToggle.setAttribute('aria-controls', filters.id);
      filterToggle.setAttribute('aria-expanded', String(query.has('brand') || query.has('category')));
      filterToggle.addEventListener('click', () => {
        const expanded = filterToggle.getAttribute('aria-expanded') === 'true';
        filterToggle.setAttribute('aria-expanded', String(!expanded));
      });
      browse.append(filterToggle);
      const count = listing.querySelector('.results-count');
      const titleGroup = element('div', 'roma-catalog-result-title');
      titleGroup.append(element('h2', '', text.results));
      if (count) titleGroup.append(count);
      toolbar.append(titleGroup);
      if (grid) {
        const layout = element('div', 'roma-view-switch');
        layout.setAttribute('role', 'group');
        layout.setAttribute('aria-label', text.results);
        for (const view of ['grid', 'list']) {
          const button = element('button', '', text[view]);
          button.type = 'button';
          button.setAttribute('aria-pressed', String(view === 'grid'));
          button.addEventListener('click', () => {
            grid.classList.toggle('roma-product-list', view === 'list');
            for (const option of layout.querySelectorAll('button')) {
              option.setAttribute('aria-pressed', String(option === button));
            }
          });
          layout.append(button);
        }
        toolbar.append(layout);
      }
      for (const child of [...listing.childNodes]) {
        if (child !== filters) results.append(child);
      }
      results.prepend(toolbar);
      filters.prepend(element('h2', 'roma-filter-title', text.filters));
      if (['q', 'category', 'brand'].some(parameter => query.get(parameter))) {
        const clear = element('a', 'roma-filter-reset', text.reset);
        clear.href = location.pathname;
        form.append(clear);
      }
      listing.classList.add('roma-catalog-layout');
      listing.prepend(browse);
      listing.append(results);
      document.body.classList.add('roma-catalog-page');
    }
  }
  if (/\/product\/[^/]+\/?$/.test(location.pathname) && document.querySelector('.product-info')) {
    document.body.classList.add('roma-catalog-product');
  }
  if (/\/(?:about|contact)\/?$/.test(location.pathname) && document.querySelector('.static-content')) {
    document.body.classList.add('roma-company-static');
  }

  const page = document.body.dataset.page;
  if (!['review', 'status'].includes(page)) return;
  const card = document.querySelector('.apply-card');
  if (!card || card.parentElement.classList.contains('roma-dashboard-shell')) return;
  const staff = page === 'review';
  const sidebar = element('aside', 'roma-dashboard-aside');
  const nav = element('nav', 'roma-dashboard-nav');
  nav.setAttribute('aria-label', staff ? text.desk : text.customer);
  const brand = element('div', 'roma-dashboard-brand');
  brand.append(element('b', '', 'ROMA B2B'), element('span', '', staff ? text.desk : text.customer));
  const entries = staff ? [
    ['review', '/business/review.html', '◫'],
    ['home', '/', '⌂'],
  ] : [
    ['tracking', '/business/status.html', '◫'],
    ['apply', '/business/apply.html', '+'],
    ['catalog', '/' + (language === 'ur' ? 'en' : language) + '/catalog', '◇'],
    ['home', '/', '⌂'],
  ];
  for (const [key, path, symbol] of entries) {
    const link = element('a', '', text[key]);
    const destination = new URL(path, location.origin);
    if (path.startsWith('/business/') || path === '/roma-integrations/') {
      destination.searchParams.set('lang', language);
    }
    link.href = destination.pathname + destination.search;
    if (location.pathname === path) link.setAttribute('aria-current', 'page');
    const icon = element('span', '', symbol);
    icon.setAttribute('aria-hidden', 'true');
    link.prepend(icon);
    nav.append(link);
  }
  sidebar.append(brand, nav);
  card.parentElement.classList.add('roma-dashboard-shell');
  card.before(sidebar);
})();
