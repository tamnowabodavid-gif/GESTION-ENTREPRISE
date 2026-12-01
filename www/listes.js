/* listes.js — œil pour afficher le mot de passe ; listes déroulantes modifiables (ajouter, renommer, supprimer) ;
   caractéristiques des matériaux ; fonctions d'intervenants personnalisées ; type de poste (terrain / bureau) pour le pointage */
/* ---------- 👁 afficher / masquer le mot de passe pendant la saisie ---------- */
function pwEye(){document.querySelectorAll('input[type=password]:not([data-eye])').forEach(i=>{i.dataset.eye='1';
  const w=document.createElement('span');w.className='pww';i.parentNode.insertBefore(w,i);w.appendChild(i);
  const b=document.createElement('button');b.type='button';b.className='pweye';b.title='Afficher le mot de passe';b.setAttribute('aria-label','Afficher le mot de passe');b.textContent='👁';
  b.onclick=e=>{e.preventDefault();const vis=i.type==='password';i.type=vis?'text':'password';b.textContent=vis?'🙈':'👁';b.title=vis?'Masquer le mot de passe':'Afficher le mot de passe';i.focus()};w.appendChild(b)})}
new MutationObserver(()=>pwEye()).observe(document.documentElement,{childList:true,subtree:true});
/* ---------- listes déroulantes modifiables ---------- */
const LST_ALIAS={momoOp:'paiement',modePaie:'paiement',mode:'paiement',payPref:'paiement',payMode:'paiement'};
const LST_NOMS={paiement:'Moyens de paiement',metier:'Postes / métiers',unite:'Unités',meteo:'Météo',motif:'Motifs',categorie:'Catégories'};
const lstCfg=k=>((S.config||{}).listes||{})[k]||{add:[],ren:{},del:[]};
const lstLib=(k,v)=>(lstCfg(k).ren||{})[v]||v;
/* applique les ajouts, renommages et suppressions à une liste [valeur, libellé] */
function lstAppliquer(k,opts,cur){const c=lstCfg(k),del=c.del||[],ren=c.ren||{};let L=opts.filter(([v])=>!del.includes(String(v))||String(v)===String(cur)).map(([v,l])=>[v,ren[v]||l]);
  (c.add||[]).forEach(a=>{if(!L.some(([v])=>String(v)===a))L.push([a,ren[a]||a])});if(cur&&!L.some(([v])=>String(v)===String(cur)))L.push([cur,ren[cur]||cur]);return L}
/* une liste « de noms » (valeur = libellé) est modifiable ; les listes de projets, personnes, statuts… ne le sont pas */
function lstModifiable(f){if(f.type!=='select'||!Array.isArray(f.opts)||f.opts.length<3||f.noEdit)return false;if(/Id$/.test(f.k))return false;
  return f.opts.every(o=>Array.isArray(o)&&String(o[0])===String(o[1]))}
const lstKey=f=>LST_ALIAS[f.k]||f.k;
const ofL=openForm;openForm=function(o){if(o&&Array.isArray(o.fields)){const vals=o.values||{};
    o={...o,fields:o.fields.map(f=>{if(!lstModifiable(f))return f;const k=lstKey(f),base=f.opts.map(x=>[x[0],x[1]]);LSTB[k]=[...new Set([...(LSTB[k]||[]),...base.map(x=>String(x[0]))])];
      return{...f,opts:lstAppliquer(k,base,vals[f.k]??f.def),lst:k}})}}
  ofL(o);if(o&&Array.isArray(o.fields))o.fields.filter(f=>f.lst).forEach(f=>{const s=document.querySelector(`#frm select[name="${f.k}"]`);if(!s)return;const sp=s.closest('label').querySelector('span');
    if(sp&&!sp.querySelector('.lstb'))sp.insertAdjacentHTML('beforeend',` <button type="button" class="lstb" onclick="event.preventDefault();lstEditer('${f.lst}','${f.k}')">✏️ modifier la liste</button>`)})};
