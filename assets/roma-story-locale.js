// Home story only. Keep the succinct footer description separate.
for (const [locale, copy] of Object.entries({
  "ar": {
    "storyTitle": "من روما إلى رفوف متجرك",
    "storyBody": "نورد في مجموعة روما التجارية العصائر والمشروبات والمواد الغذائية للمتاجر والمطاعم والشركات في السعودية. نساعدك على اختيار الأصناف وأحجام العبوات المناسبة لنشاطك، ونراجع معك شروط التوريد النقدي أو الآجل.",
    "storyMore": "تعرّف على روما",
    "storyContact": "تواصل معنا"
  },
  "en": {
    "storyTitle": "From Roma to your shelves",
    "storyBody": "Roma Trading Group supplies juices, drinks and food to retailers, restaurants and businesses across Saudi Arabia. We help you select products and pack sizes for your business and discuss cash or credit terms with you.",
    "storyMore": "About Roma",
    "storyContact": "Contact us"
  },
  "ur": {
    "storyTitle": "روما سے آپ کی دکان تک",
    "storyBody": "روما ٹریڈنگ گروپ سعودی عرب میں دکانوں، ریستورانوں اور کمپنیوں کو جوس، مشروبات اور غذائی اشیا فراہم کرتا ہے۔ ہم آپ کے کاروبار کے لیے مصنوعات اور پیک کے سائز منتخب کرنے میں مدد کرتے ہیں اور نقد یا ادھار کی شرائط آپ کے ساتھ طے کرتے ہیں۔",
    "storyMore": "روما کے بارے میں",
    "storyContact": "ہم سے رابطہ کریں"
  },
  "fr": {
    "storyTitle": "De Roma à vos rayons",
    "storyBody": "Roma Trading Group fournit des jus, des boissons et des produits alimentaires aux commerces, restaurants et entreprises en Arabie saoudite. Nous vous aidons à choisir les références et les formats adaptés à votre activité et à définir les conditions de paiement au comptant ou à crédit.",
    "storyMore": "Découvrir Roma",
    "storyContact": "Nous contacter"
  },
  "de": {
    "storyTitle": "Von Roma in Ihr Regal",
    "storyBody": "Die Roma Trading Group beliefert Geschäfte, Restaurants und Unternehmen in Saudi-Arabien mit Säften, Getränken und Lebensmitteln. Wir beraten Sie zu Sortiment und Packungsgrößen und besprechen die Konditionen für Sofortzahlung oder Kauf auf Ziel.",
    "storyMore": "Über Roma",
    "storyContact": "Kontakt aufnehmen"
  },
  "es": {
    "storyTitle": "De Roma a tus estantes",
    "storyBody": "Roma Trading Group suministra zumos, bebidas y alimentos a tiendas, restaurantes y empresas de Arabia Saudí. Te ayudamos a elegir productos y formatos para tu negocio y a definir las condiciones de pago al contado o a crédito.",
    "storyMore": "Conoce Roma",
    "storyContact": "Contáctanos"
  }
})) {
  Object.assign(window.ROMA_B2B_I18N[locale] ||= {}, copy);
}
