/* acces2.js — accès détaillés : pour chaque rubrique, voir / ajouter / modifier-supprimer / télécharger, cochés un par un ;
   fonctions (rôles) modifiables avec leurs droits par défaut ; droits de discussion (gérant, entreprise, projet) ;
   pointage selon le poste (terrain, bureau) ; fournisseur relié automatiquement à sa fiche */
const DROITS=[
  {k:'apercu',ic:'🏠',l:'Aperçu et graphiques',cat:'Projet',c:[],t:['apercu','graphes'],o:'vt'},
  {k:'etapes',ic:'🧱',l:'Étapes et avancement',cat:'Projet',c:['etapes','historique'],t:['etapes'],o:'vamt'},
  {k:'journal',ic:'📓',l:'Journal de chantier',cat:'Projet',c:['journal','historique'],t:['journal'],o:'vamt'},
  {k:'rapports',ic:'📋',l:'Rapports du jour',cat:'Projet',c:['rapports'],t:['rapj'],o:'vamt'},
  {k:'dossier',ic:'📁',l:'Dossier du projet (pièces)',cat:'Projet',c:['pieces'],t:['dossier'],o:'vamt'},
  {k:'etudes',ic:'📐',l:'Plans et études (3D, plans, notes de calcul)',cat:'Projet',c:['docsprj'],t:['etudes'],o:'vamt'},
  {k:'equipe',ic:'⏱️',l:"Pointage de l'équipe du chantier",cat:'Équipe',c:['employes','pointages'],t:['pointage'],o:'vamt'},
  {k:'demandes',ic:'🧾',l:'Demandes de matériel',cat:'Matériaux',c:['demandes'],t:['demandes'],o:'vamt'},
  {k:'achats',ic:'🛒',l:'Achats',cat:'Matériaux',c:['achats'],t:['achats'],o:'vamt'},
  {k:'stock',ic:'📦',l:'Stock (entrées, sorties, inventaire)',cat:'Matériaux',c:['achats','mouvements','stockcfg'],t:['stock'],o:'vamt'},
  {k:'cmd',ic:'📨',l:'Demandes de prix et bons de commande',cat:'Matériaux',c:['dprix','bons'],t:['commandes'],o:'vamt'},
  {k:'devis',ic:'💰',l:'Devis (versions finales)',cat:'Argent',c:['devis'],t:['devis'],o:'vt'},
  {k:'devisEdit',ic:'✏️',l:'Assistant de devis (préparer, modifier)',cat:'Argent',c:['devis'],t:['devis'],o:'v'},
  {k:'contrat',ic:'✍️',l:'Contrat et échéances',cat:'Argent',c:['contrats'],t:['contrat'],o:'vt'},
  {k:'factures',ic:'🧾',l:'Factures',cat:'Argent',c:['factures'],t:['factures'],o:'vt'},
  {k:'recus',ic:'💵',l:'Reçus de paiement',cat:'Argent',c:['recus'],t:['recus'],o:'vt'},
  {k:'messages',ic:'💬',l:'Discussion du projet',cat:'Messages',c:['messages'],t:['messages'],o:'va'}];
const DCOLS=[['v','👁️','Voir'],['a','✍️','Ajouter'],['m','✏️','Modifier'],['t','⬇️','Télécharger']];
const DCATS=['Projet','Équipe','Matériaux','Argent'];
/* les nouvelles rubriques passent en premier ; les anciens groupes restent pour les comptes pas encore convertis */
{const old={...GROUPS};Object.keys(GROUPS).forEach(k=>delete GROUPS[k]);DROITS.forEach(d=>GROUPS[d.k]={l:d.ic+' '+d.l,c:d.c,t:d.t});
  Object.entries(old).forEach(([k,v])=>{if(!GROUPS[k])GROUPS[k]={...v,old:true}})}
const OLD2NEW={travaux:['etapes','journal'],equipe:['equipe'],dossier:['dossier'],messages:['messages'],rapports:['rapports'],demandes:['demandes'],argentClient:['devis','contrat','factures','recus'],magasin:['stock','achats','cmd'],commandes:[],etudes:['etudes'],devisEdit:['devisEdit']};
function deriveDroits(u){const d={apercu:'vt'},W=u.ecrit||ECRIT_DEF[u.role]||[];(u.groups||[]).forEach(g=>(OLD2NEW[g]||(DROITS.find(x=>x.k===g)?[g]:[])).forEach(k=>{const D=DROITS.find(x=>x.k===k);if(!D)return;
  let f='v'+(W.includes(g)?'am':'')+'t';f=[...f].filter(c=>D.o.includes(c)).join('');d[k]=[...new Set([...(d[k]||''),...f])].join('')}));return d}
/* champs enregistrés sur le compte, calculés à partir des cases cochées */
function champsDroits(dr,msg){const has=c=>DROITS.filter(d=>(dr[d.k]||'').includes(c)).map(d=>d.k),cl=K=>[...new Set([].concat(...K.map(k=>(GROUPS[k]||{c:[]}).c)))];
  const groups=has('v'),ecrit=[...new Set([...has('a'),...has('m'),...(groups.includes('devisEdit')?['devisEdit']:[])])],collsA=cl(has('a')),collsM=cl(has('m'));
  return{groups,ecrit,colls:gColls(groups),collsA,collsM,collsW:[...new Set([...collsA,...collsM,...(groups.includes('devisEdit')?['devis']:[])])],dl:has('t'),msgG:!!msg.g,msgE:!!msg.e,msgP:(dr.messages||'').includes('a')}}
