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

  // Public WhatsApp number verified against the active Roma Bird sender.
  // This opens a customer-authored draft. No provider requests or account data.
  const waPhone = '966539011012';
  const waWords = {
    ar: {
      contact:'تواصل معنا', chat:'واتساب', ask:'استفسر عن هذا الصنف', title:'استفسار عن صنف',
      generic:'السلام عليكم، أتواصل معكم من منصة روما لقطاع الأعمال (B2B). أود الاستفسار عن التوريد بالجملة.',
      intro:'السلام عليكم، أتواصل معكم من منصة روما لقطاع الأعمال (B2B). أود الاستفسار عن توفر الصنف التالي وإمكانية توريده.',
      item:'الصنف', sku:'كود الصنف', ref:'مرجع الصنف', pack:'العبوة', qty:'عدد الكراتين', open:'متابعة على واتساب',
      help:'راجع الرسالة في واتساب واضغط «إرسال» لتصل إلى فريق روما.', close:'إغلاق',
      more:'زيادة كرتون', less:'تقليل كرتون', invalid:'أدخل عددًا صحيحًا من 1 إلى 999999.'
    },
    en: {
      contact:'Contact us', chat:'WhatsApp', ask:'Ask about this product', title:'Product inquiry',
      generic:'Hello, I’m contacting you from Roma Business (B2B) about wholesale supply.',
      intro:'Hello, I’m contacting you from Roma Business (B2B). Could you confirm availability and supply for the following product?',
      item:'Product', sku:'SKU', ref:'Product reference', pack:'Pack', qty:'Number of cartons', open:'Continue on WhatsApp',
      help:'Review the message in WhatsApp and tap Send to reach the Roma team.', close:'Close',
      more:'Add a carton', less:'Remove a carton', invalid:'Enter a whole number from 1 to 999999.'
    },
    ur: {
      contact:'رابطہ کریں', chat:'واٹس ایپ', ask:'اس مصنوع کے بارے میں پوچھیں', title:'مصنوع کے بارے میں استفسار',
      generic:'السلام علیکم، میں روما بزنس (B2B) کے ذریعے تھوک سپلائی کے بارے میں معلومات چاہتا ہوں۔',
      intro:'السلام علیکم، میں روما بزنس (B2B) کے ذریعے درج ذیل مصنوع کی دستیابی اور فراہمی کے بارے میں پوچھنا چاہتا ہوں۔',
      item:'مصنوع', sku:'مصنوع کا کوڈ', ref:'مصنوع کا حوالہ', pack:'پیک', qty:'کارٹن کی تعداد', open:'واٹس ایپ پر جاری رکھیں',
      help:'واٹس ایپ پر پیغام دیکھیں اور روما کی ٹیم کو بھیجنے کے لیے بھیجیں دبائیں۔', close:'بند کریں',
      more:'ایک کارٹن بڑھائیں', less:'ایک کارٹن کم کریں', invalid:'1 سے 999999 تک صحیح عدد درج کریں۔'
    },
    fr: {
      contact:'Nous contacter', chat:'WhatsApp', ask:'Se renseigner sur ce produit', title:'Demande sur un produit',
      generic:'Bonjour, je vous contacte depuis Roma Pro (B2B) au sujet de la vente en gros.',
      intro:'Bonjour, je vous contacte depuis Roma Pro (B2B). Pouvez-vous confirmer la disponibilité et les conditions de livraison de ce produit ?',
      item:'Produit', sku:'Code article', ref:'Référence', pack:'Conditionnement', qty:'Nombre de cartons', open:'Continuer sur WhatsApp',
      help:'Vérifiez le message dans WhatsApp et appuyez sur Envoyer pour contacter Roma.', close:'Fermer',
      more:'Ajouter un carton', less:'Retirer un carton', invalid:'Saisissez un nombre entier de 1 à 999999.'
    },
    de: {
      contact:'Kontakt', chat:'WhatsApp', ask:'Produkt anfragen', title:'Produktanfrage',
      generic:'Hallo, ich interessiere mich für die Belieferung über Roma Business (B2B).',
      intro:'Hallo, ich komme über Roma Business (B2B). Können Sie mir die Verfügbarkeit und die Lieferbedingungen für dieses Produkt bestätigen?',
      item:'Produkt', sku:'Artikelnummer', ref:'Produktreferenz', pack:'Packung', qty:'Anzahl der Kartons', open:'Weiter zu WhatsApp',
      help:'Nachricht in WhatsApp prüfen und auf Senden tippen, um Roma zu kontaktieren.', close:'Schließen',
      more:'Karton hinzufügen', less:'Karton entfernen', invalid:'Geben Sie eine ganze Zahl von 1 bis 999999 ein.'
    },
    es: {
      contact:'Contáctanos', chat:'WhatsApp', ask:'Consultar este producto', title:'Consulta de producto',
      generic:'Hola, les escribo desde Roma Empresas (B2B) para consultar sobre el suministro al por mayor.',
      intro:'Hola, les escribo desde Roma Empresas (B2B). ¿Podrían confirmar la disponibilidad y las condiciones de suministro del siguiente producto?',
      item:'Producto', sku:'Código de producto', ref:'Referencia', pack:'Presentación', qty:'Número de cajas', open:'Continuar en WhatsApp',
      help:'Revisa el mensaje en WhatsApp y pulsa Enviar para contactar con Roma.', close:'Cerrar',
      more:'Añadir una caja', less:'Quitar una caja', invalid:'Introduce un número entero entre 1 y 999999.'
    }
  };
  const waLang = () => document.documentElement.lang.toLowerCase().split('-')[0];
  const waText = () => waWords[waLang()] || waWords.en;
  const waLink = text => 'https://wa.me/' + waPhone + '?text=' + encodeURIComponent('[ROMA-B2B]\n' + text);
  function waNode(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    if (tag === 'button') node.type = 'button';
    if (tag === 'a') {
      node.target = '_blank';
      node.rel = 'noopener noreferrer';
      node.referrerPolicy = 'no-referrer';
    }
    return node;
  }
  function waIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('width','22');
    svg.setAttribute('height','22');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('fill','currentColor');
    path.setAttribute('fill-rule','evenodd');
    path.setAttribute('d','M12 1.4a10.5 10.5 0 0 0-9.16 15.63L1.3 22.75l5.84-1.53A10.5 10.5 0 1 0 12 1.4Zm0 1.88a8.62 8.62 0 1 1-4.23 16.13l-.34-.19-3.47.91.93-3.39-.22-.36A8.62 8.62 0 0 1 12 3.28Zm-3.87 3.8c.4-.37.7-.33 1.23-.32.3 0 .48.12.64.49l.99 2.32c.15.37-.06.66-.3.96l-.57.69c-.2.22-.16.4-.04.62.82 1.42 1.87 2.27 3.42 2.93.31.13.48.04.66-.17l.93-1.14c.24-.29.45-.3.77-.16l2.16 1c.36.18.44.24.4.65-.1 1.32-.67 2.16-2.2 2.55-1.13.29-2.72-.26-4.05-.9-2.35-1.14-5.28-4.38-5.39-6.93-.05-1.17.47-2.03 1.35-2.59Z');
    svg.append(path);
    return svg;
  }
  function waAction(cls, label, item) {
    const node = waNode(item ? 'button' : 'a', 'rw-action ' + cls);
    node.append(waIcon(), waNode('span','rw-label',label));
    if (item) {
      node.setAttribute('aria-haspopup','dialog');
      node.setAttribute('aria-label', waText().ask + ' · ' + item.title);
      node.title = waText().ask + ' · ' + waText().chat;
      node.addEventListener('click', () => waDialog(item));
    } else {
      node.href = waLink(waText().generic);
      node.setAttribute('aria-label', waText().contact + ' · ' + waText().chat);
    }
    return node;
  }
  function waDialog(item) {
    if (document.querySelector('dialog.rw-dialog[open]')) return;
    const t = waText();
    const modal = waNode('dialog','rw-dialog');
    modal.setAttribute('aria-labelledby','rw-title');
    const head = waNode('div','rw-head');
    const heading = waNode('h2','',t.title);
    heading.id = 'rw-title';
    const close = waNode('button','rw-close','×');
    close.setAttribute('aria-label',t.close);
    close.onclick = () => modal.close();
    head.append(heading, close);
    const summary = waNode('div','rw-summary');
    if (item.image) {
      const image = new Image(74,74);
      image.alt = '';
      image.src = item.image;
      summary.append(image);
    }
    const copy = waNode('div','rw-summary-copy');
    const codeLabel = item.sku ? t.sku : t.ref;
    const code = item.sku || item.id.slice(5);
    const sub = waNode('div','rw-meta',codeLabel + ' ');
    sub.append(waNode('bdi','',code));
    copy.append(waNode('strong','',item.title),sub);
    if(item.pack) copy.append(waNode('div','rw-pack',item.pack));
    summary.append(copy);
    const row = waNode('div','rw-quantity');
    const stepper = waNode('div','rw-stepper');
    stepper.dir = 'ltr';
    const label = waNode('label','',t.qty);
    const quantity = waNode('input','rw-input');
    quantity.type = 'text';
    quantity.inputMode = 'numeric';
    quantity.autocomplete = 'off';
    quantity.name = 'quantity';
    quantity.id = label.htmlFor = 'rw-quantity';
    quantity.value = '1';
    const plus = waNode('button','rw-more','+');
    const minus = waNode('button','rw-less','−');
    plus.setAttribute('aria-label', t.more);
    minus.setAttribute('aria-label', t.less);
    stepper.append(minus, quantity, plus);
    row.append(label, stepper);
    const help = waNode('p','rw-help',t.help);
    help.id = 'rw-help';
    quantity.setAttribute('aria-describedby', help.id);
    const go = waNode('a','rw-action rw-open');
    go.append(waIcon(),waNode('span','rw-label',t.open));
    const url = new URL('/' + waLang() + '/product/' + item.id, location.origin).href;
    function read() {
      const n = quantity.value.trim().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0)%16));
      return /^\d{1,6}$/.test(n) ? Number(n) : 0;
    }
    function update() {
      const count = read();
      minus.disabled = count <= 1;
      plus.disabled = count >= 999999;
      quantity.setAttribute('aria-invalid',String(!count));
      go.setAttribute('aria-disabled',String(!count));
      help.textContent = count ? t.help : t.invalid;
      if (!count) { go.removeAttribute('href'); return; }
      go.href = waLink([t.intro, '', t.item + ' · ' + item.title,
        codeLabel + ' · ' + code, ...(item.pack ? [t.pack + ' · ' + item.pack] : []),
        t.qty + ' · ' + count, url].join('\n'));
    }
    plus.onclick = () => { quantity.value = String(read()+1); update(); };
    minus.onclick = () => { quantity.value = String(Math.max(1,read()-1)); update(); };
    quantity.addEventListener('input',update);
    quantity.addEventListener('focus',()=>quantity.select());
    update();
    modal.append(head,summary,row,go,help);
    modal.addEventListener('click',e=>{
      if (e.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
    });
    modal.addEventListener('close',()=>modal.remove(),{once:true});
    document.body.append(modal);
    modal.showModal();
  }
  function waDetails() {
    const detail = document.querySelector('.product-main .product-info,.rgk-detail-copy[data-product-id]');
    if (!detail) return null;
    const id = detail.dataset.productId || location.pathname.split('/').filter(Boolean).pop();
    const title = detail.querySelector('h1')?.textContent.trim();
    if (!/^roma-[a-z0-9_-]+$/i.test(id) || !title) return null;
    const code = detail.querySelector('.sku')?.textContent.trim();
    const pack = detail.querySelector('.spec-list > div:nth-child(2) b')?.textContent.trim();
    const units = detail.querySelector('.roma-carton-units b')?.textContent.trim();
    const brand = detail.querySelector('.eyebrow')?.textContent.trim();
    const size = pack?.split(' · ').pop();
    const legacyPack = [...detail.querySelectorAll('.rgk-specs span')].slice(1).map(s=>s.textContent.trim()).join(' · ');
    return {id,title:brand ? brand + ' — ' + title : title,sku:code && code !== id.slice(5) ? code : '',
      pack:size && units ? units + ' × ' + size : pack || legacyPack,
      image:document.querySelector('.product-photo-main,.rgk-detail-media img')?.src};
  }
  function waCards() {
    for (const card of document.querySelectorAll('article.p-card, #products article[data-pick]')) {
      const home = card.hasAttribute('data-pick');
      const media = card.querySelector(home ? '.product-figure' : 'a.p-media');
      const bottom = card.querySelector(home ? '.product-content' : '.p-bottom');
      if (!media?.hasAttribute('href') || !bottom || bottom.querySelector('.rw-card')) continue;
      const match = new URL(media.href).pathname.match(/^\/[a-z]{2}\/product\/(roma-[a-z0-9_-]+)\/?$/i);
      const image = media.querySelector('img');
      const title = (home ? image?.alt : card.querySelector('h3 a')?.textContent)?.trim();
      if (!match || !title) continue;
      const brand = card.querySelector('.micro')?.textContent.split('•')[0].trim();
      const item = {id:match[1],title:brand ? brand + ' — ' + title : title,sku:media.dataset.rwSku || '',
        pack:card.querySelector(home ? '.product-content p' : '.trade-units')?.textContent.trim(),
        image:image?.src};
      const btn = waAction('rw-card',waText().chat,item);
      if (!home) bottom.classList.add('rw-buttons');
      bottom.append(btn);
    }
  }
  function mountInquiry() {
    if (document.querySelector('.rw-action,[data-roma-foreign-guide]') || /\/blog\/(?:guide-import-export-inquiry|food-distributor-supplier-brief)\/?$/.test(location.pathname)) return;
    const detail = waDetails();
    const t = waText();
    if (detail) {
      const actions = document.querySelector('.product-main .product-info .actions,.rgk-detail-copy .rgk-actions');
      if (actions) actions.before(waAction('rw-product',t.ask,detail));
    }
    const footer = document.querySelector('footer.roma-customer-footer nav');
    footer?.append(waAction('rw-footer rw-contact',t.chat,detail));
    const floater = waAction('rw-contact rw-float',t.contact);
    const onContactPage = /^\/[a-z]{2}\/contact\/?$/.test(location.pathname);
    if (onContactPage) {
      const actions = document.querySelector('.static-content .actions');
      const chat = waAction('rw-contact rw-direct',t.chat);
      const number = waNode('bdi','rw-number','+' + waPhone.replace(/^(\d{3})(\d{2})(\d{3})(\d+)$/,'$1 $2 $3 $4'));
      number.dir = 'ltr';
      chat.append(number);
      if (actions) actions.prepend(chat);
      else document.body.append(floater);
    } else if (!detail) {
      document.body.append(floater);
      // The catalogue and footer have their own actions. Keep the corner clear
      // while one of those regions crosses the floating button's vertical band.
      const sections = document.querySelectorAll('.product-grid, footer.roma-customer-footer, .flow-actions');
      if (sections.length && window.IntersectionObserver) {
        let observer;
        const fit = () => {
          observer?.disconnect();
          const active = new Set();
          observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
              if (entry.isIntersecting) active.add(entry.target); else active.delete(entry.target);
            }
            floater.hidden = active.size > 0;
          }, {rootMargin:'-' + Math.max(0,innerHeight - 100) + 'px 0px 0px'});
          sections.forEach(section => observer.observe(section));
        };
        fit();
        window.addEventListener('resize',fit,{passive:true});
      }
    }
    const support = document.querySelector('.aside-footer');
    if (support) support.append(waAction('rw-inline',t.chat));
    waCards();
    document.addEventListener('roma:picks-ready',waCards,{once:true});
    if (!detail) {
      new MutationObserver(()=>{
        const next = waText();
        for(const link of document.querySelectorAll('a.rw-action:not(.rw-open)')){
          link.href = waLink(next.generic);
          link.querySelector('.rw-label').textContent = link === floater ? next.contact : next.chat;
          link.setAttribute('aria-label',next.contact + ' · ' + next.chat);
        }
      }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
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
    if (!isPortal) mountInquiry();
    session.then(current => {
      const signedInCustomer = current?.user?.role === 'customer';
      if (isPortal && !signedInCustomer) return;
      const approved = signedInCustomer && current.user.status === 'approved';
      if (isPortal) {
        document.body.classList.add('roma-customer-order-portal');
        accountLinks.push(mountFooter());
        updateGroup();
        placeMenu('.roma-website-header .roma-header-ops', true);
        mountInquiry();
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
