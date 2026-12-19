<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/headers.php';
require dirname(__DIR__).'/app/lib.php';
require dirname(__DIR__).'/app/import.php';
header('Content-Type: application/json; charset=utf-8');
session_name('TREMPLINSESSID');
if(!session_start(['use_strict_mode'=>true,'cookie_secure'=>!$local,'cookie_httponly'=>true,'cookie_samesite'=>'Strict','cookie_path'=>'/','gc_maxlifetime'=>28800]))fail("Sessions PHP indisponibles.",503);
$_SESSION['csrf']??=uid();
try {
    $file=dirname(__DIR__).'/app/config.php';
    if(!is_file($file))fail('Configuration absente. Suivez le guide Hostpoint pour créer app/config.php.',503);
    $config=require $file;
    $dsn=sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',$config['host'],$config['port'],$config['database']);
    $db=new PDO($dsn,$config['username'],$config['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
    $ready=one("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tr_meta'")&&one("SELECT value FROM tr_meta WHERE entry='installed'");
    $op=$_GET['op']??'';
    if($op==='start'){
        if(!$ready)send(['setup'=>true]);
        $me=who();
        if(!$me)send(['login'=>true]);
        if($me['must_change'])send(['change'=>true]);
        send(state(null));
    }
    if($op!=='download'){
        if($_SERVER['REQUEST_METHOD']!=='POST'||!hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF_TOKEN']??''))fail('Session expirée. Rechargez la page.',401);
        $p=$_POST;
        if(str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))$p=json_decode(file_get_contents('php://input'),true);
        check(is_array($p));
    }
    if(!$ready){
        if($op!=='install'||strlen($config['setup']??'')<32||!is_string($p['key']??null)||!hash_equals($config['setup'],$p['key']))fail('Clé d’installation incorrecte ou installation désactivée.');
        foreach(explode(';',file_get_contents(dirname(__DIR__).'/app/schema.sql')) as $sql)if(trim($sql)!=='')$db->exec($sql);
        $db->beginTransaction();
        q("INSERT INTO tr_meta VALUES('installed','2')");
        check(is_string($p['password']??null));
        userCreate('admin',$p['name']??'',$p['email']??'',null,$p['password']);
        q("INSERT INTO tr_classes(id,name) VALUES(?,?)",[uid(),'T1']);
        send(['installed'=>true]);
    }
    if($op==='login'){
        $email=mailval($p['email']??'');
        $b=protectLogin($email);
        $u=one('SELECT id,pass,epoch,active FROM tr_users WHERE email=?',[$email]);
        $valid=password_verify((string)($p['password']??''),$u['pass']??'$2y$12$Z4Hq9lBtZtH0AKO8YWrOFed8iYhTx5Xg3o4wf7Iyx8KrPFXZjwBea');
        if(!$valid||!$u||!$u['active'])fail('Adresse ou mot de passe incorrect, ou compte désactivé.',403);
        q('DELETE FROM tr_limits WHERE bucket=?',[$b]);signIn($u);send(['ok'=>true]);
    }
    if($op==='logout'){$_SESSION=[];session_destroy();send(['ok'=>true]);}
    $me=who();if(!$me)fail('Session expirée. Reconnectez-vous.',401);
    if($op==='password'){
        $b=protectLogin('change-'.$me['id']);
        $u=one('SELECT pass FROM tr_users WHERE id=?',[$me['id']]);
        check(password_verify((string)($p['current']??''),$u['pass']),'Mot de passe actuel incorrect.');
        check(($p['password']??'')!==$p['current'],'Choisissez un nouveau mot de passe.');
        $n=q('UPDATE tr_users SET pass=?,must_change=0,epoch=epoch+1 WHERE id=? AND epoch=?',[passwordFor($p['password']??''),$me['id'],$me['epoch']]);
        if(!$n->rowCount())fail();
        q('DELETE FROM tr_limits WHERE bucket=?',[$b]);$me['epoch']++;signIn($me);send(['ok'=>true]);
    }
    if($me['must_change'])fail('Modifiez votre mot de passe.');
    if($op==='download'){
        $file=one('SELECT aid,label FROM tr_documents WHERE id=?',[textval($_GET['id']??'',32,true)]);
        if(!$file)fail();
        application($file['aid']);
        $doc=one('SELECT content FROM tr_documents WHERE id=?',[$_GET['id']]);
        if(!$doc)fail();
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="Tremplin-'.(array_search($file['label'],DOCS,true)+1).'.pdf"');
        echo $doc['content'];exit;
    }
    $cid=$p['cid']??null;
    if($op==='state')send(state($cid));
    $db->beginTransaction();
    $result=[];$id=$p['id']??'';
    switch($op){
    case 'class':
        admin();$teacher=$p['teacher']??'';
        if($teacher)check((bool)one("SELECT id FROM tr_users WHERE id=? AND role='teacher'",[$teacher]));
        $name=textval($p['name']??'',80,true);
        if($id){
            groupFor($id);$cid=$id;
            q('UPDATE tr_classes SET name=?,teacher=? WHERE id=?',[$name,$teacher?:null,$cid]);
        }else{
            $cid=uid();q('INSERT INTO tr_classes(id,name,teacher) VALUES(?,?,?)',[$cid,$name,$teacher?:null]);
        }
        break;
    case 'teacher':
        admin();$result['accounts']=[userCreate('teacher',$p['name']??'',$p['email']??'')];break;
    case 'student':
        staff();groupFor($cid);
        if($id){
            check(pupil($id)['cid']===$cid);
            q('UPDATE tr_users SET name=?,email=?,epoch=epoch+1 WHERE id=?',[textval($p['name']??'',70,true),mailval($p['email']??''),$id]);
        }else $result['accounts']=[userCreate('student',$p['name']??'',$p['email']??'',$cid)];
        break;
    case 'reset':
    case 'toggle':
        staff();$target=one('SELECT id,email,name,role,active FROM tr_users WHERE id=? FOR UPDATE',[textval($id,32,true)]);
        if(!$target||$target['role']==='admin')fail();
        if($target['role']==='teacher')admin();else pupil($id);
        if($op==='reset'){
            $tmp=bin2hex(random_bytes(10));
            q('UPDATE tr_users SET pass=?,must_change=1,epoch=epoch+1 WHERE id=?',[passwordFor($tmp),$id]);
            $result['accounts']=[$target+['temporary'=>$tmp]];
        }else q('UPDATE tr_users SET active=1-active,epoch=epoch+1 WHERE id=?',[$id]);
        break;
    case 'remove':
        admin();pupil($id);q('DELETE FROM tr_users WHERE id=?',[$id]);break;
    case 'roster':
        staff();groupFor($cid);
        foreach(roster(readUpload('file',1000000)) as [$name,$email])$result['accounts'][]=userCreate('student',$name,$email,$cid);
        break;
    case 'legacy':
        admin();groupFor($cid);check(is_array($p['legacy']??null));
        $result['accounts']=importLegacy($p['legacy'],$cid);break;
    case 'save':
        $raw=$p['row']??null;$data=record($raw);$sid=$raw['sid']??'';pupil($sid);
        $history=[];$events=[];
        if($id){
            $a=application($id,$p['revision']??0);if($sid!==$a['sid'])fail();
            $old=json_decode($a['payload'],true);$history=json_decode($a['journal'],true);
            foreach(array_diff($data['docs'],$old['docs']) as $doc)$events[]='Document prêt · '.$doc;
            foreach(array_diff($old['docs'],$data['docs']) as $doc)$events[]='Document décoché · '.$doc;
            if($old['status']!==$data['status'])$events[]='Statut · '.$data['status'];
            if(($p['done']??false)&&$old['task'])$events[]='Action effectuée · '.$old['task'];
            if($old['due']&&!$data['due']&&empty($p['done']))$events[]='Échéance retirée · '.$old['task'];
        }else $events[]='Dossier créé · '.$data['status'];
        if($data['due']&&(!$id||$old['due']!==$data['due']||$old['time']!==$data['time']||$old['task']!==$data['task']))
            $events[]=$data['task'].' · '.date('d.m.Y',strtotime($data['due'])).' '.$data['time'];
        $note=textval($p['note']??'',1000);if($note!=='')$events[]=$note;
        $journal=journal($history,$events?implode(' · ',$events):'Fiche mise à jour');
        if(!$id){
            $id=uid();q('INSERT INTO tr_applications(id,sid,payload,journal) VALUES(?,?,?,?)',[$id,$sid,js($data),$journal]);
        }else q('UPDATE tr_applications SET payload=?,journal=?,revision=revision+1 WHERE id=?',[js($data),$journal,$id]);
        $result['saved']=$id;break;
    case 'delete':
        application($id,$p['revision']??0);q('DELETE FROM tr_applications WHERE id=?',[$id]);break;
    case 'attach':
    case 'detach':
        $a=application($id,$p['revision']??0);
        $label=$p['label']??'';check(in_array($label,DOCS,true));
        $payload=json_decode($a['payload'],true);
        if($op==='attach'){
            $path=readUpload('file',2*1024*1024);
            $bytes=file_get_contents($path);
            check(str_starts_with($bytes,'%PDF-')&&(new finfo(FILEINFO_MIME_TYPE))->file($path)==='application/pdf'&&str_contains(substr($bytes,-2048),'%%EOF'),'Un PDF valide de 2 Mo maximum est nécessaire.');
            q('INSERT INTO tr_documents(id,aid,label,content) VALUES(?,?,?,?)',[uid(),$id,$label,$bytes]);
            if(!in_array($label,$payload['docs'],true))$payload['docs'][]=$label;
        }else{
            q('DELETE FROM tr_documents WHERE aid=? AND label=?',[$id,$label]);
            $payload['docs']=array_values(array_diff($payload['docs'],[$label]));
        }
        $journal=journal(json_decode($a['journal'],true),($op==='attach'?'Pièce jointe · ':'Pièce retirée · ').$label);
        q('UPDATE tr_applications SET journal=?,payload=?,revision=revision+1 WHERE id=?',[$journal,js($payload),$id]);break;
    default:fail('Opération inconnue.',404);
    }
    send($result+state($cid));
}catch(Throwable $e){
    if($e instanceof PDOException&&($e->errorInfo[1]??0)===1062)fail('Nom de classe, e-mail ou pièce déjà enregistré. Aucune modification appliquée.',409);
    error_log('Tremplin '.get_class($e).' code '.$e->getCode().' ligne '.$e->getLine());
    fail('Opération impossible. Vérifiez la configuration MariaDB, les droits et le journal PHP.',500);
}
