<?php
declare(strict_types=1);

function romaNotificationStart(array $route): ?int
{
    $when=$route['enabled_at']??null;
    $time=is_string($when)?strtotime($when):false;
    return ($route['enabled']??false)===true&&$time!==false&&$time<=time()?$time:null;
}

function romaApprovalAlertStart(array $route): ?int
{
    $since=$route['approval_alert']['enabled_at']??null;
    return romaNotificationStart(['enabled'=>!empty($route['approval_alert']['phone']),'enabled_at'=>$since]);
}

function romaNotificationEligible(array $db,array $notice,string $channel,int $enabledAt): bool
{
    $id=$notice['application']??'';
    return $id!=='B2BA-9FC5D868E036' && isset($db['b2b_applications'][$id])
        && empty($db['b2b_applications'][$id]['qa_tag'])
        && in_array($channel,$notice['channels']??[],true)
        && strtotime($notice['created_at']??'')>=$enabledAt;
}

function romaBirdPhone(string $value): ?string
{
    $phone = preg_replace('/[\s().-]+/u', '', trim($value));
    if ($phone === null) return null;
    if (preg_match('/^05\d{8}$/D', $phone)) $phone = '+966' . substr($phone, 1);
    if (str_starts_with($phone, '00')) $phone = '+' . substr($phone, 2);
    if (preg_match('/^9665\d{8}$/D', $phone)) $phone = '+' . $phone;
    return preg_match('/^\+[1-9]\d{7,14}$/D', $phone) ? $phone : null;
}

function romaBirdConnection(array $settings): ?array
{
    $bird = $settings['providers']['bird'] ?? [];
    $route = $settings['workflow']['whatsapp'] ?? [];
    $workspace = $bird['workspace_id'] ?? '';
    $channel = $route['channel_id'] ?? '';
    $sender = $route['sender'] ?? '';
    $key = $bird['api_key'] ?? '';
    if ($sender === '' || $key === '' || !preg_match('/^[a-z0-9_-]+$/iD', $workspace)
        || !preg_match('/^[a-z0-9_-]+$/iD', $channel)) return null;
    return ['url'=>'https://api.bird.com/workspaces/'.$workspace.'/channels/'.$channel.'/messages',
        'authorization'=>'AccessKey '.$key,'sender'=>$sender];
}

function romaBirdMessage(array $connection, string $phone, string $reference, array $template): array
{
    return ['sender'=>['connector'=>['identifierValue'=>$connection['sender']]],
        'receiver'=>['contacts'=>[['identifierKey'=>'phonenumber','identifierValue'=>$phone]]],
        'template'=>$template, 'reference'=>$reference];
}

function romaBirdTemplate(array $route, string $kind, string $locale, array $variables): ?array
{
    $template = $route['templates'][$kind] ?? [];
    if (!isset($template['name'], $template['projectId'], $template['version'])) return null;
    if (($template['category'] ?? '') !== ($kind === 'otp' ? 'AUTHENTICATION' : 'UTILITY')) return null;
    $approved = $template['approved_locales'] ?? [];
    if (!in_array($locale, $approved, true)) return null;
    return ['name'=>$template['name'],'projectId'=>$template['projectId'],'version'=>$template['version'],
        'locale'=>$locale,'variables'=>$variables];
}

function romaBirdNotice(array $notice, array $route): ?array
{
    $event = $notice['event'] ?? '';
    $id = $notice['application'] ?? '';
    if (!preg_match('/^B2BA-[0-9A-F]+$/D', $id)) return null;
    $locale = in_array($notice['locale'] ?? '', ['ar','en','ur'], true) ? $notice['locale'] : 'ar';
    $variables = ['application_id'=>$id];
    if ($event === 'waiting_customer') {
        $limit = $notice['terms']['credit_limit'] ?? null;
        $days = $notice['terms']['credit_days'] ?? null;
        if (!is_numeric($limit) || !in_array((int)$days, [30,45,60,90], true)) return null;
        return romaBirdTemplate($route, 'terms', $locale,
            $variables + ['limit_sar'=>(string)$limit,'payment_days'=>(string)$days]);
    }
    $labels = [
        'application_received'=>['تم استلام الطلب','Application received','درخواست موصول ہوئی'],
        'under_review'=>['الطلب قيد المراجعة','Application under review','درخواست زیرِ جائزہ ہے'],
        'changes_requested'=>['الطلب يحتاج استكمالًا','Updates required','مزید معلومات درکار ہیں'],
        'request_changes'=>['الطلب يحتاج استكمالًا','Updates required','مزید معلومات درکار ہیں'],
        'active'=>['تم اعتماد الحساب وتفعيله','Account approved and activated','اکاؤنٹ منظور اور فعال ہو گیا'],
        'activate'=>['تم اعتماد الحساب وتفعيله','Account approved and activated','اکاؤنٹ منظور اور فعال ہو گیا'],
        'approve'=>['تمت الموافقة المبدئية','Initial approval granted','ابتدائی منظوری مل گئی'],
        'rejected'=>['تم رفض الطلب','Application declined','درخواست مسترد ہو گئی'],
        'reject'=>['تم رفض الطلب','Application declined','درخواست مسترد ہو گئی'],
        'customer_message'=>['أضيفت رسالة متابعة إلى طلبك','A follow-up was added to your application','آپ کی درخواست میں نیا پیغام شامل ہوا'],
        'signed_received'=>['تم استلام المستندات الموقعة','Signed documents received','دستخط شدہ دستاویزات موصول ہوئیں'],
        'send_to_accounting'=>['الطلب لدى الحسابات','Application with accounts','درخواست اکاؤنٹس کے پاس ہے'],
        'offer_accepted'=>['وافق العميل على شروط السداد','Customer accepted the payment terms','صارف نے ادائیگی کی شرائط قبول کر لیں'],
        'assigned_to_staff'=>['تم توجيه الملف إليك','Application assigned to you','درخواست آپ کو تفویض ہوئی'],
        'new_approval'=>['عندك طلب اعتماد جديد','You have a new application to approve','منظوری کے لیے ایک نئی درخواست ہے'],
        'approval_test'=>['اختبار · عندك طلب اعتماد جديد','Test · New application to approve','آزمائش · منظوری کے لیے نئی درخواست'],
    ];
    if ($event === 'begin_review') $event = 'under_review';
    if (!isset($labels[$event])) return null;
    $text = $labels[$event][['ar'=>0,'en'=>1,'ur'=>2][$locale]];
    $staff = in_array($event, ['offer_accepted','assigned_to_staff','new_approval','approval_test'], true);
    return romaBirdTemplate($route, $staff ? 'staff' : 'status', $locale,
        $variables + [($staff ? 'staff_event' : 'status')=>$text]);
}
