(() => {
  'use strict';

  const language = document.documentElement.lang.split('-')[0] || 'ar';
  const labels = {
    ar: ['حسابي', 'دخول العملاء', 'كتالوج الجملة', 'تواصل معنا', 'الخصوصية', 'الشروط', 'روابط العميل'],
    en: ['My account', 'Customer sign-in', 'Wholesale catalog', 'Contact Roma', 'Privacy', 'Terms', 'Customer links'],
    ur: ['میرا اکاؤنٹ', 'صارف کا سائن ان', 'تھوک کیٹلاگ', 'روما سے رابطہ', 'رازداری', 'شرائط', 'صارف کے روابط'],
  };
  const [account, signIn, catalog, contact, privacy, terms, footerLabel] = labels[language] || labels.en;
  const publicLanguage = ['ar', 'en', 'ur', 'fr', 'de', 'es'].includes(language) ? language : 'ar';
  const accountPath = '/business/status.html?lang=' + encodeURIComponent(language);
  const loginPath = '/business/login.html?lang=' + encodeURIComponent(language);
  const contactPath = '/' + publicLanguage + '/contact';
  const homePath = '/?lang=' + encodeURIComponent(publicLanguage);
  const catalogPath = '/' + publicLanguage + '/catalog';
  const isPortal = location.pathname === '/portal.php';
  const copy = {
    ar: ['الرئيسية', 'علاماتنا', 'حلول التوريد', 'متجر التجزئة', 'اللغة', 'عن روما'],
    en: ['Home', 'Our brands', 'Supply solutions', 'Retail store', 'Language', 'About Roma'],
    ur: ['ہوم', 'ہمارے برانڈز', 'سپلائی کے حل', 'ریٹیل اسٹور', 'زبان', 'روما کا تعارف'],
  };
  const [home, brands, trade, retail, languageLabel, about] = copy[language] || copy.en;
  const affiliations = {
    ar: 'إحدى شركات مجموعة العالمية',
    en: 'A member of Al Alamia Group',
    ur: 'العالمیہ گروپ کی رکن کمپنی',
    fr: 'Une société du groupe Al Alamia',
    de: 'Ein Unternehmen der Al Alamia Group',
    es: 'Una empresa del Grupo Al Alamia'
  };
  // Both the server-rendered storefront and the account portal can supply a logo.
  // Reuse the existing caption on translated pages and on portal rerenders.
  function labelGroup(container) {
    if (!container) return;
    const code = (isPortal && new URLSearchParams(location.search).get('lang')) || document.documentElement.lang.split('-')[0];
    const text = window.ROMA_B2B_I18N?.[code]?.groupAffiliation || affiliations[code] || affiliations.ar;
    let caption = container.querySelector('.roma-group-affiliation');
    if (!caption) {
      caption = document.createElement('span');
      caption.className = 'roma-group-affiliation';
      const footerLogo = isPortal && container.closest('.roma-public-footer') && container.querySelector('.roma-website-logo');
      if (footerLogo) footerLogo.after(caption);
      else container.append(caption);
    }
    if (caption.textContent !== text) caption.textContent = text;
  }
  function updateGroup() {
    labelGroup(document.querySelector('.roma-customer-header .roma-customer-logo, #app .roma-website-logo'));
    labelGroup(document.querySelector('.roma-customer-footer .roma-customer-footer-brand'));
    if (isPortal) labelGroup(document.querySelector('#app .roma-public-footer .roma-footer-grid > div:first-child'));
  }
  async function get(path) {
    const response = await fetch(path, {credentials:'same-origin', cache:'no-store'});
    if (!response.ok) throw new Error('Customer view unavailable');
    return response.json();
  }
  // The login controller already checks the session and redirects authenticated visitors.
  const session = document.body.classList.contains('roma-login-page')
    ? Promise.resolve(null)
    : get('/business/b2b-api.php?action=session').catch(() => null);

  function makeLink(label, href) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    return link;
  }

  function mountFooter() {
    const liveAccount = document.querySelector('footer[data-roma-server-footer] [data-roma-footer-account]');
    if (liveAccount) return liveAccount;
    let footer = isPortal ? document.querySelector('body > .roma-customer-footer') : document.querySelector('footer');
    if (!footer) {
      footer = document.createElement('footer');
      if (isPortal) document.getElementById('app').after(footer);
      else document.body.append(footer);
    }
    footer.classList.add('roma-customer-footer');
    const content = document.createElement('div');
    content.className = 'roma-customer-footer-inner';
    const brand = document.createElement('div');
    brand.className = 'roma-customer-footer-brand';
    const name = document.createElement('strong');
    name.textContent = '© ' + new Date().getFullYear() + ' Roma Trading Group';
    const telephone = makeLink('+966 9200 13312', 'tel:+966920013312');
    telephone.dir = 'ltr';
    brand.append(name, telephone);
    const navigation = document.createElement('nav');
    navigation.setAttribute('aria-label', footerLabel);
    const accountLink = makeLink(signIn, loginPath);
    navigation.append(makeLink(home, homePath), makeLink(catalog, catalogPath), accountLink,
      makeLink(contact, contactPath), makeLink(privacy, '/' + publicLanguage + '/privacy'),
      makeLink(terms, '/' + publicLanguage + '/terms'), makeLink(retail, 'https://romagroup.sa/'));
    content.append(brand, navigation);
    footer.replaceChildren(content);
    return accountLink;
  }

  function mountHeader() {
    const serverHeader = document.querySelector('.roma-customer-header[data-roma-server-chrome]');
    if (serverHeader) return serverHeader.querySelector('.roma-customer-account-link');
    let header = document.querySelector('.site-header, .customer-header, .rgk-detail-bar');
    if (!header) {
      header = document.createElement('header');
      document.querySelector('main').before(header);
    }
    const row = document.createElement('div');
    row.className = 'roma-customer-header-inner';
    const logo = makeLink('', homePath);
    logo.className = 'roma-customer-logo';
    const image = new Image(148, 48);
    image.src = '/assets/roma-b2b/brands/roma-v1.webp';
    image.alt = 'Roma Trading Group';
    logo.append(image);
    const caption = header.querySelector('.brand-side .roma-group-affiliation');
    if (caption) logo.append(caption);
    const nav = document.createElement('nav');
    nav.className = 'roma-customer-header-nav';
    nav.setAttribute('aria-label', footerLabel);
    for (const [label, path] of [[home, homePath], [catalog, catalogPath], [brands, '/' + publicLanguage + '/brands'],
      [trade, '/' + publicLanguage + '/trade'], [about, '/' + publicLanguage + '/about']]) {
      const link = makeLink(label, path);
      if (location.pathname === new URL(link.href).pathname) link.setAttribute('aria-current', 'page');
      nav.append(link);
    }
    const actions = document.createElement('div');
    actions.className = 'roma-customer-header-actions';
    const accountLink = makeLink(signIn, loginPath);
    accountLink.className = 'roma-customer-account-link';
    let picker = header.querySelector('select');
    // The storefront selector has its own route handler. Keep the original control and its listeners.
    if (!picker) {
      picker = document.createElement('select');
      picker.add(new Option('العربية', 'ar'));
      picker.add(new Option('English', 'en'));
      picker.add(new Option('اردو', 'ur'));
      picker.value = language;
      picker.addEventListener('change', () => {
        const target = new URL(location.href);
        target.searchParams.set('lang', picker.value);
        location.assign(target.href);
      });
    }
    picker.setAttribute('aria-label', languageLabel);
    const signOut = header.querySelector('#customerSignOut');
    actions.append(picker, accountLink);
    if (signOut) actions.append(signOut);
    row.append(logo, nav, actions);
    header.prepend(row);
    header.classList.add('roma-customer-header');
    placeMenu('.roma-customer-header-actions');
    return accountLink;
  }

  function placeMenu(selector, keepAttached = false) {
    let toggle;
    const placeMenu = () => {
      if (isPortal) labelGroup(document.querySelector('.roma-customer-order-portal .roma-website-logo'));
      toggle ||= document.querySelector('.roma-nav-toggle');
      const actions = document.querySelector(selector);
      if (!toggle || !actions) return false;
      toggle.classList.remove('roma-nav-floating', 'roma-nav-public-toggle');
      if (toggle.parentElement !== actions) actions.append(toggle);
      return true;
    };
    if (!placeMenu() || keepAttached) {
      const observer = new MutationObserver(() => { if (placeMenu() && !keepAttached) observer.disconnect(); });
      observer.observe(document.body, {childList:true, subtree:true});
    }
  }

  function start() {
    const accountLinks = [];
    if (!isPortal) {
      document.body.classList.add('roma-customer-chrome');
      accountLinks.push(mountHeader(), mountFooter());
      updateGroup();
    } else {
      // The old portal replaces its own header during in-page navigation.
      updateGroup();
      const app = document.getElementById('app');
      if (app) new MutationObserver(updateGroup).observe(app, {childList:true});
    }
    // The application form switches language in place.
    if (document.body.dataset.page === 'apply' || isPortal) {
      new MutationObserver(updateGroup).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    }
    if (document.body.dataset.loginAudience === 'staff') {
      for (const link of accountLinks) link.remove();
      return;
    }
    session.then(current => {
      const signedInCustomer = current?.user?.role === 'customer';
      if (isPortal && !signedInCustomer) return;
      const approved = signedInCustomer && current.user.status === 'approved';
      if (isPortal) {
        document.body.classList.add('roma-customer-order-portal');
        accountLinks.push(mountFooter());
        updateGroup();
        placeMenu('.roma-website-header .roma-header-ops', true);
      }
      if (signedInCustomer) {
        document.body.dataset.romaSignedInCustomer = 'true';
        for (const link of accountLinks) {
          link.href = accountPath;
          link.textContent = account;
        }
      }
      if (approved) {
        document.body.dataset.romaApprovedCustomer = 'true';
        const homeAccount = document.querySelector('[data-roma-home-account]');
        if (homeAccount) {
          homeAccount.href = accountPath;
          homeAccount.querySelector('span').textContent = account;
        }
      }
    });
  }
  if (document.getElementById('rgk-detail-root') && !document.querySelector('.rgk-detail-copy')) {
    document.addEventListener('roma:product-ready', start, {once:true});
  } else {
    start();
  }
})();
