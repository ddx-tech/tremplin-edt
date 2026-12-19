<?php
declare(strict_types=1);
const STATUS=['À préparer','Envoyée','Relancée','Entretien','Acceptée','Refusée','Retirée'];
const TYPES=['Apprentissage','Stage','Emploi'];
const ACTIONS=['','Préparer le dossier','Envoyer le dossier','Relancer','Entretien','Remercier','Confirmer','Faire le bilan','Autre'];
const DOCS=['CV','Lettre de motivation','Bulletins','Certificats de stage'];
function uid():string {return bin2hex(random_bytes(16));}
function js($value):string {return json_encode($value,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);}
function send(array $result=[],int $code=200):never {
    global $db;
    if(isset($db)&&$db->inTransaction()){
        if($code>=400)$db->rollBack();else $db->commit();
    }
    http_response_code($code);
    echo js($result+['csrf'=>$_SESSION['csrf']??'']);exit;
}
function fail(string $msg='Accès refusé.',int $code=403):never {send(['error'=>$msg],$code);}
function check(bool $ok,string $msg='Données non valides.'):void {if(!$ok)fail($msg,422);}
function q(string $sql,array $args=[]):PDOStatement {
    global $db;$stmt=$db->prepare($sql);$stmt->execute($args);return $stmt;
}
function one(string $sql,array $args=[]):array {return q($sql,$args)->fetch()?:[];}
function textval($s,int $n=150,bool $required=false):string {
    check(is_string($s)&&strlen($s)<=4*$n&&preg_match('//u',$s)===1&&!str_contains($s,"\0"));
    $s=trim($s);check(preg_match_all('/./us',$s)<=$n&&(!$required||$s!==''),'Champ vide ou trop long.');
    return $s;
}
function mailval($s):string {
    $s=strtolower(textval($s,190,true));check((bool)filter_var($s,FILTER_VALIDATE_EMAIL),'Adresse e-mail non valide.');return $s;
}
function passwordFor($s):string {
    check(is_string($s)&&strlen($s)<=72&&preg_match_all('/./us',$s)>=12&&trim($s)===$s&&!str_contains($s,"\0"),'Utilisez 12 caractères au minimum, 72 octets au maximum, sans espaces aux extrémités.');
    return password_hash($s,defined('PASSWORD_ARGON2ID')?PASSWORD_ARGON2ID:PASSWORD_DEFAULT);
}
function protectLogin(string $key):string{
    $b=hash('sha256',$key.'|'.$_SERVER['REMOTE_ADDR']);
    $now=time();
    q('DELETE FROM tr_limits WHERE since_time < ?',[$now-900]);
    q('INSERT INTO tr_limits VALUES(?,1,?) ON DUPLICATE KEY UPDATE failures=failures+1',[$b,$now]);
    if(one('SELECT failures FROM tr_limits WHERE bucket=?',[$b])['failures']>10)fail('Trop de tentatives. Réessayez dans 15 minutes.',429);
    return $b;
}
function signIn(array $user):void {
    session_regenerate_id(true);
    $_SESSION=['csrf'=>uid(),'id'=>$user['id'],'epoch'=>$user['epoch'],'seen'=>time(),'start'=>time()];
}
function who():array {
    if(!isset($_SESSION['id'])||time()-$_SESSION['seen']>1800||time()-$_SESSION['start']>28800)return [];
    $u=one('SELECT id,name,email,role,cid,epoch,must_change FROM tr_users WHERE id=? AND active=1 AND epoch=?',[$_SESSION['id'],$_SESSION['epoch']]);
    if($u)$_SESSION['seen']=time();
    return $u;
}
function staff():void {global $me;if($me['role']==='student')fail();}
function admin():void {global $me;if($me['role']!=='admin')fail();}
function groupFor($cid):array {
    global $me;
    $g=one('SELECT id,name,teacher FROM tr_classes WHERE id=?',[textval($cid,32,true)]);
    if(!$g||($me['role']==='teacher'&&$g['teacher']!==$me['id'])||($me['role']==='student'&&$g['id']!==$me['cid']))fail();
    return $g;
}
function pupil($sid):array {
    global $me;
    if($me['role']==='student'&&$sid!==$me['id'])fail();
    $u=one("SELECT id,name,email,cid,active FROM tr_users WHERE id=? AND role='student'",[textval($sid,32,true)]);
    if(!$u)fail();groupFor($u['cid']);return $u;
}
function application($id,$rev=null):array {
    $a=one('SELECT * FROM tr_applications WHERE id=?'.($rev!==null?' FOR UPDATE':''),[textval($id,32,true)]);
    if(!$a)fail('Dossier indisponible.',404);
    pupil($a['sid']);
    if($rev!==null&&(string)$rev!==(string)$a['revision'])fail('Le dossier a changé. Fermez cette fiche et actualisez avant de le modifier.',409);
    return $a;
}
function state($cid):array {
    global $me;
    $groups=match($me['role']){
        'admin'=>q('SELECT id,name,teacher FROM tr_classes ORDER BY name')->fetchAll(),
        'teacher'=>q('SELECT id,name,teacher FROM tr_classes WHERE teacher=? ORDER BY name',[$me['id']])->fetchAll(),
        default=>[groupFor($me['cid'])]
    };
    $roster=$me['role']==='admin'?q("SELECT id,name,email,active FROM tr_users WHERE role='teacher' ORDER BY name")->fetchAll():[];
    $result=['me'=>$me,'groups'=>$groups,'teachers'=>$roster,'students'=>[],'rows'=>[],'cid'=>''];
    if(!$groups)return $result;
    $cid=$cid?:$groups[0]['id'];groupFor($cid);$result['cid']=$cid;
    $filter='cid=?';$params=[$cid];
    if($me['role']==='student'){$filter.=' AND id=?';$params[]=$me['id'];}
    $result['students']=q("SELECT id,name,email,active FROM tr_users WHERE role='student' AND $filter ORDER BY created,name",$params)->fetchAll();
    $filter="sid IN (SELECT id FROM tr_users WHERE $filter AND role='student')";
    $files=[];
    foreach(q("SELECT id,aid,label FROM tr_documents WHERE aid IN (SELECT id FROM tr_applications WHERE $filter)",$params) as $file)$files[$file['aid']][]=$file;
    foreach(q("SELECT id,sid,revision,payload,journal FROM tr_applications WHERE $filter ORDER BY seq DESC",$params) as $a){
        $result['rows'][]=['id'=>$a['id'],'sid'=>$a['sid'],'revision'=>$a['revision'],'files'=>$files[$a['id']]??[],'history'=>json_decode($a['journal'],true)]+json_decode($a['payload'],true);
    }
    return $result;
}
function dateOK(string $v):bool{
    return (bool)preg_match('/^\d{4}-\d\d-\d\d$/D',$v)&&checkdate((int)substr($v,5,2),(int)substr($v,8),(int)substr($v,0,4));
}
function record($raw):array{
    check(is_array($raw));$x=[];
    foreach(['company','job','city','contact','email','phone','notes','sent','due','time','task','type','status'] as $k)
        $x[$k]=textval($raw[$k]??'',$k==='notes'?3000:150,in_array($k,['company','job'],true));
    check(in_array($x['status'],STATUS,true)&&in_array($x['type'],TYPES,true)&&in_array($x['task'],ACTIONS,true));
    $s=$x['sent'];$d=$x['due'];
    check($s===''||(dateOK($s)&&$s<=date('Y-m-d')),'Date d’envoi non valide.');
    check(!(in_array($x['status'],[STATUS[1],STATUS[2]],true)&&!$s)&&!($x['status']===STATUS[0]&&$s),'Vérifiez la date d’envoi.');
    check(($x['task']===''&&$d===''&&$x['time']==='')||($x['task']!==''&&dateOK($d)&&$d>=$s&&($x['time']===''||preg_match('/^([01]\d|2[0-3]):[0-5]\d$/D',$x['time']))),'Vérifiez l’échéance.');
    check(is_array($raw['docs']??null)&&count($raw['docs'])<=4);
    foreach($raw['docs'] as $doc)check(in_array($doc,DOCS,true));
    $x['docs']=array_values(array_unique($raw['docs']));
    $x['brand']=in_array($raw['brand']??-1,range(-1,7),true)?($raw['brand']??-1):-1;
    return $x;
}
function journal(array $history,string $note):string {
    global $me;
    array_unshift($history,['date'=>date('Y-m-d'),'text'=>$note,'author'=>$me['name']]);
    return js($history);
}
function userCreate(string $role,$name,$email,?string $cid=null,?string $pass=null):array{
    $id=uid();$pw=$pass??bin2hex(random_bytes(10));$email=mailval($email);$name=textval($name,70,true);
    q('INSERT INTO tr_users(id,name,email,role,cid,pass,must_change) VALUES(?,?,?,?,?,?,?)',[$id,$name,$email,$role,$cid,passwordFor($pw),$pass===null?1:0]);
    return ['id'=>$id,'name'=>$name,'email'=>$email,'temporary'=>$pw];
}
function readUpload(string $key,int $limit):string {
    $f=$_FILES[$key]??[];
    check(($f['error']??1)===UPLOAD_ERR_OK&&$f['size']>0&&$f['size']<=$limit&&is_uploaded_file($f['tmp_name']),'Fichier absent ou trop volumineux.');
    return $f['tmp_name'];
}
