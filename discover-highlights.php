<?php
declare(strict_types=1);

/** Illustrated previews of the Arabic buyer's guides, independent of the catalog and session. */
function romaHomeHighlights(string $lang): string
{
    $copy = [
        'ar' => [
            'مقالات روما', 'أدلة المشتريات', 'جميع الأدلة', 'اقرأ الدليل',
            'كيف توزّع نكهات سانتي على رفّ الثلاجة؟',
            'فرع يحتاج إلى ١٧٠ عبوة في الأسبوع. كم كرتونًا يطلب؟',
            'كيف تراجع حصة كل فرع عند استلام الشحنة؟',
        ],
        'en' => [
            'Roma journal', 'Buyer’s guides', 'All guides in Arabic', 'Read in Arabic',
            'How to arrange Santé flavours on a chilled shelf',
            'Your store needs 170 bottles a week. How many cases should you order?',
            'How to check each branch’s share of a delivery',
        ],
        'ur' => [
            'روما کے مضامین', 'خریداروں کے لیے رہنمائی', 'تمام رہنما مضامین عربی میں', 'عربی میں پڑھیں',
            'فریج کے شیلف پر سانتے کے مختلف ذائقے کیسے سجائیں؟',
            'ہفتے میں ۱۷۰ بوتلیں درکار ہوں تو کتنے کارٹن منگوائیں؟',
            'سامان وصول کرتے وقت ہر شاخ کا حصہ کیسے چیک کریں؟',
        ],
        'fr' => [
            'Le journal de Roma', 'Guides d’achat', 'Tous les guides en arabe', 'Lire en arabe',
            'Comment répartir les saveurs Santé en rayon frais ?',
            'Pour 170 bouteilles par semaine, combien de cartons commander ?',
            'Comment vérifier la part de chaque magasin à la livraison ?',
        ],
        'de' => [
            'Roma Magazin', 'Ratgeber für den Einkauf', 'Alle Ratgeber auf Arabisch', 'Auf Arabisch lesen',
            'Wie verteilen Sie die Sorten von Santé im Kühlregal?',
            '170 Flaschen pro Woche. Wie viele Kartons brauchen Sie?',
            'So prüfen Sie bei der Lieferung die Menge für jede Filiale',
        ],
        'es' => [
            'Revista Roma', 'Guías de compra', 'Todas las guías en árabe', 'Leer en árabe',
            'Cómo distribuir los sabores de Santé en el estante refrigerado',
            'Si necesitas 170 botellas a la semana, ¿cuántas cajas debes pedir?',
            'Cómo comprobar la cantidad de cada tienda al recibir el envío',
        ],
    ];
    $lang = strtolower(substr($lang, 0, 2));
    if (!isset($copy[$lang])) $lang = 'ar';
    $dir = in_array($lang, ['ar', 'ur'], true) ? 'rtl' : 'ltr';
    $text = array_map(static fn($v) => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'), $copy[$lang]);
    $arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';

    // Six shelf facings, with the repeated flavours grouped together as in the guide.
    $shelf = '<svg viewBox="0 0 504 248" fill="none" aria-hidden="true" focusable="false">'
        .'<circle cx="237" cy="124" r="116" fill="#fff" opacity=".7"/><circle cx="401" cy="77" r="32" fill="#ffd478"/>'
        .'<path d="M48 197c0-42 14-59 39-70 6 21 5 40-18 62 6-17-9-21-40-29 2 21 8 30 19 37Zm404-2c1-48-15-60-40-79-5 19 3 43 22 53-1-26 23-42 40-45 4 28-9 49-22 71" fill="#9ad2bc"/>'
        .'<rect x="80" y="34" width="344" height="177" rx="15" fill="#105b4c"/>'
        .'<rect x="90" y="43" width="324" height="153" rx="9" fill="#c9e9e2"/>'
        .'<path d="M123 51h259" stroke="#fff" stroke-width="6" stroke-linecap="round"/>';
    foreach (['#ef983c', '#ef983c', '#ffbd47', '#ffbd47', '#b55959', '#6ca453'] as $i => $tone) {
        $shelf .= '<g transform="translate('.(104 + 51 * $i).' 66)">'
            .'<path d="M11 7h19v22c0 11 10 13 10 27v58q0 8-8 8H9q-8 0-8-8V56c0-14 10-16 10-27Z" fill="'.$tone.'" stroke="#fff" stroke-width="2.5"/>'
            .'<path d="M1 60h39v41H1Z" fill="#fffaf0"/><rect x="8" width="25" height="10" rx="3" fill="#087358"/>'
            .'<circle cx="20" cy="84" r="11" fill="'.$tone.'"/><path d="M19 74q2-11 12-8-1 9-12 8Z" fill="#117553"/>'
            .'<path d="M8 52q0-5 5-10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>';
    }
    $shelf .= '<rect x="66" y="190" width="372" height="16" rx="6" fill="#099565"/>'
        .'<path d="M47 213h410" stroke="#65b496" stroke-width="3" stroke-linecap="round"/></svg>';

    $cartons = <<<'SVG'
<svg viewBox="0 0 504 248" fill="none" aria-hidden="true" focusable="false">
  <circle cx="241" cy="124" r="114" fill="#fff" opacity=".75"/>
  <circle cx="97" cy="69" r="28" fill="#ffd981"/>
  <path d="M55 184Q-8 81 170 62t243 88" stroke="#e7af54" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 8"/>
  <path d="M35 210h434" stroke="#d6b06e" stroke-width="3" stroke-linecap="round"/>
  <g stroke="#bf8133" stroke-width="2.5" stroke-linejoin="round">
    <path d="M68 132h106v77H68zm106 0h106v77H174zm-53-77h106v77H121z" fill="#f8be66"/>
    <path d="M68 132h106l27-15H95zM121 55h106l27-15H148z" fill="#ffdf9c"/>
    <path d="m227 55 27-15v77l-27 15zm53 77 27-15v77l-27 15z" fill="#e0a048"/>
  </g>
  <path d="M121 132v22m106-22v22M174 55v22" stroke="#fff0c4" stroke-width="17"/>
  <path d="M78 193h26m80 0h26m-79-77h26" stroke="#936127" stroke-width="5" stroke-linecap="round"/>
  <g transform="rotate(8 336 125)">
    <rect x="268" y="35" width="136" height="174" rx="16" fill="#074838"/>
    <rect x="268" y="29" width="136" height="172" rx="16" fill="#0b7958"/>
    <rect x="281" y="43" width="110" height="42" rx="6" fill="#def2d7"/>
    <path d="M334 55h6v17m8-17h13l-8 17m17-17h11v17h-11z" stroke="#164f42" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M289 105h7m19 0h7m19 0h7m-59 24h7m19 0h7m19 0h7m-59 24h7m19 0h7m19 0h7m-59 24h33m19 0h7" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
    <path d="M375 105h7m-7 24h7m-4 23v26" stroke="#d7f688" stroke-width="15" stroke-linecap="round"/>
  </g>
</svg>
SVG;
    $cards = [
        'sante-glass-wholesale' => $shelf,
        'wholesale-carton-calculator' => $cartons,
        'branch-delivery-receiving' => '<img src="/business/assets/roma-delivery.svg" alt="" width="504" height="248" loading="lazy" decoding="async">',
    ];
    $html = '<section id="articles" lang="'.$lang.'" dir="'.$dir.'" aria-labelledby="roma-guides-title"><div class="bound">'
        .'<div class="rmh-head"><div><span class="kicker">'.$text[0].'</span><h2 id="roma-guides-title">'.$text[1].'</h2></div>'
        .'<a href="/ar/blog" hreflang="ar" class="rmh-all">'.$text[2].$arrow.'</a></div><div class="rmh-grid">';
    $i = 4;
    foreach ($cards as $slug => $illustration) {
        $html .= '<article><a href="/ar/blog/'.$slug.'" hreflang="ar"><div class="rmh-art">'.$illustration.'</div>'
            .'<h3>'.$text[$i++].'</h3><span class="rmh-read">'.$text[3].$arrow.'</span></a></article>';
    }
    return $html.'</div></div></section>';
}
