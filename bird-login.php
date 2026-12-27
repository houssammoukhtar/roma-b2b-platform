<?php
declare(strict_types=1);

function romaBirdLoginEnabled(array $settings,string $channel='whatsapp'): bool
{
    $route = $settings['workflow'][$channel] ?? [];
    if($channel==='email'){
        return empty($route['suspended']) && ($route['login_enabled']??false)===true && !empty($route['verified_at'])
            && romaBirdEmailConnection($settings)!==null;
    }
    return ($route['login_enabled'] ?? false) === true
        && romaBirdConnection($settings) !== null
        && romaBirdTemplate($route, 'otp', 'ar', ['otp'=>'']) !== null;
}

function romaBirdVerifiedPhone(array $account, string $phone): bool
{
    $verification = $account['b2b_whatsapp_verified'] ?? [];
    return ($verification['phone']??null)===$phone
        && ($verification['version']??null)===($account['auth_version']??1);
}

function romaBirdVerifiedEmail(array $account,string $email):bool
{
    $verification=$account['b2b_email_verified']??[];
    return ($verification['email']??null)===$email
        &&($verification['version']??null)===($account['auth_version']??1);
}

function romaBirdSendWhatsappCode(array $settings,string $destination,string $code,string $locale):bool
{
    $route=$settings['workflow']['whatsapp'];
    $connection=romaBirdConnection($settings);
    $template=romaBirdTemplate($route,'otp',$locale,['otp'=>$code])??romaBirdTemplate($route,'otp','ar',['otp'=>$code]);
    if($connection===null||$template===null)return false;
    [$status,$reply]=romaIntegrationRequest($connection['url'],$connection['authorization'],
        romaBirdMessage($connection,$destination,'OTP-'.bin2hex(random_bytes(12)),$template));
    return $status>=200&&$status<300&&!empty($reply['id']);
}

function romaBirdRecoveryPhone(array $account):?string
{
    $phone=romaBirdPhone((string)($account['phone']??''));
    if($phone===null)return null;
    if(($account['role']??null)==='customer'){
        if(in_array($account['status']??null,['rejected','suspended',null],true))return null;
        if(romaBirdVerifiedPhone($account,$phone))return $phone;
    }elseif(!in_array($account['role']??null,['admin','rep','staff'],true)||($account['status']??null)!=='approved'){
        return null;
    }
    return ($account['b2b_recovery_phone']??null)===$phone?$phone:null;
}

function romaBirdRecoveryStart(array $input):void
{
    requireThat(empty($_SESSION['uid']),'already_signed_in',409);
    $settings=romaIntegrationSettings();
    requireThat(romaBirdLoginEnabled($settings),'otp_paused',503);
    $identifier=strtolower(b2bValue($input['identifier']??'',200,true));
    $locale=b2bValue($input['locale']??'ar',2);
    $audience=$input['audience']??null;
    requireThat(in_array($audience,[null,'customer','staff'],true),'invalid_input',422);
    $number=romaBirdPhone($identifier);
    if($number===null&&preg_match('/^01[0125]\d{8}$/D',$identifier))$number='+20'.substr($identifier,1);
    requireThat($number!==null||filter_var($identifier,FILTER_VALIDATE_EMAIL)!==false,'invalid_identifier',422);
    requireThat(($_SESSION['b2b_otp_requested_at']??0)<=time()-60,'otp_wait',429);
    $_SESSION['b2b_otp_requested_at']=time();
    unset($_SESSION['b2b_recovery']);
    [$account,$destination]=transaction(function(&$db)use($identifier,$number,$audience){
        b2bRateLimit($db,'bird_recovery',12);
        $matches=array_filter($db['users']??[],static fn($user)=>$number!==null
            ? romaBirdPhone((string)($user['phone']??''))===$number
            : strtolower((string)($user['email']??''))===$identifier);
        if(count($matches)!==1)return [null,null];
        $account=reset($matches);
        if($audience!==null&&($audience==='customer')!==($account['role']==='customer'))return [null,null];
        $phone=romaBirdRecoveryPhone($account);
        if($phone===null)return [null,null];
        // A number shared by multiple accounts cannot prove who owns an individual account.
        $owners=array_filter($db['users'],static fn($user)=>romaBirdPhone((string)($user['phone']??''))===$phone);
        if(count($owners)!==1)return [null,null];
        $bucket='b2b-recovery-phone-'.hash('sha256',$phone);
        $now=time();
        $attempts=$db['attempts'][$bucket]??['start'=>$now,'count'=>0];
        if($now-$attempts['start']>=900)$attempts=['start'=>$now,'count'=>0];
        if($attempts['count']>=3)return [null,null];
        $attempts['count']++;
        $db['attempts'][$bucket]=$attempts;
        return [$account,$phone];
    });
    if($account!==null){
        $code=(string)random_int(100000,999999);
        $secret=random_bytes(32);
        $_SESSION['b2b_recovery']=['uid'=>$account['id'],'version'=>$account['auth_version']??1,
            'phone'=>$destination,'secret'=>bin2hex($secret),'code'=>hash_hmac('sha256',$code,$secret),
            'expires'=>time()+300,'remaining'=>5];
    }
    session_write_close();
    echo json_encode(['ok'=>true,'expires_in'=>300],JSON_THROW_ON_ERROR);
    if(function_exists('litespeed_finish_request'))litespeed_finish_request();
    elseif(function_exists('fastcgi_finish_request'))fastcgi_finish_request();
    if($account!==null){
        try {
            if(!romaBirdSendWhatsappCode($settings,$destination,$code,$locale))error_log('Roma B2B recovery: WhatsApp delivery request failed');
        }catch(Throwable){
            error_log('Roma B2B recovery: WhatsApp delivery request failed');
        }
    }
}

