(() => {
  'use strict';
  const query = new URLSearchParams(location.search);
  const requested = query.get('lang');
  const lang = ['ar','en','ur'].includes(requested) ? requested : 'ar';
  const index = {ar:0,en:1,ur:2}[lang];
  const employeeEntrance = location.pathname.endsWith('/staff-login.php');
  if (!employeeEntrance && (query.has('review') || query.get('next') === 'review')) {
    document.body.dataset.loginAudience = 'staff';
    location.replace('staff-login.php'+location.search);
    return;
  }
  document.body.dataset.loginAudience = employeeEntrance ? 'staff' : 'customer';
  const copy = {
    title:employeeEntrance?['دخول الموظفين','Employee sign-in','ملازمین کا سائن ان']:['دخول العملاء','Customer sign-in','صارفین کا سائن ان'],
    portalTitle:employeeEntrance?['بوابة الموظفين','Employee portal','ملازمین کا پورٹل']:['بوابة حسابات الأعمال','Business account portal','کاروباری اکاؤنٹ پورٹل'],
    portalDescription:employeeEntrance?['راجع الطلبات والمستندات حسب صلاحيات حسابك.','Review applications and documents according to your permissions.','اپنی رسائی کے مطابق درخواستوں اور دستاویزات کا جائزہ لیں۔']:['تابع حالة طلبك ومستنداتك وشروط التوريد.','Track your application, documents and supply terms.','اپنی درخواست، دستاویزات اور سپلائی کی شرائط دیکھیں۔'],
    apply:['فتح حساب أعمال','Apply for a business account','کاروباری اکاؤنٹ کے لیے درخواست دیں'],
    identifier:['البريد الإلكتروني أو رقم الجوال المسجّل','Registered email or mobile number','رجسٹرڈ ای میل یا موبائل نمبر'],
    channel:['طريقة استلام الرمز','Receive the code by','کوڈ وصول کرنے کا طریقہ'],
    whatsapp:['واتساب','WhatsApp','واٹس ایپ'],
    email:['البريد الإلكتروني','Email','ای میل'],
    password:['كلمة المرور (عند تفعيل طريقة الدخول لأول مرة)','Password (when setting up this method)','پاس ورڈ (اس طریقے کی پہلی مرتبہ ترتیب کے لیے)'],
    start:['إرسال الرمز','Send code','کوڈ بھیجیں'],
    code:['رمز الدخول المكوّن من 6 أرقام','Six-digit sign-in code','چھ ہندسوں کا سائن ان کوڈ'],
    verify:['تأكيد الرمز','Verify code','کوڈ کی تصدیق کریں'],
    back:['رجوع','Back','واپس'],
    regular:['الدخول بكلمة المرور','Sign in with a password','پاس ورڈ سے سائن ان کریں'],
    loginIdentifier:employeeEntrance?['البريد الوظيفي أو اسم المستخدم','Work email or username','دفتری ای میل یا صارف نام']:['البريد الإلكتروني المسجّل','Registered email','رجسٹرڈ ای میل'],
    currentPassword:['كلمة المرور','Password','پاس ورڈ'],
    signIn:['تسجيل الدخول','Sign in','سائن ان کریں'],
    codeLogin:['الدخول برمز التحقق','Sign in with a code','کوڈ سے سائن ان کریں'],
    setup:['تعيين كلمة المرور لأول مرة','Set your password for the first time','پہلی بار پاس ورڈ بنائیں'],
    forgot:['نسيت كلمة المرور','Forgot your password?','پاس ورڈ بھول گئے؟'],
    recoveryHelp:['أدخل رقم الجوال مع رمز الدولة أو البريد المسجّل. سنرسل الرمز على واتساب إلى رقم الجوال المسجّل في الحساب.','Enter your registered mobile number with its country code, or your registered email. We will send a WhatsApp code to the mobile number on your account.','ملکی کوڈ کے ساتھ اپنا رجسٹرڈ موبائل نمبر یا رجسٹرڈ ای میل درج کریں۔ کوڈ آپ کے اکاؤنٹ کے رجسٹرڈ نمبر پر واٹس ایپ سے بھیجا جائے گا۔'],
    recoverySent:['إذا كان رقم الحساب مفعّلًا للاستعادة، سيصلك رمز واتساب صالح لمدة 5 دقائق. إذا لم يصلك الرمز، تواصل مع إدارة روما لتأكيد الرقم.','If your account has a mobile number enabled for recovery, you will receive a WhatsApp code valid for five minutes. If it does not arrive, contact Roma to confirm the number.','اگر اکاؤنٹ پر بازیابی کے لیے موبائل نمبر فعال ہے تو پانچ منٹ کے لیے کارآمد واٹس ایپ کوڈ ملے گا۔ کوڈ نہ ملے تو نمبر کی تصدیق کے لیے روما سے رابطہ کریں۔'],
    newPassword:['كلمة المرور الجديدة (12 حرفًا على الأقل)','New password (at least 12 characters)','نیا پاس ورڈ (کم از کم 12 حروف)'],
    confirmPassword:['تأكيد كلمة المرور الجديدة','Confirm the new password','نئے پاس ورڈ کی تصدیق کریں'],
    savePassword:['حفظ كلمة المرور','Save password','پاس ورڈ محفوظ کریں'],
    passwordSaved:['تم حفظ كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.','Password saved. Sign in with your new password.','پاس ورڈ محفوظ ہو گیا۔ نئے پاس ورڈ سے سائن ان کریں۔'],
    password_mismatch:['كلمتا المرور غير متطابقتين.','The passwords do not match.','دونوں پاس ورڈ ایک جیسے نہیں ہیں۔'],
    invalid_password:['استخدم كلمة مرور من 12 إلى 72 بايت دون مسافات في البداية أو النهاية.','Use a password of 12 to 72 bytes without leading or trailing spaces.','شروع یا آخر میں خالی جگہ کے بغیر 12 سے 72 بائٹس کا پاس ورڈ استعمال کریں۔'],
    invalid_identifier:['أدخل البريد المسجّل أو رقم الجوال مع رمز الدولة.','Enter your registered email or mobile number with its country code.','رجسٹرڈ ای میل یا ملکی کوڈ کے ساتھ موبائل نمبر درج کریں۔'],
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
  $('customerApplyLink').href = 'apply.html?lang='+lang;
  $('customerApplyLink').hidden = employeeEntrance;
  const start = $('loginStart'), verify = $('loginVerify'), status = $('loginStatus');
  const signIn = $('passwordSignIn'), recoveryStart = $('recoveryStart'), recoveryFinish = $('recoveryFinish');
  const mode = query.get('mode');
  const reviewId = query.get('review');
  const hasReview = /^B2BA-[A-Z0-9]+$/.test(reviewId ?? '');
  const links = {passwordLink:'',codeLink:'code',setupLink:'setup',recoveryLink:'recovery'};
  for (const [id, value] of Object.entries(links)) {
    const params = new URLSearchParams({lang});
    if (value) params.set('mode',value);
    if (hasReview) params.set('review',reviewId);
    $(id).href = '?' + params;
  }
  let csrf = '';
  const destination = session => {
    const staff = ['admin','rep','staff'].includes(session.user?.role);
    if (staff && hasReview) location.assign('review.html?lang='+lang+'&id='+encodeURIComponent(reviewId));
    else if (staff) location.assign('review.html?lang='+lang);
    else location.assign('status.html?lang='+lang);
  };
  async function api(action, fields, endpoint='b2b-api.php') {
    const options = {credentials:'same-origin',cache:'no-store'};
    if (fields) Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(fields)});
    const response = await fetch((endpoint.startsWith('/') ? endpoint : './'+endpoint)+'?action='+action,options);
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'generic');
    return result;
  }
  async function submit(event, action, onSuccess, endpoint) {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('[type=submit]');
    const fields = Object.fromEntries(new FormData(form));
    button.disabled = true;
    status.textContent = text('waiting');
    try {
      const result = await api(action,{...fields,action,channel:$('channel').value,locale:lang,
        audience:employeeEntrance?'staff':'customer'},endpoint);
      await onSuccess(result);
    }
    catch (error) {
      status.textContent = text(error.message);
      if (error.message === 'otp_expired' && form === verify) { verify.hidden = true; start.hidden = false; }
      if (error.message === 'otp_expired' && form === recoveryFinish) {
        recoveryFinish.hidden = true; recoveryFinish.reset(); recoveryStart.hidden = false;
      }
    } finally { button.disabled = false; $('password').value = ''; }
  }
  const goToAccount = async () => destination(await api('session'));
  signIn.addEventListener('submit',event => submit(event,'login',goToAccount,'/api.php'));
  start.addEventListener('submit',event => submit(event,'otp_start',() => {
    start.hidden = true; verify.hidden = false; status.textContent = text('sent'); $('code').focus();
  }));
  verify.addEventListener('submit',event => submit(event,'otp_verify',goToAccount));
  recoveryStart.addEventListener('submit',event => submit(event,'recovery_start',() => {
    recoveryStart.hidden = true; recoveryFinish.hidden = false; status.textContent = text('recoverySent'); $('recoveryCode').focus();
  }));
  recoveryFinish.addEventListener('submit',event => submit(event,'recovery_finish',result => {
    csrf = result.csrf;
    recoveryFinish.reset(); recoveryFinish.hidden = true; signIn.hidden = false;
    const identifier = $('recoveryIdentifier').value;
    if (identifier.includes('@')) $('loginIdentifier').value = identifier;
    status.textContent = text('passwordSaved'); $('loginIdentifier').focus();
  }));
  $('recoveryBack').addEventListener('click',() => {
    recoveryFinish.hidden = true; recoveryFinish.reset(); recoveryStart.hidden = false; status.textContent = ''; $('recoveryIdentifier').focus();
  });
  $('loginBack').addEventListener('click',() => {
    verify.hidden = true; start.hidden = false; $('code').value = ''; status.textContent = '';
  });
  status.textContent = text('waiting');
  api('session').then(session => {
    if (session.authenticated) { destination(session); return; }
    csrf = session.csrf;
    const channel = $('channel');
    for (const option of channel.options) option.disabled = !session[option.value+'_login'];
    const firstAvailable = !employeeEntrance && [...channel.options].find(option => !option.disabled);
    if (firstAvailable) channel.value = firstAvailable.value;
    const recovery = mode === 'recovery' || mode === 'setup';
    if (recovery) $('loginTitle').textContent = text(mode === 'setup' ? 'setup' : 'forgot');
    signIn.hidden = Boolean((mode === 'code' && firstAvailable) || (recovery && session.whatsapp_login));
    start.hidden = mode !== 'code' || !firstAvailable;
    recoveryStart.hidden = !recovery || !session.whatsapp_login;
    $('passwordLink').hidden = !signIn.hidden;
    $('codeLink').hidden = !firstAvailable || mode === 'code';
    $('setupLink').hidden = !session.whatsapp_login || recovery;
    $('recoveryLink').hidden = !session.whatsapp_login || recovery;
    if ([...channel.options].filter(option => !option.disabled).length===1) channel.closest('.field').hidden=true;
    status.textContent = (mode==='code'&&!firstAvailable)||(recovery&&!session.whatsapp_login) ? text('otp_paused') : '';
  }).catch(() => { status.textContent = text('generic'); })
    .finally(() => document.querySelector('.entry-wait')?.remove());
})();
