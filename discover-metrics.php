<?php
declare(strict_types=1);

/** The Salla publisher writes only complete snapshots. No store calls in the page request. */
function romaHomeSnapshot(): ?array
{
    $private = dirname(__DIR__, 2) . '/.roma-salla/';
    foreach (['metrics.json', 'metrics.previous.json'] as $file) {
        $json = @file_get_contents($private . $file, false, null, 0, 512);
        if ($json === false) continue;
        $row = json_decode($json, true, 4);
        if (!is_array($row) || !is_int($row['at'] ?? null) || $row['at'] < 1 || $row['at'] > time() + 60) continue;
        foreach (['orders', 'cases'] as $key) {
            if (!is_int($row[$key] ?? null) || $row[$key] < 1 || $row[$key] > 300000000) continue 2;
        }
        return $row;
    }
    return null;
}

/** Online sales and the company's 9x projection are never added together. */
function romaRenderHomeMetrics(string $html, string $lang, ?array $snapshot): string
{
    if (!$snapshot || !str_contains($html, 'data-roma-sales hidden')) return $html;
    $orders = $snapshot['orders'];
    $units = $snapshot['cases'] * 24;
    $factor = 9;
    $values = [
        'orders' => $orders, 'units' => $units,
        'projectedOrders' => $orders * $factor, 'projectedUnits' => $units * $factor,
    ];
    $separator = match ($lang) {
        'fr' => "\u{202F}", 'de', 'es' => '.', default => ',',
    };
    $at = (new DateTimeImmutable('@' . $snapshot['at']))->setTimezone(new DateTimeZone('Asia/Riyadh'));
    $format = match ($lang) {
        'de' => 'd.m.Y H:i', 'en' => 'd M Y H:i', default => 'd/m/Y H:i',
    };
    $replacements = [
        'data-roma-sales hidden' => 'data-roma-sales',
        'data-roma-asof></time>' => 'data-roma-asof datetime="' . $at->format('c') . '">' . $at->format($format) . '</time>',
    ];
    foreach ($values as $key => $n) {
        $attr = 'data-roma-metric="' . $key . '"';
        $replacements[$attr . '></bdi>'] = $attr . ' data-roma-count="' . $n . '">' . number_format($n, 0, '.', $separator) . '</bdi>';
    }
    return strtr($html, $replacements);
}
