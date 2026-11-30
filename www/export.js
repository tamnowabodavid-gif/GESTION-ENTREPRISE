/* export.js — chaque document PDF peut aussi être enregistré en Word (.docx) et en Excel (.xlsx).
   Le contenu (titre, textes, tableaux, signature) est relevé pendant la fabrication du PDF, puis réécrit au bon format. */
const pbX=pdfBase;pdfBase=function(titre,numero,sous){const r=pbX(titre,numero,sous),d=r.doc,M={titre,numero,sous,items:[],stop:false};d.__m=M;
  const tx=d.text.bind(d);d.text=function(s,x,y,o){if(!M.stop&&!M.inT){const t=(Array.isArray(s)?s.join(' '):String(s??'')).replace(/\s+/g,' ').trim();if(t){const L=M.items[M.items.length-1];
    if(L&&L.t==='p'&&Math.abs(L.y-y)<0.6&&L.page===d.getNumberOfPages())L.s.push(t);else M.items.push({t:'p',s:[t],y,page:d.getNumberOfPages(),b:d.getFont&&/bold/i.test(d.getFont().fontStyle||'')})}}return tx(s,x,y,o)};
  const at=d.autoTable.bind(d);d.autoTable=function(o){if(!M.stop&&o){const cell=c=>c&&typeof c==='object'?{v:String(c.content??''),span:c.colSpan||1,b:c.styles&&c.styles.fontStyle==='bold'}:{v:String(c??''),span:1};
    M.items.push({t:'table',head:(o.head||[]).map(r=>r.map(cell)),body:(o.body||[]).map(r=>r.map(cell))})}M.inT=true;try{return at(o)}finally{M.inT=false}};
  return r};
