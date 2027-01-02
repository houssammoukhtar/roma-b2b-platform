<?php
declare(strict_types=1);

namespace Roma\ExportEnquiry;

// Independent of account registration, Bird and all customer notification settings.
const ORIGIN = 'https://b2b.romagroup.com.sa';
const MAX_BODY = 32768;

function failure(int $status, string $code): array
{
    return [$status, ['ok' => false, 'error' => $code]];
}

function address(mixed $value): string
{
    if (!is_string($value) || strlen($value) > 254
        || !preg_match('/\A[A-Za-z0-9][A-Za-z0-9._%+\-]*@[A-Za-z0-9.\-]+\z/', $value)
        || !filter_var($value, FILTER_VALIDATE_EMAIL)) {
        return '';
    }
    return $value;
}

function phone(mixed $value): string
{
    if (!is_string($value) || strlen($value) > 80) return '';
    $value = strtr($value, [
        '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9',
        '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
    ]);
    $value = str_replace([' ', '(', ')', '-', '.'], '', $value);
    return preg_match('/\A\+?[0-9]{7,15}\z/', $value) ? $value : '';
}

function field(mixed $value, int $min, int $max, bool $multiline = false): string
{
    if (!is_string($value)) return '';
    $value = str_replace(["\r\n", "\r", "\u{2028}", "\u{2029}"], "\n", $value);
    if ((!$multiline && str_contains($value, "\n"))
        || preg_match('/[\x00-\x09\x0B-\x1F\x7F-\x9F\x{202A}-\x{202E}\x{2066}-\x{2069}]/u', $value)) {
        return '';
    }
    $value = preg_replace('/\A\s+|\s+\z/u', '', $value);
    if (!is_string($value) || !preg_match('/\A.{'.$min.','.$max.'}\z/us', $value)
        || !preg_match('/[\p{L}\p{N}]/u', $value)) {
        return '';
    }
    return $value;
}

function publicContact(string $dir): array
{
    $off = ['enabled' => false, 'email' => '', 'phone' => ''];
    $path = $dir.'/contact.json';
    if (!is_file($path) || is_link($path)) return $off;
    $config = json_decode((string) @file_get_contents($path, false, null, 0, 8192), true, 4);
    if (!is_array($config) || ($config['enabled'] ?? null) !== true) return $off;
    $email = address($config['email'] ?? '');
    if ($email === '') return $off;
    return ['enabled' => true, 'email' => $email, 'phone' => phone($config['phone'] ?? '')];
}

// Reserve before dispatch. Store only rotating keyed digests and timestamps for one hour.
// Failed deliveries count toward throttling but must not block a genuine retry as a duplicate.
function reserve(string $dir, string $ip, array $data, bool $failed = false): ?array
{
    $lock = @fopen($dir.'/limits.lock', 'c');
    if (!$lock) return failure(503, 'unavailable');
    try {
        if (!flock($lock, LOCK_EX)) return failure(503, 'unavailable');
        $path = $dir.'/limits.json';
        $now = time();
        $events = [];
        if (is_file($path)) {
            $state = json_decode((string) @file_get_contents($path, false, null, 0, 65536), true, 5);
            if (!is_array($state['events'] ?? null) || !is_string($state['key'] ?? null)) {
                return failure(503, 'unavailable');
            }
            foreach ($state['events'] as $event) {
                if (!is_array($event) || count($event) !== 4 || !is_int($event[0] ?? null)) {
                    return failure(503, 'unavailable');
                }
                if ($event[0] > $now - 3600) $events[] = $event;
            }
        }
        $key = $events ? $state['key'] : bin2hex(random_bytes(32));
        $source = hash_hmac('sha256', 'ip:'.$ip, $key);
        $sender = hash_hmac('sha256', 'email:'.strtolower($data['email']), $key);
        $interest = preg_replace('/\s+/u', ' ', $data['interests']);
        $message = hash_hmac('sha256', $sender."\n".$data['country']."\n".$interest, $key);
        $byIp = $byEmail = 0;
        foreach ($events as $i => [$when, $from, $by, $digest]) {
            if ($when > $now - 600 && $digest === $message) {
                if (!$failed) return failure(409, 'duplicate');
                $events[$i][3] = '';
            }
            if ($from === $source) ++$byIp;
            if ($by === $sender) ++$byEmail;
        }
        if (!$failed) {
            if ($byIp >= 5 || $byEmail >= 3 || count($events) >= 180) return failure(429, 'rate_limited');
            $events[] = [$now, $source, $sender, $message];
        }
        $json = json_encode(['key' => $key, 'events' => $events], JSON_THROW_ON_ERROR);
        $tmp = $path.'.'.bin2hex(random_bytes(8));
        if (@file_put_contents($tmp, $json, LOCK_EX) !== strlen($json)
            || !@chmod($tmp, 0600) || !@rename($tmp, $path)) {
            @unlink($tmp);
            return failure(503, 'unavailable');
        }
        return null;
    } finally {
        fclose($lock);
    }
}

