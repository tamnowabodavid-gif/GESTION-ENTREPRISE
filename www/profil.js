/* profil.js — profil complet de chaque compte : photo, identité, téléphones de paiement (Orange Money, MTN MoMo, banque),
   contact d'urgence ; pour un fournisseur : établissement, informations légales et moyen de paiement */
if(!COLLS.includes('profils')){COLLS.push('profils');S.profils=S.profils||[]}
const pfId=()=>typeof TEAM!=='undefined'&&TEAM.on?(TEAM.admin?'gerant':TEAM.user.uid):'gerant';
const pfMoi=()=>S.profils.find(p=>p.id===pfId())||null;
const pfFour=()=>typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin&&(TEAM.me||{}).role==='fournisseur';
const pfNom=p=>p?(p.etab||[p.prenom,p.nom].filter(Boolean).join(' ')):'';
function pfAvatar(p,size=44){const n=pfNom(p)||'?',ini=n.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase(),ph=p&&(p.photo||p.logo);
  return ph?`<span class="pfav" style="width:${size}px;height:${size}px;background-image:url('${typeof imgU==='function'?imgU(ph):'/_blob/'+ph.id}')"></span>`:`<span class="pfav pfini" style="width:${size}px;height:${size}px;font-size:${Math.round(size/2.6)}px">${esc(ini)}</span>`}
function formProfil(){const p=pfMoi()||{},four=pfFour(),me=typeof TEAM!=='undefined'&&TEAM.on?(TEAM.me||{}):{};const four0=four&&!p.etab;
  const v=four?{etab:p.etab||(four0?me.nom:''),activite:p.activite||'',rccm:p.rccm||'',niu:p.niu||'',adresse:p.adresse||'',ville:p.ville||'',contact:p.contact||'',tel:p.tel||(me.tel&&typeof telAff==='function'?telAff(me.tel):''),email:p.email||'',payMode:p.payMode||'Orange Money',payNum:p.payNum||'',payTitulaire:p.payTitulaire||'',banque:p.banque||''}
    :{prenom:p.prenom||'',nom:p.nom||(me.nom||''),naissance:p.naissance||'',tel:p.tel||(me.tel&&typeof telAff==='function'?telAff(me.tel):''),om:p.om||'',momo:p.momo||'',payPref:p.payPref||'Orange Money',banque:p.banque||'',urgNom:p.urgNom||'',urgLien:p.urgLien||'',urgTel:p.urgTel||''};
  const F=four?[{type:'html',html:photoWidget('pfPh',p.logo?[p.logo]:[],'Logo ou photo de l\'établissement')},{k:'etab',label:"Nom de l'établissement",req:true},{k:'activite',label:'Activité',ph:'ex. Quincaillerie, vente de fer et ciment'},
      {k:'rccm',label:'N° RCCM'},{k:'niu',label:'NIU (numéro d\'identifiant unique)'},{k:'adresse',label:'Adresse'},{k:'ville',label:'Ville'},{k:'contact',label:'Personne à contacter'},{k:'tel',label:'Téléphone',type:'tel'},{k:'email',label:'E-mail',type:'email'},
      {type:'html',html:'<div class="secth" style="margin-top:10px">Pour recevoir vos paiements</div>'},{k:'payMode',label:'Moyen de paiement',type:'select',opts:['Orange Money','MTN Mobile Money','Virement bancaire','Espèces'].map(x=>[x,x])},{k:'payNum',label:'Numéro (Orange Money / MoMo) ou RIB',ph:'ex. 6 90 00 00 00'},{k:'payTitulaire',label:'Au nom de'},{k:'banque',label:'Banque (si virement)'}]
    :[{type:'html',html:photoWidget('pfPh',p.photo?[p.photo]:[],'Photo de profil')},{k:'prenom',label:'Prénom'},{k:'nom',label:'Nom',req:true},{k:'naissance',label:'Date de naissance',type:'date'},{k:'tel',label:'Téléphone',type:'tel'},
      {type:'html',html:'<div class="secth" style="margin-top:10px">Pour recevoir ta paie</div>'},{k:'om',label:'Numéro Orange Money',type:'tel'},{k:'momo',label:'Numéro MTN Mobile Money',type:'tel'},{k:'payPref',label:'Je préfère être payé par',type:'select',opts:['Orange Money','MTN Mobile Money','Virement bancaire','Espèces'].map(x=>[x,x])},{k:'banque',label:'Compte bancaire (facultatif)',ph:'banque et numéro de compte'},
      {type:'html',html:'<div class="secth" style="margin-top:10px">Contact en cas d\'urgence</div>'},{k:'urgNom',label:'Nom'},{k:'urgLien',label:'Lien',ph:'ex. épouse, frère, mère'},{k:'urgTel',label:'Téléphone',type:'tel'}];
  openForm({title:four?'🏪 Mon établissement':'👤 Mon profil',values:v,fields:[...F,{type:'html',html:`<div class="note">${four?'Ces informations figurent sur vos échanges avec l\'entreprise et servent à vous payer.':'Ces informations sont vues par le gérant seulement. Elles servent à te payer et à prévenir un proche en cas d\'accident.'}</div>`}],submit:'Enregistrer',
    onSave:async o=>{const ph=(PW.pfPh||[])[0]||null,lien=typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin?{uid:TEAM.user.uid,employeId:(TEAM.me||{}).employeId||'',interv:(TEAM.me||{}).interv||[],role:(TEAM.me||{}).role||''}:{role:'gerant'};
      await save('profils',{...p,...o,...(four?{logo:ph}:{photo:ph}),...lien,id:pfId(),four:!!four});toast('Profil enregistré')}})}
