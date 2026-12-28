(() => {
  'use strict';
  const root = document.getElementById('modal-root');
  if (!root) return;
  const copy = {
    ar: ['مسودة', 'طلب عرض سعر', 'طلب توريد', 'الأصناف', 'بيانات التسليم', 'ملخص المسودة', 'متابعة التصفح',
      'عدد الكراتين', 'زيادة الكمية', 'تقليل الكمية', 'إزالة الصنف'],
    en: ['Draft', 'Quote request', 'Supply order', 'Items', 'Delivery details', 'Draft summary', 'Continue browsing',
      'Cartons', 'Increase quantity', 'Decrease quantity', 'Remove item'],
    ur: ['مسودہ', 'قیمت کی درخواست', 'سپلائی آرڈر', 'اشیا', 'ترسیل کی تفصیلات', 'مسودے کا خلاصہ', 'خریداری جاری رکھیں',
      'کارٹن', 'تعداد بڑھائیں', 'تعداد کم کریں', 'آئٹم ہٹائیں'],
  };
  let pendingEdit;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function controls(line, labels) {
    const input = line.querySelector('[data-cart-qty]');
    const remove = line.querySelector('[data-act="remove"]');
    const name = line.querySelector('strong').textContent;
    const group = element('div', 'roma-draft-quantity');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', labels[7] + ' · ' + name);
    for (const [direction, symbol, label] of [[-1, '−', labels[9]], [1, '+', labels[8]]]) {
      const button = element('button', 'roma-draft-step', symbol);
      button.type = 'button';
      button.dataset.draftStep = String(direction);
      button.setAttribute('aria-label', label + ' · ' + name);
      button.disabled = direction < 0 ? +input.value <= +input.min : +input.value >= +input.max;
      button.addEventListener('click', () => {
        input.stepUp(direction);
        input.dispatchEvent(new Event('change', {bubbles:true}));
      });
      group.append(button);
    }
    group.insertBefore(input, group.lastElementChild);
    remove.type = 'button';
    remove.className = 'roma-draft-remove';
    remove.setAttribute('aria-label', labels[10] + ' · ' + name);
    line.append(group, remove);
  }

  function mount() {
    const form = root.querySelector('form[data-api="order"],form[data-api="quote"]');
    const dialog = form?.closest('[role="dialog"]');
    if (!dialog || dialog.classList.contains('roma-draft')) return;
    const list = dialog.querySelector('.cart-line')?.parentElement;
    const total = dialog.querySelector('.order-top');
    const fields = form.querySelector('.form-grid');
    const notice = form.querySelector('.notice');
    const actions = form.querySelector('.form-actions');
    const heading = dialog.querySelector('.modal-head h2');
    if (!list || !total || !fields || !notice || !actions || !heading) return;

    const language = document.documentElement.lang.split('-')[0];
    const labels = copy[language] || copy.en;
    dialog.classList.add('roma-draft');
    dialog.parentElement.classList.add('roma-draft-backdrop');
    heading.textContent = labels[form.dataset.api === 'quote' ? 1 : 2];
    heading.id = 'romaDraftTitle';
    const badge = element('span', 'roma-draft-badge', labels[0]);
    const title = element('div', 'roma-draft-heading');
    heading.before(title);
    title.append(heading, badge);
    badge.id = 'romaDraftState';
    dialog.removeAttribute('aria-label');
    dialog.setAttribute('aria-labelledby', 'romaDraftTitle romaDraftState');

    const products = element('section', 'roma-draft-card roma-draft-products');
    products.append(element('h3', '', labels[3]), list);
    const delivery = element('section', 'roma-draft-card roma-draft-delivery');
    delivery.append(element('h3', '', labels[4]), fields);
    const main = element('div', 'roma-draft-main');
    main.append(products, delivery);

    const summary = element('section', 'roma-draft-card roma-draft-summary');
    const inputs = [...list.querySelectorAll('[data-cart-qty]')];
    const quantity = inputs.reduce((sum, input) => sum + Number(input.value), 0);
    const count = element('div', 'roma-draft-count');
    count.append(element('span', '', labels[7]), element('b', '', new Intl.NumberFormat(language).format(quantity)));
    summary.append(element('h3', '', labels[5]), count, total, notice);

    const layout = element('div', 'roma-draft-layout');
    layout.append(main, summary);
    form.prepend(layout);
    const back = element('button', 'roma-draft-back', labels[6]);
    back.type = 'button';
    back.dataset.act = 'close-modal';
    actions.prepend(back);
    for (const line of list.children) controls(line, labels);
    for (const field of fields.querySelectorAll('textarea')) field.dir = 'auto';

    if (pendingEdit) {
      const edit = pendingEdit;
      pendingEdit = undefined;
      form.elements.address.value = edit.address;
      form.elements.notes.value = edit.notes;
      const input = inputs.find(item => item.dataset.cartQty === edit.sku);
      if (input) {
        const stepped = [...input.parentElement.querySelectorAll('button')].find(button => button.dataset.draftStep === edit.step);
        setTimeout(() => (stepped && !stepped.disabled ? stepped : input).focus({preventScroll:true}), 0);
      }
    }
  }

  function rememberFields(event) {
    const target = event.target;
    const form = target.closest('.roma-draft form');
    if (!form) return;
    const input = event.type === 'change' && target.matches('[data-cart-qty]') && target.validity.valid && target.value ? target : null;
    const remove = event.type === 'click' && target.closest('[data-act="remove"]');
    if (!input && !remove) return;
    const edit = {
      address: form.elements.address.value, notes: form.elements.notes.value,
      sku: input?.dataset.cartQty, step: document.activeElement?.dataset.draftStep,
    };
    pendingEdit = edit;
    setTimeout(() => { if (pendingEdit === edit) pendingEdit = undefined; }, 0);
  }

  root.addEventListener('change', rememberFields, true);
  root.addEventListener('click', rememberFields, true);
  new MutationObserver(mount).observe(root, {childList:true});
  mount();
})();
