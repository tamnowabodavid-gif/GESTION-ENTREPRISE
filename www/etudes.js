/* etudes.js — Plans et études de chaque projet : vues 3D (galerie), plans et notes de calcul rangés par catégorie,
   chaque membre ne voit que les catégories que le gérant lui ouvre ; dépôt des livrables par l'architecte / l'ingénieur,
   validation par le gérant puis ajout au projet */
['docsprj','livrables'].forEach(c=>{if(!COLLS.includes(c)){COLLS.push(c);S[c]=S[c]||[]}});
const ECAT={vue3d:{ic:'🏛️',l:'Vues 3D',doc:null},archi:{ic:'📐',l:'Plans architecturaux',doc:'plansArch'},implant:{ic:'📍',l:"Plan d'implantation",doc:'implant'},
  structure:{ic:'🧱',l:'Plans de structure et ferraillage',doc:'ferr'},calcul:{ic:'🧮',l:'Notes de calcul',doc:'ddc'},elec:{ic:'⚡',l:'Électricité',doc:'elecP'},
  plomb:{ic:'🚰',l:'Plomberie et assainissement',doc:'plombP'},solaire:{ic:'☀️',l:'Solaire',doc:'solaire'},autre:{ic:'📄',l:'Autres documents',doc:'dossierAdm'}};
TABS.etudes='Plans et études';TABL.etudes='Plans et études';{const r=RUBS.find(x=>x.k==='dossier');if(r&&!r.tabs.includes('etudes'))r.tabs.push('etudes');if(r&&!/Plans et études/.test(r.aide))r.aide+=" Plans et études : les vues 3D, plans et notes de calcul validés, et les travaux envoyés par l'architecte ou l'ingénieur à valider."}
const tfE=tabsFor;tabsFor=function(t,ch){const o=tfE(t,ch);if(o&&o.dossier&&!o.etudes){const n={};Object.keys(o).forEach(k=>{n[k]=o[k];if(k==='dossier')n.etudes='Plans et études'});return n}return o};
const vcE=viewChantier;viewChantier=function(ch){if(ui.tab!=='etudes')return vcE(ch);const TB=tabsFor(typ(ch),ch);if(!TB.etudes)return vcE(ch);return rubHead(ch)+bottomNav(ch)+tEtudes(ch)};
/* qui suis-je dans ce projet */
const estGerant=()=>!(typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin);
function monInterv(cid){if(estGerant())return null;const iv=(TEAM.me||{}).interv||[];return (S.intervenants||[]).find(i=>iv.includes(i.id)&&i.chantierId===cid)||(S.intervenants||[]).find(i=>iv.includes(i.id))||null}
/* droits cochés par le gérant dans la grille (Plans et études : voir / ajouter) */
const drEt=()=>String((((typeof TEAM!=='undefined'&&TEAM.me)||{}).droits||{}).etudes||'');
function catsVisibles(cid){if(estGerant()||drEt().includes('v'))return Object.keys(ECAT);const i=monInterv(cid),d=i?i.docs||[]:[];return Object.keys(ECAT).filter(k=>!ECAT[k].doc||d.includes(ECAT[k].doc))}
const peutDeposer=cid=>{if(estGerant())return true;if(drEt().includes('a'))return true;const i=monInterv(cid);return !!i&&/Conception|Pilotage|Partenaires/.test(FNC(i.fonction).grp)&&!['mo','four'].includes(i.fonction)};
const fichU=f=>typeof imgU==='function'?imgU(f):'/_blob/'+f.id;
function fichHtml(L,lien){const im=(L||[]).filter(f=>(f.type||'').startsWith('image')),pd=(L||[]).filter(f=>f.type==='application/pdf');
  return `${im.length?`<div class="thumbs">${im.map((f,k)=>`<div class="th"><img src="${fichU(f)}" alt="" onclick="galOpen(${esc(JSON.stringify(im))},'',${k})"></div>`).join('')}</div>`:''}
    ${pd.length?`<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${pd.map((f,k)=>`<button class="btn ghost small" onclick="viewAsset('${f.id}','application/pdf')">📄 PDF ${pd.length>1?k+1:''}</button>`).join('')}</div>`:''}
    ${lien?`<a class="btn ghost small" style="margin-top:6px;text-decoration:none" href="${esc(/^https?:/.test(lien)?lien:'https://'+lien)}" target="_blank" rel="noopener">🔗 Ouvrir le lien</a>`:''}`}
