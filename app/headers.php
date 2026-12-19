<?php
declare(strict_types=1);
ini_set('display_errors','0');
header("Cache-Control: no-store, private");
header("X-Content-Type-Options: nosniff");
header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; form-action 'self'; base-uri 'none'");
header("Referrer-Policy: no-referrer");
header("X-Frame-Options: DENY");
$local=PHP_SAPI==='cli-server' && in_array($_SERVER['REMOTE_ADDR'],['127.0.0.1','::1'],true);
if(!$local && (!isset($_SERVER['HTTPS']) || $_SERVER['HTTPS']==='off' || !$_SERVER['HTTPS'])){
    http_response_code(403);exit("Ouvrez ce site en HTTPS.");
}
date_default_timezone_set('Europe/Zurich');
