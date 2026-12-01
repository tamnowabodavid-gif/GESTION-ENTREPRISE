/* plansia.js — l'assistant LIT les plans chargés : il extrait les cotes et les données utiles,
   les montre pour vérification (case à cocher par donnée), puis remplit l'étape.
   Version Claude : lecture complète (photo, scan ou PDF) par Claude.
   Autres versions : lecture du texte des PDF issus d'un logiciel (ArchiCAD, AutoCAD, Revit…) — pièces et surfaces. */
const PLGUIDE={
 masse:{b:['Longueur et largeur hors tout du bâtiment (cotes extérieures)','Nombre de niveaux et hauteur sous plafond','Type de toiture (tôle, dalle terrasse) et débords','Position sur le terrain : reculs, clôture, cour, accès camion'],
  r:['Hauteur de chaque niveau (sol fini à sol fini)','Façades de chaque niveau : balcons, porte-à-faux, décrochements']},
 struct:{b:['Tableau des semelles : nom (S1, S2…), longueur × largeur × épaisseur, aciers (nombre, HA, espacement)','Tableau des amorces : section, hauteur, armatures (ex. 4HA12), cadres et espacement','Longrines / chaînage bas : section, armatures, cadres','Profondeur des fouilles et béton de propreté','Repérage de chaque semelle sous chaque poteau'],
  r:['Poteaux par niveau (section et armatures qui changent d\'un niveau à l\'autre)','Poutres et chaînages hauts de chaque étage','Semelles plus grandes (charges de plusieurs étages)']},
 implant:{b:['Axes numérotés (1, 2, 3… et A, B, C…) avec cotes entre axes','Longueur de chaque mur porteur et position des poteaux','Cotes de rattachement aux limites du terrain'],r:['Poteaux qui montent jusqu\'en haut (continuité des axes)']},
 topo:{b:['Courbes de niveau ou points cotés : dénivelé entre côté haut et côté bas','Nature du sol, présence d\'eau, profondeur du bon sol','Portance du sol (bar ou MPa) si étude géotechnique'],r:['Portance obligatoire dès R+1 : elle fixe la taille des semelles']},
 distrib:{b:['Nom de chaque pièce avec ses dimensions (L × l) ou sa surface en m²','Position et largeur des portes et fenêtres (repères P1, F1…)','Épaisseur des murs (15 ou 20 cm)','Pièces d\'eau : douches, WC, cuisine (pour faïence et plomberie)'],
  r:['Un plan par niveau (RDC, R+1…) avec ses propres pièces','Escalier : position, nombre de marches, trémie','Balcons et terrasses de l\'étage']},
 menuis:{b:['Repère, type, largeur × hauteur et nombre de chaque porte et fenêtre','Matériau (alu, naco, métal, bois) et grilles de protection']},
 toiture:{b:['Nombre de pans, pente (°) et débords','Hauteur au faîtage et cotes des coupes','Charpente : fermes, pannes, chevrons (sections, espacements)','Gouttières, descentes d\'eau'],r:['Coupe montrant chaque niveau : hauteurs, épaisseur des planchers']},
 plancher:{b:['Dalle sur un abri ou terrasse si prévue'],r:['Sens des poutrelles et portées','Hourdis (12, 16 ou 20), entraxe, dalle de compression','Épaisseur de la dalle pleine, aciers, poutres','Escalier : forme (droit, L, U), marches, giron, paillasse']},
 plomb:{b:['Points d\'eau par pièce (lavabo, douche, WC, évier)','Fosse septique, puisard, regards et longueurs de tuyaux','Arrivée d\'eau et compteur'],r:['Colonnes montantes et descentes entre niveaux']},
 elec:{b:['Points lumineux, prises et climatiseurs par pièce','Tableau électrique, circuits, mise à la terre'],r:['Tableau ou sous-tableau par niveau']}};
