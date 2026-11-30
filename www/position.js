/* position.js — emplacement de pointage du chantier : enregistré la première fois sur place par le gérant, le chef de chantier,
   le conducteur des travaux ou le client, avec un nom ; messages clairs au pointage (emplacement exact / incorrect)
   et pendant la journée (sortie de la zone de travail, retour) */
if(!COLLS.includes('chpos')){COLLS.push('chpos');S.chpos=S.chpos||[]}
const enEquipe=()=>typeof TEAM!=='undefined'&&TEAM.on;
const chposDe=cid=>(S.chpos||[]).find(p=>p.chantierId===cid||p.id===cid);
/* la position envoyée par un membre complète le chantier (le gérant l'enregistre dans le chantier) */
function posSync(){(S.chpos||[]).forEach(p=>{const c=S.chantiers.find(x=>x.id===(p.chantierId||p.id));if(!c||num(c.lat))return;Object.assign(c,{lat:p.lat,lng:p.lng,rayon:p.rayon,posNom:p.nom,posPar:p.par,posDate:p.date})});
  if(enEquipe()&&TEAM.admin)(S.chpos||[]).forEach(p=>{const c=S.chantiers.find(x=>x.id===(p.chantierId||p.id));if(c&&!c.posEnreg&&!POSDONE[c.id]){POSDONE[c.id]=1;save('chantiers',{...c,posEnreg:true}).catch(()=>{})}})}