const LSTB={};
/* éditeur de liste (s'ouvre par-dessus le formulaire en cours) */
function lstEditer(k,champ){if(typeof isTeamUser==='function'&&isTeamUser()){toast('Seul le gérant modifie les listes.');return}
  const c=lstCfg(k),base=LSTB[k]||[],all=[...new Set([...base,...(c.add||[])])];
  let r=document.getElementById('lstRoot');if(!r){r=document.createElement('div');r.id='lstRoot';document.body.appendChild(r)}
  r.innerHTML=`<div class="modal-bg" style="z-index:1200" onclick="if(event.target===this)lstFermer()"><div class="modal"><h2>✏️ ${esc(LST_NOMS[k]||'Liste')}</h2>
    <div class="sm mute" style="margin-bottom:8px">Ajoute un élément qui manque, renomme-le ou retire-le de la liste. Les fiches déjà enregistrées ne changent pas.</div>
    <div class="list">${all.map(v=>{const d=(c.del||[]).includes(v),perso=!base.includes(v);return `<div class="it"><div class="main"><div class="t" style="${d?'opacity:.5;text-decoration:line-through':''}">${esc(lstLib(k,v))} ${perso?chip('ajouté','blue'):''}</div>${lstLib(k,v)!==v?`<div class="s">à l'origine : ${esc(v)}</div>`:''}</div>
      <div class="row" style="gap:4px">${d?`<button class="btn sec small" onclick="lstOp('${k}','res',${esc(JSON.stringify(v))},'${champ}')">Remettre</button>`:`<button class="btn ghost small" title="Renommer" onclick="lstOp('${k}','ren',${esc(JSON.stringify(v))},'${champ}')">✏️</button><button class="btn ghost small" title="Supprimer" onclick="lstOp('${k}','del',${esc(JSON.stringify(v))},'${champ}')">🗑</button>`}</div></div>`}).join('')}</div>
    <div class="row" style="gap:6px;margin-top:10px"><input id="lstNv" placeholder="Nouvel élément (ex. Informaticien)" style="flex:1"><button class="btn" onclick="lstOp('${k}','add',null,'${champ}')">＋ Ajouter</button></div>
    <button class="btn sec block" style="margin-top:12px" onclick="lstFermer()">Terminé</button></div></div>`}
function lstFermer(){const r=document.getElementById('lstRoot');if(r)r.innerHTML=''}
async function lstOp(k,op,v,champ){const L={...((S.config||{}).listes||{})},c={add:[...(lstCfg(k).add||[])],ren:{...(lstCfg(k).ren||{})},del:[...(lstCfg(k).del||[])]};
  if(op==='add'){const t=($('#lstNv').value||'').trim();if(!t){toast("Écris le nom de l'élément");return}if([...(LSTB[k]||[]),...c.add].some(x=>x.toLowerCase()===t.toLowerCase()||lstLib(k,x).toLowerCase()===t.toLowerCase())){toast('Cet élément existe déjà');return}c.add.push(t);v=t}
  if(op==='ren'){const t=prompt('Nouveau nom :',lstLib(k,v));if(!t||!t.trim())return;if(t.trim()===v)delete c.ren[v];else c.ren[v]=t.trim()}
  if(op==='del'){if((LSTB[k]||[]).includes(v))c.del.push(v);else c.add=c.add.filter(x=>x!==v)}
  if(op==='res')c.del=c.del.filter(x=>x!==v);
  L[k]=c;await saveConfig({listes:L});
  /* met à jour la liste du formulaire ouvert sans le fermer */
  const s=document.querySelector(`#frm select[name="${champ}"]`);if(s){const cur=op==='add'?v:s.value,base=(LSTB[k]||[]).map(x=>[x,x]);s.innerHTML=lstAppliquer(k,base,cur).map(([ov,ol])=>`<option value="${esc(ov)}" ${String(ov)===String(cur)?'selected':''}>${esc(ol)}</option>`).join('')}
  lstEditer(k,champ);toast(op==='add'?'Ajouté à la liste':op==='del'?'Retiré de la liste':'Liste mise à jour')}
/* ---------- matériaux : caractéristiques ---------- */
const artL=art;art=function(ref){const a=artL(ref);if(!a)return a;if(a.custom){const x=S.articles.find(y=>y.id===a.id);return{...a,car:(x&&x.car)||''}}return{...a,car:(S.artOv[ref]||{}).car||''}};
{const fa=formArticle;formArticle=function(id){fa(id);const a=id?S.articles.find(x=>x.id===id):null,frm=$('#frm');if(!frm)return;const nom=frm.elements.nom.closest('label');
  nom.insertAdjacentHTML('afterend',`<label class="f"><span>Caractéristiques (dimensions, résistance, couleur, norme…)</span><textarea name="car" id="artCar" placeholder="ex. 15×20×40 cm, creux, 3 alvéoles">${esc((a&&a.car)||'')}</textarea></label>`);
  const sub=frm.onsubmit;frm.onsubmit=async ev=>{ev.preventDefault();const car=($('#artCar').value||'').trim();ARTCAR.v=car;return sub(ev)}}}
