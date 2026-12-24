(() => {
  const text = {
    accepted: ['اجتاز فحص المستند', 'Passed document screening', 'دستاویز کی جانچ کامیاب'],
    rejected: ['لم يجتز فحص المستند', 'Did not pass document screening', 'دستاویز کی جانچ ناکام'],
    checking: ['جاري فحص الملف', 'Screening the file', 'فائل کی جانچ جاری ہے'],
    notice: ['تُعالج المستندات عبر OpenAI لفحص نوع الملف ووضوحه قبل متابعة الطلب.', 'OpenAI processes uploaded documents to check their type and readability before the application continues.', 'درخواست آگے بڑھانے سے پہلے OpenAI اپ لوڈ کردہ دستاویزات کی قسم اور پڑھنے کی صلاحیت کی جانچ کرتا ہے۔'],
    document_wrong_type: ['الملف لا يطابق نوع المستند المطلوب.', 'This file does not match the required document type.', 'یہ فائل مطلوبہ قسم کی دستاویز سے مطابقت نہیں رکھتی۔'],
    document_unreadable: ['الملف غير مقروء. ارفع نسخة أوضح.', 'The file is unreadable. Upload a clearer copy.', 'فائل پڑھی نہیں جا سکتی۔ واضح نقل اپ لوڈ کریں۔'],
    document_incomplete: ['المستند غير مكتمل. ارفع نسخة كاملة.', 'The document is incomplete. Upload the complete document.', 'دستاویز نامکمل ہے۔ مکمل دستاویز اپ لوڈ کریں۔'],
    document_uncertain: ['تعذر تحديد نوع الملف. ارفع نسخة واضحة من المستند المطلوب.', 'The document type could not be confirmed. Upload a clear copy of the requested document.', 'دستاویز کی قسم کی تصدیق نہیں ہو سکی۔ مطلوبہ دستاویز کی واضح نقل اپ لوڈ کریں۔'],
    document_review_unavailable: ['خدمة فحص المستندات غير متاحة الآن. أعد المحاولة.', 'Document screening is temporarily unavailable. Please try again.', 'دستاویز کی جانچ عارضی طور پر دستیاب نہیں۔ دوبارہ کوشش کریں۔'],
    document_review_format: ['حوّل الصورة إلى JPG أو PNG وارفعها مرة أخرى.', 'Convert this image to JPG or PNG and upload it again.', 'تصویر کو JPG یا PNG میں تبدیل کر کے دوبارہ اپ لوڈ کریں۔'],
    document_changed: ['تغيّر المستند أثناء الفحص. حدّث الصفحة وأعد المحاولة.', 'The document changed during screening. Refresh and try again.', 'جانچ کے دوران دستاویز تبدیل ہو گئی۔ صفحہ تازہ کر کے دوبارہ کوشش کریں۔'],
    document_screening_failed: ['فيه مستند لم يجتز الفحص. اطلب نسخة بديلة قبل الاعتماد.', 'A document did not pass screening. Request a replacement before approving.', 'ایک دستاویز جانچ میں کامیاب نہیں ہوئی۔ منظوری سے پہلے متبادل طلب کریں۔'],
  };
  window.romaDocumentText = (key, lang) => text[key]?.[({ar:0,en:1,ur:2})[lang] ?? 0];
  const notice = document.querySelector('[data-document-screening-notice]');
  if (notice) {
    const translate = () => { notice.textContent = window.romaDocumentText('notice', document.documentElement.lang); };
    translate();
    new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  }
})();