const PLKEYS=PIECES.map(p=>p[0]).join(', ');
const PLSCH={
 masse:'{"L":m,"l":m,"etages":nombre de niveaux au-dessus du RDC (0 = plain-pied),"H":hauteur sous plafond m,"toiture":"tole"|"terrasse","dalle":"aucune"|"coulees"|"hourdis"|"pleine"}',
 struct:'{"sem":[{"nom":"S1","L":m,"l":m,"e":épaisseur m,"n":nombre de semelles identiques,"d":diamètre HA mm,"esp":espacement cm}],"am":[{"nom":"A1","a":m,"b":m,"h":hauteur m,"n":nombre,"arm":"4HA12","cd":diamètre cadre mm,"ce":espacement cadres cm}],"lon":[{"nom":"L1","len":longueur totale m,"b":m,"h":m,"arm":"4HA12","cd":mm,"ce":cm}],"poteaux":nombre de poteaux par niveau,"fdProf":profondeur des fouilles m,"d_potB":côté des poteaux cm,"d_potArm":"4HA12"}',
 implant:'{"L":m,"l":m,"poteaux":nombre,"axes":[{"nom":"Axe 2","sens":"L"|"l" (L = parallèle à la longueur),"len":longueur du mur intérieur m}]  (axes = murs intérieurs seulement, pas les 4 façades)}',
 topo:'{"sbHaut":hauteur hors sol côté haut m,"sbBas":hauteur hors sol côté bas m,"d_solPort":portance bar,"d_solBon":profondeur du bon sol m,"sol":"bon"|"roche"|"sable"|"argile"|"remblai"|"marecage"}',
 distrib:'{"pieces":[{"type":un de ['+PLKEYS+'],"nom":"Chambre 1","L":m,"l":m,"S":surface m²}],"ouv":{"pe":{"L":m,"H":m,"Q":nombre},... clés possibles: '+OUV_TYPES.map(o=>o[0]+' = '+o[1]).join(' ; ')+'}}',
 menuis:'{"ouv":{"pe":{"L":m,"H":m,"Q":nombre},... clés possibles: '+OUV_TYPES.map(o=>o[0]+' = '+o[1]).join(' ; ')+'}}',
 toiture:'{"toiture":"tole"|"terrasse"}',
 plancher:'{"dalle":"coulees"|"hourdis"|"pleine","d_pouEnt":entraxe poutrelles cm,"d_hourdisT":"pp-hourdis12"|"pp-hourdis"(16)|"pp-hourdis20","d_comprEp":dalle de compression cm,"d_dalleEp":dalle pleine cm,"d_escType":"droit"|"L"|"U","d_escM":nombre de contremarches,"d_escG":giron cm}',
 plomb:'{}',
 elec:'{"pieces":[{"type":un de ['+PLKEYS+'],"nom":"Chambre 1","pl":points lumineux,"pr":prises,"cl":climatiseurs}]}'};
const plIA=async()=>{try{if(!window.claude||!claude.use)return null;const s=await claude.use('sample');if(!s)return null;const l=await s.limits();return l&&l.images?s:null}catch(e){return null}};
/* pages du plan en images (max 6) */
async function plImages(f){const u=await plUrl(f),out=[],toB=c=>new Promise(r=>c.toBlob(r,'image/jpeg',0.85));
 if(f.type==='application/pdf'){await plLib();const doc=await pdfjsLib.getDocument({data:new Uint8Array(await (await fetch(u)).arrayBuffer())}).promise;
  for(let i=1;i<=Math.min(doc.numPages,6);i++){const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),sc=Math.min(3,2200/Math.max(v0.width,v0.height)),vp=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp}).promise;out.push(await toB(c))}}
 else{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,2200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);out.push(await toB(c))}return out}
