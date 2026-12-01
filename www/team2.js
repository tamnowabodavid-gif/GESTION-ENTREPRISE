/* team2.js — mode équipe (suite) : accès des clients, fournisseurs, magasiniers et partenaires ; messages privés et documents
   « lecteurs » (seules les personnes concernées les reçoivent) ; fiches de paie de l'employé ; photos stockées dans Firestore ;
   contrôle de présence en arrière-plan sur Android */
Object.assign(ROLES,{client:{l:"Maître d'ouvrage (client)",g:['travaux','dossier','argentClient','messages']},
  fournisseur:{l:'Fournisseur',g:['commandes']},partenaire:{l:'Partenaire / sous-traitant',g:['travaux','messages']},
  magasinier:{l:'Magasinier',g:['magasin','messages','demandes']}});
Object.assign(GROUPS,{argentClient:{l:'💳 Devis, contrat, factures et reçus (pour le client)',c:['devis','contrats','factures','recus'],t:['devis','contrat','factures','recus']},
  magasin:{l:'📦 Stock, achats, bons et réception des livraisons',c:['achats','bons','mouvements','stockcfg','dprix'],t:['achats','stock','commandes']},
  commandes:{l:'🧾 Ses demandes de prix et bons de commande (fournisseur)',c:[],t:[]}});
const LCOLLS=['messages','dprix','bons','fiches'];
const ROLE_F={mo:'client',four:'fournisseur',mag:'magasinier',part:'partenaire',stt:'partenaire',chef:'chef',chefEq:'chef',cond:'chef'};
/* ---------- « lecteurs » : qui reçoit un document privé ---------- */
function lecteursDe(c,o){const set=new Set();
  if(c==='messages')(o.membres||[]).forEach(x=>{if(x!=='gerant')set.add(x)});
  if(c==='dprix')(o.fourns||[]).forEach(x=>set.add(x));
  if(c==='bons'&&o.fournId)set.add(o.fournId);
  if(c==='fiches'&&o.employeId)set.add('emp:'+o.employeId);
  return (TEAM.users||[]).filter(u=>u.actif!==false&&!u.remplacePar&&[u.uid,...(u.ids||[])].some(i=>set.has(i))).map(u=>u.uid).sort()}
const svT2=save;save=async function(c,o){if(TEAM.on&&o){if(LCOLLS.includes(c)){if(TEAM.admin)o={...o,lecteurs:lecteursDe(c,o)};else o={...o,lecteurs:[...new Set([...(o.lecteurs||[]),teamUid()])]}}
    if(c==='messages'&&!TEAM.admin)o={...o,uid:teamUid()}}
  return svT2(c,o)};
/* quand les accès changent, le gérant remet à jour les lecteurs des documents déjà envoyés */
let lecSig='';async function lecteursRefresh(){if(!TEAM.admin||!TEAM.fs)return;const sig=JSON.stringify((TEAM.users||[]).map(u=>[u.uid,u.actif,u.ids]));if(sig===lecSig)return;lecSig=sig;
  for(const c of LCOLLS)for(const d of S[c]||[]){const l=lecteursDe(c,d);if(JSON.stringify(l)!==JSON.stringify([...(d.lecteurs||[])].sort())){try{await TEAM.fs.collection(c).doc(d.id).set({lecteurs:l},{merge:true})}catch(e){}}}}
setInterval(()=>{if(TEAM.admin&&(TEAM.users||[]).length)lecteursRefresh()},20000);
/* ---------- données reçues par un membre (non gérant) ---------- */
function mergeSnap(srcs,cb){const parts=srcs.map(()=>null);const off=srcs.map((s,i)=>s.onSnapshot(x=>{parts[i]=x;emit()},()=>{parts[i]={docs:[],metadata:{fromCache:false}};emit()}));
  function emit(){const m=new Map();parts.forEach(p=>p&&p.docs.forEach(d=>m.set(d.id,d)));cb({docs:[...m.values()],metadata:{fromCache:parts.some(p=>!p||(p.metadata&&p.metadata.fromCache)),hasPendingWrites:false}})}
  return()=>off.forEach(f=>{try{f()}catch(e){}})}
