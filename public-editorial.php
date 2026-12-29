<?php
declare(strict_types=1);

function romaEditorialPage(string $page, string $language, string $title, array $copy): string
{
    $primary = pubH('/business/apply.html?lang=' . $language);
    $catalog = pubH(pubUrl($language, '/catalog'));
    $actions = '<div class="roma-editorial-actions">'
        . '<a class="roma-editorial-primary" href="' . $primary . '">' . pubH(pubTxt($language, 'apply')) . '</a>'
        . '<a class="roma-editorial-secondary" href="' . $catalog . '">' . pubH(pubTxt($language, 'show')) . '</a></div>';

    if ($page === 'about') {
        $products = ['roma-2075596046' => 'Santé', 'roma-2103341297' => 'KONN', 'roma-2090362896' => 'The Holy Sauce'];
        $media = '<div class="roma-editorial-products" aria-hidden="true">';
        foreach ($products as $id => $brand) {
            $media .= '<figure><img alt="" width="450" height="450" decoding="async" src="/roma-media.php?p='
                . $id . '&amp;slot=primary"><figcaption dir="ltr">' . pubH($brand) . '</figcaption></figure>';
        }
        return '<div class="roma-editorial roma-editorial-about"><section class="roma-editorial-hero">'
            . '<div class="roma-public-copy"><p class="roma-editorial-label">' . pubH($title) . '</p><h1>'
            . pubH($copy[0]) . '</h1><p class="roma-editorial-intro">' . pubH($copy[1]) . '</p><p>'
            . pubH($copy[2]) . '</p>' . $actions . '</div>' . $media . '</div></section></div>';
    }

    $steps = match ($language) {
        'ar' => [
            ['تصفح الأصناف', 'استعرض المنتجات والعبوات واحفظ رموز الأصناف المطلوبة.'],
            ['افتح حساب أعمال', 'سجّل بيانات منشأتك وأرفق المستندات المطلوبة.'],
            ['تابع الاعتماد', 'تابع حالة الطلب من حسابك. بعد الاعتماد، اطّلع على الأسعار المتفق عليها أو اطلب عرض سعر.'],
            ['اطلب بالكرتون', 'حدّد الكمية وتابع تنفيذ طلب التوريد من حسابك.'],
        ],
        'ur' => [
            ['مصنوعات دیکھیں', 'اشیا، پیکنگ اور پروڈکٹ کوڈ دیکھیں۔'],
            ['کاروباری اکاؤنٹ کھولیں', 'اپنے کاروبار کی تفصیلات درج کریں اور مطلوبہ دستاویزات منسلک کریں۔'],
            ['منظوری کی پیروی کریں', 'اپنے اکاؤنٹ میں درخواست کی حالت دیکھیں۔ منظوری کے بعد طے شدہ قیمتیں دیکھیں یا قیمت کی درخواست کریں۔'],
            ['کارٹن کے حساب سے آرڈر کریں', 'مقدار منتخب کریں اور اپنے اکاؤنٹ سے آرڈر کی پیروی کریں۔'],
        ],
        'fr' => [['Parcourez le catalogue', 'Consultez les produits, les conditionnements et les références.'], ['Créez votre compte', 'Renseignez votre entreprise et joignez les documents requis.'], ['Suivez la validation', 'Consultez les tarifs convenus ou demandez un devis après validation.'], ['Commandez par carton', 'Indiquez vos quantités et suivez la commande depuis votre compte.']],
        'de' => [['Katalog durchsuchen', 'Prüfen Sie Produkte, Verpackungen und Artikelnummern.'], ['Firmenkonto eröffnen', 'Geben Sie Ihre Firmendaten an und reichen Sie die erforderlichen Unterlagen ein.'], ['Freigabe verfolgen', 'Rufen Sie nach der Freigabe Ihre Preise ab oder fordern Sie ein Angebot an.'], ['Kartonweise bestellen', 'Wählen Sie die Menge und verfolgen Sie die Bestellung im Konto.']],
        'es' => [['Consulta el catálogo', 'Revisa los productos, los formatos y las referencias.'], ['Abre una cuenta empresarial', 'Introduce los datos de tu empresa y adjunta la documentación.'], ['Sigue la aprobación', 'Una vez aprobada, consulta tus precios acordados o solicita un presupuesto.'], ['Pide por cajas', 'Indica la cantidad y sigue el pedido desde tu cuenta.']],
        default => [
            ['Browse the catalog', 'Check product codes, pack sizes and the items you need.'],
            ['Open a business account', 'Enter your company details and upload the required documents.'],
            ['Track the approval', 'Check your application in your account. Once approved, view your agreed prices or request a quote.'],
            ['Order by carton', 'Choose your quantities and follow your wholesale order from your account.'],
        ],
    };

    $html = '<div class="roma-editorial roma-editorial-trade"><section class="roma-editorial-hero">'
        . '<div class="roma-public-copy"><h1>' . pubH($title) . '</h1><p class="roma-editorial-intro">'
        . pubH($copy[0]) . '</p>' . $actions . '</div></section><ol class="roma-trade-steps">';
    foreach ($steps as $index => [$heading, $description]) {
        $html .= '<li><span aria-hidden="true">' . ($index + 1) . '</span><h2>'
            . pubH($heading) . '</h2><p>' . pubH($description) . '</p></li>';
    }
    return $html . '</ol><p class="roma-editorial-note">' . pubH($copy[2]) . '</p></div>';
}