/* le gérant voit le profil de chacun */
function voirProfil(pid){const p=S.profils.find(x=>x.id===pid);if(!p){toast('Cette personne n\'a pas encore rempli son profil.');return}
  const L=p.four?[['Établissement',p.etab],['Activité',p.activite],['RCCM',p.rccm],['NIU',p.niu],['Adresse',[p.adresse,p.ville].filter(Boolean).join(', ')],['Contact',p.contact],['Téléphone',p.tel],['E-mail',p.email],['Paiement',[p.payMode,p.payNum].filter(Boolean).join(' · ')],['Au nom de',p.payTitulaire],['Banque',p.banque]]
    :[['Nom',pfNom(p)],['Né(e) le',p.naissance?dfr(p.naissance):''],['Téléphone',p.tel],['Orange Money',p.om],['MTN MoMo',p.momo],['Paiement préféré',p.payPref],['Banque',p.banque],['Urgence',[p.urgNom,p.urgLien&&'('+p.urgLien+')',p.urgTel].filter(Boolean).join(' ')]];
  $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><div class="row" style="gap:12px;align-items:center;margin-bottom:10px">${pfAvatar(p,56)}<div><h2 style="margin:0">${esc(pfNom(p))}</h2><div class="sm mute">${esc(p.four?'Fournisseur':(ROLES&&ROLES[p.role]||{}).l||'')}</div></div></div>
    <div class="res">${L.filter(x=>x[1]).map(([a,b])=>`<div class="r"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
    ${p.urgTel?`<a class="btn sec block" style="margin-top:10px;text-decoration:none" href="tel:${esc(String(p.urgTel).replace(/\s/g,''))}">📞 Appeler le contact d'urgence</a>`:''}
    <button class="btn block" style="margin-top:8px" onclick="closeForm()">Fermer</button></div></div>`}
const pfDe=f=>S.profils.find(p=>p.employeId===f)||null;
/* menu : Mon profil pour tout le monde */
const miPf=menuItems;menuItems=function(){const T=miPf(),it={ic:'👤',l:pfFour()?'Mon établissement':'Mon profil',f:'formProfil()'};const g=T.find(x=>x[0]==='Mon compte')||T.find(x=>x[0]==='Réglages');if(g)g[1].unshift(it);return T};
/* paie : le numéro donné par l'employé */
if(typeof fichePayer==='function'){const fpPf=fichePayer;fichePayer=async function(fid){await fpPf(fid);const f=S.fiches.find(x=>x.id===fid),p=f&&pfDe(f.employeId);if(!p)return;const z=document.querySelector('#modalRoot .modal form');if(!z)return;
  const t=[p.om&&'Orange Money '+p.om,p.momo&&'MTN MoMo '+p.momo,p.banque&&'Banque '+p.banque].filter(Boolean).join(' · ');if(t)z.insertAdjacentHTML('afterbegin',`<div class="note" style="margin-bottom:8px">📱 Numéros donnés par l'employé : <b>${esc(t)}</b>${p.payPref?' · préfère '+esc(p.payPref):''}</div>`)}}
/* le gérant voit les photos de profil dans Équipe & accès */

/* branchements du mode équipe (appelés par team2.js une fois team.js chargé) */
window.pfHook=function(){if(typeof monCompte==='function'){const mcPf=monCompte;monCompte=function(){mcPf();const m=document.querySelector('#modalRoot .modal .card');if(m){const p=pfMoi();m.insertAdjacentHTML('afterbegin',`<div style="float:right">${pfAvatar(p,48)}</div>`);m.insertAdjacentHTML('afterend',`<button class="btn block" style="margin:8px 0" onclick="closeForm();formProfil()">✏️ ${pfFour()?'Mon établissement':'Mon profil'} (photo, paiement, urgence)</button>`)}}}
if(typeof viewAcces==='function'){const vaPf=viewAcces;viewAcces=function(){let h=vaPf();(TEAM.users||[]).forEach(u=>{const p=S.profils.find(x=>x.id===u.uid);const k=`onclick="formAcces('${u.uid}')">Modifier</button>`;
  h=h.replace(k,k+`<button class="btn ghost small" onclick="voirProfil('${u.uid}')">${p?'👤 Profil':'👤 Profil non rempli'}</button>`)});return h}}};