const nomFic=f=>String(f||'document').replace(/\.pdf$/i,'');
const numCell=v=>{const s=String(v).replace(/[  \s]/g,'');return /^-?\d+([.,]\d+)?$/.test(s)?Number(s.replace(',','.')):v};
async function libX(n){if(n==='docx'&&window.docx)return;if(n==='xlsx'&&window.XLSX)return;await loadJs(n==='docx'?'lib/docx.min.js':'lib/xlsx.mini.min.js')}
async function enregistrer(filename,blob){const D=typeof downloads!=='undefined'&&downloads?downloads:localDownloads();return D.save({filename,data:blob})}
/* ---------- Excel ---------- */
async function versExcel(M,filename){await libX('xlsx');const E=ent(),R=[];
  R.push([E.nom||'']);[E.activite,[E.adresse,E.ville].filter(Boolean).join(', '),[E.tel,E.email].filter(Boolean).join(' · ')].filter(Boolean).forEach(l=>R.push([l]));R.push([]);
  R.push([`${M.titre}${M.numero?' — '+M.numero:''}`]);if(M.sous)R.push([M.sous]);R.push([]);
  M.items.forEach(it=>{if(it.t==='p'){R.push(it.s.length>1?it.s:[it.s[0]])}else{R.push([]);[...it.head,...it.body].forEach(row=>{const out=[];row.forEach(c=>{out.push(numCell(c.v));for(let k=1;k<c.span;k++)out.push('')});R.push(out)});R.push([])}});
  const ws=XLSX.utils.aoa_to_sheet(R),w=Math.max(...R.map(r=>r.length),1);ws['!cols']=Array.from({length:w},(_,i)=>({wch:i===0?42:i===1?28:16}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,String(M.titre||'Document').slice(0,28).replace(/[\\/?*\[\]:]/g,''));
  const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});return enregistrer(nomFic(filename)+'.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}
/* ---------- Word ---------- */
const durl2u8=u=>{const b=atob(u.split(',')[1]);const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const imgDim=u=>new Promise(r=>{const i=new Image();i.onload=()=>r({w:i.naturalWidth,h:i.naturalHeight});i.onerror=()=>r({w:200,h:100});i.src=u});
async function imgRun(u,maxW,maxH){if(!u||!String(u).startsWith('data:image'))return null;const d=await imgDim(u),k=Math.min(maxW/d.w,maxH/d.h,1);
  return new docx.ImageRun({type:/jpe?g/i.test(u.slice(5,20))?'jpg':'png',data:durl2u8(u),transformation:{width:Math.round(d.w*k),height:Math.round(d.h*k)}})}
async function versWord(M,filename,sig){await libX('docx');const D=docx,E=ent(),col=(E.couleur||'#e2711d').replace('#',''),K=[];
  const P=(t,o={})=>new D.Paragraph({alignment:o.al,spacing:{after:o.after??80},children:[new D.TextRun({text:t,bold:o.b,size:o.size,color:o.color})]});
  const logo=await imgRun(E.logo,140,70);
  K.push(new D.Table({width:{size:100,type:D.WidthType.PERCENTAGE},borders:D.TableBorders.NONE,rows:[new D.TableRow({children:[
    new D.TableCell({width:{size:35,type:D.WidthType.PERCENTAGE},children:[new D.Paragraph({children:logo?[logo]:[]})]}),
    new D.TableCell({children:[P(E.nom||'',{b:true,size:28,al:D.AlignmentType.RIGHT,after:40}),...[E.activite,[E.adresse,E.ville].filter(Boolean).join(', '),[E.tel&&'Tél. '+E.tel,E.email].filter(Boolean).join(' · '),[E.niu&&'NIU : '+E.niu,E.rccm&&'RCCM : '+E.rccm].filter(Boolean).join(' · ')].filter(Boolean).map(l=>P(l,{size:17,al:D.AlignmentType.RIGHT,after:0,color:'5A606A'}))]})]})]}));
  K.push(new D.Paragraph({spacing:{before:240,after:120},shading:{type:D.ShadingType.CLEAR,fill:col,color:'auto'},children:[new D.TextRun({text:' '+M.titre+(M.numero?'   '+M.numero:''),bold:true,size:28,color:'FFFFFF'})]}));
  if(M.sous)K.push(P(M.sous,{size:19}));
  M.items.forEach(it=>{if(it.t==='p'){K.push(P(it.s.join('      '),{size:19,b:it.b}));return}
    const rows=[...it.head.map(r=>({r,h:true})),...it.body.map(r=>({r,h:false}))];if(!rows.length)return;
    K.push(new D.Table({width:{size:100,type:D.WidthType.PERCENTAGE},rows:rows.map(({r,h})=>new D.TableRow({tableHeader:h,children:r.map(c=>new D.TableCell({columnSpan:c.span>1?c.span:undefined,shading:h?{type:D.ShadingType.CLEAR,fill:col,color:'auto'}:undefined,
      margins:{top:40,bottom:40,left:80,right:80},children:[new D.Paragraph({alignment:/^-?[\d\s  .,]+( ?FCFA| ?%)?$/.test(c.v)&&c.v.trim()?D.AlignmentType.RIGHT:D.AlignmentType.LEFT,children:[new D.TextRun({text:c.v,bold:h||c.b,size:18,color:h?'FFFFFF':undefined})]})]}))}))}));K.push(P(''))});
  if(sig){const L=[];if(sig==='sig')L.push(await imgRun(S.sig,180,70));else if(sig==='cachet')L.push(await imgRun(S.cachet,110,110));else if(S.sigcachet)L.push(await imgRun(S.sigcachet,200,110));else{L.push(await imgRun(S.sig,150,60));L.push(await imgRun(S.cachet,100,100))}
    const R=L.filter(Boolean);if(R.length)K.push(new D.Paragraph({alignment:D.AlignmentType.RIGHT,spacing:{before:120},children:R}),P('Le '+dfr(today()),{size:16,al:D.AlignmentType.RIGHT,color:'6E737D'}))}
  const doc=new D.Document({creator:E.nom||'',title:M.titre,styles:{default:{document:{run:{font:'Calibri'}}}},sections:[{properties:{page:{margin:{top:900,bottom:900,left:900,right:900}}},children:K,
    footers:{default:new D.Footer({children:[new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.TextRun({text:[E.nom,E.banque&&'Paiements : '+E.banque].filter(Boolean).join(' · '),size:15,color:'6E737D'})]})]})}}]});
  const blob=await D.Packer.toBlob(doc);return enregistrer(nomFic(filename)+'.docx',blob)}
/* ---------- boutons dans « Document prêt » ---------- */
const spX=savePdf;savePdf=async function(doc,filename){const M=doc.__m,sig=SIGN?(typeof SIGMODE!=='undefined'?SIGMODE:'both'):null;if(M)M.stop=true;const r=spX(doc,filename);
  const m=document.querySelector('#modalRoot .modal');if(M&&m&&!m.querySelector('.xbtns')){const b=m.querySelector('#pdfSave');const fn=filename.replace(/\.pdf$/,'')+(sig?' - signé':'')+'.pdf';
    (b||m.querySelector('h2')).insertAdjacentHTML('afterend',`<div class="xbtns"><button type="button" class="btn sec" id="xWord">📝 Word (.docx)</button><button type="button" class="btn sec" id="xXls">📊 Excel (.xlsx)</button></div><div class="sm mute" id="xMsg"></div>`);
    const go=async(f,lab)=>{const z=$('#xMsg');if(z)z.textContent='Préparation du fichier '+lab+'…';try{const res=await f();if(z)z.textContent=res&&res.status==='saved'?'✅ Fichier '+lab+' enregistré dans Téléchargements.':'✅ Fichier '+lab+' prêt.'}catch(e){if(z)z.textContent=e&&e.code==='declined'?'Annulé.':'Échec du fichier '+lab+' ('+(e&&(e.code||e.message)||'erreur')+').'}};
    $('#xWord').onclick=()=>go(()=>versWord(M,fn,sig),'Word');$('#xXls').onclick=()=>go(()=>versExcel(M,fn),'Excel')}
  return r};
