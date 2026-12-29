<?php
declare(strict_types=1);

/** Append the five sourced wholesale cartons without replacing existing catalog records. */
function romaCatalogWithKonnGlass(array $catalog): array
{
    $manifest = json_decode((string)file_get_contents(__DIR__ . '/assets/konn-glass-products.json'), true);
    $products = $catalog['products'];
    $known = array_fill_keys(array_map('strval', array_column($products, 'source_id')), true);
    $ids = array_fill_keys(array_column($products, 'id'), true);
    $glass = [];
    foreach ($manifest['products'] ?? [] as $item) {
        $source = (string)$item['source_id'];
        $id = 'roma-' . $source;
        if (isset($known[$source]) || isset($ids[$id])) continue;
        $glass[] = [
            'id' => $id, 'sku' => '', 'source_id' => $source, 'source_store' => 'konn', 'brand' => 'konn',
            'name_ar' => $item['name_ar'], 'name_en' => $item['name_en'],
            'description_ar' => $item['description_ar'], 'description_en' => $item['description_en'],
            'source_url' => $item['source_url'], 'source_image' => $item['image'], 'source_gtin' => null,
            'size' => $item['size_ml'] . ' مل', 'units_per_carton' => $item['pack_count'], 'packaging' => 'carton',
            'category' => 'مشروبات الشعير', 'categories' => ['مشروبات الشعير'], 'b2b_category' => $item['catalog_category'],
            'visible' => true, 'b2b_eligible' => true, 'source_status' => 'sale', 'source_available' => true,
            'retail_price' => null, 'source_quantity' => null, 'source_sold' => null,
            'review_note' => '', 'min_qty' => 1, 'featured' => false, 'sort_order' => 0,
            'image' => '', 'gallery' => [],
        ];
    }
    $catalog['products'] = array_merge($glass, $products);
    return $catalog;
}

function romaCatalogThumbnail(string $source, int $width): ?string
{
    if (!in_array($width, [320, 480, 640], true) || !function_exists('imagewebp')) return null;
    $info = @getimagesize($source);
    if (!$info || $info[0] < 1 || $info[1] < 1 || $info[0] * $info[1] > 10000000) return null;
    $decoder = match ($info['mime']) {
        'image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng',
        'image/webp' => 'imagecreatefromwebp', default => null,
    };
    if (!$decoder || !function_exists($decoder)) return null;
    $cache = rmRoot() . '/catalog-thumbnails/';
    $asset = hash('sha256', 'v1|' . $source . '|' . filemtime($source) . '|' . filesize($source) . '|' . $width);
    $target = $cache . $asset . '.webp';
    if (is_file($target)) return $target;

    $image = @$decoder($source);
    if (!$image) return null;
    $scale = min(1, $width / max($info[0], $info[1]));
    $thumbnail = imagescale($image, max(1, (int)round($info[0] * $scale)), max(1, (int)round($info[1] * $scale)));
    if (!$thumbnail) return null;
    imagesavealpha($thumbnail, true);
    ob_start();
    $ok = imagewebp($thumbnail, null, 77);
    $bytes = ob_get_clean();
    if (!$ok || !is_string($bytes) || strlen($bytes) < 24 || strlen($bytes) >= filesize($source)) return null;
    try {
        rmAtomicWrite($target, $bytes);
        return $target;
    } catch (Throwable $e) {
        return null;
    }
}
