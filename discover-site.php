<?php
declare(strict_types=1);

/** Shared policy for the public web router, robots.txt and the XML sitemap. */
const ROMA_DISCOVERY_HOST = 'https://b2b.romagroup.com.sa';
const ROMA_DISCOVERY_LANGS = ['ar', 'en', 'ur', 'fr', 'de', 'es'];
const ROMA_DISCOVERY_INFO = ['/about', '/contact', '/brands', '/trade', '/help'];

/** Fail closed and use the same address rules as the enquiry handler. */
function romaExportEnabled(): bool
{
    $path = dirname(__DIR__, 2) . '/.roma-integrations/export/contact.json';
    if (!is_file($path) || is_link($path) || !is_readable($path)) return false;
    $config = json_decode((string) @file_get_contents($path, false, null, 0, 8192), true, 4);
    if (!is_array($config) || ($config['enabled'] ?? null) !== true) return false;
    $email = $config['email'] ?? null;
    return is_string($email) && strlen($email) <= 254
        && preg_match('/\A[A-Za-z0-9][A-Za-z0-9._%+\-]*@[A-Za-z0-9.\-]+\z/', $email) === 1
        && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function romaDiscoveryEnabled(): bool
{
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!in_array($host, ['b2b.romagroup.com.sa', 'b2b.romagroup.com.sa:443'], true)) return false;
    foreach (['ROMA_ENABLE_INDEX', 'ROMA_EDITORIAL_APPROVED'] as $flag) {
        $v = getenv($flag);
        if ($v !== false && $v !== '' && $v !== '1') return false;
    }
    return true;
}

function romaDiscoveryHomePath(string $lang): string
{
    return $lang === 'ar' ? '/' : '/?lang=' . $lang;
}

function romaDiscoveryPublicRequest(string $expectedPath): bool
{
    // REQUEST_URI is the original URL, unlike $_GET, which also contains
    // lang and route parameters inserted by the site's internal rewrite.
    return romaDiscoveryEnabled()
        && in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET','HEAD'], true)
        && ($_SERVER['REQUEST_URI'] ?? '') === $expectedPath;
}

function romaDiscoverySlug(string $slug): bool
{
    return preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,149}$/D', $slug) === 1;
}

function romaDiscoveryListing(array $data, string $route): array
{
    $items = [];
    foreach ($data['products'] as $p) {
        if (!romaEditorialVisible($p, $data)) continue;
        if ($route === '/catalog' || $route === '/brand/' . ($p['brand'] ?? '') || $route === '/category/' . ($p['b2b_category'] ?? '')) {
            $items[] = $p;
        }
    }
    return $items;
}

/** Accept only the same unfiltered public entries as the publishing layer. */
function romaDiscoveryLanguages(array $data, string $route, int $page = 1, ?array $guides = null): array
{
    if (!empty($data['cc_preview']) || $page < 1) return [];
    if ($route === '/blog' || str_starts_with($route, '/blog/')) {
        $guides ??= romaGuides($data);
        if ($route === '/blog') return $page <= ceil(count($guides) / ROMA_GUIDES_PER_PAGE) ? ['ar'] : [];
        $id = substr($route, 6);
        return $page === 1 && romaDiscoverySlug($id) && isset($guides[$id]) ? ['ar'] : [];
    }
    $records = [];
    if ($route === '/catalog' || preg_match('~^/(category|brand)/([^/]+)$~D', $route, $m)) {
        if ($route !== '/catalog') {
            if (!romaDiscoverySlug($m[2])) return [];
            if ($m[1] === 'brand' && !isset($data['brands'][$m[2]])) return [];
            if ($m[1] === 'category' && (!isset($data['category_names'][$m[2]]) || !empty($data['categories_overrides'][$m[2]]['hidden']))) return [];
        }
        // Public listing renderer uses 12 items per page.
        $records = romaDiscoveryListing($data, $route);
        if ($page > ceil(count($records) / 12)) return [];
    } elseif ($page !== 1) {
        return [];
    } elseif (str_starts_with($route, '/product/')) {
        $id = substr($route, 9);
        $product = $data['products'][$id] ?? null;
        if (!romaDiscoverySlug($id) || !$product || !romaEditorialVisible($product, $data) || trim((string)($product['name_ar'] ?? '')) === '') return [];
        $records = [$product];
    } elseif (!in_array($route, ROMA_DISCOVERY_INFO, true)) {
        return [];
    }
    return array_values(array_filter(ROMA_DISCOVERY_LANGS, static function ($language) use ($data, $records) {
        if ($language === 'ar') return true;
        if (!rlRelease($data['settings'], $language)) return false;
        // Incomplete lists contain temporary translation messages instead of item names.
        foreach ($records as $product) if (!rlProductReady($product, $language)) return false;
        return true;
    }));
}

