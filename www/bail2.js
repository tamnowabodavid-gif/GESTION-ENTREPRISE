/* bail2.js — documents de la location : état des lieux (entrée / sortie) et lettre de relance amiable pour loyer impayé */
async function pdfEtatLieux(bid,sortie){const b=S.baux.find(x=>x.id===bid);if(!b)return;
  if(sortie===undefined){openForm({title:'📋 État des lieux',fields:[{k:'t',label:'Type',type:'select',opts:[['entree','À l\'entrée du locataire'],['sortie','À la sortie du locataire']]}],values:{t:actif(b)?'entree':'sortie'},submit:'Préparer le PDF',onSave:o=>{setTimeout(()=>pdfEtatLieux(bid,o.t==='sortie'),50)}});return}
  if(!SIGN)lastGen=()=>pdfEtatLieux(bid,sortie);NOENT=b.entete==='simple';NOCACHET=(b.cachet==='oui'||b.cachet==='non')?b.cachet==='non':b.entete==='simple';
  try{const {doc,y:y0,col}=pdfBase('ÉTAT DES LIEUX','',sortie?'Sortie du locataire':'Entrée du locataire');let y=y0+2;
    const yb=Math.max(box(doc,14,y,88,'Bailleur',bailleurLines(b),col),box(doc,108,y,88,'Locataire',[b.locNom||'',b.locTel&&'Tél. '+b.locTel].filter(Boolean),col));y=yb+5;
    doc.setFontSize(9.5);doc.setFont('helvetica','normal');
    doc.splitTextToSize(T(`Boutique « ${b.bien||''} », ${b.adresse||''}${num(b.surface)?', '+N(num(b.surface))+' m²':''} · Contrat de bail n° ${b.numero||''} du ${dfr(b.date||b.debut)} · État des lieux établi contradictoirement le ............................... à ........ h ........`),182).forEach(l=>{doc.text(l,14,y);y+=4.8});y+=2;
    const E=['Sol / carrelage','Murs et peinture','Plafond','Porte d\'entrée et serrure','Rideau métallique / grille','Fenêtres et vitres','Prises et interrupteurs','Éclairage','Tableau électrique et disjoncteur','Robinetterie et évier','WC / sanitaires (si présents)','Étagères / comptoir (si fournis)','Autres équipements'];
    doc.autoTable({...tstyle(col),startY:y,head:[['Élément','Bon','Moyen','Mauvais','Observations']],body:E.map(e=>[T(e),'','','','']),columnStyles:{0:{cellWidth:56},1:{cellWidth:14},2:{cellWidth:14},3:{cellWidth:16},4:{cellWidth:'auto'}},bodyStyles:{minCellHeight:8}});y=doc.lastAutoTable.finalY+5;
    y=ensure(doc,y,34);doc.autoTable({...tstyle(col),startY:y,head:[['Compteur','Numéro','Index relevé']],body:[['Électricité (ENEO)','',''],['Eau (CAMWATER)','','']],bodyStyles:{minCellHeight:8}});y=doc.lastAutoTable.finalY+5;
    y=ensure(doc,y,20);doc.autoTable({...tstyle(col),startY:y,head:[['Clés remises','Nombre']],body:[['Porte / serrure',''],['Rideau métallique / cadenas',''],['Autres','']],bodyStyles:{minCellHeight:7},columnStyles:{1:{cellWidth:30}}});y=doc.lastAutoTable.finalY+5;
    y=ensure(doc,y,30);doc.setFontSize(9);doc.splitTextToSize(T(sortie?`Comparé à l'état des lieux d'entrée, les réparations locatives constatées (hors usure normale) seront retenues sur la caution, qui est restituée dans un délai de ${num(b.cautionMois)?(num(b.cautionDelai)||1)+' mois':'…'} après la remise des clés. Montant retenu : ............................ FCFA.`:'Le locataire reconnaît avoir reçu les locaux dans l\'état décrit ci-dessus. Toute dégradation constatée à la sortie, hors usure normale, sera à sa charge.'),182).forEach(l=>{doc.text(l,14,y);y+=4.6});
    y+=2;doc.text(T('Observations générales : '+'.'.repeat(120)),14,y);y+=6;doc.text('.'.repeat(160),14,y);y+=8;
    signatures(doc,y,'Le locataire',bMand(b)?'P/ le bailleur, son mandataire '+b.mandNom:'Le bailleur - '+(b.bailNom||''));
    await savePdf(doc,`État des lieux ${sortie?'de sortie':'d\'entrée'} - ${T(b.bien||'')}.pdf`)}finally{NOENT=false;NOCACHET=false}}
