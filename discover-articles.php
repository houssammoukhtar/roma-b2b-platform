<?php
declare(strict_types=1);

require_once __DIR__.'/discover-site.php';
require_once __DIR__.'/trade-content.php';

const ROMA_GUIDES_PER_PAGE = 11;
const ROMA_GUIDES_FOREIGN = ['guide-import-export-inquiry','food-distributor-supplier-brief'];

/** One reader-facing article per published subject. Never read the raw catalog. */
function romaGuidesIndex(array $D): array
{
    $guides = $redirects = $groups = [];
    $products = $D['products'] ?? [];
    $brands = $D['brands'] ?? [];
    $extra = json_decode((string)file_get_contents(__DIR__.'/tools/trade-guides.json'),true,24,JSON_THROW_ON_ERROR);
    foreach ($extra as $row) {
        $id = $row['id'];
        if (!empty($D['posts'][$id]['hidden'])) continue;
        $row['kind'] = in_array($id, ROMA_GUIDES_FOREIGN, true) ? 'foreign' : 'guide';
        $guides[$id] = $row;
    }

    foreach ($D['posts'] ?? [] as $post) {
        $article = romaArticleCopy($post, $D);
        if (!$article) continue;
        $id = $article['id'];
        if (preg_match('~^product-([0-9]+)-(spec|channel|order)$~D',$id,$m)) {
            $subject = 'product-'.$m[1];
            $slot = ['spec'=>1,'channel'=>2,'order'=>3][$m[2]];
            $p = $products['roma-'.$m[1]] ?? [];
            $article['kind'] = 'product';
            $article['product_id'] = 'roma-'.$m[1];
            $article['category'] = $p['b2b_category'] ?? '';
        } elseif (preg_match('~^(category|brand)-([a-z0-9-]+)-([123])$~D',$id,$m)) {
            $subject = $m[1].'-'.$m[2];
            $slot = (int)$m[3];
            $article['kind'] = $m[1];
            $article['category'] = $m[1]==='category' ? $m[2] : ($post['category_id'] ?? '');
            $article['brand_id'] = $m[1]==='brand' ? $m[2] : '';
        } else {
            $article['kind'] = 'guide';
            $article['category'] = $post['category_id'] ?? 'foodservice';
            $guides[$id] = $article;
            continue;
        }
        $groups[$article['kind']][$subject][$slot] = $article;
    }
    foreach (['category','brand','product'] as $kind) {
        foreach ($groups[$kind] ?? [] as $parts) {
            ksort($parts);
            // A deliberately hidden source never reappears as a public target or alias.
            $article = array_shift($parts);
            foreach ($parts as $other) {
                $article['sections'] = array_merge($article['sections'], $other['sections']);
                $redirects[$other['id']] = $article['id'];
            }
            $guides[$article['id']] = $article;
        }
    }
    foreach ($guides as $id => $g) {
        $photo = '';
        if (!empty($g['product_id'])) {
            $photo = $products[$g['product_id']]['image'] ?? '';
        } elseif ($g['kind']==='brand' || $g['kind']==='category') {
            foreach ($products as $p) {
                if (!romaEditorialVisible($p,$D)) continue;
                if ($g['kind']==='brand' && ($p['brand']??'') !== $g['brand_id']) continue;
                if ($g['kind']==='category' && ($p['b2b_category']??'') !== $g['category']) continue;
                if ($g['category']==='pickles' && ($p['id']??'')==='roma-1161100748') continue;
                $photo = $p['image'] ?? '';
                if ($photo) break;
            }
        }
        if (str_starts_with($photo,'/roma-media.php?')) {
            $guides[$id]['cover'] = preg_replace('/&w=\d+/', '', $photo).'&w=480';
        }
        $guides[$id]['reading'] = max(1,(int)ceil(count(preg_split('/\s+/u',implode(' ',array_merge(...array_column($g['sections'],'paragraphs')))))/165));
    }
    return [$guides, $redirects];
}

function romaGuides(array $D): array
{
    return romaGuidesIndex($D)[0];
}

