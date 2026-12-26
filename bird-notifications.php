<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require dirname(__DIR__) . '/app/core.php';
require __DIR__ . '/integration-runtime.php';
require __DIR__ . '/bird-routing.php';

$settings = romaIntegrationSettings();
$route = $settings['workflow']['whatsapp'] ?? [];
$connection = romaBirdConnection($settings);
$enabledAt = $route['enabled_at'] ?? '';
$enabled = ($route['enabled'] ?? false) === true && is_string($enabledAt)
    && strtotime($enabledAt) !== false && strtotime($enabledAt) <= time();
if (($argv[1] ?? '') === '--check') {
    echo 'channel='.($connection ? 'configured' : 'missing').' delivery='.($enabled ? 'enabled' : 'paused').PHP_EOL;
    foreach (['status','terms','staff','otp'] as $kind) {
        echo $kind.'='.implode(',', $route['templates'][$kind]['approved_locales'] ?? []).PHP_EOL;
    }
    exit($connection ? 0 : 2);
}
if (!$connection || !$enabled) exit;

$pending = transaction(function ($db) use ($enabledAt) {
    return array_slice(array_values(array_filter($db['b2b_notifications'] ?? [], function ($notice) use ($db,$enabledAt) {
        if (!in_array('whatsapp', $notice['channels'] ?? [], true)
            || ($notice['created_at'] ?? '') < $enabledAt) return false;
        $id = $notice['application'] ?? '';
        if ($id === 'B2BA-9FC5D868E036' || !isset($db['b2b_applications'][$id])
            || !empty($db['b2b_applications'][$id]['qa_tag'])) return false;
        if (($notice['whatsapp']['status'] ?? 'queued') === 'template_required'
            && strtotime($notice['whatsapp']['updated_at'] ?? '') > time() - 900) return false;
        return in_array($notice['whatsapp']['status'] ?? 'queued',
            ['queued','template_required','accepted','sent','sending_accepted','processing'], true);
    })), 0, 100);
}, false);

foreach ($pending as $notice) {
    $id = $notice['id'];
    $current = $notice['whatsapp']['status'] ?? 'queued';
    $remoteId = $notice['whatsapp']['provider_id'] ?? '';
    $code = null;
    if (in_array($current, ['accepted','sent','sending_accepted','processing'], true)) {
        if ($remoteId === '') continue;
        [$http,$result] = romaIntegrationRequest($connection['url'].'/'.rawurlencode($remoteId),$connection['authorization']);
        if ($http !== 200 || !isset($result['status'])) continue;
        $next = $result['status'];
        $code = $result['failure']['code'] ?? null;
    } else {
        $phone = romaBirdPhone((string)($notice['phone'] ?? ''));
        $template = romaBirdNotice($notice,$route);
        if ($phone === null) $next = 'invalid_phone';
        elseif (!$template) $next = 'template_required';
        else {
            $claimed = transaction(function (&$db) use ($id,$current) {
                foreach ($db['b2b_notifications'] as &$entry) {
                    if ($entry['id'] !== $id || ($entry['whatsapp']['status'] ?? 'queued') !== $current) continue;
                    $entry['whatsapp'] = ['status'=>'sending','updated_at'=>gmdate(DATE_ATOM)];
                    return true;
                }
                return false;
            });
            if (!$claimed) continue;
            $current = 'sending';
            try {
                [$http,$result] = romaIntegrationRequest($connection['url'],$connection['authorization'],
                    romaBirdMessage($connection,$phone,$id,$template));
                $remoteId = $result['id'] ?? '';
                $next = $remoteId !== '' && $http >= 200 && $http < 300 ? 'accepted' : ($http === 0 ? 'delivery_unknown' : 'send_failed');
                $code = $http;
            } catch (Throwable) {
                $next = 'delivery_unknown';
            }
        }
    }
    transaction(function (&$db) use ($id,$current,$next,$remoteId,$code) {
        foreach ($db['b2b_notifications'] as &$entry) {
            if ($entry['id'] !== $id || ($entry['whatsapp']['status'] ?? 'queued') !== $current) continue;
            $entry['whatsapp'] = ['status'=>$next,'provider_id'=>$remoteId,'code'=>$code,'updated_at'=>gmdate(DATE_ATOM)];
            if ($entry['channels'] === ['whatsapp'] && in_array($next,['delivered','read'],true)) $entry['status'] = 'sent';
            break;
        }
    });
    echo $id.' '.$next.PHP_EOL;
}
