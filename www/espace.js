/* espace.js — « Mon espace » : pour l'employé, sa feuille de temps (jour, date, début, fin, total), ses fiches de paie
   et ses revenus semaine par semaine ; pour le fournisseur, ses demandes de prix, ses bons de commande et ses documents.
   Le gérant ouvre la même feuille pour n'importe quel employé (fiche du personnel). */
const JOURS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const lundiDe=s=>{const d=parseD(s||today()),k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return ymd(d)};
const espTeam=()=>typeof TEAM!=='undefined'&&TEAM.on;
const espEmpId=()=>ui.espEmp||(espTeam()&&!TEAM.admin?(TEAM.me||{}).employeId:null);
const hm2=iso=>iso?new Date(iso).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'—';
const minDed=p=>typeof ptDeduit==='function'?(ptDeduit(p).min||0):0;
function espFour(){if(!espTeam()||TEAM.admin)return false;const me=TEAM.me||{};return me.role==='fournisseur'||(me.interv||[]).some(id=>((S.intervenants||[]).find(i=>i.id===id)||{}).fonction==='four')}
function viewEspace(){const eid=espEmpId(),four=espFour();let tabs=[];
  /* la feuille de temps et les revenus suivent le pointage ; un fournisseur n'a ni pointage, ni paie */
  const gerant=!espTeam()||TEAM.admin,ptOk=gerant||(typeof ptActif==='function'?ptActif():true);
  if(eid&&(gerant||!four)){if(ptOk)tabs.push(['temps','🗓 Feuille de temps']);tabs.push(['taches','🛠 Tâches'],['fiches','💵 Fiches de paie']);if(ptOk)tabs.push(['revenus','📈 Revenus'])}
  if(four)tabs.unshift(['dprix','📨 Demandes de prix'],['bons','🧾 Bons de commande'],['factures','🧾 Mes factures'],['docs','📎 Mes documents']);
  if(espTeam()&&!TEAM.admin)tabs.push(['paie','💳 Mes infos de paiement']);
  if(!tabs.length)return `<div class="card empty">Ton compte n'est pas encore relié à la liste du personnel. Le gérant doit le relier dans Équipe & accès.</div>`;
  if(!tabs.find(t=>t[0]===ui.espTab))ui.espTab=tabs[0][0];
  const e=eid&&S.employes.find(x=>x.id===eid);let h=e&&(!espTeam()||TEAM.admin)?`<div class="card"><b>${esc(e.nom)}</b><div class="sm mute">${esc(e.metier||'')} · ${esc(lieuNom(e.chantierId||'bureau'))}</div></div>`:'';
  h+=`<div class="seg esps" style="margin-bottom:12px;flex-wrap:wrap">${tabs.map(([k,l])=>`<button class="${ui.espTab===k?'on':''}" onclick="ui.espTab='${k}';render()">${l}</button>`).join('')}</div>`;
  const f={factures:espFactures,temps:espTemps,taches:espTaches,fiches:espFiches,revenus:espRevenus,dprix:espDP,bons:espBons,docs:espDocs,paie:()=>typeof payMoiHtml==='function'?payMoiHtml():''}[ui.espTab];
  return h+(f?f(e):'')}
/* ---------- feuille de temps ---------- */
function semPts(eid,l){const fin=addDays(l,6);return S.pointages.filter(p=>p.employeId===eid&&p.date>=l&&p.date<=fin).sort((a,b)=>(a.debut||'').localeCompare(b.debut||''))}
function espTemps(e){if(!e)return '<div class="card sm mute">Fiche introuvable.</div>';const l=ui.espSem||lundiDe(),P=semPts(e.id,l);let tot=0,ded=0;
  const rows=JOURS.map((j,i)=>{const d=addDays(l,i),L=P.filter(p=>p.date===d);if(!L.length)return `<tr class="vide"><td>${j}</td><td>${dfr(d)}</td><td>—</td><td>—</td><td>—</td></tr>`;
    return L.map((p,k)=>{const m=dureeMin(p),x=minDed(p);tot+=m;ded+=x;return `<tr><td>${k?'':j}</td><td>${k?'':dfr(d)}</td><td>${hm2(p.debut)}</td><td>${p.fin?hm2(p.fin):'<b>en cours</b>'}</td><td><b>${p.fin?hTxt(m):'…'}</b>${x>0?`<div class="ptd">− ${hTxt(x)} hors zone</div>`:''}${p.horsZone?'<div class="ptd">hors zone</div>':''}${p.manuel?'<div class="sm mute">corrigé</div>':''}</td></tr>`}).join('')}).join('');
  return `<div class="row between" style="margin-bottom:8px"><button class="btn sec small" onclick="ui.espSem='${addDays(l,-7)}';render()">‹ Semaine d'avant</button><b class="sm">Semaine du ${dfr(l)}</b><button class="btn sec small" onclick="ui.espSem='${addDays(l,7)}';render()" ${addDays(l,7)>today()?'disabled':''}>Semaine d'après ›</button></div>
  <div class="card" style="padding:0;overflow:auto"><table class="ftt"><thead><tr><th>Jour</th><th>Date</th><th>Début</th><th>Fin</th><th>Total</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td colspan="4">Total de la semaine</td><td><b>${hTxt(tot)}</b></td></tr>${ded>0?`<tr><td colspan="4">Heures non payées (hors zone)</td><td class="ptd">− ${hTxt(ded)}</td></tr><tr><td colspan="4"><b>Heures retenues</b></td><td><b>${hTxt(Math.max(0,tot-ded))}</b></td></tr>`:''}</tfoot></table></div>
  <button class="btn sec block" onclick="dlLibre2(()=>pdfFeuille('${e.id}','${l}'))">📄 Feuille de temps en PDF</button>`}
