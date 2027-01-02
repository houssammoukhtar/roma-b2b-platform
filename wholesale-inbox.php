<?php
declare(strict_types=1);
// This endpoint does not send or forward messages. Only explicitly tagged inbound leads
// belong to this private queue. No copies of general WhatsApp traffic are kept.
function inquiryPath():string {return dirname(__DIR__,2).'/.roma-integrations/wholesale';}
function inquiryStore():PDO {
    umask(0077);
    $pdo=new PDO('sqlite:'.inquiryPath().'/inbox.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $pdo->exec('PRAGMA busy_timeout=4000');
    $pdo->exec('CREATE TABLE IF NOT EXISTS incoming (id TEXT PRIMARY KEY, received INTEGER NOT NULL, phone TEXT NOT NULL, body TEXT NOT NULL, stage TEXT DEFAULT "new", changed INTEGER, staff TEXT)');
    return $pdo;
}
function inquiryAuth(string $raw,string $secret,array $h):bool {
    $ts=$h['HTTP_WEBHOOK_TIMESTAMP']??$h['HTTP_MESSAGEBIRD_REQUEST_TIMESTAMP']??'';
    if(!preg_match('/^[0-9]{10}$/D',$ts)||abs(time()-(int)$ts)>300)return false;
    if(isset($h['HTTP_WEBHOOK_ID'],$h['HTTP_WEBHOOK_SIGNATURE'])){
        $bytes=str_starts_with($secret,'whsec_')?base64_decode(substr($secret,6),true):$secret;
        if(!$bytes)return false;
        $expect='v1,'.base64_encode(hash_hmac('sha256',$h['HTTP_WEBHOOK_ID'].'.'.$ts.'.'.$raw,$bytes,true));
        foreach(explode(' ',$h['HTTP_WEBHOOK_SIGNATURE']) as $sig)if(hash_equals($expect,$sig))return true;
    }
    $given=base64_decode($h['HTTP_MESSAGEBIRD_SIGNATURE']??'',true);
    if(!is_string($given)||strlen($given)!==32)return false;
    foreach(['https://b2b.romagroup.com.sa/business/bird-inbound.php',''] as $endpoint){
        if(hash_equals(hash_hmac('sha256',$ts."\n".$endpoint."\n".hash('sha256',$raw,true),$secret,true),$given))return true;
    }
    return false;
}
function wholesaleMessage(array $e,string $channel):?array {
    $event=$e['event']??$e['type']??'';
    if(!in_array($event,['whatsapp.inbound','channels.whatsapp.inbound'],true))return null;
    $p=$e['payload']??$e['data']??[];
    $m=$p['message']??$p;
    if(($m['channelId']??$p['channelId']??'')!==$channel||!$channel||($m['direction']??'incoming')!=='incoming')return null;
    $id=$m['id']??'';
    $text=$m['body']['text']['text']??'';
    $sender=$m['sender']['contact']??[];
    $from=$sender['identifierValue']??$m['sender']['contacts'][0]['identifierValue']??'';
    if(!is_string($id)||!preg_match('/^[a-z0-9-]{10,100}$/iD',$id)||!is_string($text)||!is_string($from))return null;
    $text=trim($text);
    if(!preg_match('/^\+?[1-9]\d{7,14}$/D',$from)||strlen($text)>16384)return null;
    // Exact source markers only. The earlier site templates are accepted for cached tabs.
    $matched=preg_match('/^\[ROMA-B2B(?:-TRADE)?\](?:\s|$)/D',$text);
    foreach(['السلام عليكم، أتواصل معكم من منصة روما لقطاع الأعمال (B2B).','Hello, I’m contacting you from Roma Business (B2B)', 'السلام علیکم، میں روما بزنس (B2B) کے ذریعے', 'Bonjour, je vous contacte depuis Roma Pro (B2B).', 'Hallo, ich komme über Roma Business (B2B).','Hallo, ich interessiere mich für die Belieferung über Roma Business (B2B).','Hola, les escribo desde Roma Empresas (B2B)'] as $intro)
        if(str_starts_with($text,$intro))$matched=true;
    if(!$matched)return null;
    return [hash('sha256',$channel.'|'.$id),time(),'+'.ltrim($from,'+'),$text];
}
function inquirySave(array $row):void {
    $s=inquiryStore()->prepare('INSERT OR IGNORE INTO incoming(id,received,phone,body) VALUES (?,?,?,?)');
    $s->execute($row);
}
function inquiryAccess(array $user):bool {
    return ($user['role']??'')==='admin' && ($user['status']??'')==='approved'
        && in_array($user['b2b_approval_scope']??'owner',['owner','domestic'],true);
}
function inquiryList(array $db):array {
    $actor=auth($db,['admin']);requireThat(inquiryAccess($actor),'forbidden',403);
    $data=inquiryStore();
    $rows=$data->query("SELECT id,received,phone,body,stage FROM incoming ORDER BY CASE stage WHEN 'new' THEN 0 WHEN 'working' THEN 1 ELSE 2 END,received DESC LIMIT 100")->fetchAll(PDO::FETCH_ASSOC);
    return ['ok'=>true,'entries'=>$rows,'open'=>(int)$data->query("SELECT COUNT(*) FROM incoming WHERE stage!='done'")->fetchColumn()];
}
function inquiryUpdate(array $db,array $payload):array {
    $actor=auth($db,['admin']);requireThat(inquiryAccess($actor),'forbidden',403);
    $stage=$payload['stage']??'';$id=$payload['id']??'';
    requireThat(is_string($id)&&preg_match('/^[a-f0-9]{64}$/D',$id)&&in_array($stage,['new','working','done'],true),'invalid_input',422);
    $stmt=inquiryStore()->prepare('UPDATE incoming SET stage=?, changed=?,staff=? WHERE id=?');
    $stmt->execute([$stage,time(),$actor['id'],$id]);
    requireThat($stmt->rowCount()===1,'not_found',404);
    return ['ok'=>true];
}
