/* contrat3.js — contrat de prestation de services, en 3 versions choisies selon le projet :
   A. études (plans d'architecture, structure, estimation)   B. travaux ponctuels   C. installation solaire ou électrique.
   Le chantier clé en main garde son contrat de construction. */
const ctKind=cid=>{const ch=typeof cid==='string'?S.chantiers.find(c=>c.id===cid):cid;if(!ch)return'cle';const t=typ(ch),b=typeof brOf==='function'?brOf(ch):'';
  if(['plans','structure','devis'].includes(t))return'etudes';if(b==='solaire'||b==='elec')return'install';if(t==='travaux')return'travaux';return'cle'};
const CTK={etudes:{t:'CONTRAT DE PRESTATION DE SERVICES',s:'Mission d\'études et de conception',l:'Contrat de prestation (études)',
    ech:[['À la signature du contrat (commande)',40],['À la remise de l\'avant-projet',40],['À la remise des plans définitifs',20]]},
  travaux:{t:'CONTRAT DE PRESTATION DE SERVICES',s:'Travaux ponctuels',l:'Contrat de prestation (travaux)',ech:[['À la signature du contrat (acompte)',50],['À la fin des travaux (solde)',50]]},
  install:{t:'CONTRAT DE PRESTATION DE SERVICES',s:'Fourniture et installation',l:'Contrat de prestation (installation)',
    ech:[['À la commande (achat du matériel)',60],['À la fin de la pose',30],['À la mise en service et réception',10]]}};
const LIVR3={plans:"Plans d'architecture : plan de masse et de situation, plans de chaque niveau, plan de toiture, coupes, façades, vues 3D ; remis en PDF et en 3 exemplaires papier.",
  structure:"Étude de structure : notes de calcul (BAEL), plans de coffrage et de ferraillage des fondations, poteaux, poutres, chaînages et dalles, nomenclature des aciers ; remis en PDF et en 3 exemplaires papier.",
  devis:"Estimation : avant-métré et devis quantitatif et estimatif détaillé par lot ; remis en PDF."};
const GAR_FAB="Panneaux solaires : garantie produit et de rendement du fabricant ; batteries, onduleurs et régulateurs : garantie du fabricant ; câbles et protections : garantie du fabricant. Les certificats de garantie sont remis au Client à la réception.";
/* l'onglet Contrat pour les prestations (il manquait) */
{const tfC3=tabsFor;tabsFor=function(t,ch){const o=tfC3(t,ch);if(!o||o.contrat||!['plans','structure','devis','travaux'].includes(t))return o;const n={};Object.keys(o).forEach(k=>{n[k]=o[k];if(k==='devis')n.contrat='Contrat'});if(!n.contrat)n.contrat='Contrat';return n}}
/* écran du contrat : texte d'introduction selon la version */
{const tc=tContrat;tContrat=function(ch){let h=tc(ch);const k=ctKind(ch);if(k==='cle')return h;
  h=h.replace(/<div class="banner">[\s\S]*?<\/div>/,`<div class="banner">${CTK[k].l} établi selon le droit camerounais et l'Acte uniforme OHADA. Fais-le relire par un avocat ou un notaire avant de le signer pour un montant important.</div>`);
  return h.replace("Délai d'exécution</span><b>"+num((contratOf(ch.id)||{}).delai)+" mois",`Délai d'exécution</span><b>${num((contratOf(ch.id)||{}).delai)} ${(contratOf(ch.id)||{}).delaiU==='semaines'?'semaines':(contratOf(ch.id)||{}).delaiU==='jours'?'jours':'mois'}`)}}
