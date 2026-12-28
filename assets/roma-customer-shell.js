(() => {
  'use strict';

  const specialtyLanguage = document.getElementById('rgk-detail-root')
    && new URLSearchParams(location.search).get('lang') === 'en';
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
  const isAccountEntry = url => url.pathname === '/business/login.html'
    || url.pathname === '/business/apply.html'
    || url.pathname === '/portal.php' && ['#login', '#register'].includes(url.hash);

  async function get(path) {
    const response = await fetch(path, {credentials:'same-origin', cache:'no-store'});
    if (!response.ok) throw new Error('Customer view unavailable');
    return response.json();
  }
  const session = get('/business/b2b-api.php?action=session').catch(() => null);

  function addFooter(approved) {
    if (!/^\/business\/(?:status|apply|login|konn-glass)\.html$/i.test(location.pathname)) return;
    let footer = document.querySelector('footer');
    if (!footer) {
      footer = document.createElement('footer');
      document.body.append(footer);
    }
    footer.classList.add('roma-customer-footer');
    const content = document.createElement('div');
    content.className = 'roma-customer-footer-inner';
    const brand = document.createElement('strong');
    brand.textContent = '© ' + new Date().getFullYear() + ' Roma Trading Group';
    const navigation = document.createElement('nav');
    navigation.setAttribute('aria-label', footerLabel);
    for (const [label, href] of [
      [catalog, '/' + publicLanguage + '/catalog'], [approved ? account : signIn, approved ? accountPath : loginPath],
      [contact, contactPath], [privacy, '/' + publicLanguage + '/privacy'], [terms, '/' + publicLanguage + '/terms'],
    ]) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      navigation.append(link);
    }
    content.append(brand, navigation);
    footer.replaceChildren(content);
  }

  function updateHeader(approved) {
    const accountGroups = new Set();
    for (const link of document.querySelectorAll('header a[href], footer a[href]')) {
      const url = new URL(link.href);
      if (link.id === 'customerSignOut' || url.origin !== location.origin || !isAccountEntry(url)) continue;
      if (approved) {
        if (link.matches('.roma-company .header-actions .login-link')
            && link.parentElement.querySelector('.header-cta')) {
          link.remove();
          continue;
        }
        const group = link.closest('.footer-links, #mobileMenu');
        if (group && accountGroups.has(group)) {
          link.remove();
          continue;
        }
        if (group) accountGroups.add(group);
        link.href = accountPath;
        link.textContent = account;
      } else if (url.pathname === '/portal.php' && url.hash === '#login') {
        link.href = loginPath;
      }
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
    if (specialty) {
      const button = specialty.querySelector('.rgk-actions .rgk-link');
      const price = specialty.querySelector('.rgk-detail-price');
      if (!button || !price) return;
      button.href = contactPath;
      button.textContent = enquire;
      showPrice(price, priceLabel, quotePrice);
      return;
    }
    const match = location.pathname.match(/\/product\/([a-z0-9_-]+)\/?$/i);
    const details = document.querySelector('.product-info');
    if (!match || !details) return;
    const button = details.querySelector('.actions .action-primary');
    const specs = details.querySelector('.spec-list');
    if (!button || !specs) return;
    const pricing = specs.lastElementChild;
    button.href = contactPath;
    button.textContent = enquire;
    showPrice(pricing, priceLabel, quotePrice);

    const data = await get('/api.php?action=state').catch(() => null);
    if (data?.user?.role !== 'customer' || data.user.status !== 'approved') return;
    const product = data.products?.find(item => item.id === match[1]);
    if (!product) return;
    if (Number(product.units_per_carton) > 0 && !specs.querySelector('.roma-carton-units')) {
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
    addFooter(false);
    updateHeader(false);
    session.then(current => {
      const approved = current?.user?.role === 'customer' && current.user.status === 'approved';
      if (approved) {
        document.body.dataset.romaApprovedCustomer = 'true';
        addFooter(true);
        updateHeader(true);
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
