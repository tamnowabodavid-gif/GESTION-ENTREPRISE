/* plpro.js — présentation professionnelle des plans, à la manière d'ArchiCAD, AutoCAD ou Revit :
   feuille avec cadre et cartouche normalisé, cotations à traits d'attache et obliques, hachures normalisées
   (béton armé, maçonnerie, terre, sable), traits forts / fins / mixtes, police technique, notes générales. */
let PLCTX={d:null,ch:null,n:0},PLCOT=[];
const plMeters=t=>{const m=String(t).match(/(\d+(?:[.,]\d+)?)\s*(cm|m)(?![a-z²³])/i);return m?parseFloat(m[1].replace(',','.'))*(m[2].toLowerCase()==='cm'?0.01:1):0};
const PLDEFS=`<defs>
 <pattern id="hBeton" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f4f4f4"/><line x1="0" y1="0" x2="0" y2="7" stroke="#555" stroke-width=".6"/></pattern>
 <pattern id="hMaco" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#777" stroke-width=".5"/><line x1="0" y1="0" x2="7" y2="0" stroke="#777" stroke-width=".5"/></pattern>
 <pattern id="hTerre" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#fbf7f0"/><path d="M1 7 L4 2 M6 7 L9 2" stroke="#8d6e63" stroke-width=".7"/></pattern>
 <pattern id="hSable" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fffdf5"/><circle cx="1.5" cy="1.5" r=".55" fill="#999"/><circle cx="4.5" cy="4" r=".45" fill="#999"/></pattern>
</defs>`;
/* couleurs et remplissages normalisés */
try{PL_C.beton='url(#hBeton)';PL_C.sol='url(#hTerre)';PL_C.trait='#111';PL_C.cote='#1b2631'}catch(e){}
/* cotations type DAO : traits d'attache, obliques 45°, texte au-dessus de la ligne de cote */
function pCotH(x1,x2,y,t,up=1){const c=PL_C.cote,o=up?-1:1;PLCOT.push({px:Math.abs(x2-x1),t});return pL(x1,y+o*-6,x1,y+o*3,c,.45)+pL(x2,y+o*-6,x2,y+o*3,c,.45)+pL(x1-4,y,x2+4,y,c,.5)+pL(x1-3,y+3,x1+3,y-3,c,1.1)+pL(x2-3,y+3,x2+3,y-3,c,1.1)+pT((x1+x2)/2,y+(up?-3:10),t,{s:8.5,c:'#111'})}
function pCotV(y1,y2,x,t,left=1){const c=PL_C.cote,o=left?1:-1;PLCOT.push({px:Math.abs(y2-y1),t});return pL(x+o*-3,y1,x+o*6,y1,c,.45)+pL(x+o*-3,y2,x+o*6,y2,c,.45)+pL(x,y1-4,x,y2+4,c,.5)+pL(x-3,y1+3,x+3,y1-3,c,1.1)+pL(x-3,y2+3,x+3,y2-3,c,1.1)+pT(x+(left?-4:11),(y1+y2)/2,t,{s:8.5,c:'#111',r:-90})}
/* feuille : cadre, titre souligné, cartouche */
function plSheet(w,h,body,title){const m=10,W=Math.max(w,560)+2*m,cH=78,Ht=h+2*m+cH+4,dx=m+(W-2*m-w)/2,c=PLCTX,d=c.d||{},ch=c.ch||{},E=(S.config&&S.config.entreprise)||{},n=++c.n;
 const rat=PLCOT.map(x=>x.px>8?plMeters(x.t)/x.px:0).filter(v=>v>0).sort((a,b)=>a-b),mpp=rat.length?rat[Math.floor(rat.length/2)]:0,mix=rat.length>1&&rat[rat.length-1]/rat[0]>1.15;PLCOT=[];const STD=[5,10,20,25,50,75,100,125,150,200,250,500],sc=mpp?STD.reduce((b,x)=>Math.abs(x-mpp*W*1000/190)<Math.abs(b-mpp*W*1000/190)?x:b,STD[0]):0;
 const ref=`${(d.numero||'DEV').replace(/^DEV-/,'PL-')}-__PLN__`,date=new Date().toLocaleDateString('fr-FR'),cy=Ht-m-cH;
 const T=(x,y,t,o={})=>`<text x="${x}" y="${y}" font-size="${o.s||7}" fill="${o.c||'#111'}" text-anchor="${o.a||'start'}"${o.b?' font-weight="bold"':''}>${esc(String(t))}</text>`;
 const col=[0,.24,.5,.76,1].map(f=>m+f*(W-2*m));
 let cart=`<rect x="${m}" y="${cy}" width="${W-2*m}" height="${cH}" fill="#fff" stroke="#111" stroke-width="1.2"/>`;col.slice(1,-1).forEach(x=>cart+=`<line x1="${x}" y1="${cy}" x2="${x}" y2="${cy+cH}" stroke="#111" stroke-width=".8"/>`);
 cart+=`<line x1="${col[3]}" y1="${cy+cH/2}" x2="${col[4]}" y2="${cy+cH/2}" stroke="#111" stroke-width=".6"/><line x1="${col[1]}" y1="${cy+26}" x2="${col[2]}" y2="${cy+26}" stroke="#111" stroke-width=".6"/>`;
 cart+=T(col[0]+5,cy+14,E.nom||'KLEIN TECH-INNOVATION',{s:8.5,b:1})+T(col[0]+5,cy+26,E.titre||'Génie civil · Architecture · Électricité',{s:6.5,c:'#444'})+T(col[0]+5,cy+38,E.adresse||'',{s:6.5,c:'#444'})+T(col[0]+5,cy+50,E.tel?'Tél. '+E.tel:'',{s:6.5,c:'#444'})+T(col[0]+5,cy+66,'Bureau d\'études – plan d\'exécution',{s:6,c:'#666'});
 cart+=T(col[1]+5,cy+11,'PROJET',{s:5.5,c:'#666'})+T(col[1]+5,cy+21,(ch.nom||d.objet||'Projet').slice(0,46),{s:8,b:1})+T(col[1]+5,cy+36,'CLIENT',{s:5.5,c:'#666'})+T(col[1]+5,cy+46,(ch.client||ch.maitreOuvrage||'—').toString().slice(0,46),{s:7})+T(col[1]+5,cy+59,'LIEU',{s:5.5,c:'#666'})+T(col[1]+5,cy+69,(ch.lieu||ch.ville||'—').toString().slice(0,46),{s:7});
 cart+=T(col[2]+5,cy+11,'TITRE DU PLAN',{s:5.5,c:'#666'});const tt=String(title||'').toUpperCase(),tl=[];tt.split(' ').forEach(wd=>{if(!tl.length||(tl[tl.length-1]+' '+wd).length>26)tl.push(wd);else tl[tl.length-1]+=' '+wd});tl.slice(0,3).forEach((l,i)=>cart+=T(col[2]+5,cy+25+i*11,l,{s:7.5,b:1}));
 cart+=T(col[3]+5,cy+11,'N° DE PLAN',{s:5.5,c:'#666'})+T(col[3]+5,cy+24,ref,{s:7,b:1})+T(col[3]+5,cy+cH/2+11,'ÉCHELLE',{s:5.5,c:'#666'})+T(col[3]+5,cy+cH/2+23,mix?'Vues à échelles différentes · cotes en m / cm':sc?`≈ 1/${sc} sur A4 · cotes en m / cm`:'Cotes en m / cm',{s:6.5});
 cart+=T(col[4]-5,cy+11,'INDICE A',{s:5.5,c:'#666',a:'end'})+T(col[4]-5,cy+24,date,{s:6.5,a:'end'})+T(col[4]-5,cy+cH/2+11,'DESSINÉ PAR',{s:5.5,c:'#666',a:'end'})+T(col[4]-5,cy+cH/2+23,(E.signataire||'').slice(0,18),{s:6.5,a:'end'});
 const note=T(m+4,cy-4,'Ne pas mesurer sur le plan : se référer aux cotes. Béton : hachures 45° · Maçonnerie : hachures croisées · Terre : pointillés obliques.',{s:6,c:'#555'});
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Ht}" width="${W}" height="${Ht}"${mpp?` data-mpp="${mpp.toFixed(6)}"`:''}${mix?' data-mix="1"':''} style="max-width:100%;height:auto;background:#fff;font-family:'Arial Narrow','Helvetica Neue',Arial,sans-serif">${PLDEFS}
  <rect x="3" y="3" width="${W-6}" height="${Ht-6}" fill="none" stroke="#111" stroke-width="1.6"/><rect x="${m-3}" y="${m-3}" width="${W-2*m+6}" height="${Ht-2*m+6}" fill="none" stroke="#111" stroke-width=".5"/>
  <g transform="translate(${dx},${m})">${title?`<text x="${w/2}" y="18" font-size="12" font-weight="bold" text-anchor="middle" fill="#111" letter-spacing=".6">${esc(String(title).toUpperCase())}</text><line x1="${w/2-Math.min(w/2-10,String(title).length*3.6)}" y1="22" x2="${w/2+Math.min(w/2-10,String(title).length*3.6)}" y2="22" stroke="#111" stroke-width=".8"/>`:''}${body.replace(/fill="#efe9df"/g,'fill="url(#hBeton)"')}</g>${note}${cart}</svg>`}
/* contexte du cartouche : devis et chantier du plan en cours */
{const po=plansOf;plansOf=function(d){PLCTX={d,ch:S.chantiers.find(c=>c.id===(d&&d.chantierId))||{},n:0};return po.apply(this,arguments)}}
{const pa=plansAll;plansAll=function(r){if(PLCTX)PLCTX.n=0;const out=pa.apply(this,arguments);let k=0;out.forEach(x=>['svg','svg2'].forEach(f=>{if(typeof x[f]==='string'&&x[f].includes('__PLN__'))x[f]=x[f].replace('__PLN__',String(++k).padStart(2,'0'))}));return out}}
