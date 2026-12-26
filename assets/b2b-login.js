(() => {
  'use strict';
  const requested = new URLSearchParams(location.search).get('lang');
  const lang = ['ar','en','ur'].includes(requested) ? requested : 'ar';
  const index = {ar:0,en:1,ur:2}[lang];
  const copy = {
    title:['دخول حساب الأعمال','Business account sign-in','کاروباری اکاؤنٹ میں سائن ان'],
    identifier:['البريد الإلكتروني أو رقم الجوال المسجّل','Registered email or mobile number','رجسٹرڈ ای میل یا موبائل نمبر'],
    channel:['طريقة استلام الرمز','Receive the code by','کوڈ وصول کرنے کا طریقہ'],
    whatsapp:['واتساب','WhatsApp','واٹس ایپ'],
    email:['البريد الإلكتروني','Email','ای میل'],
    password:['كلمة المرور (عند تفعيل طريقة الدخول لأول مرة)','Password (when setting up this method)','پاس ورڈ (اس طریقے کی پہلی مرتبہ ترتیب کے لیے)'],
    start:['إرسال الرمز','Send code','کوڈ بھیجیں'],
    code:['رمز الدخول المكوّن من 6 أرقام','Six-digit sign-in code','چھ ہندسوں کا سائن ان کوڈ'],
    verify:['تأكيد الرمز','Verify code','کوڈ کی تصدیق کریں'],
    back:['رجوع','Back','واپس'],
    regular:['الدخول بالطريقة الحالية','Use standard sign-in','معمول کے طریقے سے سائن ان کریں'],
    waiting:['جارٍ التحقق…','Checking…','جانچ ہو رہی ہے…'],
    otp_paused:['الدخول برمز متوقف حاليًا.','Code sign-in is currently paused.','کوڈ کے ذریعے سائن ان فی الحال موقوف ہے۔'],
    sent:['لو طريقة الدخول مفعّلة لحسابك، هيوصلك رمز صالح لمدة 5 دقائق. لو دي أول مرة، ارجع وأدخل كلمة المرور.','If this method is set up for your account, you will receive a code valid for five minutes. For first-time setup, go back and enter your password.','اگر یہ طریقہ آپ کے اکاؤنٹ کے لیے فعال ہے تو پانچ منٹ کے لیے درست کوڈ موصول ہوگا۔ پہلی مرتبہ واپس جا کر پاس ورڈ درج کریں۔'],
    bad_credentials:['تحقق من بيانات تسجيل الدخول. لو الرقم مرتبط بأكثر من حساب، استخدم بريد الحساب.','Check your sign-in details. If the number is shared, enter the account email.','سائن ان کی تفصیلات چیک کریں۔ مشترکہ نمبر کی صورت میں اکاؤنٹ کی ای میل درج کریں۔'],
    otp_invalid:['الرمز غير صحيح.','The code is incorrect.','کوڈ درست نہیں ہے۔'],
    otp_expired:['انتهت صلاحية الرمز أو محاولاته. اطلب رمزًا جديدًا.','The code expired or its attempt limit was reached. Request a new code.','کوڈ یا کوششوں کی حد ختم ہو گئی۔ نیا کوڈ طلب کریں۔'],
    otp_wait:['انتظر دقيقة قبل طلب رمز آخر.','Wait one minute before requesting another code.','دوسرا کوڈ طلب کرنے سے پہلے ایک منٹ انتظار کریں۔'],
    rate_limited:['محاولات كثيرة. حاول مرة أخرى بعد قليل.','Too many attempts. Please try again later.','بہت زیادہ کوششیں ہوئیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔'],
    otp_phone_missing:['راجع رقم الجوال المسجّل باستخدام الدخول الحالي.','Check your registered mobile number using standard sign-in.','معمول کے طریقے سے سائن ان کر کے رجسٹرڈ موبائل نمبر چیک کریں۔'],
    otp_email_missing:['راجع البريد المسجّل باستخدام الدخول الحالي.','Check your registered email using standard sign-in.','معمول کے طریقے سے سائن ان کر کے رجسٹرڈ ای میل چیک کریں۔'],
    otp_delivery_unavailable:['تعذّر طلب إرسال الرمز الآن.','The code could not be requested right now.','ابھی کوڈ کی درخواست نہیں ہو سکی۔'],
    generic:['تعذّر إكمال تسجيل الدخول. حاول مرة أخرى.','Sign-in could not be completed. Please try again.','سائن ان مکمل نہیں ہوا۔ دوبارہ کوشش کریں۔'],
  };
  const text = key => (copy[key] ?? copy.generic)[index];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = text('title') + ' | Roma B2B';
  document.querySelectorAll('[data-login-text]').forEach(node => { node.textContent = text(node.dataset.loginText); });
  const $ = id => document.getElementById(id);
  $('passwordLink').href = '/portal.php?lang='+(lang === 'ur' ? 'en' : lang)+'#login';
  const start = $('loginStart'), verify = $('loginVerify'), status = $('loginStatus');
  let csrf = '';
  const destination = () => location.assign('status.html?lang='+lang);
  async function api(action, fields) {
    const options = {credentials:'same-origin',cache:'no-store'};
    if (fields) Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(fields)});
    const response = await fetch('b2b-api.php?action='+action,options);
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'generic');
    return result;
  }
  async function submit(event, action, onSuccess) {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('[type=submit]');
    const fields = Object.fromEntries(new FormData(form));
    button.disabled = true;
    status.textContent = text('waiting');
    try { await api(action,{...fields,channel:$('channel').value,locale:lang}); onSuccess(); }
    catch (error) {
      status.textContent = text(error.message);
      if (error.message === 'otp_expired') { verify.hidden = true; start.hidden = false; }
    } finally { button.disabled = false; $('password').value = ''; }
  }
  start.addEventListener('submit',event => submit(event,'otp_start',() => {
    start.hidden = true; verify.hidden = false; status.textContent = text('sent'); $('code').focus();
  }));
  verify.addEventListener('submit',event => submit(event,'otp_verify',destination));
  $('loginBack').addEventListener('click',() => {
    verify.hidden = true; start.hidden = false; $('code').value = ''; status.textContent = '';
  });
  status.textContent = text('waiting');
  api('session').then(session => {
    if (session.authenticated) { destination(); return; }
    csrf = session.csrf;
    const channel = $('channel');
    for (const option of channel.options) option.disabled = !session[option.value+'_login'];
    const firstAvailable = [...channel.options].find(option => !option.disabled);
    if (firstAvailable) channel.value = firstAvailable.value;
    start.hidden = !firstAvailable;
    status.textContent = firstAvailable ? '' : text('otp_paused');
  }).catch(() => { status.textContent = text('generic'); });
})();