function romaDiscoveryAlternates(array $data, string $route, int $page = 1, ?array $guides = null): array
{
    $urls = [];
    foreach (romaDiscoveryLanguages($data, $route, $page, $guides) as $code) {
        $urls[$code] = ROMA_DISCOVERY_HOST . pubUrl($code, $route, $page > 1 ? ['page' => $page] : []);
    }
    return $urls;
}

/** Shared source for canonical, hreflang and sitemap URLs. No preview or unreviewed CMS routes. */
function romaDiscoverySitemap(array $data): Generator
{
    if (!empty($data['cc_preview'])) return;
    foreach (ROMA_DISCOVERY_LANGS as $lang) yield ROMA_DISCOVERY_HOST . romaDiscoveryHomePath($lang);
    foreach (ROMA_DISCOVERY_INFO as $route) yield from romaDiscoveryAlternates($data, $route);
    $guides = romaGuides($data);
    for ($page = 1; $page <= ceil(count($guides) / ROMA_GUIDES_PER_PAGE); ++$page) {
        yield from romaDiscoveryAlternates($data, '/blog', $page, $guides);
    }
    foreach (array_keys($guides) as $id) yield from romaDiscoveryAlternates($data, '/blog/' . $id, 1, $guides);
    $listings = ['/catalog'];
    foreach (array_keys($data['brands']) as $id) $listings[] = '/brand/' . $id;
    foreach (array_keys($data['category_names']) as $id) $listings[] = '/category/' . $id;
    foreach ($listings as $route) {
        $pages = (int)ceil(count(romaDiscoveryListing($data, $route)) / 12);
        for ($page = 1; $page <= $pages; ++$page) yield from romaDiscoveryAlternates($data, $route, $page);
    }
    foreach (array_keys($data['products']) as $id) yield from romaDiscoveryAlternates($data, '/product/' . $id);
}

/** Public copy only. Do not copy offers, reviews, price tiers, or private fields to structured data. */
function romaDiscoverySchema(array $data, string $lang, string $route, string $url, string $title, string $description): array
{
    $site = ROMA_DISCOVERY_HOST . '/';
    $org = [
        '@type' => 'Organization', '@id' => $site . '#organization',
        'name' => 'Roma Trading Group', 'alternateName' => 'مجموعة روما التجارية',
        'parentOrganization' => ['@type'=>'Organization', 'name'=>'Al Alamiya Group', 'alternateName'=>'مجموعة العالمية'],
        'url' => $site, 'logo' => $site . 'assets/roma-b2b/brands/roma-v1.webp',
    ];
    $page = [
        '@type' => match (true) {
            $route === '/about' => 'AboutPage',
            $route === '/contact' => 'ContactPage',
            in_array($route, ['/catalog', '/brands', '/blog'], true), str_starts_with($route, '/category/'), str_starts_with($route, '/brand/') => 'CollectionPage',
            str_starts_with($route, '/product/') => 'ItemPage',
            default => 'WebPage',
        },
        '@id' => $url . '#page', 'url' => $url, 'name' => $title, 'description' => $description,
        'inLanguage' => $lang, 'publisher' => ['@id' => $org['@id']],
    ];
    $nodes = [$org];
    if (str_starts_with($route, '/blog/')) {
        $article = [
            '@type' => 'Article', '@id' => $url . '#article', 'mainEntityOfPage' => ['@id' => $page['@id']],
            'headline' => $title, 'description' => $description, 'inLanguage' => $lang,
            'author' => ['@id' => $org['@id']], 'publisher' => ['@id' => $org['@id']],
        ];
        $page['mainEntity'] = ['@id' => $article['@id']];
        $nodes[] = $article;
    } elseif (str_starts_with($route, '/product/')) {
        $record = $data['products'][substr($route, 9)];
        $product = [
            '@type' => 'Product', '@id' => $url . '#product', 'url' => $url,
            'name' => pubProductName($record, $lang), 'description' => $description,
            'brand' => ['@type'=>'Brand', 'name'=>pubBrandName($data['brands'][$record['brand']], $lang)],
        ];
        $image = $record['image'] ?? '';
        if (str_starts_with($image, '/roma-media.php?')) $product['image'] = ROMA_DISCOVERY_HOST . $image;
        if (!empty($record['sku'])) $product['sku'] = (string)$record['sku'];
        $page['mainEntity'] = ['@id' => $product['@id']];
        $nodes[] = $product;
    }
    $nodes[] = $page;
    return ['@context' => 'https://schema.org', '@graph' => $nodes];
}
