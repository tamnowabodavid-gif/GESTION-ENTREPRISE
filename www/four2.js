/* four2.js — espace fournisseur : télécharger la demande de prix en PDF, renvoyer sa réponse remplie en photo ou PDF,
   déposer la facture après la livraison, suivre son paiement ; le gérant voit tout dans la demande et le bon */
/* réponse en fichier (photo ou PDF de la demande remplie à la main) */
function dpFichier(dpid,fid){const dp=S.dprix.find(x=>x.id===dpid),i=S.intervenants.find(x=>x.id===fid);if(!dp||!i)return;
  openForm({title:`📷 Réponse à ${dp.numero}`,fields:[{type:'html',html:`<div class="note">Remplissez la demande de prix (PDF téléchargé ou imprimé), puis envoyez-en une photo nette ou le PDF rempli.</div>`},{type:'html',html:photoWidget('dpRf',[],'Photo ou PDF de la demande remplie')},{k:'remarque',label:'Remarque (facultatif)',type:'textarea'}],submit:'Envoyer ma réponse',
    onSave:async o=>{const F_=[...(PW.dpRf||[])];if(!F_.length){toast('Ajoutez la photo ou le PDF');return false}const g=S.dprix.find(x=>x.id===dpid),r0=(g.reponses||{})[fid]||{L:{}};
      await save('dprix',{...g,reponses:{...(g.reponses||{}),[fid]:{...r0,L:r0.L||{},fichiers:[...(r0.fichiers||[]),...F_],remarque:o.remarque||r0.remarque||'',date:today(),ts:Date.now(),parFichier:true}},statut:g.statut==='commandee'?'commandee':'repondue'});
      await msgDe(i,{texte:`📷 Réponse à la demande de prix ${g.numero} envoyée en ${F_.some(f=>f.type==='application/pdf')?'PDF':'photo'}.${o.remarque?'\n'+o.remarque:''}`,dpId:g.id,dpRep:fid});
      toast('Réponse envoyée. Merci !')}})}
/* facture du fournisseur après la livraison */
function bcFacture(bid){const b=S.bons.find(x=>x.id===bid),i=b&&S.intervenants.find(x=>x.id===b.fournId);if(!b)return;const f0=b.factureF||{};
  openForm({title:`🧾 Facture du bon ${b.numero}`,values:{numero:f0.numero||'',montant:f0.montant||Math.round(totL(b.lignes)),date:f0.date||today()},fields:[{type:'html',html:photoWidget('bcF',f0.fichiers||[],'Photo ou PDF de la facture')},{k:'numero',label:'N° de facture'},{k:'montant',label:'Montant (FCFA)',type:'number',req:true},{k:'date',label:'Date de la facture',type:'date'}],submit:'Envoyer la facture',
    onSave:async o=>{if(!(PW.bcF||[]).length){toast('Ajoutez la photo ou le PDF de la facture');return false}const g=S.bons.find(x=>x.id===bid);
      await save('bons',{...g,factureF:{numero:o.numero,montant:num(o.montant),date:o.date,fichiers:[...(PW.bcF||[])],ts:Date.now()}});
      if(i)await msgDe(i,{texte:`🧾 Facture ${o.numero?'n° '+o.numero+' ':''}du bon ${g.numero} : ${F(num(o.montant))}. En attente de paiement.`,bonId:g.id});
      if(typeof log==='function')log(g.chantierId,`Facture fournisseur reçue pour le bon ${g.numero} (${F(num(o.montant))})`);toast('Facture envoyée : en attente de paiement')}})}
const payeTxt=b=>{const p=typeof bonPay==='function'?bonPay(b):null;if(!p)return'';return p.reste<=0.5?'✅ payée':p.pd>0?`payée en partie · reste ${F(p.reste)}`:'⏳ en attente de paiement'};
/* accueil du fournisseur : boutons PDF, réponse en photo, facture, état du paiement */
const rdF2=render;render=function(){rdF2.apply(this,arguments);setTimeout(four2Home,0)};
function four2Home(){try{if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin||ui.view!=='home')return;const iv=(TEAM.me||{}).interv||[],f=iv[0];if(!f)return;
  document.querySelectorAll('.fcard .it').forEach(it=>{const b=it.querySelector('button[onclick*="dpRepondre"]');if(b&&!it.querySelector('.f2b')){const id=(b.getAttribute('onclick').match(/dpRepondre\('([^']+)'/)||[])[1];
      b.insertAdjacentHTML('beforebegin',`<span class="f2b row" style="gap:4px"><button class="btn ghost small" onclick="pdfDP('${id}')">📄 PDF</button><button class="btn ghost small" onclick="dpFichier('${id}','${f}')">📷</button></span>`)}});
  const card=[...document.querySelectorAll('.fcard')].find(c=>/Mes commandes/.test(c.textContent));if(!card||card.querySelector('.f2f'))return;
  const B=S.bons.filter(b=>iv.includes(b.fournId)&&(b.statut||'emis')!=='annule');card.insertAdjacentHTML('beforeend',`<div class="f2f">${B.filter(b=>b.fLiv||b.statut==='livre').map(b=>`<div class="row between" style="margin-top:8px;gap:8px"><span class="sm">${esc(b.numero)} · ${b.factureF?`facture ${F(b.factureF.montant)} · ${payeTxt(b)}`:'facture à déposer'}</span><button class="btn small" onclick="bcFacture('${b.id}')">🧾 ${b.factureF?'Modifier':'Déposer la facture'}</button></div>`).join('')}</div>`)}catch(e){}}
