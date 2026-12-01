/* signdoc.js — signature et cachet choisis par type de document, cachet sur chaque page,
   et authentification des plans déposés (cachet + mention + numéro de référence unique sur chaque page). */
const DOCSIG={
  devis:{l:'Devis et devis d\'honoraires',m:'both'},
  contrat:{l:'Contrats (clé en main, prestation)',m:'both',p:1},
  bail:{l:'Contrat de bail (boutiques)',m:'both',p:1},
  facture:{l:'Factures, acomptes, proformas, avoirs',m:'both'},
  recu:{l:'Reçus, quittances de loyer, reçus de caution',m:'both'},
  bon:{l:'Bons de commande',m:'both'},
  appel:{l:'Appels de fonds',m:'both'},
  dprix:{l:'Demandes de prix',m:'cachet'},
  paie:{l:'Bulletins et états de paie',m:'both'},
  temps:{l:'Feuilles de temps',m:'sig'},
  rapport:{l:'Rapports hebdomadaires',m:'sig'},
  metre:{l:'Avant-métrés',m:'cachet'},
  dossier:{l:'Bordereau du dossier, dossier de permis',m:'cachet'},
  plansgen:{l:'Plans générés par l\'application',m:'cachet',p:1}};
const DOCSIG_T=[[/^DEVIS/,'devis'],[/^CONTRAT DE BAIL/,'bail'],[/^CONTRAT/,'contrat'],[/FACTURE|^AVOIR/,'facture'],[/REÇU|QUITTANCE/,'recu'],[/BON DE COMMANDE/,'bon'],
  [/APPEL DE FONDS/,'appel'],[/DEMANDE DE PRIX/,'dprix'],[/PAIE/,'paie'],[/FEUILLE DE TEMPS/,'temps'],[/RAPPORT/,'rapport'],[/MÉTRÉ/,'metre'],[/DOSSIER|BORDEREAU/,'dossier'],[/ÉTAT DES LIEUX|RELANCE/,'bail'],[/PLANS/,'plansgen']];
let CURDOC=null,SIGAUTO=false;
/* document au nom d'un tiers (bail « sans en-tête ») : jamais le cachet de l'entreprise, signature seule */
{const si=sigImgs;sigImgs=function(){if(NOCACHET&&SIGMODE!=='sig'){const m=SIGMODE;SIGMODE='sig';try{return si.apply(this,arguments)}finally{SIGMODE=m}}return si.apply(this,arguments)}}
const sdCfg=k=>{const c=((S.config||{}).signDocs||{})[k]||{},d=DOCSIG[k]||{m:'both'};return{m:c.m||d.m,p:c.p!=null?!!c.p:!!d.p}};
const sdType=t=>{t=String(t||'').toUpperCase();const r=DOCSIG_T.find(([re])=>re.test(t));return r?r[1]:null};
/* le type du document est connu dès son en-tête */
{const pb=pdfBase;pdfBase=function(titre){CURDOC=sdType(titre);if(SIGN&&SIGAUTO&&CURDOC)SIGMODE=sdCfg(CURDOC).m;return pb.apply(this,arguments)}}
if(typeof pdfSheets==='function'){const ps=pdfSheets;pdfSheets=function(){CURDOC='plansgen';if(SIGN&&SIGAUTO)SIGMODE=sdCfg('plansgen').m;return ps.apply(this,arguments)}}
/* « Signer » sans préciser : on applique le réglage du document */
{const se=signerEtCacheter;signerEtCacheter=async function(fn,mode){if(mode)return se(fn,mode);SIGAUTO=true;try{return await se(fn,'both')}finally{SIGAUTO=false}}}
/* cachet sur chaque page (contrats, bail, plans…), au-dessus du pied de page */
function sdCachetPages(doc,mode){if(!S.cachet||mode==='sig')return;const n=doc.getNumberOfPages();
  for(let i=1;i<=n;i++){doc.setPage(i);try{const p=doc.getImageProperties(S.cachet),w=20,h=w*p.height/p.width;const pw=doc.internal.pageSize.getWidth(),ph=doc.internal.pageSize.getHeight();
    doc.addImage(S.cachet,'PNG',pw-14-w,ph-14-h,w,Math.min(h,22))}catch(e){}}}
{const sp=savePdf;savePdf=async function(doc,filename){const k=CURDOC,signed=SIGN,mode=SIGMODE;
  if(signed&&k&&sdCfg(k).p&&!NOCACHET)sdCachetPages(doc,mode);const sansCachet=NOCACHET;
  const r=await sp(doc,filename);
  try{const m=document.querySelector('#modalRoot .modal'),box=m&&m.querySelector('.sig3');if(box&&sansCachet){box.querySelectorAll('[data-m="cachet"],[data-m="both"]').forEach(x=>x.remove());const L0=box.previousElementSibling;if(L0)L0.textContent='Document au nom du propriétaire : signature seule, sans le cachet de l\'entreprise.'}else if(box&&k){const def=sdCfg(k).m,b=box.querySelector(`[data-m="${def}"]`);
    if(b){b.classList.remove('sec');b.textContent+=' (recommandé)';box.prepend(b)}const L=m.querySelector('.sig3').previousElementSibling;if(L)L.textContent='Ajouter au document ('+DOCSIG[k].l.toLowerCase()+') :'}}catch(e){}
  return r}}
