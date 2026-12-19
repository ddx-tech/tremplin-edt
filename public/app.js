'use strict'
if('scrollRestoration' in history)history.scrollRestoration='manual'
const $=s=>document.querySelector(s), main=$('#main'), panel=$('#panel'),menu=$('#menu')
const act=(action,label,cl='',iconName='')=>`<button type="button" class="${cl}" data-act="${action}">${iconName?icon(iconName):''}${label}</button>`
const ib=(action,i,label,cl='plain')=>`<button type="button" data-act="${action}" class="icon ${cl}" aria-label="${esc(label)}" title="${esc(label)}">${icon(i)}</button>`
const options=(a,x)=>a.map(t=>`<option ${t===x?'selected':''} value="${esc(t)}">${esc(t)}</option>`).join('')
const badge=r=>`<span class="badge st${statuses.indexOf(r.status)}">${r.status}</span>`
const avatar=(s,i=db.students.indexOf(s))=>`<span class="avatar tone${i%4}">${esc(initials(s.name))}</span>`
const empty=(label,extra='')=>`<div class="empty">${icon('case',30)}<strong>${label}</strong>${extra}</div>`
const defaults=()=>({q:'',metric:0,status:'',type:'',sort:'',dir:1})
let db=null
let sid='',view='home',layout='list',f=defaults(),page=1,month=today().slice(0,7),day='',scope='all',timer,dragged='',pending
const selected=()=>db.students.find(s=>s.id===sid)
const mine=(id=sid)=>db.rows.filter(r=>r.sid===id)
const find=id=>mine().find(r=>r.id===id)
function notify(t){let n=$('#toast');n.textContent=t;n.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('visible'),3300)}
function failure(reason){
 if(panel.open){let warning=panel.querySelector('.notice');warning.textContent=reason;panel.scrollTop=0}
 else if($('.signin .error'))$('.signin .error').textContent=reason;else notify(reason)
 return false
}
function heading(title,buttons){return `<div class="heading"><h1>${title}</h1><div class="buttons">${buttons}</div></div>`}
function home(){
 return heading(isStaff()?esc(selected().name):'Mes candidatures',act('export','Exporter','','download')+act('add','Nouvelle candidature','primary','plus'))+
 `<div class="stats">${counts(mine()).map((n,k)=>`<button data-act="metric:${k}" class="stat s${k} ${k&&f.metric===k?'chosen':''}" aria-pressed="${f.metric===k&&!f.status}"><span>${metricLabels[k]}<b>${n}</b></span>${art(k)}</button>`).join('')}</div>
 <section class="box"><div class="tools">
 <div class="search">${icon('search')}<input type="search" id="query" aria-label="Rechercher une candidature" placeholder="${window.innerWidth<980?'Rechercher…':'Rechercher une candidature…'}" value="${esc(f.q)}"></div>
 <select id="status" aria-label="Filtrer par statut"><option value="">Tous les statuts</option>${options(statuses,f.status)}</select>
 <select id="type" aria-label="Filtrer par type"><option value="">Tous les types</option>${options(kinds,f.type)}</select>
 <div class="switch">${ib('list','list','Vue liste',layout==='list'?'on':'')+ib('board','board','Vue par statut',layout==='board'?'on':'')}</div></div>
 <div id="results"></div></section>`
}
function nextAction(r){
 if(!r.due)return '<span class="mute">—</span>'
 return `<div class="next ${r.due<today()?'late':r.due===today()?'now':''}">${icon(r.due<today()?'clock':'cal',16)}<div>${r.task}<small>${rel(r.due)}${r.time?' · '+r.time:''}${r.due<today()?' · En retard':''}</small></div></div>`
}
const company=r=>`<div class="company">${logo(r)}<div><button type="button" class="textbtn" data-act="open:${r.id}">${esc(r.company)}</button><small>${esc(r.city)}</small></div></div>`
function th(k,t){return `<th aria-sort="${f.sort===k?(f.dir===1?'ascending':'descending'):'none'}">${act('sort:'+k,t+(f.sort===k?(f.dir===1?' ↑':' ↓'):icon('sort',14)),'plain')}</th>`}
function table(){
 let a=filtered(mine(),f),n=a.length,limit=8,pages=Math.ceil(n/limit)||1
 page=Math.min(page,pages)
 const reset=act('reset','Effacer les filtres','link')
 let html=f.metric||f.status||f.q||f.type?`<div class="summary">${n} résultat${n===1?'':'s'}${f.metric?' · '+metricLabels[f.metric]:''}${reset}</div>`:''
 if(!n)html+=empty(mine().length?'Aucun résultat':'Aucune candidature pour le moment',mine().length?'Essaie un autre mot-clé ou efface les filtres.':act('add','Nouvelle candidature','primary','plus'))
 else if(layout==='board')html+=`<div class="board">${statuses.map((s,i)=>{
 let list=a.filter(r=>r.status===s)
 return `<section data-drop="${i}"><div>${badge({status:s})} <b>${list.length}</b></div>${list.map(r=>`<article data-open="${r.id}" draggable="true" data-id="${r.id}">${company(r)}<p>${esc(r.job)}</p>${nextAction(r)}${act('move:'+r.id,'Changer le statut','link')}</article>`).join('')||'<small>Aucun dossier</small>'}</section>`}).join('')}</div>`
 else html+=`<table class="records"><thead><tr>${th('company','Entreprise')}<th>Poste visé</th>${th('sent','Date d’envoi')}<th>Statut</th>${th('due','Prochaine action')}<th aria-label="Options"></th></tr></thead>
 <tbody>${a.slice((page-1)*limit,page*limit).map(r=>`<tr data-open="${r.id}"><td>${company(r)}</td><td>${esc(r.job)}<small>${r.type}</small></td><td>${display(r.sent)}</td><td>${badge(r)}</td><td>${nextAction(r)}</td><td>${ib('more:'+r.id,'more','Options de '+r.company)}</td></tr>`).join('')}</tbody></table>
 <div class="pagination"><span>${(page-1)*limit+1}–${Math.min(page*limit,n)} sur ${n} candidature${n>1?'s':''}</span><div>${ib('prev','left','Page précédente').replace('<button',page===1?'<button disabled':'<button')}${Array.from({length:pages},(_,i)=>Math.abs(page-i-1)<=2?act('page:'+String(i+1),i+1,i+1===page?'current':'plain'):'').join('')}${ib('next','right','Page suivante').replace('<button',page===pages?'<button disabled':'<button')}</div></div>`
 $('#results').innerHTML=html
}
function agenda(){
 const a=mine().filter(r=>r.due).sort(byDue),start=month+'-01',dt=dateOf(start),offset=(dt.getDay()+6)%7
 const past=a.filter(r=>r.due<today()),list=day?a.filter(r=>r.due===day):scope==='past'?past:a
 return heading('Mon agenda',act('add','Nouvelle candidature','primary','plus'))+`<div class="agenda"><section class="box calendar">
 <div class="line">${ib('monthprev','left','Mois précédent')}<h2>${display(start,{month:'long',year:'numeric'})}</h2>${ib('monthnext','right','Mois suivant')}</div>
 <div class="grid">${['Lu','Ma','Me','Je','Ve','Sa','Di'].map(x=>'<b>'+x+'</b>').join('')}${Array.from({length:42},(_,i)=>{
 let d=shift(i-offset,start),n=a.filter(r=>r.due===d).length
 return `<button data-act="day:${d}" aria-label="${display(d)}, ${n} action(s)" class="plain ${!d.startsWith(month)?'outside':''} ${day===d?'picked':''} ${d===today()?'today':''}">${dateOf(d).getDate()}${n?'<i class="'+(d<today()?'old':'')+'"></i>':''}</button>`}).join('')}</div>
 <div class="line">${act('today','Aujourd’hui','link')}<small>Un point indique une échéance.</small></div></section>
 <section class="box schedule"><div class="line"><h2>${day?display(day):scope==='past'?'En retard':'Mes échéances'}</h2>${day||scope==='past'?act('all','Tout voir','link'):act('past',past.length+' en retard','link late')}</div>
 ${list.map(r=>`<div class="entry" data-open="${r.id}">${company(r)}${nextAction(r)}${ib('done:'+r.id,'check','Terminer · '+r.company,'done')}</div>`).join('')||empty('Aucune action prévue',day?act('all','Toutes les échéances','link'):'')}</section></div>`
}
function modal(title,body,wide=false){
 menu.hidden=true
 panel.className=wide?'wide':''
 panel.setAttribute('aria-label',title)
 panel.innerHTML=`<div class="modalhead"><h2>${esc(title)}</h2>${ib('close','x','Fermer')}</div><span role="alert" class="notice"></span>${body}`
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 panel.querySelector('[autofocus]')?.focus()
}
const buttons=(submit='Enregistrer',cancel='close',danger=false)=>`<div class="actions">${act(cancel,'Annuler')}<button class="${danger?'red':'primary'}" type="submit">${submit}</button></div>`
const field=(k,l,v='',type='text',attrs='')=>`<label>${l}<input name="${k}" type="${type}" value="${esc(v)}" ${type==='text'||type==='email'?'maxlength="150"':''} ${attrs}></label>`
const select=(k,l,a,v)=>`<label>${l}<select name="${k}">${options(a,v)}</select></label>`
function taskFields(r){
 return `<h3>Prochaine action</h3><div class="fields taskfields"><label>Action<select name="task"><option value="">Aucune</option>${options(tasks,r.task)}</select></label>${field('due','Échéance',r.due,'date','min="1900-01-01" max="9999-12-31"')+field('time','Heure',r.time,'time')}</div>`
}
function syncTask(){
 const e=panel.querySelector('form').elements
 e.due.disabled=e.time.disabled=!e.task.value;e.due.required=!!e.task.value
}
function edit(id){
 let r=find(id)||{type:kinds[0],status:statuses[0],docs:[],task:'',due:'',time:''}
 modal(id?'Modifier la candidature':'Nouvelle candidature',`<form id="record" data-id="${id||''}"><div class="content">
 <p class="hint">${esc(selected().name)} · * Champ obligatoire</p>
 <div class="fields">${field('company','Entreprise *',r.company,'text','required autofocus')+field('job','Poste visé *',r.job,'text','required')+field('city','Localité',r.city)+select('type','Type',kinds,r.type)+select('status','Statut',statuses,r.status)+field('sent','Date d’envoi',r.sent,'date','min="1900-01-01" max="'+today()+'"')}</div>
 ${taskFields(r)}
 <details ${r.contact||r.email||r.phone?'open':''}><summary>Personne de contact</summary><div class="fields">${field('contact','Nom',r.contact)+field('email','E-mail',r.email,'email')+field('phone','Téléphone',r.phone,'tel','maxlength="150"')}</div></details>
 <details><summary>Documents et notes</summary><div class="checks">${docs.map(d=>`<label><input name="docs" type="checkbox" value="${d}" ${r.docs.includes(d)?'checked':''}>${d}</label>`).join('')}</div>
 <label>Notes<textarea name="notes" maxlength="3000">${esc(r.notes)}</textarea></label></details>
 <p class="error" role="alert"></p></div>${buttons(id?'Enregistrer':'Ajouter la candidature')}</form>`,true)
 syncTask()
}
function details(id){
 let r=find(id);if(!r)return
 modal(r.company,`<div class="content detail"><div class="line"><div><strong>${esc(r.job)}</strong><small>${esc([r.type,r.city].filter(Boolean).join(' · '))}</small></div>${badge(r)}</div>
 <p>Envoi · ${r.sent?display(r.sent):'Date non renseignée'}</p>
 <div class="buttons">${act('edit:'+id,'Modifier','','edit')+act('move:'+id,'Changer le statut')}</div>
 <h3>Prochaine action</h3><div class="line highlight">${r.due?nextAction(r):'Aucune échéance'}<div class="buttons">${ib('plan:'+id,'cal','Planifier une action')+(r.due?act('done:'+id,'Terminer','done','check'):'')}</div></div>
 <h3>Contact</h3><p>${esc([r.contact,r.email,r.phone].filter(Boolean).join(' · ')||'À renseigner')}</p>
 <h3>Documents prêts</h3><div class="checks">${docs.map(d=>`<label><input type="checkbox" data-doc="${id}" value="${d}" ${r.docs.includes(d)?'checked':''}>${d}</label>`).join('')}</div>
 ${r.notes?'<h3>Notes</h3><p class="wraptext">'+esc(r.notes)+'</p>':''}
 ${attachments(r)}<h3>Journal de suivi</h3><form id="note" data-id="${id}"><div class="line"><input name="text" required placeholder="Ajouter une observation…" aria-label="Observation" maxlength="1000"><button class="primary">Ajouter</button></div><span class="error"></span></form>
 ${r.history.map(h=>`<div class="event"><small>${display(h.date)}<br>${esc(h.author)}</small><div>${esc(h.text)}</div></div>`).join('')}
 </div><div class="actions">${act('delete:'+id,'Supprimer','link late','trash')+act('close','Fermer')}</div>`)
}
function move(id,mode,to){
 let r=find(id),done=mode==='done'
 let status=to??(done&&r.task===tasks[1]?statuses[1]:done&&r.task===tasks[2]?statuses[2]:r.status)
 modal(done?'Terminer l’action':mode==='plan'?'Planifier une action':'Changer le statut',`<form id="move" data-id="${id}" data-mode="${mode}"><div class="content"><b>${esc(r.company)}</b><p>${done?'Action effectuée · '+r.task:esc(r.job)}</p>
 ${select('status','Statut du dossier',statuses,status)}
 ${field('sent','Date d’envoi',status===statuses[0]?'':r.sent||([statuses[1],statuses[2]].includes(status)?today():''),'date','min="1900-01-01" max="'+today()+'"')}
 ${taskFields(done||to&&statuses.indexOf(to)>=4?{}:to===statuses[3]?{task:tasks[3]}:to&&r.task===tasks[3]?{}:r)}
 <p class="hint">${done?'Choisis la suite à donner ou laisse « Aucune » pour retirer l’échéance.':'Une seule action est planifiée à la fois.'}</p><span class="error"></span></div>${buttons(done?'Valider':'Enregistrer','close')}</form>`)
 syncTask()
}
function ask(title,text,action,label='Confirmer'){
 pending=action
 modal(title,`<form id="confirm"><div class="content"><p>${esc(text)}</p></div>${buttons(label,'close',true)}</form>`)
}
function popup(el,content){
 menu.innerHTML=content;menu.hidden=false
 let b=el.getBoundingClientRect()
 menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-10,b.right-menu.offsetWidth))+'px'
 menu.style.top=(b.bottom+menu.offsetHeight+8>innerHeight?Math.max(8,b.top-menu.offsetHeight-4):b.bottom+5)+'px'
 menu.querySelector('button')?.focus({preventScroll:true})
}
function download(content,mime,name){
 let url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a')
 a.href=url;a.download='Tremplin-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function go(v,id=sid){
 view=v;sid=id;f=defaults();page=1;day='';month=today().slice(0,7);scope='all';render();window.scrollTo(0,0)
}
function run(a,el){
 let [cmd,id]=a.split(':'),r=db?find(id):null
 switch(cmd){
 case 'home':case 'class':case 'agenda':go(cmd);break
 case 'student':go('home',id);break
 case 'more':popup(el,act('open:'+id,'Voir la fiche','','file')+act('edit:'+id,'Modifier','','edit')+act('move:'+id,'Changer le statut','','board')+act('plan:'+id,'Planifier une action','','cal')+(r.due?act('done:'+id,'Terminer l’action','','check'):'')+act('delete:'+id,'Supprimer','late','trash'));break
 case 'reset':go('home');break
 case 'metric':f=defaults();f.metric=Number(id);page=1;render();break
 case 'board':case 'list':layout=cmd;page=1;render();break
 case 'sort':f.dir=f.sort===id?-f.dir:1;f.sort=id;page=1;table();break
 case 'next':case 'prev':case 'page':page=id?Number(id):page+(cmd==='next'?1:-1);table();break
 case 'open':details(id);break
 case 'close':panel.close();break
 case 'add':case 'edit':edit(id);break
 case 'plan':case 'done':case 'move':move(id,cmd);break
 case 'monthprev':case 'monthnext':{let d=dateOf(month+'-01');d.setMonth(d.getMonth()+(cmd==='monthprev'?-1:1));month=iso(d).slice(0,7);day='';scope='all';render();break}
 case 'today':case 'day':day=id||today();month=day.slice(0,7);render();break
 case 'past':case 'all':day='';scope=cmd;render();break
 case 'export':{let rows=view==='class'?db.rows:filtered(mine(),f);if(!rows.length)return notify('Aucune candidature à exporter.');download(csv(rows,db.students),'text/csv;charset=utf-8',(view==='class'?'classe':'candidatures')+'-'+today()+'.csv');break}
 case 'help':guide();break
 case 'print':window.print();break
 default:serverAction(cmd,id,el)
 }
}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-act],[data-open],[data-student]')
 menu.hidden=true
 if(el&&!busy)run(el.dataset.act||(el.dataset.open?'open:'+el.dataset.open:'student:'+el.dataset.student),el)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true})
