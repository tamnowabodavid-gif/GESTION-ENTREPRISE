/* vitrine.js — page d'accueil : vitrine publicitaire de l'entreprise (photos + textes) vue par clients, employés, partenaires ;
   graphiques déplacés dans chaque projet ; mini-frise d'avancement sous chaque chantier */
const vitCfg=()=>({titre:'',slogan:'',cover:null,blocs:[],...(ent().vitrine||{})});
const imgU=p=>p&&p.id?'/_blob/'+encodeURIComponent(p.id):'';
const VCIB={clients:'Clients',employes:'Employés',partenaires:'Partenaires'};
function vitPublic(){if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin)return null;try{const p=rgPersonne('me').profil;return p==='client'?'clients':p==='externe'?'partenaires':'employes'}catch(e){return'employes'}}
function vitLien(l){l=String(l||'').trim();if(!l)return'';if(/^\+?[\d\s]{8,}$/.test(l)){const t=typeof telWa==='function'?telWa(l):l.replace(/\D/g,'');return 'https://wa.me/'+t}return /^https?:/i.test(l)?l:'https://'+l}
function vitrineHome(){const V=vitCfg(),E=ent(),pub=vitPublic(),adm=!pub,B=V.blocs.filter(b=>!b.cache&&(!pub||!(b.pour&&b.pour.length)||b.pour.includes(pub)));
  if(!adm&&!V.cover&&!B.length&&!V.slogan)return'';
  const cov=V.cover?`<div class="vcov" style="background-image:url('${imgU(V.cover)}')"><div class="vcov-t"><b>${esc(V.titre||E.nom||'')}</b>${V.slogan||E.slogan?`<span>${esc(V.slogan||E.slogan)}</span>`:''}</div></div>`
    :`<div class="vcov vcov0"><div class="vcov-t"><b>${esc(V.titre||E.nom||'Notre entreprise')}</b><span>${esc(V.slogan||E.slogan||E.activite||'Ajoute une photo de couverture et ton slogan')}</span></div></div>`;
  const cards=B.map(b=>`<div class="vcard">${b.photos&&b.photos[0]?`<div class="vph" data-b="${b.id}" data-i="0" onclick="vitGalerie('${b.id}',+this.dataset.i)" style="background-image:url('${imgU(b.photos[0])}')">${b.photos.length>1?`<span class="vnb">1 / ${b.photos.length}</span><div class="vdots">${b.photos.slice(0,15).map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>`:''}<span class="vzoom">🔍</span></div>`:''}
    <div class="vtx">${b.titre?`<b>${esc(b.titre)}</b>`:''}${b.texte?`<p>${esc(b.texte)}</p>`:''}${b.btn&&b.lien?`<a class="btn small" href="${esc(vitLien(b.lien))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(b.btn)}</a>`:''}${adm?`<div class="vadm"><button class="btn ghost small" onclick="formVitBloc('${b.id}')">✏️ Modifier</button><button class="btn ghost small" onclick="confirmDel(this,()=>vitSupprimer('${b.id}'),true)">🗑</button></div>`:''}</div></div>`).join('');
  return `<div class="vitrine"><div class="row between" style="margin:4px 0 8px"><div class="secth" style="margin:0">${adm?'Vitrine de l\'entreprise':'À la une'}</div>${adm?`<button class="btn ghost small" onclick="go('vitedit')">✏️ Personnaliser</button>`:''}</div>
    ${cov}${cards?`<div class="vrow">${cards}</div>`:adm?`<div class="card sm mute" style="margin-top:10px">Ajoute des blocs : réalisations en photos, offres du moment, savoir-faire, témoignages, recrutement… Ils s'affichent à l'accueil chez tes clients, employés et partenaires.<br><button class="btn small" style="margin-top:8px" onclick="formVitBloc()">＋ Ajouter un bloc</button></div>`:''}
    <button class="btn sec block" style="margin-top:10px" onclick="go('vitrine')">🏢 Découvrir ${esc(E.nom||'l\'entreprise')}</button>
    ${adm?`<div class="note">Ce que voient tes clients, employés et partenaires à l'ouverture de l'application. Chaque bloc peut être réservé à un public.</div>`:''}</div>`}
/* ---------- gestion de la vitrine ---------- */
function viewVitEdit(){const V=vitCfg();
  let h=`<div class="card"><h3>Couverture</h3>${V.cover?`<div class="vcov" style="background-image:url('${imgU(V.cover)}');margin-bottom:8px"></div>`:''}<div class="sm mute" style="margin-bottom:8px">${esc(V.titre||ent().nom||'')} — ${esc(V.slogan||'pas de slogan')}</div><button class="btn small" onclick="formVitCouv()">✏️ Photo, titre et slogan</button></div>
    <div class="card"><div class="row between"><h3 style="margin:0">Blocs (${V.blocs.length})</h3><button class="btn small" onclick="formVitBloc()">＋ Bloc</button></div><div class="sm mute" style="margin:4px 0 8px">Ils défilent à l'accueil, dans cet ordre.</div>`;
  if(!V.blocs.length)h+=`<div class="empty sm">Idées : « Nos réalisations » (photos de chantiers finis), « Clé en main : de la conception à la remise des clés », « Énergie solaire », « Ils nous font confiance », « Nous recrutons »…</div>`;
  else h+=`<div class="list">${V.blocs.map((b,i)=>`<div class="it"><div class="main click" onclick="formVitBloc('${b.id}')"><div class="t">${b.cache?'🙈 ':''}${esc(b.titre||'(sans titre)')}</div><div class="s">${(b.photos||[]).length} photo(s) · ${b.pour&&b.pour.length?b.pour.map(x=>VCIB[x]).join(', '):'Tout le monde'}</div></div>
    <div class="amt"><div class="row" style="gap:2px"><button class="btn ghost small" ${i?'':'disabled'} onclick="vitMove(${i},-1)" aria-label="Monter">↑</button><button class="btn ghost small" ${i<V.blocs.length-1?'':'disabled'} onclick="vitMove(${i},1)" aria-label="Descendre">↓</button><button class="btn ghost small" onclick="formVitBloc('${b.id}')" aria-label="Modifier">✏️</button><button class="btn ghost small" onclick="vitMasquer('${b.id}')" aria-label="${b.cache?'Afficher':'Masquer'}">${b.cache?'👁️':'🙈'}</button><button class="btn ghost small delb" onclick="confirmDel(this,()=>vitSupprimer('${b.id}'),true)" aria-label="Supprimer">🗑</button></div></div></div>`).join('')}</div>`;
  return h+`</div><div class="card"><h3>Aperçu</h3>${vitrineHome()}</div>`}
async function vitSave(v){await saveConfig({entreprise:{...ent(),vitrine:{...vitCfg(),...v}}})}
async function vitSupprimer(id){const b=vitCfg().blocs.find(x=>x.id===id);await vitSave({blocs:vitCfg().blocs.filter(x=>x.id!==id)});toast(`Bloc « ${b&&b.titre||''} » supprimé`)}
async function vitMasquer(id){await vitSave({blocs:vitCfg().blocs.map(x=>x.id===id?{...x,cache:!x.cache}:x)});toast('Bloc mis à jour')}
async function vitMove(i,d){const B=[...vitCfg().blocs],j=i+d;if(j<0||j>=B.length)return;[B[i],B[j]]=[B[j],B[i]];await vitSave({blocs:B})}
function formVitCouv(){const V=vitCfg();openForm({title:'Couverture de la vitrine',values:{titre:V.titre||ent().nom||'',slogan:V.slogan||ent().slogan||''},fields:[{type:'html',html:photoWidget('vitCov',V.cover?[V.cover]:[],'Photo de couverture (ex. ton plus beau chantier fini)')},{k:'titre',label:'Titre'},{k:'slogan',label:'Slogan',ph:'ex. Bâtir solide, livrer à temps'}],
  onSave:o=>vitSave({cover:(PW.vitCov||[])[0]||null,titre:o.titre,slogan:o.slogan})})}
function formVitBloc(id){const V=vitCfg(),b=id?V.blocs.find(x=>x.id===id):null;
  openForm({title:b?'Modifier le bloc':'Nouveau bloc de la vitrine',values:b?{...b,cache:!!b.cache,...Object.fromEntries(Object.keys(VCIB).map(k=>['p_'+k,!b.pour||!b.pour.length||b.pour.includes(k)]))}:{p_clients:true,p_employes:true,p_partenaires:true,cache:false},
    fields:[{type:'html',html:photoWidget('vitB',b?b.photos:[],'Photos')},{k:'titre',label:'Titre',ph:'ex. Nos réalisations 2026'},{k:'texte',label:'Texte',type:'textarea',ph:'ex. Villa R+1 à Bandjoun livrée en 8 mois, clé en main.'},
      {k:'btn',label:'Texte du bouton (facultatif)',ph:'ex. Demander un devis'},{k:'lien',label:'Lien du bouton',ph:'site web, page Facebook ou numéro WhatsApp'},
      {type:'html',html:'<div class="lbl" style="margin:6px 0 2px">Visible par</div>'},...Object.entries(VCIB).map(([k,l])=>({k:'p_'+k,label:l,type:'checkbox'})),{k:'cache',label:'Masquer pour l\'instant',type:'checkbox'}],
    onDelete:b?async()=>vitSave({blocs:vitCfg().blocs.filter(x=>x.id!==id)}):null,
    onSave:async o=>{const pour=Object.keys(VCIB).filter(k=>o['p_'+k]);const nb={id:b?b.id:uid(),photos:[...(PW.vitB||[])],titre:o.titre,texte:o.texte,btn:o.btn,lien:o.lien,cache:o.cache,pour:pour.length===3?[]:pour};
      if(!nb.titre&&!nb.texte&&!nb.photos.length){toast('Ajoute au moins une photo ou un texte');return false}
      const B=vitCfg().blocs;await vitSave({blocs:b?B.map(x=>x.id===b.id?nb:x):[...B,nb]});toast('Vitrine mise à jour')}})}
Object.assign(LVIEWS,{vitedit:['Vitrine de l\'entreprise',viewVitEdit]});
/* ---------- accueil : graphiques retirés, vitrine à la place ---------- */
homeCharts=function(){return vitrineHome()};
/* mini-frise sous chaque chantier */
function miniFrise(cid){const G=typeof ganttData==='function'&&ganttData(cid);if(!G)return'';const R=G.R;
  return `<div class="mfr" title="Étapes">${R.map(r=>`<span class="${r.st}${r.retard&&r.st!=='fini'?' late':''}" title="${esc(r.e.nom)} · ${r.av} %"></span>`).join('')}</div><div class="sm mute" style="margin-top:2px">${(()=>{const c=R.find(r=>r.st==='encours')||R.find(r=>r.st==='afaire');return c?(c.st==='encours'?'En cours : ':'Prochaine : ')+esc(c.e.nom)+(c.st==='encours'?' ('+c.av+' %)':''):'Toutes les étapes sont terminées'})()}</div>`}
const vhV=viewHome;viewHome=function(){let h=vhV();S.chantiers.forEach(c=>{const k=`onclick="openCh('${c.id}')"`,i=h.indexOf(k);if(i<0)return;const j=h.indexOf('<div class="pbar-line">',i),e=h.indexOf('</div></div>',h.indexOf('<div class="pbar-line">',j));if(j<0||e<0)return;const m=miniFrise(c.id);if(!m)return;
  const end=h.indexOf('</div>',h.indexOf('<span class="pct">',j))+6;h=h.slice(0,end)+m+h.slice(end)});return h};
/* employés, clients, partenaires : la vitrine sur leur accueil */
const rdV=render;render=function(){rdV.apply(this,arguments);try{if(typeof TEAM!=='undefined'&&TEAM.on&&!TEAM.admin&&ui.view==='home'){const app=$('#app');if(app&&!app.querySelector('.vitrine')){const v=vitrineHome();if(v)app.insertAdjacentHTML('beforeend',v)}}}catch(e){}};
/* ---------- graphiques dans chaque projet ---------- */
const tfV=tabsFor;tabsFor=function(t,ch){const o=tfV(t,ch);if(o&&o.etapes&&!o.graphes)o.graphes='Graphiques';return o};
function projCharts(ch){const s=stats(ch.id),av=Math.round(s.av),b=s.budget>0?Math.round(s.dep/s.budget*100):null;
  let h=`<div class="card"><h3>Avancement et budget consommé</h3><div class="sm mute" style="margin:-6px 0 10px">Ce projet, en %</div>
    ${pbar('Avancement',av,'ok')}${pbar('Budget',b||0,b>100?'bad':'',b!=null)}
    <div class="sm ${b!=null&&b>av+15?'pst warn':'mute'}" style="margin-top:6px">${b==null?'Applique un devis ou un budget aux étapes pour suivre le budget.':b>av+15?`${b} % du budget dépensé pour ${av} % de travaux faits : surveille les dépenses.`:`Dépenses en ligne avec l'avancement (${F(s.dep)} sur ${F(s.budget)}).`}</div></div>`;
  const months=[],d=new Date();for(let i=5;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);months.push(x.getFullYear()+'-'+pad(x.getMonth()+1))}
  const mat=months.map(m=>sum(byC('achats',ch.id).filter(a=>a.statut!=='a_acheter'&&(a.date||'').startsWith(m)),totA)),mo=months.map(m=>sum(byC('paiements',ch.id).filter(p=>(p.date||'').startsWith(m)),p=>num(p.montant)));
  const ML=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  if(sum(mat,x=>x)+sum(mo,x=>x)>0)h+=`<div class="card"><h3>Dépenses des 6 derniers mois</h3><div class="sm mute" style="margin:-6px 0 8px">Ce projet, en FCFA</div>${regChart('pg2',{type:'bar',data:{labels:months.map(m=>ML[+m.slice(5)-1]),datasets:[barDs('Matériaux',mat,VIZ.s1),barDs("Main-d'œuvre",mo,VIZ.s2)]},options:baseOpts({stacked:true})})}</div>`;
  else h+=`<div class="card"><h3>Dépenses des 6 derniers mois</h3><div class="sm mute">Aucune dépense enregistrée sur ce projet pour l'instant.</div></div>`;
  return h}