async function dlLibre2(fn){if(typeof dlLibre==='function')return dlLibre(fn);return fn()}
async function pdfFeuille(eid,l){const e=S.employes.find(x=>x.id===eid);if(!e)return;const P=semPts(eid,l),{doc,y:y0,col}=pdfBase('FEUILLE DE TEMPS',`Semaine du ${dfr(l)} au ${dfr(addDays(l,6))}`);let y=y0;
  doc.setFontSize(10);doc.text(T(`${e.nom} · ${e.metier||''} · ${lieuNom(e.chantierId||'bureau')}`),14,y);y+=6;let tot=0,ded=0;const body=[];
  JOURS.forEach((j,i)=>{const d=addDays(l,i),L=P.filter(p=>p.date===d);if(!L.length){body.push([j,dfr(d),'—','—','—']);return}L.forEach((p,k)=>{const m=dureeMin(p),x=minDed(p);tot+=m;ded+=x;body.push([k?'':j,k?'':dfr(d),hm2(p.debut),p.fin?hm2(p.fin):'en cours',p.fin?hTxt(m)+(x>0?` (− ${hTxt(x)} hors zone)`:''):''].map(T))})});
  doc.autoTable({...tstyle(col),startY:y,head:[['Jour','Date','Début','Fin','Total'].map(T)],body,foot:[[T('Total de la semaine'),'','','',T(hTxt(tot))],...(ded>0?[[T('Heures retenues'),'','','',T(hTxt(Math.max(0,tot-ded)))]]:[])]});
  await savePdf(doc,`Feuille de temps ${e.nom} - semaine du ${l}.pdf`)}
