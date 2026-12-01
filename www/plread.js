/* plread.js — lecture des plans PDF issus d'un logiciel (ArchiCAD, AutoCAD, Revit…) sans Claude, dans toutes les versions :
   le texte du PDF est lu avec sa position sur la feuille, ce qui permet de relier chaque nom de pièce à sa surface écrite dessous,
   de trouver les cotes générales du bâtiment, les cotes des portes et fenêtres (largeur au-dessus de la hauteur),
   le tableau des semelles et celui des poteaux. Les photos et les plans scannés demandent la lecture par Claude. */
async function plItems(f){if(f.type!=='application/pdf')return[];await plLib();const u=await plUrl(f),doc=await pdfjsLib.getDocument({data:new Uint8Array(await (await fetch(u)).arrayBuffer())}).promise,out=[];
 for(let p=1;p<=Math.min(doc.numPages,10);p++){const c=await (await doc.getPage(p)).getTextContent();c.items.forEach(i=>{const s=String(i.str||'').trim();if(!s)return;const t=i.transform,r=Math.round(Math.atan2(t[1],t[0])*180/Math.PI);
   out.push({p,s,x:t[4],y:t[5],w:i.width||0,h:Math.hypot(t[2],t[3])||8,r:Math.abs(r)>45?90:0})})}return out}