/* ---------- fonctions (rôles) et droits par défaut ---------- */
const PROJ={apercu:'vt',etapes:'v',journal:'v',dossier:'vt',etudes:'vamt',messages:'va'};
const ROLES_DEF={
  chef:{l:'Chef de chantier',pt:'terrain',pos:1,d:{apercu:'vt',etapes:'vamt',journal:'vamt',rapports:'vamt',dossier:'vt',etudes:'vt',equipe:'vam',demandes:'vamt',stock:'v',messages:'va'},msg:{g:1,e:1}},
  conducteur:{l:'Conducteur des travaux',pt:'terrain',pos:1,d:{apercu:'vt',etapes:'vamt',journal:'vamt',rapports:'vamt',dossier:'vt',etudes:'vt',equipe:'vam',demandes:'vamt',stock:'v',achats:'vt',cmd:'vt',messages:'va'},msg:{g:1,e:1}},
  ctrl:{l:'Contrôleur des travaux',pt:'terrain',d:{apercu:'vt',etapes:'vt',journal:'vat',rapports:'vt',dossier:'vt',etudes:'vt',messages:'va'},msg:{g:1,e:1}},
  ouvrier:{l:'Ouvrier',pt:'terrain',d:{etapes:'v',etudes:'v',messages:'va'},msg:{g:1,e:1}},
  magasinier:{l:'Magasinier',pt:'terrain',d:{stock:'vamt',achats:'vt',cmd:'vt',demandes:'vat',messages:'va'},msg:{g:1,e:1}},
  architecte:{l:'Architecte',pt:'',d:{...PROJ},msg:{g:1,e:1}},
  ingStruct:{l:'Ingénieur structure',pt:'',d:{...PROJ},msg:{g:1,e:1}},
  secretaire:{l:'Secrétaire',pt:'bureau',d:{dossier:'vamt',devis:'vt',contrat:'vt',factures:'vt',recus:'vt',messages:'va'},msg:{g:1,e:1}},
  comptable:{l:'Comptable',pt:'bureau',d:{achats:'vt',cmd:'vt',devis:'vt',contrat:'vt',factures:'vt',recus:'vt',messages:'va'},msg:{g:1,e:1}},
  client:{l:"Maître d'ouvrage (client)",pt:'',pos:1,d:{apercu:'vt',etapes:'v',dossier:'vt',etudes:'vt',devis:'vt',contrat:'vt',factures:'vt',recus:'vt',messages:'va'},msg:{g:1,e:0}},
  fournisseur:{l:'Fournisseur',pt:'',d:{},msg:{g:1,e:0}},
  partenaire:{l:'Sous-traitant',pt:'',d:{apercu:'v',etapes:'vam',journal:'va',etudes:'vt',messages:'va'},msg:{g:1,e:1}}};
const ROLES_ANC={collab:'Collaborateur (ancien : choisis Architecte ou Ingénieur structure)'};
const PTL={terrain:'🦺 Terrain (pointe sur le chantier)',bureau:'🏢 Bureau (pointe au bureau)','':'Pas de pointage'};
function rolesSync(){const C=(S.config||{}).roles||{},keys=[...new Set([...Object.keys(ROLES_DEF),...Object.keys(C)])];
  keys.forEach(k=>{const b=ROLES_DEF[k]||{l:k,pt:'',d:{},msg:{g:1,e:1}},o=C[k]||{};const r={l:o.l||b.l,pt:o.pt!=null?o.pt:b.pt,pos:o.pos!=null?!!o.pos:!!b.pos,d:o.d||b.d,msg:o.msg||b.msg,del:!!o.del,perso:!ROLES_DEF[k]};
    ROLES[k]={...r,g:Object.keys(r.d)};ECRIT_DEF[k]=Object.keys(r.d).filter(x=>/[am]/.test(r.d[x]))});
  Object.entries(ROLES_ANC).forEach(([k,l])=>{if(ROLES[k])ROLES[k]={...ROLES[k],l,anc:true}});
  ROLES_POINT.length=0;Object.entries(ROLES).forEach(([k,r])=>{if(r.pt)ROLES_POINT.push(k)})}
rolesSync();
const roleR=k=>ROLES[k]||{l:k,pt:'',d:{},msg:{g:1,e:1}};
const roleOpts=cur=>Object.entries(ROLES).filter(([k,r])=>k===cur||(!r.del&&!r.anc)).map(([k,r])=>`<option value="${k}" ${k===cur?'selected':''}>${esc(r.l)}</option>`).join('');
/* ---------- grille des droits ---------- */
function droitsGrid(p,dr){const row=d=>{const f=dr[d.k]||'';return `<div class="drr"><span>${d.ic} ${esc(d.l)}</span>${DCOLS.map(([c])=>d.o.includes(c)?`<label><input type="checkbox" class="${p}D" data-k="${d.k}" data-c="${c}" ${f.includes(c)?'checked':''} onchange="drDep(this,'${p}')"></label>`:'<i></i>').join('')}</div>`};
  return `<div class="drg"><div class="drr drh"><span></span>${DCOLS.map(([c,ic,l])=>`<button type="button" title="Tout cocher ou décocher : ${l}" onclick="drCol('${p}','${c}')">${ic}<small>${l}</small></button>`).join('')}</div>
    ${DCATS.map(cat=>`<div class="drcat">${cat}</div>`+DROITS.filter(d=>d.cat===cat).map(row).join('')).join('')}</div>`}
function msgGrid(p,dr,msg){const m=dr.messages||'';return `<div class="drg drm"><div class="drr"><span>💬 Discussion du projet</span><label><input type="checkbox" class="${p}D" data-k="messages" data-c="v" ${m.includes('v')?'checked':''} onchange="drDep(this,'${p}')"> voir</label><label><input type="checkbox" class="${p}D" data-k="messages" data-c="a" ${m.includes('a')?'checked':''} onchange="drDep(this,'${p}')"> écrire</label></div>
  <div class="drr"><span>📢 Discussion de l'entreprise (Général)</span><label class="sm mute">voit toujours</label><label><input type="checkbox" id="${p}Me" ${msg.e?'checked':''}> écrire</label></div>
  <div class="drr"><span>👔 Messages privés avec toi (gérant)</span><label class="sm mute">voit tes messages</label><label><input type="checkbox" id="${p}Mg" ${msg.g?'checked':''}> écrire</label></div></div>`}
