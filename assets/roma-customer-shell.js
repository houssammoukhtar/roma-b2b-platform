(() => {
  'use strict';

  const specialtyLanguage = document.getElementById('rgk-detail-root')
    && new URLSearchParams(location.search).get('lang') === 'en';
  const specialtyPage = Boolean(document.getElementById('rgk-detail-root'));
  const language = specialtyLanguage ? 'en' : document.documentElement.lang.split('-')[0] || 'ar';
  const labels = {
    ar: ['حسابي', 'دخول العملاء', 'كتالوج الجملة', 'تواصل معنا', 'الخصوصية', 'الشروط', 'روابط العميل',
      'سعر الكرتون', 'حسب عرض السعر', 'اطلب المنتج', 'اطلب عرض سعر', 'استفسر عن التوريد', 'عدد العبوات في الكرتون'],
    en: ['My account', 'Customer sign-in', 'Wholesale catalog', 'Contact Roma', 'Privacy', 'Terms', 'Customer links',
      'Price per carton', 'Quoted on request', 'Order this item', 'Request a quote', 'Enquire about supply', 'Units per carton'],
    ur: ['میرا اکاؤنٹ', 'صارف کا سائن ان', 'تھوک کیٹلاگ', 'روما سے رابطہ', 'رازداری', 'شرائط', 'صارف کے روابط',
      'فی کارٹن قیمت', 'قیمت درخواست پر', 'آئٹم آرڈر کریں', 'قیمت معلوم کریں', 'سپلائی کے بارے میں پوچھیں', 'فی کارٹن یونٹس'],
  };
  const [account, signIn, catalog, contact, privacy, terms, footerLabel, priceLabel, quotePrice, order, quote,
    enquire, units] = labels[language] || labels.en;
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
  async function get(path) {
    const response = await fetch(path, {credentials:'same-origin', cache:'no-store'});
    if (!response.ok) throw new Error('Customer view unavailable');
    return response.json();
  }
  const session = get('/business/b2b-api.php?action=session').catch(() => null);

  function makeLink(label, href) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    return link;
  }

  function mountFooter() {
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
    image.src = '/assets.7903/branding/roma-group-logo.png';
    image.alt = 'Roma Trading Group';
    logo.append(image);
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
      if (!specialtyPage) picker.add(new Option('اردو', 'ur'));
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

  function showPrice(row, label, value) {
    const heading = document.createElement('span');
    const amount = document.createElement('strong');
    heading.textContent = label;
    amount.textContent = value;
    row.classList.add('roma-customer-product-price');
    row.replaceChildren(heading, amount);
  }

  async function updateProduct(approved) {
    if (!approved) return;
    const specialty = document.querySelector('.rgk-detail-copy');
    let productId, button, pricing, specs;
    if (specialty) {
      productId = specialty.dataset.productId;
      button = specialty.querySelector('.rgk-actions .rgk-link');
      pricing = specialty.querySelector('.rgk-detail-price');
    } else {
      productId = location.pathname.match(/\/product\/([a-z0-9_-]+)\/?$/i)?.[1];
      const details = document.querySelector('.product-info');
      button = details?.querySelector('.actions .action-primary');
      specs = details?.querySelector('.spec-list');
      pricing = specs?.lastElementChild;
    }
    if (!productId || !button || !pricing) return;
    button.href = contactPath;
    button.textContent = enquire;
    showPrice(pricing, priceLabel, quotePrice);

    const data = await get('/api.php?action=state').catch(() => null);
    if (data?.user?.role !== 'customer' || data.user.status !== 'approved') return;
    const product = data.products?.find(item => item.id === productId);
    if (!product) return;
    if (specs && Number(product.units_per_carton) > 0 && !specs.querySelector('.roma-carton-units')) {
      const row = document.createElement('div');
      row.className = 'roma-carton-units';
      const label = document.createElement('span');
      const amount = document.createElement('b');
      label.textContent = units;
      amount.textContent = new Intl.NumberFormat(language).format(product.units_per_carton);
      row.append(label, amount);
      specs.insertBefore(row, pricing);
    }
    const price = product.price === null || product.price === undefined || product.price === ''
      ? null : Number(product.price);
    const hasPrice = Number.isFinite(price) && price >= 0;
    if (hasPrice) showPrice(pricing, priceLabel, new Intl.NumberFormat(language + '-SA', {
      style:'currency', currency:'SAR',
    }).format(price));
    if (product.source_status !== 'sale' || product.review_note) return;
    button.href = '/portal.php?lang=' + encodeURIComponent(language) + '#catalog/product/' + encodeURIComponent(product.id);
    button.textContent = hasPrice ? order : quote;
  }

  function start() {
    const accountLinks = [];
    if (!isPortal) {
      document.body.classList.add('roma-customer-chrome');
      accountLinks.push(mountHeader(), mountFooter());
    }
    session.then(current => {
      const signedInCustomer = current?.user?.role === 'customer';
      if (isPortal && !signedInCustomer) return;
      const approved = signedInCustomer && current.user.status === 'approved';
      if (isPortal) {
        document.body.classList.add('roma-customer-order-portal');
        accountLinks.push(mountFooter());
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
      return updateProduct(approved);
    });
  }
  if (document.getElementById('rgk-detail-root') && !document.querySelector('.rgk-detail-copy')) {
    document.addEventListener('roma:product-ready', start, {once:true});
  } else {
    start();
  }
})();
