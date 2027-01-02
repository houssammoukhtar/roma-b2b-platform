<?php
declare(strict_types=1);

function romaCatalogDetailsLabel(string $lang): string
{
    return match ($lang) {
        'ar' => 'عرض الصنف', 'ur' => 'آئٹم دیکھیں', 'fr' => 'Voir le produit',
        'de' => 'Artikel ansehen', 'es' => 'Ver producto', default => 'View product',
    };
}

function romaCatalogLayout(string $lang, string $route, string $title, string $subtitle, array $data, array $products, array $filtered, array $query, int $page, int $pages, int $per): string
{
    [$browse, $filters, $brand, $reset, $grid, $list, $search] = match ($lang) {
        'ar' => ['الأصناف', 'الفلاتر', 'كل العلامات', 'مسح الفلاتر', 'شبكة', 'قائمة', 'بحث'],
        'ur' => ['مصنوعات', 'فلٹرز', 'تمام برانڈز', 'فلٹر صاف کریں', 'گرڈ', 'فہرست', 'تلاش'],
        'fr' => ['Produits', 'Filtres', 'Toutes les marques', 'Effacer les filtres', 'Grille', 'Liste', 'Rechercher'],
        'de' => ['Produkte', 'Filter', 'Alle Marken', 'Filter löschen', 'Raster', 'Liste', 'Suchen'],
        'es' => ['Productos', 'Filtros', 'Todas las marcas', 'Borrar filtros', 'Cuadrícula', 'Lista', 'Buscar'],
        default => ['Products', 'Filters', 'All brands', 'Clear filters', 'Grid', 'List', 'Search'],
    };
    $t = static fn($key) => pubH(pubTxt($lang, $key));
    $url = pubH(pubUrl($lang, $route));
    $category = $query['category'] ?? '';
    $selectedBrand = $query['brand'] ?? '';
    $activity = $query['market'] ?? '';
    [$guide, $pick, $shops, $dining, $hotels] = match ($lang) {
        'ar' => ['قارن حجم العبوة وعدد الوحدات في الكرتون، واختر ما يناسب نشاطك.', 'تشكيلات مقترحة', 'المتاجر', 'المطاعم والمقاهي', 'الفنادق'],
        'ur' => ['اپنے کاروبار کے لیے پیک کا سائز اور فی کارٹن تعداد دیکھیں۔', 'کاروبار کے لحاظ سے انتخاب', 'دکانیں', 'ریستوران اور کیفے', 'ہوٹل'],
        'fr' => ['Comparez les formats et les quantités par carton.', 'Sélections par activité', 'Magasins', 'Restaurants et cafés', 'Hôtels'],
        'de' => ['Vergleichen Sie Größen und Stückzahlen je Karton.', 'Empfehlungen nach Branche', 'Handel', 'Gastronomie', 'Hotels'],
        'es' => ['Compara formatos y unidades por caja para tu negocio.', 'Selecciones por sector', 'Tiendas', 'Restaurantes y cafés', 'Hoteles'],
        default => ['Compare pack sizes and units per case for your business.', 'Selections by business type', 'Retail', 'Restaurants & cafés', 'Hotels'],
    };
    $choices = ['retail'=>$shops, 'dining'=>$dining, 'hotels'=>$hotels];
    $picks = '';
    if ($route === '/catalog') {
        $subtitle = $guide;
        $picks = '<nav class="trade-segments" aria-label="'.pubH($pick).'"><strong>'.pubH($pick).'</strong><div>';
        foreach ($choices as $slug=>$label) {
            $args = $query;
            $active = $activity === $slug;
            if ($active) unset($args['market']); else $args['market']=$slug;
            $picks .= '<a data-market="'.$slug.'" href="'.pubH(pubUrl($lang, $route, $args)).'"'
                .($active?' aria-current="page"':'').'>'.pubH($label).'</a>';
        }
        $picks .= '</div></nav>';
    }
    $hiddenMarket = isset($choices[$activity]) ? '<input type="hidden" name="market" value="'.pubH($activity).'">' : '';
    $html = '<div class="roma-catalog-stable"><header class="roma-browse-intro"><div><h1>' . pubH($title)
        . '</h1><p>' . pubH($subtitle) . '</p></div>' . $picks . '</header><section class="roma-browse-surface" aria-label="' . pubH($filters)
        . '"><form id="romaCatalogFiltersForm" action="' . $url . '" method="get">' . $hiddenMarket
        . '<div class="roma-catalog-search"><input type="search" name="q" value="' . pubH($query['q'] ?? '')
        . '" placeholder="' . $t('search') . '" aria-label="' . $t('search') . '"><button type="submit">' . pubH($search)
        . '</button></div><details id="romaCatalogFilters"><summary class="roma-stable-filter">'
        . pubH($filters) . '</summary><div class="roma-filter-fields">';
    if (!str_starts_with($route, '/category/')) {
        $html .= '<label><span>' . pubH($browse) . '</span><select name="category"><option value="">' . $t('all') . '</option>';
        foreach (array_keys($data['category_names']) as $id) {
            $html .= '<option value="' . pubH($id) . '"' . ($id === $category ? ' selected' : '') . '>'
                . pubH(pubCategory($id, $lang, $data)) . '</option>';
        }
        $html .= '</select></label>';
    }
    if (!str_starts_with($route, '/brand/')) {
        $html .= '<label><span>' . $t('brands') . '</span><select name="brand"><option value="">' . pubH($brand) . '</option>';
        foreach ($data['brands'] as $item) {
            $id = $item['id'];
            $html .= '<option value="' . pubH($id) . '"' . ($id === $selectedBrand ? ' selected' : '') . '>' . pubH(pubBrandName($item, $lang)) . '</option>';
        }
        $html .= '</select></label>';
    }
    $html .= '<button type="submit">' . $t('filters') . '</button>';
    $html .= '</div></details></form><nav class="roma-browse-categories" aria-label="' . pubH($browse) . '">';
    foreach (['' => $t('all')] + array_combine(array_keys($data['category_names']), array_map(static fn($id) => pubH(pubCategory($id, $lang, $data)), array_keys($data['category_names']))) as $id => $label) {
        $params = $query;
        if ($id === '') unset($params['category']); else $params['category'] = $id;
        $html .= '<a href="' . pubH(pubUrl($lang, '/catalog', $params)) . '"' . ($category === $id ? ' aria-current="page"' : '') . '>' . $label . '</a>';
    }
    $html .= '</nav>';
    if ($query) {
        $html .= '<div class="roma-applied-filters">';
        if (isset($choices[$activity])) $html .= '<span>' . pubH($choices[$activity]) . '</span>';
        if (!empty($query['q'])) $html .= '<span><bdi>' . pubH($query['q']) . '</bdi></span>';
        if ($category !== '') $html .= '<span>' . pubH(pubCategory($category, $lang, $data)) . '</span>';
        if ($selectedBrand !== '' && isset($data['brands'][$selectedBrand])) {
            $html .= '<span>' . pubH(pubBrandName($data['brands'][$selectedBrand], $lang)) . '</span>';
        }
        $html .= '<a href="' . pubH(pubUrl($lang, '/catalog')) . '">' . pubH($reset) . '</a></div>';
    }
    $html .= '</section><section class="roma-catalog-results"><header class="roma-stable-toolbar"><div><h2>' . pubH($browse)
        . '</h2><p class="results-count" dir="ltr">' . count($filtered) . ' / ' . count($products)
        . '</p></div><div class="roma-view-switch" hidden><button type="button" aria-pressed="true" data-view="grid">' . pubH($grid)
        . '</button><button type="button" aria-pressed="false" data-view="list">' . pubH($list) . '</button></div></header>';
    if (!$filtered) return $html . '<p class="empty-state">' . $t('no_results') . '</p></section></div>';

    $html .= '<div class="product-grid">';
    foreach (array_slice($filtered, ($page - 1) * $per, $per) as $index => $product) $html .= pubCard($product, $lang, $data, $index);
    return $html . '</div>' . pubPaging($lang, $route, $query, $page, $pages) . '</section></div>';
}
