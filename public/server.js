'use strict'
let csrf='',busy=false,expiry=0
const isStaff=()=>db.me.role!=='student',isAdmin=()=>db.me.role==='admin'
const role=()=>({admin:'Administrateur',teacher:'Enseignant',student:'Élève'}[db.me.role])
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function refreshClock(){
 clearTimeout(expiry)
 expiry=setTimeout(()=>location.reload(),1800000)
}
async function api(op,p={}){
 const options={cache:'no-store',credentials:'same-origin'}
 if(op!=='start'){
 options.method='POST';options.headers={'X-CSRF-Token':csrf}
 if(p instanceof FormData)options.body=p
 else {options.headers['Content-Type']='application/json';options.body=JSON.stringify(p)}
 }
 let res=await fetch('api.php?op='+op,options)
 if(res.status===401){location.reload();throw Error('Session expirée.')}
 if(!res.headers.get('Content-Type')?.includes('application/json'))throw Error('Réponse serveur inattendue. Vérifiez PHP et les limites de transfert.')
 let d=await res.json()
 if(!res.ok)throw Error(d.error||'Erreur du serveur')
 csrf=d.csrf;refreshClock();return d
}
function setState(d){
 delete d.accounts;db=d
 if(!selected())sid=db.students[0]?.id||''
 if(!sid)view='class'
 if(!isStaff()&&view==='class')view='home'
}
async function write(op,fields={},msg='Modifications enregistrées',after=null){
 if(busy)return
 busy=true
 try{
 if(fields instanceof FormData)fields.set('cid',db.cid)
 else fields={cid:db.cid,...fields}
 let result=await api(op,fields)
 let accounts=result.accounts
 setState(result)
 panel.close();panel.innerHTML='';render()
 if(msg)notify(msg)
 if(after)after(result)
 if(accounts?.length)showAccounts(accounts)
 }catch(e){failure(e.message)}finally{busy=false}
}
function loginPanel(mode,msg=''){
 let setup=mode==='install',change=mode==='password'
 let heading=setup?'Créer l’administrateur':change?'Choisir un mot de passe':'Se connecter'
 main.className='login'
 main.innerHTML=`<section class="welcome"><div class="brand"><img src="mark.svg" width="40" height="40" alt="">Tremplin</div>
 <h1>Mes candidatures</h1><p>Préparer un dossier, planifier une relance et suivre ses entretiens.</p>
 <div class="illustrations">${art(0)}${art(1)}${art(2)}${art(3)}</div></section>
 <form class="box signin"><h2>${heading}</h2>
 ${msg?'<p class="highlight">'+esc(msg)+'</p>':''}
 ${setup?field('key','Clé d’installation','','password','required autocomplete="off"')+field('name','Prénom et nom','','text','required'):''}
 ${change?field('current','Mot de passe actuel ou provisoire','','password','required autocomplete="current-password"'):field('email','Adresse e-mail','','email','required autocomplete="username"')}
 ${field('password',change?'Nouveau mot de passe':'Mot de passe','','password',setup||change?'required minlength="12" autocomplete="new-password"':'required autocomplete="current-password"')}
 ${setup||change?field('repeat','Confirmer le mot de passe','','password','required autocomplete="new-password"')+'<small>12 caractères minimum. Utilisez un mot de passe unique.</small>':''}
 <p class="error" role="alert"></p><button class="primary">${setup?'Installer Tremplin':change?'Enregistrer':'Connexion'}</button>
 ${change?act('logout','Déconnexion','link'):setup?'':'<small>En cas d’oubli, demandez à votre enseignant ou à l’administrateur de renouveler votre accès.</small>'}</form>`
 let form=main.querySelector('form')
 form.onsubmit=async e=>{
 e.preventDefault()
 let v=Object.fromEntries(new FormData(form))
 if(v.repeat!==undefined&&v.repeat!==v.password){form.querySelector('.error').textContent='Les mots de passe ne correspondent pas.';return}
 form.querySelector('.primary').disabled=true
 try{await api(mode,v);if(setup)loginPanel('login','Installation terminée. Connectez-vous puis videz la clé dans app/config.php.');else await boot()}
 catch(err){form.querySelector('.error').textContent=err.message}
 finally{form.querySelector('.primary').disabled=false}
 }
}
async function boot(){
 try{
 let d=await api('start')
 if(d.setup||d.change||d.login)return loginPanel(d.setup?'install':d.change?'password':'login')
 setState(d);view=isStaff()?'class':'home';render()
 }catch(e){main.className='wrap';main.innerHTML=`<div class="box content"><h2>Tremplin</h2><p>${esc(e.message)}</p>${act('retry','Réessayer','primary')}</div>`}
}
function showAccounts(a){
 modal('Accès provisoires',`<div class="content"><p class="highlight">Ces mots de passe ne seront plus affichés après fermeture. Transmettez à chacun son propre accès par un canal autorisé. Le changement est obligatoire à la première connexion.</p>
 ${a.map(x=>`<div class="access"><b>${esc(x.name)}</b><small>${esc(x.email)}</small><code>${esc(x.temporary)}</code></div>`).join('')}</div><div class="actions">${act('close','Fermer','primary')}</div>`)
}
function groupName(){return db.groups.find(g=>g.id===db.cid)?.name||'Aucune classe'}
function render(){
 menu.hidden=true
 let s=selected(),me=db.me
 let buttonsNav=[['home','Candidatures','case'],['agenda','Agenda','cal']]
 if(!sid)buttonsNav=[]
 if(isStaff())buttonsNav.push(['class','Ma classe','people'])
 $('#head').innerHTML=`<div class="wrap top"><button class="brand plain" data-act="${isStaff()?'class':'home'}"><img src="mark.svg" width="37" height="37" alt="">Tremplin</button>
 <nav>${buttonsNav.map(([k,l,i])=>act(k,l,k===view?'active':'',i)).join('')}</nav>
 <div class="profile">${ib('help','help','Guide d’utilisation')}<span class="sep"></span><button class="identity plain" data-act="profile" data-first="${esc(me.name.split(' ')[0])}">${avatar(me,1)}<span>${esc(me.name)}<small>${role()}</small></span>${icon('down',17)}</button></div></div>`
 $('#foot').innerHTML=`<div class="wrap foot"><span>Tremplin · ${esc(groupName())} · ${role()}</span>${act('help','Guide d’utilisation','link','help')}${act('logout','Déconnexion','link')}</div>`
 main.className='wrap'
 const pupilPicker=isStaff()&&view!=='class'?`<select aria-label="Élève" id="pickStudent">${db.students.map(t=>`<option value="${t.id}" ${t.id===sid?'selected':''}>${esc(t.name)} · ${esc(t.email)}</option>`).join('')}</select>`:''
 const classPicker=isStaff()?`<select aria-label="Classe" id="pickGroup">${db.groups.map(t=>`<option value="${t.id}" ${t.id===db.cid?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`:esc(groupName())
 let urgent=(view==='class'?db.rows:mine()).filter(r=>r.due&&r.due<=today()).length
 main.innerHTML=`<div class="context">${classPicker}${pupilPicker}${urgent?act(view==='class'?'priorities':'agenda',urgent+' action'+(urgent>1?'s':'')+' à traiter','link late','clock'):''}<span class="spacer"></span>${act('refresh','Actualiser','link')+ (isAdmin()?act('manage','Administration','link','settings'):'')}</div>`+(view==='class'?classView():view==='home'?home():agenda())
 if(view==='home')table()
}
function classView(){
 if(!db.cid)return empty('Aucune classe attribuée','Contactez l’administrateur de Tremplin.')
 let a=db.rows
 return heading('Ma classe',act('export','Exporter','','download')+act('imports','Importer','','backup')+act('newstudent','Ajouter un élève','primary','plus'))+
 `<p class="intro">${esc(groupName())} · ${db.students.length} élèves · ${a.length} candidatures</p>`+
 (!db.students.length?empty('Commencez par ajouter vos élèves',isAdmin()?act('demo','Créer les 6 profils fictifs','link'):act('newstudent','Ajouter un élève','link')):`<section class="box"><table class="classlist"><thead><tr><th>Élève</th><th>Dossiers</th><th>En attente</th><th>Entretiens</th><th>Acceptées</th><th>Actions en retard</th><th></th></tr></thead><tbody>${db.students.map(s=>{
 let rows=mine(s.id),late=rows.filter(r=>r.due&&r.due<today()).length
 return `<tr data-student="${s.id}"><td><div class="company">${avatar(s)}<div>${act('student:'+s.id,esc(s.name),'textbtn')}<small>${s.active?esc(s.email):'Accès suspendu'}</small></div></div></td>${counts(rows).map((n,i)=>`<td data-label="${metricLabels[i]}">${n}</td>`).join('')}<td data-label="En retard" class="${late?'late':''}">${late}</td><td>${ib('editstudent:'+s.id,'edit','Modifier '+s.name)}</td></tr>`}).join('')}</tbody></table></section>
 <p class="intro">Sélectionnez un nom pour ouvrir les dossiers. Le crayon permet de modifier les accès.</p>`)
}
function priorities(){
 let due=db.rows.filter(r=>r.due&&r.due<=today()).sort(byDue)
 modal('Actions à traiter','<div class="content">'+due.map(r=>`<div class="entry">${act('jump:'+r.id,esc(db.students.find(s=>s.id===r.sid).name)+' · '+esc(r.company),'textbtn')}${nextAction(r)}</div>`).join('')+'</div>')
}
function accessButtons(s){
 return act('renew:'+s.id,'Renouveler le mot de passe','link')+act('toggle:'+s.id,s.active?'Suspendre':'Réactiver','link')
}
function manage(){
 modal('Administration',`<div class="content"><div class="line"><h3>Classes</h3>${act('cohort','Nouvelle classe','link','plus')}</div>
 ${db.groups.map(g=>`<div class="entry"><div><b>${esc(g.name)}</b><small>${esc(db.teachers.find(t=>t.id===g.teacher)?.name||'Administrateur seul')}</small></div>${ib('cohort:'+g.id,'edit','Modifier '+g.name)}</div>`).join('')}
 <div class="line"><h3>Enseignants</h3>${act('teacher','Ajouter','link','plus')}</div>
 ${db.teachers.map(t=>`<div class="access"><b>${esc(t.name)}</b><small>${esc(t.email)}</small>${accessButtons(t)}</div>`).join('')||'<p>Ajoutez un enseignant, puis attribuez-lui une classe avec le crayon.</p>'}</div>`)
}
function adminForm(cmd,id){
 let group=cmd==='cohort',item=(group?db.groups:db.students).find(t=>t.id===id)
 let type=group?'class':cmd==='teacher'?'teacher':'student'
 modal(group?'Classe':type==='teacher'?'Ajouter un enseignant':item?'Compte élève':'Ajouter un élève',`<form data-server="${type}" data-id="${id||''}"><div class="content stack">
 ${field('name',group?'Nom de la classe':'Prénom et nom',item?.name,'text','required autofocus')}
 ${group?`<label>Enseignant responsable<select name="teacher"><option value="">Administrateur seul</option>${db.teachers.map(t=>`<option value="${t.id}" ${t.id===item?.teacher?'selected':''}>${esc(t.name)} · ${esc(t.email)}</option>`).join('')}</select></label>`:field('email','Adresse e-mail',item?.email,'email','required')}
 ${item&&!group?'<div>'+accessButtons(item)+(isAdmin()?act('remove:'+id,'Supprimer le profil','link late'):'')+'</div>':''}
 </div>${buttons()}</form>`)
}
function imports(){
 modal('Importer des élèves',`<div class="content stack"><p>Choisissez un fichier Excel .xlsx ou CSV UTF-8 contenant les colonnes <b>nom</b> et <b>email</b>. Une ligne par élève, 40 par import au maximum.</p>
 <form data-server="roster" class="stack"><input type="file" name="file" required accept=".csv,.xlsx"><button class="primary">Importer la liste</button></form>
 ${isAdmin()&&!db.students.length?`<h3>Reprendre une sauvegarde V1</h3><p>Import réservé à une classe vide. Chaque élève recevra un identifiant fictif à modifier ensuite.</p>
 <form data-server="legacy" class="stack"><input type="file" name="file" required accept=".json"><button>Importer le JSON</button></form>${act('demo','Utiliser les données fictives','link')}`:''}</div>`)
}
function attachments(r){
 return `<h3>Pièces jointes</h3>${r.files.map(x=>`<div class="line"><a href="api.php?op=download&amp;id=${x.id}" download>${icon('file')} ${esc(x.label)} · PDF</a>${ib('detach:'+x.id,'trash','Retirer '+x.label)}</div>`).join('')}
 ${r.files.length<4?`<form class="stack attach" data-server="attach" data-id="${r.id}"><label>Ajouter un PDF de 2 Mo maximum<select name="label">${options(docs.filter(d=>!r.files.some(x=>x.label===d)))}</select></label><input type="file" name="file" accept=".pdf" required><button>Joindre le document</button></form>`:''}`
}
function guide(){
 modal('Guide d’utilisation',`<div class="content guide">
 <h3>Suivre une démarche</h3><p>Choisis <b>Nouvelle candidature</b>, saisis un poste et une entreprise, puis enregistre. Ouvre la fiche pour noter les échanges, joindre un PDF ou faire évoluer le statut. Le journal et les pièces sont visibles par l’élève et ses responsables.</p>
 <h3>Relances et entretiens</h3><p>Programme une prochaine action par dossier. Dans <b>Agenda</b>, les points rouges signalent un retard. Clique sur <b>Terminer</b> pour enregistrer la démarche et planifier la suivante. Les rappels apparaissent ici, sans e-mail automatique.</p>
 <h3>Filtres et export</h3><p>« En attente » comprend les dossiers envoyés ou relancés. Clique sur « Candidatures » pour annuler les filtres. Utilise la vue en colonnes pour déplacer les cartes. « Exporter » crée un CSV des résultats, sans PDF ni journal.</p>
 ${isStaff()?'<h3>Suivi de classe</h3><p>Sélectionnez la classe et un élève pour consulter ses démarches. Le crayon permet de renouveler son accès. L’import Excel utilise deux colonnes, nom et email. Les mots de passe provisoires sont affichés une seule fois.</p>':''}
 ${isAdmin()?'<h3>Administration</h3><p>Créez les comptes enseignants puis attribuez chaque classe à son responsable. Vous pouvez charger la démonstration ou une sauvegarde JSON du prototype dans une classe vide.</p>':''}
 <h3>Fin de séance</h3><p>Utilise <b>Actualiser</b> pour lire les dernières modifications. Déconnecte-toi depuis le menu du compte avant de quitter un poste partagé.</p>
 </div><div class="actions">${act('print','Imprimer','','print')+act('close','Fermer','primary')}</div>`,true)
}
function update(r,events=[],stay=false,isNote=false){
 const old=find(r.id)
 const note=isNote?events[0]:''
 const done=panel.querySelector('#move')?.dataset.mode==='done'
 return write('save',{id:old?.id||'',revision:old?.revision||0,row:r,note,done},old?'Fiche enregistrée':'Candidature ajoutée',out=>{
 if(!old)go('home',sid)
 if(stay)details(out.saved)
 })
}
function serverAction(cmd,id,el){
 switch(cmd){
 case 'retry':location.reload();break
 case 'logout':api('logout').then(()=>location.replace(location.pathname)).catch(()=>failure('Déconnexion non confirmée. Fermez le navigateur et vérifiez le réseau.'));break
 case 'refresh':write('state',{},'Données actualisées');break
 case 'priorities':priorities();break
 case 'jump':{let row=db.rows.find(r=>r.id===id);panel.close();go('home',row.sid);details(id);break}
 case 'profile':popup(el,act('change','Mot de passe','','user')+act('logout','Déconnexion','','x'));break
 case 'change':modal('Changer le mot de passe',`<form data-server="password"><div class="content stack">${field('current','Mot de passe actuel','','password','required')+field('password','Nouveau mot de passe','','password','required minlength="12"')+field('repeat','Confirmez le nouveau mot de passe','','password','required')}</div>${buttons()}</form>`);break
 case 'manage':manage();break
 case 'newstudent':case 'editstudent':case 'teacher':case 'cohort':adminForm(cmd,id);break
 case 'imports':imports();break
 case 'demo':ask('Charger la démonstration ?','Ajouter six profils fictifs et leurs 42 dossiers à cette classe vide.',()=>write('legacy',{legacy:seed()},'Démonstration chargée'),'Charger');break
 case 'renew':case 'toggle':case 'remove':{
 let t=[...db.students,...db.teachers].find(x=>x.id===id)
 let title=cmd==='renew'?'Renouveler le mot de passe ?':cmd==='remove'?'Supprimer définitivement le profil ?':t.active?'Suspendre l’accès ?':'Réactiver le compte ?'
 ask(title,t.name+' · '+t.email+(cmd==='remove'?' · Les dossiers, historiques et PDF seront supprimés.':''),()=>write(cmd==='renew'?'reset':cmd,{id}));break}
 case 'delete':{let t=find(id);ask('Supprimer la candidature ?',t.company+' · La fiche, le journal et les PDF seront supprimés.',()=>write('delete',{id,revision:t.revision},'Dossier supprimé'),'Supprimer');break}
 case 'detach':{let t=mine().find(r=>r.files.some(x=>x.id===id)),label=t.files.find(x=>x.id===id).label
 ask('Retirer le PDF ?',t.company+' · '+label,()=>write('detach',{id:t.id,revision:t.revision,label},'PDF retiré',()=>details(t.id)),'Retirer');break}
 }
}
async function serverSubmit(form){
 const op=form.dataset.server,id=form.dataset.id||'',data=new FormData(form),v=Object.fromEntries(data)
 try{
 if(op==='password'){
 if(v.repeat!==v.password)return failure('Les deux mots de passe doivent être identiques.')
 await api(op,v);location.reload();return
 }
 if(op==='attach'){data.set('id',id);data.set('revision',find(id).revision);return write(op,data,'Document joint',()=>details(id))}
 if(op==='roster')return write(op,data,'Liste importée')
 if(op==='legacy'){
 if(v.file.size>5000000)throw Error()
 return write(op,{legacy:validate(JSON.parse(await v.file.text()))},'Sauvegarde importée')
 }
 return write(op,{...v,id})
 }catch(err){failure(op==='legacy'?'Sauvegarde V1 non valide.':err.message)}
}
