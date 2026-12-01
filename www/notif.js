/* notif.js — centre de notifications : la cloche 🔔 en haut, le panneau « Notifications », les alertes à l'écran,
   le son, la vibration et les notifications du téléphone / de l'ordinateur.
   Chaque utilisateur (gérant, chef de chantier, ouvrier, magasinier, fournisseur, client…) ne reçoit que ce qui le concerne,
   d'après ses droits. Les notifications sont calculées à partir des données : « à traiter » (reste tant que ce n'est pas réglé)
   ou « nouveau » (un évènement : message, facture reçue, commande confirmée…). */
const NF={known:null,hl:new Set(),t0:0,pop:[],last:[]};
const NFCAT={msg:['💬','Messages'],equipe:['📋','Rapports, demandes et pointage'],achats:['🛒','Commandes, livraisons et stock'],argent:['💰','Factures et paiements'],
  planning:['📅','Planning des travaux'],docs:['📐','Plans et documents'],perso:['🧑‍🔧','Mes tâches, ma paie, mes rappels'],loc:['🏬','Loyers des boutiques'],systeme:['💾','Sauvegardes']};
const nfUid=()=>typeof myUid==='function'?myUid():'moi';
const nfK=k=>'ge_nf_'+k+'_'+nfUid();
const nfGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(nfK(k)));return v==null?d:v}catch(e){return d}};
const nfSet=(k,v)=>{try{localStorage.setItem(nfK(k),JSON.stringify(v))}catch(e){}};
const nfCfg=()=>({son:true,vib:true,sys:true,...nfGet('cfg',{})});
const nfTeam=()=>typeof TEAM!=='undefined'&&TEAM.on;
const nfG=()=>!(typeof isTeamUser==='function'&&isTeamUser());
const nfD=(k,c='v')=>nfG()||(typeof droitDe==='function'&&droitDe(k).includes(c));
const nfMe=()=>(nfTeam()&&TEAM.me)||{};
const nfIv=()=>nfMe().interv||[];
const nfCh=cid=>((S.chantiers||[]).find(c=>c.id===cid)||{}).nom||(cid==='bureau'?'Bureau':'Chantier');
const nfT=v=>{if(!v)return 0;if(typeof v==='number')return v;const n=Date.parse(v);return isNaN(n)?0:n};
const nfTab=(cid,tab,x='')=>`ui.view='chantier';ui.cid='${cid}';ui.tab='${tab}';ui.devisId=null;ui.bonId=null;${x}window.scrollTo(0,0);render()`;
const nfEnc=s=>String(s||'').replace(/'/g,"\\'");
const nfEnCours=()=>(S.chantiers||[]).filter(c=>(c.statut||'prep')!=='fini');
/* ---------- les sources de notifications (chacune renvoie une liste) ---------- */
const NFGEN=[
/* messages non lus, une ligne par conversation */
()=>typeof convList!=='function'?[]:convList().filter(c=>c.nonlus>0&&c.last).map(c=>({id:'m:'+c.id+':'+c.last.ts,cat:'msg',ts:num(c.last.ts),ic:'💬',
  t:`${c.nom} · ${c.nonlus>1?c.nonlus+' nouveaux messages':'nouveau message'}`,x:(c.last.auteur?c.last.auteur+' : ':'')+String(c.last.texte||'').slice(0,140),go:`ouvrirConv('${c.id}')`,todo:1})),
/* rapports du jour */
()=>{const R=S.rapports||[],o=[];if(nfG())R.filter(r=>r.statut!=='valide').forEach(r=>o.push({id:'rap:'+r.id,cat:'equipe',todo:1,ts:nfT(r.maj)||nfT(r.ts)||nfT(r.date),ic:'📋',t:'Rapport du jour à valider',x:`${nfCh(r.chantierId)} · ${dfr(r.date)} · par ${r.auteur||'?'}${r.problemes?' · ⚠️ problème signalé':''}`,go:nfTab(r.chantierId,'rapj'),prio:r.problemes?1:0}));
  else R.filter(r=>r.statut==='valide'&&r.uid===nfUid()).forEach(r=>o.push({id:'rapv:'+r.id,cat:'equipe',ts:nfT(r.valideLe),ic:'✅',t:'Ton rapport a été validé',x:`${nfCh(r.chantierId)} · rapport du ${dfr(r.date)}`,go:nfTab(r.chantierId,'rapj')}));
  /* rappel au chef de chantier : rapport du jour pas encore envoyé (après 17 h) */
  if(!nfG()&&nfD('rapports','a')&&new Date().getHours()>=17)(nfMe().chantiers||[]).forEach(cid=>{const ch=(S.chantiers||[]).find(c=>c.id===cid);if(ch&&(ch.statut||'prep')==='cours'&&!R.some(r=>r.chantierId===cid&&r.date===today()))
    o.push({id:'rapm:'+cid+':'+today(),cat:'perso',todo:1,ts:Date.now(),ic:'⏰',t:'Rapport du jour à envoyer',x:`${ch.nom} : présents, travaux faits, problèmes et besoins`,go:nfTab(cid,'rapj')})});return o},
/* demandes de matériel */
()=>{const D=S.demandes||[],o=[];if(nfG())D.filter(d=>(d.statut||'attente')==='attente').forEach(d=>o.push({id:'dm:'+d.id,cat:'equipe',todo:1,prio:d.urgent?2:0,ts:nfT(d.ts),ic:d.urgent?'🚨':'🧾',t:(d.urgent?'URGENT · ':'')+'Demande de matériel à traiter',x:`${nfCh(d.chantierId)} · ${d.auteur||'?'} · ${(d.lignes||[]).map(l=>l.des).slice(0,4).join(', ')}`,go:nfTab(d.chantierId,'demandes')}));
  else{D.filter(d=>d.uid===nfUid()&&['valide','refuse','livre'].includes(d.statut)).forEach(d=>o.push({id:'dms:'+d.id+':'+d.statut,cat:'equipe',ic:{valide:'✅',refuse:'❌',livre:'📦'}[d.statut],t:'Ta demande de matériel est '+{valide:'validée',refuse:'refusée',livre:'livrée'}[d.statut],x:`${nfCh(d.chantierId)}${d.reponse?' · '+d.reponse:''}`,go:nfTab(d.chantierId,'demandes')}));
    if(nfMe().role==='magasinier')D.filter(d=>d.statut==='valide').forEach(d=>o.push({id:'dmv:'+d.id,cat:'achats',todo:1,ts:nfT(d.ts),ic:'📦',t:'Demande validée à servir',x:`${nfCh(d.chantierId)} · ${d.auteur||'?'}`,go:nfTab(d.chantierId,'demandes')}))}return o},
/* demandes de prix */
()=>{const o=[];(S.dprix||[]).forEach(dp=>{const R=dp.reponses||{};
  if(nfD('cmd'))Object.entries(R).forEach(([f,r])=>{const i=(S.intervenants||[]).find(x=>x.id===f);o.push({id:'dpr:'+dp.id+':'+f,cat:'achats',ts:nfT(r.ts)||nfT(r.date),ic:'📨',t:'Prix reçus d\'un fournisseur',x:`${i?i.nom:'Fournisseur'} · demande ${dp.numero||''} · ${nfCh(dp.chantierId)}`,go:nfTab(dp.chantierId,'commandes',`ui.dpId='${dp.id}';`)})});
  nfIv().filter(f=>(dp.fourns||[]).includes(f)&&!R[f]&&['envoyee','repondue'].includes(dp.statut)).forEach(f=>o.push({id:'dpf:'+dp.id,cat:'achats',todo:1,ts:nfT(dp.ts)||nfT(dp.date),ic:'📨',t:'Demande de prix à remplir',x:`Demande ${dp.numero||''} · ${(dp.lignes||[]).length} article(s)${dp.livDate?' · livraison souhaitée le '+dfr(dp.livDate):''}`,go:`dpRepondre('${dp.id}','${f}')`}))});return o},
/* bons de commande, livraisons, réceptions, factures des fournisseurs */
()=>{const o=[],iv=nfIv(),pay=b=>typeof bonPay==='function'?bonPay(b):{reste:0};(S.bons||[]).filter(b=>(b.statut||'emis')!=='annule').forEach(b=>{const go=nfTab(b.chantierId,'commandes',`ui.bonId='${b.id}';`);
  if(iv.includes(b.fournId)){const g4="go('home')";
    if(b.envoi&&!b.fConf&&b.statut!=='livre')o.push({id:'bcn:'+b.id,cat:'achats',todo:1,ts:nfT(b.envoi.ts)||nfT(b.envoi.date),ic:'🧾',t:'Nouveau bon de commande à confirmer',x:`${b.numero} · ${F(totL(b.lignes))}`,go:`bcConfirmer('${b.id}')`});
    if(b.fConf&&!b.fLiv&&b.statut!=='livre')o.push({id:'bcl:'+b.id,cat:'achats',todo:1,ts:nfT(b.fConf.ts),ic:'🚚',t:'Commande à livrer',x:`${b.numero} · livraison prévue le ${dfr(b.livraisonDate)}`,go:`bcLivrer('${b.id}')`,prio:b.livraisonDate&&b.livraisonDate<today()?1:0});
    if(b.recep)o.push({id:'bre:'+b.id,cat:'achats',ts:nfT(b.recep.ts),ic:(b.recep.ecarts||[]).length?'⚠️':'📦',t:'Réception de votre livraison',x:`${b.numero} · ${(b.recep.ecarts||[]).length?(b.recep.ecarts.length+' écart(s) : '+b.recep.ecarts[0]):'tout est conforme'}`,go:g4});
    if((b.fLiv||b.statut==='livre')&&!b.factureF)o.push({id:'bff:'+b.id,cat:'argent',todo:1,ts:nfT((b.recep||b.fLiv||{}).ts),ic:'🧾',t:'Facture à envoyer',x:`Bon ${b.numero} livré : envoyez votre facture pour être payé`,go:`bcFacture('${b.id}')`});
    if(b.factureF&&pay(b).reste<=0.5)o.push({id:'bpy:'+b.id,cat:'argent',ic:'💵',t:'Votre facture est payée',x:`Bon ${b.numero} · ${F(b.factureF.montant)}`,go:g4});return}
  if(nfD('cmd')&&b.fConf)o.push({id:'bcf:'+b.id,cat:'achats',ts:nfT(b.fConf.ts),ic:'✅',t:'Commande confirmée par le fournisseur',x:`${b.numero} · ${b.fournisseur||''} · livraison le ${dfr(b.fConf.liv)}`,go});
  if((nfD('stock')||nfD('cmd'))&&b.fLiv&&!b.recep&&b.statut!=='livre')o.push({id:'bliv:'+b.id,cat:'achats',todo:1,prio:1,ts:nfT(b.fLiv.ts),ic:'🚚',t:'Livraison arrivée : à réceptionner',x:`${nfCh(b.chantierId)} · ${b.fournisseur||''} · bon ${b.numero}`,go:`${go};setTimeout(()=>receptionner('${b.id}'),300)`});
  if(nfD('cmd')&&b.recep&&(b.recep.ecarts||[]).length)o.push({id:'bec:'+b.id,cat:'achats',ts:nfT(b.recep.ts),ic:'⚠️',t:`Réception avec ${b.recep.ecarts.length} écart(s)`,x:`${b.numero} · ${b.recep.ecarts[0]}`,go});
  if((nfD('cmd')||nfD('achats'))&&b.factureF){const p=pay(b);if(p.reste>0.5)o.push({id:'bfa:'+b.id,cat:'argent',todo:1,prio:p.late?1:0,ts:nfT(b.factureF.ts),ic:'🧾',t:(p.late?'En retard · ':'')+'Facture fournisseur reçue, à payer',x:`${b.fournisseur||''} · bon ${b.numero} · reste ${F(p.reste)}`,go})}});return o},
/* stock : ruptures et matériaux à commander (chantiers en cours) */
()=>{if(!nfD('stock')||typeof stockData!=='function')return[];const o=[];nfEnCours().filter(c=>(c.statut||'prep')==='cours').forEach(c=>{let A=[];try{A=stockData(c.id).filter(x=>x.alerte)}catch(e){}if(!A.length)return;
  const r=A.filter(x=>x.alerte==='rupture');o.push({id:'stk:'+c.id+':'+A.map(x=>x.nom).sort().join('|').slice(0,80),cat:'achats',todo:1,prio:r.length?1:0,ts:Date.now(),ic:r.length?'🚨':'📦',t:r.length?`Rupture de stock (${r.length})`:`${A.length} matériau(x) à commander`,x:`${c.nom} · ${A.slice(0,4).map(x=>x.nom).join(', ')}`,go:nfTab(c.id,'stock')})});return o},
/* planning : étapes en retard, étapes qui commencent aujourd'hui, étapes terminées (client) */
()=>{if(!nfD('etapes'))return[];const o=[],cl=nfMe().role==='client',t=today();(S.etapes||[]).forEach(e=>{const ch=(S.chantiers||[]).find(c=>c.id===e.chantierId);if(!ch||(ch.statut||'prep')==='fini')return;
  if(cl){if(e.statut==='fini')o.push({id:'etf:'+e.id,cat:'planning',ic:'🎉',t:'Étape terminée',x:`${ch.nom} · ${e.nom}`,go:nfTab(ch.id,'etapes')});return}
  if(!nfD('etapes','m'))return;if(e.statut!=='fini'&&e.finPrevue&&e.finPrevue<t)o.push({id:'etr:'+e.id,cat:'planning',todo:1,ts:nfT(e.finPrevue),ic:'⏰',t:'Étape en retard',x:`${ch.nom} · ${e.nom} · fin prévue le ${dfr(e.finPrevue)} (${e.statut==='cours'?num(e.avancement)+' % fait':'pas commencée'})`,go:nfTab(ch.id,'etapes')});
  else if((e.statut||'afaire')==='afaire'&&e.debutPrevu===t)o.push({id:'etd:'+e.id+':'+t,cat:'planning',ts:Date.now(),ic:'🚧',t:'Étape qui commence aujourd\'hui',x:`${ch.nom} · ${e.nom}`,go:nfTab(ch.id,'etapes')})});return o},
/* factures clients, reçus, devis envoyés au client */
()=>{const o=[],cl=nfMe().role==='client',t=today();if(typeof fTot!=='function')return o;
  (S.factures||[]).filter(f=>['facture','acompte'].includes(f.type||'facture')&&(f.statut||'brouillon')!=='brouillon').forEach(f=>{const reste=fTot(f).net-fEnc(f),go=nfG()?"ui.entTab='factures';go('ent')":nfTab(f.chantierId,'factures');
    if(cl&&reste>0.5)o.push({id:'fnew:'+f.id,cat:'argent',todo:1,ts:nfT(f.date),ic:'🧾',t:(f.echeance&&f.echeance<t?'En retard · ':'')+'Facture à régler',x:`${f.numero} · ${F(reste)}${f.echeance?' · échéance le '+dfr(f.echeance):''}`,go});
    else if(!cl&&nfD('factures')&&reste>0.5&&f.echeance&&f.echeance<t)o.push({id:'fret:'+f.id,cat:'argent',todo:1,prio:1,ts:nfT(f.echeance),ic:'⏰',t:'Facture client impayée',x:`${f.numero} · ${f.client||nfCh(f.chantierId)} · reste ${F(reste)} · échue le ${dfr(f.echeance)}`,go})});
  if(cl){(S.recus||[]).forEach(r=>o.push({id:'rc:'+r.id,cat:'argent',ts:nfT(r.date),ic:'💵',t:'Paiement enregistré',x:`${F(num(r.montant))} · ${dfr(r.date)}`,go:nfTab(r.chantierId,'recus')}));
    (S.devis||[]).filter(d=>d.statut==='envoye').forEach(d=>o.push({id:'dv:'+d.id,cat:'argent',todo:1,ts:nfT(d.date),ic:'💰',t:'Devis à consulter',x:`${d.numero||''} · ${nfCh(d.chantierId)}`,go:nfTab(d.chantierId,'devis')}))}return o},
/* équipe : pointages refusés, tâches, fiches de paie */
()=>{const o=[],me=nfMe(),eid=me.employeId,wk=Date.now()-7*864e5,emp=id=>((S.employes||[]).find(e=>e.id===id)||{}).nom||'Employé';
  if(nfD('equipe'))(S.ptrefus||[]).filter(p=>num(p.ts)>wk).forEach(p=>o.push({id:'ptr:'+p.id,cat:'equipe',ts:num(p.ts),ic:'📍',t:'Pointage refusé',x:`${emp(p.employeId)} · ${nfCh(p.chantierId)} · ${p.motif||'hors du lieu de travail'}`,go:"ui.rhTab='pointage';go('rh')"}));
  (S.taches||[]).forEach(t=>{if(nfG()&&t.statut==='faite')o.push({id:'tft:'+t.id,cat:'equipe',todo:1,ts:nfT(t.dateFaite),ic:'🛠',t:'Tâche terminée à réceptionner',x:`${emp(t.employeId)} · ${t.libelle} · ${F(num(t.montant))}`,go:`ui.espEmp='${t.employeId}';ui.espTab='taches';go('espace')`});
    if(eid&&t.employeId===eid){const g="ui.espTab='taches';ui.espEmp=null;go('espace')";if((t.statut||'prevue')==='prevue')o.push({id:'tnew:'+t.id,cat:'perso',todo:1,ts:nfT(t.cree)||nfT(t.date),ic:'🛠',t:'Nouvelle tâche confiée',x:`${t.libelle} · ${F(num(t.montant))}`,go:g});
      if(t.statut==='recue')o.push({id:'trc:'+t.id,cat:'perso',ts:nfT(t.dateRecue),ic:'✅',t:'Tâche réceptionnée',x:`${t.libelle} : ${F(num(t.montant))} sur ta prochaine paie`,go:g})}});
  (S.fiches||[]).forEach(f=>{if(nfG()&&f.statut==='a_payer')o.push({id:'fpa:'+f.id,cat:'argent',todo:1,ts:nfT(f.fin),ic:'💵',t:'Fiche de paie à payer',x:`${emp(f.employeId)} · ${F(num(f.net))} · du ${dfr(f.debut)} au ${dfr(f.fin)}`,go:"ui.rhTab='fiches';go('rh')"});
    if(eid&&f.employeId===eid){const g="ui.espTab='fiches';ui.espEmp=null;go('espace')";if(f.statut==='payee')o.push({id:'fpp:'+f.id,cat:'perso',ts:nfT(f.datePaie),ic:'💵',t:'Ta paie est payée',x:`${F(num(f.net))} · ${f.modePaie||''}`,go:g});else if(f.envoi)o.push({id:'fpe:'+f.id+':'+num(f.envoi.n),cat:'perso',ts:num(f.envoi.ts),ic:'📄',t:'Nouvelle fiche de paie',x:`Du ${dfr(f.debut)} au ${dfr(f.fin)} · ${F(num(f.net))}`,go:g})}});
  /* rappel à l'ouvrier : pointage du matin (après 8 h) et du soir (après 18 h) */
  if(eid&&typeof ptActif==='function'&&ptActif(me)&&new Date().getDay()!==0){const h=new Date().getHours(),P=(S.pointages||[]).filter(p=>p.employeId===eid&&p.date===today());
    if(h>=8&&h<17&&!P.length)o.push({id:'ptm:'+today(),cat:'perso',todo:1,ts:Date.now(),ic:'⏱️',t:'Tu n\'as pas encore pointé ce matin',x:'Pointe ton arrivée sur le chantier',go:"go('home')"});
    if(h>=18&&P.some(p=>!p.fin))o.push({id:'pts:'+today(),cat:'perso',todo:1,ts:Date.now(),ic:'⏱️',t:'Pointe ta fin de journée',x:'Ta journée est encore ouverte',go:"go('home')"})}return o},
/* plans et documents soumis (architecte, ingénieur, sous-traitant) */
()=>{const o=[],iv=nfIv();(S.livrables||[]).forEach(l=>{if(nfG()&&l.statut==='soumis')o.push({id:'lv:'+l.id,cat:'docs',todo:1,ts:num(l.ts),ic:'📐',t:'Document à valider',x:`${l.titre||'Document'} · ${l.auteurNom||''} · ${nfCh(l.chantierId)}`,go:nfTab(l.chantierId,'etudes')});
  if(!nfG()&&(l.uid===nfUid()||iv.includes(l.auteurId))&&['valide','corriger'].includes(l.statut))o.push({id:'lvs:'+l.id+':'+l.statut,cat:'docs',ic:l.statut==='valide'?'✅':'↩️',t:l.statut==='valide'?'Ton document est validé':'Corrections demandées',x:`${l.titre||''}${l.retour?' · '+l.retour:''}`,go:nfTab(l.chantierId,'etudes')})});return o},
/* loyers des boutiques (gérant) */
()=>{if(nfTeam()||typeof loyerEtat!=='function')return[];const o=[];(S.baux||[]).filter(b=>(b.statut||'actif')==='actif').forEach(b=>{const e=loyerEtat(b);
  if(e.retard>=1)o.push({id:'loy:'+b.id+':'+e.retard,cat:'loc',todo:1,prio:1,ts:Date.now(),ic:'🏬',t:'Loyer en retard',x:`${b.bien||'Boutique'} · ${b.locNom||b.locataire||''} · ${e.t}`,go:`ui.bid='${b.id}';go('bail')`});
  else if(e.c==='warn')o.push({id:'loyw:'+b.id+':'+ym(today()),cat:'loc',todo:1,ts:Date.now(),ic:'🏬',t:'Loyer du mois à encaisser',x:`${b.bien||'Boutique'} · ${e.t}`,go:`ui.bid='${b.id}';go('bail')`})});return o},
/* sauvegarde (version sans équipe) */
()=>{if(nfTeam()||mode==='db')return[];const l=num(lsG('cp_lastBackup','0'));if(Date.now()-l<7*864e5)return[];
  return[{id:'bk:'+Math.floor(Date.now()/(7*864e5)),cat:'systeme',todo:1,ts:Date.now(),ic:'💾',t:'Pense à sauvegarder tes données',x:l?'Dernière sauvegarde le '+new Date(l).toLocaleDateString('fr-FR'):'Aucune sauvegarde faite sur cet appareil',go:'exportData()'}]}];
/* ---------- calcul de la liste ---------- */
function nfListe(){if(typeof mode!=='undefined'&&mode==='loading')return[];const cfg=nfCfg(),off=cfg.off||{},cache=nfGet('cache',{}),fs=nfGet('fs',{}),now=Date.now(),seen=new Set();let L=[];
  NFGEN.forEach(g=>{try{(g()||[]).forEach(n=>{if(!n||seen.has(n.id)||off[n.cat])return;seen.add(n.id);L.push(n)})}catch(e){console.warn('notif',e)}});
  let ch=false;L.forEach(n=>{if(!fs[n.id]){fs[n.id]=n.ts||now;ch=true}if(!n.ts)n.ts=fs[n.id]});
  /* un évènement (pas « à traiter ») reste 30 jours */
  L=L.filter(n=>n.todo||now-n.ts<30*864e5);const ef=nfGet('eff',{});L=L.filter(n=>!ef[n.id]);
  Object.keys(fs).forEach(k=>{if(!seen.has(k)&&now-fs[k]>60*864e5){delete fs[k];ch=true}});if(ch)nfSet('fs',fs);
  const vu=nfGet('vu',{});L.forEach(n=>n.nouv=!vu[n.id]);
  return L.sort((a,b)=>(b.prio||0)-(a.prio||0)||b.ts-a.ts)}
const nfNb=L=>(L||nfListe()).filter(n=>n.nouv).length;
function nfVu(ids){const v=nfGet('vu',{}),now=Date.now();ids.forEach(i=>v[i]=now);Object.keys(v).forEach(k=>{if(now-v[k]>90*864e5)delete v[k]});nfSet('vu',v)}
/* ---------- panneau ---------- */
function viewNotifs(){const L=nfListe(),todo=L.filter(n=>n.todo),ev=L.filter(n=>!n.todo);NF.hl=new Set(L.filter(n=>n.nouv).map(n=>n.id));setTimeout(()=>{nfVu(L.map(n=>n.id));nfBadge()},400);
  const ago=ts=>{const s=(Date.now()-ts)/1000;return s<60?"à l'instant":s<3600?`il y a ${Math.floor(s/60)} min`:s<86400?`il y a ${Math.floor(s/3600)} h`:s<7*86400?`il y a ${Math.floor(s/86400)} j`:new Date(ts).toLocaleDateString('fr-FR')};
  const it=n=>`<div class="nfi click${NF.hl.has(n.id)?' nv':''}${n.prio?' pr':''}" onclick="nfOuvrir('${nfEnc(n.id)}')"><span class="nfic">${n.ic}</span><div class="nft"><b>${esc(n.t)}</b><div class="sm">${esc(n.x||'')}</div><small class="mute">${ago(n.ts)}</small></div>${n.todo?'':`<button class="btn ghost small" title="Effacer" onclick="event.stopPropagation();nfEffacer('${nfEnc(n.id)}')">✕</button>`}</div>`;
  const perm=nfSysEtat();
  return `<div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap"><button class="btn sec small" onclick="nfReglages()">⚙️ Réglages des notifications</button>${ev.length?`<button class="btn ghost small" onclick="nfToutEffacer()">Effacer les évènements lus</button>`:''}</div>
  ${perm==='ask'?`<div class="note" style="margin-bottom:10px">📲 Autorise les notifications pour être prévenu même quand l'application est en arrière-plan. <button class="btn small" onclick="nfSysDemander()">Autoriser</button></div>`:''}
  ${!L.length?`<div class="card" style="text-align:center;padding:30px 14px"><div style="font-size:38px">🔔</div><b>Rien à signaler</b><div class="sm mute">Les messages, factures, demandes, livraisons et rappels apparaîtront ici.</div></div>`:''}
  ${todo.length?`<div class="secth">À traiter · ${todo.length}</div><div class="card" style="padding:4px 10px">${todo.map(it).join('')}</div>`:''}
  ${ev.length?`<div class="secth">Récents</div><div class="card" style="padding:4px 10px">${ev.map(it).join('')}</div>`:''}`}
function nfOuvrir(id){const n=NF.last.find(x=>x.id===id)||nfListe().find(x=>x.id===id);nfVu([id]);nfPopFermer();if(!n)return go('notifs');try{(new Function(n.go))()}catch(e){go('home')}setTimeout(nfBadge,300)}
function nfEffacer(id){const e=nfGet('eff',{});e[id]=Date.now();nfSet('eff',e);render()}
function nfToutEffacer(){const e=nfGet('eff',{}),now=Date.now();nfListe().filter(n=>!n.todo).forEach(n=>e[n.id]=now);Object.keys(e).forEach(k=>{if(now-e[k]>60*864e5)delete e[k]});nfSet('eff',e);render()}
function nfReglages(){const c=nfCfg(),off=c.off||{},ON=[['1','Oui'],['0','Non']],V={son:c.son?'1':'0',vib:c.vib?'1':'0',sys:c.sys?'1':'0'};
  const cats=Object.entries(NFCAT).filter(([k])=>!(nfTeam()&&!TEAM.admin&&['loc','systeme'].includes(k))&&!(!nfTeam()&&k==='perso'));cats.forEach(([k])=>V['c_'+k]=off[k]?'0':'1');
  openForm({title:'🔔 Réglages des notifications',values:V,fields:[{type:'html',html:'<div class="sm mute" style="margin-bottom:6px">Choisis ce qui doit te prévenir. Ces réglages sont propres à cet appareil.</div>'},
    ...cats.map(([k,[ic,l]])=>({k:'c_'+k,label:ic+' '+l,type:'select',opts:ON})),{k:'son',label:'🔊 Son',type:'select',opts:ON},{k:'vib',label:'📳 Vibration',type:'select',opts:ON},
    {k:'sys',label:'📲 Notifications du téléphone / de l\'ordinateur',type:'select',opts:ON},{type:'html',html:`<button type="button" class="btn sec small" onclick="nfSysDemander()">Autoriser les notifications sur cet appareil</button> <button type="button" class="btn ghost small" onclick="nfTest()">Essayer</button>`}],submit:'Enregistrer',
    onSave:o=>{const off={};cats.forEach(([k])=>{if(o['c_'+k]==='0')off[k]=1});nfSet('cfg',{son:o.son==='1',vib:o.vib==='1',sys:o.sys==='1',off});toast('Réglages enregistrés');render()}})}
/* ---------- son, vibration, notifications du système ---------- */
function nfSon(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=nfSon.c||(nfSon.c=new A());[0,0.16].forEach((d,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=i?1180:880;g.gain.setValueAtTime(0.0001,c.currentTime+d);g.gain.exponentialRampToValueAtTime(0.25,c.currentTime+d+0.02);g.gain.exponentialRampToValueAtTime(0.0001,c.currentTime+d+0.14);o.connect(g);g.connect(c.destination);o.start(c.currentTime+d);o.stop(c.currentTime+d+0.16)})}catch(e){}}
const nfLN=()=>typeof capP==='function'&&capP('LocalNotifications');
function nfSysEtat(){if(nfLN())return nfGet('lnOk',false)?'ok':'ask';if(!('Notification' in window))return'none';return Notification.permission==='granted'?'ok':Notification.permission==='denied'?'denied':'ask'}
async function nfSysDemander(){try{if(nfLN()){const r=await nfLN().requestPermissions();nfSet('lnOk',r&&r.display==='granted');toast(r&&r.display==='granted'?'Notifications autorisées':'Notifications refusées : change-le dans les réglages du téléphone.')}
  else if('Notification' in window){const r=await Notification.requestPermission();toast(r==='granted'?'Notifications autorisées':'Notifications refusées par le navigateur.')}else toast('Cet appareil n\'affiche les notifications que dans l\'application.')}catch(e){toast('Autorisation impossible ici.')}if(ui.view==='notifs')render()}
let nfLnId=1;function nfSys(n,force){const c=nfCfg();if(!c.sys&&!force)return;try{
  if(nfLN()){nfLN().schedule({notifications:[{id:(nfLnId++%100000)+1,title:n.t,body:n.x||'',extra:{nid:n.id}}]}).catch(()=>{});return}
  if('Notification' in window&&Notification.permission==='granted'&&(force||document.hidden||!document.hasFocus())){const w=new Notification(n.t,{body:n.x||'',tag:n.id,icon:'icon.png'});w.onclick=()=>{try{window.focus()}catch(e){}nfOuvrir(n.id);w.close()}}}catch(e){}}
function nfTest(){nfAlerter([{id:'test:'+Date.now(),ic:'🔔',t:'Essai de notification',x:'Les notifications fonctionnent sur cet appareil.',go:"go('notifs')"}],true)}
/* ---------- bandeau à l'écran ---------- */
function nfPopFermer(){const r=$('#nfPop');if(r)r.innerHTML=''}
function nfAlerter(N,force){if(!N.length)return;const c=nfCfg(),r=$('#nfPop');
  const show=N.length>3?[{id:'',ic:'🔔',t:`${N.length} nouvelles notifications`,x:N.slice(0,3).map(n=>n.t).join(' · ')}]:N;
  if(r){r.innerHTML=show.map(n=>`<div class="nfpop" onclick="${n.id?`nfOuvrir('${nfEnc(n.id)}')`:"nfPopFermer();go('notifs')"}"><span class="nfic">${n.ic}</span><div class="nft"><b>${esc(n.t)}</b><div class="sm">${esc(n.x||'')}</div></div><button class="nfx" onclick="event.stopPropagation();nfPopFermer()">✕</button></div>`).join('');clearTimeout(NF.pt);NF.pt=setTimeout(nfPopFermer,7000)}
  if(c.son)nfSon();if(c.vib&&navigator.vibrate)try{navigator.vibrate([120,60,120])}catch(e){}
  N.slice(0,3).forEach(n=>nfSys(n,force))}
/* ---------- cloche, badge et détection des nouveautés ---------- */
function nfBadge(L){const b=$('#btnNotif');if(!b)return;const n=nfNb(L);b.querySelector('.nfb').textContent=n>99?'99+':n||'';b.classList.toggle('on',n>0);
  try{if(navigator.setAppBadge)n?navigator.setAppBadge(n):navigator.clearAppBadge()}catch(e){}}
function nfCloche(){if($('#btnNotif'))return;const s=$('#btnSettings');if(!s)return;s.insertAdjacentHTML('beforebegin','<button class="iconbtn" id="btnNotif" title="Notifications" aria-label="Notifications" onclick="go(\'notifs\')">🔔<span class="nfb"></span></button>');
  if(!$('#nfPop'))document.body.insertAdjacentHTML('beforeend','<div id="nfPop"></div>')}
function nfVerifier(){if(typeof mode==='undefined'||mode==='loading')return;nfCloche();const L=nfListe();NF.last=L;nfBadge(L);
  if(!NF.t0)NF.t0=Date.now();
  /* tout premier lancement : les anciens évènements ne sonnent pas */
  if(!nfGet('init',0)){nfVu(L.filter(n=>!n.todo).map(n=>n.id));nfSet('init',Date.now());NF.known=new Set(L.map(n=>n.id));nfBadge();return}
  if(Date.now()-NF.t0<4000)return; /* on laisse arriver les données */
  if(!NF.known){NF.known=new Set(L.map(n=>n.id));const nv=L.filter(n=>n.nouv);if(nv.length&&ui.view!=='notifs')nfAlerter(nv.length>1?[{id:'',ic:'🔔',t:`${nv.length} notifications en attente`,x:nv.slice(0,3).map(n=>n.t).join(' · ')}]:nv);return}
  const nv=L.filter(n=>n.nouv&&!NF.known.has(n.id)&&!(ui.view==='conv'&&n.cat==='msg'&&n.go.includes(ui.conv||'§')));L.forEach(n=>NF.known.add(n.id));
  if(nv.length&&ui.view!=='notifs')nfAlerter(nv)}
{const rdN=render;render=function(){const r=rdN.apply(this,arguments);clearTimeout(NF.rt);NF.rt=setTimeout(nfVerifier,350);return r}}
setInterval(nfVerifier,60000); /* rappels à l'heure (rapport du soir, pointage) */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(nfVerifier,800)});
Object.assign(LVIEWS,{notifs:['Notifications',viewNotifs]});
{const mi=menuItems;menuItems=function(){const T=mi(),n=nfNb(NF.last);T.splice(1,0,['',[{ic:'🔔',l:'Notifications'+(n?` (${n})`:''),f:"go('notifs')",on:ui.view==='notifs'}]]);return T}}
try{const ln=nfLN();if(ln&&ln.addListener)ln.addListener('localNotificationActionPerformed',e=>{const id=e&&e.notification&&e.notification.extra&&e.notification.extra.nid;if(id)setTimeout(()=>nfOuvrir(id),500)})}catch(e){}
document.head.insertAdjacentHTML('beforeend',`<style>
#btnNotif{position:relative}#btnNotif .nfb{position:absolute;top:-2px;right:-4px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#e5383b;color:#fff;font-size:10.5px;font-weight:700;line-height:17px;text-align:center;display:none}
#btnNotif.on .nfb{display:block}
.nfi{display:flex;gap:10px;align-items:flex-start;padding:10px 2px;border-bottom:1px solid rgba(0,0,0,.07)}.nfi:last-child{border-bottom:0}
.nfi.nv{background:rgba(37,99,235,.07);border-radius:8px;padding-left:6px}.nfi.nv b::before{content:'● ';color:#2563eb}.nfi.pr .nfic{filter:drop-shadow(0 0 2px #e5383b)}
.nfic{font-size:22px;line-height:1.1;width:28px;text-align:center;flex:none}.nft{flex:1;min-width:0}.nft .sm{overflow-wrap:anywhere}
#nfPop{position:fixed;left:8px;right:8px;top:calc(60px + env(safe-area-inset-top));z-index:9998;display:flex;flex-direction:column;gap:6px;pointer-events:none;max-width:520px;margin:0 auto}
.nfpop{pointer-events:auto;display:flex;gap:10px;align-items:flex-start;background:var(--card,#fff);color:inherit;border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.22);border-left:4px solid #2563eb;animation:nfIn .25s ease-out;cursor:pointer}
.nfx{background:none;border:0;font-size:15px;opacity:.6;cursor:pointer}@keyframes nfIn{from{transform:translateY(-14px);opacity:0}to{transform:none;opacity:1}}
</style>`);
