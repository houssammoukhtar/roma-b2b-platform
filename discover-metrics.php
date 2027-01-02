<?php
declare(strict_types=1);

function romaHomeSnapshot(): ?array
{
    $path = dirname(__DIR__, 2) . '/.roma-estimates.php';
    if (!is_readable($path)) return null;
    try {
        $values = require $path;
        if (!is_array($values)) return null;
        foreach (['orders', 'units'] as $key) {
            if (!is_string($values[$key] ?? null)
                || !preg_match('/^\+[1-9]\d{0,2}(?:\.\d{1,2})?[kMB]?$/D', $values[$key])) return null;
        }
        return $values;
    } catch (Throwable $e) {
        return null;
    }
}

function romaRenderHomeMetrics(string $html, string $lang, ?array $snapshot): string
{
    if (!$snapshot || !str_contains($html, 'data-roma-sales hidden')) return $html;
    // During a rolling deploy, never put estimates under an older template's unqualified labels.
    if (!str_contains($html, 'data-i18n="orderEstimateLabel"')
        || !str_contains($html, 'data-i18n="unitEstimateLabel"')) return $html;
    $separator = in_array($lang, ['fr', 'de', 'es'], true) ? ',' : '.';
    $replacements = ['data-roma-sales hidden' => 'data-roma-sales'];
    foreach (['orders', 'units'] as $key) {
        $attr = 'data-roma-metric="' . $key . '"';
        $label = htmlspecialchars(str_replace('.', $separator, $snapshot[$key]), ENT_QUOTES, 'UTF-8');
        $replacements[$attr . '></bdi>'] = $attr . ' data-roma-count>' . $label . '</bdi>';
    }
    return strtr($html, $replacements);
}
