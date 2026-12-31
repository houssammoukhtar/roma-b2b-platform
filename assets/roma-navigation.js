(() => {
  'use strict';
  if (!window.HTMLDialogElement || document.querySelector('.roma-nav-dialog')) return;

  const words = {
    ar: ['قائمة التنقل', 'إغلاق القائمة', 'الرئيسية', 'الكتالوج', 'فتح حساب أعمال', 'متابعة الطلب', 'دخول الموظفين', 'روما B2B', 'لوحة روما', 'مركز التكاملات', 'حساب العميل', 'عن روما', 'تواصل معنا'],
    en: ['Navigation menu', 'Close menu', 'Home', 'Catalog', 'Open a business account', 'Track your application', 'Staff sign-in', 'Roma B2B', 'Roma dashboard', 'Integrations', 'Customer account', 'About Roma', 'Contact us'],
    ur: ['نیویگیشن مینو', 'مینو بند کریں', 'ہوم', 'کیٹلاگ', 'کاروباری اکاؤنٹ کھولیں', 'درخواست دیکھیں', 'عملے کا سائن ان', 'روما بی ٹو بی', 'روما ڈیش بورڈ', 'انضمام', 'صارف کا اکاؤنٹ', 'روما کا تعارف', 'رابطہ کریں']
  };
  const locale = () => document.documentElement.lang.toLowerCase().split('-')[0] || 'ar';
  const copy = index => (words[locale()] || words.en)[index];
  const element = (tag, className) => Object.assign(document.createElement(tag), {className});
  const publicHeader = document.querySelector('.site-shell .site-header, .roma-company .site-header');
  const originalMenu = publicHeader?.querySelector('.menu-toggle, #mobileToggle');
  const staffMenu = document.querySelector('#staffHeaderToggle');
  const staffLinks = document.querySelector('#staffHeaderLinks');
  const placement = document.querySelector('.desk-top-actions, .roma-customer-header-actions, .customer-header-actions, .header-actions, .site-header .header-inner, .site-shell .site-header, .roma-login-page .flow-card, .cc-topbar, .cms-head, .ops-header, .studio-layout .top, body:has(.import-box) .top') || document.body;

  const existingToggle = publicHeader?.querySelector('[data-roma-server-toggle]');
  const toggle = existingToggle || element('button', 'roma-nav-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', 'romaNavigation');
  toggle.setAttribute('aria-haspopup', 'dialog');
  toggle.setAttribute('aria-expanded', 'false');
  if (placement === document.body) toggle.classList.add('roma-nav-floating');
  if (existingToggle) {
    // Already in its final layout position before navigation initializes.
  } else if (originalMenu) {
    toggle.classList.add('roma-nav-public-toggle');
    const publicActions = publicHeader.querySelector('.header-actions');
    if (publicActions) publicActions.append(toggle);
    else originalMenu.before(toggle);
  } else {
    placement.prepend(toggle);
  }

  const dialog = element('dialog', 'roma-nav-dialog');
  dialog.id = 'romaNavigation';
  dialog.setAttribute('aria-labelledby', 'romaNavigationTitle');
  const header = element('div', 'roma-nav-head');
  const title = document.createElement('strong');
  title.id = 'romaNavigationTitle';
  const close = element('button', 'roma-nav-close');
  close.type = 'button';
  close.textContent = '×';
  header.append(title, close);
  const navigation = element('nav', 'roma-nav-items');
  dialog.append(header, navigation);
  document.body.append(dialog);
  if (staffMenu && staffLinks) {
    const language = staffLinks.querySelector('select');
    if (language) staffMenu.before(language);
    dialog.insertBefore(staffLinks, navigation);
    staffMenu.classList.add('roma-nav-replaced');
    document.body.classList.add('roma-staff-nav-ready');
  }

  const localized = path => {
    const url = new URL(path, location.origin);
    url.searchParams.set('lang', locale());
    return url.href;
  };
  function link(text, href, checkCurrent = true) {
    const anchor = document.createElement('a');
    anchor.textContent = text;
    anchor.href = href;
    const target = new URL(href, location.href);
    if (checkCurrent && target.pathname === location.pathname && !target.hash) anchor.setAttribute('aria-current', 'page');
    anchor.addEventListener('click', dismiss);
    return anchor;
  }
  function rebuild() {
    navigation.replaceChildren();
    navigation.setAttribute('aria-label', copy(0));
    const staffLinks = document.querySelector('#deskJourney a')
      ? '#deskJourney a, #staffManagement a, #staffManagement button, #staffTools a'
      : '#staffGroups a, #staffGroups button';
    for (const original of document.querySelectorAll(staffLinks+', #customerAccountNav a')) {
      if (!original.textContent.trim()) continue;
      if (original.closest('#statusApp[hidden]')) continue;
      if (original instanceof HTMLAnchorElement) {
        const clone = link(original.textContent.trim(), original.href, false);
        if (original.hasAttribute('aria-current')) clone.setAttribute('aria-current', 'page');
        navigation.append(clone);
      } else {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = original.textContent.trim();
        if (original.hasAttribute('aria-current')) button.setAttribute('aria-current', 'page');
        button.addEventListener('click', () => { dismiss(); original.click(); });
        navigation.append(button);
      }
    }
    const workspaceLinks = new Set();
    for (const original of document.querySelectorAll('.cc-sidebar a[href], .cms-side a[href], .ops-side a[href], .studio-layout .side-nav a[href], .workspace .sidebar a[href]')) {
      const target = new URL(original.href, location.href);
      const label = original.textContent.trim();
      if (!label || target.origin !== location.origin || workspaceLinks.has(target.href)) continue;
      workspaceLinks.add(target.href);
      navigation.append(link(label, target.href));
    }
    if (document.body.classList.contains('roma-doc-config')) navigation.append(
      link(copy(8), localized('/business/review.html?view=management')),
      link(copy(9), localized('/roma-integrations/'))
    );

    const storefrontLocale = ['ar', 'en', 'ur', 'fr', 'de', 'es'].includes(locale()) ? locale() : 'ar';
    const customerSurface = document.body.matches('.roma-customer-chrome, .roma-customer-order-portal');
    const publicLinks = [[2,'/'], [3,`/${storefrontLocale}/catalog`], [11,`/${storefrontLocale}/about`], [12,`/${storefrontLocale}/contact`]];
    const staffEntry = document.body.dataset.loginAudience === 'staff';
    if (!staffEntry && document.body.dataset.romaSignedInCustomer === 'true') {
      publicLinks.push([10,'/business/status.html']);
    } else if (!staffEntry) {
      publicLinks.push([4,'/business/apply.html'], [5,'/business/status.html'], [10,'/business/login.html']);
      if (!customerSurface) publicLinks.push([6,'/business/staff-login.php']);
    }
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = copy(7);
    const publicTargets = new Set();
    function addPublicLink(text, href) {
      const target = new URL(href, location.href);
      if (!text || target.origin !== location.origin || !['http:', 'https:'].includes(target.protocol)) return;
      target.searchParams.delete('lang');
      const page = target.pathname === '/' + storefrontLocale + '/' ? '/' : target.pathname;
      const key = page.replace(/\/$/, '') + target.search + target.hash;
      if (publicTargets.has(key)) return;
      publicTargets.add(key);
      section.append(link(text, href));
    }
    section.append(heading);
    const originalLinks = publicHeader?.querySelectorAll('.main-nav a[href], #mobileMenu a[href]') || [];
    for (const original of [...document.querySelectorAll('.roma-customer-header-nav a[href]'), ...originalLinks]) {
      const url = new URL(original.href, location.href);
      if (customerSurface && /^\/business\/(?:apply|login)\.html$/.test(url.pathname)) continue;
      addPublicLink(original.textContent.trim(), url.href);
    }
    for (const [label,path] of publicLinks) addPublicLink(copy(label), path.startsWith('/' + storefrontLocale + '/') ? path : localized(path));
    navigation.append(section);
  }

  function translate() {
    toggle.textContent = copy(0);
    toggle.setAttribute('aria-label', copy(0));
    title.textContent = copy(0);
    close.setAttribute('aria-label', copy(1));
  }
  translate();
  new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  function dismiss() {
    toggle.setAttribute('aria-expanded', 'false');
    if (dialog.open) dialog.close();
  }
  toggle.addEventListener('click', () => {
    rebuild();
    dialog.showModal();
    toggle.setAttribute('aria-expanded', 'true');
    close.focus();
  });
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    toggle.setAttribute('aria-expanded', 'false');
    if (!document.activeElement || dialog.contains(document.activeElement) || document.activeElement === document.body) toggle.focus();
  });
  if (originalMenu) originalMenu.classList.add('roma-nav-replaced');
})();
