/* devis3.js — chaque étape (lot) d'un devis peut être cochée ou décochée, comme chaque ligne.
   Une étape décochée reste visible, grisée, et n'entre ni dans les totaux, ni dans le PDF, ni dans l'export Word / Excel. */
const lotsActifs=d=>(d.lots||[]).filter(l=>!l.off&&(l.lignes||[]).some(x=>!x.off));
{const td=totDevis;totDevis=function(d){if(!d||!(d.lots||[]).some(l=>l.off))return td(d);return td({...d,lots:d.lots.map(l=>l.off?{...l,lignes:(l.lignes||[]).map(x=>({...x,off:true}))}:l)})}}
{const pd=pdfDevis;pdfDevis=async function(id){const i=S.devis.findIndex(x=>x.id===id);if(i<0)return pd.apply(this,arguments);const d=S.devis[i];
  if(!(d.lots||[]).some(l=>l.off||!(l.lignes||[]).some(x=>!x.off)))return pd.apply(this,arguments);
  const tmp={...d,lots:lotsActifs(d)};S.devis[i]=tmp;try{return await pd.apply(this,arguments)}finally{const j=S.devis.indexOf(tmp);if(j>=0)S.devis[j]=d}}}
function toggleLot(id,lid){mutDoc('devis',id,d=>{const l=d.lots.find(z=>z.id===lid);if(l)l.off=!l.off})}
{const de=devisEditor;devisEditor=function(ch,d){let h=de(ch,d);(d.lots||[]).forEach((l,i)=>{const k=`<div class="t" style="font-weight:700">${i+1}. ${esc(l.nom)}</div>`;
  if(h.includes(k))h=h.replace(k,`<div class="t" style="font-weight:700;display:flex;align-items:center;gap:8px"><input type="checkbox" ${l.off?'':'checked'} title="Inclure cette étape dans le devis" style="width:20px;height:20px;flex:none" onclick="event.stopPropagation();toggleLot('${d.id}','${l.id}')"><span style="${l.off?'text-decoration:line-through;opacity:.55':''}">${i+1}. ${esc(l.nom)}</span></div>${l.off?'<div class="sm" style="color:#b45309;font-weight:600">Étape retirée du devis (coche pour la remettre)</div>':''}`)});
  return h.replace('<div class="sm mute">Client : ','<div class="note" style="margin:8px 0 0">☑️ Décoche une <b>étape</b> entière ou une <b>ligne</b> pour la retirer si le client ne la veut pas : elle reste ici, grisée, et tu peux la remettre à tout moment.</div><div class="sm mute">Client : ')}}
