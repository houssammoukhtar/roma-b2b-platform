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
    $term = $query['q'] ?? '';
    [$categoryLabel, $remove] = match ($lang) {
        'ar' => ['القسم', 'إزالة'],
        'ur' => ['زمرہ', 'ہٹائیں'],
        'fr' => ['Catégorie', 'Retirer'],
        'de' => ['Kategorie', 'Entfernen'],
        'es' => ['Categoría', 'Quitar'],
        default => ['Category', 'Remove'],
    };
    // Count before pagination. Each facet respects the other filters but ignores its own value.
    $categoryCounts = $brandCounts = $markets = $pairs = [];
    foreach ($products as $item) {
        if ($term !== '' && function_exists('pubTradeMatches') && !pubTradeMatches($item, $lang, $term)) continue;
        $cat = (string)($item['b2b_category'] ?? '');
        $maker = (string)($item['brand'] ?? '');
        $matchesCat = $category === '' || $cat === $category;
        $matchesBrand = $selectedBrand === '' || $maker === $selectedBrand;
        $segments = $item['trade_markets'] ?? [];
        if ($matchesCat && $matchesBrand) {
            foreach ($segments as $segment) $markets[$segment] = true;
        }
        if ($activity !== '' && !in_array($activity, $segments, true)) continue;
        if ($matchesBrand) $categoryCounts[$cat] = ($categoryCounts[$cat] ?? 0) + 1;
        if ($matchesCat) $brandCounts[$maker] = ($brandCounts[$maker] ?? 0) + 1;
        $pairs[$cat][$maker] = true;
    }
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
        foreach ($choices as $slug=>$label) {
            $args = $query;
            $active = $activity === $slug;
            if (!$active && !isset($markets[$slug])) continue;
            if ($active) unset($args['market']); else $args['market']=$slug;
            $picks .= '<a data-market="'.$slug.'" href="'.pubH(pubUrl($lang, $route, $args)).'"'
                .($active?' aria-current="page"':'').'>'.pubH($label).'</a>';
        }
        if ($picks !== '') $picks = '<nav class="trade-segments" aria-label="'.pubH($pick).'"><strong>'.pubH($pick).'</strong><div>'.$picks.'</div></nav>';
    }
    $hiddenMarket = isset($choices[$activity]) ? '<input type="hidden" name="market" value="'.pubH($activity).'">' : '';
    $html = '<div class="roma-catalog-stable"><header class="roma-browse-intro"><div><h1>' . pubH($title)
        . '</h1><p>' . pubH($subtitle) . '</p></div>' . $picks . '</header><section class="roma-browse-surface" aria-label="' . pubH($filters)
        . '"><form id="romaCatalogFiltersForm" action="' . $url . '" method="get">' . $hiddenMarket
        . '<div class="roma-catalog-search"><input type="search" name="q" value="' . pubH($query['q'] ?? '')
        . '" placeholder="' . $t('search') . '" aria-label="' . $t('search') . '"><button type="submit">' . pubH($search)
        . '</button></div>';
    $fields = '';
    if (!str_starts_with($route, '/category/') && ($category !== '' || count($categoryCounts) > 1)) {
        $fields .= '<label><span>' . pubH($categoryLabel) . '</span><select name="category"><option value="">' . $t('all') . '</option>';
        foreach (array_keys($data['category_names']) as $id) {
            if (!isset($categoryCounts[$id]) && $id !== $category) continue;
            $allowed = array_keys($pairs[$id] ?? []);
            $fields .= '<option value="' . pubH($id) . '" data-brands="' . pubH(json_encode($allowed, JSON_UNESCAPED_UNICODE)) . '"' . ($id === $category ? ' selected' : '') . '>'
                . pubH(pubCategory($id, $lang, $data)) . '</option>';
        }
        $fields .= '</select></label>';
    }
    if (!str_starts_with($route, '/brand/') && ($selectedBrand !== '' || count($brandCounts) > 1)) {
        $fields .= '<label><span>' . $t('brands') . '</span><select name="brand"><option value="">' . pubH($brand) . '</option>';
        foreach ($data['brands'] as $item) {
            $id = $item['id'];
            if (!isset($brandCounts[$id]) && $id !== $selectedBrand) continue;
            $fields .= '<option value="' . pubH($id) . '"' . ($id === $selectedBrand ? ' selected' : '') . '>' . pubH(pubBrandName($item, $lang)) . '</option>';
        }
        $fields .= '</select></label>';
    }
    if ($fields !== '') {
        $html .= '<details id="romaCatalogFilters"><summary class="roma-stable-filter">' . pubH($filters)
            . '</summary><div class="roma-filter-fields">' . $fields . '<button type="submit">' . $t('filters') . '</button></div></details>';
    }
    $html .= '</form>';
    if (count($categoryCounts) > 1 || ($category !== '' && count($categoryCounts) && !isset($categoryCounts[$category]))) {
        $chips = ['' => $t('all')];
        foreach (array_keys($data['category_names']) as $id) {
            if (isset($categoryCounts[$id])) $chips[$id] = pubH(pubCategory($id, $lang, $data));
        }
        $html .= '<nav class="roma-browse-categories" aria-label="' . pubH($categoryLabel) . '" data-chips="' . count($chips) . '">';
        foreach ($chips as $id => $label) {
            $params = $query;
            if ($id === '') unset($params['category']); else $params['category'] = $id;
            $count = $id === '' ? array_sum($categoryCounts) : $categoryCounts[$id];
            $html .= '<a href="' . pubH(pubUrl($lang, '/catalog', $params)) . '"' . ($category === $id ? ' aria-current="page"' : '') . '>'
                . $label . '<bdi class="roma-facet-count">' . $count . '</bdi></a>';
        }
        $html .= '</nav>';
    }
    if ($query) {
        $html .= '<div class="roma-applied-filters">';
        $active = [
            'market' => $choices[$activity] ?? '',
            'q' => $term,
            'category' => $category !== '' ? pubCategory($category, $lang, $data) : '',
            'brand' => isset($data['brands'][$selectedBrand]) ? pubBrandName($data['brands'][$selectedBrand], $lang) : '',
        ];
        foreach ($active as $key => $label) {
            if ($label === '') continue;
            if (count($query) === 1) {
                $html .= '<span><bdi>' . pubH($label) . '</bdi></span>';
                continue;
            }
            $args = $query;
            unset($args[$key]);
            $html .= '<a class="roma-facet-remove" href="' . pubH(pubUrl($lang, '/catalog', $args)) . '" aria-label="' . pubH($remove . ' ' . $label)
                . '"><bdi>' . pubH($label) . '</bdi><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg></a>';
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