/* ---------- réglage : un écran pour choisir, document par document ---------- */
function viewSignDocs(){const opt=(k,v,l)=>`<option value="${v}" ${sdCfg(k).m===v?'selected':''}>${l}</option>`;
  return `<div class="note" style="margin-bottom:10px">Pour chaque document, choisis ce qui est ajouté quand tu touches « Signer ». Tu peux toujours changer au moment de signer. « Cachet sur chaque page » authentifie aussi les pages intérieures (utile pour les contrats).</div>
  ${!S.sig||!S.cachet?`<div class="alert" style="margin-bottom:10px">${!S.cachet?'Ton cachet n\'est pas encore enregistré. ':''}${!S.sig?'Ta signature n\'est pas encore enregistrée. ':''}<button class="btn small" onclick="formSig()">Les enregistrer</button></div>`:''}
  <div class="card"><div class="list">${Object.keys(DOCSIG).map(k=>`<div class="it" style="display:block"><div class="t" style="margin-bottom:6px">${esc(DOCSIG[k].l)}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><select class="sdM" data-k="${k}" style="flex:1;min-width:180px">${opt(k,'both','✍️🔴 Signature + cachet')}${opt(k,'sig','✍️ Signature seule')}${opt(k,'cachet','🔴 Cachet seul')}</select>
    <label class="chk" style="margin:0"><input type="checkbox" class="sdP" data-k="${k}" ${sdCfg(k).p?'checked':''}> Cachet sur chaque page</label></div></div>`).join('')}</div>
  <button class="btn block" style="margin-top:12px" onclick="sdEnregistrer()">Enregistrer</button></div>`}
async function sdEnregistrer(){const o={};document.querySelectorAll('.sdM').forEach(s=>{o[s.dataset.k]={m:s.value,p:!!(document.querySelector(`.sdP[data-k="${s.dataset.k}"]`)||{}).checked}});
  await saveConfig({signDocs:o});toast('Signatures des documents enregistrées')}
Object.assign(LVIEWS,{signdocs:['Signatures des documents',viewSignDocs]});
{const mi=menuItems;menuItems=function(){const T=mi();try{if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin){const g=T.find(x=>x[0]==='Réglages');if(g){const i=g[1].findIndex(x=>/Mon entreprise/.test(x.l));g[1].splice(i<0?g[1].length:i+1,0,{ic:'🔴',l:'Signatures des documents',f:"go('signdocs')",on:ui.view==='signdocs'})}}}catch(e){}return T}}