window.addEventListener('resize',()=>menu.hidden=true)
window.addEventListener('scroll',()=>menu.hidden=true)
document.addEventListener('input',e=>{
 if(e.target.form?.querySelector('.error'))e.target.form.querySelector('.error').textContent=''
 if(e.target.id==='query'){f.q=e.target.value;page=1;table()}
})
document.addEventListener('change',async e=>{
 let t=e.target
 if(['type','status'].includes(t.id)){f[t.id]=t.value;if(t.id==='status')f.metric=0;page=1;render()}
 if(t.name==='task')syncTask()
 if(t.name==='status'){
 let fields=t.form.elements
 if(fields.sent){
 if([statuses[1],statuses[2]].includes(t.value)&&!fields.sent.value)fields.sent.value=today()
 if(t.value===statuses[0])fields.sent.value=''
 }
 if(statuses.indexOf(t.value)>=4||t.value===statuses[0]&&fields.task.value===tasks[3])fields.task.value=''
 if(t.value===statuses[3]&&fields.task.value!==tasks[3]){
 fields.task.value=tasks[3];fields.due.value='';fields.time.value=''
 }
 syncTask()
 }

 if(t.id==='pickStudent')go(view,t.value)
 if(t.id==='pickGroup'){const prev=db.cid;let cid=t.value;t.value=prev;await write('state',{cid},'',()=>go('class',db.students[0]?.id||''))}
 if(t.dataset.doc){
 let r=find(t.dataset.doc),docs=t.checked?[...r.docs,t.value]:r.docs.filter(d=>d!==t.value)
 update({...r,docs},[(t.checked?'Document prêt · ':'Document décoché · ')+t.value],true)
 }
})
panel.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.dataset.server)return serverSubmit(e.target)
 let form=e.target,id=form.dataset.id,r=find(id),data=new FormData(form)
 let v=Object.fromEntries([...data].map(([k,s])=>[k,s.trim()]))
 const error=s=>form.querySelector('.error').textContent=s
 if(form.id==='confirm')return pending()
 if(form.id==='note'){
 if(!v.text)return error('Écris une observation.')
 return update({...r},[v.text],true,true)
 }
 if(!v.task){v.due='';v.time=''}
 if(v.due&&v.sent&&v.due<v.sent)return error('La prochaine action doit se situer à partir de la date d’envoi.')
 
 if(v.status===statuses[0]&&v.sent)return error('Efface la date d’envoi ou modifie le statut.')
 if([statuses[1],statuses[2]].includes(v.status)&&!v.sent)return error('Renseigne la date d’envoi.')
 if(form.id==='record'){
 if(!v.job||!v.company)return error('Indique une entreprise et un poste.')
 return update({...r,...v,id:id||uid(),sid,docs:data.getAll('docs'),brand:r?.company===v.company?r.brand:-1})
 }
 if(form.id==='move'){
 update({...r,...v},form.dataset.mode==='done'?['Action effectuée · '+r.task]:[])
 }
})
main.addEventListener('dragstart',e=>{let a=e.target.closest('[draggable]');if(a){dragged=a.dataset.id;e.dataTransfer.setData('text/plain',dragged)}})
main.addEventListener('dragover',e=>{let col=e.target.closest('[data-drop]');if(col&&dragged){e.preventDefault();col.classList.add('drag')}})
main.addEventListener('dragleave',e=>e.target.closest('[data-drop]')?.classList.remove('drag'))
main.addEventListener('drop',e=>{e.preventDefault();let col=e.target.closest('[data-drop]');if(col&&dragged){col.classList.remove('drag');let state=statuses[+col.dataset.drop];if(find(dragged)?.status!==state)move(dragged,'move',state)}dragged=''})
main.addEventListener('dragend',()=>{dragged='';document.querySelectorAll('.drag').forEach(x=>x.classList.remove('drag'))})

boot()
