<?php
declare(strict_types=1);

function romaBirdLoginEnabled(array $settings): bool
{
    $route = $settings['workflow']['whatsapp'] ?? [];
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

function romaBirdLoginStart(array $input): array
{
    $settings = romaIntegrationSettings();
    requireThat(romaBirdLoginEnabled($settings), 'otp_paused', 503);
    $identifier = strtolower(b2bValue($input['identifier'] ?? '',200,true));
    $password = b2bValue($input['password'] ?? '',72);
    $locale = b2bValue($input['locale'] ?? 'ar',2);
    $route = $settings['workflow']['whatsapp'];
    $connection = romaBirdConnection($settings);
    requireThat(empty($_SESSION['uid']), 'already_signed_in', 409);
    requireThat(($_SESSION['b2b_otp_requested_at'] ?? 0) <= time()-60, 'otp_wait', 429);
    $_SESSION['b2b_otp_requested_at'] = time();
    unset($_SESSION['b2b_otp']);
    $number = romaBirdPhone($identifier);
    $matches = transaction(function (&$db) use ($identifier,$number) {
        b2bRateLimit($db,'whatsapp_login',12);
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
    $eligible = $account!==null && !in_array($account['status'],['suspended','rejected'],true);
    $dummy = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
    $validPassword = $password!=='' && password_verify($password,$account['password'] ?? $dummy);
    if ($password!=='') requireThat($validPassword&&$eligible,'bad_credentials',401);
    if ($password==='' && (!$eligible||$phone===null||!romaBirdVerifiedPhone($account,$phone))) {
        return ['ok'=>true,'expires_in'=>300];
    }
    requireThat($phone!==null,'otp_phone_missing',422);
    $code = (string)random_int(100000,999999);
    $template = romaBirdTemplate($route,'otp',$locale,['otp'=>$code])
        ?? romaBirdTemplate($route,'otp','ar',['otp'=>$code]);
    requireThat($template!==null,'otp_paused',503);
    $request = romaBirdMessage($connection,$phone,'OTP-'.bin2hex(random_bytes(12)),$template);
    [$status,$reply] = romaIntegrationRequest($connection['url'],$connection['authorization'],$request);
    requireThat($status>=200&&$status<300&&!empty($reply['id']),'otp_delivery_unavailable',503);
    $secret = random_bytes(32);
    $_SESSION['b2b_otp'] = ['uid'=>$account['id'],'version'=>$account['auth_version']??1,
        'phone'=>$phone,'secret'=>bin2hex($secret),'code'=>hash_hmac('sha256',$code,$secret),
        'expires'=>time()+300,'remaining'=>5,'enroll'=>$validPassword];
    return ['ok'=>true,'expires_in'=>300];
}

function romaBirdLoginVerify(array $input): array
{
    requireThat(romaBirdLoginEnabled(romaIntegrationSettings()),'otp_paused',503);
    requireThat(empty($_SESSION['uid']),'already_signed_in',409);
    $challenge = $_SESSION['b2b_otp'] ?? null;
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
    $account = transaction(function (&$db) use ($challenge) {
        $account = $db['users'][$challenge['uid']] ?? null;
        requireThat($account&&$account['role']==='customer'
            && !in_array($account['status'],['suspended','rejected'],true)
            && ($account['auth_version']??1)===$challenge['version']
            && romaBirdPhone((string)($account['phone']??''))===$challenge['phone'],'bad_credentials',401);
        if (!empty($challenge['enroll'])) {
            $db['users'][$account['id']]['b2b_whatsapp_verified']=['phone'=>$challenge['phone'],
                'version'=>$challenge['version'],'verified_at'=>gmdate(DATE_ATOM)];
        }else requireThat(romaBirdVerifiedPhone($account,$challenge['phone']),'bad_credentials',401);
        audit($db,$account['id'],'whatsapp_login');
        return $account;
    });
    session_regenerate_id(true);
    $_SESSION['uid'] = $account['id'];
    $_SESSION['auth_version'] = $account['auth_version'] ?? 1;
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    $_SESSION['last_seen'] = time();
    return ['ok'=>true];
}