function deliver(string $recipient, array $fields): bool
{
    // Everything from the visitor stays in a plain-text, MIME-encoded body, even multiline markup.
    $body = "استفسار من منصة روما لقطاع الأعمال\n\n";
    foreach (['name'=>'الاسم','country'=>'الدولة','email'=>'البريد الإلكتروني','phone'=>'الهاتف','interests'=>'الاهتمامات'] as $key => $label) {
        if ($fields[$key] === '') continue;
        $body .= $label."\n> ".str_replace("\n", "\n> ", $fields[$key])."\n\n";
    }
    $headers = [
        'From' => 'ROMA B2B <no-reply@b2b.romagroup.com.sa>',
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64',
    ];
    try {
        return @\mail($recipient, 'ROMA B2B | Export enquiry', chunk_split(base64_encode($body)), $headers);
    } catch (\Throwable) {
        return false;
    }
}

function handle(array $server, string $dir, string $raw): array
{
    $method = $server['REQUEST_METHOD'] ?? '';
    if ($method !== 'GET' && $method !== 'POST') return failure(405, 'method_not_allowed');
    $origin = $server['HTTP_ORIGIN'] ?? '';
    if (($method === 'POST' || $origin !== '') && $origin !== ORIGIN) return failure(403, 'forbidden');
    $contact = publicContact($dir);
    if ($method === 'GET') return [200, $contact];
    if (!in_array(strtolower($server['HTTP_HOST'] ?? ''), ['b2b.romagroup.com.sa', 'b2b.romagroup.com.sa:443'], true)
        || ($server['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin') {
        return failure(403, 'forbidden');
    }
    if (!$contact['enabled']) return failure(503, 'disabled');
    if (strtolower(trim(explode(';', $server['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
        return failure(415, 'unsupported_media_type');
    }
    if ((int) ($server['CONTENT_LENGTH'] ?? 0) > MAX_BODY || strlen($raw) > MAX_BODY) {
        return failure(413, 'payload_too_large');
    }
    $input = json_decode($raw, false, 4);
    if (!is_object($input) || ($input->website ?? '') !== '') return failure(400, 'invalid_payload');
    if (($input->consent ?? null) !== true) return failure(422, 'consent_required');
    $data = [
        'name' => field($input->name ?? '', 2, 120),
        'country' => field($input->country ?? '', 2, 100),
        'interests' => field($input->interests ?? '', 3, 2000, true),
        'email' => address($input->email ?? ''),
        'phone' => phone($input->phone ?? ''),
    ];
    foreach ($data as $k => $v) {
        if ($k === 'phone' && ($input->phone ?? '') === '') continue;
        if ($v === '') return failure(422, 'invalid_'.$k);
    }
    $ip = $server['REMOTE_ADDR'] ?? '';
    if (!filter_var($ip, FILTER_VALIDATE_IP) || !function_exists('mail')) return failure(503, 'unavailable');
    $blocked = reserve($dir, $ip, $data);
    if ($blocked) return $blocked;
    if (!deliver($contact['email'], $data)) {
        reserve($dir, $ip, $data, true);
        return failure(502, 'send_failed');
    }
    return [200, ['ok' => true]];
}

if (PHP_SAPI !== 'cli') {
    @ini_set('display_errors', '0');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex, nofollow');
    header('Cross-Origin-Resource-Policy: same-origin');
    try {
        // Deployment at public_html/business/export-enquiry.php or public_html/export-enquiry.php.
        $web = basename(__DIR__) === 'business' ? dirname(__DIR__) : __DIR__;
        if (basename($web) !== 'public_html') throw new \RuntimeException();
        $dir = dirname($web).'/.roma-integrations/export';
        $raw = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST'
            ? (string) file_get_contents('php://input', false, null, 0, MAX_BODY + 1) : '';
        [$status, $result] = handle($_SERVER, $dir, $raw);
    } catch (\Throwable) {
        [$status, $result] = failure(503, 'unavailable');
    }
    if ($status === 405) header('Allow: GET, POST');
    http_response_code($status);
    echo json_encode($result, JSON_UNESCAPED_SLASHES);
}
