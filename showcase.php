<?php
declare(strict_types=1);

// The landing page shares the storefront's publication checks. Never expose full product records.
header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
require_once dirname(__DIR__).'/app/public.php';
$catalogue = pubData()['products'];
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
echo json_encode($slides, JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