async function pdfRelance(bid){const b=S.baux.find(x=>x.id===bid);if(!b)return;const e=loyerEtat(b);
  if(!e.retard&&!confirm('Aucun loyer en retard pour l\'instant. Préparer quand même une lettre de relance ?'))return;
  if(!SIGN)lastGen=()=>pdfRelance(bid);NOENT=b.entete==='simple';NOCACHET=(b.cachet==='oui'||b.cachet==='non')?b.cachet==='non':b.entete==='simple';
  try{const {doc,y:y0,col}=pdfBase('LETTRE DE RELANCE','','Loyer impayé');let y=y0+2;const L=num(b.loyer),n=Math.max(1,e.retard),du=e.prochain,M=n*L,pen=num(b.penRetard)?n*L*num(b.penRetard)/100:0;
    doc.setFontSize(10);doc.setFont('helvetica','normal');
    const P=(t,o={})=>{doc.setFont('helvetica',o.b?'bold':'normal');doc.splitTextToSize(T(t),182).forEach(l=>{y=ensure(doc,y,6);doc.text(l,14,y);y+=5});y+=o.after??3};
    P(`${b.lieu||b.juridiction||'Douala'}, le ${dfr(today())}`,{after:5});
    P(`À l'attention de ${b.locNom||'[locataire]'}${b.locTel?' – tél. '+b.locTel:''}`,{b:true});P(`Objet : loyer${n>1?'s':''} impayé${n>1?'s':''} – boutique « ${b.bien||''} »`,{b:true,after:5});
    P(`Madame, Monsieur,`);
    P(`Sauf erreur de notre part, ${n>1?`les loyers de ${ymTxt(du)} à ${ymTxt(ymAdd(du,n-1))} (${n} mois)`:`le loyer de ${ymTxt(du)}`} de la boutique « ${b.bien||''} », que vous occupez en vertu du contrat de bail n° ${b.numero||''} du ${dfr(b.date||b.debut)}, ${n>1?'restent':'reste'} impayé${n>1?'s':''}, soit un montant de ${FN(M)} FCFA (${lettres(M)} francs CFA).`);
    if(pen)P(`Conformément au contrat, une pénalité de retard de ${N(num(b.penRetard))} % du loyer s'applique, soit ${FN(pen)} FCFA, portant le total dû à ${FN(M+pen)} FCFA.`);
    P(`Nous vous remercions de bien vouloir régulariser cette situation dans un délai de huit (8) jours à compter de la réception de la présente${typeof comptesPay==='function'&&comptesPay().length?'':' '}, en espèces contre quittance ou par Mobile Money.`);
    P(`À défaut, nous serons contraints de vous adresser une mise en demeure par acte d'huissier, conformément à l'article 133 de l'Acte uniforme OHADA relatif au droit commercial général, pouvant conduire à la résiliation du bail et à votre expulsion par décision de justice.`);
    P(`Si vous avez déjà effectué ce paiement, merci de ne pas tenir compte de ce courrier et de nous transmettre la référence du versement.`);
    P(`Veuillez agréer, Madame, Monsieur, l'expression de nos salutations distinguées.`,{after:8});
    signatures(doc,y,'Reçu par le locataire',bMand(b)?'P/ le bailleur, son mandataire '+b.mandNom:'Le bailleur - '+(b.bailNom||''));
    await savePdf(doc,`Relance loyer - ${T(b.bien||'')} - ${today()}.pdf`)}finally{NOENT=false;NOCACHET=false}}
{const vb=viewBail;viewBail=function(b){return vb(b).replace(`<button class="btn ghost" onclick="formBail('${b.id}')">Modifier</button>`,`<button class="btn ghost" onclick="pdfEtatLieux('${b.id}')">📋 État des lieux</button><button class="btn ${loyerEtat(b).retard?'danger':'ghost'}" onclick="pdfRelance('${b.id}')">✉️ Lettre de relance</button><button class="btn ghost" onclick="formBail('${b.id}')">Modifier</button>`)}}
/* ---------- qui signe : le propriétaire lui-même (avec sa propre signature) ou le mandataire ---------- */
function sigPropHtml(b){const im=b&&b.sigImg;return `<div class="f"><span class="lbl">Signature du propriétaire (s'il signe lui-même)</span>
  <div class="sm mute" style="margin-bottom:6px">Fais signer le propriétaire sur une feuille blanche, puis prends-la en photo. Elle sera mise sur ses contrats et ses quittances « signés ». Sans photo, la case reste vide pour une signature à la main. Inutile si c'est un mandataire qui signe.</div>
  <div id="sigPropPrev" style="margin-bottom:6px">${im?`<img src="${im}" alt="" style="max-height:60px;background:#fff;border:1px solid var(--line);border-radius:6px;padding:4px">`:''}</div>
  <div class="row" style="gap:6px"><label class="btn sec small">📷 Photo de la signature<input type="file" accept="image/*" style="display:none" onchange="sigPropLoad(this)"></label>${im?'<button type="button" class="btn ghost small" onclick="window.__sigProp=\'\';document.getElementById(\'sigPropPrev\').innerHTML=\'\'">Retirer</button>':''}</div></div>`}