tGraphes=(f=>function(ch,s){return projCharts(ch)+f(ch,s).replace(ganttHtml(ch.id),'')})(tGraphes);
{const r=RUBS.find(x=>x.k==='travaux');if(r&&!r.tabs.includes('graphes'))r.tabs.push('graphes')}

/* ---------- photos qui défilent + galerie plein écran ---------- */
function vitTick(){document.querySelectorAll('.vph[data-b]').forEach(el=>{const b=vitCfg().blocs.find(x=>x.id===el.dataset.b);if(!b||!b.photos||b.photos.length<2)return;
  const i=(+el.dataset.i+1)%b.photos.length;el.dataset.i=i;el.classList.add('vfade');setTimeout(()=>{el.style.backgroundImage=`url('${imgU(b.photos[i])}')`;el.classList.remove('vfade');const n=el.querySelector('.vnb');if(n)n.textContent=`${i+1} / ${b.photos.length}`;
    el.querySelectorAll('.vdots i').forEach((d,k)=>d.classList.toggle('on',k===i%15));if(typeof blobFix==='function')blobFix()},250)});
  /* le carrousel des blocs avance tout seul, sauf si on vient de le toucher */
  document.querySelectorAll('.vrow').forEach(r=>{if(r._touch&&Date.now()-r._touch<8000)return;const c=r.querySelector('.vcard');if(!c)return;const w=c.offsetWidth+10,max=r.scrollWidth-r.clientWidth;if(max<=4)return;r.scrollTo({left:r.scrollLeft+w>max+4?0:r.scrollLeft+w,behavior:'smooth'})})}