const tdb2=teamDb;teamDb=function(){const R=tdb2();if(TEAM.admin)return R;const me=TEAM.me||{},FS=TEAM.fs,FP=firebase.firestore.FieldPath,u=teamUid(),iv=(me.interv||[]).slice(0,10);
  const extra=c=>{const C=FS.collection(c),L=[];
    if(LCOLLS.includes(c))L.push(C.where('lecteurs','array-contains',u));
    if(c==='messages')L.push(C.where('chantierId','==','_general'));
    if(c==='fiches'&&me.employeId)L.push(C.where('employeId','==',me.employeId));
    if(c==='intervenants'&&iv.length)L.push(C.where(FP.documentId(),'in',iv));
    if(c==='reglacc')L.push(C.where('uid','==',u));
    if(c==='profils')L.push(C.where(FP.documentId(),'==',u));
    if(c==='livrables')L.push(C.where('uid','==',u));
    if(c==='docsprj'&&(me.chantiers||[]).length)L.push(C.where('cat','==','vue3d').where('chantierId','in',(me.chantiers||[]).slice(0,30)));
    return L};
  const ecr=me.ecrit||ECRIT_DEF[me.role]||[],FIN={devis:['envoye','accepte'],factures:['emise']},chs=(me.chantiers||[]).slice(0,30);
  return{...R,collection(c){if(FIN[c]&&!ecr.includes('devisEdit')&&(me.colls||[]).includes(c)){const C=FS.collection(c);return{doc:id=>C.doc(id),onSnapshot:cb=>mergeSnap(chs.map(cid=>C.where('chantierId','==',cid).where('statut','in',FIN[c])),cb)}}
    const b=R.collection(c),L=extra(c);if(!L.length)return b;const C=FS.collection(c);return{doc:id=>C.doc(id),onSnapshot:cb=>mergeSnap([b,...L],cb)}}}};
/* ---------- donner un accès à un intervenant (client, fournisseur, magasinier…) ---------- */
const faT2=formAcces;formAcces=function(uid){faT2(uid);const u=uid?TEAM.users.find(x=>x.uid===uid):null,I=(S.intervenants||[]).filter(i=>i.actif!==false),sel=(u&&u.interv||[])[0]||'';
  const e=$('#acE');if(!e)return;e.closest('label').insertAdjacentHTML('afterend',`<label class="f"><span>Ou intervenant d'un projet (client, fournisseur, magasinier…)</span><select id="acI" onchange="acPickI()"><option value="">—</option>${I.map(i=>`<option value="${i.id}" ${sel===i.id?'selected':''}>${esc(i.nom)} · ${esc(FNC(i.fonction).l)} · ${esc((S.chantiers.find(c=>c.id===i.chantierId)||{}).nom||'')}</option>`).join('')}</select></label>`)};
function acPickI(){const i=S.intervenants.find(x=>x.id===$('#acI').value);if(!i)return;$('#acN').value=i.nom||'';const t=$('#acT');if(t&&!t.disabled)t.value=i.tel||'';
  if(i.employeId)$('#acE').value=i.employeId;document.querySelectorAll('.acC').forEach(x=>{if(x.value===i.chantierId)x.checked=true});
  const r=ROLE_F[i.fonction]||(/Administration/.test(FNC(i.fonction).grp)?'collab':/Conception|Pilotage/.test(FNC(i.fonction).grp)?'collab':'ouvrier');$('#acR').value=r;acRole()}
