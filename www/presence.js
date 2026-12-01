/* presence.js — statut en ligne et historique de connexion des comptes membres.
   Le membre écrit dans son propre profil (profils/{uid}) : « vu » (dernière activité) et « cnx » (ses dernières séances).
   Le gérant le lit : pastille verte « En ligne » ou « Vu il y a … », et l'historique de chaque compte. Aucune règle Firebase à changer. */
const PRES={tick:null,cur:null,busy:false};
const PRES_BEAT=120000,PRES_ON=300000,PRES_NEW=600000,PRES_MAX=60;
function presAppareil(){try{if(typeof isNative==='function'&&isNative())return '📱 Android';if(/Electron/i.test(navigator.userAgent))return '💻 Windows';return /Mobi|Android|iPhone/i.test(navigator.userAgent)?'🌐 Navigateur (téléphone)':'🌐 Navigateur (ordinateur)'}catch(e){return '🌐 Navigateur'}}
function presMembre(){return typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin&&TEAM.user&&TEAM.fs}
async function presEcrire(fin){if(!presMembre()||PRES.busy)return;PRES.busy=true;
  try{const uid=TEAM.user.uid,now=Date.now(),p=(S.profils||[]).find(x=>x.id===uid)||{};let L=Array.isArray(p.cnx)?p.cnx.slice():[];
    const last=L[L.length-1];
    if(!PRES.cur||!last||last.id!==PRES.cur||now-(num(last.f)||0)>PRES_NEW){PRES.cur='c'+now.toString(36);L.push({id:PRES.cur,d:now,f:now,a:presAppareil(),v:typeof APP_VERSION!=='undefined'?APP_VERSION:''})}
    else L[L.length-1]={...last,f:now};
    if(L.length>PRES_MAX)L=L.slice(-PRES_MAX);
    await TEAM.fs.doc('profils/'+uid).set({vu:now,enLigne:!fin,cnx:L,nomCompte:(TEAM.me||{}).nom||''},{merge:true})}catch(e){}
  PRES.busy=false}
function presDemarrer(){if(!presMembre()||PRES.tick)return;presEcrire(false);
  PRES.tick=setInterval(()=>{if(document.visibilityState!=='hidden')presEcrire(false)},PRES_BEAT);
  document.addEventListener('visibilitychange',()=>{if(!presMembre())return;presEcrire(document.visibilityState==='hidden')});
  window.addEventListener('pagehide',()=>{if(presMembre())presEcrire(true)})}
function presArreter(){if(PRES.tick){clearInterval(PRES.tick);PRES.tick=null}if(presMembre())presEcrire(true);PRES.cur=null}
/* déconnexion : on marque la fin de séance avant de quitter */
if(typeof teamLogout==='function'){const tlP=teamLogout;teamLogout=async function(){try{if(presMembre()){if(PRES.tick){clearInterval(PRES.tick);PRES.tick=null}await presEcrire(true);PRES.cur=null}}catch(e){}return tlP.apply(this,arguments)}}
/* démarrage dès que le compte membre est chargé */
setInterval(()=>{if(presMembre()&&!PRES.tick&&TEAM.me)presDemarrer()},3000);

/* ---------- côté gérant ---------- */
function presDe(uid){const p=(S.profils||[]).find(x=>x.id===uid)||{};const vu=num(p.vu)||0;
  return{vu,on:!!vu&&p.enLigne!==false&&Date.now()-vu<PRES_ON,cnx:Array.isArray(p.cnx)?p.cnx:[]}}
function presDepuis(ts){if(!ts)return 'jamais connecté';const s=Math.max(0,(Date.now()-ts)/1000),m=Math.round(s/60),h=Math.round(s/3600),j=Math.floor(s/86400);
  if(s<90)return "à l'instant";if(m<60)return 'il y a '+m+' min';if(h<24)return 'il y a '+h+' h';
  const d=new Date(ts),hh=d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});if(j<1)return 'hier à '+hh;if(j<2)return 'hier à '+hh;if(j<30)return 'il y a '+j+' jours';return 'le '+d.toLocaleDateString('fr-FR')}
function presPastille(uid,court){const P=presDe(uid);
  return P.on?`<span class="pres on" title="En ligne">● En ligne</span>`:`<span class="pres off">● ${P.vu?(court?'':'Vu ')+presDepuis(P.vu):'Jamais connecté'}</span>`}
