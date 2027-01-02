<?php
declare(strict_types=1);
require_once __DIR__.'/discover-highlights.php';

/** Render only the public landing template, never a signed-in business page. */
function romaDiscoverHome(string $html, string $lang): string
{
    $base = 'https://b2b.romagroup.com.sa/';
    $enabled = function_exists('romaExportEnabled') && romaExportEnabled();
    $html = preg_replace_callback('~<!-- roma:export -->(.*?)<!-- /roma:export -->~s',
        static fn($m) => $enabled ? preg_replace('~^<(a|section)([^>]*) hidden\b~', '<$1$2', $m[1]) : '', $html);
    $content = [
        'ar' => [
            'مجموعة روما التجارية | الأغذية والمشروبات في السعودية',
            'تعرّف على مجموعة روما التجارية، إحدى شركات مجموعة العالمية، وعلاماتها في تصنيع الأغذية والمشروبات وتوزيعها في السعودية.',
            'حلول التوريد', 'قائمة التنقل',
        ],
        'en' => [
            'Roma Trading Group | Food and Beverages in Saudi Arabia',
            'Explore Roma Trading Group’s food and beverage brands and products in Saudi Arabia. Discover our juices, malt drinks and sauces.',
            'Supply solutions', 'Navigation menu',
        ],
        'ur' => [
            'روما ٹریڈنگ گروپ | سعودی عرب میں غذائی اشیا اور مشروبات',
            'سعودی عرب میں روما ٹریڈنگ گروپ کے غذائی برانڈز اور مشروبات دیکھیں۔',
            'سپلائی کے حل', 'نیویگیشن مینو',
        ],
        'fr' => [
            'Roma Trading Group | Alimentation et boissons en Arabie saoudite',
            'Découvrez les marques et les produits alimentaires de Roma Trading Group en Arabie saoudite.',
            'Approvisionnement', 'Menu de navigation',
        ],
        'de' => [
            'Roma Trading Group | Lebensmittel und Getränke in Saudi-Arabien',
            'Entdecken Sie die Lebensmittel und Getränke der Roma Trading Group in Saudi-Arabien.',
            'Belieferung', 'Navigationsmenü',
        ],
        'es' => [
            'Roma Trading Group | Alimentos y bebidas en Arabia Saudí',
            'Conoce las marcas de alimentos y bebidas de Roma Trading Group en Arabia Saudí.',
            'Suministro', 'Menú de navegación',
        ],
    ];
    $lang = strtolower($lang);
    if (!isset($content[$lang])) $lang = 'ar';
    $dictionary = [];
    if ($lang !== 'ar') {
        $path = __DIR__ . '/tools/home-locale.json';
        $all = is_readable($path) ? json_decode((string)file_get_contents($path), true) : null;
        $dictionary = $all[$lang] ?? [];
        if (!is_array($dictionary) || !$dictionary) $lang = 'ar';
    }
    [$title, $description, $supply, $menu] = $content[$lang];
    $url = static fn(string $code): string => $base . ($code === 'ar' ? '' : '?lang=' . $code);
    $esc = static fn(string $text): string => htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $canonical = $url($lang);
    $logo = $base . 'assets/roma-b2b/brands/roma-v1.webp';
    $meta = [
        '<title>' . $esc($title) . '</title>',
        '<meta name="description" content="' . $esc($description) . '">',
        '<meta name="robots" content="index,follow,max-image-preview:large">',
        '<link rel="canonical" href="' . $canonical . '">',
    ];
    foreach (array_keys($content) as $code) {
        $meta[] = '<link rel="alternate" hreflang="' . $code . '" href="' . $url($code) . '">';
    }
    $meta[] = '<link rel="alternate" hreflang="x-default" href="' . $base . '">';
    foreach (['type'=>'website', 'site_name'=>'Roma Trading Group', 'title'=>$title, 'description'=>$description, 'url'=>$canonical, 'image'=>$base.'assets/roma-b2b/stories/fleet-r1.webp'] as $prop=>$value) {
        $meta[] = '<meta property="og:' . $prop . '" content="' . $esc($value) . '">';
    }
    $meta[] = '<script type="application/ld+json">' . json_encode([
        '@context' => 'https://schema.org',
        '@type' => 'Organization',
        '@id' => $base . '#organization',
        'name' => 'Roma Trading Group',
        'alternateName' => 'مجموعة روما التجارية',
        'url' => $base,
        'logo' => $logo,
        'parentOrganization' => ['@type'=>'Organization','name'=>'Al-Alameya Group','alternateName'=>'مجموعة العالمية'],
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR) . '</script>';
    $block = implode("\n", $meta);
    $html = preg_replace_callback('~<!-- roma:home-meta -->.*?<!-- /roma:home-meta -->~s', static fn() => $block, $html, 1, $matched);
    if (!$matched) {
        // Support rolling deployments while the static template is being replaced.
        $html = preg_replace('~<title>.*?</title>|<meta\s+(?:name="(?:description|robots)"|property="og:[^"]+")[^>]*>|<link\s+rel="(?:canonical|alternate)"[^>]*>~is', '', $html);
        $html = str_replace('</head>', $block . "\n</head>", $html);
    }
    $dir = in_array($lang, ['ar','ur'], true) ? 'rtl' : 'ltr';
    $html = preg_replace_callback('~<html\b([^>]*)>~i', static function ($m) use ($dir, $lang) {
        $attrs = preg_replace('~\s+(?:lang|dir)="[^"]*"~i', '', $m[1]);
        return '<html lang="' . $lang . '" dir="' . $dir . '" data-roma-home-locale' . $attrs . '>';
    }, $html, 1);
    if ($lang === 'ar') return str_replace('</main>', romaHomeHighlights($lang) . '</main>', $html);

    $html = preg_replace('~<nav\b[^>]*\bdata-roma-ar-guides\b[^>]*>.*?</nav>~si', '', $html);
    $html = preg_replace_callback('~(<([a-z][a-z0-9]*)\b[^>]*\bdata-i18n="(\w+)"[^>]*>)(.*?)(</\2>)~si',
        static function ($m) use ($dictionary, $esc) {
            $value = $dictionary[$m[3]] ?? null;
            if (!is_string($value)) return $m[0];
            $label = strtr($esc($value), ['&lt;span&gt;'=>'<span>', '&lt;/span&gt;'=>'</span>', '&lt;em&gt;'=>'<em>', '&lt;/em&gt;'=>'</em>']);
            $icon = strpos($m[4], '<svg');
            return $m[1] . $label . ($icon === false ? '' : substr($m[4], $icon)) . $m[5];
        }, $html);
    if (in_array($lang, ['de','es','fr'], true)) {
        $separator = $lang === 'fr' ? "\u{202F}" : '.';
        $html = strtr($html, ['22,542' => '22'.$separator.'542', '433,704' => '433'.$separator.'704']);
    }
    $intro = match($lang){
        'ur'=>'میں روما ٹریڈنگ گروپ کی ویب سائٹ سے تھوک سپلائی کی معلومات چاہتا ہوں۔',
        'fr'=>'Bonjour, je viens du site de Roma Trading Group pour une demande de distribution.',
        'de'=>'Guten Tag, ich interessiere mich für die Belieferung durch die Roma Trading Group.',
        'es'=>'Hola, me interesa el suministro mayorista de Roma Trading Group.',
        default=>'Hello, I am contacting you from the Roma Trading Group website about wholesale supply.'
    };
    $html = preg_replace('~https://wa\.me/966539011012\?text=[^"]+~','https://wa.me/966539011012?text='.rawurlencode("[ROMA-B2B]\n".$intro),$html);
    $html = strtr($html, [
        'https://www.alalameyagroup.com/ar' => 'https://www.alalameyagroup.com/en',
        'https://romagroup.com.sa/ar/our_history/' => 'https://romagroup.com.sa/our-history/',
        'data-supply-nav>حلول التوريد<' => 'data-supply-nav>' . $esc($supply) . '<',
        'قائمة التنقل' => $esc($menu),
        'alt="مجموعة روما التجارية"' => 'alt="Roma Trading Group"',
        '<option value="' . $lang . '">' => '<option value="' . $lang . '" selected>',
        'href="/ar/' => 'href="/' . $lang . '/',
        'href="/?lang=ar"' => 'href="/?lang=' . $lang . '"',
        'href="/"' => 'href="/?lang=' . $lang . '"',
        'href="/business/login.html?lang=ar"' => 'href="/business/login.html?lang=' . $lang . '"',
    ]);
    return str_replace('</main>', romaHomeHighlights($lang) . '</main>', $html);
}
