<?php
declare(strict_types=1);

function romaDeliveryStatus(array $settings):array
{
    $workflow=$settings['workflow']??[];
    $status=[];
    foreach(['whatsapp','email'] as $channel){
        $route=$workflow[$channel]??[];
        $status[$channel]=[
            'notifications'=>($route['enabled']??false)===true,
            'login'=>($route['login_enabled']??false)===true,
            'configured'=>($channel==='email'?romaBirdEmailConnection($settings):romaBirdConnection($settings))!==null,
            'verified_at'=>$channel==='email'?($route['verified_at']??null):null,
        ];
    }
    return ['ok'=>true,'channels'=>$status];
}

function romaChangeDelivery(array $input):array
{
    $actor=transaction(fn($db)=>auth($db,['admin']),false);
    $channel=$input['channel']??null;
    $feature=$input['feature']??null;
    $enabled=$input['enabled']??null;
    requireThat(in_array($channel,['whatsapp','email'],true)&&in_array($feature,['notifications','login'],true)&&is_bool($enabled),'invalid_input',422);
    $directory=dirname(__DIR__,2).'/.roma-integrations';
    $lock=fopen($directory.'/lock','c+');
    if(!$lock||!flock($lock,LOCK_EX))throw new AppError('settings_unavailable',503);
    try{
        $settings=romaIntegrationSettings();
        requireThat(isset($settings['providers']['bird']),'settings_unavailable',503);
        $route=$settings['workflow'][$channel]??[];
        $key=$feature==='login'?'login_enabled':'enabled';
        if($enabled){
            if($channel==='email'){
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
        $tmp=tempnam($directory,'delivery-');
        requireThat(is_string($tmp),'settings_unavailable',503);
        try{
            chmod($tmp,0600);
            $json=json_encode($settings,JSON_THROW_ON_ERROR|JSON_PRETTY_PRINT);
            requireThat(file_put_contents($tmp,$json)===strlen($json)&&rename($tmp,$directory.'/settings.json'),'settings_unavailable',503);
        }finally{
            if(is_file($tmp))unlink($tmp);
        }
    }finally{
        flock($lock,LOCK_UN);
        fclose($lock);
    }
    transaction(function(&$db)use($actor,$channel,$feature,$enabled){
        audit($db,$actor['id'],'bird_delivery_updated',['channel'=>$channel,'feature'=>$feature,'enabled'=>$enabled]);
    });
    return romaDeliveryStatus($settings);
}
