<?php
declare(strict_types=1);
function sheetXML(ZipArchive $zip,string $path):DOMDocument{
    $m=$zip->statName($path);
    check($m!==false&&$m['size']<2000000,'Feuille Excel introuvable ou trop grande.');
    $s=$zip->getFromName($path);
    check(is_string($s)&&!str_contains($s,"\0")&&!preg_match('/<!DOCTYPE|<!ENTITY/i',$s));
    $d=new DOMDocument();
    check(@$d->loadXML($s,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING),'Classeur Excel illisible.');
    return $d;
}
function roster(string $file):array{
    $list=[];
    if(str_starts_with(file_get_contents($file,false,null,0,4),'PK')){
        check(class_exists('ZipArchive')&&class_exists('DOMDocument'),'Extensions ZIP/DOM indisponibles. Utilisez un CSV UTF-8.');
        $z=new ZipArchive();check($z->open($file)===true);
        $strings=[];
        if($z->locateName('xl/sharedStrings.xml')!==false){
            foreach(sheetXML($z,'xl/sharedStrings.xml')->getElementsByTagName('si') as $s)$strings[]=$s->textContent;
        }
        foreach(sheetXML($z,'xl/worksheets/sheet1.xml')->getElementsByTagName('row') as $row){
            $values=['',''];
            foreach($row->getElementsByTagName('c') as $c){
                $col=$c->getAttribute('r');if(!preg_match('/^[AB][0-9]+$/',$col))continue;
                check(!$c->getElementsByTagName('f')->length,'Les formules ne sont pas acceptées.');
                $values[$col[0]==='A'?0:1]=$c->getAttribute('t')==='s'?($strings[(int)$c->textContent]??''):$c->textContent;
            }
            $list[]=$values;
        }
        $z->close();
    }else{
        $f=fopen($file,'rb');$sep=str_contains((string)fgets($f),';')?';':',';rewind($f);
        while(($line=fgetcsv($f,0,$sep,'"',''))!==false){$list[]=$line;check(count($list)<250);}
        fclose($f);
    }
    $first=array_shift($list);
    check(strtolower(trim(str_replace("\xEF\xBB\xBF",'',$first[0]??'')))==='nom'&&strtolower(trim($first[1]??''))==='email','Première ligne attendue : nom et email.');
    $result=[];
    foreach($list as $row){
        if(!trim($row[0]??'')&&!trim($row[1]??''))continue;
        $result[]=[textval($row[0]??'',70,true),mailval($row[1]??'')];
    }
    check(count($result)>0&&count($result)<=40,'Import accepté pour 1 à 40 élèves à la fois.');
    return $result;
}
function importLegacy(array $source,string $cid):array{
    check(!one('SELECT id FROM tr_users WHERE cid=? LIMIT 1',[$cid]),'La classe doit être vide.');
    check(($source['version']??0)===1&&is_array($source['students']??null)&&count($source['students'])>0&&count($source['students'])<=40&&is_array($source['rows']??null)&&count($source['rows'])<=1000,'Sauvegarde V1 non valide ou trop grande.');
    $map=[];$logins=[];
    foreach($source['students'] as $s){
        $id=textval($s['id']??'',80,true);check(!isset($map[$id]));
        $new=userCreate('student',$s['name']??'', 'eleve-'.bin2hex(random_bytes(5)).'@tremplin.example',$cid);
        $map[$id]=$new['id'];$logins[]=$new;
    }
    foreach(array_reverse($source['rows']) as $r){
        $data=record($r);$history=[];$sid=$map[textval($r['sid']??'',80,true)]??null;
        check((bool)$sid&&is_array($r['history']??null));
        foreach($r['history'] as $h){
            check(dateOK(textval($h['date']??'',10)));
            $history[]=['date'=>$h['date'],'text'=>textval($h['text']??'',3100),'author'=>'Import V1'];
        }
        q('INSERT INTO tr_applications(id,sid,payload,journal) VALUES(?,?,?,?)',[uid(),$sid,js($data),journal($history,'Import du prototype')]);
    }
    return $logins;
}