const ARTCAR={v:null};
{const sv=save;save=async function(c,o){if(c==='articles'&&ARTCAR.v!==null&&o){o={...o,car:ARTCAR.v};ARTCAR.v=null}return sv(c,o)}}
{const fp=formPrix;formPrix=function(ref){fp(ref);const frm=$('#frm');if(!frm)return;const a=art(ref);frm.elements.nom.closest('label').insertAdjacentHTML('afterend',`<label class="f"><span>Caractéristiques (dimensions, résistance, couleur, norme…)</span><textarea name="car" id="artCar">${esc(a.car||'')}</textarea></label>`);
  const sub=frm.onsubmit;frm.onsubmit=async ev=>{ev.preventDefault();const car=($('#artCar').value||'').trim(),ov={...(S.artOv[ref]||{})};if(car)ov.car=car;else delete ov.car;if(Object.keys(ov).length)S.artOv[ref]=ov;else delete S.artOv[ref];return sub(ev)}}}
/* ---------- fonctions des intervenants : ajouter, renommer, retirer ---------- */
const FONC0=FONCTIONS.map(f=>f.k);
function foncSync(){const c=lstCfg('fonctions'),ren=c.ren||{};
  (c.perso||[]).forEach(p=>{const f=FONCTIONS.find(x=>x.k===p.k);if(f)Object.assign(f,{l:p.l,ic:p.ic||'👤',grp:p.grp});else FONCTIONS.push({k:p.k,ic:p.ic||'👤',l:p.l,niv:p.grp==='Administration du bureau'?0:p.grp==='Partenaires et fournisseurs'?10:8,grp:p.grp,docs:['etMetier','pointMoi','msgCh','msgPrive'],perso:true})});
  FONCTIONS.forEach(f=>{if(FONC0.includes(f.k)){if(!f.l0)f.l0=f.l;f.l=ren[f.k]||f.l0}f.cache=(c.del||[]).includes(f.k)})}
{const rd=render;render=function(){try{foncSync()}catch(e){}return rd.apply(this,arguments)}}
/* le choix de la fonction : les fonctions retirées sont masquées, et on peut en ajouter */
{const st=intStep;intStep=function(){foncSync();const C=FONCTIONS.filter(f=>f.cache),G={};C.forEach(f=>{G[f.k]=f.grp;f.grp='__cache'});try{st()}finally{C.forEach(f=>f.grp=G[f.k])}
  if(INT&&INT.step===1){const m=document.querySelector('#modalRoot .modal');if(m&&!m.querySelector('.fnadd')&&!(typeof isTeamUser==='function'&&isTeamUser()))m.querySelector('.srch').insertAdjacentHTML('afterend',`<div class="row fnadd" style="gap:6px;margin:6px 0"><button class="btn sec small" onclick="formFonction()">＋ Nouvelle fonction</button><button class="btn ghost small" onclick="gererFonctions()">✏️ Modifier la liste</button></div>`)}}}
function formFonction(k){const c=lstCfg('fonctions'),p=k?((c.perso||[]).find(x=>x.k===k)||FONCTIONS.find(x=>x.k===k)):null;
  openForm({title:p?'Modifier la fonction':'Nouvelle fonction',values:p?{l:p.l,ic:p.ic,grp:p.grp}:{grp:'Administration du bureau',ic:'💼'},
    fields:[{k:'l',label:'Nom de la fonction',req:true,ph:'ex. Informaticien, Agent de communication, Agent marketing'},{k:'ic',label:'Icône (un émoji)',ph:'💻'},{k:'grp',label:'Groupe',type:'select',noEdit:true,opts:GRPS.map(g=>[g,g])}],
    onSave:async o=>{const L={...((S.config||{}).listes||{})},cf={...lstCfg('fonctions')};
      if(k&&FONC0.includes(k)){cf.ren={...(cf.ren||{}),[k]:o.l}}else{const kk=k||'p'+Date.now().toString(36);cf.perso=[...(cf.perso||[]).filter(x=>x.k!==kk),{k:kk,l:o.l,ic:o.ic||'👤',grp:o.grp}]}
      L.fonctions=cf;await saveConfig({listes:L});foncSync();toast(k?'Fonction modifiée':'Fonction ajoutée');if(INT&&INT.step===1)setTimeout(intStep,50)}})}