setInterval(()=>{if(document.querySelector('.vph[data-b]')&&!document.querySelector('.vgal'))vitTick()},3500);
document.addEventListener('touchstart',e=>{const r=e.target.closest&&e.target.closest('.vrow');if(r)r._touch=Date.now()},{passive:true});
document.addEventListener('mousedown',e=>{const r=e.target.closest&&e.target.closest('.vrow');if(r)r._touch=Date.now()});
let VG=null;
function vitGalerie(bid,i){const b=vitCfg().blocs.find(x=>x.id===bid);if(!b||!(b.photos||[]).length)return;VG={b,i:i||0};
  $('#modalRoot').innerHTML=`<div class="vgal"><div class="vgh"><b>${esc(b.titre||'')}</b><span id="vgN"></span><button class="vgx" onclick="VG=null;closeForm()" aria-label="Fermer">✕</button></div>
    <div class="vgi" id="vgI"><button class="vga l" onclick="vgGo(-1)" aria-label="Précédente">‹</button><img id="vgImg" alt=""><button class="vga r" onclick="vgGo(1)" aria-label="Suivante">›</button></div>
    ${b.texte?`<div class="vgt">${esc(b.texte)}</div>`:''}<div class="vgth" id="vgTh">${b.photos.map((p,k)=>`<img src="${imgU(p)}" data-k="${k}" onclick="vgGo(${k}-VG.i)" alt="">`).join('')}</div>
    ${b.btn&&b.lien?`<a class="btn block" href="${esc(vitLien(b.lien))}" target="_blank" rel="noopener" style="margin-top:10px;text-decoration:none">${esc(b.btn)}</a>`:''}</div>`;
  const z=$('#vgI');let x0=null;z.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});z.addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>40)vgGo(d<0?1:-1);x0=null});
  vgGo(0)}