acSave=async function(uid){const nom=$('#acN').value.trim(),role=$('#acR').value,employeId=$('#acE').value||'',ivId=($('#acI')||{}).value||'',chantiers=[...document.querySelectorAll('.acC:checked')].map(x=>x.value).slice(0,30),groups=[...document.querySelectorAll('.acG:checked')].map(x=>x.value);
  if(!nom){toast('Indique le nom.');return}const interv=ivId?[ivId]:[];const ids=u0=>[u0,employeId?'emp:'+employeId:null,...interv].filter(Boolean);
  const d={nom,role,employeId,interv,chantiers,groups,colls:gColls(groups),...(window.__acEcrit||{}),maj:Date.now()};window.__acEcrit=null;const btn=$('#acOk');btn.disabled=true;
  try{if(uid){await TEAM.fs.doc('users/'+uid).set({...d,ids:ids(uid)},{merge:true});closeForm();toast('Accès mis à jour.');lecSig='';return}
    const tel=normTel($('#acT').value),code=$('#acK').value.trim();if(tel.length<9){toast('Numéro de téléphone incomplet.');btn.disabled=false;return}if(!/^\d{6}$/.test(code)){toast('Le code doit faire 6 chiffres.');btn.disabled=false;return}
    const ex=await TEAM.fs.doc('logins/'+tel).get();if(ex.exists){const o=TEAM.users.find(x=>x.uid===ex.data().uid);if(o&&o.actif!==false){const keep={role,groups,chantiers,interv,employeId,ecrit:(window.__acEcrit||{}).ecrit};btn.disabled=false;
      if(confirm(`Ce numéro a déjà un compte : ${o.nom} (${(ROLES[o.role]||{}).l||o.role}).\n\nUne même personne garde un seul compte et un seul code. Modifier son accès existant avec ces nouveaux réglages ?`)){closeForm();formAcces(o.uid);setTimeout(()=>{$('#acR').value=keep.role;acRole();
        document.querySelectorAll('.acG').forEach(x=>x.checked=keep.groups.includes(x.value));document.querySelectorAll('.acC').forEach(x=>{if(keep.chantiers.includes(x.value))x.checked=true});
        if(keep.ecrit)document.querySelectorAll('.acW').forEach(x=>x.checked=keep.ecrit.includes(x.value));const s=$('#acI');if(s&&keep.interv[0])s.value=keep.interv[0];if(keep.employeId&&$('#acE'))$('#acE').value=keep.employeId;
        toast('Vérifie puis touche « Enregistrer » : son code ne change pas.')},120)}return}}
    const r=await creerCompte(tel,code);await TEAM.fs.doc('users/'+r.uid).set({...d,ids:ids(r.uid),tel,alias:r.alias,actif:true,cree:Date.now()});await TEAM.fs.doc('logins/'+tel).set({email:r.alias,uid:r.uid});
    if(ivId){const i=S.intervenants.find(x=>x.id===ivId);if(i)await save('intervenants',{...i,uid:r.uid,acces:true})}
    lecSig='';montrerCode(nom,tel,code)}catch(e){toast(fbErr(e));btn.disabled=false}};