/* galerie plein écran (réutilise celle de la vitrine) */
function galOpen(photos,titre,i,texte){if(!photos||!photos.length)return;VG={b:{photos,titre:titre||'',texte:texte||''},i:i||0};
  $('#modalRoot').innerHTML=`<div class="vgal"><div class="vgh"><b>${esc(titre||'')}</b><span id="vgN"></span><button class="vgx" onclick="VG=null;closeForm()" aria-label="Fermer">✕</button></div>
    <div class="vgi" id="vgI"><button class="vga l" onclick="vgGo(-1)" aria-label="Précédente">‹</button><img id="vgImg" alt=""><button class="vga r" onclick="vgGo(1)" aria-label="Suivante">›</button></div>
    ${texte?`<div class="vgt">${esc(texte)}</div>`:''}<div class="vgth" id="vgTh">${photos.map((p,k)=>`<img src="${fichU(p)}" data-k="${k}" onclick="vgGo(${k}-VG.i)" alt="">`).join('')}</div></div>`;
  const z=$('#vgI');let x0=null;z.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});z.addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>40)vgGo(d<0?1:-1);x0=null});vgGo(0)}
function vues3d(cid){return S.docsprj.filter(d=>d.chantierId===cid&&d.cat==='vue3d').flatMap(d=>(d.fichiers||[]).filter(f=>(f.type||'').startsWith('image')))}
function bande3d(cid,titre){const P=vues3d(cid);if(!P.length)return'';
  return `<div class="card b3d"><div class="row between"><h3 style="margin:0">🏛️ ${titre||'Vues 3D du projet'}</h3><span class="sm mute">${P.length} image${P.length>1?'s':''}</span></div><div class="b3r">${P.map((p,k)=>`<div class="b3i" style="background-image:url('${fichU(p)}')" onclick="galOpen(vues3d('${cid}'),'Vues 3D',${k})"></div>`).join('')}</div></div>`}
/* ---------- onglet Plans et études ---------- */
function tEtudes(ch){const cats=catsVisibles(ch.id),adm=estGerant(),moi=!adm&&monInterv(ch.id);
  const LV=S.livrables.filter(l=>l.chantierId===ch.id&&(adm||(moi&&l.auteurId===moi.id)||l.uid===myUid())).sort((a,b)=>num(b.ts)-num(a.ts)),att=LV.filter(l=>l.statut==='soumis');
  let h=bande3d(ch.id)||(cats.includes('vue3d')?`<div class="card sm mute">🏛️ Les vues 3D de l'étude architecturale apparaîtront ici dès qu'elles seront ajoutées.</div>`:'');
  if(peutDeposer(ch.id))h+=`<div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap">${adm?`<button class="btn" onclick="formDocPrj('${ch.id}')">＋ Ajouter un document</button>`:''}<button class="btn ${adm?'sec':''}" onclick="formLivrable('${ch.id}')">📤 ${adm?'Déposer pour un intervenant':'Envoyer mon travail'}</button></div>`;
  if(LV.length)h+=`<div class="card"><h3>${adm?'📥 Travaux envoyés par les intervenants':'📤 Mes envois'}${att.length&&adm?` <span class="badge">${att.length}</span>`:''}</h3><div class="list">${LV.map(l=>`<div class="it" style="display:block"><div class="row between"><div><div class="t">${ECAT[l.cat]?ECAT[l.cat].ic:'📄'} ${esc(l.titre||ECAT[l.cat].l)}</div><div class="s">${esc(l.auteurNom||'')} · ${dfr(l.date)}${l.message?' · « '+esc(l.message)+' »':''}</div></div>${chip({soumis:'À valider',valide:'Validé',corriger:'À corriger'}[l.statut],l.statut==='valide'?'ok':l.statut==='corriger'?'bad':'warn')}</div>
    ${fichHtml(l.fichiers,l.lien)}${l.retour?`<div class="alert" style="margin-top:6px">Retour du gérant : ${esc(l.retour)}</div>`:''}
    ${adm&&l.statut==='soumis'?`<div class="row" style="gap:6px;margin-top:8px"><button class="btn small" onclick="livValider('${l.id}')">✅ Valider et ajouter au projet</button><button class="btn sec small" onclick="livCorriger('${l.id}')">↩️ Demander des corrections</button></div>`:''}</div>`).join('')}</div></div>`;
  const D=S.docsprj.filter(d=>d.chantierId===ch.id&&cats.includes(d.cat)&&d.cat!=='vue3d');
  cats.filter(k=>k!=='vue3d').forEach(k=>{const L=D.filter(d=>d.cat===k);if(!L.length&&!adm)return;
    h+=`<div class="card"><h3>${ECAT[k].ic} ${ECAT[k].l}</h3>${L.length?`<div class="list">${L.map(d=>`<div class="it" style="display:block"><div class="row between"><div><div class="t">${esc(d.titre||ECAT[k].l)}</div><div class="s">${d.auteur?esc(d.auteur)+' · ':''}${dfr(d.date)}${d.version?' · version '+esc(d.version):''}</div></div>${adm?`<button class="btn ghost small" onclick="formDocPrj('${ch.id}','${d.id}')">✏️</button>`:''}</div>${fichHtml(d.fichiers,d.lien)}</div>`).join('')}</div>`:'<div class="sm mute">Aucun document.</div>'}</div>`});
  if(adm)h+=`<div class="note">Chaque intervenant ne voit que les catégories cochées dans ses accès (Équipe › Intervenants) : par exemple, l'électricien voit seulement « Électricité ». Les vues 3D sont visibles par tous les membres du projet.</div>`;
  return h}
