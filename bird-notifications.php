<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require dirname(__DIR__) . '/app/core.php';
require __DIR__ . '/integration-runtime.php';
require __DIR__ . '/bird-routing.php';
require __DIR__ . '/bird-email.php';

function romaEmailNotificationMessage(array $notice,array $connection): ?array
{
    $recipient=(string)($notice['recipient']??'');
    $copy=romaBirdEmailNotice($notice);
    if(!filter_var($recipient,FILTER_VALIDATE_EMAIL)||!$copy)return null;
    [$subject,$text,$locale]=$copy;
    return romaBirdEmailMessage($connection,$recipient,$notice['id'],$subject,$text,$locale);
}

function romaPendingNotifications(string $channel,?int $enabledAt,?int $approvalStart=null,array $target=[]): array
{
    return transaction(function($db)use($channel,$enabledAt,$approvalStart,$target){
        $eligible=[];
        $approver=$db['users'][$target['user_id']??'']??null;
        foreach($db['b2b_notifications']??[] as $notice){
            if (!empty($db['users'][$notice['staff_id']??'']['b2b_platform_only'])) continue;
            $approval=($notice['event']??'')==='new_approval';
            $since=$approval?$approvalStart:$enabledAt;
            if($since===null||($approval&&$channel!=='whatsapp')||!romaNotificationEligible($db,$notice,$channel,$since))continue;
            if($approval&&(($approver['role']??'')!=='admin'||($approver['status']??'')!=='approved'
                ||($target['phone']??null)!==($notice['phone']??null)
                ||(isset($notice['staff_id'])?$notice['staff_id']!==$approver['id']
                    :strcasecmp($approver['email']??'',$notice['recipient']??'')!==0)))continue;
            $status=$notice[$channel]['status']??'queued';
            if($status==='template_required'&&strtotime($notice[$channel]['updated_at']??'')>time()-900)continue;
            if(!in_array($status,['queued','template_required','accepted','sent','sending_accepted','processing'],true))continue;
            $eligible[]=$notice;
            if(count($eligible)>=100)break;
        }
        return $eligible;
    },false);
}

function romaUpdateDelivery(string $channel,string $id,string $current,array $result):bool
{
    return transaction(function(&$db)use($channel,$id,$current,$result){
        foreach($db['b2b_notifications']??[] as $index=>$entry){
            if($entry['id']!==$id||($entry[$channel]['status']??'queued')!==$current)continue;
            $entry[$channel]=$result+['updated_at'=>gmdate(DATE_ATOM)];
            $db['b2b_notifications'][$index]=$entry;
            return true;
        }
        return false;
    });
}

$settings=romaIntegrationSettings();
$routes=$settings['workflow']??[];
$connections=['whatsapp'=>romaBirdConnection($settings),'email'=>romaBirdEmailConnection($settings)];
if(($argv[1]??'')==='--check'){
    foreach($connections as $channel=>$connection){
        $route=$routes[$channel]??[];
        echo $channel.'='.($connection?'configured':'missing').' delivery='.(romaNotificationStart($route)!==null?'enabled':'paused')
            .' otp='.(($route['login_enabled']??false)===true?'enabled':'paused').PHP_EOL;
    }
    echo 'approval_alert='.(romaApprovalAlertStart($routes['whatsapp']??[])!==null?'enabled':'paused').PHP_EOL;
    foreach(['status','terms','staff','otp'] as $kind){
        echo $kind.'='.implode(',',$routes['whatsapp']['templates'][$kind]['approved_locales']??[]).PHP_EOL;
    }
    exit($connections['whatsapp']||$connections['email']?0:2);
}
foreach($connections as $channel=>$connection){
    $route=$routes[$channel]??[];
    $enabledAt=romaNotificationStart($route);
    $approvalStart=$channel==='whatsapp'?romaApprovalAlertStart($route):null;
    if(!$connection||!empty($route['suspended'])||($enabledAt===null&&$approvalStart===null))continue;
    if($channel==='email'&&!romaBirdEmailReady($settings))continue;
    foreach(romaPendingNotifications($channel,$enabledAt,$approvalStart,$route['approval_alert']??[]) as $notice){
        $id=$notice['id'];
        $current=$notice[$channel]['status']??'queued';
        $remoteId=$notice[$channel]['provider_id']??'';
        $code=null;
        if(in_array($current,['accepted','sent','sending_accepted','processing'],true)){
            if($remoteId==='')continue;
            [$http,$result]=romaIntegrationRequest($connection['url'].'/'.rawurlencode($remoteId),$connection['authorization']);
            if($http!==200||!isset($result['status']))continue;
            $next=$result['status'];
            $code=$result['failure']['code']??null;
        }else{
            if($channel==='whatsapp'){
                $recipient=romaBirdPhone((string)($notice['phone']??''));
                $template=romaBirdNotice($notice,$route);
                $payload=$recipient&&$template?romaBirdMessage($connection,$recipient,$id,$template):null;
                $missing=$recipient===null?'invalid_phone':'template_required';
            }else{
                $payload=romaEmailNotificationMessage($notice,$connection);
                $missing='invalid_email';
            }
            if(!$payload)$next=$missing;
            else{
                if(!romaUpdateDelivery($channel,$id,$current,['status'=>'sending']))continue;
                $current='sending';
                try{
                    [$http,$result]=romaIntegrationRequest($connection['url'],$connection['authorization'],$payload);
                    $remoteId=$result['id']??'';
                    $next=$remoteId!==''&&$http>=200&&$http<300?'accepted':($http===0?'delivery_unknown':'send_failed');
                    $code=$http;
                }catch(Throwable){$next='delivery_unknown';}
            }
        }
        romaUpdateDelivery($channel,$id,$current,['status'=>$next,'provider_id'=>$remoteId,'code'=>$code]);
        echo $channel.' '.$id.' '.$next.PHP_EOL;
    }
}