function gererFonctions(){foncSync();const c=lstCfg('fonctions');
  $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>✏️ Fonctions</h2><div class="sm mute" style="margin-bottom:8px">Renomme, retire ou remets une fonction. Les intervenants déjà enregistrés gardent la leur.</div>
    ${GRPS.map(g=>`<div class="secth">${esc(g)}</div><div class="list">${FONCTIONS.filter(f=>f.grp===g).map(f=>`<div class="it"><div class="main"><div class="t" style="${f.cache?'opacity:.5;text-decoration:line-through':''}">${f.ic} ${esc(f.l)} ${f.perso?chip('ajoutée','blue'):''}</div></div>
      <div class="row" style="gap:4px">${f.cache?`<button class="btn sec small" onclick="foncOp('${f.k}','res')">Remettre</button>`:`<button class="btn ghost small" onclick="formFonction('${f.k}')">✏️</button><button class="btn ghost small" onclick="foncOp('${f.k}','del')">🗑</button>`}</div></div>`).join('')}</div>`).join('')}
    <button class="btn block" style="margin-top:12px" onclick="formFonction()">＋ Nouvelle fonction</button><button class="btn sec block" style="margin-top:8px" onclick="closeForm();if(INT&&INT.step===1)intStep()">Terminé</button></div></div>`}
async function foncOp(k,op){const L={...((S.config||{}).listes||{})},cf={...lstCfg('fonctions')};
  if(op==='del'){if(FONC0.includes(k))cf.del=[...new Set([...(cf.del||[]),k])];else cf.perso=(cf.perso||[]).filter(x=>x.k!==k)}
  if(op==='res')cf.del=(cf.del||[]).filter(x=>x!==k);L.fonctions=cf;await saveConfig({listes:L});
  if(op==='del'&&!FONC0.includes(k)){const i=FONCTIONS.findIndex(f=>f.k===k);if(i>=0)FONCTIONS.splice(i,1)}foncSync();gererFonctions()}
/* « Partenaire » et « Sous-traitant » : une seule fonction, Sous-traitant */
{const fs0=foncSync;foncSync=function(){fs0();const f=FONCTIONS.find(x=>x.k==='part');if(f&&!(lstCfg('fonctions').ren||{}).part){f.l='Sous-traitant';f.cache=!(lstCfg('fonctions').montrerPart)}}}
/* ---------- personnel : type de poste pour le pointage ---------- */
const POSTES={terrain:'🦺 Terrain : pointe sur le chantier',bureau:'🏢 Bureau : pointe au bureau',aucun:'Pas de pointage'};
const posteDe=e=>e?(e.poste||((e.chantierId||'bureau')==='bureau'?'bureau':'terrain')):'';
{const fe=formEmploye;formEmploye=function(id,lieu){fe(id,lieu);const e=id?S.employes.find(x=>x.id===id):null,frm=$('#frm');if(!frm)return;const s=frm.elements.chantierId;if(!s)return;
  s.closest('label').insertAdjacentHTML('beforebegin',`<label class="f"><span>Type de poste (pointage)</span><select id="empPoste">${Object.entries(POSTES).map(([k,l])=>`<option value="${k}" ${posteDe(e||{chantierId:lieu||ui.cid||'bureau'})===k?'selected':''}>${l}</option>`).join('')}</select></label>`);
  const ps=$('#empPoste'),maj=()=>{if(ps.value==='bureau')s.value='bureau';s.closest('label').style.display=ps.value==='aucun'?'none':''};ps.onchange=maj;maj();
  if(e)frm.querySelector('.row').insertAdjacentHTML('beforebegin',`<button type="button" class="btn sec block" style="margin-bottom:10px" onclick="closeForm();ui.espEmp='${e.id}';ui.espTab='temps';go('espace')">🗓 Feuille de temps, fiches de paie et revenus</button>`);
  const sub=frm.onsubmit;frm.onsubmit=async ev=>{ev.preventDefault();EMPPOSTE.v=ps.value;return sub(ev)}}}
const EMPPOSTE={v:null};
{const sv=save;save=async function(c,o){if(c==='employes'&&EMPPOSTE.v!==null&&o){o={...o,poste:EMPPOSTE.v};if(EMPPOSTE.v==='bureau')o.chantierId='bureau';EMPPOSTE.v=null}return sv(c,o)}}
/* pointage : un poste « sans pointage » ne pointe pas ; un poste de bureau pointe au bureau */
{const pt=pointer;pointer=function(eid,force){const e=S.employes.find(x=>x.id===eid);if(e&&e.poste==='aucun'){toast(`${e.nom} : ce poste n'a pas de pointage.`);return}
  if(e&&e.poste==='bureau'&&(e.chantierId||'bureau')!=='bureau'){const o={...e,chantierId:'bureau'};const i=S.employes.indexOf(e);S.employes[i]=o;const r=pt(eid,force);S.employes[i]=e;return r}return pt(eid,force)}}
{const vp=viewPointage;viewPointage=function(){const E=S.employes,i=E.filter(e=>e.poste==='aucun');if(!i.length)return vp();S.employes=E.filter(e=>e.poste!=='aucun');try{return vp()}finally{S.employes=E}}}
const stL=document.createElement('style');stL.textContent=`.pww{position:relative;display:block}.pww input{width:100%;padding-right:44px}.pweye{position:absolute;right:4px;top:50%;transform:translateY(-50%);border:0;background:transparent;font-size:18px;padding:6px 8px;cursor:pointer;line-height:1}
.lstb{border:0;background:transparent;color:var(--acc);font-size:12px;padding:0 4px;cursor:pointer;text-decoration:underline}`;document.head.appendChild(stL);