function formDocPrj(cid,id){const d=id&&S.docsprj.find(x=>x.id===id);
  openForm({title:d?'Modifier le document':'＋ Document du projet',values:d||{cat:'vue3d',date:today()},fields:[{k:'cat',label:'Catégorie',type:'select',opts:Object.entries(ECAT).map(([k,c])=>[k,c.ic+' '+c.l])},{k:'titre',label:'Titre',ph:'ex. Façade principale, plan RDC, note de calcul des poutres'},
    {type:'html',html:photoWidget('docP',d?d.fichiers:[],'Images et PDF')},{k:'lien',label:'Ou lien (Google Drive, WeTransfer…) pour les gros fichiers'},{k:'auteur',label:'Auteur',ph:'ex. Cabinet ARCHI+'},{k:'version',label:'Version'},{k:'date',label:'Date',type:'date'}],
    onDelete:d?()=>del('docsprj',d.id):null,onSave:o=>{if(!(PW.docP||[]).length&&!o.lien){toast('Ajoute un fichier ou un lien');return false}return save('docsprj',{...(d||{}),...o,chantierId:cid,fichiers:[...(PW.docP||[])]})}})}
/* ---------- livrables ---------- */
function formLivrable(cid){const adm=estGerant(),I=(S.intervenants||[]).filter(i=>i.chantierId===cid&&i.actif!==false&&/Conception|Pilotage|Partenaires/.test(FNC(i.fonction).grp)&&!['mo','four'].includes(i.fonction)),moi=monInterv(cid);
  if(adm&&!I.length){toast("Ajoute d'abord l'architecte ou l'ingénieur dans Équipe › Intervenants.");return}
  const def=moi&&['archi','ingGC','ingElec','ingSol','ingFlu','geot','topo','dessin','moe'].includes(moi.fonction)?{archi:'archi',ingGC:'structure',ingElec:'elec',ingSol:'solaire',ingFlu:'plomb',topo:'implant',dessin:'archi',geot:'calcul',moe:'archi'}[moi.fonction]||'archi':'archi';
  openForm({title:adm?'📤 Déposer le travail d\'un intervenant':'📤 Envoyer mon travail au gérant',values:{cat:def,auteurId:I[0]&&I[0].id||''},fields:[...(adm?[{k:'auteurId',label:'Intervenant',type:'select',opts:I.map(i=>[i.id,i.nom+' · '+FNC(i.fonction).l])}]:[]),
    {k:'cat',label:'Type de travail',type:'select',opts:Object.entries(ECAT).map(([k,c])=>[k,c.ic+' '+c.l])},{k:'titre',label:'Titre',ph:'ex. Plans d\'exécution RDC et R+1'},{type:'html',html:photoWidget('livF',[],'Plans (PDF), images 3D, note de calcul')},
    {k:'lien',label:'Ou lien vers les fichiers (Google Drive, WeTransfer…)',ph:'pour les fichiers trop lourds'},{k:'message',label:'Message au gérant',type:'textarea'}],submit:'Envoyer',
    onSave:async o=>{if(!(PW.livF||[]).length&&!o.lien){toast('Ajoute au moins un fichier ou un lien');return false}const i=adm?S.intervenants.find(x=>x.id===o.auteurId):(moi||{id:'',nom:((typeof TEAM!=='undefined'&&TEAM.me)||{}).nom||'Membre',sansFiche:true});
      const id=await save('livrables',{chantierId:cid,cat:o.cat,titre:o.titre,message:o.message,lien:o.lien,fichiers:[...(PW.livF||[])],auteurId:i?i.id:'',auteurNom:i?i.nom:'',statut:'soumis',date:today(),ts:Date.now(),uid:typeof TEAM!=='undefined'&&TEAM.on?TEAM.user.uid:'gerant',membres:['gerant',i?i.id:'']});
      if(i&&!adm)await save('messages',{...(i.sansFiche?{conv:dmId(myUid()),membres:['gerant',myUid()]}:{conv:'int:'+i.id,membres:['gerant',i.id]}),chantierId:'_dm',texte:`📤 ${i.nom} a envoyé son travail : ${o.titre||ECAT[o.cat].l} (${(PW.livF||[]).length} fichier(s)${o.lien?' + lien':''}). À valider dans Dossier › Plans et études.`,livId:id,uid:myUid(),auteur:i.nom,date:today(),ts:Date.now()});
      if(typeof log==='function')log(cid,`Travail reçu de ${i?i.nom:'?'} : ${o.titre||ECAT[o.cat].l}`);toast(adm?'Travail déposé : à valider ci-dessous':'Envoyé au gérant pour validation')}})}
