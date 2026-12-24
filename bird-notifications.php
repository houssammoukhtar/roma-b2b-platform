<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require dirname(__DIR__) . '/app/core.php';
require __DIR__ . '/integration-runtime.php';

$config = romaIntegrationSettings();
$bird = $config['providers']['bird'] ?? [];
$routing = $config['workflow']['whatsapp'] ?? [];
$workspace = $bird['workspace_id'] ?? '';
$key = $bird['api_key'] ?? '';
$channel = $routing['channel_id'] ?? '';
$sender = $routing['sender'] ?? '';
if ($key === '' || !preg_match('/^[a-zA-Z0-9_-]+$/D', $workspace)
    || !preg_match('/^[a-zA-Z0-9_-]+$/D', $channel) || $sender === '') exit(2);

$auth = 'AccessKey ' . $key;
$url = 'https://api.bird.com/workspaces/' . $workspace . '/channels/' . $channel . '/messages';
$test = ($argv[1] ?? '') === '--test';
$application = '';
if ($test) {
    $application = $argv[2] ?? '';
    $phone = $argv[3] ?? '';
    if (!preg_match('/^B2BA-[0-9A-F]+$/D', $application) || !preg_match('/^\+[1-9]\d{7,14}$/D', $phone)) exit(2);
    transaction(function (&$db) use ($application, $phone) {
        $record = $db['b2b_applications'][$application] ?? [];
        if ($application !== 'B2BA-9FC5D868E036' || empty($record['documents'])) exit(2);
        foreach ($db['b2b_notifications'] ?? [] as $notice) {
            if ($notice['application'] === $application && $notice['event'] === 'whatsapp_test'
                && in_array($notice['whatsapp']['status'] ?? 'queued', ['queued','sending','accepted','sent','delivered','read'], true)) return;
        }
        $db['b2b_notifications'][] = ['id'=>uid('MSG'),'application'=>$application,'event'=>'whatsapp_test',
            'phone'=>$phone,'channels'=>['whatsapp'],'status'=>'queued','created_at'=>gmdate(DATE_ATOM),
            'message'=>'روما B2B: هذا إشعار اختبار للطلب التجريبي '.$application.'. تقدر تتابعه من صفحة طلبات الأعمال.'];
    });
}

$pending = transaction(function ($db) use ($test, $application, $routing) {
    return array_slice(array_values(array_filter($db['b2b_notifications'] ?? [], function ($notice) use ($test, $application, $routing) {
        if (!in_array('whatsapp', $notice['channels'] ?? [], true)) return false;
        $status = $notice['whatsapp']['status'] ?? 'queued';
        if (!in_array($status, ['queued','accepted','sent','sending_accepted','processing'], true)
           && ($status !== 'template_required' || empty($routing['template']))) return false;
        if ($test) return $notice['application'] === $application && $notice['event'] === 'whatsapp_test';
        return $notice['event'] !== 'whatsapp_test'
            && ($notice['created_at'] ?? '') >= ($routing['enabled_at'] ?? '9999');
    })), 0, 100);
}, false);

foreach ($pending as $notice) {
    $id = $notice['id'];
    $current = $notice['whatsapp']['status'] ?? 'queued';
    $remoteId = $notice['whatsapp']['provider_id'] ?? '';
    if (in_array($current, ['accepted','sent','sending_accepted','processing'], true) && $remoteId !== '') {
        [$http, $result] = romaIntegrationRequest($url.'/'.rawurlencode($remoteId), $auth);
        if ($http !== 200 || !isset($result['status'])) continue;
        $next = $result['status'];
        $code = $result['failure']['code'] ?? null;
    } elseif ($current === 'queued' || ($current === 'template_required' && !empty($routing['template']))) {
        $phone = preg_replace('/[^+\d]/u', '', (string)($notice['phone'] ?? ''));
        if (preg_match('/^05\d{8}$/D', $phone)) $phone = '+966'.substr($phone, 1);
        if (str_starts_with($phone, '00')) $phone = '+'.substr($phone, 2);
        if (!str_starts_with($phone, '+') && preg_match('/^9665\d{8}$/D', $phone)) $phone = '+'.$phone;
        if (!preg_match('/^\+[1-9]\d{7,14}$/D', $phone)) { $next = 'invalid_phone'; $code = null; }
        else {
            $template = $routing['template'] ?? [];
            if (!$test && empty($template)) { $next = 'template_required'; $code = null; }
            else {
                $claimed = transaction(function (&$db) use ($id, $current) {
                    foreach ($db['b2b_notifications'] as &$entry) {
                        if ($entry['id'] !== $id || ($entry['whatsapp']['status'] ?? 'queued') !== $current) continue;
                        $entry['whatsapp'] = ['status'=>'sending','updated_at'=>gmdate(DATE_ATOM)];
                        return true;
                    }
                    return false;
                });
                if (!$claimed) continue;
                $body = ['sender'=>['connector'=>['identifierValue'=>$sender]],
                    'receiver'=>['contacts'=>[['identifierKey'=>'phonenumber','identifierValue'=>$phone]]],
                    'reference'=>$id];
                if ($test) {
                    $body['body'] = ['type'=>'text','text'=>['text'=>$notice['message']]];
                } else {
                    $body['template'] = $template + ['variables'=>[
                        'application_id'=>$notice['application'],
                        'status'=>$notice['message'],
                    ]];
                }
                [$http, $result] = romaIntegrationRequest($url, $auth, $body);
                $remoteId = $result['id'] ?? '';
                $next = $remoteId !== '' && $http >= 200 && $http < 300 ? 'accepted' : 'send_failed';
                $code = $http;
            }
        }
    } else continue;
    transaction(function (&$db) use ($id, $next, $remoteId, $code) {
        foreach ($db['b2b_notifications'] as &$entry) {
            if ($entry['id'] !== $id) continue;
            $entry['whatsapp'] = ['status'=>$next,'provider_id'=>$remoteId,'code'=>$code,'updated_at'=>gmdate(DATE_ATOM)];
            if ($entry['channels'] === ['whatsapp'] && in_array($next, ['delivered','read'], true)) $entry['status']='sent';
            break;
        }
    });
    echo $id . ' ' . $next . PHP_EOL;
}
