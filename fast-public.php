<?php
declare(strict_types=1);

// Only combine the known, server-rendered storefront. A changed template keeps its original tags.
function romaFastPublic(string $html, string $path): string
{
    // Use the same published records as the details page, including related items.
    // A missing SKU is represented by the public item reference in the inquiry.
    if (str_contains($html, 'class="p-media"') && function_exists('pubData')) {
        $products = pubData()['products'];
        $html = preg_replace_callback('~<a class="p-media" href="/[a-z]{2}/product/(roma-[a-zA-Z0-9_-]+)/?"~',
            static function (array $match) use ($products): string {
                $sku = trim((string)($products[$match[1]]['sku'] ?? ''));
                return $match[0] . ($sku === '' ? '' : ' data-rw-sku="' .
                    htmlspecialchars($sku, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '"');
            }, $html) ?? $html;
    }
    // Non-bundled routes share the same versioned customer shell.
    $html = str_replace(['roma-customer-shell.js?v=8"', 'roma-customer-shell.css?v=5"'],
        ['roma-customer-shell.js?v=inquiry1"', 'roma-customer-shell.css?v=inquiry1"'], $html);
    if (!preg_match('~^/(ar|en|ur|de|es|fr)/(catalog|category/[^/]+|brand/[^/]+|product/[^/]+|about|trade|terms|privacy|contact|brands)/?$~D', $path, $route)) {
        return $html;
    }
    $headEnd = strpos($html, '</head>');
    $manifest = __DIR__.'/assets/roma-fast-manifest.json';
    $base = dirname(__DIR__).'/assets/roma-base-a.css';
    if ($headEnd === false || !is_file($manifest) || !is_file($base)) return $html;
    $plans = json_decode((string)file_get_contents($manifest), true);
    $type = match (explode('/', $route[2])[0]) {
        'catalog','category','brand' => 'catalog', 'product' => 'product', default => 'info'
    };
    $plan = $plans[$type] ?? null;
    if (!$plan) return $html;
    foreach (['css','js'] as $extension) {
        if (!is_file(__DIR__."/assets/roma-fast-$type.$extension")) return $html;
    }
    $head = substr($html, 0, $headEnd);
    $styles = [];
    $scripts = [];
    $core = [];
    $next = preg_replace_callback('~<link [^>]*rel="stylesheet"[^>]*>|<script defer src="[^"]+"></script>~i',
        static function ($match) use (&$styles, &$scripts, &$core) {
            if (!preg_match('~(?:src|href)="(/business)?/assets/([a-z0-9.-]+)\?(?:[^"]*)"~i', $match[0], $url)) return $match[0];
            if ($url[1] === '/business') {
                if (str_ends_with($url[2], '.css')) $styles[] = $url[2];
                else $scripts[] = $url[2];
                return '';
            }
            if (!in_array($url[2], ['public-site.css','roma-identity.css','control-public.css'], true)) return $match[0];
            $core[] = $url[2];
            return '';
        }, $head);
    if ($next === null || $styles !== $plan['styles'] || $scripts !== $plan['scripts']
        || $core !== ['public-site.css','roma-identity.css','control-public.css']) return $html;

    $font = match ($route[1]) {
        'ar' => 'tajawal-arabic-700-normal',
        'ur' => 'noto-sans-arabic-arabic-wght-normal',
        default => 'inter-latin-wght-normal'
    };
    $links = '<link rel="preload" as="font" type="font/woff2" href="/business/assets/fonts/'.$font.'.woff2" crossorigin>'
        .'<link rel="stylesheet" href="/assets/roma-base-a.css">'
        .'<link rel="stylesheet" data-roma-store-bundle href="'.htmlspecialchars($plan['css'], ENT_QUOTES).'">'
        .'<script defer src="'.htmlspecialchars($plan['js'], ENT_QUOTES).'"></script>';
    return str_replace('src="/assets/roma-b2b/branding/roma-group-logo.png"', 'src="/assets/roma-b2b/brands/roma-v1.webp"', $next.$links.substr($html, $headEnd));
}
