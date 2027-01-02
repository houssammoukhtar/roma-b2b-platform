<?php
declare(strict_types=1);

// The landing page shares the storefront's publication checks. Never expose full product records.
header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
require_once dirname(__DIR__).'/app/public.php';
$catalogue = pubData()['products'];
if (($_GET['v'] ?? '') === '3') {
    // Corporate viewer. Keep the storefront's publication rules and send only presentation fields.
    $ranges = [];
    foreach ($catalogue as $id => $product) {
        $brand = $product['brand'] ?? '';
        if (!in_array($brand, ['sante','konn','oggi','holy','ponca','yummy'], true)
            || empty($product['visible']) || empty($product['b2b_eligible']) || !empty($product['archived'])
            || !rmPrimaryAvailable((string)$id)) continue;
        $image = rmMediaPrimaryUrl((string)$id);
        if (!str_starts_with($image, '/roma-media.php?')) continue;
        $names = $sizes = [];
        foreach (['ar','en','ur','fr','de','es'] as $lang) {
            // Missing translations can return a placeholder containing a SKU.
            $name = trim(pubProductName($product, $lang));
            if ($name === '' || preg_match('/\bSKU\b/iu', $name)) continue;
            $name = preg_replace('/^.*? · /u', '', $name);
            $name = trim(explode(' — ', $name, 2)[0]);
            if ($name === '' || preg_match('/\d+\s*[×x]\s*\d|[%٪$€£﷼]|\b(?:SAR|USD|ريال)\b/iu', $name)) continue;
            $names[$lang] = $name;
            $size = trim(rlUnit((string)($product['size'] ?? ''), $lang));
            // A single unit only, never a case count or arbitrary catalogue text.
            if (preg_match('/^\d+(?:[.,٫]\d+)?\s*(?:ml|cl|l|g|kg|مل|ملليلتر|مليلتر|لتر|جم|جرام|غرام|كجم|كيلو(?:جرام|غرام)?|ملی لیٹر|لیٹر|گرام|کلوگرام)$/iu', $size)) {
                $sizes[$lang] = $size;
            }
        }
        if ($names) $ranges[$brand][] = ['name'=>$names, 'size'=>(object)$sizes, 'image'=>$image];
    }
    echo json_encode(['brands'=>(object)$ranges], JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
$campaign = [
    'roma-817919412' => ['mix','4bef1a46c25b24c15e17bb19'],
    'roma-1237456746' => ['vanilla','9e584dc044a38736421507f8'],
    'roma-1357975444' => ['orange','a3872fb7045277aab280c2ee'],
    'roma-307442055' => ['chilli','2e80dc09308edbbc2294d2f9'],
    'roma-1232424061' => ['caramel','aa8986d1012ba09cf2f95b21'],
];
$slides = [];
foreach ($campaign as $id => [$art, $approved]) {
    if (!isset($catalogue[$id])) continue;
    $product = $catalogue[$id];
    $image = rmGalleryUrl($id, 'm-'.$approved.'.webp');
    if (!in_array($image,rmProductGalleryUrls($id),true)) {
        // Never apply a bottle outline to an unreviewed replacement packshot.
        if (!rmPrimaryAvailable($id)) continue;
        $art='standard';
        $image=rmMediaPrimaryUrl($id);
    }
    $labels=[];
    foreach (['ar','en','ur','fr','de','es'] as $lang) {
        $labels[$lang] = pubProductName($product,$lang);
    }
    $slides[]=['id'=>$id, 'name'=>$labels, 'shape'=>$art, 'image'=>$image];
}
if (($_GET['v'] ?? '') !== '2') {
    echo json_encode($slides, JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
// Choose an active example for each existing home section. Never link to a hidden SKU.
$featured = [];
$brands = array_values(array_unique(array_column($catalogue,'brand')));
foreach (['sante'=>'roma-2075596046','konn'=>'roma-2103341297','oggi'=>'roma-411468453','holy'=>'roma-307442055'] as $brand => $choice) {
    $matches = array_filter($catalogue,static fn($p)=>$p['brand']===$brand);
    if (!$matches) continue;
    $p = $matches[$choice] ?? reset($matches);
    $names = $sizes = [];
    foreach (['ar','en','ur','fr','de','es'] as $lang) {
        $names[$lang] = pubProductName($p,$lang);
        $sizes[$lang] = (int)$p['units_per_carton'].' × '.rlUnit((string)$p['size'],$lang);
    }
    $featured[$brand]=['id'=>$p['id'],'sku'=>(string)($p['sku']??''),'name'=>$names,'size'=>$sizes,'image'=>rmMediaPrimaryUrl($p['id'])];
}
echo json_encode(['slides'=>$slides,'brands'=>$brands,'featured'=>$featured], JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