const nc2=nouveauCode;nouveauCode=async function(uid){await nc2(uid);setTimeout(async()=>{const old=TEAM.users.find(x=>x.uid===uid),nu=old&&old.remplacePar;if(nu){try{await TEAM.fs.doc('users/'+nu).set({ids:[nu,...(old.ids||[]).filter(x=>x!==uid)]},{merge:true})}catch(e){}lecSig=''}},3000)};
if(typeof intAppli==='function')intAppli=function(id){const i=S.intervenants.find(x=>x.id===id);if(!i)return;if(!TEAM.admin){toast("Seul le gérant donne les accès.");return}closeForm();const ex=i.tel&&(TEAM.users||[]).find(u=>u.actif!==false&&!u.remplacePar&&normTel(u.tel)===normTel(i.tel));if(ex){formAcces(ex.uid);setTimeout(()=>{const s=$('#acI');if(s){s.value=id;acPickI()}toast(`${ex.nom} a déjà un compte : on modifie son accès, son code reste le même.`)},80);return}formAcces();setTimeout(()=>{const s=$('#acI');if(s){s.value=id;acPickI()}},60)};
/* ---------- accueil des fournisseurs : demandes de prix et commandes ---------- */
const rdT2=render;render=function(){rdT2.apply(this,arguments);try{if(!TEAM.on||TEAM.admin||ui.view!=='home')return;const me=TEAM.me||{},iv=me.interv||[];if(!iv.length)return;const app=$('#app');if(!app||app.querySelector('.fcard'))return;
  const D=S.dprix.filter(d=>(d.fourns||[]).some(f=>iv.includes(f))&&d.statut!=='annulee'),B=S.bons.filter(b=>iv.includes(b.fournId)&&(b.statut||'emis')!=='annule');if(!D.length&&!B.length)return;
  const f=iv[0];let h=`<div class="card fcard"><h3>📨 Mes demandes de prix</h3>${D.length?`<div class="list">${D.map(d=>{const r=(d.reponses||{})[f];return `<div class="it"><div class="main"><div class="t">${esc(d.numero)} ${r?chip('prix envoyés','ok'):chip('à remplir','warn')}</div><div class="s">${d.lignes.length} article(s) · ${dfr(d.date)}${d.livDate?' · livraison le '+dfr(d.livDate):''}</div></div>${d.statut!=='commandee'?`<button class="btn small" onclick="dpRepondre('${d.id}','${f}')">${r?'Modifier':'Remplir'}</button>`:chip('commandée','blue')}</div>`}).join('')}</div>`:'<div class="sm mute">Aucune demande en cours.</div>'}</div>
  <div class="card fcard"><h3>🧾 Mes commandes</h3>${B.length?`<div class="list">${B.map(b=>`<div class="it"><div class="main"><div class="t">${esc(b.numero)} · ${F(totL(b.lignes))}</div><div class="s">${b.statut==='livre'?'✅ réceptionnée'+(b.recep&&b.recep.ecarts&&b.recep.ecarts.length?' avec écarts':''):b.fLiv?'🚚 livrée le '+dfr(b.fLiv.date)+', en attente de réception':b.fConf?'✅ confirmée · livraison le '+dfr(b.fConf.liv):'à confirmer'}</div></div>${b.statut!=='livre'?(!b.fConf?`<button class="btn small" onclick="bcConfirmer('${b.id}')">Confirmer</button>`:!b.fLiv?`<button class="btn small" onclick="bcLivrer('${b.id}')">J'ai livré</button>`:''):''}</div>`).join('')}</div>`:'<div class="sm mute">Aucune commande.</div>'}</div>`;
  const rc=app.querySelector('.rgcard');(rc||app.firstElementChild)?(rc||app.firstElementChild).insertAdjacentHTML('afterend',h):app.insertAdjacentHTML('afterbegin',h)}catch(e){}};
/* messages du fournisseur : signés de son propre compte */
if(typeof msgDe==='function'){const md2=msgDe;msgDe=function(i,o){return TEAM.admin?md2(i,o):save('messages',{conv:'int:'+i.id,chantierId:'_dm',membres:['gerant',i.id],date:today(),ts:Date.now(),uid:teamUid(),auteur:i.nom,...o,uid:teamUid()})}}
/* ---------- photos : enregistrées dans Firestore (pas de stockage de fichiers payant) ---------- */
const BLOBS={},BLOBQ={};
window.teamUpload=async function(blob,o={}){const type=o.type||blob.type||'image/jpeg';let d;
  if(type.startsWith('image/')){let r=await compressImage(blob,1280,0.7);d=await blobToUrl(r.blob||r);if(d.length>900000){r=await compressImage(blob,960,0.55);d=await blobToUrl(r.blob||r)}}
  else{if(blob.size>15000000)throw{code:'fichier-trop-lourd'};d=await blobToUrl(blob)}
  const id=uid(),me=teamUid(),now=Date.now(),T=800000;
  if(d.length<=T)await TEAM.fs.doc('blobs/'+id).set({d,type,uid:me,cree:now});
  else{/* gros fichier (plans PDF…) : découpé en morceaux de moins de 1 Mo, recollés à l'ouverture */
    const n=Math.ceil(d.length/T);for(let k=0;k<n;k++)await TEAM.fs.doc('blobs/'+id+'_p'+k).set({d:d.slice(k*T,(k+1)*T),part:k,uid:me,cree:now});
    await TEAM.fs.doc('blobs/'+id).set({parts:n,type,taille:blob.size,uid:me,cree:now})}
  BLOBS[id]=d;return{id}};
function blobGet(id){if(BLOBS[id])return Promise.resolve(BLOBS[id]);if(BLOBQ[id])return BLOBQ[id];if(!TEAM.fs)return Promise.resolve(null);
  BLOBQ[id]=TEAM.fs.doc('blobs/'+id).get().then(async s=>{if(!s.exists)return null;const o=s.data();let d=o.d;
    if(!d&&o.parts){const P=await Promise.all([...Array(o.parts)].map((_,k)=>TEAM.fs.doc('blobs/'+id+'_p'+k).get()));d=P.map(x=>x.exists?x.data().d||'':'').join('')}
    if(d){BLOBS[id]=d;blobFix()}return d||null}).catch(()=>null);return BLOBQ[id]}
const blobId=s=>{const m=String(s||'').match(/_blob\/([^'")?&\s]+)/);return m?decodeURIComponent(m[1]):null};
let bfq=false;function blobFix(){if(bfq)return;bfq=true;requestAnimationFrame(()=>{bfq=false;
  document.querySelectorAll('img[src*="_blob/"]').forEach(el=>{const id=blobId(el.getAttribute('src'));if(!id)return;if(BLOBS[id])el.src=BLOBS[id];else blobGet(id)});
  document.querySelectorAll('[style*="_blob/"]').forEach(el=>{const id=blobId(el.getAttribute('style'));if(!id)return;if(BLOBS[id])el.style.backgroundImage=`url("${BLOBS[id]}")`;else blobGet(id)})})}
new MutationObserver(()=>blobFix()).observe(document.body,{childList:true,subtree:true});
viewAsset=async function(id,type){let d=BLOBS[id];if(!d){toast('Chargement…');d=await blobGet(id);if(!d){delete BLOBQ[id];toast("Fichier introuvable ou pas encore envoyé. Réessaie dans un instant.");return}}
  if(type==='application/pdf'){fetch(d).then(r=>r.blob()).then(b=>downloads.save({filename:'document.pdf',data:b})).catch(()=>toast("Impossible d'ouvrir le PDF"));return}
  $('#viewerRoot').innerHTML=`<div class="viewer" onclick="this.remove()"><img src="${d}" alt=""><div class="sm" style="color:#fff;margin-top:10px">Toucher pour fermer</div></div>`};
/* ---------- Android : contrôle de présence même téléphone en poche ---------- */
if(typeof isNative==='function'&&isNative()){const BG=()=>capP('BackgroundGeolocation');let wid=null,last=null;const H=[];
  async function bgStart(){const P=BG();if(!P||wid)return;try{wid=await P.addWatcher({backgroundTitle:(ent().nom||"GESTION D'ENTREPRISE")+' · présence',backgroundMessage:"Contrôle de présence actif jusqu'à ta fin de journée.",requestPermissions:true,stale:false,distanceFilter:20},
      (loc,err)=>{if(err){if(err.code==='NOT_AUTHORIZED'&&confirm("Pour valider tes heures, autorise la position « Toujours » dans les réglages. Ouvrir les réglages ?"))P.openSettings();return}
        if(!loc)return;last={lat:loc.latitude,lng:loc.longitude,acc:Math.round(loc.accuracy||0),t:Date.now()};H.push(last);if(H.length>500)H.shift();
        const id=moi();if(id&&ptOuvert(id))ctrlVerifier(id).catch(()=>{})})}catch(e){wid=null}}
  async function bgStop(){const P=BG();if(P&&wid){try{await P.removeWatcher({id:wid})}catch(e){}}wid=null;last=null;H.length=0}
  /* pendant la surveillance, la dernière position reste valable tant que la personne n'a pas bougé de plus de 20 m */
  const gp2=getPos;getPos=function(){return wid&&last?Promise.resolve({lat:last.lat,lng:last.lng,acc:last.acc}):gp2()};
  window.ctrlManque=function(t,lp){if(!wid||!lp)return{ts:t,ok:false,manque:true};const p=[...H].reverse().find(x=>x.t<=t);if(!p)return{ts:t,ok:false,manque:true};const d=Math.round(distM(p,lp));return{ts:t,ok:d<=lp.r+Math.min(p.acc||0,50),dist:d,acc:p.acc,bg:true}};
  setInterval(()=>{const id=typeof moi==='function'&&moi();if(id&&ptOuvert(id))bgStart();else if(wid)bgStop()},15000)}
/* ---------- pointage : chaque compte de terrain est relié à une fiche du personnel ---------- */
const ROLES_POINT=['ouvrier','chef','magasinier','partenaire'];
const aPointer=u=>ROLES_POINT.includes(u.role)||(u.groups||[]).includes('equipe');
async function empPour(nom,tel,ivId,chantiers,role){const i=ivId&&S.intervenants.find(x=>x.id===ivId);if(i&&i.employeId)return i.employeId;
  const ex=S.employes.find(e=>e.actif!==false&&((tel&&normTel(e.tel)===normTel(tel))||String(e.nom).toLowerCase()===String(nom).toLowerCase()));if(ex)return ex.id;
  const id=await save('employes',{nom,tel:tel||'',metier:i?FNC(i.fonction).l:(ROLES[role]||{}).l||'Ouvrier',chantierId:(i&&i.chantierId)||chantiers[0]||'bureau',mode:'jour',taux:'',periode:'semaine',statut:'journalier',actif:true,momoOp:'Orange Money',cree:Date.now()});
  if(i)await save('intervenants',{...i,employeId:id});return id}
const acS3=acSave;acSave=async function(uid){const role=$('#acR').value,e=$('#acE');
  if(e&&!e.value&&ROLES_POINT.includes(role)){const nom=$('#acN').value.trim();if(nom){const ch=[...document.querySelectorAll('.acC:checked')].map(x=>x.value);
    const t=$('#acT'),u=uid?TEAM.users.find(x=>x.uid===uid):null;const id=await empPour(nom,(t&&t.value)||(u&&u.tel)||'',($('#acI')||{}).value||'',ch,role);
    if(!e.querySelector(`option[value="${id}"]`))e.insertAdjacentHTML('beforeend',`<option value="${id}">${esc(nom)}</option>`);e.value=id;toast('Fiche du personnel créée : il pourra pointer.')}}
  return acS3(uid)};
/* réparation des comptes déjà créés sans fiche du personnel */
let repSig='';async function lienRepare(){if(!TEAM.admin||!TEAM.fs)return;const sig=JSON.stringify((TEAM.users||[]).map(u=>[u.uid,u.employeId,u.interv]));if(sig===repSig)return;repSig=sig;
  for(const u of TEAM.users||[]){if(u.actif===false||u.remplacePar||u.employeId)continue;const i=(u.interv||[]).map(id=>S.intervenants.find(x=>x.id===id)).find(x=>x&&x.employeId);
    if(i){try{await TEAM.fs.doc('users/'+u.uid).set({employeId:i.employeId,ids:[...new Set([...(u.ids||[u.uid]),'emp:'+i.employeId])]},{merge:true})}catch(e){}}}}
setInterval(()=>{if(TEAM.admin&&(TEAM.users||[]).length)lienRepare()},15000);
const vaT3=viewAcces;viewAcces=function(){let h=vaT3();(TEAM.users||[]).filter(u=>u.actif!==false&&!u.remplacePar&&!u.employeId&&aPointer(u)).forEach(u=>{
  const k=`onclick="formAcces('${u.uid}')">Modifier</button>`;h=h.replace(k,k+`<span class="pst bad" style="font-size:12px">⚠️ Pas relié au personnel : pas de pointage. Touche Modifier puis Enregistrer pour le relier.</span>`)});return h};
/* accueil du membre : bouton de pointage toujours visible pour un compte de terrain */
const heT3=homeEquipe;homeEquipe=function(){let h=heT3();const me=TEAM.me||{};
  if(!me.employeId&&aPointer(me))h=h.replace('<div class="secth">Mes chantiers</div>',`<div class="alert" style="margin-bottom:12px">⏱️ Le pointage n'est pas encore activé sur ton compte : le gérant doit relier ton compte à la liste du personnel (Équipe & accès › Modifier › Enregistrer).</div><div class="secth">Mes chantiers</div>`);
  else if(me.employeId&&!S.employes.find(x=>x.id===me.employeId))h=h.replace('<div class="secth">Mes chantiers</div>',`<button class="btn block" style="margin-bottom:12px;padding:16px;font-size:17px" onclick="toast('Chargement de ta fiche… réessaie dans un instant.')">▶️ Début de journée</button><div class="secth">Mes chantiers</div>`);
  return h};

if(typeof window.pfHook==='function')window.pfHook();
/* ---------- droits : voir / modifier, par rubrique ; espace client en lecture seule ---------- */
Object.assign(GROUPS,{devisEdit:{l:'✏️ Assistant de devis (préparer et modifier les devis)',c:['devis'],t:['devis']},
  etudes:{l:'📐 Plans et études (vues 3D, plans, notes de calcul)',c:['docsprj'],t:['etudes']}});
['client','partenaire','chef','collab','ouvrier','magasinier'].forEach(r=>{if(ROLES[r]&&!ROLES[r].g.includes('etudes'))ROLES[r].g.push('etudes')});if(!ROLES.ouvrier.g.includes('travaux'))ROLES.ouvrier.g.push('travaux');
const ECRIT_DEF={chef:['travaux','equipe','rapports','demandes','messages'],ouvrier:['messages'],collab:['messages','etudes'],client:['messages'],fournisseur:[],partenaire:['messages','etudes'],magasinier:['magasin','demandes','messages']};
const peutEcrire=g=>TEAM.admin||((TEAM.me||{}).ecrit||ECRIT_DEF[(TEAM.me||{}).role]||[]).includes(g);
const grpDeTab=t=>Object.keys(GROUPS).find(k=>(GROUPS[k].t||[]).includes(t));
/* formulaire d'accès : une case « modifier » à côté de chaque rubrique */
const faT4=formAcces;formAcces=function(uid){faT4(uid);const u=uid?TEAM.users.find(x=>x.uid===uid):null,W=u?(u.ecrit||ECRIT_DEF[u.role]||[]):ECRIT_DEF.chef;
  document.querySelectorAll('.acG').forEach(c=>{const k=c.value;c.closest('label').insertAdjacentHTML('beforeend',` <label class="acWl" title="Peut modifier"><input type="checkbox" class="acW" value="${k}" ${W.includes(k)?'checked':''}> modifier</label>`)});
  const n=document.querySelector('#modalRoot .chkl');if(n)n.insertAdjacentHTML('afterend','<div class="note">Cocher une rubrique donne le droit de la <b>voir</b> ; « modifier » permet aussi de la changer. Sans « modifier », tout est en lecture seule. Les devis, factures, contrats et reçus ne sont modifiables que par toi, sauf « Assistant de devis ».</div>')};
const acRoleT4=acRole;acRole=function(){acRoleT4();const W=ECRIT_DEF[$('#acR').value]||[];document.querySelectorAll('.acW').forEach(x=>x.checked=W.includes(x.value))};
const acS4=acSave;acSave=async function(uid){const W=[...document.querySelectorAll('.acW:checked')].map(x=>x.value),G=[...document.querySelectorAll('.acG:checked')].map(x=>x.value),ecrit=W.filter(k=>G.includes(k));
  window.__acEcrit={ecrit,collsW:gColls(ecrit).filter(c=>c!=='chantiers')};const r=await acS4(uid);setTimeout(()=>{lecSig='';lecteursRefresh()},2500);return r};
/* membre : rubriques sans droit de modifier → lecture seule */
const vcT4=viewChantier;viewChantier=function(ch){if(!TEAM.on||TEAM.admin)return vcT4(ch);const me=TEAM.me||{};
  if(['devis','contrat','factures','recus'].includes(ui.tab)&&!peutEcrire('devisEdit'))return rubHead(ch)+bottomNav(ch)+docsClient(ch,ui.tab);
  let h=vcT4(ch);const g=grpDeTab(ui.tab);if(!g||['messages'].includes(g)||peutEcrire(g))return h;
  return `<div class="ro">${h.replace('<div class="rhead">','<div class="note" style="margin-bottom:10px">👁️ Lecture seule : tu peux consulter, pas modifier.</div><div class="rhead">')}</div>`};
/* le client (et tout membre sans l'assistant) voit seulement les versions finales, sans pouvoir les modifier */
function docsClient(ch,tab){const pdf=(f,a,l)=>`<button class="btn small roOk" onclick="${f}('${a}')">📄 ${l||'PDF'}</button>`;let h='';
  if(tab==='devis'){const L=byC('devis',ch.id).filter(d=>['envoye','accepte'].includes(d.statut));h=`<div class="card"><h3>💰 Devis</h3>${L.length?`<div class="list">${L.map(d=>{const t=totDevis(d);return `<div class="it"><div class="main"><div class="t">${esc(d.numero||'Devis')} ${chip(STAT_DEV[d.statut]||'',d.statut==='accepte'?'ok':'blue')}</div><div class="s">${esc(d.objet||'')} · ${dfr(d.date)}</div></div><div class="amt">${F(t.ttc)}${pdf('pdfDevis',d.id,'Voir')}</div></div>`}).join('')}</div>`:'<div class="sm mute">Le devis final apparaîtra ici dès qu\'il vous sera transmis.</div>'}</div>`}
  if(tab==='factures'){const L=byC('factures',ch.id).filter(f=>f.statut!=='brouillon'&&f.type!=='proforma');h=`<div class="card"><h3>🧾 Factures</h3>${L.length?`<div class="list">${L.map(f=>{const s=fStat(f);return `<div class="it"><div class="main"><div class="t">${esc(f.numero||'')} ${chip(s[0],s[1])}</div><div class="s">${esc(f.objet||'')} · ${dfr(f.date)}</div></div><div class="amt">${F(fTot(f).net)}${pdf('pdfFacture',f.id,'Voir')}</div></div>`}).join('')}</div>`:'<div class="sm mute">Aucune facture pour l\'instant.</div>'}</div>`}
  if(tab==='contrat'){const c=typeof contratOf==='function'&&contratOf(ch.id);h=`<div class="card"><h3>✍️ Contrat</h3>${c&&c.statut==='signe'?`<div class="row between"><div><b>${esc(c.numero||'')}</b><div class="sm mute">Signé le ${dfr(c.dateSignature)}</div></div>${pdf('pdfContrat',ch.id,'Voir le contrat')}</div>`:'<div class="sm mute">Le contrat signé apparaîtra ici.</div>'}</div>`+(typeof echHtml==='function'?echHtml(ch.id,true):'')}
  if(tab==='recus'){const L=byC('recus',ch.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));h=`<div class="card"><h3>💵 Mes reçus de paiement</h3>${L.length?`<div class="list">${L.map(r=>`<div class="it"><div class="main"><div class="t">${esc(r.numero||'')}</div><div class="s">${dfr(r.date)} · ${esc(r.mode||'')}</div></div><div class="amt">${F(num(r.montant))}${pdf('pdfRecu',r.id,'Reçu')}</div></div>`).join('')}</div><div class="row between" style="margin-top:8px"><b>Total payé</b><b>${F(sum(L,r=>num(r.montant)))}</b></div>`:'<div class="sm mute">Aucun paiement enregistré.</div>'}</div>`}
  return h+'<div class="note">Documents en lecture seule. Pour toute question, écrivez au gérant dans la messagerie.</div>'}
/* sous-traitant / corps de métier : seulement ses étapes */
const eoT4=etapesOf;etapesOf=function(cid){const L=eoT4(cid);if(!TEAM.on||TEAM.admin)return L;const iv=(TEAM.me||{}).interv||[],i=(S.intervenants||[]).find(x=>iv.includes(x.id)&&x.chantierId===cid);if(!i||['chef','chefEq','cond','mo','moe','ctrl'].includes(i.fonction))return L;
  const K=(i.etapes&&i.etapes.length?i.etapes:FNC(i.fonction).et)||[];if(!K.length)return L;return L.filter(e=>K.includes(e.lib||(typeof etMatch==='function'&&(etMatch(e.nom)||{}).k)))};