function vgGo(d){if(!VG)return;const n=VG.b.photos.length;VG.i=(VG.i+d+n)%n;const im=$('#vgImg');if(im)im.src=imgU(VG.b.photos[VG.i]);const c=$('#vgN');if(c)c.textContent=`${VG.i+1} / ${n}`;
  document.querySelectorAll('#vgTh img').forEach(t=>t.classList.toggle('on',+t.dataset.k===VG.i));const on=document.querySelector('#vgTh img.on');if(on)on.scrollIntoView({block:'nearest',inline:'center'});if(typeof blobFix==='function')blobFix()}
document.addEventListener('keydown',e=>{if(!VG)return;if(e.key==='ArrowRight')vgGo(1);if(e.key==='ArrowLeft')vgGo(-1);if(e.key==='Escape'){VG=null;closeForm()}});

/* ---------- retrouver les photos déjà envoyées dans le cloud (après une perte de la vitrine) ---------- */
let RTV={key:'',last:null,L:[]};
function retrouverBtn(key){if(typeof TEAM==='undefined'||!TEAM.on||!TEAM.admin)return;const w=document.querySelector('#pw_'+key);if(!w)return;const f=w.closest('.f');if(!f||f.querySelector('.rtvb'))return;
  f.insertAdjacentHTML('beforeend',`<button type="button" class="btn ghost small rtvb" style="margin-top:6px" onclick="photosRetrouver('${key}')">🔎 Retrouver mes photos déjà envoyées</button>`)}