/* ---------- relevé des erreurs (pour comprendre un problème signalé) ---------- */
function errNote(m){m=String(m||'');if(!m||/ResizeObserver|Script error|Failed to load resource|ERR_/.test(m))return;
  try{const L=JSON.parse(localStorage.getItem('ge_errs')||'[]');L.unshift({t:Date.now(),m:m.slice(0,300),v:(typeof ui!=='undefined'&&ui.view)||''});localStorage.setItem('ge_errs',JSON.stringify(L.slice(0,20)))}catch(_){}
  try{toast('⚠️ Problème : '+m.slice(0,140))}catch(_){}}
window.addEventListener('error',e=>errNote(e.message));
window.addEventListener('unhandledrejection',e=>{const r=e.reason;errNote((r&&(r.message||r.code))||String(r))});
function voirDiag(){let L=[];try{L=JSON.parse(localStorage.getItem('ge_errs')||'[]')}catch(_){}
  const qui=typeof TEAM!=='undefined'&&TEAM.on?(TEAM.admin?'Gérant (mode équipe)':'Membre : '+((TEAM.me||{}).nom||'')):(typeof mode!=='undefined'&&mode==='db'?'Claude':'Données de cet appareil (sans compte)');
  const t=`Version ${typeof APP_VERSION!=='undefined'?APP_VERSION:'?'} · ${qui} · ${navigator.userAgent.slice(0,80)}\n`+(L.length?L.map(x=>`${new Date(x.t).toLocaleString('fr-FR')} [${x.v}] ${x.m}`).join('\n'):'Aucune erreur relevée.');
  $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>🩺 Diagnostic</h2><div class="sm mute" style="margin-bottom:8px">Envoie une capture de cet écran si quelque chose ne marche pas.</div>
    <pre class="notr" style="white-space:pre-wrap;font-size:12px;background:var(--bg);padding:10px;border-radius:10px;max-height:50vh;overflow:auto">${esc(t)}</pre>
    <div class="row" style="gap:6px"><button class="btn sec" style="flex:1" onclick="copier(${esc(JSON.stringify(t))})">📋 Copier</button><button class="btn ghost" onclick="localStorage.removeItem('ge_errs');closeForm()">Effacer</button></div>
    <button class="btn block" style="margin-top:8px" onclick="closeForm()">Fermer</button></div></div>`}
document.addEventListener('DOMContentLoaded',()=>{const mi=menuItems;menuItems=function(){const T=mi(),a=T.find(x=>x[0]==='Assistance');(a?a[1]:T[T.length-1][1]).push({ic:'🩺',l:'Diagnostic',f:'voirDiag()'});return T}});

/* ---------- écran du téléphone : ne jamais passer sous les barres du système, ne jamais dépasser à droite ---------- */
function ecranAjuster(){try{const nat=typeof isNative==='function'&&isNative();if(!nat)return;
  const sousBarres=Math.abs(window.innerHeight-screen.height)<6||Math.abs(window.innerHeight*devicePixelRatio-screen.height*devicePixelRatio)<6;
  document.documentElement.classList.toggle('e2e',sousBarres)}catch(e){}}
window.addEventListener('resize',ecranAjuster);document.addEventListener('DOMContentLoaded',ecranAjuster);setTimeout(ecranAjuster,500);
{const st=document.createElement('style');st.textContent=`html,body{max-width:100%;overflow-x:hidden}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
#title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.modal{max-width:min(540px,100vw)!important}.modal *{max-width:100%}.modal .drr,.modal .drr *{max-width:none}
html.e2e header,html.e2e .top,html.e2e #hdr{padding-top:max(env(safe-area-inset-top,0px),28px)}
html.e2e .modal{padding-bottom:calc(22px + max(env(safe-area-inset-bottom,0px),56px));max-height:calc(92vh - 28px)}html.e2e .bnav{padding-bottom:max(env(safe-area-inset-bottom,0px),48px)}
html.e2e .drw{padding-top:28px;padding-bottom:56px}html.e2e .fab{bottom:calc(84px + 48px)}`;document.head.appendChild(st)}
