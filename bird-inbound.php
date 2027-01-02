<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
if(($_SERVER['REQUEST_METHOD']??'')!=='POST'){http_response_code(405);exit;}
require __DIR__.'/wholesale-inbox.php';
try {
    $raw=file_get_contents('php://input',false,null,0,524289);
    if(!$raw||strlen($raw)>524288){http_response_code(413);exit;}
    $config=json_decode(file_get_contents(inquiryPath().'/config.json'),true,8,JSON_THROW_ON_ERROR);
    if(empty($config['signing'])||!inquiryAuth($raw,$config['signing'],$_SERVER)){http_response_code(403);exit;}
    $event=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    if(($event['workspaceId']??$config['workspace'])===$config['workspace']){
        $accepted=wholesaleMessage($event,$config['channel']);
        if($accepted)inquirySave($accepted);
    }
    http_response_code(204);
} catch(Throwable $error){http_response_code(503);}