/* formulaire : mêmes bases, puis les champs propres à chaque version */
{const fc=formContrat;formContrat=function(){const k=ctKind(ui.cid);if(k==='cle')return fc.apply(this,arguments);
  const ch=S.chantiers.find(c=>c.id===ui.cid),ct=contratOf(ui.cid),dv=byC('devis',ui.cid),mk=marche(ui.cid),E=ent(),t=typ(ch);
  const v=ct||{numero:nextNum('contrats','CT'),date:today(),lieu:(String(E.ville||ch.lieu||'Douala').split(/[–,-]/)[0]).trim(),moNom:ch.client||'',moQualite:'particulier',moAdresse:ch.clientAdresse||'',moTel:ch.clientTel||'',
    terrainLieu:ch.lieu||'',ouvrage:(mk&&mk.d.objet)||ch.nom||'',devisId:mk?mk.d.id:'',prixFerme:true,miseDemeure:15,suspension:15,juridiction:(String(E.ville||'Douala').split(/[–,-]/)[0]).trim(),litige:'tribunaux',statut:'brouillon',
    delai:k==='etudes'?4:k==='install'?3:2,delaiU:'semaines',debut:'',revisions:2,livrables:LIVR3[t]||'',remiseApres:true,fournitures:'ent',garantie:12,garFab:GAR_FAB,entretien:false,entretienPrix:'',puissance:'',penalite:0,plafond:5,
    echeancier:CTK[k].ech.map(([l,p])=>({l,p}))};
  const F=[{k:'numero',label:'Numéro du contrat'},{k:'date',label:'Date du contrat',type:'date'},{k:'lieu',label:'Fait à'},
    {type:'html',html:'<div class="subh">Client</div>'},
    {k:'moNom',label:'Nom et prénoms / raison sociale',req:true},{k:'moQualite',label:'Agit en qualité de',type:'select',opts:[['particulier','Particulier'],['societe','Représentant d\'une société'],['mandataire','Mandataire']]},
    {k:'moRep',label:'Si société ou mandataire : nom du représentant et qualité'},{k:'moCni',label:'N° de CNI / passeport'},{k:'moCniDate',label:'Délivrée le',type:'date'},{k:'moCniLieu',label:'Délivrée à'},
    {k:'moAdresse',label:'Adresse / domicile'},{k:'moTel',label:'Téléphone',type:'tel'},{k:'moEmail',label:'E-mail'},
    {type:'html',html:`<div class="subh">${k==='etudes'?'Mission':k==='install'?'Installation':'Travaux'}</div>`},
    {k:'ouvrage',label:k==='etudes'?'Objet de la mission (projet étudié)':k==='install'?'Installation (puissance, usage, équipements)':'Description précise des travaux',type:'textarea'},
    {k:'terrainLieu',label:'Lieu (ville, quartier)'},...(k==='etudes'?[{k:'tf',label:'Titre foncier n° (si connu)'}]:[]),
    ...(k==='etudes'?[{k:'livrables',label:'Livrables remis au client',type:'textarea'},{k:'revisions',label:'Nombre de révisions incluses',type:'number'},{k:'remiseApres',label:'Plans définitifs remis seulement après paiement complet',type:'checkbox'}]:[]),
    ...(k==='travaux'?[{k:'fournitures',label:'Matériaux fournis par',type:'select',opts:[['ent','L\'entreprise (inclus au prix)'],['client','Le client'],['mixte','Les deux (voir devis)']]},{k:'garantie',label:'Garantie des travaux (mois)',type:'number'}]:[]),
    ...(k==='install'?[{k:'puissance',label:'Puissance / caractéristiques (ex. 3 kWc, batteries 10 kWh, onduleur 5 kVA)'},{k:'garantie',label:'Garantie de l\'installation (mois)',type:'number'},{k:'garFab',label:'Garanties des fabricants transmises au client',type:'textarea'},
      {k:'entretien',label:'Contrat d\'entretien en option',type:'checkbox'},{k:'entretienPrix',label:'Prix de l\'entretien (FCFA par an)',type:'number'}]:[]),
    {type:'html',html:'<div class="subh">Prix et délais</div>'},
    {k:'devisId',label:k==='etudes'?'Devis d\'honoraires de référence':'Devis de référence (prix)',type:'select',opts:[['','—'],...dv.map(d=>[d.id,d.numero+' – '+FN(totDevis(d).ttc)+' FCFA ('+STAT_DEV[d.statut||'brouillon']+')'])]},
    {k:'prixFerme',label:'Prix forfaitaire, ferme et non révisable',type:'checkbox'},{k:'delai',label:'Délai d\'exécution',type:'number'},{k:'delaiU',label:'Unité du délai',type:'select',opts:[['jours','jours'],['semaines','semaines'],['mois','mois']]},
    {k:'debut',label:'Date de démarrage',type:'date'},{k:'penalite',label:'Pénalité de retard (pour mille du prix par jour, 0 = aucune)',type:'number'},{k:'plafond',label:'Plafond des pénalités (% du prix)',type:'number'},
    {type:'html',html:`<div class="f"><span class="lbl">Échéancier de paiement (en % du prix)</span><div id="ech">${v.echeancier.map(echRow).join('')}</div><div class="row between"><button type="button" class="btn sec small" onclick="document.getElementById('ech').insertAdjacentHTML('beforeend',echRow());echTot()">+ Tranche</button><span class="sm" id="echT"></span></div></div>`},
    {k:'suspension',label:'Suspension possible après impayé de (jours après mise en demeure)',type:'number'},{k:'miseDemeure',label:'Délai de résiliation après mise en demeure (jours)',type:'number'},
    {type:'html',html:'<div class="subh">Litiges et divers</div>'},
    {k:'litige',label:'Règlement des litiges (après tentative amiable)',type:'select',opts:[['tribunaux','Tribunaux compétents'],['ohada','Arbitrage OHADA (CCJA)']]},{k:'juridiction',label:'Ville des tribunaux compétents'},
    {k:'clauses',label:'Clauses particulières',type:'textarea'},
    {type:'html',html:'<div class="subh">Signature</div>'},{k:'statut',label:'Statut',type:'select',opts:[['brouillon','Brouillon (à signer)'],['signe','Signé par les deux parties']]},{k:'dateSignature',label:'Date de signature',type:'date'},
    {type:'html',html:photoWidget('contrat',ct&&ct.scans,'Contrat signé (photo ou PDF)')}];
  openForm({title:(ct?'Modifier : ':'Préparer : ')+CTK[k].l.toLowerCase(),values:v,submit:'Enregistrer le contrat',fields:F,
    collect:f=>({echeancier:[...f.querySelectorAll('#ech .ecr')].map(r=>({l:r.querySelector('[data-e=l]').value.trim(),p:num(r.querySelector('[data-e=p]').value)})).filter(x=>x.l||x.p)}),
    onSave:async o=>{const s=sum(o.echeancier,x=>x.p);if(Math.abs(s-100)>0.01)toast(`Attention : l'échéancier fait ${N(s)} % au lieu de 100 %.`);
      await save('contrats',{...(ct||{}),...o,kind:k,scans:PW.contrat,chantierId:ui.cid});toast('Contrat enregistré')}});
  setTimeout(()=>{echTot();const f=$('#frm');f&&f.addEventListener('input',echTot)},30)}}