/* ---------- authentification des plans déposés ---------- */
const sdInit=()=>{const n=String((ent()||{}).nom||'').toUpperCase().replace(/[^A-Z0-9 \-]/g,' ').split(/[\s\-]+/).filter(Boolean);return (n.map(x=>x[0]).join('')||'ENT').slice(0,4)};
async function sdOctets(f){let u=null;if(typeof BLOBS!=='undefined'&&typeof blobGet==='function'&&typeof TEAM!=='undefined'&&TEAM.on){u=BLOBS[f.id]||await blobGet(f.id)}
  if(!u)u='/_blob/'+f.id;const r=await fetch(u);if(!r.ok)throw new Error('fichier introuvable');return new Uint8Array(await r.arrayBuffer())}
async function sdRef(){const y=new Date().getFullYear(),c=((S.config||{}).refPlans)||{};const n=(c.y===y?num(c.n):0)+1;await saveConfig({refPlans:{y,n}});return `${sdInit()}-PLN-${y}-${String(n).padStart(3,'0')}`}
async function sdTamponPdf(octets,ref,quand){if(!window.PDFLib)await loadJs('lib/pdf-lib.min.js');const {PDFDocument,rgb,StandardFonts}=PDFLib;
  const pdf=await PDFDocument.load(octets,{ignoreEncryption:true}),font=await pdf.embedFont(StandardFonts.HelveticaBold),f2=await pdf.embedFont(StandardFonts.Helvetica);
  const png=S.cachet&&/^data:image\/png/.test(S.cachet)?await pdf.embedPng(S.cachet):S.cachet?await pdf.embedJpg(S.cachet):null;const E=ent()||{},P=pdf.getPages(),n=P.length;
  const asc=s=>String(s||'').replace(/[’‘]/g,"'").replace(/[^\x20-\x7E\xA0-\xFF]/g,' ');
  P.forEach((pg,i)=>{const {width:W,height:H}=pg.getSize(),k=Math.max(0.6,Math.min(W,H)/595),cw=70*k,m=14*k;
    let ch=0;if(png){const d=png.scale(1);ch=cw*d.height/d.width;pg.drawImage(png,{x:W-m-cw,y:m+22*k,width:cw,height:ch,opacity:0.92})}
    const l1=asc('Authentifié par '+(E.nom||'')),l2=asc(`le ${quand} · Réf. ${ref} · page ${i+1}/${n}`),fs=7*k,tw=Math.max(font.widthOfTextAtSize(l1,fs),f2.widthOfTextAtSize(l2,fs))+8*k;
    pg.drawRectangle({x:W-m-tw,y:m,width:tw,height:20*k,color:rgb(1,1,1),opacity:0.85,borderColor:rgb(0.75,0.1,0.1),borderWidth:0.8});
    pg.drawText(l1,{x:W-m-tw+4*k,y:m+11.5*k,size:fs,font,color:rgb(0.7,0.08,0.08)});pg.drawText(l2,{x:W-m-tw+4*k,y:m+4*k,size:fs,font:f2,color:rgb(0.2,0.2,0.2)})});
  pdf.setSubject('Ref. '+ref);return await pdf.save()}
async function sdTamponImage(octets,type,ref,quand){const url=URL.createObjectURL(new Blob([octets],{type}));const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
  const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const x=cv.getContext('2d');x.drawImage(img,0,0);const k=Math.max(0.5,Math.min(img.width,img.height)/900),m=16*k;
  if(S.cachet){const c=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=S.cachet});const w=150*k,h=w*c.height/c.width;x.globalAlpha=0.92;x.drawImage(c,img.width-m-w,img.height-m-46*k-h,w,h);x.globalAlpha=1}
  const E=ent()||{},l1='Authentifié par '+(E.nom||''),l2=`le ${quand} · Réf. ${ref}`;x.font=`bold ${15*k}px Helvetica,Arial`;const tw=Math.max(x.measureText(l1).width,x.measureText(l2).width)+16*k;
  x.fillStyle='rgba(255,255,255,.88)';x.fillRect(img.width-m-tw,img.height-m-42*k,tw,42*k);x.strokeStyle='#b31414';x.lineWidth=1.5*k;x.strokeRect(img.width-m-tw,img.height-m-42*k,tw,42*k);
  x.fillStyle='#b31414';x.fillText(l1,img.width-m-tw+8*k,img.height-m-24*k);x.font=`${14*k}px Helvetica,Arial`;x.fillStyle='#333';x.fillText(l2,img.width-m-tw+8*k,img.height-m-7*k);URL.revokeObjectURL(url);
  return await new Promise(r=>cv.toBlob(r,'image/jpeg',0.9))}
