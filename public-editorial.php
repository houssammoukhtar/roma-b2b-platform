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
        $affiliation = match ($language) {
            'ar' => 'إحدى شركات مجموعة العالمية',
            'ur' => 'العالمیہ گروپ کی رکن کمپنی',
            'fr' => 'Une société du groupe Al Alamia',
            'de' => 'Ein Unternehmen der Al Alamia Group',
            'es' => 'Una empresa del Grupo Al Alamia',
            default => 'A member of Al Alamia Group',
        };
        $products = ['roma-2075596046' => 'Santé', 'roma-2103341297' => 'KONN', 'roma-307442055' => 'The Holy Sauce'];
        $media = '<div class="roma-editorial-products">';
        $published = pubData()['products'];
        foreach ($products as $id => $brand) {
            if (!isset($published[$id])) continue;
            $media .= '<figure><a href="'.pubH(pubUrl($language,'/product/'.$id)).'"><img alt="" width="450" height="450" decoding="async" src="' . pubH(rmMediaPrimaryUrl($id)) . '&amp;w=480"><span dir="ltr">' . pubH($brand) . '</span></a></figure>';
        }
        return '<div class="roma-editorial roma-editorial-about"><section class="roma-editorial-hero">'
            . '<div class="roma-public-copy"><p class="roma-editorial-label">' . pubH($title) . '</p><h1>'
            . pubH($copy[0]) . '</h1><p class="roma-editorial-affiliation">' . pubH($affiliation) . '</p>'
            . '<p class="roma-editorial-intro">' . pubH($copy[1]) . '</p><p>'
            . pubH($copy[2]) . '</p>' . $actions . '</div>' . $media . '</div></section></div>';
    }

    $steps = match ($language) {
        'ar' => [
            ['تصفح الأصناف', 'استعرض المنتجات والعبوات واحفظ رموز الأصناف المطلوبة.'],
            ['افتح حساب أعمال', 'سجّل بيانات منشأتك وأرفق المستندات المطلوبة.'],
            ['تابع الاعتماد', 'تابع حالة اعتماد حساب أعمالك من صفحة الطلب.'],
            ['تواصل بشأن التوريد', 'شارك رموز الأصناف والكميات المطلوبة مع فريق روما.'],
        ],
        'ur' => [
            ['مصنوعات دیکھیں', 'اشیا، پیکنگ اور پروڈکٹ کوڈ دیکھیں۔'],
            ['کاروباری اکاؤنٹ کھولیں', 'اپنے کاروبار کی تفصیلات درج کریں اور مطلوبہ دستاویزات منسلک کریں۔'],
            ['منظوری کی پیروی کریں', 'اپنے اکاؤنٹ میں منظوری کی درخواست کی حالت دیکھیں۔'],
            ['سپلائی کے لیے رابطہ کریں', 'پروڈکٹ کوڈ اور مطلوبہ مقدار روما ٹیم کو بتائیں۔'],
        ],
        'fr' => [['Parcourez le catalogue', 'Consultez les produits, les conditionnements et les références.'], ['Créez votre compte', 'Renseignez votre entreprise et joignez les documents requis.'], ['Suivez la validation', 'Consultez l’état de votre demande dans votre compte.'], ['Contactez Roma', 'Transmettez les références et quantités à notre équipe.']],
        'de' => [['Katalog durchsuchen', 'Prüfen Sie Produkte, Verpackungen und Artikelnummern.'], ['Firmenkonto eröffnen', 'Geben Sie Ihre Firmendaten an und reichen Sie die erforderlichen Unterlagen ein.'], ['Freigabe verfolgen', 'Prüfen Sie den Antragsstatus in Ihrem Konto.'], ['Roma kontaktieren', 'Teilen Sie unserem Team Artikelnummern und Mengen mit.']],
        'es' => [['Consulta el catálogo', 'Revisa los productos, los formatos y las referencias.'], ['Abre una cuenta empresarial', 'Introduce los datos de tu empresa y adjunta la documentación.'], ['Sigue la aprobación', 'Consulta el estado de la solicitud en tu cuenta.'], ['Contacta con Roma', 'Comparte las referencias y cantidades con nuestro equipo.']],
        default => [
            ['Browse the catalog', 'Check product codes, pack sizes and the items you need.'],
            ['Open a business account', 'Enter your company details and upload the required documents.'],
            ['Track the approval', 'Check your business account application status.'],
            ['Contact Roma about supply', 'Share your product codes and estimated quantities with the Roma team.'],
        ],
    };

    $html = '<div class="roma-editorial roma-editorial-trade"><section class="roma-editorial-hero">'
        . '<div class="roma-public-copy"><h1>' . pubH($title) . '</h1><p class="roma-editorial-intro">'
        . pubH($copy[0]) . '</p>' . $actions . '</div>'
        . '<div class="roma-supply-art" aria-hidden="true">'.file_get_contents(__DIR__.'/assets/roma-delivery.svg').'</div></section><ol class="roma-trade-steps">';
    $links = [$catalog, $primary, pubH('/business/status.html?lang='.$language), pubH(pubUrl($language, '/contact'))];
    foreach ($steps as $index => [$heading, $description]) {
        $html .= '<li><span aria-hidden="true">' . ($index + 1) . '</span><h2>'
            . '<a href="'.$links[$index].'">'.pubH($heading).'</a></h2><p>' . pubH($description) . '</p></li>';
    }
    return $html . '</ol><p class="roma-editorial-note">' . pubH($copy[2]) . '</p></div>';
}