function romaBirdRecoveryFinish(array $input):array
{
    requireThat(empty($_SESSION['uid']),'already_signed_in',409);
    requireThat(romaBirdLoginEnabled(romaIntegrationSettings()),'otp_paused',503);
    $challenge=$_SESSION['b2b_recovery']??null;
    if(!is_array($challenge)||$challenge['expires']<=time()||$challenge['remaining']<=0){
        unset($_SESSION['b2b_recovery']);
        throw new AppError('otp_expired',409);
    }
    $password=b2bValue($input['password']??'',72);
    requireThat(strlen($password)>=12&&strlen($password)<=72&&$password===($input['password']??null)
        &&!str_contains($password,"\0"),'invalid_password',422);
    requireThat($password===($input['confirmation']??null),'password_mismatch',422);
    $_SESSION['b2b_recovery']['remaining']--;
    $code=b2bValue($input['code']??'',6);
    requireThat(preg_match('/^\d{6}$/D',$code)===1&&hash_equals(
        $challenge['code'],hash_hmac('sha256',$code,hex2bin($challenge['secret']))
    ),'otp_invalid',422);
    $hash=password_hash($password,PASSWORD_DEFAULT);
    transaction(function(&$db)use($challenge,$hash){
        $account=$db['users'][$challenge['uid']]??null;
        requireThat($account&&($account['auth_version']??1)===$challenge['version']
            &&romaBirdRecoveryPhone($account)===$challenge['phone'],'otp_expired',409);
        $updated=&$db['users'][$account['id']];
        $updated['password']=$hash;
        $updated['auth_version']=$challenge['version']+1;
        $updated['b2b_whatsapp_verified']=['phone'=>$challenge['phone'],'version'=>$updated['auth_version'],
            'verified_at'=>gmdate(DATE_ATOM)];
        audit($db,$account['id'],'whatsapp_password_reset');
    });
    unset($_SESSION['b2b_recovery'],$_SESSION['b2b_otp']);
    session_regenerate_id(true);
    $_SESSION['csrf']=bin2hex(random_bytes(24));
    return ['ok'=>true,'csrf'=>$_SESSION['csrf']];
}

