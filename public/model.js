'use strict'
const statuses=['À préparer','Envoyée','Relancée','Entretien','Acceptée','Refusée','Retirée']
const kinds=['Apprentissage','Stage','Emploi']
const tasks=['Préparer le dossier','Envoyer le dossier','Relancer','Entretien','Remercier','Confirmer','Faire le bilan','Autre']
const docs=['CV','Lettre de motivation','Bulletins','Certificats de stage']
const uid=()=>crypto.randomUUID()
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'})
const dateOf=s=>new Date(s+'T12:00:00')
function shift(n,base=today()){let d=dateOf(base);d.setDate(d.getDate()+n);return iso(d)}
const display=(s,opts={day:'numeric',month:'short',year:'numeric'})=>s?dateOf(s).toLocaleDateString('fr-CH',opts):'—'
function rel(s){return s===today()?'Aujourd’hui':s===shift(1)?'Demain':display(s,{day:'numeric',month:'short',year:s.slice(0,4)===today().slice(0,4)?undefined:'numeric'})}
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const initials=s=>s.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
function seed(){
 const students=['Léa Martin','Noah Rochat','Inès Dubois','Louis Perrin','Maya Garcia','Amir Diallo'].map(name=>({name,id:uid()}))
 const samples=[
 ['Alpina Digital','Lausanne','Médiamaticienne CFC',0,1,-2,2,2],
 ['Pharmacie du Parc','Renens','Assistante en pharmacie',1,3,-6,3,4],
 ['Studio Pixel','Lausanne','Graphiste CFC',0,2,-12,2,-1],
 ['Novatech','Écublens','Informaticienne CFC',0,0,null,1,5],
 ['Léman Services','Morges','Employée de commerce CFC',0,1,-5,2,3],
 ['Floréa','Pully','Fleuriste',1,4,-15,5,2],
 ['Imprimerie Horizon','Lausanne','Polygraphe CFC',0,3,-8,3,10],
 ['Atelier du Bourg','Bussigny','Dessinatrice CFC',0,5,-18,null],
 ['Bleu Studio','Vevey','Photographe',1,0,null,0,6],
 ['Labo du Lac','Prilly','Laborantine CFC',0,1,-7,2,1],
 ['Forma SA','Lausanne','Employée de commerce',1,1,-3,2,7],
 ['Arcade Média','Crissier','Médiamaticienne CFC',0,5,-21,null]]
 const rows=[]
 students.forEach((student,i)=>{
 for(let j=0;j<[12,6,8,4,7,5][i];j++){
 const b=(j+2*i)%12
 let [company,city,job,type,status,sent,task,when]=samples[b]
 if(i){job=['','Employé de commerce CFC','Gestionnaire du commerce de détail','Informaticien CFC','Employée de commerce CFC','Assistant de bureau'][i];if(when!=null)when+=i-3}
 let due=when==null?'':shift(when),at=sent===null?'':shift(sent)
 let history=[{date:at||shift(-1),text:at?'Candidature envoyée':'Dossier créé'}]
 if(status>1)history.unshift({date:shift(-2),text:['','','Relance par téléphone','Entretien confirmé','Réponse positive reçue','Réponse négative reçue'][status]})
 rows.push({id:uid(),sid:student.id,company,city,job,type:kinds[type],status:statuses[status],sent:at,task:tasks[task]||'',due,time:status===3?'14:30':'',brand:b%8,
 contact:['Camille Favre','Alex Robin','Valérie Blanc','Sacha Michel'][b%4],email:'contact@entreprise'+(b+1)+'.example',phone:'',notes:status===3?'Apporter un exemplaire du CV et préparer deux questions.':'',docs:status===0?[docs[0]]:docs.slice(0,3),history})
 }})
 return {version:1,students,rows}
}
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&iso(dateOf(s))===s
function validate(d){
 const id=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{1,60}$/.test(s)
 const str=(s,max=150)=>typeof s==='string'&&s.length<=max
 const named=s=>str(s)&&s.trim()
 const unique=a=>a.every(x=>id(x.id))&&new Set(a.map(x=>x.id)).size===a.length
 if(d?.version!==1||!Array.isArray(d.students)||!d.students.length||!Array.isArray(d.rows)||!unique(d.students)||!unique(d.rows)||!d.students.every(s=>named(s.name)&&s.name.length<=70))throw Error('Liste d’élèves invalide.')
 const ids=new Set(d.students.map(x=>x.id))
 for(const r of d.rows){
 if(!ids.has(r.sid)||!named(r.company)||!named(r.job)||!['city','contact','email','phone'].every(k=>str(r[k]))||!str(r.notes,3000)||!kinds.includes(r.type)||!statuses.includes(r.status)||!(r.sent===''||validDate(r.sent))||
 !(r.task===''&&r.due===''&&r.time===''||tasks.includes(r.task)&&validDate(r.due)&&(r.time===''||typeof r.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)))||
 !Number.isInteger(r.brand)||r.brand< -1||r.brand>7||!Array.isArray(r.docs)||!r.docs.every(x=>docs.includes(x))||!Array.isArray(r.history)||!r.history.every(h=>validDate(h.date)&&str(h.text,3100)))throw Error('Une fiche est invalide.')
 }
 return d
}
const metricLabels=['Candidatures','En attente','Entretiens','Acceptées']
const metrics=[()=>true,r=>statuses.slice(1,3).includes(r.status),r=>r.status===statuses[3],r=>r.status===statuses[4]]
const counts=rows=>metrics.map(fn=>rows.filter(fn).length)
const byDue=(a,b)=>((a.due||'z')+a.time).localeCompare((b.due||'z')+b.time)
function filtered(rows,f){
 const res=rows.filter(r=>metrics[f.metric](r)&&(!f.status||r.status===f.status)&&(!f.type||r.type===f.type)&&clean([r.company,r.city,r.job,r.contact,r.email,r.notes].join(' ')).includes(clean(f.q.trim())))
 if(f.sort)res.sort((a,b)=>{
 if(f.sort==='company')return a.company.localeCompare(b.company,'fr')*f.dir
 if(!a[f.sort]||!b[f.sort])return Number(!a[f.sort])-Number(!b[f.sort])
 return (f.sort==='due'?byDue(a,b):a.sent.localeCompare(b.sent))*f.dir})
 return res
}
function csv(data,students){
 let lines=[['Élève','Entreprise','Localité','Poste','Type','Date d’envoi','Statut','Prochaine action','Échéance','Heure','Contact','E-mail','Téléphone','Documents prêts','Notes']]
 for(let r of data)lines.push([students.find(s=>s.id===r.sid).name,r.company,r.city,r.job,r.type,r.sent,r.status,r.task,r.due,r.time,r.contact,r.email,r.phone,r.docs.join(', '),r.notes])
 return '\uFEFF'+lines.map(a=>a.map(c=>'"'+(/^[\s]*[=+@-]/.test(c)?"'":'')+c.replaceAll('"','""')+'"').join(';')).join('\r\n')
}
