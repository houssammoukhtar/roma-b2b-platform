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
    exampleHint: ['اكتب مثالًا ببيانات وهمية يوضح أسماء الحقول وشكلها. جرّب ملف PDF منفصلًا لمراجعة الخانات التي قرأها النموذج.', 'Use fictitious values to show the labels and formats. Test a separate PDF to review the fields the model read.', 'فرضی ڈیٹا سے خانوں کے نام اور فارمیٹ دکھائیں۔ ماڈل کے پڑھے ہوئے خانے جانچنے کے لیے الگ پی ڈی ایف آزمائیں۔'],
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
  let csrf = '', configured = {}, rules = {}, examples = {}, busy = false;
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
    sample.accept = slot.value.startsWith('store_') ? '.pdf,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif' : '.pdf';
  }
  provider.addEventListener('change', () => { model.value = models[provider.value]; showProvider(); });
  model.addEventListener('input', () => { models[provider.value] = model.value; });
  slot.addEventListener('change', showSlot);
  rule.addEventListener('input', () => { rules[slot.value] = rule.value; });
  example.addEventListener('input', () => { examples[slot.value] = example.value; });
  const payload = () => ({provider: provider.value, model: model.value.trim(), rules, examples});

  async function run(operation) {
    if (busy || !form.reportValidity()) return;
    busy = true;
    const controls = [...form.elements];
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