function romaBirdLoginStart(array $input): array
{
    $settings = romaIntegrationSettings();
    $channel=$input['channel']??'whatsapp';
    requireThat(in_array($channel,['whatsapp','email'],true),'invalid_input',422);
    requireThat(romaBirdLoginEnabled($settings,$channel), 'otp_paused', 503);
    $identifier = strtolower(b2bValue($input['identifier'] ?? '',200,true));
    $password = b2bValue($input['password'] ?? '',72);
    $locale = b2bValue($input['locale'] ?? 'ar',2);
    requireThat(empty($_SESSION['uid']), 'already_signed_in', 409);
    requireThat(($_SESSION['b2b_otp_requested_at'] ?? 0) <= time()-60, 'otp_wait', 429);
    $_SESSION['b2b_otp_requested_at'] = time();
    unset($_SESSION['b2b_otp']);
    $number = romaBirdPhone($identifier);
    $matches = transaction(function (&$db) use ($identifier,$number) {
        b2bRateLimit($db,'bird_login',12);
        $matched = array_values(array_filter($db['users'] ?? [],static function ($u) use ($identifier,$number) {
            if (($u['role'] ?? '') !== 'customer') return false;
            if ($number !== null) return romaBirdPhone((string)($u['phone']??'')) === $number;
            return strtolower((string)($u['email']??'')) === $identifier;
        }));
        $bucket = 'b2b-otp-account-'.hash('sha256',count($matched)===1 ? $matched[0]['id'] : $identifier);
        $now = time();
        $attempts = $db['attempts'][$bucket] ?? ['start'=>$now,'count'=>0];
        if ($now-$attempts['start']>900) $attempts=['start'=>$now,'count'=>0];
        if ($attempts['count']>=5) return null;
        $attempts['count']++;
        $db['attempts'][$bucket] = $attempts;
        return $matched;
    });
    requireThat($matches!==null,'rate_limited',429);
    $account = count($matches) === 1 ? $matches[0] : null;
    $phone = romaBirdPhone((string)($account['phone'] ?? ''));
    $email = strtolower((string)($account['email']??''));
    $destination=$channel==='email'?(filter_var($email,FILTER_VALIDATE_EMAIL)?$email:null):$phone;
    $bound=$account!==null&&$destination!==null
        &&($channel==='email'?romaBirdVerifiedEmail($account,$destination):romaBirdVerifiedPhone($account,$destination));
    $eligible = $account!==null && !in_array($account['status'],['suspended','rejected'],true);
    $dummy = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
    $validPassword = $password!=='' && password_verify($password,$account['password'] ?? $dummy);
    if ($password!=='') requireThat($validPassword&&$eligible,'bad_credentials',401);
    if ($password==='' && (!$eligible||!$bound)) {
        return ['ok'=>true,'expires_in'=>300];
    }
    requireThat($destination!==null,$channel==='email'?'otp_email_missing':'otp_phone_missing',422);
    $code = (string)random_int(100000,999999);
    if($channel==='email'){
        $connection=romaBirdEmailConnection($settings);
        [$subject,$text]=romaBirdEmailOtpCopy($code,$locale);
        [$status,$reply]=romaIntegrationRequest($connection['url'],$connection['authorization'],
            romaBirdEmailMessage($connection,$destination,'OTP-'.bin2hex(random_bytes(12)),$subject,$text,$locale));
        $sent=$status>=200&&$status<300&&!empty($reply['id']);
    }else{
        $sent=romaBirdSendWhatsappCode($settings,$destination,$code,$locale);
    }
    requireThat($sent,'otp_delivery_unavailable',503);
    $secret = random_bytes(32);
    $_SESSION['b2b_otp'] = ['uid'=>$account['id'],'version'=>$account['auth_version']??1,
        'destination'=>$destination,'channel'=>$channel,'secret'=>bin2hex($secret),'code'=>hash_hmac('sha256',$code,$secret),
        'expires'=>time()+300,'remaining'=>5,'enroll'=>$validPassword];
    return ['ok'=>true,'expires_in'=>300];
}

function romaBirdLoginVerify(array $input): array
{
    requireThat(empty($_SESSION['uid']),'already_signed_in',409);
    $challenge = $_SESSION['b2b_otp'] ?? null;
    $channel=$challenge['channel']??($input['channel']??'whatsapp');
    requireThat(in_array($channel,['whatsapp','email'],true)
        &&romaBirdLoginEnabled(romaIntegrationSettings(),$channel),'otp_paused',503);
    if (!is_array($challenge)||$challenge['expires']<=time()||$challenge['remaining']<=0) {
        unset($_SESSION['b2b_otp']);
        throw new AppError('otp_expired',409);
    }
    $code = b2bValue($input['code'] ?? '',6);
    $_SESSION['b2b_otp']['remaining']--;
    requireThat(preg_match('/^\d{6}$/D',$code)===1 && hash_equals(
        $challenge['code'],hash_hmac('sha256',$code,hex2bin($challenge['secret']))
    ),'otp_invalid',422);
    unset($_SESSION['b2b_otp']);
    $account = transaction(function (&$db) use ($challenge,$channel) {
        $account = $db['users'][$challenge['uid']] ?? null;
        $destination=$challenge['destination']??$challenge['phone']??null;
        $current=$channel==='email'?strtolower((string)($account['email']??'')):romaBirdPhone((string)($account['phone']??''));
        requireThat($account&&$account['role']==='customer'
            && !in_array($account['status'],['suspended','rejected'],true)
            && ($account['auth_version']??1)===$challenge['version']
            &&$current===$destination,'bad_credentials',401);
        if (!empty($challenge['enroll'])) {
            $key=$channel==='email'?'b2b_email_verified':'b2b_whatsapp_verified';
            $field=$channel==='email'?'email':'phone';
            $db['users'][$account['id']][$key]=[$field=>$destination,'version'=>$challenge['version'],'verified_at'=>gmdate(DATE_ATOM)];
        }else requireThat($channel==='email'?romaBirdVerifiedEmail($account,$destination):romaBirdVerifiedPhone($account,$destination),'bad_credentials',401);
        audit($db,$account['id'],$channel.'_login');
        return $account;
    });
    session_regenerate_id(true);
    $_SESSION['uid'] = $account['id'];
    $_SESSION['auth_version'] = $account['auth_version'] ?? 1;
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    $_SESSION['last_seen'] = time();
    return ['ok'=>true];
}
