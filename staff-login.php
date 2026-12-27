<?php
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, private');
$page=file_get_contents(__DIR__.'/login.html');
echo str_replace(['دخول حساب الأعمال','roma-login-page"'],['دخول الموظفين','roma-login-page" data-login-audience="staff"'],$page);