async function msgEmp(auteur,e,t){try{if(typeof empConv!=='function')return;const c=empConv(e);await save('messages',{conv:c.conv,chantierId:'_dm',membres:c.membres,texte:t,auto:true,uid:'systeme',auteur:espTeam()&&!TEAM.admin?(TEAM.me||{}).nom+' · '+auteur:auteur,date:today(),ts:Date.now()})}catch(_){}}
/* ---------- tâches confiées (travaux ponctuels, même hors projet) ---------- */
const TST={prevue:['en cours','warn'],faite:['terminée, à vérifier','blue'],recue:['réceptionnée · payable','ok']};
function espTaches(e){if(!e)return'';const adm=!espTeam()||TEAM.admin,L=(S.taches||[]).filter(t=>t.employeId===e.id).sort((a,b)=>(b.debut||b.dateRecue||'').localeCompare(a.debut||a.dateRecue||''));
  let h=adm?`<button class="btn block" style="margin-bottom:10px" onclick="formTache(null,'${e.id}')">＋ Confier une tâche</button>`:'';
  if(!L.length)return h+`<div class="card empty">Aucune tâche. Quand le gérant te confie un travail précis (couper un arbre, creuser un trou…), il apparaît ici avec son montant.</div>`;
  return h+L.map(t=>{const s=TST[t.statut]||TST.prevue;return `<div class="card"><div class="row between"><div><b>${esc(t.libelle)}</b> ${chip(s[0],s[1])} ${t.horsProjet?chip('hors projet',''):''}<div class="sm mute">${t.chantierId&&t.chantierId!=='bureau'?esc(lieuNom(t.chantierId))+' · ':''}${t.debut?'du '+dfr(t.debut):''}${t.finPrevue?' au '+dfr(t.finPrevue):''}</div></div><b>${F(num(t.montant))}</b></div>
    ${t.car?`<div class="sm" style="margin-top:6px;white-space:pre-wrap">${esc(t.car)}</div>`:''}${num(t.qte)>1||t.unite!=='forfait'?`<div class="sm mute">${N(num(t.qte||1),2)} ${esc(t.unite||'')} × ${F(num(t.pu))}</div>`:''}
    ${t.dateFaite?`<div class="sm mute">Déclarée terminée le ${dfr(t.dateFaite)}</div>`:''}${t.dateRecue?`<div class="sm mute">Réceptionnée le ${dfr(t.dateRecue)}${t.ficheId?' · payée sur la fiche de paie':''}</div>`:''}
    <div class="row" style="gap:6px;margin-top:8px">${adm?`<button class="btn sec small" onclick="formTache('${t.id}')">✏️ Modifier</button>${t.statut!=='recue'?`<button class="btn small" onclick="tacheRecue('${t.id}')">✅ Réceptionner</button>`:''}`:t.statut==='prevue'?`<button class="btn small" onclick="tacheFaite('${t.id}')">✅ J'ai terminé</button>`:''}</div></div>`}).join('')}
async function tacheFaite(id){const t=S.taches.find(x=>x.id===id);if(!t||!confirm(`Déclarer la tâche « ${t.libelle} » terminée ? Le gérant va la vérifier.`))return;
  await save('taches',{...t,statut:'faite',dateFaite:today()});const e=S.employes.find(x=>x.id===t.employeId);if(e)msgEmp('Tâches',e,`🛠 Tâche terminée : « ${t.libelle} » (${F(num(t.montant))}). À vérifier et réceptionner.`);toast('Tâche déclarée terminée')}
async function tacheRecue(id){const t=S.taches.find(x=>x.id===id);if(!t)return;await save('taches',{...t,statut:'recue',dateRecue:today()});const e=S.employes.find(x=>x.id===t.employeId);
  if(e)msgEmp('Tâches',e,`✅ Tâche réceptionnée : « ${t.libelle} ». ${F(num(t.montant))} seront ajoutés à ta prochaine fiche de paie.`);toast('Tâche réceptionnée : elle sera payée sur la prochaine fiche')}
function tacheNotif(id){setTimeout(()=>{const t=S.taches.find(x=>x.id===id),e=t&&S.employes.find(x=>x.id===t.employeId);if(!e)return;
  msgEmp('Tâches',e,`🛠 Nouvelle tâche confiée : « ${t.libelle} » · ${F(num(t.montant))}${t.debut?' · du '+dfr(t.debut):''}${t.finPrevue?' au '+dfr(t.finPrevue):''}${t.car?'\n'+t.car:''}\nRetrouve-la dans Mon espace › Tâches.`)},300)}
/* ---------- fiches de paie ---------- */
function espFiches(e){if(!e)return'';const L=S.fiches.filter(f=>f.employeId===e.id).sort((a,b)=>(b.debut||'').localeCompare(a.debut||''));
  if(!L.length)return `<div class="card empty">Aucune fiche de paie pour l'instant. Elle apparaît ici dès que le gérant valide ta paie.</div>`;
  return `<div class="card list">${L.map(f=>`<div class="it"><div class="main"><div class="t">${esc(f.numero||'Fiche de paie')} ${f.statut==='payee'?chip('payée','ok'):chip('à payer','warn')}</div><div class="s">Du ${dfr(f.debut)} au ${dfr(f.fin)}${f.datePaie?' · payée le '+dfr(f.datePaie):''}</div><div class="s">${f.hrs?N(f.hrs,1)+' h':''}${f.nbj?' · '+N(f.nbj,1)+' j':''}</div></div>
    <div class="amt">${F(num(f.net))}<button class="btn ghost small" onclick="dlLibre2(()=>pdfFiche('${f.id}'))">📄 PDF</button></div></div>`).join('')}</div>`}
/* ---------- revenus semaine par semaine ---------- */
function espRevenus(e){if(!e)return'';const F_=S.fiches.filter(f=>f.employeId===e.id),P=S.pointages.filter(p=>p.employeId===e.id&&p.fin);const sems=[...new Set([...P.map(p=>lundiDe(p.date)),lundiDe()])].sort().reverse().slice(0,16);
  let paye=0,att=0;const rows=sems.map(l=>{const fin=addDays(l,6),pts=P.filter(p=>p.date>=l&&p.date<=fin),min=sum(pts,dureeMin);let c={net:0};try{c=ficheCalc(e,l,fin)}catch(_){}
    const f=F_.find(x=>x.debut<=fin&&x.fin>=l),st=f?(f.statut==='payee'?['payé','ok']:['fiche à payer','warn']):['pas encore de fiche',''];
    if(f&&f.statut==='payee')paye+=num(c.net);else att+=num(c.net);
    return `<div class="it"><div class="main"><div class="t">Semaine du ${dfr(l)} ${chip(st[0],st[1])}</div><div class="s">${hTxt(min)} travaillées · ${pts.length} jour(s) pointé(s)${f&&f.datePaie?' · payée le '+dfr(f.datePaie):''}</div></div><div class="amt">${F(num(c.net))}</div></div>`}).join('');
  return `<div class="card"><div class="row between"><div><div class="sm mute">Déjà payé</div><b style="font-size:20px">${F(paye)}</b></div><div style="text-align:right"><div class="sm mute">En attente de paiement</div><b style="font-size:20px">${F(att)}</b></div></div>
    <div class="note" style="margin-top:8px">Montants calculés à partir de tes pointages (heures hors zone retirées). Le montant exact est celui de ta fiche de paie.</div></div><div class="card list">${rows}</div>`}
/* ---------- fournisseur ---------- */
const mesIv=()=>(TEAM.me||{}).interv||[];
const pasRelie=`<div class="card empty">Ton compte n'est pas encore relié à ta fiche fournisseur. Le gérant doit ouvrir Équipe & accès › Modifier › Enregistrer.</div>`;
function espDP(){const iv=mesIv(),f=iv[0];if(!f)return pasRelie;const D=S.dprix.filter(d=>(d.fourns||[]).some(x=>iv.includes(x))&&d.statut!=='annulee').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  if(!D.length)return `<div class="card empty">Aucune demande de prix pour l'instant. Elles arrivent ici dès que l'entreprise vous consulte.</div>`;
  return D.map(d=>{const r=(d.reponses||{})[f];return `<div class="card"><div class="row between"><div><b>${esc(d.numero)}</b> ${d.statut==='commandee'?chip('commandée','blue'):r?chip('réponse envoyée','ok'):chip('à remplir','warn')}<div class="sm mute">${dfr(d.date)} · ${(d.lignes||[]).length} article(s)${d.livDate?' · livraison souhaitée le '+dfr(d.livDate):''}</div></div></div>
    <div class="sm" style="margin:6px 0">${(d.lignes||[]).slice(0,6).map(l=>`${esc(l.designation)} · ${N(num(l.qte))} ${esc(l.unite||'')}`).join('<br>')}${(d.lignes||[]).length>6?'<br>…':''}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sec small" onclick="dlLibre2(()=>pdfDP('${d.id}'))">📄 Télécharger (PDF)</button>${d.statut!=='commandee'?`<button class="btn small" onclick="dpRepondre('${d.id}','${f}')">✏️ ${r?'Modifier mes prix':'Remplir mes prix'}</button><button class="btn sec small" onclick="dpFichier('${d.id}','${f}')">📷 Envoyer la demande remplie</button>`:''}</div>
    ${r&&(r.fichiers||[]).length&&typeof fichHtml==='function'?`<div style="margin-top:8px"><div class="sm mute">Fichiers envoyés :</div>${fichHtml(r.fichiers)}</div>`:''}</div>`}).join('')}
function espBons(){const iv=mesIv();if(!iv.length)return pasRelie;const B=S.bons.filter(b=>iv.includes(b.fournId)&&(b.statut||'emis')!=='annule').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  if(!B.length)return `<div class="card empty">Aucun bon de commande pour l'instant.</div>`;
  return B.map(b=>{const st=b.statut==='livre'?'✅ réceptionnée'+(b.recep&&b.recep.ecarts&&b.recep.ecarts.length?' avec écarts':''):b.fLiv?'🚚 livrée le '+dfr(b.fLiv.date)+', en attente de réception':b.fConf?'✅ confirmée · livraison le '+dfr(b.fConf.liv):'à confirmer';
    return `<div class="card"><div class="row between"><div><b>${esc(b.numero)}</b> · ${F(totL(b.lignes))}<div class="sm mute">${dfr(b.date)} · ${st}</div>${b.factureF?`<div class="sm">🧾 Facture ${F(b.factureF.montant)} · ${typeof payeTxt==='function'?payeTxt(b):''}</div>`:''}</div></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sec small" onclick="dlLibre2(()=>pdfBon('${b.id}'))">📄 Télécharger (PDF)</button>
      ${b.statut!=='livre'&&!b.fConf?`<button class="btn small" onclick="bcConfirmer('${b.id}')">✅ Confirmer la commande</button>`:''}${b.statut!=='livre'&&b.fConf&&!b.fLiv?`<button class="btn small" onclick="bcLivrer('${b.id}')">🚚 J'ai livré (photos)</button>`:''}
      <button class="btn ${b.factureF?'sec':''} small" onclick="bcFacture('${b.id}')">🧾 ${b.factureF?'Modifier ma facture':'Déposer ma facture'}</button></div></div>`}).join('')}
/* factures du fournisseur : déposées dès la réception du bon de commande, consultées par le gérant dans le bon */
function espFactures(){const iv=mesIv();if(!iv.length)return pasRelie;const B=S.bons.filter(b=>iv.includes(b.fournId)&&(b.statut||'emis')!=='annule').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const avec=B.filter(b=>b.factureF),sans=B.filter(b=>!b.factureF);
  let h=`<div class="note" style="margin-bottom:10px">Dès que vous avez établi la facture d'un bon de commande, déposez-la ici (photo ou PDF). Le gérant la reçoit dans le bon et la règle selon les conditions convenues.</div>`;
  if(sans.length)h+=`<div class="card"><h3 style="margin-top:0">À facturer</h3><div class="list">${sans.map(b=>`<div class="it"><div class="main"><div class="t">${esc(b.numero)}</div><div class="s">${dfr(b.date)} · ${F(totL(b.lignes))}</div></div><button class="btn small" onclick="bcFacture('${b.id}')">🧾 Déposer la facture</button></div>`).join('')}</div></div>`;
  h+=`<div class="card"><h3 style="margin-top:0">Factures envoyées</h3>${avec.length?avec.map(b=>{const ff=b.factureF;return `<div style="border-top:1px solid var(--line);padding:8px 0"><div class="row between"><div><b>${ff.numero?'N° '+esc(ff.numero):'Facture'}</b> · bon ${esc(b.numero)}<div class="sm mute">${dfr(ff.date)} · ${F(num(ff.montant))} · ${typeof payeTxt==='function'?payeTxt(b):''}</div></div><button class="btn ghost small" onclick="bcFacture('${b.id}')">✏️</button></div>${typeof fichHtml==='function'?fichHtml(ff.fichiers):''}</div>`}).join(''):'<div class="sm mute">Aucune facture envoyée pour l\'instant.</div>'}</div>`;
  return B.length?h:`<div class="card empty">Aucun bon de commande pour l'instant : vos factures se déposent à partir d'un bon reçu.</div>`}
function espDocs(){const iv=mesIv(),f=iv[0];if(!f)return pasRelie;const fh=L=>typeof fichHtml==='function'?fichHtml(L):'';let h='';
  S.dprix.filter(d=>((d.reponses||{})[f]||{}).fichiers&&d.reponses[f].fichiers.length).forEach(d=>h+=`<div class="card"><b>📨 Réponse à ${esc(d.numero)}</b><div class="sm mute">${dfr(d.reponses[f].date)}</div>${fh(d.reponses[f].fichiers)}</div>`);
  S.bons.filter(b=>iv.includes(b.fournId)).forEach(b=>{if(b.fLiv&&((b.fLiv.recu||[]).length||(b.fLiv.preuve||[]).length))h+=`<div class="card"><b>🚚 Livraison du bon ${esc(b.numero)}</b><div class="sm mute">${dfr(b.fLiv.date)}</div>${fh([...(b.fLiv.recu||[]),...(b.fLiv.preuve||[])])}</div>`;
    if(b.factureF&&(b.factureF.fichiers||[]).length)h+=`<div class="card"><b>🧾 Facture du bon ${esc(b.numero)}</b><div class="sm mute">${dfr(b.factureF.date)} · ${F(b.factureF.montant)}</div>${fh(b.factureF.fichiers)}</div>`});
  return h||`<div class="card empty">Les demandes de prix remplies, reçus de livraison et factures que vous envoyez apparaîtront ici.</div>`}
Object.assign(LVIEWS,{espace:[()=>ui.espEmp?'Feuille de temps et paie':espFour()?'Espace fournisseur':'Mon espace',viewEspace]});
const stE=document.createElement('style');stE.textContent=`.ftt{width:100%;border-collapse:collapse;font-size:13.5px}.ftt th,.ftt td{padding:8px 6px;border-top:1px solid var(--line);text-align:left;vertical-align:top}.ftt thead th{border-top:0;background:var(--bg);font-size:12px;color:var(--mute)}
.ftt tr.vide td{color:var(--mute)}.ftt tfoot td{background:var(--bg)}.ptd{color:var(--bad,#c0392b);font-size:11.5px}.esps button{flex:1 1 auto}`;document.head.appendChild(stE);