function presDuree(ms){const m=Math.max(1,Math.round(ms/60000));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')}
function voirConnexions(uid){const u=(TEAM.users||[]).find(x=>x.uid===uid)||{},P=presDe(uid),L=P.cnx.slice().reverse();
  const jour=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),hm=t=>new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  let h=`<div class="row between" style="margin-bottom:8px"><div><b>${esc(u.nom||'')}</b><div class="sm mute">${esc((typeof roleR==='function'?roleR(u.role).l:(ROLES[u.role]||{}).l)||u.role||'')}</div></div>${presPastille(uid)}</div>`;
  if(!L.length)h+=`<div class="sm mute">Aucune connexion enregistrée. L'historique commence dès que la personne ouvre l'application avec cette version.</div>`;
  else{let j='';h+=`<div class="list">`;L.forEach((c,i)=>{const jj=jour(c.d);if(jj!==j){j=jj;h+=`<div class="sm" style="margin:10px 0 4px;font-weight:600;text-transform:capitalize">${esc(jj)}</div>`}
      const encours=i===0&&P.on;h+=`<div class="it"><div class="main"><div class="t">${hm(c.d)} → ${encours?'<b style="color:#16a34a">en cours</b>':hm(c.f)}</div><div class="s">${esc(c.a||'')}${c.v?' · version '+esc(c.v):''}</div></div><div class="sm mute">${presDuree(num(c.f)-num(c.d))}</div></div>`});h+=`</div>`;
    const t7=Date.now()-7*86400000,tot=L.filter(c=>num(c.d)>t7).reduce((a,c)=>a+num(c.f)-num(c.d),0);h+=`<div class="note" style="margin-top:10px">7 derniers jours : ${L.filter(c=>num(c.d)>t7).length} connexion(s) · ${presDuree(tot)} au total. Les ${PRES_MAX} dernières séances sont gardées.</div>`}
  openForm({title:'🕘 Historique de connexion',fields:[{type:'html',html:h}],submit:'Fermer',onSave:()=>{}})}
/* liste des accès : pastille et bouton Historique */
if(typeof viewAcces==='function'){const vaPr=viewAcces;viewAcces=function(){let h=vaPr();const U=(TEAM.users||[]).filter(u=>!u.remplacePar);
  U.forEach(u=>{const k=`<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sec small" onclick="formAcces('${u.uid}')">`;
    if(h.includes(k))h=h.replace(k,`<div class="sm" style="margin-top:4px">${presPastille(u.uid)}</div>`+k.replace('<button class="btn sec small"',`<button class="btn ghost small" onclick="voirConnexions('${u.uid}')">🕘 Connexions</button><button class="btn sec small"`))});
  const n=U.filter(u=>u.actif!==false&&presDe(u.uid).on).length;
  return `<div class="card row between" style="margin-bottom:10px;padding:10px 12px"><span>🟢 <b>${n}</b> membre${n>1?'s':''} en ligne</span><button class="btn ghost small" onclick="go('connexions')">Voir tout</button></div>`+h}}
/* écran « Connexions » : tous les membres, en ligne d'abord, puis du plus récent au plus ancien */
function viewConnexions(){const U=(TEAM.users||[]).filter(u=>!u.remplacePar&&u.actif!==false).map(u=>({u,P:presDe(u.uid)})).sort((a,b)=>(b.P.on-a.P.on)||(b.P.vu-a.P.vu));
  if(!U.length)return `<div class="card sm mute">Aucun compte membre.</div>`;
  return `<div class="note" style="margin-bottom:10px">« En ligne » : l'application est ouverte en ce moment (actualisé toutes les 2 minutes). Touche une personne pour voir son historique de connexion.</div><div class="card"><div class="list">${U.map(({u,P})=>`<div class="it click" onclick="voirConnexions('${u.uid}')"><div class="main"><div class="t">${esc(u.nom)}</div><div class="s">${esc((typeof roleR==='function'?roleR(u.role).l:(ROLES[u.role]||{}).l)||u.role||'')}${P.cnx.length?' · '+P.cnx.length+' séance(s)':''}</div></div>${presPastille(u.uid)}</div>`).join('')}</div></div>`}
Object.assign(LVIEWS,{connexions:['Connexions des membres',viewConnexions]});
{const mi=menuItems;menuItems=function(){const T=mi();try{if(TEAM.on&&TEAM.admin){const g=T.find(x=>x[1]&&x[1].some(i=>/go\('acces'\)/.test(i.f||'')))||T.find(x=>x[0]==='Réglages');if(g)g[1].push({ic:'🟢',l:'Connexions des membres',f:"go('connexions')",on:ui.view==='connexions'})}}catch(e){}return T}}
/* l'écran du gérant se met à jour tout seul (« il y a 3 min » → « il y a 5 min ») */
setInterval(()=>{try{if(typeof TEAM!=='undefined'&&TEAM.on&&TEAM.admin&&['acces','connexions'].includes(ui.view)&&!document.querySelector('#frm'))scheduleRender()}catch(e){}},60000);
{const st=document.createElement('style');st.textContent=`.pres{font-size:12px;font-weight:600;white-space:nowrap}.pres.on{color:#16a34a}.pres.off{color:#6b7280}.pres.on:before{content:'';display:inline-block;width:0}`;document.head.appendChild(st)}
