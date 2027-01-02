(() => {
  'use strict';
  const strings = {
    title: ['استفسارات الاستيراد والتصدير', 'Import and export enquiries', 'درآمد اور برآمد سے متعلق استفسارات'],
    active: ['مفعّل', 'Enabled', 'فعال'],
    inactive: ['متوقف', 'Disabled', 'غیر فعال'],
    intro: [
      'عند التفعيل، يظهر النموذج وبيانات التواصل للزوار. تصل الاستفسارات إلى بريد القسم أدناه دون إنشاء حساب.',
      'When enabled, visitors can see the form and contact details. Enquiries go to the department email below without creating an account.',
      'فعال کرنے پر فارم اور رابطے کی تفصیلات ویب سائٹ پر نظر آئیں گی۔ استفسارات اکاؤنٹ بنائے بغیر نیچے درج ای میل پر بھیجے جائیں گے۔'
    ],
    email: ['البريد الإلكتروني لقسم التصدير', 'Export department email', 'شعبۂ برآمدات کا ای میل'],
    phone: ['هاتف القسم مع رمز الدولة (اختياري)', 'Department phone with country code (optional)', 'ملکی کوڈ کے ساتھ فون نمبر (اختیاری)'],
    toggle: ['إظهار النموذج واستقبال الاستفسارات', 'Show the form and accept enquiries', 'فارم دکھائیں اور استفسارات وصول کریں'],
    save: ['حفظ الإعدادات', 'Save settings', 'ترتیبات محفوظ کریں'],
    pending: ['تسري التغييرات بعد الحفظ.', 'Changes take effect after saving.', 'تبدیلیاں محفوظ کرنے کے بعد لاگو ہوں گی۔'],
    saving: ['جارٍ الحفظ…', 'Saving…', 'محفوظ کیا جا رہا ہے…'],
    savedOn: ['تم الحفظ وتفعيل النموذج.', 'Saved. The form is enabled.', 'ترتیبات محفوظ ہو گئیں۔ فارم فعال ہے۔'],
    savedOff: ['تم الحفظ. النموذج وبيانات التواصل مخفية عن الزوار.', 'Saved. The form and contact details are hidden from visitors.', 'ترتیبات محفوظ ہو گئیں۔ فارم اور رابطے کی تفصیلات زائرین سے مخفی ہیں۔'],
    invalid_email: ['أدخل بريدًا صالحًا للقسم قبل التفعيل.', 'Enter a valid department email before enabling the form.', 'فارم فعال کرنے سے پہلے شعبے کا درست ای میل درج کریں۔'],
    invalid_phone: ['أدخل رقمًا من ٧ إلى ١٥ رقمًا أو اترك الحقل فارغًا.', 'Use 7 to 15 digits or leave the phone blank.', '۷ سے ۱۵ ہندسے درج کریں یا فون کا خانہ خالی چھوڑ دیں۔'],
    failed: ['تعذّر تأكيد الحفظ. راجع الاتصال وأعد المحاولة.', 'Could not confirm the save. Check your connection and try again.', 'محفوظ کرنے کی تصدیق نہیں ہوئی۔ اپنا کنکشن چیک کریں اور دوبارہ کوشش کریں۔']
  };
  let version = 0;
  window.romaExportSettings = async (api, lang) => {
    const current = ++version;
    document.getElementById('romaExportAdmin')?.remove();
    const heading = document.querySelector('#reviewMain .desk-heading');
    if (!heading || typeof api !== 'function') return;
    let response;
    try { response = await api('export_settings'); }
    catch { return; }
    if (!response?.ok || !response.settings || current !== version || !heading.isConnected) return;
    const language = String(lang ?? document.documentElement.lang).toLowerCase().split('-')[0];
    const index = ({ ar: 0, en: 1, ur: 2, 0: 0, 1: 1, 2: 2 })[language] ?? 0;
    const t = key => strings[key][index];
    const panel = document.createElement('details');
    panel.id = 'romaExportAdmin';
    panel.lang = ['ar', 'en', 'ur'][index];
    panel.dir = index === 1 ? 'ltr' : 'rtl';
    panel.innerHTML = `
      <summary>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-1 2 9 6 9-6"/></svg>
        <span>${t('title')}</span>
        <b class="rea-state"></b>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
      </summary>
      <form autocomplete="off" novalidate>
        <p>${t('intro')}</p>
        <div class="rea-fields">
          <label>${t('email')}<input name="email" type="email" dir="ltr" autocomplete="off" spellcheck="false" maxlength="254"></label>
          <label>${t('phone')}<input name="phone" type="tel" dir="ltr" autocomplete="off" maxlength="80"></label>
        </div>
        <div class="rea-actions">
          <label><input type="checkbox" name="enabled" role="switch"><span>${t('toggle')}</span></label>
          <button type="submit">${t('save')}</button>
        </div>
        <p role="status" aria-live="polite" aria-atomic="true"></p>
      </form>`;
    const form = panel.querySelector('form');
    const { email, phone, enabled } = form.elements;
    const button = form.querySelector('button');
    const message = form.querySelector('[role="status"]');
    const notice = (key, error = false) => {
      message.textContent = t(key);
      message.classList.toggle('rea-error', error);
    };
    const fill = settings => {
      email.value = settings.email || '';
      phone.value = settings.phone || '';
      enabled.checked = settings.enabled === true;
      email.required = enabled.checked;
      panel.dataset.enabled = String(enabled.checked);
      panel.querySelector('.rea-state').textContent = t(enabled.checked ? 'active' : 'inactive');
    };
    const invalid = (field, key) => {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      notice(key, true);
    };
    fill(response.settings);
    form.addEventListener('input', event => {
      email.required = enabled.checked;
      event.target.removeAttribute('aria-invalid');
      if (event.target === enabled) email.removeAttribute('aria-invalid');
      notice('pending');
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled || current !== version) return;
      if (!email.validity.valid) return invalid(email, 'invalid_email');
      const payload = { enabled: enabled.checked, email: email.value.trim(), phone: phone.value.trim() };
      const controls = [button, email, phone, enabled];
      controls.forEach(item => { item.disabled = true; });
      button.textContent = t('saving');
      message.textContent = '';
      let result;
      try { result = await api('export_save', payload); }
      catch (error) { result = { error: error.message }; }
      finally {
        controls.forEach(item => { item.disabled = false; });
        button.textContent = t('save');
      }
      if (current !== version || !panel.isConnected) return;
      if (result?.ok && result.settings) {
        fill(result.settings);
        notice(enabled.checked ? 'savedOn' : 'savedOff');
      } else if (['forbidden', 'unauthorized', 'auth_required'].includes(result?.error)) {
        panel.remove();
      } else if (result?.error === 'invalid_phone' || result?.error === 'invalid_email') {
        invalid(result.error === 'invalid_phone' ? phone : email, result.error);
      } else {
        notice('failed', true);
      }
    });
    heading.after(panel);
  };
})();