async function sigPropLoad(inp){const f=inp.files&&inp.files[0];if(!f)return;const url=URL.createObjectURL(f);try{const img=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=url});
  const k=Math.min(1,600/img.width),cv=document.createElement('canvas');cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);const x=cv.getContext('2d');x.drawImage(img,0,0,cv.width,cv.height);
  /* fond blanc rendu transparent : seule l'encre reste */
  const D=x.getImageData(0,0,cv.width,cv.height),p=D.data;for(let i=0;i<p.length;i+=4){const l=(p[i]+p[i+1]+p[i+2])/3;if(l>170)p[i+3]=0;else{p[i+3]=255}}x.putImageData(D,0,0);
  window.__sigProp=cv.toDataURL('image/png');document.getElementById('sigPropPrev').innerHTML=`<img src="${window.__sigProp}" alt="" style="max-height:60px;background:#fff;border:1px solid var(--line);border-radius:6px;padding:4px">`}catch(e){toast('Image illisible')}finally{URL.revokeObjectURL(url);inp.value=''}}
/* le propriétaire signe lui-même : sa signature (ou une case vide), jamais celle du gérant de l'application */
const signeProprio=b=>b&&b.bailQual!=='mandataire'&&(b.bailNom||'').trim()&&(b.bailNom||'').trim().toLowerCase()!==String((ent()||{}).signataire||'').trim().toLowerCase();
[['pdfBail',a=>S.baux.find(x=>x.id===a[0])],['pdfQuittance',a=>{const q=S.quittances.find(x=>x.id===a[0]);return q&&S.baux.find(x=>x.id===q.bailId)}],['pdfEtatLieux',a=>S.baux.find(x=>x.id===a[0])],['pdfRelance',a=>S.baux.find(x=>x.id===a[0])]].forEach(([fn,bd])=>{const o=window[fn];if(typeof o!=='function')return;
  window[fn]=async function(...a){const b=bd(a);if(!SIGN||!signeProprio(b))return o.apply(this,a);const s0=S.sig,s1=S.sigcachet;S.sig=b.sigImg||'';S.sigcachet='';
    if(!b.sigImg)toast(`Pas de signature enregistrée pour ${b.bailNom} : la case reste vide pour une signature à la main.`);try{return await o.apply(this,a)}finally{S.sig=s0;S.sigcachet=s1}}});
/* ---------- loyer payé par trimestre, semestre ou année ---------- */
{const le=loyerEtat;loyerEtat=function(b){const per=num(b.periode)||1;if(per===1)return le(b);
  const L=num(b.loyer),deb=b.premierMois||ym(b.debut),qs=qOf(b.id),payes=sum(qs,q=>q.type==='caution'?0:(num(q.nbMois)||0)),jour=num(b.jour)||5,d=new Date(),cur=ym(today());
  let fin=cur;if(!actif(b)&&b.finEffective)fin=ym(b.finEffective);const k=deb&&deb<=fin?ymDiff(deb,fin):-1;
  let dus=0;if(k>=0){const ps=Math.floor(k/per)*per;dus=(fin===cur&&ymAdd(deb,ps)===cur&&d.getDate()<=jour)?ps:ps+per;if(!actif(b))dus=Math.min(dus,k+1)}
  const couvertJusqua=payes>0?ymAdd(deb,payes-1):null,retard=Math.max(0,dus-payes),enc=sum(qs,q=>num(q.montant)),P=PERL[per],np=Math.ceil(retard/per);
  let c='ok',t=couvertJusqua?`Payé jusqu'à ${ymTxt(couvertJusqua)}`:'Aucun loyer payé';
  if(retard>=1){c='bad';t=`${np} ${P}${np>1&&P!=='année'?'s':''} de retard (${F(retard*L)})`}
  else if(k>=0){const ps=Math.floor(k/per)*per;if(payes<ps+per){c='warn';t=`${P==='année'?'Année':P.charAt(0).toUpperCase()+P.slice(1)} de ${ymTxt(ymAdd(deb,ps))} à ${ymTxt(ymAdd(deb,ps+per-1))} à payer avant le ${jour} ${ymTxt(ymAdd(deb,ps))}`}}
  if(!actif(b)){c=retard?'bad':'mute';t=retard?t:'Bail terminé'}
  return{c,t,dus,payes,retard,enc,couvertJusqua,prochain:ymAdd(deb,payes),L,per}}}
