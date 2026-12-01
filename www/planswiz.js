/* planswiz.js — plans du client dans l'assistant de devis : on charge à chaque étape le plan utile (photo ou PDF),
   on l'ouvre à côté de la saisie pour lire les cotes (zoom, pages du PDF), et les plans restent attachés au devis. */
const PLCAT={masse:['🗺️','Plan de masse et façades','Dimensions hors tout, nombre de niveaux, hauteurs, toiture.'],
  struct:['🏗️','Plan de structure / fondations','Semelles, amorces, longrines, poteaux et leurs tableaux de ferraillage.'],
  implant:['📍','Plan d\'implantation','Axes, cotes entre axes, position sur le terrain.'],
  topo:['⛰️','Levé topographique / étude de sol','Pente du terrain (soubassement par zone), portance du sol.'],
  distrib:['🏠','Plan de distribution (par niveau)','Pièces et leurs dimensions, portes et fenêtres, sanitaires.'],
  menuis:['🚪','Tableau des menuiseries','Dimensions et nombre de portes et fenêtres.'],
  toiture:['⛺','Plan de toiture et coupes','Pans, pente, débords, hauteur au faîtage, charpente.'],
  plancher:['▦','Plan de coffrage / plancher','Sens des poutrelles, portées, poutres, escalier.'],
  plomb:['🚿','Plan de plomberie et assainissement','Points d\'eau, fosse, puisard, regards, longueurs.'],
  elec:['💡','Plan électrique','Points lumineux, prises, circuits, tableau.']};