function romaGuideRedirects(array $D): array
{
    return romaGuidesIndex($D)[1];
}

function romaGuideH(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function romaGuideKind(array $g): string
{
    return match ($g['kind']) {
        'foreign'=>'الاستيراد والتصدير',
        'product'=>'دليل الصنف',
        'category'=>'دليل الفئة',
        'brand'=>'العلامات التجارية',
        default=>'إدارة المشتريات',
    };
}

function romaGuidePageUrl(int $page, string $category=''): string
{
    $q = [];
    if ($category!=='') $q['category']=$category;
    if ($page>1) $q['page']=$page;
    return '/ar/blog'.($q?'?'.http_build_query($q):'');
}

function romaGuideTime(int $minutes): string
{
    return match($minutes) {
        1=>'دقيقة للقراءة',
        2=>'دقيقتان للقراءة',
        default=>$minutes.' دقائق للقراءة'
    };
}

function romaGuideArrow(): string
{
    return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>';
}

/** A text-free route and cargo illustration, shared by the two international guides. */
function romaGuidePort(): string
{
    return '<svg class="rmg-port" aria-hidden="true" viewBox="0 0 440 246" fill="none">'
        .'<circle cx="240" cy="140" r="108" fill="#ddf3e9"/><circle cx="334" cy="66" r="35" fill="#ffd481"/>'
        .'<g stroke="#afd9ca" stroke-width="1.6"><path d="M132 140h216M150 84h180M150 196h180M240 32v215"/><ellipse cx="240" cy="140" rx="60" ry="108"/></g>'
        .'<path d="M47 112Q133 10 245 71T380 40" stroke="#14846c" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 9"/>'
        .'<path d="M70 77a20 20 0 1 0-40 0c0 14 20 32 20 32s20-18 20-32Z" fill="#087355"/><circle cx="50" cy="77" r="7" fill="white"/>'
        .'<path d="M403 29a18 18 0 1 0-36 0c0 12 18 29 18 29s18-17 18-29Z" fill="#19564a"/><circle cx="385" cy="29" r="6" fill="white"/>'
        .'<path d="M96 172v-54h54v54m-61-54V98h68v20" fill="white" stroke="#165846" stroke-width="4" stroke-linejoin="round"/>'
        .'<path d="M103 105v7m13-7v7m13-7v7m13-7v7" stroke="#0c6d55" stroke-width="7"/>'
        .'<g stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M164 131h80v42h-80z" fill="#f0ac47"/><path d="M244 131h80v42h-80z" fill="#14876b"/><path d="M164 89h80v42h-80z" fill="#138067"/></g>'
        .'<path d="M178 98v24m13-24v24m13-24v24m13-24v24m13-24v24m29 17v24m13-24v24m13-24v24m13-24v24m13-24v24" stroke="#49ae91" stroke-width="5"/>'
        .'<path d="M62 171h244l26-16h50l-36 52H88Z" fill="#143e3a"/><path d="M86 205h261" stroke="#f1a23f" stroke-width="9"/>'
        .'<path d="M35 212q23 10 46 0t46 0 46 0 46 0 46 0 46 0 46 0 46 0M91 231q23 10 46 0t46 0 46 0 46 0 46 0 46 0" stroke="#299d87" stroke-width="5" stroke-linecap="round"/></svg>';
}

function romaGuideVisual(array $g, bool $large=false): string
{
    if (!empty($g['cover'])) {
        return '<div class="rmg-visual rmg-photo"><img alt="" width="480" height="480" src="'.romaGuideH($g['cover']).'" '
            .($large?'fetchpriority="high"':'loading="lazy"').' decoding="async"></div>';
    }
    if ($g['kind']==='foreign') return '<div class="rmg-visual rmg-world">'.romaGuidePort().'</div>';
    if ($large) return '<div class="rmg-visual rmg-world"><img alt="" width="480" height="296" src="/business/assets/roma-delivery.svg"></div>';
    $glyph = match($g['id']) {
        'wholesale-account-planning','guide-business-accounts'=>'M3 21V5h12v16m0-11h6v11H3M7 9h4m-4 4h4m-4 4h4',
        'guide-product-photography'=>'M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
        'guide-goods-receiving','guide-delivery-planning','branch-delivery-receiving'=>'M3 5h11v12H8M4 17H3V5m11 4h4l3 4v4h-1m-4 0h-2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
        'guide-sku-control'=>'M3 5v14M7 5v10M10 5v14m4-14v10m4-10v14m3-14v14',
        'guide-private-pricing','guide-foodservice-buying'=>'M5 4h14v17H5ZM9 9h6m-6 4h5m-5 4h3',
        'guide-pack-sizes','wholesale-carton-calculator'=>'M4 3h16v18H4ZM8 7h8m-8 5h1m3 0h1m3 0h.1M8 16h1m3 0h1m3 0h.1',
        default=>match($g['category']) {
            'glass-juice','combi-juice','oggi-juice','malt'=>'M5 6h14l-2 15H7ZM12 10l2-8h5M7 13h10',
            'sauces','breakfast'=>'M6 3h12v4H6zM7 7l-2 3v9l2 2h10l2-2v-9l-2-3M6 12h12M6 17h12',
            default=>'M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10M8 5l9 4'
        }
    };
    return '<div class="rmg-visual rmg-symbol"><svg aria-hidden="true" viewBox="0 0 24 24" width="36" height="36" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'.$glyph.'"/></svg></div>';
}

function romaGuideCard(array $g, bool $lead=false): string
{
    $html='<article class="'.($lead?'rmg-lead':'rmg-card').'"><a href="/ar/blog/'.rawurlencode($g['id']).'">';
    $html.=romaGuideVisual($g,$lead).'<div class="rmg-summary"><div class="rmg-meta"><span>'.romaGuideKind($g).'</span><small>'.romaGuideTime($g['reading']).'</small></div>';
    $html.='<h2>'.romaGuideH($g['title']).'</h2><p>'.romaGuideH($g['excerpt']).'</p>';
    $html.='<span class="rmg-more">اقرأ الدليل '.romaGuideArrow().'</span></div></a></article>';
    return $html;
}

function romaGuideDirectory(array $all): ?array
{
    $pageValue=$_GET['page']??'1';
    if (!is_scalar($pageValue)||!preg_match('/^[1-9]\d{0,4}$/D',(string)$pageValue)) return null;
    $page=(int)$pageValue;
    $cat=$_GET['category']??'';
    if (!is_string($cat)) return null;
    $items=$cat===''?$all:array_filter($all,static fn($g)=>($g['category']??'')===$cat);
    $pages=(int)ceil(count($items)/ROMA_GUIDES_PER_PAGE);
    if ($page>$pages) return null;
    $slice=array_slice($items,($page-1)*ROMA_GUIDES_PER_PAGE,ROMA_GUIDES_PER_PAGE);
    $first=array_shift($slice);
    $position=$page>1?' · صفحة '.$page:'';
    $title='أدلة التوريد بالجملة لشركات الأغذية والمشروبات';
    $intro='أدلة عملية للمستوردين والموزّعين والمطاعم والمتاجر في السعودية. قارن العبوات واحسب الكراتين وجهّز استفسار التوريد.';
    if ($cat!=='') {
        $title=$first['title'];
        foreach($items as $g) if($g['kind']==='category') $title=$g['title'];
        $intro=$first['excerpt'];
    }
    $html='<div class="rmg-wrap" dir="rtl"><nav class="rmg-trail" aria-label="مسار التصفح"><a href="/?lang=ar">الرئيسية</a><span aria-hidden="true">/</span>';
    if ($cat!=='' || $page>1) $html.='<a href="/ar/blog">كل الأدلة</a><span aria-hidden="true">/</span>';
    $html.='<span aria-current="page">أدلة الأعمال'.romaGuideH($position).'</span></nav>';
    $html.='<div class="rmg-banner"><h1>'.romaGuideH($title).'</h1><p>'.romaGuideH($intro).'</p></div>';
    $html.=romaGuideCard($first,true);
    if ($slice) {
        $html.='<div class="rmg-divider"><strong>المزيد من الأدلة</strong><span>صفحة '.$page.' من '.$pages.'</span></div><div class="rmg-list">';
        foreach($slice as $g) $html.=romaGuideCard($g);
        $html.='</div>';
    }
    if ($pages>1) {
        $html.='<nav class="rmg-pages" aria-label="صفحات الأدلة">';
        if ($page>1) $html.='<a rel="prev" href="'.romaGuideH(romaGuidePageUrl($page-1,$cat)).'">السابقة</a>';
        for ($p=1;$p<=$pages;$p++) {
            $html.=$p===$page?'<span aria-current="page">'.$p.'</span>':'<a aria-label="الصفحة '.$p.'" href="'.romaGuideH(romaGuidePageUrl($p,$cat)).'">'.$p.'</a>';
        }
        if ($page<$pages) $html.='<a rel="next" href="'.romaGuideH(romaGuidePageUrl($page+1,$cat)).'">التالية</a>';
        $html.='</nav>';
    }
    $html.='</div>';
    return [$title.$position,$intro.$position,$html,'/blog'];
}

function romaGuideSingle(array $g): array
{
    $foreign = $g['kind']==='foreign';
    $html='<article class="rmg-wrap rmg-single" dir="rtl"'.($foreign?' data-roma-foreign-guide="true"':'').'>'
        .'<nav class="rmg-trail" aria-label="مسار التصفح"><a href="/?lang=ar">الرئيسية</a><span aria-hidden="true">/</span>'
        .'<a href="/ar/blog">أدلة الأعمال</a><span aria-hidden="true">/</span><span aria-current="page">'.romaGuideKind($g).'</span></nav>'
        .'<div class="rmg-intro"><div class="rmg-summary"><div class="rmg-meta"><span>'.romaGuideKind($g).'</span><small>'.romaGuideTime($g['reading']).'</small></div>'
        .'<h1>'.romaGuideH($g['title']).'</h1><p>'.romaGuideH($g['excerpt']).'</p></div>'.romaGuideVisual($g,true).'</div>';
    $toc='<nav class="rmg-toc" aria-label="في هذا الدليل"><strong>في هذا الدليل</strong>';
    $body='<div class="rmg-copy">';
    foreach($g['sections'] as $i=>$s) {
        $anchor='guide-section-'.($i+1);
        $heading=romaGuideH($s['heading']);
        $toc.='<a href="#'.$anchor.'"><span>'.($i+1).'</span>'.$heading.'</a>';
        $body.='<section id="'.$anchor.'"><h2>'.$heading.'</h2>';
        foreach($s['paragraphs'] as $para) {
            if ($para===$g['excerpt']) continue;
            $body.='<p'.(str_contains($para,'«')&&str_contains($para,'»')&&str_contains($para,'مثال')?' class="rmg-quote"':'').'>'.romaGuideH($para).'</p>';
        }
        $body.='</section>';
    }
    $html.='<div class="rmg-reading">'.$toc.'</nav>'.$body;
    $links = $foreign ? [] : $g['links'];
    if ($foreign && romaExportEnabled()) {
        $links[] = ['href'=>'/#export', 'label'=>'تواصل مع فريق التصدير'];
    }
    if ($links) $html.='<div class="rmg-actions">';
    foreach($links as $link) {
        $html.='<a href="'.romaGuideH($link['href']).'">'.romaGuideH($link['label']).romaGuideArrow().'</a>';
    }
    if ($links) $html.='</div>';
    $html.='<a class="rmg-return" href="/ar/blog">العودة إلى أدلة الأعمال</a></div></div></article>';
    return [$g['seo_title'],$g['seo_description'],$html,'/blog/'.$g['id']];
}

/** Router has already selected the Arabic /blog surface and resolved permanent aliases. */
function romaGuidesRender(string $sub, array $D): ?array
{
    $all=romaGuides($D);
    $sub=trim($sub,'/');
    if ($sub==='' || $sub==='page') return romaGuideDirectory($all);
    if (!isset($all[$sub])) return null;
    return romaGuideSingle($all[$sub]);
}