const POSDONE={};
const posNom=cid=>{if(cid==='bureau')return lieuNom('bureau');const c=S.chantiers.find(x=>x.id===cid)||{};return c.posNom||c.nom||'le chantier'};
function peutPos(){if(!enEquipe()||TEAM.admin)return true;const me=TEAM.me||{};if(me.posOk!=null)return !!me.posOk;return typeof roleR==='function'&&!!roleR(me.role).pos}
/* ---------- enregistrer l'emplacement ---------- */
let POSG=null;
function formPosition(cid){const c=S.chantiers.find(x=>x.id===cid);if(!c)return;const deja=num(c.lat),adm=!enEquipe()||TEAM.admin;
  if(deja&&!adm){toast(`L'emplacement est déjà enregistré${c.posPar?' par '+c.posPar:''}. Seul le gérant peut le changer.`);return}
  if(!peutPos()){toast("Le gérant ne t'a pas autorisé à enregistrer l'emplacement du chantier.");return}POSG=deja?{lat:num(c.lat),lng:num(c.lng),acc:0}:null;
  $('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>📍 Emplacement de pointage</h2><div class="sm mute" style="margin-bottom:10px">${esc(c.nom)}</div>
    <div class="note" style="margin-bottom:10px">Tiens-toi <b>sur le chantier</b>, à l'endroit où les ouvriers arrivent (portail, baraque de chantier…), puis touche le bouton. Ensuite, chaque pointage est vérifié à partir de ce point.</div>
    <label class="f"><span>Nom de l'emplacement</span><input id="psN" value="${esc(c.posNom||'')}" placeholder="ex. Portail principal, Villa Kaptue Logbessou"></label>
    <button type="button" class="btn sec block" id="psG" onclick="posPrendre()">📡 Prendre ma position actuelle</button><div id="psR" class="res" style="margin:8px 0">${deja?`Position actuelle : ${N(num(c.lat),5)}, ${N(num(c.lng),5)}`:'Aucune position prise.'}</div>
    <label class="f"><span>Rayon autorisé autour du point (m)</span><input id="psRy" inputmode="numeric" value="${esc(String(num(c.rayon)||PR().rayon||100))}"></label>
    <div class="row" style="margin-top:6px"><button class="btn sec" onclick="closeForm()">Annuler</button><button class="btn" style="flex:1" onclick="posEnregistrer('${cid}')">Enregistrer l'emplacement</button></div></div></div>`}
async function posPrendre(){const b=$('#psG'),r=$('#psR');b.disabled=true;r.textContent='Recherche de la position… (reste immobile quelques secondes)';
  try{let g=await getPos();if(g.acc>30){try{const g2=await getPos();if(g2.acc<g.acc)g=g2}catch(e){}}POSG=g;
    r.innerHTML=`📍 ${N(g.lat,5)}, ${N(g.lng,5)} · précision <b>${g.acc} m</b>${g.acc>50?' <span class="pst warn">imprécis : sors à découvert et recommence</span>':' <span class="pst ok">bonne précision</span>'}`}
  catch(e){r.textContent='Position introuvable : active la localisation (GPS) et autorise l\'application. '+(e.message||'')}b.disabled=false}
async function posEnregistrer(cid){const c=S.chantiers.find(x=>x.id===cid),nom=($('#psN').value||'').trim(),ry=num($('#psRy').value)||PR().rayon||100;
  if(!POSG){toast("Touche d'abord « Prendre ma position actuelle »");return}if(!nom){toast("Donne un nom à l'emplacement (ex. Portail principal)");return}if(POSG.acc>100&&!confirm(`La précision du GPS est faible (${POSG.acc} m). Enregistrer quand même ?`))return;
  const par=enEquipe()?teamNom():(ent().signataire||'Gérant'),p={lat:POSG.lat,lng:POSG.lng,rayon:ry,posNom:nom,posPar:par,posDate:today()};
  try{if(!enEquipe()||TEAM.admin)await save('chantiers',{...c,...p});
    else{await TEAM.fs.doc('chpos/'+cid).set({chantierId:cid,lat:p.lat,lng:p.lng,rayon:ry,acc:POSG.acc,nom,par,uid:teamUid(),date:today(),ts:Date.now()});Object.assign(c,p)}
    if(typeof log==='function')try{await log(cid,`📍 Emplacement de pointage enregistré : « ${nom} » (rayon ${ry} m) par ${par}`)}catch(e){}
    closeForm();toast(`📍 Emplacement « ${nom} » enregistré : le pointage est maintenant vérifié à partir de ce point.`);scheduleRender()}
  catch(e){toast(typeof fbErr==='function'?fbErr(e):'Erreur : '+(e.message||e))}}
function posCarte(c){const p=num(c.lat),adm=!enEquipe()||TEAM.admin;
  if(p)return `<div class="card pscard"><div class="row between"><div><b>📍 ${esc(c.posNom||'Emplacement de pointage')}</b><div class="sm mute">Rayon ${num(c.rayon)||PR().rayon} m${c.posPar?' · enregistré par '+esc(c.posPar):''}${c.posDate?' le '+dfr(c.posDate):''}</div></div>${adm?`<button class="btn ghost small" onclick="formPosition('${c.id}')">Modifier</button>`:''}</div></div>`;
  if(peutPos())return `<div class="alert pscard" style="margin-bottom:12px"><b>📍 Emplacement de pointage à enregistrer</b><div class="sm" style="margin:4px 0 8px">Sans lui, la présence des ouvriers ne peut pas être vérifiée. Sur le chantier, touche le bouton.</div><button class="btn small" onclick="formPosition('${c.id}')">📍 Enregistrer l'emplacement ici</button></div>`;
  return `<div class="note pscard" style="margin-bottom:12px">📍 L'emplacement de pointage de ce chantier n'est pas encore enregistré.</div>`}
{const vc=viewChantier;viewChantier=function(ch){posSync();const h=vc(ch);if(!['apercu','pointage'].includes(ui.tab)||h.includes('pscard'))return h;const i=h.indexOf('</div>',h.indexOf('class="bnav'));
  const k=h.indexOf('<div class="card');return k<0?h+posCarte(ch):h.slice(0,k)+posCarte(ch)+h.slice(k)}}
{const rd=render;render=function(){posSync();const r=rd.apply(this,arguments);try{if(enEquipe()&&!TEAM.admin&&ui.view==='home'&&peutPos()){const app=$('#app'),s=app&&[...app.querySelectorAll('.secth')].find(x=>/Mes chantiers/.test(x.textContent));
    if(s&&!app.querySelector('.pshome'))S.chantiers.filter(c=>!num(c.lat)&&c.statut!=='fini').forEach(c=>s.insertAdjacentHTML('beforebegin',`<div class="alert pshome" style="margin-bottom:10px"><b>📍 ${esc(c.nom)}</b> : l'emplacement de pointage n'est pas encore enregistré. Sur place ?<button class="btn small" style="margin-top:6px;display:block" onclick="formPosition('${c.id}')">Enregistrer l'emplacement ici</button></div>`))}}catch(e){}return r}}
/* ---------- messages au pointage ---------- */
const moiEmp=()=>enEquipe()&&!TEAM.admin&&TEAM.me&&TEAM.me.employeId||null;
function ptMsg(e,t){if(typeof msgEmp==='function')msgEmp('Pointage',e,t)}
function ptModal(titre,t,ok){$('#modalRoot').innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeForm()"><div class="modal"><h2>${esc(titre)}</h2><div class="${ok?'pst ok':'alert'}" style="display:block;white-space:pre-wrap;padding:10px;border-radius:10px">${esc(t)}</div><button class="btn block" style="margin-top:10px" onclick="closeForm()">Compris</button></div></div>`;
  try{navigator.vibrate&&navigator.vibrate(ok?[120]:[300,150,300])}catch(_){}}
{const pt=pointer;pointer=async function(eid,force){posSync();const e=S.employes.find(x=>x.id===eid);const avant=e&&ptOuvert(eid);const r=await pt(eid,force);
  try{if(!e)return r;const apres=ptOuvert(eid),lieu=(avant&&avant.lieu)||(apres&&apres.lieu)||e.chantierId||'bureau',lp=lieuPos(lieu),mine=moiEmp()===eid||!enEquipe();
    const fait=avant?!apres:!!apres;if(!fait||!lp)return r;const p=avant?S.pointages.find(x=>x.id===avant.id)||avant:apres,g=avant?p.gF:p.gD,d=g&&g.dist!=null?` (à ${g.dist} m du point)`:'',h=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
    const t=avant?`Tu es bien sur « ${posNom(lieu)} »${d}.\nFin de journée enregistrée à ${h}${avant.debut?' · '+hTxt(dureeMin({...avant,fin:new Date().toISOString()}))+' de présence':''}.`:`Tu es bien sur « ${posNom(lieu)} »${d}.\nArrivée enregistrée à ${h}. Bonne journée !`;
    if(mine&&moiEmp()===eid){ptModal('✅ Emplacement exact',t,true);ptMsg(e,'✅ Emplacement exact. '+t.replace(/\n/g,' '))}}catch(_){}return r}}
{const ph=ptHors;ptHors=function(eid,msg,type,sens){ph(eid,msg,type,sens);const h=document.querySelector('#modalRoot h2');if(h&&type!=='gps')h.textContent='❌ Emplacement incorrect';
  const e=S.employes.find(x=>x.id===eid);if(e&&moiEmp()===eid)ptMsg(e,`❌ Emplacement incorrect : ${msg} Pointage refusé.`)}}
/* ---------- pendant la journée : sortie de la zone et retour ---------- */
const ZONE={};let zoneBusy=false;
async function zoneCheck(eid){if(zoneBusy)return;const o=ptOuvert(eid),e=S.employes.find(x=>x.id===eid);if(!o||!e)return;const lieu=o.lieu||e.chantierId||'bureau',lp=lieuPos(lieu);if(!lp)return;
  zoneBusy=true;try{const g=await getPos();if((g.acc||0)>150)return;const d=Math.round(distM(g,lp)),dedans=d<=lp.r+Math.min(g.acc||0,50),z=ZONE[eid]||(ZONE[eid]={dedans:true}),hh=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
    if(!dedans&&z.dedans){z.dedans=false;z.t=Date.now();const t=`Tu es à ${d>=1000?N(d/1000,1)+' km':d+' m'} de « ${posNom(lieu)} » (${hh}).\nReviens sur la zone de pointage : le temps passé hors de la zone de travail n'est pas payé.`;
      await save('pointages',{...o,sorties:[...(o.sorties||[]),{ts:Date.now(),dist:d}]});ptModal('🚶 Tu as quitté la zone de travail',t,false);ptMsg(e,'🚶 Sortie de la zone de travail. '+t.replace(/\n/g,' '))}
    else if(!dedans&&!z.dedans&&Date.now()-z.t>15*60000){z.t=Date.now();const t=`Tu es toujours à ${d>=1000?N(d/1000,1)+' km':d+' m'} de « ${posNom(lieu)} ». Retourne sur la zone de pointage.`;ptModal('⚠️ Toujours hors de la zone',t,false);ptMsg(e,'⚠️ '+t)}
    else if(dedans&&!z.dedans){z.dedans=true;const p=S.pointages.find(x=>x.id===o.id)||o,S_=[...(p.sorties||[])];if(S_.length&&!S_[S_.length-1].retour)S_[S_.length-1]={...S_[S_.length-1],retour:Date.now()};
      await save('pointages',{...p,sorties:S_});const t=`De retour sur « ${posNom(lieu)} » à ${hh}.`;toast('✅ Emplacement exact : '+t);ptMsg(e,'✅ Emplacement exact. '+t)}}
  catch(_){}finally{zoneBusy=false}}
{const cv=ctrlVerifier;ctrlVerifier=function(eid,force){if(moiEmp()===eid)zoneCheck(eid);return cv(eid,force)}}

