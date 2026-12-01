/* dxf.js — export des plans au format DXF (AutoCAD, ArchiCAD, Revit, BricsCAD, LibreCAD) :
   coordonnées en mètres à l'échelle réelle (échelle tirée des cotes du plan), calques par nature d'élément. */
const DXL={TRAITS:7,BETON:8,ACIERS:1,CADRES:5,COTES:3,TEXTES:7,CHARPENTE:30,PANNES:4,AXES:6,COUPES:40};
function dxLayer(el,kind){const st=(el.getAttribute('stroke')||'').toLowerCase(),fi=(el.getAttribute('fill')||'').toLowerCase(),da=el.getAttribute('stroke-dasharray');
 if(kind==='text')return 'TEXTES';if(/c0392b|e74c3c/.test(st+fi))return 'ACIERS';if(/1f5fa8/.test(st))return 'CADRES';if(/1b2631|#666$/.test(st))return 'COTES';
 if(/a47c48|c8a06a|8a6a3a|e8d5b0/.test(st+fi))return 'CHARPENTE';if(/2e86c1/.test(st))return 'PANNES';if(da)return 'AXES';if(/hbeton|hmaco/.test(fi))return 'BETON';if(/f8c471/.test(fi))return 'COUPES';return 'TRAITS'}
const dxTxt=s=>String(s).replace(/[^\x20-\x7e]/g,c=>'\\U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0'));
function dxTranslate(el){let x=0,y=0;for(let e=el.parentNode;e&&e.getAttribute;e=e.parentNode){const t=e.getAttribute('transform')||'',m=t.match(/translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/);if(m){x+=+m[1];y+=+m[2]}}return[x,y]}
/* entités d'un plan (SVG) ; ox, oy : décalage en mètres */
function dxEntities(svg,mpp,ox=0,oy=0){const doc=new DOMParser().parseFromString(svg,'image/svg+xml'),root=doc.documentElement,body=root.querySelector('g[transform]')||root,E=[],k=mpp,used=new Set();
 const P=(x,y,t)=>[ox+(x+t[0])*k,oy-(y+t[1])*k],f=v=>(+v).toFixed(4);
 const line=(L,a,b)=>{used.add(L);E.push(`0\nLINE\n8\n${L}\n10\n${f(a[0])}\n20\n${f(a[1])}\n30\n0\n11\n${f(b[0])}\n21\n${f(b[1])}\n31\n0`)};
 body.querySelectorAll('line,rect,circle,text,path').forEach(el=>{if(el.closest('pattern,defs'))return;const t=dxTranslate(el),L=dxLayer(el,el.tagName==='text'?'text':''),g=n=>+(el.getAttribute(n)||0);
  if(el.tagName==='line')line(L,P(g('x1'),g('y1'),t),P(g('x2'),g('y2'),t));
  else if(el.tagName==='rect'){const x=g('x'),y=g('y'),w=g('width'),h=g('height');if(w<=0||h<=0)return;const a=P(x,y,t),b=P(x+w,y,t),c=P(x+w,y+h,t),d=P(x,y+h,t);[[a,b],[b,c],[c,d],[d,a]].forEach(([u,v])=>line(L,u,v))}
  else if(el.tagName==='circle'){const c=P(g('cx'),g('cy'),t);used.add(L);E.push(`0\nCIRCLE\n8\n${L}\n10\n${f(c[0])}\n20\n${f(c[1])}\n30\n0\n40\n${f(g('r')*k)}`)}
  else if(el.tagName==='path'){const d=(el.getAttribute('d')||'').match(/[ML]\s*[-\d.]+[ ,]+[-\d.]+/g)||[];let prev=null;d.forEach(s=>{const m=s.match(/([ML])\s*([-\d.]+)[ ,]+([-\d.]+)/),p=P(+m[2],+m[3],t);if(m[1]==='L'&&prev)line(L,prev,p);prev=p})}
  else if(el.tagName==='text'){const s=el.textContent.trim();if(!s)return;const a=el.getAttribute('text-anchor')||'start',p=P(g('x'),g('y'),t),hgt=(+el.getAttribute('font-size')||9)*k*0.75,rm=(el.getAttribute('transform')||'').match(/rotate\(\s*([-\d.]+)/),rot=rm?-(+rm[1]):0,ha=a==='middle'?1:a==='end'?2:0;used.add(L);
   E.push(`0\nTEXT\n8\n${L}\n10\n${f(p[0])}\n20\n${f(p[1])}\n30\n0\n40\n${f(hgt)}\n1\n${dxTxt(s)}\n50\n${rot}${ha?`\n72\n${ha}\n11\n${f(p[0])}\n21\n${f(p[1])}\n31\n0`:''}`)}});
 const W=(+root.getAttribute('width')||600)*k,H=(+root.getAttribute('height')||400)*k;return{E,used,W,H}}
function dxDoc(parts){const used=new Set();parts.forEach(p=>p.used.forEach(l=>used.add(l)));const L=[...used];
 const tab=`0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${L.length}\n`+L.map(l=>`0\nLAYER\n2\n${l}\n70\n0\n62\n${DXL[l]||7}\n6\n${l==='AXES'?'DASHDOT':'CONTINUOUS'}\n`).join('')+`0\nENDTAB\n0\nENDSEC\n`;
 return `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n`+tab+`0\nSECTION\n2\nENTITIES\n`+parts.flatMap(p=>p.E).join('\n')+`\n0\nENDSEC\n0\nEOF\n`}
const dxMpp=svg=>{const m=String(svg).match(/data-mpp="([\d.]+)"/);return m?+m[1]:0.01};
async function dxSave(name,txt){const blob=new Blob([txt],{type:'application/dxf'}),filename=name.replace(/[^\w\-]+/g,'_').slice(0,60)+'.dxf';
 try{if(typeof downloads!=='undefined'&&downloads){await downloads.save({filename,data:blob});toast('Plan DXF enregistré : '+filename);return}}catch(e){}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Plan DXF téléchargé : '+filename)}
function dxNote(svg,p,ox){const mix=/data-mix="1"/.test(svg),no=!/data-mpp=/.test(svg);if(!mix&&!no)return;const t=mix?'ATTENTION : vues a des echelles differentes, se referer aux cotes':'Echelle non determinee (1 unite = 1 cm du dessin) : se referer aux cotes';p.used.add('TEXTES');p.E.push(`0\nTEXT\n8\nTEXTES\n10\n${(ox||0).toFixed(3)}\n20\n${(0.3).toFixed(3)}\n30\n0\n40\n0.08\n1\n${t}`)}
function dxUn(svg,titre){const k=dxMpp(svg),p=dxEntities(svg,k);dxNote(svg,p,0);dxSave((PLCTX.d&&PLCTX.d.numero||'plan')+'_'+titre,dxDoc([p]))}
function dxTous(svgs){let ox=0;const parts=svgs.map(([t,s])=>{const k=dxMpp(s),p=dxEntities(s,k,ox,0);dxNote(s,p,ox);ox+=p.W+2;return p});dxSave((PLCTX.d&&PLCTX.d.numero||'plans')+'_tous_les_plans',dxDoc(parts))}
/* boutons dans la fenêtre des plans */
{const vp=viewPlans;viewPlans=function(id){const r=vp.apply(this,arguments);setTimeout(()=>{try{const F=$('#frm');if(!F)return;const all=[];F.querySelectorAll('.plsvg').forEach((b,i)=>{const s=b.querySelector('svg');if(!s)return;const t=(b.closest('details')&&b.closest('details').querySelector('summary').innerText||'plan '+(i+1)).replace(/^\d+\.\s*/,''),src=s.outerHTML;all.push([t,src]);
  const btn=document.createElement('button');btn.type='button';btn.className='btn ghost small';btn.textContent='⬇ DXF (AutoCAD)';btn.style.margin='4px 0';btn.onclick=()=>dxUn(src,t);b.insertAdjacentElement('afterend',btn)});
 if(all.length){const top=document.createElement('div');top.className='note';top.style.marginBottom='10px';top.innerHTML=`<b>Export DXF</b> : chaque plan s'ouvre dans AutoCAD, ArchiCAD, Revit ou LibreCAD, en mètres à l'échelle réelle, avec des calques (béton, aciers, cadres, cotes, textes, charpente, axes). <button type="button" class="btn sec small" id="dxAll">⬇ Tous les plans en un DXF</button>`;F.prepend(top);$('#dxAll').onclick=()=>dxTous(all)}}catch(e){console.error(e)}},50);return r}}
