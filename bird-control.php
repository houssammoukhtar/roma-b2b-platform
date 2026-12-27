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
        'test_id'=>$approval['test_id']??null,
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
    $mode=$input['mode']??null;
    requireThat(in_array($mode,['save','enable','pause'],true),'invalid_input',422);
    $target=[];
    if($mode==='save'){
        $login=strtolower(b2bValue($input['email']??'',200,true));
        $phone=romaBirdPhone(b2bValue($input['phone']??'',40,true));
        requireThat($phone!==null,'invalid_input',422);
        $userId=transaction(function($db)use($login){
            foreach($db['users']??[] as $person){
                if($person['role']==='admin'&&$person['status']==='approved'
                    &&in_array($login,[strtolower($person['email']??''),strtolower($person['username']??'')],true))return $person['id'];
            }
            throw new AppError('approval_user_required',422);
        },false);
        $target=['email'=>$login,'phone'=>$phone,'user_id'=>$userId,'enabled_at'=>null];
    }
    $settings=romaUpdateBirdSettings(function(array $settings)use($mode,$target){
        $route=$settings['workflow']['whatsapp']??[];
        $current=$route['approval_alert']??[];
        if($mode==='enable'){
            requireThat(romaBirdConnection($settings)!==null,'bird_channel_unavailable',409);
            foreach(['ar','en','ur'] as $locale){
                requireThat(romaBirdTemplate($route,'staff',$locale,[])!==null,'bird_channel_unavailable',409);
            }
            requireThat(!empty($current['test_id']),'approval_test_required',409);
            $current['enabled_at']??=gmdate(DATE_ATOM);
        }elseif($mode==='pause'){
            $current['enabled_at']=null;
        }elseif(($current['user_id']??null)!==$target['user_id']||($current['phone']??null)!==$target['phone']){
            $current=$target;
        }
        $settings['workflow']['whatsapp']['approval_alert']=$current;
        return $settings;
    });
    transaction(function(&$db)use($actor,$mode){
        audit($db,$actor['id'],'bird_approval_alert_updated',['mode'=>$mode]);
    });
    return romaDeliveryStatus($settings);
}

function romaTestApprovalAlert(array $input=[]):array
{
    $actor=transaction(function(&$db){
        $actor=auth($db,['admin']);
        b2bRateLimit($db,'approval_alert_test',3);
        return $actor;
    });
    $settings=romaIntegrationSettings();
    $route=$settings['workflow']['whatsapp']??[];
    $target=$route['approval_alert']??[];
    $login=strtolower(b2bValue($input['test_login']??'',200));
    if($login!==''){
        $target=transaction(function($db)use($login){
            foreach($db['users'] as $user){
                if(in_array($user['role']??'',['admin','rep','staff'],true)&&($user['status']??'')==='approved'
                    &&in_array($login,[strtolower($user['username']??''),strtolower($user['email']??'')],true)){
                    return ['user_id'=>$user['id'],'phone'=>$user['phone']??''];
                }
            }
            throw new AppError('staff_user_not_found',404);
        },false);
    }
    $phone=romaBirdPhone($target['phone']??'');
    requireThat($phone!==null,'approval_recipient_required',409);
    $connection=romaBirdConnection($settings);
    requireThat($connection!==null,'bird_channel_unavailable',409);
    $id=uid('B2BA');
    $template=romaBirdNotice(['event'=>'approval_test','application'=>$id,'locale'=>'ar'],$route);
    requireThat($template!==null,'bird_channel_unavailable',409);
    transaction(function(&$db)use($id,$target,$actor,$login){
        $approver=$db['users'][$target['user_id']??'']??null;
        requireThat(($approver['status']??'')==='approved'&&in_array($approver['role']??'',
            $login===''?['admin']:['admin','rep','staff'],true),'approval_user_required',422);
        $now=gmdate(DATE_ATOM);
        $db['b2b_applications'][$id]=[
            'id'=>$id,'user_id'=>'','account_type'=>'cash','status'=>'submitted','locale'=>'ar',
            'data'=>['legal'=>['company'=>'ROMA QA · اختبار رابط اعتماد واتساب'],'owner'=>['name'=>'اختبار روما','email'=>'']],
            'documents'=>[],'accounting'=>[],'history'=>[],'section_review'=>b2bNewSections('cash'),
            'created_at'=>$now,'updated_at'=>$now,'qa_tag'=>'bird_approval_test','approval_link_test'=>true,
            'approval_test_recipient'=>$target['user_id'],
        ];
        audit($db,$actor['id'],'bird_approval_alert_test_created',['application'=>$id]);
    });
    session_write_close();
    [$status,$reply]=romaIntegrationRequest($connection['url'],$connection['authorization'],
        romaBirdMessage($connection,$phone,uid('MSG'),$template));
    requireThat($status>=200&&$status<300&&!empty($reply['id']),'approval_test_send_failed',502);
    transaction(function(&$db)use($id,$reply){
        $db['b2b_applications'][$id]['approval_test_message']=$reply['id'];
    });
    if($login!=='')return ['ok'=>true,'test_id'=>$id,'delivery'=>'accepted'];
    $current=romaUpdateBirdSettings(function(array $current)use($id,$target){
        $saved=$current['workflow']['whatsapp']['approval_alert']??[];
        requireThat(($saved['user_id']??null)===$target['user_id']&&($saved['phone']??null)===$target['phone'],
            'approval_recipient_changed',409);
        $current['workflow']['whatsapp']['approval_alert']['test_id']=$id;
        return $current;
    });
    return romaDeliveryStatus($current);
}

function romaApprovalTestDelivery(string $id):array
{
    $message=transaction(function($db)use($id){
        auth($db,['admin']);
        $test=b2bRecord($db,$id);
        requireThat(!empty($test['approval_link_test'])&&!empty($test['approval_test_message']),'not_found',404);
        return $test['approval_test_message'];
    },false);
    $connection=romaBirdConnection(romaIntegrationSettings());
    requireThat($connection!==null,'bird_channel_unavailable',409);
    session_write_close();
    [$status,$result]=romaIntegrationRequest($connection['url'].'/'.rawurlencode($message),$connection['authorization']);
    requireThat($status===200&&is_string($result['status']??null),'approval_test_status_unavailable',502);
    return ['ok'=>true,'delivery'=>$result['status']];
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
