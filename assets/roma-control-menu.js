(() => {
  'use strict';

  const navigation = document.querySelector('#cc-navigation');
  if (!navigation) return;
  const sidebar = navigation.closest('#cc-sidebar');

  const locales = ['ar', 'en', 'ur'];
  const selected = new URLSearchParams(location.search).get('lang') || document.documentElement.lang;
  const locale = locales.includes(selected) ? selected : 'ar';
  const localize = (text) => text[locales.indexOf(locale)];
  const overview = ['نظرة عامة', 'Overview', 'جائزہ'];
  const groups = [
    {
      key: 'daily',
      title: ['التشغيل اليومي', 'Daily operations', 'روزمرہ آپریشنز'],
      views: ['module:customers', 'module:operations', 'module:catalog'],
    },
    {
      key: 'site',
      title: ['الموقع والمحتوى', 'Website and content', 'ویب سائٹ اور مواد'],
      views: ['appearance', 'sections', 'pages', 'navigation', 'categories', 'module:articles', 'module:media'],
    },
    {
      key: 'channels',
      title: ['القنوات واللغات', 'Channels and languages', 'چینلز اور زبانیں'],
      views: ['channels', 'translations', 'module:translations', 'module:google'],
    },
    {
      key: 'tools',
      title: ['أدوات الإدارة', 'Administration tools', 'انتظامی ٹولز'],
      views: ['module:bulk'],
    },
  ];
  const names = {
    overview,
    'module:customers': ['العملاء والطلبات', 'Customers and orders', 'صارفین اور آرڈرز'],
    'module:operations': ['الموظفون والاعتمادات', 'Staff and approvals', 'عملہ اور منظوری'],
    'module:catalog': ['المنتجات والمخزون', 'Products and stock', 'مصنوعات اور اسٹاک'],
    appearance: ['مظهر الموقع', 'Website appearance', 'ویب سائٹ کی ظاہری شکل'],
    sections: ['أقسام الرئيسية', 'Homepage sections', 'مرکزی صفحے کے حصے'],
    pages: ['الصفحات', 'Pages', 'صفحات'],
    navigation: ['القوائم والروابط', 'Menus and links', 'مینو اور لنکس'],
    categories: ['التصنيفات', 'Categories', 'زمرے'],
    'module:articles': ['المدونة والمحتوى', 'Articles and content', 'مضامین اور مواد'],
    'module:media': ['مكتبة الصور', 'Media library', 'میڈیا لائبریری'],
    channels: ['قنوات البيع والتواصل', 'Sales and contact channels', 'سیلز اور رابطے کے چینلز'],
    translations: ['اللغات والترجمة', 'Languages and translation', 'زبانیں اور ترجمہ'],
    'module:translations': ['تغطية المحتوى باللغات', 'Content language coverage', 'مواد کی زبانوں کی کوریج'],
    'module:google': ['Google والسيو', 'Google and SEO', 'گوگل اور SEO'],
    'module:bulk': ['الاستيراد والتصدير', 'Import and export', 'درآمد اور برآمد'],
  };
  const expanded = new Map([['daily', true]]);

  function externalLink(path, title) {
    const link = document.createElement('a');
    link.className = 'roma-control-link';
    const url = new URL(path, location.origin);
    url.searchParams.set('lang', locale);
    link.href = url.pathname + url.search;
    link.textContent = localize(title);
    return link;
  }

  const observer = new MutationObserver(updateNavigation);

  function updateNavigation() {
    const original = [...navigation.querySelectorAll(':scope > a.cc-nav-item')];
    if (!original.length) return;
    const items = new Map(original.map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
    const active = original.find((link) => link.getAttribute('aria-current') === 'page');
    const ordered = document.createDocumentFragment();

    function append(view, container) {
      const item = items.get(view);
      if (!item) return;
      const caption = item.querySelector(':scope > span');
      if (caption && names[view]) caption.textContent = localize(names[view]);
      container.append(item);
      items.delete(view);
    }

    observer.disconnect();
    append('overview', ordered);
    for (const {key, title, views} of groups) {
      const section = document.createElement('details');
      section.className = 'roma-control-group';
      const heading = document.createElement('summary');
      heading.textContent = localize(title);
      section.append(heading);
      for (const view of views) append(view, section);
      if (key === 'daily') {
        heading.after(externalLink('/business/review.html', ['قائمة اعتماد الطلبات', 'Application approval queue', 'درخواستوں کی منظوری']));
      } else if (key === 'tools') {
        section.append(externalLink('/roma-integrations/', ['مركز التكاملات', 'Integration center', 'انضمام مرکز']));
        section.append(externalLink('/business/document-review.html', ['إعدادات فحص المستندات', 'Document screening settings', 'دستاویزات کی جانچ کی ترتیبات']));
      }
      if (section.children.length === 1) continue;
      section.open = Boolean(expanded.get(key) || (active && section.contains(active)));
      heading.addEventListener('click', () => expanded.set(key, !section.open));
      ordered.append(section);
    }
    ordered.append(...items.values());
    navigation.replaceChildren(ordered);
    sidebar.classList.add('roma-control-sidebar');
    observer.observe(navigation, {childList: true});
  }

  observer.observe(navigation, {childList: true});
  updateNavigation();

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !sidebar.classList.contains('open')) return;
    const controls = [...sidebar.querySelectorAll('a[href], button:not(:disabled), summary')]
      .filter((control) => {
        const closedGroup = control.closest('details:not([open])');
        return (!closedGroup || control === closedGroup.firstElementChild)
          && control.getClientRects().length && getComputedStyle(control).visibility === 'visible';
      });
    const first = controls[0];
    const last = controls.at(-1);
    if (!first) return;

    event.stopImmediatePropagation();
    const focused = document.activeElement;
    if (!sidebar.contains(focused) || (event.shiftKey ? focused === first : focused === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }, true);
})();