async function photosRetrouver(key,plus){if(!plus)RTV={key,last:null,L:[]};let q=TEAM.fs.collection('blobs').orderBy('cree','desc');if(RTV.last)q=q.startAfter(RTV.last);
  let r=document.getElementById('lstRoot');if(!r){r=document.createElement('div');r.id='lstRoot';document.body.appendChild(r)}
  if(!plus)r.innerHTML=`<div class="modal-bg" style="z-index:1200"><div class="modal"><h2>🔎 Mes photos dans le cloud</h2><div class="sm mute">Chargement…</div></div></div>`;
  try{const s=await q.limit(9).get();s.docs.forEach(d=>{const x=d.data()||{};if(String(x.type||'').startsWith('image/')){BLOBS[d.id]=x.d;RTV.L.push({id:d.id,type:x.type,cree:x.cree})}});RTV.last=s.docs[s.docs.length-1]||RTV.last;RTV.fin=s.docs.length<9}catch(e){toast(typeof fbErr==='function'?fbErr(e):String(e));return}
  const pris=(PW[key]||[]).map(p=>p.id);
  r.innerHTML=`<div class="modal-bg" style="z-index:1200" onclick="if(event.target===this)this.parentNode.innerHTML=''"><div class="modal"><h2>🔎 Mes photos dans le cloud</h2><div class="sm mute" style="margin-bottom:8px">Les photos envoyées dans l'application sont toujours gardées. Touche une photo pour l'ajouter au bloc.</div>
    <div class="rtvg">${RTV.L.map(p=>`<button type="button" class="rtvi ${pris.includes(p.id)?'on':''}" onclick="rtvPick('${p.id}','${p.type}',this)" style="background-image:url('${BLOBS[p.id]}')"><span>${p.cree?new Date(p.cree).toLocaleDateString('fr-FR'):''}</span></button>`).join('')||'<div class="sm mute">Aucune photo trouvée.</div>'}</div>
    ${RTV.fin?'':`<button class="btn sec block" style="margin-top:8px" onclick="photosRetrouver('${key}',true)">Voir plus de photos</button>`}
    <button class="btn block" style="margin-top:8px" onclick="document.getElementById('lstRoot').innerHTML=''">Terminé</button></div></div>`}
function rtvPick(id,type,el){const k=RTV.key,L=PW[k]||(PW[k]=[]),i=L.findIndex(p=>p.id===id);if(i>=0){L.splice(i,1);el.classList.remove('on')}else{L.push({id,type});el.classList.add('on')}
  const b=document.getElementById('pw_'+k);if(b)b.innerHTML=thumbsHtml(k,true)}
{const fb=formVitBloc;formVitBloc=function(id){fb(id);retrouverBtn('vitB')}}
{const fc=formVitCouv;formVitCouv=function(){fc();retrouverBtn('vitCov')}}
{const st=document.createElement('style');st.textContent=`.rtvg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.rtvi{aspect-ratio:1;border:2px solid transparent;border-radius:10px;background-size:cover;background-position:center;position:relative;cursor:pointer;padding:0}
.rtvi.on{border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}.rtvi.on::after{content:'✓';position:absolute;top:4px;right:6px;background:var(--acc);color:#fff;border-radius:50%;width:22px;height:22px;line-height:22px;font-weight:700}
.rtvi span{position:absolute;left:0;right:0;bottom:0;font-size:10px;background:rgba(0,0,0,.45);color:#fff;border-radius:0 0 8px 8px}`;document.head.appendChild(st)}