/* texte d'un PDF vectoriel, ligne par ligne */
async function plTexte(f){if(f.type!=='application/pdf')return '';await plLib();const u=await plUrl(f),doc=await pdfjsLib.getDocument({data:new Uint8Array(await (await fetch(u)).arrayBuffer())}).promise;let t='';
 for(let i=1;i<=Math.min(doc.numPages,10);i++){const c=await (await doc.getPage(i)).getTextContent(),L={};c.items.forEach(it=>{const y=Math.round(it.transform[5]/4);(L[y]=L[y]||[]).push([it.transform[4],it.str])});t+=Object.keys(L).sort((a,b)=>b-a).map(y=>L[y].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ')).join('\n')+'\n'}return t}
const PLTYPRE=[['sejour',/s[ée]jour|salon|living/i],['sam',/salle\s*[àa]\s*manger|s\.?\s*[àa]\s*m\b/i],['chambre',/chambre|ch\.?\s*\d|suite/i],['cuisine',/cuisine|kitchen/i],['douche',/douche|salle\s*d'?\s*eau|sdb|salle\s*de\s*bain|s\.?d\.?e/i],['wc',/\bw\.?c\b|toilette/i],['couloir',/couloir|d[ée]gagement|hall|circulation/i],['bureau',/bureau/i],['magasin',/magasin|d[ée]barras|rangement|store/i],['veranda',/v[ée]randa|terrasse|balcon/i],['buanderie',/buanderie/i]];
function plParseTexte(t){const P=[],n=s=>num(String(s).replace(',','.'));
 t.split('\n').forEach(li=>{const ty=PLTYPRE.find(([,r])=>r.test(li));if(!ty)return;const s=li.match(/(\d+[.,]\d+)\s*m\s*[²2]/i),d=li.match(/(\d+[.,]?\d*)\s*[x×*]\s*(\d+[.,]?\d*)/i);if(!s&&!d)return;
  const nom=(li.match(/[A-Za-zÀ-ÿ'.]+(?:\s+[A-Za-zÀ-ÿ'.]+)*(?:\s+\d{1,2}(?![.,\d]))?/)||[ty[0]])[0].trim();let L=d?n(d[1]):0,l=d?n(d[2]):0;if(L>30){L/=100;l/=100}P.push({type:ty[0],nom,L,l,S:s?n(s[1]):L*l})});return{pieces:P}}
async function plLire(cat){const L=(PLW[cat]||[]).filter(f=>cat!=='distrib'||num(f.niv)===num(wizNiv||0));if(!L.length)return toast('Charge d\'abord le plan.');
 const ia=await plIA(),et=num(($('#wiz [name=etages]')||{}).value);plAttente('Lecture du plan en cours… (jusqu\'à une minute)');
 try{let R;if(ia){const imgs=[];for(const f of L){imgs.push(...await plImages(f));if(imgs.length>=6)break}
   const prompt=`Tu es métreur en bâtiment au Cameroun. Lis ce plan (${PLCAT[cat][1]}${cat==='distrib'?', niveau '+NIVL(wizNiv||0):''}, bâtiment ${et?'R+'+et:'de plain-pied'}).
Extrais UNIQUEMENT ce qui est écrit ou coté sur le plan, sans rien inventer : mets null ou omets ce qui n'est pas lisible.
Les cotes des plans sont souvent en cm : convertis en mètres sauf quand le champ demande des cm. Si une pièce n'a que sa surface, donne S et laisse L et l à null.
Réponds par un seul objet JSON de cette forme : ${PLSCH[cat]}
Ajoute "notes": [phrases courtes en français sur les autres informations utiles au devis lues sur le plan (fosse, escalier, débords, aciers, etc.)], et "confiance": "haute"|"moyenne"|"basse".`;
   R=await ia.json(prompt,{images:imgs.slice(0,6),modelTier:'complex'});R.__src='Claude'}
  else{if(!['distrib'].includes(cat)||!L.some(f=>f.type==='application/pdf')){plFerme();return plSansIA(cat)}
   let t='';for(const f of L)t+=await plTexte(f);R=plParseTexte(t);R.__src='texte du PDF';if(!R.pieces.length){plFerme();return plSansIA(cat,true)}}
  plRevue(cat,R)}catch(e){plFerme();toast(e&&e.code==='rate_limited'?'Trop de lectures d\'affilée : réessaie dans une minute.':e&&e.code==='not_granted'?'Lecture refusée : autorise Claude à lire le plan.':'Lecture impossible : '+(e.message||e.code||e))}}
function plSansIA(cat,vide){plBox(`<h3>Lecture automatique</h3><p class="sm">${vide?'Ce PDF ne contient pas de texte lisible (plan scanné ou photo).':'Ici, seule la lecture des pièces d\'un PDF issu d\'un logiciel de dessin est possible.'}</p>
 <p class="sm">La <b>lecture complète</b> (photos, scans, tableaux de ferraillage, cotes) se fait dans la version Claude de l'application, ou en m'envoyant le plan dans la discussion Claude.</p><button class="btn" onclick="plFerme()">Compris</button>`)}
function plBox(h){$('#viewerRoot').innerHTML=`<div style="position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center"><div class="card" style="width:100%;max-width:640px;max-height:88vh;overflow:auto;margin:0;border-radius:14px 14px 0 0;padding:14px">${h}</div></div>`}
const plAttente=t=>plBox(`<div class="row" style="gap:10px"><div class="spin"></div><b class="sm">${esc(t)}</b></div>`);
function plFerme(){$('#viewerRoot').innerHTML=''}
/* écran de vérification : chaque donnée lue a sa case à cocher */
let PLRV=null;
function plRevue(cat,R){const it=[],v=x=>x!=null&&x!==''&&!(typeof x==='number'&&isNaN(x)),W=$('#wiz'),lbl=n=>{const e=W.querySelector(`[name="${n}"]`),l=e&&e.closest('label');return l?l.innerText.split('\n')[0].replace(/\s*\*$/,''):n};
 Object.entries(R).forEach(([k,x])=>{if(['sem','am','lon','axes','pieces','ouv','notes','confiance','__src'].includes(k)||!v(x)||typeof x==='object')return;if(W.querySelector(`[name="${k}"]`))it.push({k,t:lbl(k),val:x})});
 const tb=(rows,cols)=>`<div style="overflow:auto"><table class="sm" style="width:100%;border-collapse:collapse">${'<tr>'+cols.map(c=>`<th style="text-align:left;padding:2px 4px">${c[1]}</th>`).join('')+'</tr>'}${rows.map(r=>'<tr>'+cols.map(c=>`<td style="padding:2px 4px;border-top:1px solid var(--line)">${esc(r[c[0]]??'')}</td>`).join('')+'</tr>').join('')}</table></div>`;
 const grp=[];if(R.sem&&R.sem.length)grp.push(['sem','Semelles',tb(R.sem,[['nom',''],['L','L'],['l','l'],['e','ép.'],['n','nb'],['d','HA'],['esp','esp.']])]);
 if(R.am&&R.am.length)grp.push(['am','Amorces',tb(R.am,[['nom',''],['a','a'],['b','b'],['h','h'],['n','nb'],['arm','arm.'],['ce','esp.']])]);
 if(R.lon&&R.lon.length)grp.push(['lon','Longrines',tb(R.lon,[['nom',''],['len','long.'],['b','b'],['h','h'],['arm','arm.']])]);
 if(R.axes&&R.axes.length)grp.push(['axes','Murs intérieurs (axes)',tb(R.axes,[['nom',''],['sens','sens'],['len','m'],['pos','position'],['ep','ép.']])]);
 if(R.murs&&R.murs.length)grp.push(['murs','Murs intérieurs du '+NIVL(wizNiv||0)+' (position, pour les appuis des poutrelles)',tb(R.murs,[['nom',''],['sens','sens'],['len','m'],['pos','position'],['ep','ép.']])]);
 if(R.pieces&&R.pieces.length)grp.push(['pieces',cat==='elec'?'Points électriques par pièce':'Pièces – '+NIVL(wizNiv||0)+' (remplacent celles de ce niveau)',cat==='elec'?tb(R.pieces,[['nom',''],['pl','lum.'],['pr','prises'],['cl','clim']]):tb(R.pieces.map(p=>({...p,L:p.L?N(p.L):'',l:p.l?N(p.l):'',S:N(p.S||(p.L*p.l)||0),o:(p.ouv||[]).map(o=>(o.q||1)+'×'+(o.r||o.t)+(o.mur==='int'?' (cloison)':'')).join(', ')})),[['nom',''],['L','L'],['l','l'],['S','m²'],['o','ouvertures']])]);
 if(R.lib&&R.lib.length)grp.push(['lib','Modèles d\'ouvertures (remplacent la liste)',tb(R.lib,[['r',''],['t','type'],['L','L'],['H','H'],['all','allège'],['Q','Qté']])]);
 if(R.ouv&&Object.keys(R.ouv).length)grp.push(['ouv','Portes et fenêtres',tb(Object.entries(R.ouv).filter(([k])=>OUV_TYPES.some(o=>o[0]===k)).map(([k,o])=>({t:OUV_TYPES.find(x=>x[0]===k)[1],...o})),[['t',''],['L','L'],['H','H'],['Q','Qté']])]);
 PLRV={cat,R,it};const N0=it.length+grp.length;
 plBox(`<h3>🤖 Données lues sur le plan</h3><div class="sm mute" style="margin-bottom:8px">Source : ${esc(R.__src)}${R.confiance?' · lecture '+esc(R.confiance):''}. Vérifie chaque valeur, décoche ce qui est faux, puis applique. Tu pourras encore tout modifier dans l'assistant.</div>
  ${N0?'':'<p class="sm">Aucune donnée utilisable n\'a été trouvée pour cette étape.</p>'}
  ${it.map((x,i)=>`<label class="row" style="gap:8px;padding:4px 0;border-bottom:1px solid var(--line)"><input type="checkbox" checked data-pi="${i}"><span class="sm" style="flex:1">${esc(x.t)}</span><b class="sm">${esc(x.val)}</b></label>`).join('')}
  ${grp.map(([k,t,h])=>`<div style="margin:8px 0"><label class="row" style="gap:8px"><input type="checkbox" checked data-pg="${k}"><b class="sm">${esc(t)}</b></label>${h}</div>`).join('')}
  ${(R.notes||[]).length?`<div class="res" style="margin:8px 0"><b class="sm">À retenir du plan</b>${R.notes.map(n=>`<div class="sm">• ${esc(n)}</div>`).join('')}</div>`:''}
  <div class="row" style="gap:6px;margin-top:10px"><button class="btn ghost" onclick="plFerme()">Annuler</button>${N0?'<button class="btn" onclick="plAppliquer()">✓ Appliquer à l\'assistant</button>':''}</div>`)}
function plSet(n,val){const e=$('#wiz').querySelector(`[name="${n}"]`);if(!e)return;if(e.tagName==='SELECT'){const o=[...e.options].find(o=>o.value===String(val)||o.value.startsWith(String(val)));if(!o)return;e.value=o.value}else if(e.type==='checkbox')e.checked=!!val;else e.value=val;e.dispatchEvent(new Event('change',{bubbles:true}));e.dispatchEvent(new Event('input',{bubbles:true}))}
function plAppliquer(){const {cat,R,it}=PLRV,W=$('#wiz'),box=$('#viewerRoot'),ok=k=>{const c=box.querySelector(`[data-pg="${k}"]`);return c&&c.checked};let n=0;
 it.forEach((x,i)=>{if(box.querySelector(`[data-pi="${i}"]`).checked){plSet(x.k,x.val);n++}});
 ['sem','am','lon'].forEach(t=>{if(!ok(t))return;const b=document.getElementById({sem:'fdSem',am:'fdAm',lon:'fdLon'}[t]);if(!b)return;b.innerHTML='';R[t].forEach(x=>fdAdd(t,x));n++});
 if(ok('axes')){W.querySelectorAll('#axes .axr:not([data-auto])').forEach(r=>{if(!/^(Façade|Pignon)/.test(r.querySelector('[data-a=nom]').value))r.remove()});R.axes.forEach(a=>W.querySelector('#axes').insertAdjacentHTML('beforeend',axeRow(a.sens==='L'?'L':'l',a.len,a.nom,'',a.pos??'',a.deb??'',a.ep?String(a.ep):'')));n++}
 if(ok('pieces')){const nv=num(wizNiv||0),cards=[...W.querySelectorAll('#pieces .pcard')].filter(c=>num(c.querySelector('[data-p=niv]').value)===nv);
  if(cat==='elec'){const used=new Set();R.pieces.forEach(p=>{const c=cards.find(c=>!used.has(c)&&c.querySelector('[data-p=type]').value===p.type);if(!c)return;used.add(c);[['pl','pl'],['pr','pr'],['cl','cl']].forEach(([a,b])=>{if(p[b]!=null)c.querySelector(`[data-p=${a}]`).value=p[b]})})}
  else{cards.forEach(c=>c.remove());R.pieces.forEach(p=>{const ty=PIECES.some(x=>x[0]===p.type)?p.type:'autre';W.querySelector('#pieces').insertAdjacentHTML('beforeend',pieceCard(ty,nv));const c=W.querySelector('#pieces .pcard:last-child');pieceType(c.querySelector('[data-p=type]'));if(p.ouv&&p.ouv.length&&typeof mpApplPieceOuv==='function')mpApplPieceOuv(c,p.ouv);
    let L=num(p.L),l=num(p.l);if(!(L&&l)&&num(p.S)){L=+Math.sqrt(num(p.S)).toFixed(2);l=+(num(p.S)/L).toFixed(2)}c.querySelector('[data-p=L]').value=L?N(L):'';c.querySelector('[data-p=l]').value=l?N(l):''})}n++}
 if(ok('murs')&&typeof ptAppliquerMurs==='function'){if(ptAppliquerMurs(R.murs,wizNiv||0))n++}
 if(ok('lib')&&typeof mpApplLib==='function'){mpApplLib(R.lib);n++}
 if(ok('ouv'))Object.entries(R.ouv).forEach(([k,o])=>['L','H','Q'].forEach(f=>{const e=W.querySelector(`[data-o="${k}"][data-f="${f}"]`);if(e&&o&&o[f]!=null){e.value=f==='Q'?o[f]:N(o[f]);e.dataset.t='1'}}));
 if(R.notes&&R.notes.length){(PLW.__notes=PLW.__notes||[]).push(...R.notes.map(t=>PLCAT[cat][1]+' : '+t))}
 plFerme();wizUpd();toast(n?'Données du plan appliquées : vérifie l\'étape avant de continuer.':'Rien n\'a été appliqué.')}
/* barre des plans : bouton de lecture + ce que doit contenir le plan selon plain-pied ou R+ */
{const pb=plBar;plBar=function(cat){let h=pb(cat);const g=PLGUIDE[cat],et=num(($('#wiz [name=etages]')||{}).value),L=(PLW[cat]||[]).filter(f=>cat!=='distrib'||num(f.niv)===num(wizNiv||0));
 if(L.length)h=h.replace(/(<button type="button" class="btn small" onclick="plVoir[^<]*<\/button>)/,`$1<button type="button" class="btn small" onclick="plLire('${cat}')">🤖 Lire le plan</button>`);
 if(g)h=h.replace(/<\/div><\/div>$/,`</div><details style="margin-top:4px"><summary class="sm">📋 Ce que ce plan doit contenir (${et?'R+'+et:'plain-pied'})</summary>${[...g.b,...(et?g.r||[]:[])].map(x=>`<div class="sm">• ${esc(x)}</div>`).join('')}${!et&&g.r&&cat==='plancher'?'<div class="sm mute">Plain-pied : utile seulement si une dalle est prévue.</div>':''}</details></div>`);return h}}
{const wr=wizRead;wizRead=function(){const o=wr.apply(this,arguments);try{if(PLW.__notes)o.planNotes=PLW.__notes.slice()}catch(e){}return o}}

document.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('#wiz [name=etages]'))setTimeout(plRafraichir,0)});
