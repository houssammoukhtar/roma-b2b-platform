<?php
declare(strict_types=1);

// Included by b2b-api.php, under its existing session, CSRF and transaction handling.
function romaExportOwner(array $db): array
{
    $user = auth($db, ['admin']);
    requireThat(($user['status'] ?? '') === 'approved' && !empty($user['b2b_export_owner']), 'forbidden', 403);
    return $user;
}

function romaExportSettingsDirectory(): string
{
    $root = basename(__DIR__) === 'business' ? dirname(__DIR__) : __DIR__;
    requireThat(basename($root) === 'public_html', 'export_unavailable', 503);
    $private = dirname($root).'/.roma-integrations';
    requireThat(!is_link($private) && !is_link($private.'/export'), 'export_unavailable', 503);
    return $private.'/export';
}

function romaExportValidEmail(string $value): bool
{
    return strlen($value) <= 254
        && preg_match('/\A[A-Za-z0-9][A-Za-z0-9._%+\-]*@[A-Za-z0-9.\-]+\z/', $value) === 1
        && filter_var($value, FILTER_VALIDATE_EMAIL) !== false;
}

function romaExportContactPhone(string $value): string
{
    if (strlen($value) > 80) return '';
    $value = strtr($value, [
        '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9',
        '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
    ]);
    $value = str_replace([' ', '(', ')', '-', '.'], '', $value);
    return preg_match('/\A\+?[0-9]{7,15}\z/', $value) ? $value : '';
}

function romaExportReadContact(string $directory): array
{
    $path = $directory.'/contact.json';
    $off = ['enabled' => false, 'email' => '', 'phone' => ''];
    requireThat(!is_link($path), 'export_unavailable', 503);
    if (!file_exists($path)) return $off;
    $raw = json_decode((string) @file_get_contents($path, false, null, 0, 8192), true, 4);
    requireThat(is_array($raw), 'export_unavailable', 503);
    $email = is_string($raw['email'] ?? null) ? $raw['email'] : '';
    if (!romaExportValidEmail($email)) $email = '';
    $phone = is_string($raw['phone'] ?? null) ? romaExportContactPhone($raw['phone']) : '';
    return ['enabled' => ($raw['enabled'] ?? null) === true && $email !== '', 'email' => $email, 'phone' => $phone];
}

function romaExportSettings(array $db): array
{
    romaExportOwner($db);
    return ['ok' => true, 'settings' => romaExportReadContact(romaExportSettingsDirectory())];
}

function romaExportSave(array &$db, array $payload): array
{
    $owner = romaExportOwner($db);
    requireThat(is_bool($payload['enabled'] ?? null) && is_string($payload['email'] ?? null)
        && (!array_key_exists('phone', $payload) || is_string($payload['phone'])), 'invalid_input', 422);
    $enabled = $payload['enabled'];
    $email = trim($payload['email'], ' ');
    $inputPhone = trim($payload['phone'] ?? '', ' ');
    $phone = romaExportContactPhone($inputPhone);
    requireThat((!$enabled && $email === '') || romaExportValidEmail($email), 'invalid_email', 422);
    requireThat($inputPhone === '' || $phone !== '', 'invalid_phone', 422);
    $settings = compact('enabled', 'email', 'phone');
    $directory = romaExportSettingsDirectory();
    $before = romaExportReadContact($directory);
    requireThat(is_dir($directory) || @mkdir($directory, 0700, true) || is_dir($directory), 'export_unavailable', 503);
    $temp = $directory.'/.contact-'.bin2hex(random_bytes(12));
    $file = @fopen($temp, 'xb');
    requireThat($file !== false, 'export_unavailable', 503);
    try {
        $json = json_encode($settings, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES)."\n";
        requireThat(@chmod($temp, 0600) && @fwrite($file, $json) === strlen($json)
            && @fflush($file), 'export_unavailable', 503);
        fclose($file);
        audit($db, $owner['id'], 'b2b_export_settings_saved', [
            'enabled' => $enabled,
            'previously_enabled' => $before['enabled'],
            'email_changed' => $email !== $before['email'],
            'phone_changed' => $phone !== $before['phone'],
        ]);
        requireThat(@rename($temp, $directory.'/contact.json'), 'export_unavailable', 503);
    } finally {
        if (is_resource($file)) fclose($file);
        if (is_file($temp)) @unlink($temp);
    }
    return ['ok' => true, 'settings' => $settings];
}
