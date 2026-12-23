/* Roma B2B v6: business account documents & numeric rules — localizations */
window.ROMA_B2B_FLOW_LANG=window.ROMA_B2B_FLOW_LANG||{};
const romaBusinessV6={
 en:{
 cashTitle:'Cash purchase / cash account',cashDesc:'Open a business account and request supply under agreed cash payment terms.',
 legalTitle:'Company details and legal documents',legalDesc:'Both account types require four PDF certificates and a storefront photograph.',
 registration:'Commercial registration (10 digits) *',vat:'VAT number (15 digits ending in 3) *',docHint:'Official documents (commercial register, VAT, licence, national address) must be PDF. Storefront can be JPG, PNG, WebP, HEIC, GIF or PDF. Maximum 5 MB per file.',
 docCommercial:'Commercial registration (PDF) *',docMunicipal:'Municipal / operating licence (PDF) *',docNational:'National address certificate (PDF) *',docVat:'VAT certificate (PDF) *',storeSign:'Storefront photograph (image or PDF) *',
 facadeTitle:'Storefront photograph',facadePhotoNote:'Upload a clear photo of the premises as JPG, PNG, WebP, HEIC, GIF or PDF. Required for both cash and credit accounts.',buildingNumber:'Building number *',buildingRule:'Exactly 4 digits.',postalRule:'Exactly 5 digits.',crRule:'Exactly 10 digits.',vatRule:'15 digits, ending in 3.',
 postalCode:'Postal code *',sitePhotos:'Additional premises pictures (optional for credit)',ownerIdFile:'Account holder identity (PDF) *',personIdentity:'Identity document (PDF)'
 },
 fr:{
 cashTitle:'Compte / demande au comptant',registration:'Registre du commerce (10 chiffres) *',vat:'Numéro de TVA (15 chiffres, finit par 3) *',docHint:'Documents officiels : PDF uniquement. Photo de la façade : JPG, PNG, WebP, HEIC, GIF ou PDF. Maximum 5 Mo par fichier.',
 docCommercial:'Registre du commerce (PDF) *',docMunicipal:'Licence municipale (PDF) *',docNational:'Adresse nationale (PDF) *',docVat:'Attestation TVA (PDF) *',storeSign:'Photographie de la façade (image ou PDF) *',
 facadeTitle:'Photographie de la façade',facadePhotoNote:'Joignez une photo claire de la façade au format image ou PDF.',buildingNumber:'Numéro du bâtiment *',buildingRule:'4 chiffres.',postalRule:'5 chiffres.',crRule:'10 chiffres.',vatRule:'15 chiffres, terminant par 3.',sitePhotos:'Photographies supplémentaires (facultatives)'
 },
 de:{
 cashTitle:'Barkonto / Lieferanfrage',registration:'Handelsregisternummer (10 Ziffern) *',vat:'Steuernummer (15 Ziffern, endet mit 3) *',docHint:'Offizielle Unterlagen nur als PDF; das Ladenfrontfoto als JPG, PNG, WebP, HEIC, GIF oder PDF. Maximal 5 MB pro Datei.',
 docCommercial:'Handelsregister (PDF) *',docMunicipal:'Betriebslizenz (PDF) *',docNational:'Nationale Anschrift (PDF) *',docVat:'Steuerbescheinigung (PDF) *',storeSign:'Foto der Ladenfront (Bild oder PDF) *',
 facadeTitle:'Foto der Ladenfront',facadePhotoNote:'Bitte laden Sie ein klares Frontfoto als Bilddatei oder PDF hoch.',buildingNumber:'Gebäudenummer *',buildingRule:'4 Ziffern.',postalRule:'5 Ziffern.',crRule:'10 Ziffern.',vatRule:'15 Ziffern, endet mit 3.',sitePhotos:'Weitere Fotos (optional)'
 },
 es:{
 cashTitle:'Cuenta / solicitud al contado',registration:'Registro mercantil (10 dígitos) *',vat:'Identificación fiscal (15 dígitos, termina en 3) *',docHint:'Los documentos oficiales deben ser PDF. La foto de la fachada puede ser JPG, PNG, WebP, HEIC, GIF o PDF. Máximo 5 MB.',
 docCommercial:'Registro mercantil (PDF) *',docMunicipal:'Licencia municipal (PDF) *',docNational:'Dirección nacional (PDF) *',docVat:'Certificado fiscal (PDF) *',storeSign:'Foto de la fachada (imagen o PDF) *',
 facadeTitle:'Fotografía de la fachada',facadePhotoNote:'Adjunte una fotografía clara de la fachada en una imagen o PDF.',buildingNumber:'Número de edificio *',buildingRule:'4 dígitos.',postalRule:'5 dígitos.',crRule:'10 dígitos.',vatRule:'15 dígitos, termina en 3.',sitePhotos:'Fotos adicionales (opcionales)'
 }
};
for(const [lang,values] of Object.entries(romaBusinessV6)){
 Object.assign(window.ROMA_B2B_FLOW_LANG[lang]||(window.ROMA_B2B_FLOW_LANG[lang]={}),values);
}
Object.assign(window.ROMA_B2B_FLOW_LANG.en,{
 companyPhone:'Company contact mobile *',companyEmail:'Company contact email *',docCivil:'Civil registration or ID copy *',
 docChamber:'Chamber of Commerce certificate (optional)',ownerAuthorization:'Owner authorization letter *',
 ownerAuthorizationHint:'Upload a signed letter listing the company, authorized person, and scope of authorization.',
 ownerDesc:'Enter the owner or a person listed in the commercial registration. Employees completing the form should enter their own details under applicant details.',
 employeeApplicant:'I am an employee applying on behalf of the account owner',
 applicantName:'Applicant name *',applicantPhone:'Applicant mobile *',applicantEmail:'Applicant email *',
 estimatedValue:'Requested product value (SAR) *',catFood:'Food products only',
 creditDays:'Requested payment term (days) *',chooseCreditDays:'Choose the payment term',
 personPhone:'Mobile number *',personEmail:'Email address *',
 copyPerson:'Reuse details entered for a person',copyPersonSource:'Select the person',
 error_invalid_contact_phone:'Enter a mobile number with 7 to 15 digits.',
 error_invalid_credit_days:'Select a payment term of 30, 45, 60, or 90 days.',
 error_invalid_product_categories:'Select juices and beverages, food products, or both.',
});
window.ROMA_B2B_FLOW_LANG.ur={
 eyebrow:'روما گروپ · کاروباری اکاؤنٹس',pageTitle:'کاروباری اکاؤنٹ کی درخواست',pageSubtitle:'نقد یا ادھار اکاؤنٹ کھولنے کے لیے درخواست مکمل کریں۔',trackAccount:'درخواست کی حالت دیکھیں',resumeDraft:'آپ کی مسودہ درخواست بحال ہو گئی ہے۔',
 chooseTitle:'آپ روما کے ساتھ کیسے کام کرنا چاہتے ہیں؟',chooseDesc:'متعلقہ معلومات اور دستاویزات دیکھنے کے لیے اکاؤنٹ کی قسم منتخب کریں۔',cashTitle:'نقد اکاؤنٹ',cashDesc:'نقد ادائیگی کی شرائط کے تحت خریداری کے لیے درخواست دیں۔',cashTag:'نقد اکاؤنٹ',creditTitle:'ادھار اکاؤنٹ',creditDesc:'تجارتی کریڈٹ کے لیے درخواست اور دستاویزات جمع کریں۔',creditTag:'ادھار اکاؤنٹ',typeDisclaimer:'تمام درخواستوں اور تجارتی شرائط کا روما جائزہ لیتا ہے۔',
 legalTitle:'کمپنی کی معلومات اور قانونی دستاویزات',legalDesc:'کمپنی کی سرکاری دستاویزات کے مطابق معلومات درج کریں۔',company:'کمپنی کا رجسٹرڈ نام *',registration:'تجارتی رجسٹریشن نمبر *',sector:'کاروباری سرگرمی *',chooseSector:'سرگرمی منتخب کریں',retail:'ریٹیل / اسٹور',hospitality:'ریستوران / مہمان نوازی',distribution:'تھوک / تقسیم',other:'دیگر',activityOther:'سرگرمی کی وضاحت کریں',issueDate:'اجرا کی تاریخ *',issueRegion:'جاری کرنے والا علاقہ *',civilNumber:'سول رجسٹریشن یا شناختی نمبر *',expiryDate:'میعاد ختم ہونے کی تاریخ *',vat:'ٹیکس رجسٹریشن نمبر *',legalDocuments:'قانونی دستاویزات',docHint:'سرکاری دستاویزات پی ڈی ایف میں جمع کریں۔ ہر فائل کی حد 5 میگا بائٹ ہے۔',
 crRule:'تجارتی رجسٹریشن نمبر 10 ہندسوں پر مشتمل ہے۔',vatRule:'ٹیکس نمبر 15 ہندسوں پر مشتمل ہے اور آخری ہندسہ 3 ہے۔',docCommercial:'تجارتی رجسٹریشن کی نقل *',docCivil:'سول رجسٹریشن یا شناختی دستاویز *',docMunicipal:'بلدیاتی لائسنس کی نقل *',docNational:'قومی پتے کی دستاویز *',docVat:'ٹیکس رجسٹریشن سرٹیفکیٹ *',docChamber:'چیمبر آف کامرس سرٹیفکیٹ (اختیاری)',companyPhone:'کمپنی کا موبائل نمبر *',companyEmail:'کمپنی کا ای میل *',ownerAuthorization:'مالک کا اجازت نامہ *',ownerAuthorizationHint:'دستخط شدہ اجازت نامے میں کمپنی، مجاز شخص اور اختیار کا دائرہ واضح کریں۔',
 ownerTitle:'اکاؤنٹ مالک کی تفصیلات',ownerDesc:'مالک یا تجارتی رجسٹریشن میں درج شخص کی معلومات فراہم کریں۔ درخواست بھرنے والا ملازم اپنی معلومات درخواست گزار کے حصے میں درج کرے۔',ownerName:'اکاؤنٹ مالک کا نام *',ownerPhone:'تصدیق کے لیے موبائل نمبر *',ownerId:'شناختی نمبر *',ownerEmail:'ای میل *',ownerEmailConfirm:'ای میل کی تصدیق *',password:'پاس ورڈ (کم از کم 12 حروف) *',passwordPrivate:'پاس ورڈ صرف محفوظ لاگ ان نظام میں محفوظ ہوتا ہے۔',ownerIdentity:'شناخت کی تصدیق',ownerIdFile:'مالک کی شناختی دستاویز *',employeeApplicant:'میں مالک کی جانب سے درخواست دینے والا ملازم ہوں',applicantName:'درخواست گزار کا نام *',applicantPhone:'درخواست گزار کا موبائل *',applicantEmail:'درخواست گزار کا ای میل *',
 locationTitle:'کاروباری پتہ اور شاخیں',locationDesc:'کمپنی کا بنیادی پتہ اور شاخوں کی تفصیل درج کریں۔',city:'شہر *',street:'گلی',address:'مکمل کاروباری پتہ *',postalCode:'پوسٹل کوڈ *',postalRule:'پوسٹل کوڈ 5 ہندسوں پر مشتمل ہے۔',buildingNumber:'عمارت کا نمبر *',buildingRule:'عمارت کا نمبر 4 ہندسوں پر مشتمل ہے۔',nationalNumber:'متحد قومی نمبر *',mapTitle:'نقشے پر کاروبار کی جگہ منتخب کریں',mapHint:'نقشے پر مقام منتخب کریں یا مختصات درج کریں۔',latitude:'عرض البلد',longitude:'طول البلد',useLocation:'میرا مقام استعمال کریں',branchesTitle:'اضافی شاخیں',addBranch:'+ شاخ شامل کریں',branch:'شاخ',branchName:'شاخ کا نام',facadeTitle:'کاروبار کے سامنے کی تصویر',facadePhotoNote:'سامنے کی واضح تصویر یا پی ڈی ایف اپ لوڈ کریں۔',sitePhotos:'اضافی تصاویر (اختیاری)',storeSign:'سامنے کی تصویر یا سائن بورڈ *',inside1:'اندرونی تصویر (1)',inside2:'اندرونی تصویر (2)',outside:'بیرونی تصویر',
 purchasingTitle:'مصنوعات اور ان کی مالیت',purchasingDesc:'درج کردہ کریڈٹ حد جائزے کے لیے ہے۔',interested:'مطلوبہ اقسام *',catBeverages:'جوس اور مشروبات',catFood:'صرف غذائی مصنوعات',estimatedValue:'مصنوعات کی مالیت (سعودی ریال) *',requestedLimit:'درخواست کردہ کریڈٹ حد (سعودی ریال) *',creditDays:'ادائیگی کی مدت (دن) *',chooseCreditDays:'مدت منتخب کریں',purchaseNotes:'اضافی نوٹس',
 peopleTitle:'ذمہ دار اور مجاز افراد',peopleDesc:'خریداری، وصولی اور اکاؤنٹنگ کے مجاز افراد کی معلومات درج کریں۔',accountHolder:'اکاؤنٹ کا مالک',name:'نام',nationality:'قومیت',identityNumber:'شناختی نمبر',phone:'موبائل نمبر',personPhone:'موبائل نمبر *',personEmail:'ای میل *',copyPerson:'پہلے درج شخص کی معلومات استعمال کریں',copyPersonSource:'شخص منتخب کریں',holderIdFile:'اکاؤنٹ مالک کی شناخت',personIdentity:'شناختی دستاویز',purchasers:'خریداری کے مجاز افراد *',receivers:'سامان وصول کرنے والے مجاز افراد *',accountants:'اکاؤنٹنگ کے ذمہ دار افراد *',addPerson:'+ شخص شامل کریں',personNumber:'شخص',
 reviewTitle:'جائزہ اور ارسال',reviewDesc:'درخواست بھیجنے سے پہلے معلومات اور دستاویزات چیک کریں۔',documentsNote:'فائلوں سے متعلق اہم معلومات',documentsExplanation:'اکاؤنٹ بنانے کے بعد فائلیں محفوظ طریقے سے الگ الگ اپ لوڈ ہوں گی۔',consent:'میں درخواست کے جائزے کے لیے معلومات کی کارروائی سے اتفاق کرتا ہوں اور رازداری کی پالیسی پڑھ چکا ہوں۔',uploading:'درخواست اور دستاویزات بھیجی جا رہی ہیں۔',back:'واپس',next:'آگے',submit:'جائزے کے لیے بھیجیں',accountType:'اکاؤنٹ کی قسم',uploadedDocs:'اپ لوڈ کی گئی دستاویزات',complete:'درخواست جائزے کے لیے بھیج دی گئی۔',
 asideTitle:'روما کے ساتھ کاروباری شراکت',asideDesc:'نقد اور ادھار اکاؤنٹس کے لیے الگ مراحل۔',aside1:'اکاؤنٹ کی قسم کے مطابق مراحل',aside2:'محفوظ دستاویزات',aside3:'جائزہ اور ترمیم',aside4:'درخواست کی پیروی',asideContact:'درخواست میں مدد چاہیے؟',
 chooseAccountError:'اکاؤنٹ کی قسم منتخب کریں۔',activityError:'کاروباری سرگرمی درج کریں۔',purchaseCategoryError:'کم از کم ایک قسم منتخب کریں۔',peopleError:'ہر ذمہ داری کے لیے ایک شخص شامل کریں۔',peopleDetailsError:'تمام افراد کی شناخت، قومیت اور رابطے کی معلومات مکمل کریں۔',emailMismatch:'ای میل پتے مماثل نہیں ہیں۔',consentRequired:'رازداری کی پالیسی سے اتفاق کریں۔',sizeError:'فائل کی حد 5 میگا بائٹ ہے۔',alreadySubmitted:'آپ پہلے ہی درخواست جمع کر چکے ہیں۔',visitStatus:'حالت معلوم کرنے کے لیے پیروی کا صفحہ کھولیں۔',uploadRetry:'موصولہ معلومات محفوظ ہیں۔ دوبارہ کوشش کریں۔',geoUnavailable:'مقام کا تعین دستیاب نہیں ہے۔',geoDenied:'مقام کا تعین نہیں ہو سکا۔',
 error_invalid_contact_phone:'درست موبائل نمبر درج کریں۔',error_invalid_credit_days:'30، 45، 60 یا 90 دن منتخب کریں۔',error_invalid_product_categories:'مطلوبہ مصنوعات کی قسم منتخب کریں۔',
};
