/* paiement.js — informations de paiement :
   • de l'entreprise (comptes bancaires, Orange Money, MTN MoMo), modifiables par le gérant, affichées automatiquement chez le client ;
   • de chaque employé et de chaque fournisseur (mode, titulaire, numéro), remplies par eux, affichées chez le gérant au moment de payer */
const PAYT={banque:['🏦','Virement bancaire'],om:['🟠','Orange Money'],momo:['🟡','MTN Mobile Money'],autre:['💳','Autre']};
const comptesPay=()=>(ent().comptesPay||[]).filter(c=>c.actif!==false);
const payTeam=()=>typeof TEAM!=='undefined'&&TEAM.on;
function compteLignes(c){return [c.titulaire&&['Titulaire',c.titulaire],c.banque&&['Banque',c.banque+(c.agence?' · '+c.agence:'')],c.numero&&[c.type==='banque'?'N° de compte / RIB':'Numéro',c.numero],c.iban&&['IBAN',c.iban],c.swift&&['Code SWIFT / BIC',c.swift]].filter(Boolean)}
function copier(t){try{navigator.clipboard.writeText(t).then(()=>toast('Copié : '+t),()=>toast(t))}catch(e){toast(t)}}
function compteCarte(c,adm){const[ic,l]=PAYT[c.type]||PAYT.autre;return `<div class="paycpt"><div class="row between"><b>${ic} ${esc(c.nom||l)}</b>${adm?`<span class="row" style="gap:4px"><button class="btn ghost small" onclick="formCompte('${c.id}')">✏️</button></span>`:''}</div>
  ${compteLignes(c).map(([a,b])=>`<div class="r"><span>${esc(a)}</span><b class="click" title="Copier" onclick="copier(${esc(JSON.stringify(b))})">${esc(b)} <small>📋</small></b></div>`).join('')}${c.note?`<div class="sm mute" style="margin-top:4px">${esc(c.note)}</div>`:''}</div>`}
/* bloc « Pour payer l'entreprise » (client, pages des factures) */
function payEntHtml(titre){const L=comptesPay();if(!L.length)return '';return `<div class="card paycard"><h3 style="margin-top:0">💳 ${esc(titre||'Pour payer '+(ent().nom||"l'entreprise"))}</h3>${L.map(c=>compteCarte(c,false)).join('')}
  <div class="note" style="margin-top:8px">Indique le numéro de la facture ou le nom du projet dans le motif du paiement, puis préviens le gérant dans la messagerie.</div></div>`}
/* ---------- gérant : les comptes de l'entreprise ---------- */
function viewPaiement(){const adm=!payTeam()||TEAM.admin;if(!adm)return estClient()?(payEntHtml()||`<div class="card empty">L'entreprise n'a pas encore indiqué ses informations de paiement.</div>`):payMoiHtml();
  const L=ent().comptesPay||[];return `<div class="note" style="margin-bottom:10px">Ces informations s'affichent automatiquement chez tes clients (accueil, devis, factures, contrat et reçus), pour qu'ils sachent où te payer.</div>
  <button class="btn block" style="margin-bottom:12px" onclick="formCompte()">＋ Ajouter un compte (banque, Orange Money, MoMo)</button>
  ${L.length?`<div class="card">${L.map(c=>compteCarte(c,true)).join('')}</div>`:'<div class="card empty">Aucun compte enregistré.</div>'}`}
function formCompte(id){const c=id?(ent().comptesPay||[]).find(x=>x.id===id):null;
  openForm({title:c?'Modifier le compte':'Nouveau compte de paiement',values:c||{type:'banque',titulaire:ent().nom||''},
    fields:[{k:'type',label:'Type',type:'select',opts:Object.entries(PAYT).map(([k,v])=>[k,v[0]+' '+v[1]])},{k:'nom',label:'Nom affiché (facultatif)',ph:'ex. Compte principal Afriland'},{k:'titulaire',label:'Nom du titulaire du compte',req:true},
      {k:'banque',label:'Banque (si virement)',ph:'ex. Afriland First Bank'},{k:'agence',label:'Agence'},{k:'numero',label:'Numéro de compte, RIB ou numéro Mobile Money',req:true},{k:'iban',label:'IBAN (facultatif)'},{k:'swift',label:'Code SWIFT / BIC (facultatif)'},{k:'note',label:'Remarque',ph:'ex. Paiement des factures uniquement'}],
    onSave:async o=>{const L=[...(ent().comptesPay||[])],n={...(c||{}),...o,id:c?c.id:'cp'+Date.now().toString(36)};const i=L.findIndex(x=>x.id===n.id);if(i>=0)L[i]=n;else L.push(n);
      await saveConfig({entreprise:{...ent(),comptesPay:L}});toast('Compte enregistré')},
    onDelete:c?async()=>{await saveConfig({entreprise:{...ent(),comptesPay:(ent().comptesPay||[]).filter(x=>x.id!==id)}});toast('Compte supprimé')}:null})}