function drDep(el,p){const k=el.dataset.k,c=el.dataset.c,R=[...document.querySelectorAll(`.${p}D[data-k="${k}"]`)];
  if(c!=='v'&&el.checked)R.forEach(x=>{if(x.dataset.c==='v')x.checked=true});if(c==='v'&&!el.checked)R.forEach(x=>x.checked=false)}
function drCol(p,c){const L=[...document.querySelectorAll(`.${p}D[data-c="${c}"]`)].filter(x=>x.dataset.k!=='messages'),on=!L.every(x=>x.checked);L.forEach(x=>{x.checked=on;drDep(x,p)})}
function drLire(p){const d={};document.querySelectorAll(`.${p}D:checked`).forEach(x=>{d[x.dataset.k]=(d[x.dataset.k]||'')+x.dataset.c});return{d,msg:{g:!!($('#'+p+'Mg')||{}).checked,e:!!($('#'+p+'Me')||{}).checked}}}
function drMettre(p,dr,msg){document.querySelectorAll(`.${p}D`).forEach(x=>x.checked=(dr[x.dataset.k]||'').includes(x.dataset.c));const g=$('#'+p+'Mg'),e=$('#'+p+'Me');if(g)g.checked=!!msg.g;if(e)e.checked=!!msg.e}
const userMsg=u=>({g:u.msgG!==false,e:u.msgE!==false});
/* ---------- formulaire d'accès ---------- */
formAcces=function(uid){rolesSync();const u=uid?TEAM.users.find(x=>x.uid===uid):null,role=u?u.role:'ouvrier',R=roleR(role),dr=u?(u.droits||deriveDroits(u)):R.d,msg=u?userMsg(u):R.msg,
  pt=u?(u.pt!==undefined?u.pt:(R.pt||'')):R.pt,chs=u?(u.chantiers||[]):(ui.cid?[ui.cid]:[]),E=S.employes.filter(e=>e.actif!==false),I=(S.intervenants||[]).filter(i=>i.actif!==false),sel=(u&&u.interv||[])[0]||'',
  C=S.chantiers.filter(c=>c.statut!=='fini'||chs.includes(c.id));
  $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal acm"><h2>${u?'Modifier l\'accès':'Donner un accès'}</h2>
    <label class="f"><span>Personne de ta liste du personnel</span><select id="acE" onchange="acPick()"><option value="">— Personne extérieure —</option>${E.map(e=>`<option value="${e.id}" ${u&&u.employeId===e.id?'selected':''}>${esc(e.nom)} · ${esc(e.metier||'')}</option>`).join('')}</select></label>
    <label class="f"><span>Ou intervenant d'un projet (client, fournisseur, sous-traitant…)</span><select id="acI" onchange="acPickI()"><option value="">—</option>${I.map(i=>`<option value="${i.id}" ${sel===i.id?'selected':''}>${esc(i.nom)} · ${esc(FNC(i.fonction).l)} · ${esc((S.chantiers.find(c=>c.id===i.chantierId)||{}).nom||'')}</option>`).join('')}</select></label>
    <label class="f"><span>Nom</span><input id="acN" value="${esc(u?u.nom:'')}"></label>
    <label class="f"><span>Numéro de téléphone (identifiant de connexion)</span><input id="acT" type="tel" value="${esc(u?telAff(u.tel):'')}" ${u?'disabled':''} placeholder="6XX XX XX XX" oninput="acTelChk()"></label>${u?'<div class="note" style="margin:-4px 0 10px">🔑 Modifier la fonction ou les droits ne change pas son code. Pour lui en donner un nouveau, utilise « Nouveau code ».</div>':''}
    <label class="f"><span>Fonction <button type="button" class="lstb" onclick="event.preventDefault();gererRoles(true)">✏️ modifier la liste</button></span><select id="acR" onchange="acRole()">${roleOpts(role)}</select></label>
    <label class="f"><span>Pointage</span><select id="acP">${Object.entries(PTL).map(([k,l])=>`<option value="${k}" ${pt===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <div class="f"><span class="lbl">Chantiers</span><div class="chkl">${C.map(c=>`<label class="chk"><input type="checkbox" class="acC" value="${c.id}" ${chs.includes(c.id)?'checked':''}> ${esc(c.nom)}</label>`).join('')||'<span class="sm mute">Aucun chantier.</span>'}</div></div>
    <div class="f"><span class="lbl">Ce qu'il peut faire, rubrique par rubrique</span>${droitsGrid('ac',dr)}
      <div class="note">👁️ voir · ✍️ ajouter (créer) · ✏️ modifier et supprimer · ⬇️ télécharger en PDF, Word ou Excel. Touche un titre de colonne pour tout cocher. Sans ✍️ ni ✏️, la rubrique est en lecture seule.</div></div>
    <div class="f"><span class="lbl">Discussions</span>${msgGrid('ac',dr,msg)}</div>
    <div class="f"><span class="lbl">Autre droit</span><label class="chk"><input type="checkbox" id="acPos" ${(u?(u.posOk!=null?u.posOk:R.pos):R.pos)?'checked':''}> 📍 Peut enregistrer la première position du chantier (pour le pointage)</label></div>
    ${u?'':`<label class="f"><span>Code à 6 chiffres</span><input id="acK" inputmode="numeric" value="${String(Math.floor(100000+Math.random()*900000))}"></label>`}
    <div class="row" style="margin-top:6px"><button class="btn sec" onclick="closeForm()">Annuler</button><button class="btn" style="flex:1" id="acOk" onclick="acSave('${uid||''}')">${u?'Enregistrer':'Créer l\'accès'}</button></div></div></div>`};
function acTelChk(){const t=$('#acT'),k=$('#acK');if(!t||t.disabled||!k)return;const n=normTel(t.value),o=n.length>=9&&(TEAM.users||[]).find(u=>!u.remplacePar&&normTel(u.tel)===n);let b=$('#acEx');
  if(!o){if(b)b.remove();k.closest('label').style.display='';$('#acOk').textContent="Créer l'accès";return}
  if(!b){t.closest('label').insertAdjacentHTML('afterend','<div class="note" id="acEx" style="margin:-4px 0 10px"></div>');b=$('#acEx')}
  b.innerHTML=`🔑 Ce numéro a déjà un compte : <b>${esc(o.nom)}</b> (${esc(roleR(o.role).l)}${o.actif===false?', désactivé':''}). Enregistrer mettra à jour son accès : <b>son code reste le même</b>.`;k.closest('label').style.display='none';$('#acOk').textContent='Mettre à jour son accès'}
acRole=function(){const r=roleR($('#acR').value);drMettre('ac',r.d,r.msg);const p=$('#acP');if(p)p.value=r.pt||'';const q=$('#acPos');if(q)q.checked=!!r.pos};
const metRole=m=>{m=String(m||'');const c=Object.entries(ROLES).find(([k,r])=>!r.del&&r.l.toLowerCase()===m.toLowerCase());if(c)return c[0];
  return /conducteur/i.test(m)?'conducteur':/chef/i.test(m)?'chef':/contr[ôo]leur/i.test(m)?'ctrl':/magasin/i.test(m)?'magasinier':/architect/i.test(m)?'architecte':/ing[ée]nieur/i.test(m)?'ingStruct':/secr[ée]taire/i.test(m)?'secretaire':/comptab/i.test(m)?'comptable':'ouvrier'};
acPick=function(){const e=S.employes.find(x=>x.id===$('#acE').value);if(!e)return;if(!$('#acN').value)$('#acN').value=e.nom||'';const t=$('#acT');if(t&&!t.disabled&&!t.value)t.value=e.tel||'';
  if(e.chantierId)document.querySelectorAll('.acC').forEach(x=>{if(x.value===e.chantierId)x.checked=true});$('#acR').value=metRole(e.metier);acRole();
  if(e.poste)$('#acP').value=e.poste==='aucun'?'':e.poste;acTelChk()};
const FROLE={mo:'client',four:'fournisseur',mag:'magasinier',achat:'magasinier',part:'partenaire',stt:'partenaire',chef:'chef',chefEq:'chef',cond:'conducteur',ctrl:'ctrl',moe:'ctrl',archi:'architecte',dessin:'architecte',
  ingGC:'ingStruct',ingElec:'ingStruct',ingSol:'ingStruct',ingFlu:'ingStruct',geot:'ingStruct',topo:'ingStruct',metreur:'ingStruct',secr:'secretaire',assist:'secretaire',rh:'secretaire',comm:'secretaire',jur:'secretaire',compta:'comptable'};
acPickI=function(){const i=S.intervenants.find(x=>x.id===$('#acI').value);if(!i)return;$('#acN').value=i.nom||'';const t=$('#acT');if(t&&!t.disabled)t.value=i.tel||'';
  if(i.employeId)$('#acE').value=i.employeId;document.querySelectorAll('.acC').forEach(x=>{if(x.value===i.chantierId)x.checked=true});
  $('#acR').value=FROLE[i.fonction]||metRole(FNC(i.fonction).l);acRole();acTelChk()};
/* fiche fournisseur : retrouvée par son numéro ou créée, pour qu'il reçoive ses demandes de prix et ses bons */
async function fournPour(nom,tel,chantiers){const t=normTel(tel),ex=(S.intervenants||[]).find(i=>i.fonction==='four'&&i.actif!==false&&((t&&normTel(i.tel)===t)||String(i.nom||'').toLowerCase()===String(nom).toLowerCase()));if(ex)return ex.id;
  return save('intervenants',{chantierId:chantiers[0]||'',nom,tel:t?telAff(t):'',fonction:'four',docs:['bonsFour','msgPrive'],etapes:[],voit:[],ecrit:[],actif:true,cree:Date.now()})}
async function empPour2(nom,tel,ivId,chantiers,role,pt){const i=ivId&&S.intervenants.find(x=>x.id===ivId);if(i&&i.employeId)return i.employeId;
  const ex=S.employes.find(e=>e.actif!==false&&((tel&&normTel(e.tel)===normTel(tel))||String(e.nom).toLowerCase()===String(nom).toLowerCase()));if(ex)return ex.id;
  const id=await save('employes',{nom,tel:tel?telAff(normTel(tel)):'',metier:i?FNC(i.fonction).l:roleR(role).l,chantierId:pt==='bureau'?'bureau':(i&&i.chantierId)||chantiers[0]||'bureau',poste:pt||'aucun',mode:'jour',taux:'',periode:'semaine',statut:'journalier',actif:true,momoOp:'Orange Money',cree:Date.now()});
  if(i)await save('intervenants',{...i,employeId:id});return id}
acSave=async function(uid){rolesSync();const nom=$('#acN').value.trim(),role=$('#acR').value,ivSel=($('#acI')||{}).value||'',chantiers=[...document.querySelectorAll('.acC:checked')].map(x=>x.value).slice(0,30),{d:droits,msg}=drLire('ac'),pt=$('#acP').value;
  let employeId=$('#acE').value||'',interv=ivSel?[ivSel]:[];if(!nom){toast('Indique le nom.');return}
  const u=uid?TEAM.users.find(x=>x.uid===uid):null,btn=$('#acOk');btn.disabled=true;
  try{let tel=u?u.tel:normTel($('#acT').value),code='';
    if(!uid){code=$('#acK').value.trim();if(tel.length<9){toast('Numéro de téléphone incomplet.');btn.disabled=false;return}if(!/^\d{6}$/.test(code)){toast('Le code doit faire 6 chiffres.');btn.disabled=false;return}
      const ex=await TEAM.fs.doc('logins/'+tel).get(),o=ex.exists&&TEAM.users.find(x=>x.uid===ex.data().uid);
      if(o){/* même numéro = même compte : on met à jour ses réglages, son code ne change jamais */
        if(!confirm(`Ce numéro a déjà un compte : ${o.nom} (${roleR(o.role).l})${o.actif===false?', désactivé':''}.\n\nSes nouveaux réglages (fonction, chantiers, droits) vont remplacer les anciens. Son code reste le même. Continuer ?`)){btn.disabled=false;return}
        uid=o.uid;tel=o.tel}}
    if(role==='fournisseur'&&!interv.length)interv=[await fournPour(nom,tel,chantiers)];
    if(pt&&!employeId)employeId=await empPour2(nom,tel,interv[0]||'',chantiers,role,pt);
    else if(employeId){const e=S.employes.find(x=>x.id===employeId),po=pt||'aucun';if(e&&posteDe(e)!==po)await save('employes',{...e,poste:po,...(pt==='bureau'?{chantierId:'bureau'}:{})})}
    const ids=u0=>[u0,employeId?'emp:'+employeId:null,...interv].filter(Boolean);
    const d={nom,role,roleL:roleR(role).l,employeId,interv,chantiers,droits,...champsDroits(droits,msg),pt,posOk:!!($('#acPos')||{}).checked,maj:Date.now()};
    if(uid){await TEAM.fs.doc('users/'+uid).set({...d,ids:ids(uid),actif:true},{merge:true});for(const iv of interv){const i=S.intervenants.find(x=>x.id===iv);if(i&&i.uid!==uid)await save('intervenants',{...i,uid,acces:true})}
      closeForm();toast(`Accès de ${nom} mis à jour : son code reste le même.`);lecSig='';setTimeout(()=>{lecSig='';lecteursRefresh()},2500);return}
    const r=await creerCompte(tel,code);await TEAM.fs.doc('users/'+r.uid).set({...d,ids:ids(r.uid),tel,alias:r.alias,actif:true,cree:Date.now()});await TEAM.fs.doc('logins/'+tel).set({email:r.alias,uid:r.uid});
    for(const iv of interv){const i=S.intervenants.find(x=>x.id===iv);if(i)await save('intervenants',{...i,uid:r.uid,acces:true})}
    lecSig='';setTimeout(()=>{lecSig='';lecteursRefresh()},2500);montrerCode(nom,tel,code)}catch(e){toast(fbErr(e));btn.disabled=false}};
/* ---------- gérer les fonctions et leurs droits par défaut ---------- */
function lstOverlay(h){let r=document.getElementById('lstRoot');if(!r){r=document.createElement('div');r.id='lstRoot';document.body.appendChild(r)}r.innerHTML=h?`<div class="modal-bg" style="z-index:1200" onclick="if(event.target===this)lstOverlay('')"><div class="modal acm">${h}</div></div>`:''}
function gererRoles(depuisForm){rolesSync();ui.rolesForm=!!depuisForm;const L=Object.entries(ROLES).filter(([k,r])=>!r.anc);
  lstOverlay(`<h2>🧩 Fonctions et droits par défaut</h2><div class="sm mute" style="margin-bottom:8px">Quand tu choisis une fonction pour un accès, ses droits se cochent tout seuls. Tu peux ensuite les ajuster pour chaque personne.</div>
    <div class="list">${L.map(([k,r])=>`<div class="it"><div class="main"><div class="t" style="${r.del?'opacity:.5;text-decoration:line-through':''}">${esc(r.l)} ${r.perso?chip('ajoutée','blue'):''}</div><div class="s">${esc(PTL[r.pt||''])} · ${Object.keys(r.d).length} rubrique(s)</div></div>
      <div class="row" style="gap:4px">${r.del?`<button class="btn sec small" onclick="roleOp('${k}','res')">Remettre</button>`:`<button class="btn ghost small" onclick="formRole('${k}')">✏️</button><button class="btn ghost small" onclick="roleOp('${k}','del')">🗑</button>`}</div></div>`).join('')}</div>
    <button class="btn block" style="margin-top:12px" onclick="formRole()">＋ Nouvelle fonction (informaticien, agent marketing…)</button><button class="btn sec block" style="margin-top:8px" onclick="lstOverlay('');roleSelMaj()">Terminé</button>`)}
function formRole(k){const r=k?roleR(k):{l:'',pt:'bureau',d:{messages:'va'},msg:{g:1,e:1}};
  lstOverlay(`<h2>${k?'Modifier la fonction':'Nouvelle fonction'}</h2><label class="f"><span>Nom de la fonction</span><input id="rfN" value="${esc(k?r.l:'')}" placeholder="ex. Informaticien, Agent de communication"></label>
    <label class="f"><span>Pointage</span><select id="rfP">${Object.entries(PTL).map(([x,l])=>`<option value="${x}" ${(r.pt||'')===x?'selected':''}>${l}</option>`).join('')}</select></label>
    <div class="f"><span class="lbl">Droits par défaut</span>${droitsGrid('rf',r.d)}</div><div class="f"><span class="lbl">Discussions</span>${msgGrid('rf',r.d,r.msg)}</div>
    <label class="chk"><input type="checkbox" id="rfPos" ${r.pos?'checked':''}> 📍 Peut enregistrer la première position du chantier</label>
    <div class="row" style="margin-top:8px"><button class="btn sec" onclick="gererRoles(ui.rolesForm)">Retour</button><button class="btn" style="flex:1" onclick="roleSave('${k||''}')">Enregistrer</button></div>`)}
async function roleSave(k){const l=($('#rfN').value||'').trim();if(!l){toast('Indique le nom de la fonction');return}const{d,msg}=drLire('rf'),C={...((S.config||{}).roles||{})};
  const kk=k||('r'+Date.now().toString(36));C[kk]={...(C[kk]||{}),l,pt:$('#rfP').value,pos:!!$('#rfPos').checked,d,msg};delete C[kk].del;await saveConfig({roles:C});rolesSync();toast(k?'Fonction modifiée':'Fonction ajoutée');gererRoles(ui.rolesForm);
  if(!k&&ui.rolesForm)setTimeout(()=>{roleSelMaj(kk)},50)}
async function roleOp(k,op){const C={...((S.config||{}).roles||{})},n=(TEAM.users||[]).filter(u=>u.actif!==false&&!u.remplacePar&&u.role===k).length;
  if(op==='del'){if(n&&!confirm(`${n} personne(s) ont cette fonction. Elles gardent leur accès actuel. Retirer la fonction de la liste ?`))return;if(ROLES_DEF[k])C[k]={...(C[k]||{}),del:true};else if(n)C[k]={...(C[k]||{}),del:true};else{delete C[k];delete ROLES[k]}}
  if(op==='res')C[k]={...(C[k]||{}),del:false};await saveConfig({roles:C});rolesSync();gererRoles(ui.rolesForm)}
function roleSelMaj(nv){const s=$('#acR');if(!s)return;const cur=nv||s.value;s.innerHTML=roleOpts(cur);s.value=cur;if(nv)acRole()}
/* ---------- liste des accès ---------- */
const vaA2=viewAcces;viewAcces=function(){rolesSync();let h=vaA2();h=h.replace('<button class="btn block" style="margin-bottom:12px" onclick="formAcces()">＋ Donner un accès à l\'application</button>',
  `<button class="btn block" style="margin-bottom:8px" onclick="formAcces()">＋ Donner un accès à l'application</button><div class="row" style="gap:6px;margin-bottom:12px"><button class="btn sec small" style="flex:1" onclick="gererRoles()">🧩 Fonctions et droits par défaut</button><button class="btn sec small" style="flex:1" onclick="formLocaux()">🏢 Position du bureau</button></div>`);
  h=h.replace("L'argent (devis, achats, reçus, paie, trésorerie) reste visible par toi seul.","Pour chaque rubrique, tu coches ce qu'elle peut voir, ajouter, modifier ou télécharger, et dans quelles discussions elle peut écrire.");
  (TEAM.users||[]).filter(u=>u.actif!==false&&!u.remplacePar&&u.role==='fournisseur'&&!(u.interv||[]).length).forEach(u=>{const k=`onclick="formAcces('${u.uid}')">Modifier</button>`;h=h.replace(k,k+`<span class="pst bad" style="font-size:12px">⚠️ Pas relié à une fiche fournisseur : il ne reçoit pas les demandes de prix. Touche Modifier puis Enregistrer.</span>`)});
  return h};
/* ---------- conversion automatique des anciens comptes, et fournisseurs non reliés ---------- */
let migSig='';async function migrDroits(){if(!TEAM.admin||!TEAM.fs)return;rolesSync();const sig=JSON.stringify((TEAM.users||[]).map(u=>[u.uid,!!u.droits,u.interv,u.role]));if(sig===migSig)return;migSig=sig;
  for(const u of TEAM.users||[]){if(u.actif===false||u.remplacePar)continue;const p={};
    if(!u.droits){const dr=deriveDroits(u);Object.assign(p,{droits:dr,...champsDroits(dr,userMsg(u))})}
    if(u.role==='fournisseur'&&!(u.interv||[]).length){try{const id=await fournPour(u.nom,u.tel,u.chantiers||[]);p.interv=[id];p.ids=[...new Set([...(u.ids||[u.uid]),id])];const i=S.intervenants.find(x=>x.id===id);if(i&&!i.uid)await save('intervenants',{...i,uid:u.uid,acces:true})}catch(e){}}
    if(Object.keys(p).length){try{await TEAM.fs.doc('users/'+u.uid).set(p,{merge:true})}catch(e){}}}
  lecSig='';setTimeout(()=>lecteursRefresh(),2000)}
setInterval(()=>{if(TEAM.admin&&(TEAM.users||[]).length&&S.intervenants)migrDroits()},12000);
/* ---------- côté membre ---------- */
const meD=()=>{const me=TEAM.me||{};return me.droits||deriveDroits(me)};
const droitDe=k=>TEAM.admin?'vamt':(meD()[k]||'');
const tabItem=t=>(DROITS.find(d=>d.t.includes(t))||{}).k;
function ptActif(me){me=me||TEAM.me||{};const e=me.employeId&&S.employes.find(x=>x.id===me.employeId);if(me.pt!==undefined&&me.pt!==null)return !!me.pt;if(e&&e.poste)return e.poste!=='aucun';return !!roleR(me.role).pt}
/* un ancien compte est lu avec les nouvelles rubriques (en mémoire) en attendant que le gérant l'enregistre */
const tdA2=teamDb;teamDb=function(){const R0=tdA2();let R=R0;
  if(!TEAM.admin){const chs=((TEAM.me||{}).chantiers||[]).slice(0,30);R={...R0,collection(c){if(c==='taches'){const C=TEAM.fs.collection('taches'),e=(TEAM.me||{}).employeId;return{doc:id=>C.doc(id),onSnapshot:(cb,er)=>e?C.where('employeId','==',e).onSnapshot(cb,er):(setTimeout(()=>cb({docs:[],metadata:{fromCache:false,hasPendingWrites:false}}),0),()=>{})}}
    if(c!=='chpos')return R0.collection(c);const C=TEAM.fs.collection('chpos');
    return{doc:id=>C.doc(id),onSnapshot:(cb,er)=>chs.length?C.where('chantierId','in',chs).onSnapshot(cb,er):(setTimeout(()=>cb({docs:[],metadata:{fromCache:false,hasPendingWrites:false}}),0),()=>{})}}}}
  try{sigInstall()}catch(e){}
  try{rolesSync();const me=TEAM.me;if(me&&!TEAM.admin&&!me.droits){const dr=deriveDroits(me),c=champsDroits(dr,userMsg(me));Object.assign(me,{groups:c.groups,ecrit:c.ecrit,dl:null})}}catch(e){}return R};
allowedTabs=function(){const me=TEAM.me||{},t=[].concat(...(me.groups||[]).map(k=>(GROUPS[k]||{t:[]}).t));if(me.employeId&&ptActif(me)&&!t.includes('pointage'))t.push('pointage');return [...new Set(t)]};
/* ajouter sans modifier, ou modifier sans ajouter */
const vcA2=viewChantier;viewChantier=function(ch){const h=vcA2(ch);if(!TEAM.on||TEAM.admin)return h;const k=tabItem(ui.tab);if(!k||k==='messages'||k==='apercu')return h;
  const f=droitDe(k);if(!f.includes('v'))return h;const a=f.includes('a'),m=f.includes('m');if(a&&!m)return `<div class="rom">${h}</div>`;if(m&&!a)return `<div class="roa">${h}</div>`;return h};
{const rd=render;render=function(){const r=rd.apply(this,arguments);try{document.querySelectorAll('.roa button').forEach(b=>{if(/^\s*(＋|\+)/.test(b.textContent))b.style.display='none'})}catch(e){}
  /* lecture seule : on masque les boutons d'action (qui ne feraient rien) ; navigation, PDF et ouverture des fichiers restent */
  try{if(TEAM.on&&!TEAM.admin)document.querySelectorAll('.ro button:not(.roOk)').forEach(b=>{const oc=b.getAttribute('onclick')||'';
    if(b.closest('.rhead,.subtabs,.bnav,.tabs')||/pdf|xls|docx|word|export|viewAsset|galOpen|ganttDetail|imprim|telech|apercu|voir|ouvrir/i.test(oc)||/PDF|Excel|Word|Télécharger|Voir|Ouvrir|Aperçu/.test(b.textContent))return;b.style.display='none'})}catch(e){}return r}}
/* seul le gérant modifie la fiche du chantier */
{const fc=formChantier;formChantier=function(id){if(typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin){toast('Seul le gérant peut modifier la fiche du chantier.');return}return fc.apply(this,arguments)}}
/* téléchargements */
function dlOk(){if(!TEAM.on||TEAM.admin||window.__dlLibre)return true;const me=TEAM.me||{};if(!me.droits)return true;if(ui.view!=='chantier')return true;const k=tabItem(ui.tab);if(!k)return true;
  return droitDe(k).includes('t')||(k==='devis'&&droitDe('devisEdit').includes('v'))}
async function dlLibre(fn){window.__dlLibre=true;try{await fn()}finally{setTimeout(()=>{window.__dlLibre=false},500)}}
{const sp=savePdf;savePdf=async function(doc,fn){if(!dlOk()){$('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>🔒 Téléchargement non autorisé</h2><div class="note">Tu peux consulter cette rubrique dans l'application, mais le gérant n'a pas autorisé le téléchargement de ses documents.</div><button class="btn block" style="margin-top:10px" onclick="closeForm()">Compris</button></div></div>`;return}
  const r=await sp.apply(this,arguments);if(TEAM.on&&!TEAM.admin)document.querySelectorAll('#modalRoot .sig3,#modalRoot #pdfSign').forEach(x=>{const l=x.previousElementSibling;if(l&&/Ajouter au document/.test(l.textContent))l.remove();x.remove()});return r}}
/* discussions */
function msgOk(t){if(!TEAM.on||TEAM.admin)return true;const me=TEAM.me||{};if(t==='g')return me.msgG!==false;if(t==='e')return me.msgE!==false;
  if(me.msgP!==undefined&&me.msgP!==null)return !!me.msgP;return (me.ecrit||[]).includes('messages')||(me.groups||[]).includes('messages')}
const convT=id=>id==='general'?'e':/^(dm:|int:)/.test(id)?'g':'p';
const NOWR='<div class="note" style="margin:8px 0">🔒 Lecture seule : le gérant ne t\'a pas autorisé à écrire dans cette discussion.</div>';
{const vc=viewConv;viewConv=function(){const h=vc();return msgOk(convT(ui.conv||''))?h:h.replace(/<div class="cvf">[\s\S]*$/,NOWR)}}
{const ce=cvEnvoyer;cvEnvoyer=function(){if(!msgOk(convT(ui.conv||''))){toast("Tu n'es pas autorisé à écrire ici.");return}return ce.apply(this,arguments)}}
{const tm=tMessages;tMessages=function(ch){const h=tm(ch);return msgOk('p')?h:h.replace(/<div class="row" style="margin-top:10px;gap:6px;align-items:flex-end">[\s\S]*?<\/button><\/div>/,NOWR)}}
{const ms=msgSend;msgSend=function(){if(!msgOk('p')){toast("Tu n'es pas autorisé à écrire ici.");return}return ms.apply(this,arguments)}}
/* un message d'équipe refusé (fournisseur sans accès à la discussion du chantier) ne bloque pas la livraison */
if(typeof msgEquipe==='function'){const me2=msgEquipe;msgEquipe=async function(){try{return await me2.apply(this,arguments)}catch(e){if(TEAM.admin)throw e}}}
/* accueil du membre : pointage seulement pour un poste qui pointe ; accès à son espace */
{const he=homeEquipe;homeEquipe=function(){rolesSync();let h=he();const me=TEAM.me||{};if(!ptActif(me))h=h.replace(/<button class="btn block" style="margin-bottom:12px;padding:16px;font-size:17px" onclick="[^"]*">[\s\S]*?<\/button>/,'').replace(/<div class="alert" style="margin-bottom:12px">⏱️[\s\S]*?<\/div>/,'');
  const B=[],four=me.role==='fournisseur'||(me.interv||[]).some(id=>((S.intervenants||[]).find(i=>i.id===id)||{}).fonction==='four'),pt=ptActif(me);
  if(me.employeId&&!four){if(pt)B.push(`<button class="actb" onclick="ui.espTab='temps';ui.espEmp=null;go('espace')"><span class="ai">🗓</span><b>Ma feuille de temps</b><small>Jours, heures de début et de fin</small></button>`);
    B.push(`<button class="actb" onclick="ui.espTab='fiches';ui.espEmp=null;go('espace')"><span class="ai">💵</span><b>Mes fiches de paie</b><small>Toutes mes paies</small></button>`);
    if(pt)B.push(`<button class="actb" onclick="ui.espTab='revenus';ui.espEmp=null;go('espace')"><span class="ai">📈</span><b>Mes revenus</b><small>Ce que j'ai gagné chaque semaine</small></button>`)}
  if(four)B.unshift(`<button class="actb" onclick="ui.espTab='dprix';go('espace')"><span class="ai">🏪</span><b>Mon espace fournisseur</b><small>Demandes de prix, bons, factures</small></button>`);
  if(B.length)h=h.replace('<div class="secth">Mes chantiers</div>',`<div class="actgrid" style="margin-bottom:12px">${B.join('')}</div><div class="secth">Mes chantiers</div>`);return h}}
{const mi=menuItems;menuItems=function(){const T=mi();if(isTeamUser()){const me=TEAM.me||{},L=[];if(me.employeId&&me.role!=='fournisseur')L.push({ic:'🗓',l:ptActif(me)?'Feuille de temps et paie':'Fiches de paie et tâches',f:"ui.espTab='"+(ptActif(me)?'temps':'fiches')+"';ui.espEmp=null;go('espace')",on:ui.view==='espace'});
    if(me.role==='fournisseur')L.push({ic:'🏪',l:'Espace fournisseur',f:"ui.espTab='dprix';go('espace')",on:ui.view==='espace'});if(L.length)T.splice(1,0,['Mon espace',L])}return T}}
const stA2=document.createElement('style');stA2.textContent=`.acm{max-width:560px}.drg{border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:6px 0}
.drr{display:grid;grid-template-columns:1fr repeat(4,44px);align-items:center;gap:2px;padding:6px 8px;border-top:1px solid var(--line);font-size:13.5px}.drr:first-child{border-top:0}
.drr>label,.drr>i{display:flex;justify-content:center}.drr input{width:20px;height:20px}.drh{background:var(--bg);position:sticky;top:0;z-index:1}
.drh button{border:0;background:transparent;font-size:16px;display:flex;flex-direction:column;align-items:center;cursor:pointer;padding:2px 0;color:var(--ink)}.drh small{font-size:9.5px;line-height:1.1;color:var(--mute);text-align:center}
.drcat{background:var(--bg);font-weight:700;font-size:12px;padding:5px 8px;color:var(--mute);text-transform:uppercase;letter-spacing:.4px}
.drm .drr{grid-template-columns:1fr 90px 80px}.drm .drr>label{gap:4px;align-items:center;font-size:13px}
.rom .it.click,.rom .click:not(.roOk){pointer-events:none}.rom .delb,.rom [onclick*="confirmDel"]{display:none!important}.roa .fab{display:none!important}`;document.head.appendChild(stA2);

/* ---------- signature, cachet, signature + cachet : un document chacun dans le cloud (limite de 1 Mo par document) ---------- */
function sigReduire(d){return new Promise(res=>{if(!d||d.length<900000)return res(d);const im=new Image();im.onload=()=>{let w=im.width,h=im.height,out=d,k=0;
  while(out.length>=900000&&k<6){w=Math.round(w*0.8);h=Math.round(h*0.8);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);out=c.toDataURL('image/png');k++}res(out)};im.onerror=()=>res(d);im.src=d})}
function sigInstall(){if(sigInstall.done||!TEAM.on||!TEAM.admin||!TEAM.fs)return;sigInstall.done=true;
  saveImg=async function(k,d){d=d||'';const ancien=S[k]||'';try{d=await sigReduire(d)}catch(e){}if(typeof sigHist==='function'&&ancien&&ancien!==d)await sigHist(k,ancien);if(!d&&ancien&&typeof secMarquer==='function')secMarquer('s.'+k);if(d&&typeof sigHist==='function')sigHist(k,d);S[k]=d;
    try{await TEAM.fs.doc('config/sig_'+k).set({d,maj:Date.now()});try{await TEAM.fs.doc('config/sigs').set({[k]:''},{merge:true})}catch(e){}sigCacheSet();return true}catch(e){toast(fbErr(e));return false}};
  ['sig','cachet','sigcachet'].forEach(k=>TEAM.fs.doc('config/sig_'+k).onSnapshot(x=>{if(!x.exists)return;const d=(x.data()||{}).d||'';if(d!==(S[k]||'')){S[k]=d;sigCacheSet();scheduleRender()}},()=>{}))}
/* fiches Client et Terrain du dossier : enregistrées sur la fiche du chantier, donc modifiables par le gérant seul ; les membres les consultent */
['formClient','formTerrain'].forEach(fn=>{const o=window[fn];if(typeof o!=='function')return;window[fn]=function(){const r=o.apply(this,arguments);
  if(typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin)setTimeout(()=>{const f=document.querySelector('#frm');if(!f)return;f.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=true);
    const b=f.querySelector('button[type=submit]');if(b){b.insertAdjacentHTML('beforebegin','<div class="note">👁️ Consultation seulement : seul le gérant modifie ces informations.</div>');b.style.display='none';b.disabled=true;b.type='button'}f.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation()},true);
    f.querySelectorAll('.delb,[onclick*="onDelete"]').forEach(x=>x.style.display='none')},0);return r}});
