<?php
declare(strict_types=1);

function romaDeliveryStatus(array $settings):array
{
    $workflow=$settings['workflow']??[];
    $status=[];
    foreach(['whatsapp','email'] as $channel){
        $route=$workflow[$channel]??[];
        $status[$channel]=[
            'notifications'=>empty($route['suspended'])&&($route['enabled']??false)===true,
            'login'=>empty($route['suspended'])&&($route['login_enabled']??false)===true,
            'configured'=>($channel==='email'?romaBirdEmailConnection($settings):romaBirdConnection($settings))!==null,
            'verified_at'=>$channel==='email'?($route['verified_at']??null):null,
        ];
    }
    $approval=$workflow['whatsapp']['approval_alert']??[];
    return ['ok'=>true,'channels'=>$status,'approval_alert'=>[
        'enabled'=>romaApprovalAlertStart($workflow['whatsapp']??[])!==null,
        'email'=>$approval['email']??'','phone'=>$approval['phone']??'',
    ]];
}

function romaChangeDelivery(array $input):array
{
    $actor=transaction(fn($db)=>auth($db,['admin']),false);
    $channel=$input['channel']??null;
    $feature=$input['feature']??null;
    $enabled=$input['enabled']??null;
    requireThat(in_array($channel,['whatsapp','email'],true)&&in_array($feature,['notifications','login'],true)&&is_bool($enabled),'invalid_input',422);
    $settings=romaUpdateBirdSettings(function(array $settings)use($channel,$feature,$enabled){
        requireThat(isset($settings['providers']['bird']),'settings_unavailable',503);
        $route=$settings['workflow'][$channel]??[];
        $key=$feature==='login'?'login_enabled':'enabled';
        if($enabled){
            if($channel==='email'){
                requireThat(empty($route['suspended']),'email_suspended',409);
                requireThat(romaBirdEmailReady($settings),'email_domain_pending',409);
                $route['verified_at']=gmdate(DATE_ATOM);
            }else{
                requireThat(romaBirdConnection($settings)!==null
                    &&romaBirdTemplate($route,$feature==='login'?'otp':'status','ar',[])!==null,'bird_channel_unavailable',409);
            }
        }
        if($feature==='notifications'&&($route[$key]??false)!==$enabled){
            $route['enabled_at']=$enabled?gmdate(DATE_ATOM):null;
        }
        $route[$key]=$enabled;
        $settings['workflow'][$channel]=$route;
        return $settings;
    });
    transaction(function(&$db)use($actor,$channel,$feature,$enabled){
        audit($db,$actor['id'],'bird_delivery_updated',['channel'=>$channel,'feature'=>$feature,'enabled'=>$enabled]);
    });
    return romaDeliveryStatus($settings);
}

function romaChangeApprovalAlert(array $input):array
{
    $actor=transaction(fn($db)=>auth($db,['admin']),false);
    $enabled=$input['enabled']??null;
    requireThat(is_bool($enabled),'invalid_input',422);
    $target=[];
    if($enabled){
        $email=b2bContactEmail($input['email']??'',true);
        $phone=romaBirdPhone(b2bValue($input['phone']??'',40,true));
        requireThat($phone!==null,'invalid_input',422);
        $userId=transaction(function($db)use($email){
            foreach($db['users']??[] as $person){
                if($person['role']==='admin'&&$person['status']==='approved'
                    &&strtolower($person['email']??'')===$email)return $person['id'];
            }
            throw new AppError('approval_user_required',422);
        },false);
        $target=['email'=>$email,'phone'=>$phone,'user_id'=>$userId,'enabled_at'=>gmdate(DATE_ATOM)];
    }
    $settings=romaUpdateBirdSettings(function(array $settings)use($enabled,$target){
        if($enabled){
            requireThat(romaBirdConnection($settings)!==null,'bird_channel_unavailable',409);
            $route=$settings['workflow']['whatsapp']??[];
            foreach(['ar','en','ur'] as $locale){
                requireThat(romaBirdTemplate($route,'staff',$locale,[])!==null,'bird_channel_unavailable',409);
            }
        }
        $current=$settings['workflow']['whatsapp']['approval_alert']??[];
        if(!$enabled)$target=array_replace($current,['enabled_at'=>null]);
        elseif(($current['user_id']??null)===$target['user_id']&&($current['phone']??null)===$target['phone']
            &&!empty($current['enabled_at']))$target['enabled_at']=$current['enabled_at'];
        $settings['workflow']['whatsapp']['approval_alert']=$target;
        return $settings;
    });
    transaction(function(&$db)use($actor,$enabled){
        audit($db,$actor['id'],'bird_approval_alert_updated',['enabled'=>$enabled]);
    });
    return romaDeliveryStatus($settings);
}

function romaUpdateBirdSettings(callable $change):array
{
    $directory=dirname(__DIR__,2).'/.roma-integrations';
    $lock=fopen($directory.'/lock','c+');
    if(!$lock)throw new AppError('settings_unavailable',503);
    try{
        requireThat(flock($lock,LOCK_EX),'settings_unavailable',503);
        $settings=$change(romaIntegrationSettings());
        $tmp=tempnam($directory,'delivery-');
        requireThat(is_string($tmp),'settings_unavailable',503);
        try{
            $json=json_encode($settings,JSON_THROW_ON_ERROR|JSON_PRETTY_PRINT);
            requireThat(chmod($tmp,0600)&&file_put_contents($tmp,$json)===strlen($json)&&rename($tmp,$directory.'/settings.json'),'settings_unavailable',503);
        }finally{
            if(is_file($tmp))unlink($tmp);
        }
    }finally{
        flock($lock,LOCK_UN);
        fclose($lock);
    }
    return $settings;
}
