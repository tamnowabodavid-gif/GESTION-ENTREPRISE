/* securite.js — aucune perte de données :
   1. historique des réglages : avant chaque modification de « Mon entreprise » (vitrine, comptes, pages, règlement, fonctions…), l'ancienne valeur est gardée dans le cloud (30 dernières) ;
   2. sauvegarde automatique : une copie complète des données chaque jour dans le cloud (7 dernières), restaurable ou téléchargeable ;
   3. vérification au démarrage : si la vitrine, la signature, les comptes… sont vides alors qu'une copie existe, l'application propose de les remettre. */
const secOn=()=>typeof TEAM!=='undefined'&&TEAM.on&&TEAM.admin&&!!TEAM.fs;
const HIST_MAX=30,SIGH_MAX=6,BK_MAX=7,BK_CH=800000;
/* ---------- 1. historique des réglages ---------- */
{const sc=saveConfig;saveConfig=async function(cfg){if(secOn()&&cfg&&typeof cfg==='object'&&S.__cfgOk&&!cfg.__remise){try{const M={};
    if(cfg.entreprise){const o=ent();['vitrine','comptesPay','pages','reglement','locaux','logo'].forEach(k=>{if(pleinV(o[k])&&!pleinV(cfg.entreprise[k]))M['e.'+k]=Date.now()})}
    ['roles','listes','regles'].forEach(k=>{if(k in cfg&&pleinV(S.config[k])&&!pleinV(cfg[k]))M['t.'+k]=Date.now()});
    if(Object.keys(M).length)cfg={...cfg,videsVolontaires:{...(S.config.videsVolontaires||{}),...M}};const old={},apres={};Object.keys(cfg).forEach(k=>{if(k==='videsVolontaires'||JSON.stringify(S.config[k])===JSON.stringify(cfg[k]))return;if(S.config[k]!==undefined)old[k]=S.config[k];apres[k]=cfg[k]});
    const t=JSON.stringify(old),t2=JSON.stringify(apres);if(Object.keys(apres).length&&t.length+t2.length<900000)await TEAM.fs.collection('confighist').doc('h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)).set({ts:Date.now(),type:'config',parts:JSON.parse(t),apres:JSON.parse(t2),quoi:Object.keys(apres),v:typeof APP_VERSION!=='undefined'?APP_VERSION:''});histPrune()}catch(e){}}
  if(cfg&&cfg.__remise){cfg={...cfg};delete cfg.__remise}return sc.call(this,cfg)}}
function secMarquer(cle){if(!secOn())return;saveConfig({videsVolontaires:{...(S.config.videsVolontaires||{}),[cle]:Date.now()}})}
const secAuto=()=>((S.config||{}).secu||{}).autoRemise!==false;
/* la configuration est réputée chargée quand le cloud l'a envoyée (évite d'historiser des valeurs par défaut) */
setInterval(()=>{if(!S.__cfgOk&&S.config&&S.config.entreprise&&Object.keys(S.config.entreprise).length)S.__cfgOk=true},1000);
let prT=0;async function histPrune(){if(Date.now()-prT<60000)return;prT=Date.now();try{const s=await TEAM.fs.collection('confighist').orderBy('ts','desc').get();for(const d of s.docs.slice(HIST_MAX))await TEAM.fs.collection('confighist').doc(d.id).delete()}catch(e){}}
/* signatures : l'ancienne image est gardée avant d'être remplacée (6 dernières) */
async function sigHist(k,ancien){if(!secOn()||!ancien||!String(ancien).startsWith('data:'))return;try{await TEAM.fs.collection('sighist').doc('s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)).set({ts:Date.now(),k,d:ancien});
  const s=await TEAM.fs.collection('sighist').orderBy('ts','desc').get();for(const d of s.docs.slice(SIGH_MAX*3))await TEAM.fs.collection('sighist').doc(d.id).delete()}catch(e){}}
const PARTS={vitrine:'🖼️ Vitrine (photos et blocs)',comptesPay:'💳 Comptes de paiement',pages:'🌐 Pages de l\'entreprise',reglement:'📘 Règlement intérieur',locaux:'🏢 Position du bureau',logo:'Logo',couleur:'Couleur',slogan:'Slogan'};
const TOPS={regles:'📐 Règles de calcul',paie:'💵 Réglages de la paie',roles:'🧩 Fonctions et droits',listes:'✏️ Listes modifiables',finances:'💼 Comptes de trésorerie',tauxCAD:'Taux de change'};
const SIGNL={sig:'✍️ Signature',cachet:'🔴 Cachet',sigcachet:'✍️🔴 Signature avec cachet'};
const pleinV=v=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)&&!(typeof v==='object'&&!Array.isArray(v)&&(!Object.keys(v).length||(v.blocs&&!v.blocs.length&&!v.cover&&!v.slogan)));
function partsDe(h){const L=[];const E=(h.parts||{}).entreprise;if(E)Object.keys(PARTS).forEach(k=>{if(pleinV(E[k]))L.push(['e.'+k,PARTS[k],E[k]])});
  if(E){const autres=Object.keys(E).filter(k=>!PARTS[k]);if(autres.length)L.push(['e.*','🏢 Coordonnées de l\'entreprise (nom, adresse, téléphone…)',Object.fromEntries(autres.map(k=>[k,E[k]]))])}
  Object.keys(TOPS).forEach(k=>{if(h.parts&&pleinV(h.parts[k]))L.push(['t.'+k,TOPS[k],h.parts[k]])});return L}
async function partRestaurer(cle,val){const V={...(S.config.videsVolontaires||{})};delete V[cle];
  if(cle.startsWith('e.')){const k=cle.slice(2);await saveConfig({entreprise:k==='*'?{...ent(),...val}:{...ent(),[k]:val},videsVolontaires:V,__remise:1})}else if(cle.startsWith('t.'))await saveConfig({[cle.slice(2)]:val,videsVolontaires:V,__remise:1});else if(cle.startsWith('s.')){await saveImg(cle.slice(2),val);if(S.config.videsVolontaires&&S.config.videsVolontaires[cle])await saveConfig({videsVolontaires:V,__remise:1})}}
/* ---------- 2. sauvegarde automatique ---------- */
function bkObj(){const o=backupData();o.data.sigcachet=S.sigcachet||'';return o}
async function secBackup(force){if(!secOn()||mode!=='db')return;const td=today();let last='';try{last=localStorage.getItem('ge_autoBk')||''}catch(e){}if(!force&&last===td)return;
  try{if(!force){const s=await TEAM.fs.collection('sauvegardes').orderBy('ts','desc').limit(1).get();const d=s.docs[0];if(d&&(d.data()||{}).date===td){try{localStorage.setItem('ge_autoBk',td)}catch(e){}return}}
    const o=bkObj(),t=JSON.stringify(o),n=COLLS.reduce((a,c)=>a+(S[c]||[]).length,0);if(n<1&&!force)return;const id='bk'+Date.now().toString(36),nb=Math.ceil(t.length/BK_CH);
    for(let i=0;i<nb;i++)await TEAM.fs.collection('sauvmorceaux').doc(id+'_'+i).set({bk:id,i,d:t.slice(i*BK_CH,(i+1)*BK_CH)});
    await TEAM.fs.collection('sauvegardes').doc(id).set({ts:Date.now(),date:td,n,nb,taille:t.length,v:typeof APP_VERSION!=='undefined'?APP_VERSION:'',auto:!force});
    try{localStorage.setItem('ge_autoBk',td)}catch(e){}
    const s=await TEAM.fs.collection('sauvegardes').orderBy('ts','desc').get();for(const d of s.docs.slice(BK_MAX)){const m=d.data()||{};for(let i=0;i<(m.nb||0);i++)try{await TEAM.fs.collection('sauvmorceaux').doc(d.id+'_'+i).delete()}catch(e){}await TEAM.fs.collection('sauvegardes').doc(d.id).delete()}
    if(force)toast(`Sauvegarde faite dans le cloud (${n} éléments).`)}catch(e){if(force)toast('Sauvegarde impossible : '+(typeof fbErr==='function'?fbErr(e):e))}}
async function bkLire(id){const m=await TEAM.fs.collection('sauvegardes').doc(id).get();const nb=(m.data()||{}).nb||0;let t='';for(let i=0;i<nb;i++){const c=await TEAM.fs.collection('sauvmorceaux').doc(id+'_'+i).get();t+=(c.data()||{}).d||''}return JSON.parse(t)}
async function bkRestaurer(id){let o;toast('Lecture de la sauvegarde…');try{o=await bkLire(id)}catch(e){toast('Sauvegarde illisible.');return}
  const n=COLLS.reduce((a,c)=>a+((o.data[c]||[]).length),0);if(!confirm(`Restaurer la sauvegarde du ${new Date(o.date).toLocaleString('fr-FR')} (${n} éléments) ?\n\nLes éléments de la sauvegarde remplacent ceux qui ont le même identifiant ; ce qui a été créé depuis est gardé. Les réglages de l'entreprise reprennent ceux de la sauvegarde (une copie des réglages actuels est gardée dans l'historique).`))return;
  let k=0;try{for(const c of COLLS){const L=o.data[c]||[];for(let i=0;i<L.length;i+=15){await Promise.all(L.slice(i,i+15).map(r=>r&&r.id?save(c,r).catch(()=>null):null));k+=Math.min(15,L.length-i);toast(`Restauration… ${k} / ${n}`)}}
    if(o.data.config)await saveConfig(o.data.config);if(o.data.prixOv||o.data.artOv){S.prixOv=o.data.prixOv||{};S.artOv=o.data.artOv||{};await savePrix()}
    for(const s of ['sig','cachet','sigcachet'])if(o.data[s]&&o.data[s]!==S[s])await saveImg(s,o.data[s]);toast(`Sauvegarde restaurée (${n} éléments).`);render()}catch(e){toast('La restauration s\'est arrêtée : '+(e&&e.message||e))}}
async function bkTelecharger(id){try{const o=await bkLire(id);await (downloads||localDownloads()).save({filename:`Gestion d'entreprise - sauvegarde ${o.date.slice(0,16).replace('T',' ').replace(':','h')}.json`,data:new Blob([JSON.stringify(o)],{type:'application/json'})})}catch(e){toast('Téléchargement impossible.')}}
/* ---------- 3. vérification au démarrage ---------- */
async function secVerif(manuel){if(!secOn())return;const C=[],E=ent();
  try{const s=await TEAM.fs.collection('confighist').orderBy('ts','desc').get(),H=s.docs.map(d=>({id:d.id,...d.data()}));
    const dern=f=>{for(const x of H){const a=f(x.apres||{}),b=f(x.parts||{});if(x.apres&&f(x.apres)!==undefined){if(pleinV(a))return{val:a,ts:x.ts};if(pleinV(b))return{val:b,ts:x.ts-1};continue}if(pleinV(b))return{val:b,ts:x.ts}}return null};
    Object.keys(PARTS).filter(k=>['vitrine','comptesPay','pages','reglement','locaux','logo'].includes(k)).forEach(k=>{if(pleinV(E[k]))return;const h=dern(o=>o.entreprise?o.entreprise[k]:undefined);if(h)C.push({cle:'e.'+k,l:PARTS[k],val:h.val,ts:h.ts})});
    ['roles','listes','regles'].forEach(k=>{if(pleinV(S.config[k]))return;const h=dern(o=>o[k]);if(h)C.push({cle:'t.'+k,l:TOPS[k],val:h.val,ts:h.ts})})}catch(e){}
  try{const s=await TEAM.fs.collection('sighist').orderBy('ts','desc').get(),G=s.docs.map(d=>d.data());Object.keys(SIGNL).forEach(k=>{if(S[k])return;const g=G.find(x=>x.k===k&&x.d);if(g)C.push({cle:'s.'+k,l:SIGNL[k],val:g.d,ts:g.ts})})}catch(e){}
  /* rien dans l'historique : la dernière sauvegarde automatique */
  const manque=['vitrine','comptesPay','pages'].filter(k=>!pleinV(E[k])&&!C.find(c=>c.cle==='e.'+k)),sigM=Object.keys(SIGNL).filter(k=>!S[k]&&!C.find(c=>c.cle==='s.'+k));
  if(manque.length||sigM.length){try{const s=await TEAM.fs.collection('sauvegardes').orderBy('ts','desc').limit(1).get();const d=s.docs[0];if(d){const o=await bkLire(d.id),bE=((o.data.config||{}).entreprise)||{},ts=(d.data()||{}).ts;
    manque.forEach(k=>{if(pleinV(bE[k]))C.push({cle:'e.'+k,l:PARTS[k],val:bE[k],ts,bk:1})});sigM.forEach(k=>{if(o.data[k])C.push({cle:'s.'+k,l:SIGNL[k],val:o.data[k],ts,bk:1})})}}catch(e){}}
  const VV=(S.config||{}).videsVolontaires||{};for(let i=C.length-1;i>=0;i--){if(VV[C[i].cle]&&VV[C[i].cle]>=C[i].ts){if(manuel)C[i].vol=VV[C[i].cle];else C.splice(i,1)}}
  if(!C.length){if(manuel)toast('Tout est en place : rien à restaurer.');return}
  if(!manuel&&secAuto()){for(const c of C){try{await partRestaurer(c.cle,c.val)}catch(e){}}
    $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>🛟 Données remises automatiquement</h2><div class="note" style="margin-bottom:10px">Ces éléments étaient vides alors qu'une copie existait dans le cloud. Ils ont été remis :</div>
      <div class="list">${C.map(c=>`<div class="it"><div class="main"><div class="t">${esc(c.l)}</div><div class="s">copie du ${new Date(c.ts).toLocaleString('fr-FR')}${c.bk?' (sauvegarde)':''}</div></div></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sec" onclick="closeForm();go('securite')">Voir l'historique</button><button class="btn" style="flex:1" onclick="closeForm()">OK</button></div></div></div>`;render();return}
  const sig=C.map(c=>c.cle+c.ts).join('|');if(!manuel){try{if(localStorage.getItem('ge_secIgn')===sig)return}catch(e){}}
  window.__secC=C;$('#modalRoot').innerHTML=`<div class="modal-bg"><div class="modal"><h2>🛟 Données à remettre</h2><div class="note" style="margin-bottom:10px">Ces éléments sont vides alors qu'une copie existe dans le cloud. Coche ce qu'il faut remettre.</div>
    <div class="chkl">${C.map((c,i)=>`<label class="chk"><input type="checkbox" class="secC" value="${i}" ${c.vol?'':'checked'}> ${esc(c.l)} <small class="mute">· copie du ${new Date(c.ts).toLocaleString('fr-FR')}${c.bk?' (sauvegarde)':''}${c.vol?' · vidé par toi le '+new Date(c.vol).toLocaleDateString('fr-FR'):''}</small></label>`).join('')}</div>
    <div class="row" style="margin-top:8px"><button class="btn sec" onclick="try{localStorage.setItem('ge_secIgn',${esc(JSON.stringify(sig))})}catch(e){};closeForm()">Plus tard</button><button class="btn" style="flex:1" onclick="secRemettre()">Remettre</button></div></div></div>`}
async function secRemettre(){const C=window.__secC||[],I=[...document.querySelectorAll('.secC:checked')].map(x=>+x.value);closeForm();for(const i of I){try{await partRestaurer(C[i].cle,C[i].val)}catch(e){}}toast(`${I.length} élément(s) remis en place.`);render()}
/* au démarrage : vérification, puis sauvegarde du jour ; à chaque nouvelle version, la vérification est refaite */
let secStart=false;setInterval(()=>{if(secStart||!secOn()||!S.__cfgOk)return;secStart=true;
  let v0='';try{v0=localStorage.getItem('ge_verSec')||'';localStorage.setItem('ge_verSec',typeof APP_VERSION!=='undefined'?APP_VERSION:'')}catch(e){}
  setTimeout(()=>secVerif(false),v0&&v0!==APP_VERSION?3000:8000);setTimeout(()=>secBackup(false),25000);setInterval(()=>secBackup(false),6*3600000)},2000);
/* ---------- écran « Historique et sauvegardes » ---------- */
async function viewSecu(){return `<div class="card"><h3 style="margin-top:0">🕘 Historique des réglages</h3><div class="sm mute" style="margin-bottom:8px">Avant chaque modification de « Mon entreprise » (vitrine, comptes, pages, règlement, fonctions…), l'ancienne version est gardée ici (${HIST_MAX} dernières).</div><div id="secH" class="sm mute">Chargement…</div></div>
  <div class="card"><h3 style="margin-top:0">✍️ Anciennes signatures et cachets</h3><div id="secS" class="sm mute">Chargement…</div></div>
  <div class="card"><div class="row between"><h3 style="margin:0">💾 Sauvegardes automatiques</h3><button class="btn small" onclick="secBackup(true).then(()=>secCharger())">Sauvegarder maintenant</button></div><div class="sm mute" style="margin:6px 0 8px">Une copie complète de toutes les données, chaque jour, dans le cloud (${BK_MAX} dernières).</div><div id="secB" class="sm mute">Chargement…</div></div>
  <div class="card"><label class="chk"><input type="checkbox" ${secAuto()?'checked':''} onchange="saveConfig({secu:{...((S.config||{}).secu||{}),autoRemise:this.checked}});toast(this.checked?'Remise automatique activée':'L\'application te demandera avant de remettre')"> 🛟 Au démarrage, remettre automatiquement ce qui a disparu</label>
    <div class="sm mute" style="margin-top:4px">Ce que tu vides toi-même (par exemple en supprimant tous les blocs de la vitrine) n'est jamais remis.</div></div>
  <button class="btn sec block" onclick="secVerif(true)">🛟 Vérifier qu'il ne manque rien</button>`}
async function secCharger(){if(!secOn())return;const H=$('#secH'),G=$('#secS'),B=$('#secB');
  try{const s=await TEAM.fs.collection('confighist').orderBy('ts','desc').get();window.__secH=s.docs.map(d=>({id:d.id,...d.data()}));if(H)H.innerHTML=window.__secH.length?`<div class="list">${window.__secH.map((h,i)=>{const P=partsDe(h);return `<div class="it"><div class="main"><div class="t">${new Date(h.ts).toLocaleString('fr-FR')}</div><div class="s">${esc(P.map(p=>p[1]).join(' · ')||'—')}</div></div>${P.length?`<button class="btn sec small" onclick="secVoirH(${i})">Restaurer…</button>`:''}</div>`}).join('')}</div>`:'Aucune modification enregistrée pour l\'instant.'}catch(e){if(H)H.textContent='Lecture impossible.'}
  try{const s=await TEAM.fs.collection('sighist').orderBy('ts','desc').get();window.__secG=s.docs.map(d=>d.data());if(G)G.innerHTML=window.__secG.length?`<div class="rtvg">${window.__secG.map((g,i)=>`<button class="rtvi" style="background-image:url('${g.d}');background-size:contain;background-repeat:no-repeat;background-color:#fff" onclick="if(confirm('Remettre cette image comme ${esc(SIGNL[g.k]||g.k)} ?'))saveImg('${g.k}',window.__secG[${i}].d).then(()=>toast('Image remise.'))"><span>${esc((SIGNL[g.k]||g.k).replace(/^\S+ /,''))} · ${new Date(g.ts).toLocaleDateString('fr-FR')}</span></button>`).join('')}</div>`:'Aucune ancienne image.'}catch(e){if(G)G.textContent='Lecture impossible.'}
  try{const s=await TEAM.fs.collection('sauvegardes').orderBy('ts','desc').get();if(B)B.innerHTML=s.docs.length?`<div class="list">${s.docs.map(d=>{const m=d.data()||{};return `<div class="it"><div class="main"><div class="t">${new Date(m.ts).toLocaleString('fr-FR')} ${m.auto?chip('auto',''):chip('manuelle','blue')}</div><div class="s">${m.n} élément(s) · ${N((m.taille||0)/1e6,1)} Mo · version ${esc(m.v||'')}</div></div><div class="row" style="gap:4px"><button class="btn ghost small" title="Télécharger" onclick="bkTelecharger('${d.id}')">⬇️</button><button class="btn sec small" onclick="bkRestaurer('${d.id}')">Restaurer</button></div></div>`}).join('')}</div>`:'Aucune sauvegarde pour l\'instant : la première se fait automatiquement aujourd\'hui.'}catch(e){if(B)B.textContent='Lecture impossible.'}}
function secVoirH(i){const h=(window.__secH||[])[i];if(!h)return;const P=partsDe(h);window.__secP=P;
  $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>Restaurer · ${new Date(h.ts).toLocaleString('fr-FR')}</h2><div class="sm mute" style="margin-bottom:8px">Coche ce qui doit reprendre la valeur d'avant cette modification. Les réglages actuels sont gardés dans l'historique.</div>
    <div class="chkl">${P.map((p,j)=>`<label class="chk"><input type="checkbox" class="secP" value="${j}"> ${esc(p[1])}${p[0]==='e.vitrine'?` <small class="mute">(${(p[2].blocs||[]).length} bloc(s))</small>`:''}</label>`).join('')}</div>
    <div class="row" style="margin-top:8px"><button class="btn sec" onclick="closeForm()">Annuler</button><button class="btn" style="flex:1" onclick="secRestH()">Restaurer</button></div></div></div>`}
async function secRestH(){const P=window.__secP||[],I=[...document.querySelectorAll('.secP:checked')].map(x=>+x.value);if(!I.length){toast('Coche au moins un élément.');return}closeForm();for(const j of I)await partRestaurer(P[j][0],P[j][2]);toast('Restauré.');render()}
Object.assign(LVIEWS,{securite:['Historique et sauvegardes',()=>{setTimeout(secCharger,0);return '<div id="secV"></div>'}]});
{const rd=render;render=function(){const r=rd.apply(this,arguments);if(ui.view==='securite'){const v=$('#secV');if(v&&!v.dataset.ok){v.dataset.ok=1;viewSecu().then(h=>{v.innerHTML=h;secCharger()})}}return r}}
{const mi=menuItems;menuItems=function(){const T=mi();if(secOn()){const g=T.find(x=>x[0]==='Réglages');if(g)g[1].push({ic:'🕘',l:'Historique et sauvegardes',f:"go('securite')",on:ui.view==='securite'})}return T}}