/* texte par lignes : éléments à moins de 4 points de hauteur l'un de l'autre = même ligne */
function plLignes(I){const L=[];[...I].filter(i=>i.r===0).sort((a,b)=>a.p-b.p||b.y-a.y).forEach(i=>{const l=L.find(z=>z.p===i.p&&Math.abs(z.y-i.y)<=4);if(l)l.it.push(i);else L.push({p:i.p,y:i.y,it:[i]})});
 return L.map(l=>l.it.sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ')).join('\n')}
const plNum=s=>{const v=String(s).replace(/\s/g,'');return /^\d{2,4}$/.test(v)?+v:NaN};
const plCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* pièces : nom de pièce + surface « 8,97 m² » la plus proche */
function plPiecesPos(I){const A=I.filter(i=>/^\d{1,3}[.,]\d{1,2}\s*m\s*[²2]?$/i.test(i.s)).map(i=>({...i,S:num(i.s.replace(',','.').replace(/m.*$/i,'')),u:false}));
 const R=I.filter(i=>i.s.length<=26&&!/\d{2}/.test(i.s)&&PLTYPRE.some(([,re])=>re.test(i.s))),P=[];
 R.forEach(n=>{const cx=n.x+n.w/2,cy=n.y;let best=null,bd=1e9;A.forEach(a=>{if(a.u||a.p!==n.p)return;const d=Math.hypot(a.x+a.w/2-cx,(a.y-cy)*1.3);if(d<bd){bd=d;best=a}});
   if(best&&bd<60){best.u=true;const ty=PLTYPRE.find(([,re])=>re.test(n.s))[0];P.push({type:ty,nom:plCap(n.s.trim()),L:null,l:null,S:best.S})}});
 const cnt={};P.forEach(p=>cnt[p.nom]=(cnt[p.nom]||0)+1);const k={};P.forEach(p=>{if(cnt[p.nom]>1){k[p.nom]=(k[p.nom]||0)+1;p.nom+=' '+k[p.nom]}});return P}
/* cotes générales : la plus grande cote horizontale et la plus grande verticale (en cm) */
function plHorsTout(I){const mx={0:0,90:0};I.forEach(i=>{const v=plNum(i.s);if(v>=300&&v<=6000&&v>mx[i.r])mx[i.r]=v});
 const a=mx[0]/100,b=mx[90]/100;if(!(a>=3&&b>=3))return null;return{L:Math.max(a,b),l:Math.min(a,b)}}
/* ouvertures : deux cotes empilées « largeur / hauteur » (ex. 150 au-dessus de 120) */
function plOuvPos(I){const N=I.map(i=>({...i,v:plNum(i.s)})).filter(i=>i.v>=40&&i.v<=400),used=new Set(),O={};
 N.forEach((a,ia)=>{if(used.has(ia))return;N.forEach((b,ib)=>{if(ib===ia||used.has(ib)||used.has(ia)||a.p!==b.p||a.r!==b.r)return;
   const ok=a.r===0?(Math.abs(a.x-b.x)<4&&a.y-b.y>4&&a.y-b.y<14):(Math.abs(a.y-b.y)<4&&b.x-a.x>4&&b.x-a.x<14);
   if(ok&&b.v>=40&&b.v<=260&&!(a.v>=180&&b.v>=180)){used.add(ia);used.add(ib);const k=a.v+'x'+b.v;O[k]=(O[k]||0)+1}})});
 return Object.entries(O).map(([k,q])=>{const[w,h]=k.split('x').map(Number);return{L:w/100,H:h/100,Q:q}})}
function plTypeOuv(o){const W=o.L,H=o.H;if(H>=1.8)return W>=2?'fb':W>=1.2?'pd':W>=0.9?'pe':'pa';if(W<=0.7&&H<=0.7)return'fd';return W>=1.6?'fs':W<=1.0?'fk':'fc'}
/* portes intérieures notées en légende : « portes : 80/210 », « portes SDE : 70/210 » */
function plPortesLeg(t){const P=[];t.replace(/portes?\s*([A-Za-zÉé ]{0,12})\s*:\s*(\d{2,3})\s*\/\s*(\d{3})/gi,(m,q,w,h)=>{P.push({eau:/sde|sdb|douche|wc|eau/i.test(q),L:+w/100,H:+h/100});return m});return P}
function plBiblio(O,pieces,t){const L=[];let nf=0,np=0;
 O.forEach(o=>{const ty=plTypeOuv(o),fen=OUV_TYPES.find(x=>x[0]===ty)[2]==='fen';L.push({r:fen?'F'+(++nf):'P'+(++np),t:ty,L:o.L,H:o.H,all:fen?(ty==='fd'?1.6:1):0,Q:o.Q})});
 const leg=plPortesLeg(t),nCh=pieces.filter(p=>['chambre','bureau','magasin'].includes(p.type)).length,nEau=pieces.filter(p=>['douche','wc'].includes(p.type)).length,nCu=pieces.filter(p=>p.type==='cuisine').length;
 leg.forEach(g=>{const q=g.eau?nEau:nCh+nCu;if(q>0)L.push({r:'P'+(++np),t:g.eau?'pw':'pc',L:g.L,H:g.H,all:0,Q:q,est:1})});return L}
/* répartit les portes et fenêtres lues dans les pièces (une porte par chambre, cuisine et pièce d'eau, fenêtres réparties) */
function plRepartir(pieces,lib){if(!pieces.length||!lib.length)return;pieces.forEach(p=>p.ouv=[]);
 const of=ts=>ts.flatMap(t=>pieces.filter(p=>p.type===t)),add=(p,x,mur)=>{const o=p.ouv.find(z=>z.r===x.r);if(o)o.q++;else p.ouv.push({r:x.r,q:1,mur})};
 const cible={pd:['sejour','sam'],pe:['sejour','sam','couloir'],pa:['cuisine','sam'],pg:['magasin'],fb:['sejour','sam'],pc:['chambre','bureau','magasin','cuisine'],pw:['douche','wc'],fd:['douche','wc','buanderie'],fk:['cuisine'],fs:['sejour','sam'],fc:['chambre','sejour','cuisine','sam','bureau']};
 lib.forEach(x=>{let L=of(cible[x.t]||['sejour']);if(!L.length)L=of(['sejour','sam','chambre']);if(!L.length)L=pieces;const mur=['pc','pw'].includes(x.t)?'int':'ext';
   for(let k=0;k<num(x.Q||1);k++)add(L[k%L.length],x,mur)});
 pieces.forEach(p=>{if(!p.ouv.length)p.ouv=[{r:'',t:'§aucune§',q:0,vide:1}]})}
/* tableau des semelles et des poteaux */
function plStructTxt(t){const R={sem:[],notes:[]};const T=t.replace(/\n/g,' ');
 T.replace(/\b(S\d{0,2})\s+(\d[.,]\d{1,2})\s+(\d[.,]\d{1,2})\s+(\d{2,3})\s+(\d{1,3})\b/g,(m,n,L,l,e,q)=>{R.sem.push({nom:n==='S'?'S1':n,L:num(L.replace(',','.')),l:num(l.replace(',','.')),e:+e/100,n:+q,d:10,esp:15});return m});
 const p=T.match(/\bP\d{0,2}\s+(\d{2})\s*[*x×]\s*(\d{2})\s+(\d{1,3})\b/);if(p){R.poteaux=+p[3];R.d_potB=+p[1];R.notes.push(`Poteaux ${p[1]} × ${p[2]} cm : ${p[3]}`)}
 const b=T.match(/f\s*c?\s*28\s*=\s*(\d{2})\s*mpa/i);if(b)R.notes.push(`Béton : fc28 = ${b[1]} MPa`);const ac=T.match(/Fe\s*E?\s*(\d{3})/i);if(ac)R.notes.push(`Acier : FeE${ac[1]}`);
 const en=T.match(/enrobage\s*:?\s*(\d)\s*cm/i);if(en)R.notes.push(`Enrobage : ${en[1]} cm`);return R}
async function plLireTexte(cat,L){const pdf=L.filter(f=>f.type==='application/pdf');if(!pdf.length)return null;let I=[],t='';
 for(const f of pdf){I=I.concat(await plItems(f));t+=await plTexte(f)}if(!I.length)return{vide:true};
 const R={__src:'texte du PDF (lecture sans Claude)',notes:[]},ht=plHorsTout(I),pieces=plPiecesPos(I),O=plOuvPos(I);
 if(['masse','distrib'].includes(cat)&&ht){R.L=ht.L;R.l=ht.l}
 if(cat==='distrib'){if(pieces.length)R.pieces=pieces;else{const old=plParseTexte(t);if(old.pieces.length)R.pieces=old.pieces}}
 if(['distrib','menuis'].includes(cat)){const lib=plBiblio(O,pieces,t);if(lib.length){R.lib=lib;if(cat==='distrib'&&R.pieces)plRepartir(R.pieces,lib);if(lib.some(x=>x.est))R.notes.push('Portes intérieures : nombre estimé d\'après les pièces (une par chambre, cuisine et pièce d\'eau), tailles lues dans la légende.')}}
 if(['struct','implant'].includes(cat)){const s=plStructTxt(plLignes(I)+'\n'+t);if(s.sem.length&&cat==='struct')R.sem=s.sem;if(s.poteaux){R.poteaux=s.poteaux;if(cat==='struct')R.d_potB=s.d_potB}R.notes.push(...s.notes)}
 if(pieces.length&&cat!=='distrib')R.notes.push(`${pieces.length} pièces repérées (${N(sum(pieces,p=>p.S),1)} m² habitables) : elles se lisent depuis le plan de distribution à l'étape 3.`);
 if(!R.notes.length)delete R.notes;return R}
/* lecture sans Claude : tous les plans PDF d'un logiciel, pour toutes les étapes */
{const pl=plLire;plLire=async function(cat){const ia=await plIA();if(ia)return pl.apply(this,arguments);
 const L=(PLW[cat]||[]).filter(f=>cat!=='distrib'||num(f.niv)===num(wizNiv||0));if(!L.length)return toast('Charge d\'abord le plan.');
 plAttente('Lecture du plan en cours…');
 try{const R=await plLireTexte(cat,L);plFerme();if(!R)return plSansIA(cat);if(R.vide)return plSansIA(cat,true);
   const n=Object.keys(R).filter(k=>!['__src','notes'].includes(k)).length;if(!n&&!(R.notes||[]).length)return plBox(`<h3>Lecture automatique</h3><p class="sm">Le plan a bien été lu, mais il ne contient pas les données de cette étape sous une forme que l'application reconnaît (${esc(PLCAT[cat][1])}). Remplis cette étape à la main ; les autres plans restent lus automatiquement.</p><button class="btn" onclick="plFerme()">Compris</button>`);plRevue(cat,R)}
 catch(e){plFerme();toast('Lecture impossible : '+(e.message||e))}}}
plSansIA=function(cat,vide){plBox(`<h3>Lecture automatique</h3><p class="sm">${vide?'Ce fichier ne contient pas de texte lisible : c\'est une photo ou un plan scanné.':'Ce fichier est une photo.'}</p>
 <p class="sm">Ici, l'application lit les <b>PDF exportés d'un logiciel</b> (ArchiCAD, AutoCAD, Revit…) : dans ArchiCAD, utilise « Fichier › Enregistrer sous › PDF » ou « Publier » en PDF, sans l'imprimer en image.</p>
 <p class="sm">Les <b>photos et les scans</b> sont lus dans la version Claude de l'application.</p><button class="btn" onclick="plFerme()">Compris</button>`)};
/* les modèles d'ouvertures sont posés avant les pièces, pour que chaque pièce retrouve ses repères (P1, F1…) */
{const pa=plAppliquer;plAppliquer=function(){try{const box=$('#viewerRoot'),c=box.querySelector('[data-pg="lib"]'),p=box.querySelector('[data-pg="pieces"]');if(c&&c.checked&&p&&p.checked&&PLRV&&PLRV.R.lib&&typeof mpApplLib==='function')mpApplLib(PLRV.R.lib)}catch(e){}return pa.apply(this,arguments)}}
/* une pièce sans ouverture sur le plan (dégagement, terrasse) n'en garde aucune */
{const ap=mpApplPieceOuv;mpApplPieceOuv=function(card,ouv){if(ouv&&ouv.length&&ouv.every(o=>o.vide)){const b=card&&card.querySelector('.porl');if(b){b.innerHTML='';olibSync()}return}return ap.apply(this,arguments)}}
{const pr=plRevue;plRevue=function(){const r=pr.apply(this,arguments);try{const b=$('#viewerRoot');if(b&&/§aucune§/.test(b.innerHTML))b.innerHTML=b.innerHTML.replace(/\d+×§aucune§/g,'aucune')}catch(e){}return r}}
