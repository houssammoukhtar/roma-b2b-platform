<?php
declare(strict_types=1);

function romaBirdEmailConnection(array $settings): ?array
{
    $provider=$settings['providers']['bird']??[];
    $route=$settings['workflow']['email']??[];
    $workspace=$provider['workspace_id']??'';
    $channel=$route['channel_id']??'';
    $sender=$route['sender']??'';
    $key=$provider['api_key']??'';
    if($key===''||$sender!=='no-reply@notify.romagroup.com.sa'
       ||!preg_match('/^[a-z0-9_-]+$/iD',$workspace)||!preg_match('/^[a-z0-9_-]+$/iD',$channel))return null;
    return ['url'=>'https://api.bird.com/workspaces/'.$workspace.'/channels/'.$channel.'/messages',
        'authorization'=>'AccessKey '.$key,'sender'=>$sender];
}

function romaBirdEmailReady(array $settings): bool
{
    $connection=romaBirdEmailConnection($settings);
    if(!$connection)return false;
    $provider=$settings['providers']['bird'];
    [$http,$response]=romaIntegrationRequest(
        'https://api.bird.com/workspaces/'.$provider['workspace_id'].'/channels',$connection['authorization']);
    if($http!==200)return false;
    foreach($response['results']??[] as $channel){
        if(($channel['id']??'')!==$settings['workflow']['email']['channel_id']
           ||($channel['platformId']??'')!=='email-sparkpost'||($channel['status']??'')!=='active')continue;
        foreach($channel['connectionParams']??[] as $param){
            if(($param['key']??'')==='DOMAIN'
               &&strtolower((string)($param['value']??''))==='notify.romagroup.com.sa')return true;
        }
    }
    return false;
}

function romaBirdEmailMessage(array $connection,string $recipient,string $reference,string $subject,string $text,string $locale='ar'):array
{
    $dir=$locale==='en'?'ltr':'rtl';
    $html='<div lang="'.htmlspecialchars($locale,ENT_QUOTES,'UTF-8').'" dir="'.$dir.'"><p>'
        .nl2br(htmlspecialchars($text,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8')).'</p></div>';
    return ['sender'=>['connector'=>['identifierValue'=>$connection['sender']]],
        'receiver'=>['contacts'=>[['identifierKey'=>'emailaddress','identifierValue'=>$recipient]]],
        'reference'=>$reference,'body'=>['type'=>'html','html'=>['text'=>$html,'metadata'=>['subject'=>$subject]]]];
}

function romaBirdEmailOtpCopy(string $code,string $locale):array
{
    return match($locale){
        'en'=>['Roma B2B sign-in code','Your Roma B2B sign-in code is '.$code.'. It expires in five minutes. Do not share it.'],
        'ur'=>['روما بی ٹو بی سائن ان کوڈ','آپ کا روما بی ٹو بی سائن ان کوڈ '.$code.' ہے۔ یہ پانچ منٹ میں ختم ہو جائے گا۔ کوڈ کسی سے شیئر نہ کریں۔'],
        default=>['رمز دخول روما للأعمال','رمز دخول روما للأعمال هو '.$code.'. ينتهي خلال خمس دقائق. لا تشارك الرمز مع أحد.'],
    };
}

function romaBirdEmailNotice(array $notice):?array
{
    $id=$notice['application']??'';
    if(!preg_match('/^B2BA-[0-9A-F]+$/D',$id))return null;
    $locale=in_array($notice['locale']??'', ['ar','en','ur'],true)?$notice['locale']:'ar';
    $staff=in_array($notice['event']??'',['offer_accepted','assigned_to_staff'],true);
    $link='https://b2b.romagroup.com.sa/business/'.($staff?'review.html?id='.$id.'&':'status.html?').'lang='.$locale;
    $subject=match($locale){
        'en'=>'Roma B2B application update '.$id,
        'ur'=>'روما بی ٹو بی درخواست کی تازہ کاری '.$id,
        default=>'تحديث طلب روما للأعمال '.$id,
    };
    $text=match($locale){
        'en'=>'Application '.$id.' has an update. Sign in to view the details.',
        'ur'=>'درخواست '.$id.' میں تازہ کاری ہوئی ہے۔ تفصیلات دیکھنے کے لیے سائن ان کریں۔',
        default=>'فيه تحديث على طلب روما للأعمال رقم '.$id.'. سجّل الدخول للاطلاع على التفاصيل.',
    };
    return [$subject,$text.PHP_EOL.$link,$locale];
}
