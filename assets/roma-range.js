// Corporate brand collections. Product photography is requested only after opening a collection.
(() => {
  'use strict';
  const triggers = [...document.querySelectorAll('button[data-range]')];
  if (!triggers.length) return;
  for (const button of triggers) button.hidden = true;
  const dialog = document.createElement('dialog');
  if (!dialog.showModal) return;

  const brands = new Map([
    ['sante','Santé'], ['konn','KONN'], ['oggi','OGGI'],
    ['holy','The Holy Sauce'], ['ponca','Ponca'], ['yummy','Yummy Freezers']
  ]);
  const copy = {
    ar: ['تشكيلة المنتجات','إغلاق','المنتج السابق','المنتج التالي','الصورة غير متاحة'],
    en: ['Product collection','Close','Previous product','Next product','Image unavailable'],
    ur: ['مصنوعات کا مجموعہ','بند کریں','پچھلی پروڈکٹ','اگلی پروڈکٹ','تصویر دستیاب نہیں ہے'],
    es: ['Colección de productos','Cerrar','Producto anterior','Producto siguiente','Imagen no disponible'],
    de: ['Produktsortiment','Schließen','Vorheriges Produkt','Nächstes Produkt','Bild nicht verfügbar'],
    fr: ['Collection de produits','Fermer','Produit précédent','Produit suivant','Image indisponible']
  };
  const locale = document.documentElement.lang.toLowerCase().split('-')[0];
  const lang = Object.hasOwn(copy, locale) ? locale : 'en';
  const [collection,closeLabel,prevLabel,nextLabel,missing] = copy[lang];
  const rtl = lang === 'ar' || lang === 'ur';
  const direction = rtl ? -1 : 1;
  const number = new Intl.NumberFormat(lang, {minimumIntegerDigits: 2});
  const ranges = new Map();
  let items = [], index = 0, opener = null, gesture = null;

  dialog.id = 'roma-range';
  dialog.className = 'roma-range';
  dialog.dir = rtl ? 'rtl' : 'ltr';
  function element(tag, name, parent = dialog) {
    const node = document.createElement(tag);
    node.className = 'rr-' + name;
    parent.append(node);
    return node;
  }
  function control(parent, name, label, path, action) {
    const button = element('button', name, parent);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.title = label;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const shape = document.createElementNS(svg.namespaceURI, 'path');
    shape.setAttribute('d', path);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(shape);
    button.append(svg);
    button.addEventListener('click', action);
    return button;
  }
  const head = element('div','head');
  const logo = element('img','logo',head);
  const wordmark = element('span','wordmark',head);
  logo.alt = '';
  logo.addEventListener('error', () => { logo.hidden = true; wordmark.hidden = false; });
  const close = control(head,'close',closeLabel,'M6 6l12 12M18 6L6 18',() => dialog.close());
  close.autofocus = true;
  const stage = element('div','stage');
  const details = element('div','details');
  details.setAttribute('aria-live','polite');
  details.setAttribute('aria-atomic','true');
  const title = element('h2','name',details);
  const size = element('span','size',details);
  const controls = element('div','controls');
  const prev = control(controls,'prev',prevLabel,'M20 12H4m7-7-7 7 7 7',() => move(-1));
  const counter = element('span','count',controls);
  counter.dir = 'ltr';
  const current = element('b','current',counter);
  const total = element('span','total',counter);
  const next = control(controls,'next',nextLabel,'M4 12h16m-7-7 7 7-7 7',() => move(1));

  function move(step) {
    if (!items.length || (step && items.length === 1)) return;
    index = (index + step + items.length) % items.length;
    const product = items[index];
    title.textContent = product.name[lang];
    size.textContent = product.size?.[lang] || '';
    size.hidden = !size.textContent;
    current.textContent = number.format(index + 1);
    total.textContent = number.format(items.length);
    stage.replaceChildren();
    const photo = element('img','photo',stage);
    photo.alt = ''; // The adjacent live heading supplies the product name.
    photo.draggable = false;
    photo.decoding = 'async';
    photo.addEventListener('load', () => photo.classList.add('rr-ready'));
    photo.addEventListener('error', () => {
      if (!stage.contains(photo)) return;
      if (photo.srcset) {
        photo.removeAttribute('srcset');
        photo.src = product.image;
        return;
      }
      photo.remove();
      element('span','missing',stage).textContent = missing;
    });
    photo.sizes = 'min(88vw, 64vh, 760px)';
    photo.srcset = [320,480,640].map(w => product.image + '&w=' + w + ' ' + w + 'w').join(', ');
    photo.src = product.image;
  }
  function openRange(event) {
    const button = event.currentTarget;
    const key = button.dataset.range;
    if (dialog.open || !ranges.has(key)) return;
    opener = button;
    items = ranges.get(key);
    index = 0;
    dialog.setAttribute('aria-label', collection + ' · ' + brands.get(key));
    logo.hidden = false;
    logo.src = '/assets/roma-b2b/brands/' + key + '-v1.webp';
    wordmark.hidden = true;
    wordmark.textContent = brands.get(key);
    controls.hidden = items.length < 2;
    move(0);
    dialog.showModal();
    document.dispatchEvent(new Event('roma:range-open'));
  }
  dialog.addEventListener('close', () => {
    gesture = null;
    stage.replaceChildren();
    items = [];
    opener?.focus({preventScroll:true});
    opener = null;
    document.dispatchEvent(new Event('roma:range-close'));
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      move(event.key === 'ArrowRight' ? direction : -direction);
    } else if (event.key === 'Tab') {
      // showModal makes the underlying document inert. Wrap at both ends within the viewer.
      const last = controls.hidden ? close : next;
      if (document.activeElement === (event.shiftKey ? close : last)) {
        event.preventDefault();
        (event.shiftKey ? last : close).focus();
      }
    }
    // Native Escape / system back dismiss via the dialog cancel action.
  });
  stage.addEventListener('pointerdown', event => {
    if (items.length < 2 || !event.isPrimary || event.button !== 0) return;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointercancel', () => { gesture = null; });
  stage.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? direction : -direction);
  });

  async function load() {
    const response = await fetch('/business/showcase.php?v=3', {credentials:'omit', cache:'no-store'});
    if (!response.ok) return;
    const data = await response.json();
    for (const [key] of brands) {
      const products = data?.brands?.[key];
      if (!Array.isArray(products)) continue;
      const available = products.filter(p => typeof p?.name?.[lang] === 'string' && p.name[lang].trim()
        && typeof p.image === 'string' && p.image.startsWith('/roma-media.php?'));
      if (available.length) ranges.set(key, available);
    }
    if (!ranges.size) return;
    document.body.append(dialog);
    for (const button of triggers) {
      if (!ranges.has(button.dataset.range)) continue;
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls', dialog.id);
      button.addEventListener('click',openRange);
      button.hidden = false;
    }
  }
  load().catch(() => { /* An unavailable catalogue leaves the editorial homepage intact. */ });
})();