/* gérant : les fichiers reçus dans la demande de prix, et la facture dans le bon */
const dvF2=dpVue;dpVue=function(ch,dp){let h=dvF2(ch,dp);const R=dp.reponses||{};
  Object.entries(R).filter(([f,r])=>(r.fichiers||[]).length).forEach(([f,r])=>{const k=`ouvrirConv('int:${f}')">💬</button>`;h=h.replace(k,k+`</div><div style="margin-top:6px"><div class="sm">📷 Réponse envoyée en fichier${Object.keys(r.L||{}).length?'':' — prix à saisir'} :</div>${typeof fichHtml==='function'?fichHtml(r.fichiers):''}<div class="row" style="gap:6px;margin-top:4px"><button class="btn ghost small" onclick="dpRepondre('${dp.id}','${f}',true)">✏️ Saisir les prix lus</button>`)});
  return h};
const beF2=bonEditor;bonEditor=function(ch,b){const h=beF2(ch,b);const i=h.indexOf('<div class="card"><h3>🚚 Suivi de la commande</h3>');if(i<0)return h;const ff=b.factureF;
  const c=`<div class="card"><div class="row between"><h3 style="margin:0">🧾 Facture du fournisseur</h3>${ff?chip(payeTxt(b),bonPay(b).reste<=0.5?'ok':'warn'):''}</div>${ff?`<div class="sm" style="margin:6px 0">${ff.numero?'N° '+esc(ff.numero)+' · ':''}${dfr(ff.date)} · <b>${F(ff.montant)}</b>${Math.abs(num(ff.montant)-totL(b.lignes))>1?` <span class="pst warn">(bon : ${F(totL(b.lignes))})</span>`:''}</div>${typeof fichHtml==='function'?fichHtml(ff.fichiers):''}${bonPay(b).reste>0.5?`<button class="btn small" style="margin-top:8px" onclick="formReglement('${b.id}')">💵 Régler le fournisseur</button>`:''}`
    :`<div class="sm mute" style="margin-top:4px">Le fournisseur dépose sa facture dans l'application après la livraison.</div><button class="btn ghost small" style="margin-top:6px" onclick="bcFacture('${b.id}')">🧾 Enregistrer la facture reçue</button>`}</div>`;
  const j=h.indexOf('</div>',h.indexOf('</div>',i)+1);const end=h.indexOf('<div class="card',i+10);return end<0?h+c:h.slice(0,end)+c+h.slice(end)};
/* ---------- magasinier : son accueil ---------- */
const rdM2=render;render=function(){rdM2.apply(this,arguments);try{if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin||ui.view!=='home')return;const me=TEAM.me||{};if(!(me.role==='magasinier'||(me.groups||[]).includes('magasin')))return;
  const app=$('#app');if(!app||app.querySelector('.mgcard'))return;const C=S.chantiers.filter(c=>(me.chantiers||[]).includes(c.id));if(!C.length)return;
  const h=C.map(c=>{const st=typeof stockData==='function'?stockData(c.id):[],al=st.filter(x=>x.alerte).length,liv=S.bons.filter(b=>b.chantierId===c.id&&(b.statut||'emis')==='emis'&&b.fLiv),att=S.bons.filter(b=>b.chantierId===c.id&&(b.statut||'emis')==='emis'&&!b.fLiv);
    return `<div class="card mgcard"><h3 style="margin-top:0">📦 Magasin · ${esc(c.nom)}</h3><div class="sm mute" style="margin-bottom:8px">${st.length} article(s) en stock${al?` · <b class="flate">${al} à réapprovisionner</b>`:''}${att.length?` · ${att.length} commande(s) attendue(s)`:''}</div>
      ${liv.map(b=>`<div class="alert" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">🚚 ${esc(b.fournisseur||'')} a livré (bon ${esc(b.numero)})<button class="btn small" onclick="ui.cid='${c.id}';receptionner('${b.id}')">Réceptionner</button></div>`).join('')}
      <div class="actgrid"><button class="actb" onclick="openCh('${c.id}');rubGo('mat');subGo('stock')"><span class="ai">📦</span><b>Stock</b><small>Ce qui reste au magasin</small></button>
        <button class="actb" onclick="ui.cid='${c.id}';formEntree()"><span class="ai">➕</span><b>Entrée</b><small>Stock de départ, arrivage, retour</small></button>
        <button class="actb" onclick="ui.cid='${c.id}';formSorties()"><span class="ai">📝</span><b>Sorties du jour</b><small>Matériaux utilisés aujourd'hui</small></button>
        <button class="actb" onclick="openCh('${c.id}');rubGo('mat');subGo('stock');toast('Touche un article pour le compter')"><span class="ai">🔢</span><b>Inventaire</b><small>Compter et corriger le stock</small></button></div></div>`}).join('');
  const rc=app.querySelector('.rgcard');rc?rc.insertAdjacentHTML('afterend',h):app.insertAdjacentHTML('afterbegin',h)}catch(e){}};