const PLSTEP={1:['masse'],2:['struct','implant','topo'],3:['distrib','menuis'],6:['toiture','plancher','plomb','elec']};
let PLW={};
const plLib=async()=>{if(!window.pdfjsLib){await loadJs('lib/pdfjs.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdfjs.worker.min.js'}};
async function plUrl(f){if(typeof TEAM!=='undefined'&&TEAM.on&&typeof blobGet==='function'){const d=(typeof BLOBS!=='undefined'&&BLOBS[f.id])||await blobGet(f.id);if(d)return d}return '/_blob/'+f.id}
function plBar(cat){const [ic,l,h]=PLCAT[cat],L=(PLW[cat]||[]).filter(f=>cat!=='distrib'||num(f.niv)===num(typeof wizNiv!=='undefined'?wizNiv:0));
  return `<div class="plbar" data-cat="${cat}" style="border:1px dashed var(--line);border-radius:10px;padding:8px;margin:0 0 10px"><div class="row between" style="gap:6px;flex-wrap:wrap"><div style="min-width:0"><b class="sm">${ic} ${l}${cat==='distrib'?' – '+(typeof NIVL==='function'?NIVL(wizNiv||0):'RDC'):''}</b><div class="sm mute">${h}</div></div>
   <div class="row" style="gap:4px"><label class="btn sec small">📎 Charger (photo ou PDF)<input type="file" accept="image/*,application/pdf" multiple style="display:none" onchange="plAjout('${cat}',this)"></label>${L.length?`<button type="button" class="btn small" onclick="plVoir('${cat}')">👁 Voir (${L.length})</button>`:''}</div></div></div>`}
async function plAjout(cat,inp){const files=[...inp.files];inp.value='';if(!files.length)return;toast('Envoi du plan…');try{const up=await uploadFiles(files);(PLW[cat]=PLW[cat]||[]).push(...up.map((u,i)=>({...u,nom:files[i]&&files[i].name||'',niv:cat==='distrib'?(wizNiv||0):0})));plRafraichir();toast('Plan ajouté : touche « Voir » pour l\'afficher pendant la saisie')}catch(e){toast(e&&e.code==='fichier-trop-lourd'?'Fichier trop lourd (15 Mo maximum).':'Envoi impossible : '+(e.code||e.message||e))}}
function plRafraichir(){document.querySelectorAll('#wiz .plbar').forEach(b=>{b.outerHTML=plBar(b.dataset.cat)})}
/* visionneuse : au-dessus de l'assistant (qui reste ouvert), avec zoom et pages du PDF */
async function plVoir(cat,list){const L=list||(PLW[cat]||[]).filter(f=>cat!=='distrib'||num(f.niv)===num(wizNiv||0));if(!L.length)return;let z=1;
  const root=$('#viewerRoot');root.innerHTML=`<div class="plv" style="position:fixed;inset:0;z-index:3000;background:#111;display:flex;flex-direction:column"><div class="row between" style="padding:8px;gap:6px;color:#fff"><b class="sm">${esc(cat&&PLCAT[cat]?PLCAT[cat][1]:'Plans')}</b>
    <div class="row" style="gap:6px"><button class="btn sec small" id="plZm">−</button><button class="btn sec small" id="plZp">+</button><button class="btn small" onclick="document.getElementById('viewerRoot').innerHTML=''">Fermer</button></div></div>
    <div id="plC" style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:8px"><div class="sm" style="color:#ccc">Chargement…</div></div></div>`;
  const C=$('#plC'),zoom=d=>{z=Math.min(5,Math.max(0.5,z*d));C.querySelectorAll('.plp').forEach(e=>e.style.width=(100*z)+'%')};$('#plZp').onclick=()=>zoom(1.4);$('#plZm').onclick=()=>zoom(1/1.4);C.innerHTML='';
  for(const f of L){try{const u=await plUrl(f);if(f.type==='application/pdf'){await plLib();const data=new Uint8Array(await (await fetch(u)).arrayBuffer()),doc=await pdfjsLib.getDocument({data}).promise;
      for(let i=1;i<=Math.min(doc.numPages,20);i++){const pg=await doc.getPage(i),vp=pg.getViewport({scale:2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;cv.className='plp';cv.style.cssText='width:100%;display:block;margin:0 0 10px;background:#fff';C.appendChild(cv);await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}}
    else C.insertAdjacentHTML('beforeend',`<img class="plp" src="${u}" alt="" style="width:100%;display:block;margin:0 0 10px;background:#fff">`)}catch(e){C.insertAdjacentHTML('beforeend',`<div class="sm" style="color:#f88">Impossible d'afficher ${esc(f.nom||'ce fichier')}</div>`)}}}
/* dans l'assistant : une barre de plans en haut des étapes concernées, et un menu déroulant des niveaux pour les pièces */
{const fa=formAssistant;formAssistant=function(){PLW={};const r=fa.apply(this,arguments);setTimeout(()=>{try{const W=$('#wiz');if(!W)return;
  Object.entries(PLSTEP).forEach(([n,cats])=>{const s=W.querySelector(`.wstep[data-s="${n}"]`);if(!s||s.querySelector('.plbar'))return;const h=s.querySelector('h3');const html=cats.map(plBar).join('');if(h)h.insertAdjacentHTML('afterend',html);else s.insertAdjacentHTML('afterbegin',html)});
  const tb=W.querySelector('#nivTabs');if(tb&&!W.querySelector('#nivSel'))tb.insertAdjacentHTML('beforebegin',`<label class="f" id="nivSelBox"><span class="lbl">Niveau affiché (saisis les pièces de chaque niveau)</span><select id="nivSel" onchange="wizNiv=+this.value;wizUpd();plRafraichir()"></select></label>`);
  wizUpd()}catch(e){console.error(e)}},0);return r}}
{const wu=wizUpd;wizUpd=function(){const r=wu.apply(this,arguments);try{const sel=$('#nivSel');if(sel){const et=num(($('#wiz [name=etages]')||{}).value);const box=$('#nivSelBox');if(box)box.style.display=et?'':'none';
  const want=Array.from({length:et+1},(_,i)=>i).map(i=>`<option value="${i}" ${i===(wizNiv||0)?'selected':''}>${typeof NIVL==='function'?NIVL(i):i}</option>`).join('');if(sel.innerHTML!==want)sel.innerHTML=want;sel.value=String(wizNiv||0)}}catch(e){}return r}}
{const wr=wizRead;wizRead=function(){const o=wr.apply(this,arguments);try{if(Object.values(PLW).some(a=>a&&a.length))o.plans=JSON.parse(JSON.stringify(PLW))}catch(e){}return o}}
/* dans le devis : retrouver les plans utilisés */
{const de=devisEditor;devisEditor=function(ch,d){let h=de(ch,d);const P=d.params&&d.params.plans;if(!P)return h;const n=Object.entries(P).filter(([k])=>PLCAT[k]).reduce((a,[,x])=>a+(x||[]).length,0);if(!n)return h;
  return h.replace('<button class="btn ghost small" onclick="ui.devisId=null;render()">← Tous les devis</button>',`<button class="btn ghost small" onclick="ui.devisId=null;render()">← Tous les devis</button><button class="btn sec small" onclick="plDevis('${d.id}')">📎 Plans du devis (${n})</button>`)}}
function plDevis(did){const d=S.devis.find(x=>x.id===did),P=(d&&d.params&&d.params.plans)||{};
  openForm({title:'📎 Plans utilisés pour ce devis',fields:[{type:'html',html:`<div class="list">${Object.entries(P).filter(([k,L])=>PLCAT[k]&&L&&L.length).map(([k,L])=>`<div class="it click" onclick="closeForm();plVoir('${k}',${esc(JSON.stringify(L))})"><div class="main"><div class="t">${PLCAT[k]?PLCAT[k][0]+' '+PLCAT[k][1]:k}</div><div class="s">${L.length} fichier(s)${k==='distrib'?' · '+[...new Set(L.map(f=>NIVL(num(f.niv))))].join(', '):''}</div></div><span class="sm">👁</span></div>`).join('')}</div>`}],submit:'Fermer',onSave:()=>{}})}
