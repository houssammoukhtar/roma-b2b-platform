(() => {
  'use strict';

  const languages = ['ar', 'en', 'ur'];
  const requested = new URLSearchParams(location.search).get('lang');
  const locale = languages.includes(requested) ? requested : 'ar';
  const copy = {
    title: ['إعدادات فحص المستندات', 'Document screening settings', 'دستاویزات کی جانچ کی ترتیبات'],
    intro: ['اختَر النموذج واكتب ما يلزم ظهوره في كل مستند. جرّب ملفًا وهميًا قبل حفظ القواعد لطلبات العملاء.', 'Choose a model and define what each document should contain. Test a synthetic sample before saving rules for customer applications.', 'ماڈل منتخب کریں اور ہر دستاویز کے لیے معیار لکھیں۔ قواعد محفوظ کرنے سے پہلے فرضی فائل آزمائیں۔'],
    review: ['مراجعة الطلبات', 'Application review', 'درخواستوں کا جائزہ'],
    keys: ['مفاتيح التكاملات', 'Integration keys', 'انضمام کی کلیدیں'],
    language: ['اللغة', 'Language', 'زبان'],
    signIn: ['تسجيل دخول الأدمن', 'Administrator sign-in', 'منتظم کا سائن ان'],
    denied: ['الإعدادات متاحة لحساب الأدمن.', 'Administrator access is required.', 'منتظم کی رسائی درکار ہے۔'],
    provider: ['المزوّد', 'Provider', 'فراہم کنندہ'],
    model: ['معرّف النموذج', 'Model ID', 'ماڈل آئی ڈی'],
    slot: ['نوع المستند', 'Document type', 'دستاویز کی قسم'],
    rule: ['معايير قبول المستند', 'Acceptance criteria', 'قبولیت کا معیار'],
    example: ['مثال مرجعي للذكاء الاصطناعي', 'AI reference example', 'اے آئی کے لیے حوالہ مثال'],
    exampleHint: ['اكتب مثالًا ببيانات وهمية يوضح أسماء الحقول وصيغتها.', 'Use fictitious values to show the field names and formats.', 'فرضی ڈیٹا سے خانوں کے نام اور فارمیٹ دکھائیں۔'],
    referenceTitle: ['أمثلة مرئية', 'Visual references', 'بصری حوالے'],
    referenceHelp: ['أضف حتى ملفين PDF أو صورة لهذا النوع، بحد أقصى 5 ميجابايت للملف. استخدم بيانات وهمية أو مطموسة. بمجرد الإضافة، يستخدم النموذج الملفات مع النص لفهم الشكل، ويقرأ القيم من المستند المقدَّم.', 'Add up to two PDFs or images for this type, 5 MB each. Use fictitious or redacted data. Once added, the model uses the files and text to understand the layout and extracts values from the submitted document.', 'اس قسم کے لیے دو پی ڈی ایف یا تصاویر شامل کریں، ہر فائل زیادہ سے زیادہ ۵ ایم بی۔ فرضی یا چھپایا گیا ڈیٹا استعمال کریں۔ ماڈل شکل سمجھنے کے لیے فائل اور متن پڑھتا ہے اور اصل اقدار جمع شدہ دستاویز سے لیتا ہے۔'],
    referenceFile: ['ملف مرجعي', 'Reference file', 'حوالہ فائل'],
    addReference: ['أضف الملف المرجعي', 'Add reference file', 'حوالہ فائل شامل کریں'],
    removeReference: ['إزالة الملف', 'Remove file', 'فائل ہٹائیں'],
    confirmRemove: ['إزالة هذا الملف من أمثلة الفحص؟', 'Remove this file from the screening references?', 'یہ فائل جانچ کے حوالوں سے ہٹائیں؟'],
    emptyReferences: ['لسه مفيش أمثلة مرئية لهذا النوع.', 'No visual references for this type yet.', 'اس قسم کے لیے ابھی کوئی بصری حوالہ موجود نہیں۔'],
    referenceAdded: ['تم إضافة الملف لهذا النوع.', 'Reference added for this type.', 'اس قسم کے لیے حوالہ شامل ہو گیا۔'],
    referenceRemoved: ['تمت إزالة الملف.', 'Reference removed.', 'حوالہ ہٹا دیا گیا۔'],
    reference_limit: ['يمكن إضافة ملفين لهذا النوع. أزل ملفًا لإضافة غيره.', 'This type supports two references. Remove one before adding another.', 'اس قسم میں دو حوالے شامل ہو سکتے ہیں۔ نیا شامل کرنے سے پہلے ایک ہٹائیں۔'],
    file_too_large: ['اختر ملفًا صالحًا بحجم لا يتجاوز 5 ميجابايت.', 'Choose a valid file no larger than 5 MB.', 'درست فائل منتخب کریں جو ۵ ایم بی سے بڑی نہ ہو۔'],
    save: ['حفظ قواعد الفحص', 'Save screening rules', 'جانچ کے قواعد محفوظ کریں'],
    testTitle: ['تجربة مستند', 'Test a document', 'دستاویز آزمائیں'],
    testHelp: ['الاختبار يستخدم الإعدادات المعروضة. ارفع ملفًا تجريبيًا بدون بيانات حقيقية.', 'The test uses the settings on this page. Use a synthetic file with no real personal data.', 'آزمائش اس صفحے کی ترتیبات استعمال کرتی ہے۔ حقیقی معلومات کے بغیر فرضی فائل دیں۔'],
    sample: ['الملف التجريبي', 'Sample file', 'نمونہ فائل'],
    test: ['افحص الملف', 'Check file', 'فائل جانچیں'],
    busy: ['جارٍ التنفيذ…', 'Working…', 'عمل جاری ہے…'],
    saved: ['تم حفظ قواعد الفحص.', 'Screening rules saved.', 'جانچ کے قواعد محفوظ ہو گئے۔'],
    connected: ['مفتاح المزوّد محفوظ في مركز التكاملات.', 'The provider key is saved in the integration center.', 'فراہم کنندہ کی کلید انضمام مرکز میں محفوظ ہے۔'],
    provider_not_configured: ['أضف مفتاح المزوّد في مركز التكاملات.', 'Save the provider key in the integration center.', 'فراہم کنندہ کی کلید انضمام مرکز میں شامل کریں۔'],
    needFile: ['اختَر ملفًا تجريبيًا للفحص.', 'Select a sample file to check.', 'جانچ کے لیے نمونہ فائل منتخب کریں۔'],
    failure: ['تعذّر إكمال العملية. راجع الإعدادات ونوع الملف.', 'The operation failed. Check the settings and file type.', 'کارروائی مکمل نہیں ہوئی۔ ترتیبات اور فائل کی قسم دیکھیں۔'],
    document_review_unavailable: ['المزوّد لم يرجع نتيجة صالحة. راجع المفتاح ومعرّف النموذج.', 'The provider did not return a valid result. Check the key and model ID.', 'فراہم کنندہ نے درست نتیجہ نہیں دیا۔ کلید اور ماڈل آئی ڈی دیکھیں۔'],
    invalid_file: ['صيغة الملف غير مناسبة لهذا المستند.', 'The format does not match this document type.', 'فائل کا فارمیٹ اس دستاویز کی قسم سے مطابقت نہیں رکھتا۔'],
    match: ['مقبول · النوع مطابق والمحتوى واضح', 'Accepted · correct type and readable', 'قبول · درست قسم اور قابل مطالعہ'],
    wrong_type: ['مرفوض · نوع المستند مختلف', 'Rejected · wrong document type', 'مسترد · غلط دستاویز کی قسم'],
    unreadable: ['مرفوض · المستند غير واضح', 'Rejected · unreadable document', 'مسترد · ناقابل مطالعہ'],
    incomplete: ['مرفوض · المستند ناقص', 'Rejected · incomplete document', 'مسترد · نامکمل دستاویز'],
    uncertain: ['مرفوض · تعذّر تحديد نوع المستند بثقة', 'Rejected · document type uncertain', 'مسترد · دستاویز کی قسم غیر یقینی ہے'],
  };
  const slots = {
    commercial_register: ['السجل التجاري', 'Commercial register', 'تجارتی رجسٹر'],
    civil_register: ['السجل المدني', 'Civil register', 'سول رجسٹر'],
    municipal_license: ['رخصة البلدية', 'Municipal license', 'بلدیاتی لائسنس'],
    national_address: ['العنوان الوطني', 'National address', 'قومی پتہ'],
    vat_registration: ['شهادة التسجيل الضريبي', 'VAT certificate', 'ٹیکس سرٹیفکیٹ'],
    chamber_certificate: ['شهادة الغرفة التجارية', 'Chamber certificate', 'چیمبر سرٹیفکیٹ'],
    owner_authorization: ['تفويض المالك', 'Owner authorization', 'مالک کی اجازت'],
    owner_identity: ['هوية المالك', 'Owner identity', 'مالک کی شناخت'],
    representative_identity: ['هوية المسؤول أو المفوّض', 'Representative identity', 'نمائندے کی شناخت'],
    store_sign: ['صورة واجهة المحل', 'Storefront photo', 'دکان کی سامنے کی تصویر'],
    store_outside: ['صورة خارج المنشأة', 'Exterior photo', 'باہر کی تصویر'],
    store_inside_1: ['صورة داخل المنشأة 1', 'Interior photo 1', 'اندر کی تصویر ۱'],
    store_inside_2: ['صورة داخل المنشأة 2', 'Interior photo 2', 'اندر کی تصویر ۲'],
    signed_agreement: ['الاتفاق الموقّع', 'Signed agreement', 'دستخط شدہ معاہدہ'],
    electronic_promissory_note: ['السند لأمر الإلكتروني', 'Electronic promissory note', 'الیکٹرانک وعدہ نامہ'],
    additional_document: ['مستند إضافي', 'Additional document', 'اضافی دستاویز'],
  };
  const index = languages.indexOf(locale);
  const text = key => copy[key]?.[index] || copy.failure[index];
  const $ = id => document.getElementById(id);
  const form = $('policyForm');
  const provider = $('provider'), model = $('model'), slot = $('slot'), rule = $('rule'), sample = $('sample');
  const example = $('example');
  const referenceFile = $('referenceFile'), referenceList = $('referenceList');
  let csrf = '', configured = {}, rules = {}, examples = {}, busy = false, referenceRequest = 0;
  const models = {openai: 'gpt-4.1-mini', claude: ''};
  const report = message => { $('outcome').textContent = message; };
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'en' ? 'ltr' : 'rtl';
  document.title = text('title') + ' | Roma B2B';
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = text(el.dataset.copy); });
  for (const id of ['language', 'reviewLink', 'integrationsLink', 'signIn']) {
    const element = $(id);
    if (id === 'language') {
      element.value = locale;
      element.setAttribute('aria-label', text('language'));
      element.addEventListener('change', () => { location.search = '?lang=' + element.value; });
    } else {
      const url = new URL(element.href);
      url.searchParams.set('lang', locale);
      element.href = url.href;
    }
  }
  async function api(action, payload) {
    const headers = {Accept: 'application/json'};
    const request = {headers, cache: 'no-store'};
    if (payload) {
      request.method = 'POST';
      headers['X-CSRF-Token'] = csrf;
      if (!(payload instanceof FormData)) headers['Content-Type'] = 'application/json';
      request.body = payload instanceof FormData ? payload : JSON.stringify(payload);
    }
    const response = await fetch('b2b-api.php?action=' + action, request);
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error);
    return data;
  }
  function showProvider() {
    $('providerState').textContent = text(configured[provider.value] ? 'connected' : 'provider_not_configured');
  }
  function showSlot() {
    rule.value = rules[slot.value] || '';
    example.value = examples[slot.value] || '';
    $('testResult').textContent='';
    $('testFields').replaceChildren();
    sample.value = '';
    referenceFile.value = '';
    sample.accept = slot.value.startsWith('store_') ? '.pdf,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif' : '.pdf';
    loadReferences(slot.value);
  }
  async function loadReferences(key) {
    const request = ++referenceRequest;
    referenceList.replaceChildren();
    try {
      const {references} = await api('document_references&slot=' + encodeURIComponent(key));
      if (request === referenceRequest) showReferences(references);
    } catch (error) {
      if (request === referenceRequest) report(text(error.message));
    }
  }
  function showReferences(references) {
    referenceList.replaceChildren();
    if (!references.length) {
      const item = document.createElement('li');
      item.textContent = text('emptyReferences');
      referenceList.append(item);
    }
    for (const reference of references) {
      const item = document.createElement('li'), name = document.createElement('bdi'), remove = document.createElement('button');
      name.textContent = reference.name;
      remove.type = 'button';
      remove.className = 'flow-secondary';
      remove.dataset.decision = 'reject';
      remove.textContent = text('removeReference');
      remove.setAttribute('aria-label', remove.textContent + ' ' + reference.name);
      remove.addEventListener('click', () => {
        if (confirm(text('confirmRemove'))) changeReference('remove', reference.id, 'referenceRemoved');
      });
      item.append(name, remove);
      referenceList.append(item);
    }
  }
  function changeReference(field, value, message) {
    run(async () => {
      const body = new FormData();
      body.set('slot', slot.value);
      body.set(field, value);
      const {references} = await api('document_reference', body);
      referenceRequest++;
      showReferences(references);
      referenceFile.value = '';
      report(text(message));
    }, false);
  }
  $('addReference').addEventListener('click', () => {
    const file = referenceFile.files[0];
    if (!file) { report(text('needFile')); referenceFile.focus(); return; }
    changeReference('file', file, 'referenceAdded');
  });
  provider.addEventListener('change', () => { model.value = models[provider.value]; showProvider(); });
  model.addEventListener('input', () => { models[provider.value] = model.value; });
  slot.addEventListener('change', showSlot);
  rule.addEventListener('input', () => { rules[slot.value] = rule.value; });
  example.addEventListener('input', () => { examples[slot.value] = example.value; });
  const payload = () => ({provider: provider.value, model: model.value.trim(), rules, examples});

  async function run(operation, validate = true) {
    if (busy || (validate && !form.reportValidity())) return;
    busy = true;
    const controls = [...form.elements].filter(control => !control.disabled);
    controls.forEach(control => { control.disabled = true; });
    report(text('busy'));
    try { await operation(); }
    catch (error) { report(text(error.message)); }
    finally {
      controls.forEach(control => { control.disabled = false; });
      busy = false;
    }
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run(async () => {
      const data = await api('document_policy', payload());
      ({rules,examples}=data.policy);
      rule.value = rules[slot.value] || '';
      report(text('saved'));
    });
  });
  $('test').addEventListener('click', () => {
    const file = sample.files[0];
    if (!file) { report(text('needFile')); return; }
    run(async () => {
      const body = new FormData();
      body.set('slot', slot.value);
      body.set('policy', JSON.stringify(payload()));
      body.set('file', file);
      const result = await api('document_test', body);
      report('');
      $('testResult').textContent=text(result.review.reason) + ' · ' + result.review.model;
      $('testFields').replaceChildren(...Object.entries(result.review.fields||{}).flatMap(([key,value])=>{
        const label=document.createElement('dt'),content=document.createElement('dd');
        label.textContent=key;
        content.textContent=value;
        return [label,content];
      }));
    });
  });

  (async () => {
    report(text('busy'));
    try {
      const session = await api('session');
      if (!session.authenticated || session.staff_role !== 'admin') {
        $('signIn').hidden = session.authenticated;
        report(text('denied'));
        return;
      }
      document.body.dataset.staffNavigation = 'admin';
      csrf = session.csrf;
      const data = await api('document_policy');
      ({configured} = data);
      ({rules,examples={}} = data.policy);
      provider.value = data.policy.provider;
      model.value = models[provider.value] = data.policy.model;
      for (const key of Object.keys(rules)) {
        slot.add(new Option((slots[key]?.[index] || key) + ' · ' + key, key));
      }
      showProvider();
      showSlot();
      form.hidden = false;
      report('');
    } catch (error) { report(text(error.message)); }
  })();
})();