async function authentifierPlan(id){const d=(S.docsprj||[]).find(x=>x.id===id);if(!d)return;
  if(!S.cachet){toast('Enregistre d\'abord ton cachet.');formSig(()=>authentifierPlan(id));return}
  const F=(d.fichiers||[]).filter(f=>f.type==='application/pdf'||(f.type||'').startsWith('image'));if(!F.length){toast('Ce document n\'a pas de fichier à authentifier (lien seulement).');return}
  if(d.auth&&!confirm(`Déjà authentifié (réf. ${d.auth.ref}). Refaire l'authentification avec un nouveau numéro ?`))return;
  if(!d.auth&&!confirm(`Apposer le cachet de l'entreprise et un numéro de référence sur ${F.length>1?'les '+F.length+' fichiers':'chaque page'} de « ${d.titre||'ce document'} » ? L'original est gardé.`))return;
  toast('Authentification en cours…');
  try{const orig=d.orig||d.fichiers,ref=await sdRef(),quand=new Date().toLocaleDateString('fr-FR'),out=[];
    for(const f of orig){if(f.type!=='application/pdf'&&!(f.type||'').startsWith('image')){out.push(f);continue}
      const o=await sdOctets(f);const blob=f.type==='application/pdf'?new Blob([await sdTamponPdf(o,ref,quand)],{type:'application/pdf'}):await sdTamponImage(o,f.type,ref,quand);
      const up=await uploadFiles([new File([blob],f.type==='application/pdf'?'plan-'+ref+'.pdf':'plan-'+ref+'.jpg',{type:f.type==='application/pdf'?'application/pdf':'image/jpeg'})]);out.push(...up)}
    await save('docsprj',{...d,orig,fichiers:out,auth:{ref,date:today(),ts:Date.now(),par:(typeof myNom==='function'?myNom():'')}});
    if(typeof log==='function')log(d.chantierId,`Plan authentifié : ${d.titre||''} (réf. ${ref})`);toast('✅ Authentifié · réf. '+ref)}
  catch(e){toast('Authentification impossible : '+(e&&e.message||e))}}
function voirOriginal(id){const d=(S.docsprj||[]).find(x=>x.id===id);if(!d||!d.orig)return;const f=d.orig.find(x=>x.type==='application/pdf')||d.orig[0];if(f)viewAsset(f.id,f.type)}
/* dans « Plans et études » : bouton Authentifier (gérant) et mention de la référence pour tous */
{const te=tEtudes;tEtudes=function(ch){let h=te(ch);(S.docsprj||[]).filter(d=>d.chantierId===ch.id&&d.cat!=='vue3d').forEach(d=>{
  const k=`onclick="formDocPrj('${ch.id}','${d.id}')">✏️</button>`;const badge=d.auth?`<div class="sm" style="color:#b31414;font-weight:600;margin-top:4px">🔴 Authentifié · réf. ${esc(d.auth.ref)} · ${dfr(d.auth.date)}</div>`:'';
  if(estGerant()&&h.includes(k))h=h.replace(k,k+`<button class="btn ${d.auth?'ghost':'sec'} small" style="margin-left:4px" onclick="authentifierPlan('${d.id}')">🔴 ${d.auth?'Réauthentifier':'Authentifier'}</button>${d.orig?`<button class="btn ghost small" style="margin-left:4px" onclick="voirOriginal('${d.id}')">Original</button>`:''}`);
  if(badge){const t=`<div class="t">${esc(d.titre||ECAT[d.cat].l)}</div>`;const i=h.indexOf(t,h.indexOf(`'${d.id}'`)>-1?0:0);if(i>-1&&!h.includes('réf. '+esc(d.auth.ref)))h=h.replace(t,t+badge)}});return h}}