function livValider(id){const l=S.livrables.find(x=>x.id===id);if(!l)return;
  openForm({title:'✅ Valider et ajouter au projet',values:{cat:l.cat,titre:l.titre||'',version:''},fields:[{k:'cat',label:'Ranger dans',type:'select',opts:Object.entries(ECAT).map(([k,c])=>[k,c.ic+' '+c.l])},{k:'titre',label:'Titre'},{k:'version',label:'Version',ph:'ex. V2 du 30/11'},{k:'msg',label:'Message à l\'intervenant (facultatif)'}],submit:'Valider',
    onSave:async o=>{await save('docsprj',{chantierId:l.chantierId,cat:o.cat,titre:o.titre,version:o.version,fichiers:l.fichiers,lien:l.lien,auteur:l.auteurNom,date:today(),livId:l.id});
      await save('livrables',{...l,statut:'valide',valideLe:today(),retour:o.msg||''});
      if(l.auteurId||l.uid)await save('messages',{...(l.auteurId?{conv:'int:'+l.auteurId,membres:['gerant',l.auteurId]}:{conv:dmId(l.uid),membres:['gerant',l.uid]}),chantierId:'_dm',texte:`✅ Ton travail « ${o.titre||ECAT[o.cat].l} » est validé et ajouté au projet.${o.msg?'\n'+o.msg:''}`,uid:myUid(),auteur:myNom(),date:today(),ts:Date.now()});
      if(typeof log==='function')log(l.chantierId,`Validé et ajouté au projet : ${o.titre||ECAT[o.cat].l}`);toast('Validé et ajouté au projet')}})}
function livCorriger(id){const l=S.livrables.find(x=>x.id===id);if(!l)return;
  openForm({title:'↩️ Demander des corrections',fields:[{k:'retour',label:'Ce qu\'il faut corriger',type:'textarea',req:true}],submit:'Envoyer',
    onSave:async o=>{await save('livrables',{...l,statut:'corriger',retour:o.retour});if(l.auteurId||l.uid)await save('messages',{...(l.auteurId?{conv:'int:'+l.auteurId,membres:['gerant',l.auteurId]}:{conv:dmId(l.uid),membres:['gerant',l.uid]}),chantierId:'_dm',texte:`↩️ Corrections demandées sur « ${l.titre||ECAT[l.cat].l} » :\n${o.retour}\n\nRenvoie la nouvelle version depuis Dossier › Plans et études.`,uid:myUid(),auteur:myNom(),date:today(),ts:Date.now()});toast('Demande envoyée')}})}
/* vues 3D : sur l'aperçu du projet et dans l'espace du client */
const taE=tApercu;tApercu=function(ch,s){const h=taE(ch,s),b=bande3d(ch.id);return b?b+h:h};
if(typeof rgChantier==='function'){const rcE=rgChantier;rgChantier=function(p){const h=rcE(p),b=p.cid?bande3d(p.cid):'';return b?b.replace('<div class="card b3d">','<div class="b3d rgech">')+h:h}}