/* PDF */
{const pc=pdfContrat;pdfContrat=async function(cid,signe){const k=ctKind(cid);if(k==='cle')return pc.apply(this,arguments);
  const ct=contratOf(cid);if(!ct){toast('Prépare d\'abord le contrat.');return}
  if(signe)return signerEtCacheter(()=>pdfContrat(cid));if(!SIGN)lastGen=()=>pdfContrat(cid);
  const ch=S.chantiers.find(c=>c.id===cid)||{},E=ent(),pr=contratPrix(ct),TT=pr?pr.t:null,P=TT?TT.ttc:0,ech=echeancier(ct),t=typ(ch);
  const ville=ct.juridiction||'Douala',ff=s=>FN(s),du=`${num(ct.delai)||'[ ]'} ${ct.delaiU||'semaines'}`,gm=num(ct.garantie)||12,gtxt=gm%12===0?(gm/12===1?'un (1) an':(gm/12)+' ans'):gm+' mois';
  const {doc,y:y0,col}=pdfBase(CTK[k].t,'N° '+ct.numero,CTK[k].s);let y=y0;
  const W=182,T_=s=>T(s),par=(s,o={})=>{doc.setFont('helvetica',o.b?'bold':o.i?'italic':'normal');doc.setFontSize(o.s||9.5);const L=doc.splitTextToSize(T_(s),o.w||W);L.forEach(l=>{y=ensure(doc,y,6);doc.text(l,o.x||14,y);y+=o.lh||4.6});y+=o.after??2.5};
  const art=(n,s)=>{y=ensure(doc,y,14);y+=2;doc.setFillColor(245,240,232);doc.rect(14,y-4.2,W,6.4,'F');doc.setTextColor(...col);par(`ARTICLE ${n} - ${s.toUpperCase()}`,{b:true,s:9.5,after:2});doc.setTextColor(30,35,43)};
  par('ENTRE LES SOUSSIGNÉS :',{b:true,after:2});
  par(`${E.nom||'[Raison sociale]'}${E.forme?', '+E.forme:''}${E.capital?' au capital de '+E.capital+' FCFA':''}, ${E.rccm?'immatriculée au RCCM sous le n° '+E.rccm+', ':''}${E.niu?'NIU '+E.niu+', ':''}dont le siège est situé à ${[E.adresse,E.ville].filter(Boolean).join(', ')||'[adresse]'}${E.tel?', tél. '+E.tel:''}, représentée par ${E.signataire||'[nom du gérant]'}, en sa qualité de ${E.qualite||'Gérant'}, dûment habilité(e) à cet effet,`);
  par('ci-après dénommée « le Prestataire », d\'une part,',{i:true});par('ET',{b:true});
  const qual={particulier:'agissant en son nom personnel',societe:'agissant pour le compte de la société qu\'il représente'+(ct.moRep?' ('+ct.moRep+')':''),mandataire:'agissant en qualité de mandataire'+(ct.moRep?' ('+ct.moRep+')':'')}[ct.moQualite||'particulier'];
  par(`${ct.moNom||'[Nom du client]'}${ct.moCni?', titulaire de la CNI / du passeport n° '+ct.moCni+(ct.moCniDate?' délivré(e) le '+dfr(ct.moCniDate):'')+(ct.moCniLieu?' à '+ct.moCniLieu:''):''}, demeurant à ${ct.moAdresse||'[adresse]'}${ct.moTel?', tél. '+ct.moTel:''}${ct.moEmail?', e-mail '+ct.moEmail:''}, ${qual},`);
  par('ci-après dénommé « le Client », d\'autre part,',{i:true});par('Ensemble dénommés « les Parties ».',{i:true,after:4});
  par('IL A ÉTÉ CONVENU ET ARRÊTÉ CE QUI SUIT :',{b:true,after:3});
  let n=1;const lieu=ct.terrainLieu||ch.lieu||'[lieu]';
  art(n++,'Objet du contrat');
  if(k==='etudes')par(`Le Client confie au Prestataire, qui l'accepte, une mission d'études et de conception portant sur : ${ct.ouvrage||'[projet]'}, sur le terrain situé à ${lieu}${ct.tf?', objet du titre foncier n° '+ct.tf:''}. Le Prestataire est tenu d'une obligation de moyens : il met en œuvre son savoir-faire et les règles de l'art pour réaliser la mission.`);
  else if(k==='install')par(`Le Client confie au Prestataire, qui l'accepte, la fourniture, l'installation et la mise en service de l'installation suivante : ${ct.ouvrage||'[description]'}${ct.puissance?' ('+ct.puissance+')':''}, à ${lieu}. La prestation comprend la fourniture du matériel décrit au devis, la pose, le raccordement, les essais, la mise en service et la formation du Client à l'utilisation.`);
  else par(`Le Client confie au Prestataire, qui l'accepte, l'exécution des travaux suivants : ${ct.ouvrage||'[description]'}, à ${lieu}. ${ct.fournitures==='client'?'Les matériaux sont fournis par le Client ; le Prestataire fournit la main-d\'œuvre et l\'outillage.':ct.fournitures==='mixte'?'Les matériaux sont fournis par chacune des Parties comme précisé au devis de référence.':'Le Prestataire fournit les matériaux, la main-d\'œuvre et l\'outillage.'}`);
  art(n++,'Documents contractuels');
  par(`Le présent contrat est constitué, par ordre de priorité : 1) le présent contrat et ses éventuels avenants ; 2) le devis ${pr?'n° '+pr.d.numero+' du '+dfr(pr.d.date):'de référence'}${k==='install'?' ; 3) les fiches techniques du matériel':''}.`);
  if(k==='etudes'){art(n++,'Livrables et révisions');
    par(ct.livrables||LIVR3[t]||'Les documents décrits au devis d\'honoraires.');
    par(`Le prix comprend ${num(ct.revisions)||2} série(s) de modifications demandées par le Client sur l'avant-projet. Au-delà, ou en cas de changement important du programme (surface, nombre de niveaux, implantation), les modifications font l'objet d'un avenant chiffré.`);
    par('Le Client fournit au démarrage les informations nécessaires : programme souhaité, titre foncier ou attestation, plan de bornage ou levé topographique, et, pour la structure, les plans d\'architecture validés. Le délai court à partir de la remise de ces éléments.');
    par('Le dossier de permis de construire doit être signé par un architecte inscrit à l\'Ordre National des Architectes du Cameroun (ONAC) ; lorsque le Prestataire n\'en dispose pas en interne, il le fait viser par un architecte inscrit, dont les frais sont précisés au devis.')}
  art(n++,'Prix');
  if(TT)par(`Le prix de la prestation est fixé à ${ff(P)} FCFA ${pr.d.tva?'TTC (TVA de '+N(num(pr.d.tauxTVA)||19.25)+' % incluse)':'(montant net)'}, soit en toutes lettres : ${lettres(P)} francs CFA.`);else par('Le prix est celui du devis de référence annexé au présent contrat.');
  par(ct.prixFerme?'Ce prix est forfaitaire, ferme et non révisable, sauf modification de la prestation à la demande du Client.':'Ce prix pourra être révisé d\'un commun accord écrit en cas de variation officielle des prix du matériel ou des matériaux.');
  art(n++,'Modalités de paiement');
  par('Le prix est payé selon l\'échéancier ci-dessous. Chaque paiement donne lieu à la remise d\'un reçu par le Prestataire.');
  if(TT){y=ensure(doc,y,30);doc.autoTable({...tstyle(col),startY:y,head:[['N°','Étape de paiement','%','Montant (FCFA)']],body:[...ech.map((x,i)=>[i+1,T_(x.l),N(num(x.p))+' %',ff(x.m)]),[{content:'TOTAL',colSpan:2,styles:{fontStyle:'bold',halign:'right'}},N(sum(ech,x=>num(x.p)))+' %',{content:ff(sum(ech,x=>x.m)),styles:{fontStyle:'bold'}}]],columnStyles:{0:{cellWidth:10},2:{cellWidth:18,halign:'right'},3:{cellWidth:34,halign:'right'}}});y=doc.lastAutoTable.finalY+5}
  par(`Les paiements sont effectués en francs CFA${E.banque?', par versement sur : '+E.banque:''}, ou en espèces contre reçu. En cas de retard de paiement de plus de ${num(ct.suspension)||15} jours après une mise en demeure écrite restée sans effet, le Prestataire peut suspendre la prestation ; le délai est alors prolongé d'autant.`);
  if(k==='etudes'&&ct.remiseApres!==false)par('Les plans et documents définitifs (fichiers et exemplaires signés) sont remis au Client après le paiement complet du prix. Jusque-là, le Client peut consulter les documents mais ne peut pas les utiliser pour déposer un dossier ou construire.');
  if(k==='install')par('Le matériel reste la propriété du Prestataire jusqu\'au paiement complet du prix (clause de réserve de propriété). Les risques de perte ou de détérioration passent au Client à la livraison sur le site.');
  art(n++,'Délai d\'exécution');
  par(`La prestation est exécutée dans un délai de ${du}${ct.debut?' à compter du '+dfr(ct.debut):' à compter du paiement de la première tranche'+(k==='etudes'?' et de la remise des informations par le Client':'')}. Ce délai est prolongé en cas de force majeure, de retard de paiement, de retard du Client à fournir les informations ou l'accès au site, ou de modifications demandées par le Client.`);
  if(num(ct.penalite))par(`Sauf cause de prolongation ci-dessus, tout retard imputable au Prestataire donne lieu à une pénalité de ${N(num(ct.penalite))} pour mille du prix par jour calendaire de retard, plafonnée à ${N(num(ct.plafond)||5)} % du prix.`);
  art(n++,'Obligations du Prestataire');
  par(k==='etudes'?'Le Prestataire s\'engage à : réaliser les études conformément aux règles de l\'art, aux normes en vigueur et aux règles d\'urbanisme applicables ; informer le Client de l\'avancement et le conseiller sur les choix techniques et leur coût ; respecter le programme validé par le Client.'
    :k==='install'?'Le Prestataire s\'engage à : fournir un matériel neuf, conforme au devis et aux fiches techniques ; réaliser l\'installation selon les règles de l\'art et la norme NF C 15-100 ; poser les protections nécessaires (disjoncteurs, parafoudre, mise à la terre) ; procéder aux essais et à la mise en service en présence du Client ; former le Client à l\'utilisation et à l\'entretien courant ; remettre les notices et certificats de garantie.'
    :'Le Prestataire s\'engage à : exécuter les travaux selon les règles de l\'art et le devis ; employer un personnel qualifié ; assurer la sécurité de son personnel ; nettoyer le site et évacuer ses déchets en fin de travaux.');
  art(n++,'Obligations du Client');
  par(k==='etudes'?'Le Client s\'engage à : fournir les informations et documents nécessaires dans les délais ; valider ou commenter chaque étape (avant-projet, plans définitifs) dans un délai de quinze (15) jours, faute de quoi l\'étape est réputée validée ; payer le prix aux échéances convenues.'
    :'Le Client s\'engage à : donner accès au site aux heures convenues ; garantir qu\'il est autorisé à y faire réaliser les travaux ; '+(k==='install'?'disposer d\'un emplacement adapté et ventilé pour les batteries et l\'onduleur ; ne pas modifier l\'installation ni y raccorder des appareils non prévus sans l\'accord du Prestataire ; ':'')+'payer le prix aux échéances convenues.');
  art(n++,'Modifications');par('Toute modification ou prestation supplémentaire demandée par le Client fait l\'objet d\'un avenant écrit, chiffré et signé par les deux Parties avant exécution, précisant son incidence sur le prix et le délai.');
  if(k!=='etudes'){art(n++,'Réception');
    par(k==='install'?'À la fin des travaux, les Parties procèdent ensemble aux essais et à la mise en service, constatées par un procès-verbal de réception avec ou sans réserves. Le Prestataire lève les réserves dans un délai de quinze (15) jours. L\'utilisation de l\'installation par le Client vaut réception sans réserve.':'À la fin des travaux, les Parties constatent ensemble leur achèvement par un procès-verbal de réception, avec ou sans réserves. Le Prestataire lève les réserves dans un délai de quinze (15) jours. L\'utilisation de l\'ouvrage par le Client vaut réception sans réserve.')}
  art(n++,k==='etudes'?'Responsabilité':'Garanties');
  if(k==='etudes')par('La responsabilité du Prestataire est limitée à la mission confiée. Il n\'est pas responsable de l\'exécution des travaux réalisés par des tiers, ni des conséquences d\'une modification des plans faite sans son accord, ni d\'informations inexactes fournies par le Client (limites du terrain, nature du sol, etc.). Une étude géotechnique est recommandée pour toute construction à étage.');
  else if(k==='install'){par(`Le Prestataire garantit l'installation (pose, raccordements, fonctionnement) pendant ${gtxt} à compter de la réception : il répare ou remplace à ses frais les éléments défectueux du fait de la pose.`);
    par(ct.garFab||GAR_FAB);
    par('Sont exclus des garanties : les dommages dus aux surtensions et coupures du réseau électrique (ENEO), à la foudre en l\'absence de parafoudre refusé par le Client, à une mauvaise utilisation, à une surcharge (ajout d\'appareils non prévus), à une intervention d\'un tiers, au vol, à l\'eau ou au manque d\'entretien.')}
  else par(`Le Prestataire garantit pendant ${gtxt} à compter de la réception la reprise des malfaçons des travaux qu'il a réalisés, hors usure normale et mauvais usage.${ct.fournitures==='client'?' La qualité des matériaux fournis par le Client n\'est pas garantie par le Prestataire.':''}`);
  if(k==='install'&&ct.entretien){art(n++,'Entretien');par(`Le Prestataire propose un contrat d'entretien annuel${num(ct.entretienPrix)?' au prix de '+ff(num(ct.entretienPrix))+' FCFA par an':''} : nettoyage des panneaux, contrôle des batteries, des connexions et des protections, et rapport de visite. Il fait l'objet d'un accord séparé.`)}
  art(n++,'Propriété intellectuelle et confidentialité');
  par(k==='etudes'?'Les plans, études et notes de calcul sont des œuvres du Prestataire, qui en conserve les droits d\'auteur. Après paiement complet, le Client est autorisé à les utiliser pour construire une seule fois l\'ouvrage étudié, sur le terrain désigné. Toute reproduction, modification ou réutilisation pour un autre terrain ou un autre ouvrage est interdite sans l\'accord écrit du Prestataire. Chaque Partie garde confidentielles les informations de l\'autre.':'Les documents techniques établis par le Prestataire restent sa propriété. Chaque Partie garde confidentielles les informations techniques, financières et personnelles de l\'autre Partie.');
  art(n++,'Sous-traitance');par('Le Prestataire peut confier une partie de la prestation à des sous-traitants qualifiés ; il reste seul responsable envers le Client de l\'ensemble de la prestation.');
  art(n++,'Résiliation');par(`En cas de manquement grave de l'une des Parties, l'autre peut résilier le contrat ${num(ct.miseDemeure)||15} jours après une mise en demeure écrite restée sans effet. ${k==='etudes'?'Les études réalisées jusqu\'à la résiliation sont payées au Prestataire au prorata de leur avancement.':'Les travaux réalisés et le matériel livré jusqu\'à la résiliation sont payés au Prestataire.'} Ces dispositions s'appliquent sans préjudice des dommages et intérêts éventuels.`);
  art(n++,'Force majeure');par('Aucune Partie n\'est responsable d\'un manquement causé par un événement de force majeure (imprévisible, irrésistible et extérieur). Si l\'empêchement dure plus de deux (2) mois, chaque Partie peut résilier le contrat sans indemnité, après paiement des prestations réalisées.');
  art(n++,'Règlement des litiges');par(`Les Parties s'efforcent de régler à l'amiable tout différend dans un délai de trente (30) jours à compter de sa notification écrite. À défaut, ${ct.litige==='ohada'?'le différend est tranché par voie d\'arbitrage selon le Règlement d\'arbitrage de la Cour Commune de Justice et d\'Arbitrage (CCJA) de l\'OHADA.':'le différend est porté devant les juridictions compétentes de '+ville+'.'} Le présent contrat est régi par le droit camerounais et par l'Acte uniforme OHADA relatif au droit commercial général.`);
  if(ct.clauses){art(n++,'Clauses particulières');par(ct.clauses)}
  art(n++,'Dispositions finales');par('Le présent contrat prend effet à sa signature. Les échanges par l\'application, par e-mail ou par WhatsApp valent notification écrite entre les Parties. Il est établi en deux (2) exemplaires originaux, un pour chaque Partie.');
  y+=2;par(`Fait à ${ct.lieu||ville}, le ${ct.dateSignature?dfr(ct.dateSignature):ct.date?dfr(ct.date):'..................'}`,{b:true,after:4});
  par('Signatures précédées de la mention manuscrite « Lu et approuvé ».',{i:true,s:8.5,after:3});
  signatures(doc,y,'Le Client',`Pour le Prestataire, ${E.signataire||'le Gérant'}`);
  const np=doc.getNumberOfPages();for(let i=1;i<=np;i++){doc.setPage(i);doc.setFontSize(7.5);doc.setTextColor(110,115,125);const x0=56;doc.text('Paraphes -  Prestataire :',x0,281);let xx=x0+doc.getTextWidth('Paraphes -  Prestataire :')+2;
    if(SIGN&&S.sig){try{const p=doc.getImageProperties(S.sig),hh=6,ww=Math.min(20,hh*p.width/p.height);doc.addImage(S.sig,'PNG',xx,276,ww,hh)}catch(e){}}
    doc.setDrawColor(190,184,174);doc.line(xx,281.5,xx+22,281.5);xx+=28;doc.text('Client :',xx,281);xx+=doc.getTextWidth('Client :')+2;doc.line(xx,281.5,xx+22,281.5);doc.setTextColor(30,35,43)}
  await savePdf(doc,`Contrat ${ct.numero} - ${T(ch.nom||'')}.pdf`)}}