/* ---------- chacun : ses informations pour être payé ---------- */
const payMoi=()=>typeof pfMoi==='function'?(pfMoi()||{}):{};
function payInfoTxt(p){if(!p)return [];return [p.payMode&&['Mode',p.payMode],p.payTitulaire&&['Au nom de',p.payTitulaire],p.payNum&&['Numéro / compte',p.payNum],p.banque&&['Banque',p.banque],p.om&&['Orange Money',p.om],p.momo&&['MTN MoMo',p.momo]].filter(Boolean)}
function payMoiHtml(){const p=payMoi(),L=payInfoTxt(p);return `<div class="card"><div class="row between"><h3 style="margin:0">💳 Mes informations de paiement</h3><button class="btn small" onclick="formPayMoi()">${L.length?'✏️ Modifier':'＋ Remplir'}</button></div>
  ${L.length?`<div class="res" style="margin-top:8px">${L.map(([a,b])=>`<div class="r"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>`:'<div class="sm mute" style="margin-top:6px">Indique comment tu veux être payé : virement bancaire, Orange Money ou MTN Mobile Money, le nom du titulaire et le numéro du compte.</div>'}
  <div class="note" style="margin-top:8px">Seul le gérant voit ces informations, au moment de te payer.</div></div>`}
function formPayMoi(){const p=payMoi(),me=payTeam()?(TEAM.me||{}):{};
  openForm({title:'💳 Mes informations de paiement',values:{payMode:p.payMode||p.payPref||'Orange Money',payTitulaire:p.payTitulaire||me.nom||'',payNum:p.payNum||p.om||p.momo||'',banque:p.banque||''},
    fields:[{k:'payMode',label:'Je veux être payé par',type:'select',noEdit:true,opts:['Orange Money','MTN Mobile Money','Virement bancaire','Espèces'].map(x=>[x,x])},{k:'payTitulaire',label:'Nom du titulaire du compte',req:true},
      {k:'payNum',label:'Numéro du compte (Orange Money, MoMo ou n° bancaire / RIB)',req:true},{k:'banque',label:'Banque (si virement)'}],
    onSave:async o=>{const lien=payTeam()&&!TEAM.admin?{uid:TEAM.user.uid,employeId:me.employeId||'',interv:me.interv||[],role:me.role||''}:{role:'gerant'};
      const x={...p,...o,payPref:o.payMode,...lien,id:typeof pfId==='function'?pfId():'gerant',four:p.four!=null?p.four:(me.role==='fournisseur')};if(o.payMode==='Orange Money')x.om=o.payNum;if(o.payMode==='MTN Mobile Money')x.momo=o.payNum;
      await save('profils',x);toast('Informations de paiement enregistrées')}})}
/* ---------- gérant : coordonnées du fournisseur et de l'employé au moment de payer ---------- */
function pfFourn(fid){const i=(S.intervenants||[]).find(x=>x.id===fid);return (S.profils||[]).find(p=>(p.interv||[]).includes(fid))||(i&&i.uid&&(S.profils||[]).find(p=>p.id===i.uid))||null}
function payFournHtml(fid){const p=pfFourn(fid),i=(S.intervenants||[]).find(x=>x.id===fid)||{},L=payInfoTxt(p);
  return `<div class="paycpt" style="margin-top:8px"><b>💳 Pour payer ${esc((p&&p.etab)||i.nom||'le fournisseur')}</b>${L.length?L.map(([a,b])=>`<div class="r"><span>${esc(a)}</span><b class="click" onclick="copier(${esc(JSON.stringify(b))})">${esc(b)} <small>📋</small></b></div>`).join(''):`<div class="sm mute">Le fournisseur n'a pas encore indiqué ses informations de paiement (il les remplit dans Mon établissement).</div>`}</div>`}
{const be=bonEditor;bonEditor=function(ch,b){const h=be(ch,b);if(!b||!b.fournId||!(!payTeam()||TEAM.admin))return h;const k='<h3 style="margin:0">🧾 Facture du fournisseur</h3>',i=h.indexOf(k);if(i<0)return h;
  const j=h.indexOf('</div>',i+k.length);return h.slice(0,j+6)+payFournHtml(b.fournId)+h.slice(j+6)}}
{const fr=formReglement;formReglement=function(bid,rid){fr(bid,rid);const b=S.bons.find(x=>x.id===bid),f=document.querySelector('#frm');if(b&&b.fournId&&f)f.querySelector('h2').insertAdjacentHTML('afterend',payFournHtml(b.fournId))}}
{const fi=intFiche;intFiche=function(id){fi(id);const i=S.intervenants.find(x=>x.id===id);if(!i||i.fonction!=='four'||(payTeam()&&!TEAM.admin))return;const m=document.querySelector('#modalRoot .modal h2');if(m)m.insertAdjacentHTML('afterend',payFournHtml(id))}}
if(typeof fichePayer==='function'){const fp=fichePayer;fichePayer=async function(fid){await fp(fid);const f=S.fiches.find(x=>x.id===fid),p=f&&(S.profils||[]).find(x=>x.employeId===f.employeId);if(!p||!p.payNum)return;const z=document.querySelector('#modalRoot .modal form');if(!z)return;
  z.insertAdjacentHTML('afterbegin',`<div class="note" style="margin-bottom:8px">💳 À payer par <b>${esc(p.payMode||'')}</b> · ${esc(p.payTitulaire||'')} · <b class="click" onclick="copier(${esc(JSON.stringify(p.payNum))})">${esc(p.payNum)} 📋</b>${p.banque?' · '+esc(p.banque):''}</div>`)}}
/* ---------- client : les informations de paiement apparaissent toutes seules ---------- */
const estClient=()=>payTeam()&&!TEAM.admin&&((TEAM.me||{}).role==='client'||['factures','recus','contrat'].some(k=>((TEAM.me||{}).groups||[]).includes(k)));
{const vc=viewChantier;viewChantier=function(ch){const h=vc(ch);if(!estClient()||!['devis','contrat','factures','recus'].includes(ui.tab)||h.includes('paycard'))return h;return h+payEntHtml()}}
{const rd=render;render=function(){const r=rd.apply(this,arguments);try{if(estClient()&&ui.view==='home'){const app=$('#app'),s=app&&[...app.querySelectorAll('.secth')].find(x=>/Mes chantiers/.test(x.textContent));
  if(s&&!app.querySelector('.paycard')){const h=payEntHtml();if(h){const w=document.createElement('div');w.innerHTML=h;const c=w.firstElementChild;c.classList.add('payhome');c.querySelectorAll('.paycpt').forEach((x,i)=>{if(i)x.style.display='none'});
    if(comptesPay().length>1)c.insertAdjacentHTML('beforeend',`<button class="btn sec small" style="margin-top:8px" onclick="go('paiement')">Voir tous les comptes (${comptesPay().length})</button>`);s.parentNode.insertBefore(c,s)}}}}catch(e){}return r}}
Object.assign(LVIEWS,{paiement:[()=>!payTeam()||TEAM.admin?'Informations de paiement':'Paiements',viewPaiement]});
{const mi=menuItems;menuItems=function(){const T=mi(),adm=!payTeam()||TEAM.admin;if(adm){const g=T.find(x=>x[0]==='Réglages');if(g)g[1].splice(1,0,{ic:'💳',l:'Informations de paiement',f:"go('paiement')",on:ui.view==='paiement'})}
  else{const g=T.find(x=>x[0]==='Mon compte');if(g)g[1].splice(1,0,{ic:'💳',l:estClient()?'Payer l\'entreprise':'Mes informations de paiement',f:estClient()?"go('paiement')":"formPayMoi()",on:ui.view==='paiement'})}return T}}
const stP=document.createElement('style');stP.textContent=`.paycpt{border:1px solid var(--line);border-radius:12px;padding:10px;margin-top:8px}.paycpt .r{display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:13.5px}.paycpt .r span{color:var(--mute)}.paycpt .r b{text-align:right;word-break:break-all}`;document.head.appendChild(stP);
