/* Roma B2B - protected application status & reviewer desk */
(()=>{"use strict";
const page=document.body.dataset.page;
if(!['status','review'].includes(page))return;
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const apiURL='b2b-api.php?action=';
const fmtDate=x=>{try{return new Date(x).toLocaleString(document.documentElement.lang||'ar',{dateStyle:'medium',timeStyle:'short'})}catch{return x||'—'}};
const fieldNames={
 company:['اسم المنشأة','Company name','کمپنی کا نام'], registration:['السجل التجاري','Commercial registration','تجارتی رجسٹریشن'],
 sector:['النشاط','Business activity','کاروباری سرگرمی'], activity_other:['نشاط آخر','Other business activity','دیگر کاروباری سرگرمی'],
 issue_date:['تاريخ الإصدار','Issue date','اجرا کی تاریخ'], issue_region:['منطقة الإصدار','Issue region','اجرا کا علاقہ'],
 civil_number:['رقم السجل المدني','Civil registration number','سول رجسٹریشن نمبر'], expiry_date:['انتهاء السجل','Registration expiry','رجسٹریشن کی میعاد'],
 vat:['الرقم الضريبي','VAT number','وی اے ٹی نمبر'], name:['الاسم','Name','نام'], phone:['الجوال','Mobile','موبائل'],
 identity_number:['رقم الهوية','Identity number','شناختی نمبر'], address:['العنوان','Address','پتہ'], street:['الشارع','Street','گلی'],
 postal_code:['الرمز البريدي','Postal code','پوسٹل کوڈ'], building_number:['رقم المبنى','Building number','عمارت نمبر'],
 unified_national_number:['الرقم الوطني الموحد','Unified national number','متحدہ قومی نمبر'],
 latitude:['خط العرض','Latitude','عرض بلد'], longitude:['خط الطول','Longitude','طول بلد'],
 categories:['المنتجات المطلوبة','Requested products','مطلوبہ مصنوعات'], account_holder:['صاحب الحساب','Account holder','اکاؤنٹ ہولڈر'],
 purchasers:['مفوّضو الشراء','Authorized purchasers','مجاز خریدار'], receivers:['مفوّضو الاستلام','Authorized receivers','مجاز وصول کنندگان'],
 accountants:['مسؤولو الحسابات','Account contacts','اکاؤنٹ رابطے'], branches:['الفروع','Branches','شاخیں'],
 company_phone:['جوال المنشأة','Company mobile','کمپنی کا موبائل'], company_email:['بريد المنشأة','Company email','کمپنی کی ای میل'],
 applicant:['مقدّم الطلب','Applicant','درخواست گزار'], intake_version:['إصدار نموذج الطلب','Application form version','درخواست فارم کا ورژن']
};
let csrf='',viewer=null,selected=null,records=[],staffRole=null;
let staffAccess={groups:[],rights:[]},profileEmail='',staffGroup='',staffView='',openedFrom=null,detailRequest=0;
let approvalDesk=false;
const approvalStates=['submitted','under_review','signed_submitted','accounting_pending'];
const pageQuery=new URLSearchParams(location.search);
const hasGroup=key=>staffAccess.groups.includes(key);
const hasRight=key=>staffAccess.rights.includes(key);
const statusError=$('#statusError')||$('#reviewError');
const requestedLocale=new URLSearchParams(location.search).get('lang')||document.documentElement.lang;
const locale=['ar','en','ur'].includes(requestedLocale)?requestedLocale:'ar';
document.documentElement.lang=locale;
document.documentElement.dir=locale==='en'?'ltr':'rtl';
const labels={
 codeLogin:['تسجيل الدخول برمز','Sign in with a code','کوڈ سے سائن ان'],
 deliveryTitle:['إرسال الرسائل عبر Bird','Bird message delivery','Bird کے ذریعے پیغامات'],
 deliveryWhatsapp:['واتساب','WhatsApp','واٹس ایپ'],
 deliveryEmail:['البريد الإلكتروني','Email','ای میل'],
 deliveryNotifications:['تحديثات الطلبات','Application updates','درخواست کی تازہ کاریاں'],
 deliveryLogin:['رموز الدخول','Sign-in codes','سائن ان کوڈز'],
 deliveryOn:['مفعّل','On','فعال'],
 deliveryOff:['موقوف','Paused','موقوف'],
 deliveryEnable:['تشغيل','Enable','فعال کریں'],
 deliveryDisable:['إيقاف','Pause','موقوف کریں'],
 deliveryConfirm:['تأكيد تشغيل الإرسال على اللايف؟','Enable delivery in production?','لائیو نظام میں پیغام رسانی فعال کریں؟'],
 deliveryPending:['استنى تحقق Bird من دومين البريد قبل تشغيل الإرسال.','Bird must verify the email domain before delivery can be enabled.','پیغام رسانی سے پہلے Bird کو ای میل ڈومین کی تصدیق کرنا ہوگی۔'],
 deliveryUnavailable:['إعدادات Bird غير متاحة حاليًا.','Bird settings are currently unavailable.','Bird کی ترتیبات فی الحال دستیاب نہیں ہیں۔'],
 approvals:['الطلبات بانتظار الاعتماد','Applications awaiting approval','منظوری کی منتظر درخواستیں'],
 openManagement:['إدارة المنصة','Manage platform','پلیٹ فارم کا انتظام'],
 openApprovals:['قائمة الاعتماد','Approval queue','منظوری کی فہرست'],
 approvalAlert:['إشعار طلب اعتماد جديد','New approval alerts','نئی منظوری کی اطلاع'],
 approvalEmail:['بريد أو اسم مستخدم الأدمن المسؤول','Approving administrator email or username','منتظم کی ای میل یا صارف نام'],
 approvalPhone:['واتساب المسؤول مع رمز الدولة','Approver’s WhatsApp number with country code','ملکی کوڈ کے ساتھ منتظم کا واٹس ایپ نمبر'],
 saveApprovalAlert:['حفظ المستلم','Save recipient','وصول کنندہ محفوظ کریں'],
 testApprovalAlert:['إرسال اختبار واتساب','Send WhatsApp test','واٹس ایپ آزمائش بھیجیں'],
 staffWhatsappTest:['اختبار واتساب لموظف','Employee WhatsApp test','ملازم کے واٹس ایپ کی آزمائش'],
 staffWhatsappCheck:['تحقق من حالة التسليم','Check delivery status','ترسیل کی حالت دیکھیں'],
 staffWhatsappStatus:['حالة التسليم في Bird','Delivery status in Bird','Bird میں ترسیل کی حالت'],
 staffWhatsappConfirm:['إرسال اختبار واحد لرقم واتساب الموظف المسجل؟','Send one test to the employee’s saved WhatsApp number?','ملازم کے محفوظ واٹس ایپ نمبر پر ایک آزمائش بھیجیں؟'],
 enableApprovalAlert:['تشغيل تنبيهات الاعتماد','Enable approval alerts','منظوری کی اطلاعات فعال کریں'],
 openApprovalTest:['فتح طلب الاختبار','Open test application','آزمائشی درخواست کھولیں'],
 approvalTestConfirm:['إرسال رسالة واتساب واحدة للمستلم المحفوظ؟','Send one WhatsApp message to the saved recipient?','محفوظ وصول کنندہ کو ایک واٹس ایپ پیغام بھیجیں؟'],
 approvalEnableConfirm:['هل فتح زر رسالة الاختبار نفس الطلب؟ وافق لتشغيل تنبيهات الاعتماد.','Did the test message button open the matching application? Confirm to enable alerts.','کیا آزمائشی پیغام کے بٹن نے درست درخواست کھولی؟ اطلاعات فعال کرنے کے لیے تصدیق کریں۔'],
 approvalTestAccepted:['Bird قبل رسالة الاختبار. افتح زر الرسالة وقارن رقم الطلب.','Bird accepted the test message. Open its button and compare the application number.','Bird نے آزمائشی پیغام قبول کیا۔ بٹن کھول کر درخواست نمبر کا موازنہ کریں۔'],
 approval_test_required:['أرسل اختبار واتساب وافتح رابط الطلب أولًا.','Send a WhatsApp test and open the application first.','پہلے واٹس ایپ آزمائش بھیجیں اور درخواست کھولیں۔'],
 approval_test_send_failed:['Bird لم يقبل رسالة الاختبار.','Bird did not accept the test message.','Bird نے آزمائشی پیغام قبول نہیں کیا۔'],
 approval_recipient_required:['احفظ المستلم أولًا.','Save the recipient first.','پہلے وصول کنندہ محفوظ کریں۔'],
 approval_recipient_changed:['تغيّر المستلم. أعد الاختبار بالرقم الجديد.','The recipient changed. Repeat the test using the new number.','وصول کنندہ بدل گیا۔ نئے نمبر پر دوبارہ آزمائیں۔'],
 staffCreate:['إضافة موظف','Add employee','ملازم شامل کریں'],
 staffName:['الاسم الكامل','Full name','پورا نام'],
 staffCountry:['الدولة ورمز الاتصال','Country and calling code','ملک اور ڈائلنگ کوڈ'],
 staffChooseCountry:['اختَر الدولة','Choose a country','ملک منتخب کریں'],
 staffPhone:['رقم واتساب','WhatsApp number','واٹس ایپ نمبر'],
 staffSavePhone:['حفظ الرقم','Save number','نمبر محفوظ کریں'],
 staffPhoneSaved:['تم حفظ رقم واتساب.','WhatsApp number saved.','واٹس ایپ نمبر محفوظ ہو گیا۔'],
 staffChooseRole:['اختَر الدور','Choose a role','کردار منتخب کریں'],
 staffPassword:['كلمة المرور (اختيارية، يعيّنها الموظف عبر واتساب عند تركها فارغة)','Password (optional; leave blank for WhatsApp setup)','پاس ورڈ (اختیاری، واٹس ایپ سے ترتیب کے لیے خالی چھوڑیں)'],
 staffCreated:['تم إنشاء حساب الموظف.','Employee account created.','ملازم کا اکاؤنٹ بن گیا۔'],
 staff_email_exists:['البريد مرتبط بحساب موجود. حمّل الحساب لتعديل رقمه.','This email has an account. Load it to update its number.','یہ ای میل موجودہ اکاؤنٹ سے منسلک ہے۔'],
 invalid_contact_phone:['راجع الرقم ورمز الدولة المختار.','Check the number and selected country code.','نمبر اور منتخب ملکی کوڈ دیکھیں۔'],
 staffAdminConfirm:['إنشاء حساب بصلاحيات مدير المنصة؟','Create an account with platform administrator access?','پلیٹ فارم منتظم کی رسائی کے ساتھ اکاؤنٹ بنائیں؟'],
 ownStaffProfile:['بيانات حسابي','My profile','میری پروفائل'],
 saveOwnStaffProfile:['حفظ البيانات','Save profile','پروفائل محفوظ کریں'],
 ownStaffSaved:['تم حفظ بيانات حسابك.','Your profile was saved.','آپ کی پروفائل محفوظ ہو گئی۔'],
 staffOptionalEmail:['البريد الوظيفي (اختياري مع اسم مستخدم)','Work email (optional with a username)','دفتری ای میل (صارف نام کے ساتھ اختیاری)'],
 staffUsername:['اسم المستخدم','Username','صارف نام'],
 staffLookup:['البريد الوظيفي أو اسم المستخدم','Work email or username','دفتری ای میل یا صارف نام'],
 staffDepartment:['الإدارة','Department','شعبہ'],
 departments:['الإدارات','Departments','شعبے'],
 salesDepartment:['المبيعات','Sales','فروخت'],
 marketingDepartment:['التسويق','Marketing','مارکیٹنگ'],
 departmentEmpty:['لا توجد حسابات مسجّلة في هذه الإدارة بعد.','No accounts are registered in this department yet.','اس شعبے میں ابھی کوئی اکاؤنٹ رجسٹرڈ نہیں ہے۔'],
 documentExamples:['أمثلة المستندات وفحصها','Document examples and screening','دستاویزات کی مثالیں اور جانچ'],
 approvalGuide:['إجراءات اعتماد الطلب','Approval process','درخواست کی منظوری کا عمل'],
 approvalGuideReceive:['افتح الطلب الجديد من القائمة أو من زر إشعار واتساب. راجع بيانات المنشأة والمستندات.','Open a new request from the queue or the WhatsApp button. Review the company information and documents.','فہرست یا واٹس ایپ بٹن سے درخواست کھولیں۔ کمپنی کی معلومات اور دستاویزات دیکھیں۔'],
 approvalGuideDecide:['اعتمد الأقسام الصحيحة. لو قسم محتاج تعديل، رجّعه للعميل بملاحظة. بعد مراجعة الأقسام اعتمد الطلب أو ارفضه مع السبب.','Approve valid sections. Return any section that needs changes with a note. After reviewing the sections, approve or decline the request with a reason.','درست حصے منظور کریں۔ ترمیم درکار ہو تو نوٹ کے ساتھ واپس بھیجیں۔ جائزے کے بعد درخواست منظور کریں یا وجہ کے ساتھ مسترد کریں۔'],
 approvalGuideTerms:['لو اتغيّر الحد الائتماني أو مدة السداد، الطلب يستنى موافقة العميل على الشروط الجديدة.','If you change the credit limit or payment term, the request waits for the customer to accept the new terms.','کریڈٹ حد یا ادائیگی کی مدت بدلنے پر صارف کی رضامندی کا انتظار ہوگا۔'],
 approvalGuideFollow:['بعد التفعيل، وجّه الملف للموظف المختص من «إحالة الملفات والمتابعة». كود العميل يتسجل من «الحسابات».','After activation, assign the case from Assignment and follow-up. Save the customer code in Accounting.','فعال ہونے کے بعد فالو اپ سے فائل تفویض کریں۔ اکاؤنٹنگ میں صارف کوڈ محفوظ کریں۔'],
 staffProfileOnly:['حساب موظف','Employee profile','ملازم پروفائل'],
 staff_login_required:['أدخل بريدًا وظيفيًا أو اسم مستخدم صالحًا.','Enter a work email or a valid username.','دفتری ای میل یا درست صارف نام درج کریں۔'],
 approval_user_required:['اختَر بريد حساب أدمن نشط في روما B2B.','Use an active Roma B2B administrator email.','فعال روما بی ٹو بی منتظم کی ای میل درج کریں۔'],
 approvalReady:['إشعار الاعتماد مفعّل للرقم المحدد.','Approval alerts are on for the selected number.','منتخب نمبر کے لیے منظوری کی اطلاعات فعال ہیں۔'],
 approvalPaused:['إشعار الاعتماد موقوف.','Approval alerts are paused.','منظوری کی اطلاعات موقوف ہیں۔'],
 staffTitle:['لوحة إدارة روما B2B','Roma B2B administration','روما بی ٹو بی انتظامیہ'],
 deskNav:['أقسام الإدارة','Administration sections','انتظامی حصے'],
 deskJourney:['مسار العمل','Workflow navigation','کام کا راستہ'],
 deskInbox:['مراجعة الطلبات','Application review','درخواستوں کا جائزہ'],
 deskWaiting:['رد العميل','Customer response','صارف کا جواب'],
 deskAssigned:['التفعيل والمتابعة','Activation and follow-up','فعال کاری اور پیروی'],
 deskCustomerCode:['كود العميل','Customer code','صارف کا کوڈ'],
 deskWork:['العمل اليومي','Daily work','روزمرہ کا کام'],
 deskManagement:['إدارة المنصة','Platform management','پلیٹ فارم کا انتظام'],
 deskTools:['أدوات الإدارة','Administration tools','انتظامی ٹولز'],
 deskMore:['أقسام الإدارة','Management sections','انتظامی حصے'],
 headerMenu:['القائمة','Menu','مینو'],
 staffPeople:['الموظفون والصلاحيات','Staff and permissions','عملہ اور اختیارات'],
 staffAdmin:['مدير المنصة','Platform administrator','پلیٹ فارم منتظم'],
 staffNoSections:['لا توجد أقسام مفعّلة لحسابك. تواصل مع مدير المنصة.','No sections are enabled for your account. Contact the platform administrator.','آپ کے اکاؤنٹ کے لیے کوئی حصہ فعال نہیں ہے۔ منتظم سے رابطہ کریں۔'],
 deskResults:['الطلبات المعروضة','Applications shown','دکھائی گئی درخواستیں'],
 deskAll:['الكل','All','تمام'],
 backToQueue:['رجوع للطلبات','Back to applications','درخواستوں پر واپس جائیں'],
 verifyNote:['مطابقة السند الإلكتروني','Verify the credit document','قرض کی دستاویز کی تصدیق'],
 noteAmount:['القيمة المدونة في السند (ر.س)','Amount on the credit document (SAR)','دستاویز پر درج رقم (سعودی ریال)'],
 noteMatch:['راجعت السند وتأكدت من مطابقة قيمته للحد المعتمد','I verified the document and matched its amount to the approved limit','میں نے دستاویز اور منظور شدہ حد سے اس کی رقم کی تصدیق کی ہے'],
 accountComplete:['استكمال الحساب التجاري','Complete the business account','کاروباری اکاؤنٹ مکمل کریں'],
 accountRepresentative:['المسؤول عن الحساب','Account representative','اکاؤنٹ کا نمائندہ'],
 accountSupplier:['المورد أو المصدر','Supplier or source','سپلائر یا ذریعہ'],
 accountNotes:['ملاحظات الحسابات','Accounting notes','اکاؤنٹنگ نوٹس'],
 staffConfirm:['تأكيد الإجراء؟','Confirm this action?','اس کارروائی کی تصدیق کریں؟'],
 staffError:['تعذّر إكمال الإجراء. حاول مرة أخرى.','The action could not be completed. Try again.','کارروائی مکمل نہیں ہو سکی۔ دوبارہ کوشش کریں۔'],
 missingStaffEmail:['أدخل بريد الموظف.','Enter the employee email.','ملازم کی ای میل درج کریں۔'],
 missingAccountFields:['أدخل كود العميل ومسؤول الحساب قبل التفعيل.','Enter the customer code and account representative before activation.','فعال کرنے سے پہلے صارف کوڈ اور اکاؤنٹ نمائندہ درج کریں۔'],
 missingLimit:['أدخل الحد الائتماني المعتمد.','Enter the approved credit limit.','منظور شدہ کریڈٹ حد درج کریں۔'],
 missingNote:['راجع قيمة السند وأكّد المطابقة.','Check the document amount and confirm the match.','دستاویز کی رقم اور اس کی مطابقت کی تصدیق کریں۔'],
 operations:['التشغيل والطلبات','Operations and orders','آپریشنز اور آرڈرز'],
 catalogManager:['المنتجات والمحتوى','Catalog and content','کیٹلاگ اور مواد'],
 integrations:['مركز التكاملات','Integration center','انضمام مرکز'],
 controlCenter:['مركز التحكم','Control center','کنٹرول سینٹر'],
 legacyDashboard:['لوحة الإدارة الرئيسية','Main admin dashboard','مرکزی انتظامی ڈیش بورڈ'],
 bulkManager:['التحديثات بالجملة','Bulk management','بلک مینجمنٹ'],
 mediaLibrary:['مكتبة الوسائط','Media library','میڈیا لائبریری'],
 studio:['الاستوديو','Studio','اسٹوڈیو'],
 translationCenter:['مركز الترجمة','Translation center','ترجمہ مرکز'],
 language:['لغة اللوحة','Dashboard language','ڈیش بورڈ کی زبان'],
 downloadDocument:['تحميل المستند','Download document','دستاویز ڈاؤن لوڈ کریں'],
 previewDocuments:['المستندات','Documents','دستاویزات'],
 fileList:['الملفات المرفوعة','Uploaded files','اپ لوڈ کی گئی فائلیں'],
 reviewDataStep:['مراجعة البيانات','Review details','معلومات کا جائزہ'],
 sectionData:['عرض بيانات القسم','View section details','حصے کی تفصیلات دیکھیں'],
 decisionStep:['قرار الطلب','Decision','درخواست کا فیصلہ'],
 reviewSteps:['مراحل مراجعة الطلب','Review steps','جائزے کے مراحل'],
 decisionPending:['اعتمد الأقسام المطلوبة من تبويب «مراجعة البيانات» لتظهر الموافقة النهائية.','Approve the remaining sections under “Review details” to make final approval available.','حتمی منظوری کے لیے «معلومات کا جائزہ» میں باقی حصے منظور کریں۔'],
 previewPrevious:['السابق','Previous','پچھلا'],
 previewNext:['التالي','Next','اگلا'],
 previewPage:['صفحة','Page','صفحہ'],
 previewZoom:['تكبير','Zoom in','بڑا کریں'],
 previewDownload:['تحميل','Download','ڈاؤن لوڈ'],
 previewFit:['ملاءمة العرض','Fit width','چوڑائی کے مطابق'],
 previewFitPage:['ملاءمة الصفحة','Fit page','صفحے کے مطابق'],
 previewLoading:['جارٍ تحميل المعاينة…','Loading preview…','پیش نظارہ لوڈ ہو رہا ہے…'],
 previewUnavailable:['تعذّرت معاينة هذا الملف. يمكنك تحميل النسخة الأصلية.','This file could not be previewed. You can download the original.','اس فائل کا پیش نظارہ دستیاب نہیں۔ اصل فائل ڈاؤن لوڈ کریں۔'],
 approvalProgress:['الأقسام المعتمدة','Approved sections','منظور شدہ حصے'],
 documentsEmpty:['لم تُرفع مستندات لهذا الطلب بعد.','No documents have been uploaded.','ابھی کوئی دستاویز اپ لوڈ نہیں ہوئی۔'],
 historyEmpty:['لا توجد إجراءات حتى الآن.','No activity yet.','ابھی کوئی کارروائی نہیں ہوئی۔'],
 draft_created:['إنشاء مسودة','Draft created','مسودہ بنایا گیا'],
 application_edited:['تعديل الطلب','Application edited','درخواست میں ترمیم کی گئی'],
 application_submitted:['إرسال الطلب','Application submitted','درخواست جمع کرائی گئی'],
 document_uploaded:['رفع مستند','Document uploaded','دستاویز اپ لوڈ ہوئی'],
 section_reviewed:['مراجعة قسم','Section reviewed','حصے کا جائزہ لیا گیا'],
 offer_accepted:['وافق العميل على الشروط','Customer accepted the terms','صارف نے شرائط قبول کیں'],
 signed_documents_submitted:['إرسال المستندات الموقّعة','Signed documents submitted','دستخط شدہ دستاویزات جمع ہوئیں'],
 assign_application:['إحالة الطلب','Application assigned','درخواست تفویض ہوئی'],
 set_customer_code:['حفظ كود العميل','Customer code saved','صارف کوڈ محفوظ ہوا'],
 customer_message:['رسالة للعميل','Customer message','صارف کو پیغام'],
 internal_note:['ملاحظة داخلية','Internal note','اندرونی نوٹ'],
 staffPrivacy:['بيانات الطلبات متاحة للموظفين المصرح لهم. قرارات المراجعة محفوظة في السجل.','Application details are available to authorized staff. Review decisions are logged.','درخواست کی تفصیلات مجاز عملے کے لیے دستیاب ہیں۔ جائزے کے فیصلے ریکارڈ ہوتے ہیں۔'],
 staffDenied:['يلزم حساب موظف مصرح له.','An authorized staff account is required.','مجاز عملے کا اکاؤنٹ درکار ہے۔'],
 staffLoginCopy:['سجّل الدخول لمراجعة الطلب.','Sign in to review the application.','درخواست کا جائزہ لینے کے لیے سائن ان کریں۔'],
 staffLoading:['جاري التحقق من صلاحية الدخول…','Checking access…','رسائی کی جانچ جاری ہے…'],
 staffLogin:['تسجيل الدخول','Sign in','سائن ان'],
 staffHome:['الرئيسية','Home','مرکزی صفحہ'],
 staffCatalog:['الكتالوج','Catalog','کیٹلاگ'],
 staffTracking:['متابعة طلب عميل','Track an application','درخواست کی پیروی'],
 staffRefresh:['تحديث','Refresh','تازہ کریں'],
 staffSearch:['بحث بالمنشأة أو البريد أو رقم الطلب','Search by company, email or application number','کمپنی، ای میل یا درخواست نمبر سے تلاش کریں'],
 staffFilter:['حالة الطلب','Application status','درخواست کی حالت'],
 staffAllStatuses:['جميع الحالات','All statuses','تمام حالتیں'],
 staffCompany:['المنشأة','Company','کمپنی'],
 staffStatus:['الحالة','Status','حالت'],
 staffClose:['إغلاق','Close','بند کریں'],
 staffDetails:['البيانات التفصيلية','Application details','درخواست کی تفصیلات'],
 staffDocuments:['المستندات المحمية','Protected documents','محفوظ دستاویزات'],
 staffHistory:['سجل الإجراءات','Activity log','کارروائیوں کا ریکارڈ'],
 staffDecision:['قرار المراجعة','Review decision','جائزے کا فیصلہ'],
 staffReviewNote:['سبب الرفض أو ملاحظة العميل','Reason for rejection or note to the customer','مسترد کرنے کی وجہ یا صارف کے لیے نوٹ'],
 begin_review:['بدء المراجعة','Begin review','جائزہ شروع کریں'],
 request_changes:['طلب تعديلات','Request changes','تبدیلیاں طلب کریں'],
 reject:['رفض مع السبب','Reject with a reason','وجہ کے ساتھ مسترد کریں'],
 approve:['اعتماد الطلب','Approve application','درخواست منظور کریں'],
 send_to_accounting:['إرسال للحسابات','Send to accounting','اکاؤنٹنگ کو بھیجیں'],
 activate:['اعتماد وتفعيل الحساب','Approve and activate','منظور اور فعال کریں'],
 staffPermissions:['صلاحيات الموظف','Employee permissions','ملازم کے اختیارات'],
 staffSetup:['حمّل حساب الموظف ببريده، ثم اضبط صلاحيات التنفيذ والأقسام الظاهرة له.','Load the employee by email and set their permissions and visible sections.','ای میل سے ملازم کا اکاؤنٹ کھول کر اختیارات اور دکھائی دینے والے حصے منتخب کریں۔'],
 staffLoad:['تحميل صلاحيات الموظف','Load employee permissions','ملازم کے اختیارات کھولیں'],
 staffActions:['صلاحيات التنفيذ','Action permissions','کارروائی کے اختیارات'],
 staffSections:['الأقسام الظاهرة للموظف','Visible sections','نظر آنے والے حصے'],
 staffEmail:['البريد الإلكتروني لموظف روما','Roma employee email','روما ملازم کی ای میل'],
 staffRole:['الدور الوظيفي','Job role','ملازمت کا کردار'],
 reviewerRole:['مراجع','Reviewer','جائزہ کار'],
 accountantRole:['محاسب','Accountant','اکاؤنٹنٹ'],
 removeRole:['إلغاء التفويض','Revoke access','رسائی منسوخ کریں'],
 savePermissions:['حفظ الصلاحيات','Save permissions','اختیارات محفوظ کریں'],
 savedPermissions:['تم حفظ صلاحيات الموظف.','Employee permissions saved.','ملازم کے اختیارات محفوظ ہو گئے۔'],
 loadFirst:['حمّل حساب الموظف قبل حفظ الصلاحيات.','Load the employee before saving permissions.','محفوظ کرنے سے پہلے ملازم کا اکاؤنٹ کھولیں۔'],
 incoming:['الطلبات','Applications','درخواستیں'],
 noMatches:['لا توجد طلبات مطابقة.','No matching applications.','کوئی مماثل درخواست نہیں۔'],
 openRequest:['فتح','Open','کھولیں'],
 queued:['إشعارات في قائمة الانتظار','Notifications queued','قطار میں اطلاعات'],
 queueRight:['عرض قائمة الطلبات','View the application queue','درخواستوں کی فہرست دیکھیں'],
 reviewRight:['مراجعة الطلبات القديمة','Review legacy applications','پرانے درخواستوں کا جائزہ'],
 assignedRight:['الوصول إلى الملفات المُحالة إليه','Access assigned applications','تفویض شدہ درخواستوں تک رسائی'],
 assignRight:['إحالة الملفات للموظفين','Assign applications to staff','درخواستیں عملے کو تفویض کریں'],
 accountingRight:['حفظ كود العميل المحاسبي','Save the accounting customer code','اکاؤنٹنگ کسٹمر کوڈ محفوظ کریں'],
 messagesRight:['مراسلة العميل من صفحة الطلب','Message the customer from the application','درخواست سے صارف کو پیغام دیں'],
 notesRight:['قراءة وإضافة الملاحظات الداخلية','Read and add internal notes','اندرونی نوٹس دیکھیں اور شامل کریں'],
 reviewGroup:['الطلبات والمراجعة','Applications and review','درخواستیں اور جائزہ'],
 followUpGroup:['إحالة الملفات والمتابعة','Assignment and follow-up','تفویض اور فالو اپ'],
 accountingGroup:['الحسابات','Accounting','اکاؤنٹنگ'],
 draft_documents:['مسودة / استكمال المستندات','Draft / complete documents','مسودہ / دستاویزات مکمل کریں'],
 submitted:['بانتظار المراجعة','Submitted for review','جائزے کے لیے بھیج دی گئی'],
 under_review:['قيد مراجعة الإدارة','Under review','زیرِ جائزہ'],
 approved_pending_signature:['انتظار السند الإلكتروني المعتمد','Awaiting signed credit document','دستخط شدہ قرض دستاویز کا انتظار'],
 signed_submitted:['استلام السند الإلكتروني للمراجعة','Credit document received','قرض کی دستاویز موصول ہو گئی'],
 accounting_pending:['مراجعة الحسابات','Accounting review','اکاؤنٹنگ جائزہ'],
 active:['حساب مفعل','Account active','اکاؤنٹ فعال ہے'],
 rejected:['الطلب مرفوض','Application rejected','درخواست مسترد ہے'],
 requestNumber:['رقم الطلب','Application number','درخواست نمبر'],
 accountType:['نوع الحساب','Account type','اکاؤنٹ کی قسم'],
 cash:['نقدي','Cash','نقد'],
 credit:['آجل','Credit','ادھار'],
 ownerName:['اسم العميل','Customer name','صارف کا نام'],
 email:['البريد الإلكتروني','Email address','ای میل'],
 city:['المدينة','City','شہر'],
 createdAt:['أنشئ بتاريخ','Created','بنائی گئی'],
 updatedAt:['آخر تحديث','Last updated','آخری اپ ڈیٹ'],
 requestedDays:['مدة السداد المطلوبة (يوم)','Requested payment term (days)','درخواست کردہ مدت (دن)'],
 requestedLimit:['الحد الائتماني المطلوب','Requested credit limit','درخواست کردہ کریڈٹ حد'],
 productValue:['قيمة المنتجات المطلوبة','Requested product value','مطلوبہ مصنوعات کی مالیت'],
 approvedLimit:['الحد الائتماني المعتمد','Approved credit limit','منظور شدہ کریڈٹ حد'],
 legal:['بيانات الشركة والوثائق','Company details and documents','کمپنی کی معلومات اور دستاویزات'],
 owner:['صاحب الحساب ومقدّم الطلب','Owner and applicant','مالک اور درخواست گزار'],
 location:['العنوان والفروع','Location and branches','پتہ اور شاخیں'],
 purchasing:['المنتجات والائتمان','Products and credit','مصنوعات اور کریڈٹ'],
 people:['المسؤولون والمفوّضون','Authorized contacts','مجاز افراد'],
 waiting_customer:['في انتظار رد العميل','Awaiting customer response','صارف کے جواب کا انتظار'],
 pending:['بانتظار المراجعة','Pending review','جائزے کا انتظار'],
 approved:['معتمد','Approved','منظور شدہ'],
 changes_requested:['يحتاج تعديل','Changes requested','ترمیم درکار ہے'],
 sectionReview:['مراجعة الأقسام','Section review','حصوں کا جائزہ'],
 approveSection:['اعتماد القسم','Approve section','حصہ منظور کریں'],
 returnSection:['طلب تعديل القسم','Return section for revision','حصے میں ترمیم طلب کریں'],
 documentApprovalBlocked:['اعتماد القسم يتطلب استبدال المستندات المرفوضة.','Replace rejected files before approving this section.','حصہ منظور کرنے سے پہلے مسترد شدہ فائلیں تبدیل کریں۔'],
 sectionNote:['ملاحظة تظهر للعميل','Note visible to the customer','صارف کو دکھایا جانے والا نوٹ'],
 newTerms:['شروط السداد المعروضة','Offered credit terms','پیش کردہ شرائط'],
 newLimit:['الحد الائتماني المعروض (ر.س)','Offered credit limit (SAR)','پیش کردہ حد (سعودی ریال)'],
 newDays:['مدة السداد المعروضة (يوم)','Offered payment term (days)','پیش کردہ مدت (دن)'],
 approveDays:['مدة السداد المعتمدة (يوم)','Approved payment term (days)','منظور شدہ مدت (دن)'],
 accept:['موافق على الشروط','Accept the terms','شرائط قبول کریں'],
 assignment:['توجيه الملف','Assign application','درخواست تفویض کریں'],
 assignee:['اسم مستخدم الموظف أو بريده','Employee username or email','ملازم کا صارف نام یا ای میل'],
 assigned:['الموظف المسؤول','Assigned employee','متعلقہ ملازم'],
 code:['كود العميل المحاسبي','Accounting customer code','اکاؤنٹنگ صارف کوڈ'],
 saveCode:['حفظ كود العميل','Save customer code','صارف کوڈ محفوظ کریں'],
 messages:['رسائل المتابعة','Follow-up messages','پیروی کے پیغامات'],
 publicMessage:['تظهر للعميل في صفحة الطلب. تُرسل عبر قنوات Bird المفعّلة.','Visible to the customer on the application page. Sent through enabled Bird channels.','صارف کو درخواست کے صفحے پر دکھائی دے گا اور فعال Bird چینلز سے بھیجا جائے گا۔'],
 send:['إرسال رسالة للعميل','Send customer message','صارف کو پیغام بھیجیں'],
 notes:['ملاحظات داخلية','Internal notes','اندرونی نوٹس'],
 privateNote:['تظهر للإدارة والموظف المكلّف داخل لوحة المراجعة','Visible to administrators and the assigned employee in this dashboard','منتظم اور متعلقہ ملازم کو ڈیش بورڈ میں دکھائی دے گا'],
 saveNote:['حفظ ملاحظة داخلية','Save internal note','اندرونی نوٹ محفوظ کریں'],
 reason_required:['أضف ملاحظة قبل إعادة القسم.','Add a note before returning the section.','حصہ واپس بھیجنے سے پہلے نوٹ درج کریں۔'],
 sections_unapproved:['اعتمد الأقسام المطلوبة أولًا.','Approve the required sections first.','پہلے تمام مطلوبہ حصے منظور کریں۔'],
 revision_required:['عدّل كل قسم أعيد إليك قبل الإرسال.','Update each returned section before resubmitting.','واپس کیے گئے ہر حصے میں ترمیم کریں۔'],
 invalid_credit_days:['اختر مدة سداد صحيحة.','Choose a valid payment term.','درست مدت منتخب کریں۔'],
 duplicate_customer_code:['كود العميل مرتبط بطلب آخر.','The customer code is linked to another application.','یہ صارف کوڈ دوسری درخواست سے منسلک ہے۔'],
 staff_user_not_found:['راجع بريد الموظف وصلاحية دخوله للمراجعة أو الحسابات.','Check the employee email and existing review or accounting role.','ملازم کا ای میل اور اس کا مجاز کردار چیک کریں۔'],
};
const copyIndex={ar:0,en:1,ur:2}[locale];
const label=(key)=>labels[key]?.[copyIndex]||key;
const docText=key=>window.romaDocumentText?.(key,locale);
let activeDocumentSection;
const reviewDocuments=page==='review'?window.romaReviewDocuments($('#reviewDocumentPanel'),label,showDocumentActions):null;
const options=[['ar','العربية'],['en','English'],['ur','اردو']];
const localePicker=document.createElement('select');
localePicker.setAttribute('aria-label',label('language'));
for(const [code,name] of options)localePicker.add(new Option(name,code));
localePicker.value=locale;
localePicker.addEventListener('change',()=>{const url=new URL(location.href);url.searchParams.set('lang',localePicker.value);location.href=url;});
($('#staffHeaderLinks')||$('.header-actions'))?.prepend(localePicker);
function showError(message){statusError.textContent=message;statusError.classList.add('visible');statusError.scrollIntoView({block:'nearest'});}
function clearError(){statusError.textContent='';statusError.classList.remove('visible');}
function staffError(error){showError(labels[error.message]?label(error.message):label('staffError'));}
async function api(action,body=null,file=null,slot=null,extra=''){
 const options={cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'}};
 if(body!==null||file){options.method='POST';options.headers['X-CSRF-Token']=csrf;
  if(file){const data=new FormData();data.append('slot',slot);data.append('file',file,file.name);options.body=data;}
  else{options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
 }
 const res=await fetch(apiURL+action+extra,options);
 const out=await res.json().catch(()=>({}));
 if(!res.ok||!out.ok)throw new Error(out.error||'server_error');
 return out;
}
function row(label,text){
 const div=document.createElement('div');div.className='flow-review-row';
 const title=document.createElement('b');title.textContent=label;
 const body=document.createElement('span');body.textContent=String(text??'—');div.append(title,body);return div;
}
function docLink(doc){
 const a=document.createElement('a');
 a.href='b2b-api.php?action=download&doc='+encodeURIComponent(doc.id);
 a.textContent=label('downloadDocument');a.target='_blank';a.rel='noopener noreferrer';return a;
}
function documentSection(slot){
 if(slot==='owner_identity')return 'owner';
 if(slot.startsWith('store_'))return 'location';
 if(/^(account_holder|purchaser|receiver|accountant)_identity_/.test(slot))return 'people';
 return 'legal';
}
const rejectedDocumentSections=app=>Object.entries(app.documents||{})
 .filter(([,doc])=>doc.review?.status==='rejected').map(([slot])=>documentSection(slot));
function canDecideSection(app,key){
 return !app.approval_link_test&&staffRole==='admin'&&staffGroup==='review'
  &&['submitted','under_review'].includes(app.status)&&app.section_review?.[key]?.status==='pending';
}
function showDocumentActions(section){
 activeDocumentSection=section;
 const editable=canDecideSection(selected,section);
 const blocked=editable&&rejectedDocumentSections(selected).includes(section);
 const approve=$('#documentApprove');
 $('#documentReviewActions').hidden=false;
 approve.hidden=!editable;
 approve.disabled=blocked;
 if(blocked)approve.setAttribute('aria-describedby','documentApprovalBlocker');
 else approve.removeAttribute('aria-describedby');
 const blocker=$('#documentApprovalBlocker');
 if(blocker)blocker.hidden=!blocked;
 $('#documentReturn').hidden=!editable;
 $('#showDocumentSection').hidden=editable;
 $('#showDocumentDecision').hidden=editable;
}
function openDocumentSection(focusNote=false){
 showReviewStep('sections');
 const card=activeDocumentSection&&$('#reviewSectionsPanel [data-review-key="'+activeDocumentSection+'"]');
 const details=card?.querySelector('details')||$('#reviewDataDetails');
 details.open=true;
 (focusNote&&details.querySelector('input,textarea')||details.querySelector('summary')).focus();
}
const docNames={
 commercial_register:fieldNames.registration,civil_register:['السجل المدني','Civil register','سول رجسٹر'],
 vat_registration:['الشهادة الضريبية','VAT certificate','ٹیکس سرٹیفکیٹ'],municipal_license:['رخصة البلدية','Municipal license','بلدیاتی لائسنس'],
 national_address:['العنوان الوطني','National address','قومی پتہ'],store_sign:['صورة الواجهة','Storefront photo','دکان کی تصویر'],
 owner_identity:['هوية صاحب الحساب','Account holder ID','اکاؤنٹ ہولڈر کی شناخت'],
 owner_authorization:['تفويض المالك بالتعامل','Owner authorization','مالک کی اجازت'],
 electronic_promissory_note:['السند الإلكتروني','Electronic promissory note','الیکٹرانک وعدہ نامہ'],
 signed_agreement:['الاتفاق الموقّع','Signed agreement','دستخط شدہ معاہدہ']
};
function documents(container,docs){
 const items=Object.entries(docs||{});
 container.replaceChildren();
 if(!items.length){container.textContent=label('documentsEmpty');return;}
 for(const [slot,doc] of items){
   const div=document.createElement('div');div.className='flow-doc';
   const s=document.createElement('span');s.textContent=(docNames[slot]?.[copyIndex]||slot.replace(/_/g,' '))+(doc.name?' · '+doc.name:'')+(doc.customer_code?' · '+label('code')+' '+doc.customer_code:'');
   if(doc.review?.status){
    const review=document.createElement('small');
    review.textContent=docText(doc.review.status);
    if(doc.review.status==='rejected')review.textContent+=' · '+(docText('document_'+doc.review.reason)||'');
    s.append(document.createElement('br'),review);
   }
   div.append(s,docLink(doc));container.append(div);
 }
}
function timeline(container,events){
 container.replaceChildren();
 if(!(events||[]).length){container.textContent=label('historyEmpty');return;}
 for(const event of [...events].reverse()){
  const div=document.createElement('div');div.className='flow-event';
  const title=document.createElement('strong');title.textContent=labels[event.action]?label(event.action):event.action.replace(/_/g,' ');
  const meta=document.createElement('small');meta.textContent=fmtDate(event.at);
  div.append(title,meta);
  const note=event.detail?.reason;
  if(note){const p=document.createElement('p');p.textContent=note;p.style.margin='8px 0 0';div.append(p);}
  container.append(div);
 }
}
function flatten(data,prefix='',out=[]){
 if(!data||typeof data!=='object')return out;
 for(const [key,v] of Object.entries(data)){
  const common={estimated_value:'productValue',requested_credit_limit:'requestedLimit',requested_credit_days:'requestedDays'};
  const title=(prefix?prefix+' / ':'')+(fieldNames[key]?.[copyIndex]||label(common[key]||key));
  if(v===null||v==='')continue;
  if(Array.isArray(v)){
   if(!v.length)continue;
   if(v.every(x=>typeof x!=='object'))out.push([title,v.join('، ')]);
   else v.forEach((x,i)=>flatten(x,title+' '+(i+1),out));
  }else if(typeof v==='object'){flatten(v,title,out);}
  else out.push([title,String(v)]);
 }
 return out;
}
function miniSummary(app){
 const purchase=app.data?.purchasing||{};
 return [
  [label('requestNumber'),app.id],[label('accountType'),label(app.account_type)],
  [label('ownerName'),app.data?.owner?.name],[label('email'),app.data?.owner?.email],
  [label('city'),app.data?.location?.city],[label('createdAt'),fmtDate(app.created_at)],
  [label('updatedAt'),fmtDate(app.updated_at)],
  ...(purchase.requested_credit_days?[[label('requestedDays'),purchase.requested_credit_days]]:[]),
  ...(purchase.requested_credit_limit?[[label('requestedLimit'),purchase.requested_credit_limit+' SAR']]:[]),
  ...(purchase.estimated_value?[[label('productValue'),purchase.estimated_value+' SAR']]:[]),
  ...(app.accounting?.customer_code?[[label('code'),app.accounting.customer_code]]:[]),
  ...(app.approved_credit_limit?[[label('approvedLimit'),app.approved_credit_limit+' SAR']]:[])
 ];
}
function panel(container,title){
 const section=document.createElement('section');section.className='flow-panel';
 const heading=document.createElement('h3');heading.textContent=title;section.append(heading);container.append(section);
 return section;
}
function editor(container,title,type='text',max=1500){
 const field=document.createElement('label');field.className='field';
 const caption=document.createElement('span');caption.textContent=title;
 const input=document.createElement(type==='textarea'?'textarea':'input');
 if(type!=='textarea')input.type=type;
 input.maxLength=max;input.dir='auto';
 field.append(caption,input);container.append(field);return input;
}
function command(container,title,callback){
 const button=document.createElement('button');button.type='button';button.className='flow-secondary';button.textContent=title;
 button.addEventListener('click',async()=>{clearError();button.disabled=true;try{await callback();}catch(error){showError(label(error.message));}finally{button.disabled=false;}});
 container.append(button);
}
function messageLog(container,messages){
 for(const message of messages||[]){
  const entry=row(message.actor,message.text);
  const stamp=document.createElement('bdi');
  stamp.className='desk-message-time';
  stamp.dir=document.documentElement.dir||'auto';
  stamp.textContent=fmtDate(message.at);
  entry.firstElementChild.append(stamp);
  entry.lastElementChild.dir='auto';
  container.append(entry);
 }
}
async function saveReviewSection(id,key,accepted,reason=''){
 await api('decision',{id,decision:'review_section',section:key,accepted,reason});
 await list();
 await detail(id);
}
function reviewPanels(app,canFollowUp){
 const workflow=$('#modernWorkflow');
 const extra=$('#reviewExtras');
 workflow.replaceChildren();
 extra.replaceChildren();
 if(!app.section_review)return;
 const sections=panel(workflow,label('sectionReview'));
 const total=Object.keys(app.section_review).length;
 if(total){
  const approved=Object.values(app.section_review).filter(section=>section.status==='approved').length;
  const progress=document.createElement('progress');
  progress.className='desk-approval-progress';
  progress.max=total;progress.value=approved;
  progress.setAttribute('aria-label',label('approvalProgress'));
  sections.append(row(label('approvalProgress'),approved+' / '+total),progress);
 }
 const rejectedSections=rejectedDocumentSections(app);
 for(const [key,section] of Object.entries(app.section_review)){
  const card=document.createElement('section');
  card.dataset.reviewKey=key;
  card.className='desk-section';sections.append(card);
  const heading=row(label(key),label(section.status));
  heading.lastElementChild.className='desk-status';heading.lastElementChild.dataset.status=section.status;
  card.append(heading);
  if(section.note)card.append(row(label('sectionNote'),section.note));
  const canDecide=canDecideSection(app,key);
  const details=document.createElement('details');
  const fields=flatten(app.data?.[key]);
  if(key==='owner'&&app.data?.applicant)flatten(app.data.applicant,fieldNames.applicant[copyIndex],fields);
  if(fields.length||canDecide){
   const summary=document.createElement('summary');
   summary.textContent=label('sectionData');
   details.append(summary);
   if(fields.length){
    const grid=document.createElement('div');grid.className='flow-review-grid';
    grid.append(...fields.map(([name,value])=>row(name,value)));
    details.append(grid);
   }
   card.append(details);
  }
  if(canDecide){
   const note=editor(details,label('sectionNote'));
   const actions=document.createElement('div');actions.className='desk-section-actions';details.append(actions);
   const save=accepted=>saveReviewSection(app.id,key,accepted,note.value.trim());
   if(rejectedSections.includes(key)){
    details.append(row(label('staffDocuments'),docText('document_screening_failed')));
   }else command(actions,label('approveSection'),()=>save(true));
   command(actions,label('returnSection'),()=>save(false));
  }
 }
 if(app.offer){
  const offer=panel(extra,label('newTerms'));
  offer.append(row(label('newLimit'),app.offer.credit_limit),row(label('newDays'),app.offer.credit_days));
 }
 if(app.customer_messages?.length)messageLog(panel(extra,label('messages')),app.customer_messages);
 if(app.status!=='active')return;
 const perform=async(action,body)=>{await api(action,{id:app.id,...body});await list();await detail(app.id);};
 if(staffGroup==='follow_up'&&hasRight('assign')){
  const follow=panel(extra,label('assignment'));
  if(app.assignment)follow.append(row(label('assigned'),app.assignment.name));
  const assignee=editor(follow,label('assignee'),'text',200);
  assignee.value=app.assignment?.login||app.assignment?.email||'';
  command(follow,label('assignment'),()=>perform('assign_application',{login:assignee.value.trim()}));
 }
 if(!canFollowUp)return;
 if(staffGroup==='accounting'&&hasRight('accounting')){
  const accounting=panel(extra,label('code'));
  accounting.classList.add('desk-code-editor');
  extra.prepend(accounting);
  const code=editor(accounting,label('code'),'text',100);code.value=app.accounting?.customer_code||'';
  command(accounting,label('saveCode'),()=>perform('set_customer_code',{code:code.value.trim()}));
 }
 if(staffGroup==='follow_up'&&hasRight('messages')){
  const messages=panel(extra,label('send')),message=editor(messages,label('publicMessage'),'textarea');
  command(messages,label('send'),()=>perform('customer_message',{text:message.value.trim()}));
 }
 if(staffGroup==='follow_up'&&hasRight('notes')){
  const notes=panel(extra,label('notes'));
  messageLog(notes,app.internal_notes);
  const note=editor(notes,label('privateNote'),'textarea');
  command(notes,label('saveNote'),()=>perform('internal_note',{text:note.value.trim()}));
 }
}
async function session(){
 const s=await api('session');csrf=s.csrf;viewer=s.user;staffRole=s.staff_role;if($('#workflowPreview'))$('#workflowPreview').hidden=true;return s;
}
const customerLabels={
 title:['حسابي','My account','میرا اکاؤنٹ'],
 accountOverview:['نظرة عامة','Overview','جائزہ'],
 support:['تواصل مع روما','Contact Roma','روما سے رابطہ کریں'],
 signOut:['تسجيل الخروج','Sign out','سائن آؤٹ'],
 loading:['جارٍ تحميل حسابك…','Loading your account…','آپ کا اکاؤنٹ لوڈ ہو رہا ہے…'],
 loginTitle:['سجّل الدخول لعرض حسابك','Sign in to view your account','اپنا اکاؤنٹ دیکھنے کے لیے سائن ان کریں'],
 signIn:['تسجيل الدخول','Sign in','سائن ان'],
 empty:['لا يوجد طلب فتح حساب حتى الآن.','You have no business application yet.','ابھی کوئی درخواست موجود نہیں۔'],
 apply:['فتح حساب أعمال','Apply for a business account','کاروباری اکاؤنٹ کی درخواست'],
 reference:['رقم الطلب','Application number','درخواست نمبر'],
 demo:['حساب تجريبي','Demo account','آزمائشی اکاؤنٹ'],
 action:['الإجراء المطلوب','Action required','مطلوبہ کارروائی'],
 edit:['تعديل البيانات وإعادة الإرسال','Edit and resubmit','ترمیم کریں اور دوبارہ بھیجیں'],
 screening:['نراجع المستندات آليًا للتحقق من نوعها ووضوحها.','We screen uploads for document type and readability.','دستاویزات کی قسم اور پڑھنے کی اہلیت جانچی جاتی ہے۔'],
 documentType:['نوع المستند','Document type','دستاویز کی قسم'],
 chooseFile:['اختيار الملف','Choose a file','فائل منتخب کریں'],
 upload:['رفع المستند','Upload document','دستاویز اپ لوڈ کریں'],
 resubmit:['إعادة إرسال الطلب','Resubmit application','درخواست دوبارہ بھیجیں'],
 signedFile:['السند الإلكتروني بقيمة الحد المعتمد (PDF)','Electronic note for the approved limit (PDF)','منظور شدہ حد کا الیکٹرانک وعدہ نامہ (PDF)'],
 submitSigned:['رفع السند وإرساله','Upload and submit note','وعدہ نامہ اپ لوڈ کرکے بھیجیں'],
 docs:['المستندات','Documents','دستاویزات'],
 print:['طباعة ملخص الطلب','Print application summary','درخواست کا خلاصہ پرنٹ کریں'],
 sections:['نتيجة مراجعة البيانات','Section review results','حصوں کے جائزے کے نتائج'],
 messages:['رسائل روما','Messages from Roma','روما کے پیغامات'],
 timeline:['سجل الطلب','Application history','درخواست کی تاریخ'],
 home:['الرئيسية','Home','مرکزی صفحہ'],
 approvedDays:['مدة السداد المعتمدة','Approved payment term','منظور شدہ ادائیگی کی مدت'],
 days:['يومًا','days','دن'],
 noMessages:['لا توجد رسائل حتى الآن.','No messages yet.','ابھی کوئی پیغام نہیں ہے۔'],
 unavailable:['تعذّر تحميل حسابك. حاول مرة أخرى.','Your account could not be loaded. Please try again.','اکاؤنٹ لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔'],
 imageHint:['صورة أو PDF، بحد أقصى 5 ميجابايت.','Image or PDF, up to 5 MB.','تصویر یا PDF، زیادہ سے زیادہ 5 MB۔'],
 pdfHint:['PDF فقط، بحد أقصى 5 ميجابايت.','PDF only, up to 5 MB.','صرف PDF، زیادہ سے زیادہ 5 MB۔'],
};
const customerText=key=>customerLabels[key][copyIndex];
if(page==='status'){
 document.title=customerText('title')+' | Roma B2B';
 $$('[data-customer-text]').forEach(node=>{node.textContent=customerText(node.dataset.customerText);});
 const langSelect=$('#customerLanguage');
 langSelect.value=locale;
 langSelect.addEventListener('change',()=>location.assign('status.html?lang='+langSelect.value));
 $('#customerLoginLink').href='login.html?lang='+locale;
 $('#customerApplyLink').href='apply.html?lang='+locale;
 $('#statusEdit').href='apply.html?lang='+locale;
 $('#customerSignOut').addEventListener('click',async event=>{
  event.preventDefault();
  try{await api('logout',{});location.assign('login.html?lang='+locale);}
  catch{showError(customerText('unavailable'));}
 });
}
async function showStatus(){
 $('#statusLoading').hidden=false;$('#statusLogin').hidden=true;$('#statusEmpty').hidden=true;$('#statusApp').hidden=true;
 const who=await session();
 $('#statusLoading').hidden=true;
 if(!who.authenticated){$('#statusLogin').hidden=false;return;}
 if(who.user.role!=='customer'){location.replace('review.html?lang='+locale);return;}
 $('#customerSignOut').hidden=false;
 const {application:app}=await api('my');
 if(!app){$('#statusEmpty').hidden=false;return;}
 $('#statusApp').hidden=false;
 $('#statusCompany').textContent=app.data.legal.company;
 $('#statusPill').textContent=label(app.status);
 $('#statusPill').dataset.status=app.status;
 $('#statusCode').textContent=app.id;
 $('#customerDemoBadge').hidden=!app.demo;
 const note=$('#statusNote');note.hidden=!app.review_note;note.textContent=app.review_note||'';
 const purchased=app.data.purchasing||{};
 const money=value=>new Intl.NumberFormat(locale,{style:'currency',currency:'SAR',maximumFractionDigits:2}).format(value);
 const info=[
  [label('accountType'),label(app.account_type)],
  [label('code'),app.accounting?.customer_code],
  [label('approvedLimit'),app.approved_credit_limit?money(app.approved_credit_limit):null],
  [customerText('approvedDays'),app.approved_credit_days?app.approved_credit_days+' '+customerText('days'):null],
  [label('productValue'),purchased.estimated_value?money(purchased.estimated_value):null],
  [label('city'),app.data.location?.city],
 ];
 if(!app.approved_credit_limit&&purchased.requested_credit_limit)info.push([label('requestedLimit'),money(purchased.requested_credit_limit)]);
 if(!app.approved_credit_days&&purchased.requested_credit_days)info.push([label('requestedDays'),purchased.requested_credit_days+' '+customerText('days')]);
 $('#statusMainFields').replaceChildren(...info.filter(([,value])=>value).map(([key,value])=>{
  const item=row(key,value);
  if(key===label('code'))item.lastElementChild.dir='ltr';
  return item;
 }));
 documents($('#statusDocs'),app.documents);
 const messages=$('#customerMessages');
 messages.replaceChildren();
 if(app.customer_messages?.length)messageLog(messages,app.customer_messages);
 else messages.textContent=customerText('noMessages');
 const sections=Object.entries(app.section_review||{});
 $('#customerSections').hidden=!sections.length;
 $('#customerSections').open=app.status==='changes_requested';
 const reviewList=$('#customerSectionsList');
 reviewList.replaceChildren(...sections.map(([key,section])=>{
  const item=document.createElement('div');
  item.dataset.status=section.status;
  item.append(row(label(key),label(section.status)));
  if(section.note)item.append(row(label('sectionNote'),section.note));
  return item;
 }).sort((a,b)=>Number(b.dataset.status==='changes_requested')-Number(a.dataset.status==='changes_requested')));
 timeline($('#statusTimeline'),app.history);
 const canEdit=['draft_documents','changes_requested'].includes(app.status);
 $('#statusEdit').hidden=!canEdit;
 $('#docUploadPanel').hidden=!canEdit;
 $('#signPanel').hidden=app.status!=='approved_pending_signature';
 $('#screeningNotice').hidden=!canEdit&&$('#signPanel').hidden;
 $('#approvedCreditNote').textContent=app.approved_credit_limit?label('approvedLimit')+' · '+money(app.approved_credit_limit):'';
 $('#statusResubmit').hidden=!canEdit;
 const offer=$('#customerOffer');
 offer.hidden=app.status!=='waiting_customer'||!app.offer;
 offer.replaceChildren();
 if(!offer.hidden){
  offer.append(row(label('newLimit'),money(app.offer.credit_limit)),row(label('newDays'),app.offer.credit_days+' '+customerText('days')));
  command(offer,label('accept'),async()=>{await api('accept_offer',{version:app.offer.version});await showStatus();});
 }
 $('#customerAction').hidden=!canEdit&&offer.hidden&&$('#signPanel').hidden;
}
function syncDocFormat(){
 const select=$('#statusDocSlot'),file=$('#statusDocFile'),hint=$('#statusDocHelp');
 if(!select||!file)return;
 const image=['store_sign','store_inside_1','store_inside_2','store_outside'].includes(select.value);
 file.accept=image?'.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.pdf,image/*,application/pdf':'.pdf,application/pdf';
 file.value='';
 if(hint)hint.textContent=image?'صورة المبنى: JPG أو PNG أو WebP أو HEIC أو GIF أو PDF، بحد أقصى 5 ميجابايت.':'المستند الرسمي PDF فقط، بحد أقصى 5 ميجابايت.';
}
$('#statusDocSlot')?.addEventListener('change',syncDocFormat);
if(page==='status')syncDocFormat();
$('#statusUpload')?.addEventListener('click',async()=>{
 clearError();
 const f=$('#statusDocFile')?.files?.[0],slot=$('#statusDocSlot')?.value;
 if(!f){showError('اختر ملفًا قبل الرفع.');return;}
 if(f.size>5242880){showError('حد الملف 5 ميجابايت.');return;}
 const photoSlots=['store_sign','store_inside_1','store_inside_2','store_outside'],photo=photoSlots.includes(slot);
 const extOk=photo?/\.(jpe?g|png|webp|gif|heic|heif|pdf)$/i.test(f.name):/\.pdf$/i.test(f.name);
 const head=new Uint8Array(await f.slice(0,24).arrayBuffer()),sig=(i,j)=>String.fromCharCode(...head.slice(i,j));
 const pdf=sig(0,5)==='%PDF-'&&/\.pdf$/i.test(f.name);
 const pic=photo&&((/\.jpe?g$/i.test(f.name)&&head[0]===255&&head[1]===216&&head[2]===255)||(/\.png$/i.test(f.name)&&[137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v))||(/\.webp$/i.test(f.name)&&sig(0,4)==='RIFF'&&sig(8,12)==='WEBP')||(/\.gif$/i.test(f.name)&&['GIF87a','GIF89a'].includes(sig(0,6)))||(/\.(heic|heif)$/i.test(f.name)&&sig(4,8)==='ftyp'&&/^(heic|heix|hevc|hevx|mif1|msf1|heif)/.test(sig(8,12))));
 if(!extOk||!(pdf||pic)){showError('المستندات الرسمية PDF فقط. صور المبنى تُقبل كصورة عادية أو PDF.');return;}
 const btn=$('#statusUpload');btn.disabled=true;
 try{await api('upload',null,f,slot);$('#statusDocFile').value='';await showStatus();}
 catch(e){showError(docText(e.message)||('تعذر رفع الملف: '+e.message));}finally{btn.disabled=false;}
});
$('#statusResubmit')?.addEventListener('click',async()=>{
 clearError();const btn=$('#statusResubmit');btn.disabled=true;
 try{await api('submit',{});await showStatus();}catch(e){showError('لم يتم إرسال الطلب: '+e.message);}finally{btn.disabled=false;}
});
$('#submitSigned')?.addEventListener('click',async()=>{
 clearError();const file=$('#signedFile')?.files?.[0];
 if(!file){showError('اختر المستند الموقّع أولًا.');return;}
 if(file.size>5242880){showError('حد الملف 5 ميجابايت.');return;}
 if(!/\.pdf$/i.test(file.name)||file.type&&file.type!=='application/pdf'||await file.slice(0,5).text()!=='%PDF-'){showError('السند الإلكتروني يجب أن يكون ملف PDF صالحًا.');return;}
 const btn=$('#submitSigned');btn.disabled=true;
 try{await api('upload',null,file,'electronic_promissory_note');await api('signed_submit',{});await showStatus();}
 catch(e){showError(docText(e.message)||('تعذر إرسال التوقيع: '+e.message));}finally{btn.disabled=false;}
});
const groupLabels={review:'reviewGroup',follow_up:'followUpGroup',accounting:'accountingGroup'};
const groupStates={
 review:['submitted','under_review','waiting_customer','changes_requested','signed_submitted'],
 follow_up:['active'],
 accounting:['accounting_pending','active']
};
const groupRecords=()=>records.filter(app=>approvalDesk?approvalStates.includes(app.status):staffGroup==='review'||groupStates[staffGroup]?.includes(app.status));
const countFormat=new Intl.NumberFormat(locale);
function renderRows(){
 const search=$('#reviewSearch').value.trim().toLocaleLowerCase();
 const status=$('#reviewFilter').value;
 const available=groupRecords();
 const shown=available.filter(app=>(!status||app.status===status)
  && [app.company,app.email,app.id].some(value=>String(value??'').toLocaleLowerCase().includes(search)));
 $('#reviewResult').textContent=label('deskResults')+' · '+countFormat.format(shown.length);
 for(const metric of $$('[data-desk-metric]'))metric.setAttribute('aria-pressed',String(metric.dataset.deskMetric===status));
 const target=$('#reviewRows');
 target.replaceChildren();
 if(!shown.length){
  const tr=document.createElement('tr'),td=document.createElement('td');
  td.colSpan=6;td.className='desk-empty';
  td.textContent=label('noMatches');tr.append(td);target.append(tr);return;
 }
 for(const app of shown){
  const tr=document.createElement('tr');
  const columns=[
   ['requestNumber',app.id],['staffCompany',app.company],['accountType',label(app.type)],
   ['staffStatus',label(app.status)],['updatedAt',fmtDate(app.updated_at)]
  ];
  for(const [key,value] of columns){
   const td=document.createElement('td'),content=document.createElement('span');
   td.dataset.column=label(key);content.textContent=value;content.dir='auto';
   if(key==='staffStatus'){content.className='desk-status';content.dataset.status=app.status;}
   if(key==='staffCompany')content.className='desk-company';
   td.append(content);tr.append(td);
  }
  const td=document.createElement('td'),button=document.createElement('button');
  td.className='desk-table-action';button.type='button';button.className='btn btn-main';
  button.textContent=label('openRequest');button.setAttribute('aria-label',label('openRequest')+' '+app.id);
  button.addEventListener('click',()=>{openedFrom=button;detail(app.id).catch(staffError);});
  td.append(button);tr.append(td);target.append(tr);
 }
}
function renderMetrics(){
 const available=groupRecords();
 const choices=approvalDesk?['','submitted','under_review']:['',...(groupStates[staffGroup]||[]).slice(0,3)];
 $('#deskMetrics').replaceChildren(...choices.map(status=>{
  const card=document.createElement('button'),title=document.createElement('span'),count=document.createElement('strong');
  card.className='desk-metric';card.type='button';card.dataset.deskMetric=status;
  title.textContent=label(status||'deskAll');
  count.textContent=countFormat.format(status?available.filter(app=>app.status===status).length:available.length);
  card.append(title,count);
  card.addEventListener('click',()=>{
   $('#reviewFilter').value=status;
   renderRows();
   renderStaffJourney();
  });
  return card;
 }));
 const filter=$('#reviewFilter');
 for(const option of filter.options)option.hidden=!!option.value&&(approvalDesk
  ? !approvalStates.includes(option.value) : staffGroup!=='review'&&!groupStates[staffGroup]?.includes(option.value));
}
async function showDeliverySettings(){
 const container=$('#deliveryRoutes'),message=$('#deliveryMessage');
 message.textContent=label('staffLoading');
 try{
  const state=await api('delivery_settings');
  container.replaceChildren();
  for(const [channel,channelLabel] of [['whatsapp','deliveryWhatsapp']]){
   const route=state.channels[channel];
   const group=panel(container,label(channelLabel));
   for(const [feature,featureLabel] of [['notifications','deliveryNotifications'],['login','deliveryLogin']]){
    const enabled=route[feature];
    const item=row(label(featureLabel),label(enabled?'deliveryOn':'deliveryOff'));
    group.append(item);
    command(item,label(enabled?'deliveryDisable':'deliveryEnable'),async()=>{
     if(!enabled&&!window.confirm(label('deliveryConfirm')))return;
     container.querySelectorAll('button').forEach(button=>{button.disabled=true;});
     try{
      await api('delivery_settings',{channel,feature,enabled:!enabled});
      await showDeliverySettings();
     }catch(error){
      message.textContent=label(error.message==='email_domain_pending'?'deliveryPending':'deliveryUnavailable');
      container.querySelectorAll('button').forEach(button=>{button.disabled=false;});
     }
    });
   }
  }
  const alert=state.approval_alert;
  if(alert){
   $('#staffWhatsappTestForm').hidden=false;
   $('#approvalAlertForm').hidden=false;
   $('#approvalEmail').value=alert.email;
   $('#approvalPhone').value=alert.phone;
   $('#approvalAlertStatus').textContent=label(alert.enabled?'approvalReady':'approvalPaused');
   $('#pauseApprovalAlert').disabled=!alert.enabled;
   $('#enableApprovalAlert').disabled=alert.enabled||!alert.test_id;
   $('#testApprovalAlert').disabled=!alert.phone;
   const link=$('#openApprovalTest');
   link.hidden=!alert.test_id;
   if(alert.test_id)link.href='review.html?lang='+locale+'&id='+encodeURIComponent(alert.test_id);
  }
  message.textContent='';
 }catch{
  container.replaceChildren();
  message.textContent=label('deliveryUnavailable');
 }
}
async function saveApprovalAlert(mode){
 const form=$('#approvalAlertForm');
 const confirmations={test:'approvalTestConfirm',enable:'approvalEnableConfirm'};
 if(confirmations[mode]&&!window.confirm(label(confirmations[mode])))return;
 const buttons=$$('button',form);
 const disabled=buttons.map(button=>button.disabled);
 buttons.forEach(button=>{button.disabled=true;});
 try{
  await api(mode==='test'?'approval_alert_test':'approval_alert',
   {mode,email:$('#approvalEmail').value.trim(),phone:$('#approvalPhone').value.trim()});
  await showDeliverySettings();
  if(mode==='test')$('#approvalAlertStatus').textContent=label('approvalTestAccepted');
 }catch(error){
  buttons.forEach((button,index)=>{button.disabled=disabled[index];});
  staffError(error);
 }finally{form.querySelector('[type="submit"]').disabled=false;}
}
$('#approvalAlertForm')?.addEventListener('submit',event=>{event.preventDefault();saveApprovalAlert('save');});
$('#testApprovalAlert')?.addEventListener('click',()=>saveApprovalAlert('test'));
$('#enableApprovalAlert')?.addEventListener('click',()=>saveApprovalAlert('enable'));
$('#pauseApprovalAlert')?.addEventListener('click',()=>saveApprovalAlert('pause'));
let staffTestId='';
$('#staffWhatsappTestForm')?.addEventListener('submit',async event=>{
 event.preventDefault();
 if(!window.confirm(label('staffWhatsappConfirm')))return;
 const button=event.currentTarget.querySelector('button[type="submit"]');
 button.disabled=true;
 try{
  const data=await api('approval_alert_test',{test_login:$('#staffTestLogin').value.trim()});
  staffTestId=data.test_id;
  const link=$('#staffTestLink');
  link.href='review.html?lang='+locale+'&id='+encodeURIComponent(staffTestId);
  link.hidden=false;
  $('#checkStaffTest').hidden=false;
  $('#staffTestStatus').textContent=label('staffWhatsappStatus')+' · '+data.delivery;
 }catch(error){staffError(error);}
 finally{button.disabled=false;}
});
$('#checkStaffTest')?.addEventListener('click',async event=>{
 const button=event.currentTarget;
 button.disabled=true;
 try{
  const data=await api('approval_test_delivery',null,null,null,'&id='+encodeURIComponent(staffTestId));
  $('#staffTestStatus').textContent=label('staffWhatsappStatus')+' · '+data.delivery;
 }catch(error){staffError(error);}
 finally{button.disabled=false;}
});
const viewPanels={people:'#staffGrantPanel',delivery:'#deliveryControl',departments:'#staffDepartments'};
const viewLabels={...groupLabels,people:'staffPeople',delivery:'deliveryTitle',departments:'departments'};
function renderStaffJourney(){
 const nav=$('#deskJourney');
 const options=[
  ['review','deskInbox',true,''],
  ['review','deskWaiting',false,'waiting_customer'],
  ['follow_up','deskAssigned',false,''],
  ['accounting','deskCustomerCode',false,'']
 ];
 nav.setAttribute('aria-label',label('deskJourney'));
 nav.replaceChildren(...options.filter(([group])=>hasGroup(group)).map(([group,title,inbox,status])=>{
  const link=document.createElement('a'),text=document.createElement('span');
  const url=new URL('review.html',location.href);
  url.searchParams.set('lang',locale);
  if(!inbox){url.searchParams.set('view','management');url.searchParams.set('panel',group);}
  if(status)url.searchParams.set('state',status);
  link.href=url.href;
  const active=staffView===group&&(group!=='review'||(status ? $('#reviewFilter').value===status : $('#reviewFilter').value!=='waiting_customer'));
  if(active)link.setAttribute('aria-current','page');
  const glyphs={
   deskInbox:'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 8h6M9 13l2 2 4-4',
   deskWaiting:'M5 18l-2 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H5ZM8 9h8m-8 4h5',
   deskAssigned:'M15 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10ZM5 21c0-4 3-6 9-6M2 10h6M5 7l3 3-3 3M16 19l2 2 4-5',
   deskCustomerCode:'M4 8h16M4 16h16M10 3 7 21M17 3l-3 18'
  };
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('width','20');svg.setAttribute('height','20');
  const shape=document.createElementNS(svg.namespaceURI,'path');
  shape.setAttribute('d',glyphs[title]);svg.append(shape);
  text.textContent=label(title);link.append(svg,text);
  return link;
 }));
 nav.hidden=!nav.childElementCount;
}
function showStaffView(view){
 detailRequest++;
 const changed=staffView!==view;
 staffView=view;
 const isQueue=hasGroup(view);
 staffGroup=isQueue?view:staffGroup;
 $('#deskTitle').textContent=label(approvalDesk?'approvals':viewLabels[view]||'staffTitle');
 $('#deskSubtitle').textContent=isQueue&&!approvalDesk?label('staffPrivacy'):'';
 $('#deskNoAccess').hidden=!!view;
 $('#reviewDetail').hidden=true;
 reviewDocuments.close();
 $('#staffQueue').hidden=!isQueue;
 $('#approvalGuide').hidden=view!=='review';
 for(const [name,selector] of Object.entries(viewPanels))$(selector).hidden=name!==view||staffRole!=='admin';
 for(const button of $$('[data-staff-view]')){
  if(button.dataset.staffView===view)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 if(isQueue){
  if(changed){
   $('#reviewSearch').value='';
   $('#reviewFilter').value=view==='review'&&!approvalDesk&&pageQuery.get('state')==='waiting_customer'?'waiting_customer':'';
  }
  renderMetrics();
  renderRows();
 }
 renderStaffJourney();
 if(view==='delivery')showDeliverySettings();
 if(view==='departments')showDepartments().catch(staffError);
}
async function showDepartments(){
 const container=$('#staffDepartmentsList');
 container.textContent=label('staffLoading');
 const {departments}=await api('staff_departments');
 container.replaceChildren();
 const translations={'المبيعات':'salesDepartment','التسويق':'marketingDepartment'};
 for(const [name,people] of Object.entries(departments)){
  const section=panel(container,translations[name]?label(translations[name]):name);
  if(!people.length){
   const empty=document.createElement('p');
   empty.textContent=label('departmentEmpty');
   section.append(empty);
   continue;
  }
  const list=document.createElement('ul');
  for(const person of people){
   const item=document.createElement('li');
   item.textContent=person.name+(person.username?' · '+person.username:'');
   list.append(item);
  }
  section.append(list);
 }
}
function staffNavigation(){
 const nav=$('#staffGroups');
 nav.setAttribute('aria-label',label('deskNav'));
 nav.replaceChildren();
 const more=$('#deskMore');
 more.hidden=staffRole!=='admin';
 const addGroup=(title,items,id)=>{
  if(!items.length)return;
  const group=document.createElement('section'),heading=document.createElement('h2');
  if(id){group.id=id;group.className='desk-management';}
  heading.textContent=label(title);group.append(heading);
  for(const [key,title,href] of items){
   const item=document.createElement(href?'a':'button');
   item.textContent=label(title);
   if(href){
    const url=new URL(href,location.origin);
    url.searchParams.set('lang',locale);
    item.href=url.pathname+url.search+url.hash;
   }else{
    item.type='button';item.dataset.staffView=key;
    item.addEventListener('click',()=>{
     clearError();
     showStaffView(key);
     if(id&&matchMedia('(max-width: 920px)').matches){
      more.setAttribute('aria-expanded','false');
      more.closest('.desk-sidebar').removeAttribute('data-tools-open');
      $('#deskTitle').focus();
     }
    });
   }
   group.append(item);
  }
  nav.append(group);
 };
 addGroup('deskWork',Object.entries(groupLabels).filter(([key])=>hasGroup(key)&&(!approvalDesk||key==='review')));
 if(approvalDesk)return;
 if(staffRole!=='admin')return;
 addGroup('deskManagement',[
  ['people','staffPeople'],['departments','departments'],['delivery','deliveryTitle'],
  [null,'documentExamples','/business/document-review.html'],[null,'integrations','/roma-integrations/'],
  [null,'operations','/operations.php'],[null,'catalogManager','/catalog-manager.php']
 ],'staffManagement');
 addGroup('deskTools',[
  [null,'controlCenter','/control-center.php'],[null,'legacyDashboard','/portal.php#admin'],
  [null,'bulkManager','/bulk-manager.php'],[null,'mediaLibrary','/media-library.php'],
  [null,'studio','/studio.php'],[null,'translationCenter','/translation-center.php']
 ],'staffTools');
}
$('#deskMore')?.addEventListener('click',event=>{
 const button=event.currentTarget;
 const expanded=button.closest('.desk-sidebar').toggleAttribute('data-tools-open');
 button.setAttribute('aria-expanded',String(expanded));
});
async function list(){
 clearError();
 const defaultView=pageQuery.get('view')!=='management';
 const scoped=defaultView&&(staffRole==='admin'||hasGroup('review')&&hasRight('review'));
 let out=await api('staff_list',null,null,null,scoped?'&scope=approvals':'');
 if(!scoped&&defaultView&&out.access.groups.includes('review')&&out.access.rights.includes('review')){
  out=await api('staff_list',null,null,null,'&scope=approvals');
 }
 records=out.applications;staffRole=out.role;staffAccess=out.access;
 approvalDesk=pageQuery.get('view')!=='management'&&hasGroup('review')&&(staffRole==='admin'||hasRight('review'));
 document.body.toggleAttribute('data-approval-desk',approvalDesk);
 const switcher=$('#deskMode');
 switcher.hidden=staffRole!=='admin';
 switcher.textContent=label(approvalDesk?'openManagement':'openApprovals');
 switcher.href='review.html?lang='+locale+(approvalDesk?'&view=management':'');
 const requested=pageQuery.get('panel');
 const initial=hasGroup(requested)&&!approvalDesk?requested:staffAccess.groups[0]||(staffRole==='admin'?'people':'');
 const keepView=hasGroup(staffView)||(staffRole==='admin'&&Object.hasOwn(viewPanels,staffView));
 $('#reviewLoading').hidden=true;$('#reviewMain').hidden=false;$('#reviewDenied').hidden=true;
 $('#deskRole').textContent=label({admin:'staffAdmin',reviewer:'reviewerRole',accountant:'accountantRole'}[staffRole]);
 $('#notificationWarning').textContent=out.notifications_queued?label('queued')+' · '+countFormat.format(out.notifications_queued):'';
 staffNavigation();
 showStaffView(keepView?staffView:approvalDesk?'review':initial);
}
function allowedButtons(status,role){
 const allowed={
 submitted:['begin_review','request_changes','reject','approve'],
 under_review:['request_changes','reject','approve'],
 signed_submitted:['request_changes','reject','send_to_accounting'],
 accounting_pending:['activate']
 };
 return (allowed[status]||[]).filter(act=>(act==='activate'?['admin','accountant'].includes(role):['admin','reviewer'].includes(role)));
}
async function detail(id){
 clearError();
 const request=++detailRequest;
 const response=await api('staff_detail',null,null,null,'&id='+encodeURIComponent(id));
 if(request!==detailRequest)return;
 const sameRequest=selected?.id===id;
 selected=response.application;
 $('#staffQueue').hidden=true;
 $('#reviewDetail').hidden=false;
 if(!sameRequest)showReviewStep('documents');
 $('#detailTitle').textContent=selected.data.legal.company;
 $('#detailId').textContent=selected.id;
 const statusBadge=$('#detailStatus');
 statusBadge.textContent=label(selected.status);
 statusBadge.dataset.status=selected.status;
 const overviewLabels=['accountType','requestedLimit','requestedDays','productValue','approvedLimit','code'].map(label);
 $('#detailOverview').replaceChildren(...miniSummary(selected).filter(([name])=>overviewLabels.includes(name)).map(([a,b])=>row(a,b)));
 $('#detailData').replaceChildren(...flatten(selected.data).map(([a,b])=>row(a,b)));
 const attachments=Object.entries(selected.documents||{}).map(([slot,doc])=>({
  id:doc.id,section:documentSection(slot),title:docNames[slot]?.[copyIndex]||doc.name||slot.replace(/_/g,' '),
  status:doc.review?.status,
  review:[docText(doc.review?.status),doc.review?.status==='rejected'?docText('document_'+doc.review.reason):''].filter(Boolean).join(' · ')
 })).filter(doc=>doc.id);
 $('#documentCount').textContent=countFormat.format(attachments.length);
 $('#reviewFilePicker').hidden=!attachments.length;
 reviewDocuments.show(selected.id,attachments);
 timeline($('#detailTimeline'),selected.history);
 const modern=!!selected.section_review;
 const buttons=selected.approval_link_test?[]:modern?(staffRole==='admin'&&staffGroup==='review'&&['submitted','under_review'].includes(selected.status)
   ? [...(selected.status==='submitted'?['begin_review']:[]),'reject',
      ...(Object.values(selected.section_review).some(section=>section.status==='changes_requested')?['request_changes']:[]),
      ...(Object.values(selected.section_review).every(section=>section.status==='approved')&&!rejectedDocumentSections(selected).length?['approve']:[])]
   : []):allowedButtons(selected.status,staffRole);
 $$('[data-decision]').forEach(button=>button.hidden=!buttons.includes(button.dataset.decision));
 $('#decisionPanel').hidden=!buttons.some(x=>x!=='activate');
 $('#accountingPanel').hidden=!buttons.includes('activate');
 $('#reviewDecisionState').hidden=!!buttons.length;
 const decisionSummary=[row(label('staffStatus'),label(selected.status))];
 if(selected.approved_credit_limit)decisionSummary.push(row(label('approvedLimit'),
  new Intl.NumberFormat(locale,{style:'currency',currency:'SAR'}).format(selected.approved_credit_limit)));
 if(selected.approved_credit_days)decisionSummary.push(row(customerText('approvedDays'),
  selected.approved_credit_days+' '+customerText('days')));
 if(selected.review_note)decisionSummary.push(row(label('staffReviewNote'),selected.review_note));
 $('#reviewDecisionStatus').replaceChildren(...decisionSummary);
 $('#reviewDecisionPending').hidden=!(modern&&staffRole==='admin'&&staffGroup==='review'
   &&['submitted','under_review'].includes(selected.status)
   &&Object.values(selected.section_review).some(section=>section.status==='pending'));
 const accounts=selected.accounting||{};
 $('#accountCustomerCode').value=accounts.customer_code||'';
 $('#accountRepresentative').value=accounts.representative||'';
 $('#accountSupplier').value=accounts.supplier||'';
 $('#accountNotes').value=accounts.notes||'';
 $('#decisionNote').value='';
 const credit=selected.account_type==='credit';
 if($('#creditLimitPanel'))$('#creditLimitPanel').hidden=!(credit&&['submitted','under_review'].includes(selected.status)&&buttons.includes('approve'));
 if($('#approvedCreditLimit'))$('#approvedCreditLimit').value=selected.approved_credit_limit||selected.data?.purchasing?.requested_credit_limit||'';
 if($('#creditNoteVerification'))$('#creditNoteVerification').hidden=!(credit&&buttons.includes('send_to_accounting'));
 if($('#verifiedPromissoryAmount'))$('#verifiedPromissoryAmount').value=selected.approved_credit_limit||'';
 if($('#promissoryVerified'))$('#promissoryVerified').checked=false;
 let days=$('#approvedCreditDays');
 if(!days&&$('#creditLimitPanel')){
  const field=document.createElement('label');field.className='field';field.textContent=label('approveDays');
  days=document.createElement('select');days.id='approvedCreditDays';
  for(const value of [30,45,60,90])days.add(new Option(String(value),String(value)));
  field.append(days);$('#creditLimitPanel').append(field);
 }
 if(days){days.parentElement.hidden=!modern;days.value=String(selected.data?.purchasing?.requested_credit_days||30);}
 reviewPanels(selected,response.can_follow_up);
 const hasCodeEditor=!!$('#reviewExtras .desk-code-editor');
 const actionLabel=hasCodeEditor?'deskCustomerCode':staffGroup==='follow_up'&&selected.status==='active'?'deskAssigned':'decisionStep';
 $('#reviewDecisionTab b').textContent=label(actionLabel);
 $('#showDocumentDecision').textContent=label(actionLabel);
 if(!sameRequest){
  if(hasCodeEditor)showReviewStep('decision');
  $(hasCodeEditor?'#reviewDecisionTab':'#reviewDocumentsTab').focus({preventScroll:true});
  window.scrollTo({top:0});
 }
}
function showReviewStep(step){
 for(const tab of $$('[data-review-step]')){
  const active=tab.dataset.reviewStep===step;
  tab.setAttribute('aria-selected',String(active));
  tab.tabIndex=active?0:-1;
  document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
 }
}
$$('[data-decision]').forEach(button=>button.addEventListener('click',async()=>{
 clearError();if(!selected)return;
 const decision=button.dataset.decision,note=$('#decisionNote').value.trim();
 if(['request_changes','reject'].includes(decision)&&(!selected.section_review?note.length<8:decision==='reject'&&!note)){showError(label('reason_required'));return;}
 if(decision==='activate'&&(!$('input#accountCustomerCode').value.trim()||!$('#accountRepresentative').value.trim())){showError(label('missingAccountFields'));return;}
 if(!confirm(button.textContent.trim()+'\n'+label('staffConfirm')))return;
 const body={id:selected.id,decision,reason:note};
 if(decision==='approve'&&selected.account_type==='credit'){
   const limit=Number($('#approvedCreditLimit')?.value||0);
   if(!Number.isFinite(limit)||limit<=0){showError(label('missingLimit'));return;}
   body.approved_credit_limit=limit.toFixed(2);
   if(selected.section_review)body.approved_credit_days=$('#approvedCreditDays').value;
 }
 if(decision==='send_to_accounting'&&selected.account_type==='credit'){
   const amount=Number($('#verifiedPromissoryAmount')?.value||0);
   if(!Number.isFinite(amount)||amount<=0||!$('#promissoryVerified')?.checked){showError(label('missingNote'));return;}
   body.promissory_amount=amount.toFixed(2);body.promissory_verified=true;
 }
 if(decision==='activate')body.accounting={customer_code:$('#accountCustomerCode').value.trim(),representative:$('#accountRepresentative').value.trim(),supplier:$('#accountSupplier').value.trim(),notes:$('#accountNotes').value.trim()};
 button.disabled=true;
 try{await api('decision',body);await list();await detail(body.id);}catch(e){staffError(e);}finally{button.disabled=false;}
}));
let staffCountries=[];
if(page==='review'){
 const names=new Intl.DisplayNames([locale],{type:'region'});
 const byName=new Intl.Collator(locale);
 const codes=window.romaDialingCodes||{};
 staffCountries=['EG','SA',...Object.keys(codes).filter(iso=>iso!=='EG'&&iso!=='SA')
  .sort((a,b)=>byName.compare(names.of(a),names.of(b)))];
 for(const id of ['staffContactCountry','staffCreateCountry','ownStaffCountry']){
  const select=$('#'+id);
  select.add(new Option(label('staffChooseCountry'),''));
  for(const iso of staffCountries)select.add(new Option(names.of(iso)+' (+'+codes[iso][0]+')',iso));
 }
}
function setStaffPhoneFields(country,field,phone){
 const codes=window.romaDialingCodes||{};
 const international=phone.replace(/[\s().-]/g,'');
 const iso=[...staffCountries].sort((a,b)=>codes[b][0].length-codes[a][0].length)
  .find(code=>international.startsWith('+'+codes[code][0]));
 country.value=iso||'';
 field.value=phone;
}
async function showOwnStaffProfile(){
 const profile=await api('own_staff_profile');
 const form=$('#ownStaffProfileForm');
 form.elements.name.value=profile.name;
 form.elements.email.value=profile.email;
 $('#ownStaffDepartment').textContent=profile.department;
 setStaffPhoneFields($('#ownStaffCountry'),$('#ownStaffPhone'),profile.phone);
 $('#ownStaffProfilePanel').hidden=false;
 $('#reviewLoading').hidden=true;
}
$('#ownStaffProfileForm')?.addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.currentTarget,button=form.querySelector('button');
 button.disabled=true;
 const status=$('#ownStaffStatus');
 status.textContent='';
 try{
  const phone=staffPhoneNumber($('#ownStaffCountry').value,$('#ownStaffPhone').value);
  await api('own_staff_profile',{...Object.fromEntries(new FormData(form)),phone});
  status.textContent=label('ownStaffSaved');
 }catch(error){status.textContent=label(labels[error.message]?error.message:'staffError');}
 finally{button.disabled=false;}
});
function staffPhoneNumber(country,value){
 const [code,trunk]=window.romaDialingCodes?.[country]||[];
 if(!code)throw new Error('invalid_contact_phone');
 let number=value.trim().replace(/[٠-٩۰-۹]/g,digit=>String(digit.charCodeAt(0)%16)).replace(/[\s().-]/g,'');
 if(number.startsWith('00'))number='+'+number.slice(2);
 if(number.startsWith('+')){
  if(!number.startsWith('+'+code))throw new Error('invalid_contact_phone');
  number=number.slice(code.length+1);
 }else if(typeof trunk==='string'&&trunk&&number.startsWith(trunk)){
  number=number.slice(trunk.length);
 }
 const full='+'+code+number;
 if(!/^\+[1-9]\d{7,14}$/.test(full)||(country==='EG'&&!/^1[0125]\d{8}$/.test(number))
  ||(country==='SA'&&!/^5\d{8}$/.test(number)))throw new Error('invalid_contact_phone');
 return full;
}
$('#staffCreateForm')?.addEventListener('submit',async event=>{
 event.preventDefault();
 clearError();
 const form=event.currentTarget,button=form.querySelector('button[type="submit"]');
 const input=Object.fromEntries(new FormData(form));
 if(input.role==='admin'&&!confirm(label('staffAdminConfirm')))return;
 button.disabled=true;
 try{
  input.phone=staffPhoneNumber($('#staffCreateCountry').value,$('#staffCreatePhone').value);
  await api('staff_create',input);
  form.reset();
  $('#staffCreatedStatus').textContent=label('staffCreated');
 }catch(error){staffError(error);}
 finally{button.disabled=false;}
});
$('#staffContactForm')?.addEventListener('submit',async event=>{
 event.preventDefault();
 clearError();
 const button=event.currentTarget.querySelector('button[type="submit"]');
 button.disabled=true;
 try{
  const phone=staffPhoneNumber($('#staffContactCountry').value,$('#staffContactPhone').value);
  await api('staff_phone',{email:profileEmail,phone});
  $('#staffProfileName').textContent=label('staffPhoneSaved');
 }catch(error){staffError(error);}
 finally{button.disabled=false;}
});
$('#staffEmail')?.addEventListener('input',()=>{
 profileEmail='';
 $('#staffProfileName').textContent='';
 $('#staffProfileAccess fieldset').parentElement.hidden=true;
 $('#grantStaff').hidden=true;
 $('#staffRole').disabled=true;
 $('#staffContactForm').hidden=true;
});
$('#loadStaffProfile')?.addEventListener('click',async()=>{
 clearError();const email=$('#staffEmail').value.trim().toLowerCase();
 if(!email){showError(label('missingStaffEmail'));return;}
 const button=$('#loadStaffProfile');button.disabled=true;
 try{
  const profile=await api('staff_profile',null,null,null,'&email='+encodeURIComponent(email));
  if($('#staffEmail').value.trim().toLowerCase()!==email)return;
  profileEmail=email;
  setStaffPhoneFields($('#staffContactCountry'),$('#staffContactPhone'),profile.phone||'');
  $('#staffContactForm').hidden=false;
  $('#staffProfileName').textContent=profile.name;
  $('#staffRole').value=profile.role==='none'?'reviewer':profile.role;
  $$('[data-staff-right]').forEach(input=>input.checked=profile.access.rights.includes(input.value));
  $$('[data-staff-group]').forEach(input=>input.checked=profile.access.groups.includes(input.value));
  const canEditPermissions=!['admin','profile'].includes(profile.role);
  $('#staffProfileAccess fieldset').parentElement.hidden=!canEditPermissions;
  $('#grantStaff').hidden=!canEditPermissions;
  $('#staffRole').disabled=!canEditPermissions;
 }catch(e){staffError(e);}
 finally{button.disabled=false;}
});
$('#grantStaff')?.addEventListener('click',async()=>{
 clearError();const email=$('#staffEmail').value.trim().toLowerCase(),role=$('#staffRole').value;
 if(!email||email!==profileEmail){showError(label('loadFirst'));return;}
 const access={rights:$$('[data-staff-right]:checked').map(x=>x.value),groups:$$('[data-staff-group]:checked').map(x=>x.value)};
 const button=$('#grantStaff');button.disabled=true;
 try{await api('staff_assign',{email,role,access});$('#staffProfileName').textContent=label('savedPermissions');}
 catch(e){staffError(e);}
 finally{button.disabled=false;}
});
$('#reviewRefresh')?.addEventListener('click',()=>list().catch(staffError));
$('#reviewSearch')?.addEventListener('input',renderRows);
$('#reviewFilter')?.addEventListener('change',()=>{renderRows();renderStaffJourney();});
$('#detailClose')?.addEventListener('click',()=>{
 const previous=openedFrom;
 openedFrom=null;
 selected=null;
 showStaffView(staffView);
 if(previous?.isConnected)previous.focus();
 else $('#reviewSearch').focus();
});
if(page==='status')showStatus().catch(()=>{$('#statusLoading').hidden=true;showError(customerText('unavailable'));});
if(page==='review'){
 const menu=$('#staffHeaderToggle');
 const headerLinks=$('#staffHeaderLinks');
 const closeMenu=()=>menu.setAttribute('aria-expanded','false');
 menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true')));
 document.addEventListener('click',event=>{
  if(!menu.contains(event.target)&&!headerLinks.contains(event.target))closeMenu();
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus();}
 });
 $('#showDocumentSection').addEventListener('click',()=>openDocumentSection());
 $('#showDocumentDecision').addEventListener('click',()=>{showReviewStep('decision');$('#reviewDecisionTab').focus();});
 $('#documentReturn').addEventListener('click',()=>openDocumentSection(true));
 $('#documentApprove').addEventListener('click',async event=>{
  const key=activeDocumentSection;
  if(!selected||!canDecideSection(selected,key)||rejectedDocumentSections(selected).includes(key))return;
  if(!confirm(label('approveSection')+' · '+label(key)))return;
  const button=event.currentTarget;
  button.disabled=true;
  try{await saveReviewSection(selected.id,key,true);}
  catch(error){staffError(error);}
  finally{button.disabled=false;}
 });
 const steps=$('#reviewSteps');
 const tabs=$$('[data-review-step]',steps);
 steps.setAttribute('aria-label',label('reviewSteps'));
 steps.addEventListener('click',event=>{
  const tab=event.target.closest('[data-review-step]');
  if(tab)showReviewStep(tab.dataset.reviewStep);
 });
 steps.addEventListener('keydown',event=>{
  const index=tabs.indexOf(event.target);
  if(index<0)return;
  const forward=document.documentElement.dir==='rtl'?'ArrowLeft':'ArrowRight';
  const backward=forward==='ArrowRight'?'ArrowLeft':'ArrowRight';
  const target=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):
   event.key===forward?tabs[(index+1)%tabs.length]:
   event.key===backward?tabs[(index+tabs.length-1)%tabs.length]:null;
  if(!target)return;
  event.preventDefault();
  showReviewStep(target.dataset.reviewStep);
  target.focus();
 });
 $$('[data-staff-label]').forEach(el=>el.textContent=label(el.dataset.staffLabel));
 $$('#reviewFilter option[value]:not([value=""])').forEach(option=>option.textContent=label(option.value));
 $$('[data-decision]').forEach(button=>button.textContent=label(button.dataset.decision));
 const signInParams=new URLSearchParams({lang:locale,next:'review'});
 if(pageQuery.has('id'))signInParams.set('review',pageQuery.get('id'));
 $('#reviewSignIn').href='staff-login.php?'+signInParams;
 $('#deskTitle').tabIndex=-1;
 const staffSignOut=$('#staffSignOut');
 staffSignOut.href='staff-login.php?lang='+locale;
 staffSignOut.textContent=customerText('signOut');
 staffSignOut.addEventListener('click',async event=>{
  event.preventDefault();
  try{await api('logout',{});location.assign(staffSignOut.href);}
  catch(error){staffError(error);}
 });
 document.title=label('staffTitle');
}
if(page==='review')session().then(async s=>{
 if(s.authenticated&&s.user?.role==='customer'){location.replace('status.html?lang='+locale);return;}
 const id=pageQuery.get('id');
 const canEditProfile=s.authenticated&&['admin','rep','staff'].includes(s.user?.role);
 $('#staffSignOut').hidden=!canEditProfile;
 if(canEditProfile){
  const link=$('#ownStaffProfileLink');
  link.href='review.html?view=profile&lang='+locale;
  link.hidden=false;
  if(pageQuery.get('view')==='profile'||(!s.staff_role&&!id)){await showOwnStaffProfile();return;}
  if(!s.staff_role&&id){
   $('#reviewMain').hidden=false;
   $('#reviewLoading').hidden=true;
   document.body.setAttribute('data-approval-desk','');
   $('#deskTitle').textContent=label('openApprovalTest');
   $('#detailClose').hidden=true;
   await detail(id);
   return;
  }
 }
 if(!s.authenticated||!['admin','reviewer','accountant'].includes(s.staff_role)){ $('#reviewLoading').hidden=true;$('#reviewDenied').hidden=false;return;}
 await list();
 if(id&&staffAccess.groups.length)await detail(id);
}).catch(e=>{$('#reviewLoading').hidden=true;staffError(e);});
})();
