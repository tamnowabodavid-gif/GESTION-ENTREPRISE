/* sol2.js — installation solaire, étape 5.6 :
   type d'installation (autonome, secours ENEO, hybride), protections complètes, transport selon la zone,
   entretien annuel en option, fiche de dimensionnement PDF, échéancier 60/30/10 aligné sur le contrat. */
const SOLMODES={auto:['Autonome (pas de réseau ENEO)','Batteries pour toute la consommation et les jours sans soleil.'],
  secours:['Secours (relais pendant les coupures ENEO)','Batteries pour la durée des coupures ; panneaux pour les recharger.'],
  hybride:['Hybride (réduire la facture ENEO)','Panneaux pour une part de la consommation ; batteries pour la soirée.']};
Object.assign(SOLDEF,{mode:'auto',coupH:6,part:70,zone:'dla',entretien:false,entPrix:60000});
const solSer=(c,Cwh)=>{if(c.li)return Math.max(1,Math.ceil(Cwh/c.bWh));const ser=c.V/12;return Math.max(ser,Math.ceil(Cwh/c.bWh/ser)*ser)};
{const sc=solCalc;solCalc=function(s){const c=sc(s),m=s.mode||'auto';c.mode=m;if(m==='auto')return c;
  if(m==='secours'){const Eo=c.E*Math.min(24,num(s.coupH)||6)/24;c.Cwh=Eo/(c.dod*0.9);c.Ppv=Eo*1.2/(c.psh*c.eta);c.Eo=Eo}
  else{const part=Math.min(100,num(s.part)||70)/100;c.Ppv=c.E*part/(c.psh*c.eta);c.Cwh=c.E*0.4/(c.dod*0.9);c.part=part}
  c.nPan=Math.max(1,Math.ceil(c.Ppv/c.panW));c.Pinst=c.nPan*c.panW;c.nBat=solSer(c,c.Cwh);c.Cinst=c.nBat*c.bWh;
  const Vstr=Math.max(c.V*2,40);c.Istr=c.Pinst/Vstr;c.Ipv=c.Pinst/Math.max(c.V,1)*1.25;c.spv=pickS([4,6,10,16],2*0.0225*c.Ldc*c.Istr/(0.03*Vstr));return c}}
/* écran : type d'installation, zone, entretien, fiche PDF */
{const ts=tSolaire;tSolaire=function(ch){let h=ts(ch);const s={...SOLDEF,...(ch.sol||{})},c=solCalc(s),id=ch.id,m=s.mode||'auto';
  const sel=`<label class="f" style="grid-column:1/-1"><span>Type d'installation</span><select onchange="solSet('${id}','mode',this.value)">${Object.entries(SOLMODES).map(([k,v])=>`<option value="${k}" ${m===k?'selected':''}>${v[0]}</option>`).join('')}</select><span class="sm mute">${SOLMODES[m][1]}</span></label>
    ${m==='secours'?`<label class="f"><span>Durée des coupures à couvrir (heures par jour)</span><input inputmode="decimal" value="${esc(s.coupH)}" onchange="solSet('${id}','coupH',this.value)"></label>`:''}
    ${m==='hybride'?`<label class="f"><span>Part de la consommation couverte par le soleil (%)</span><input inputmode="decimal" value="${esc(s.part)}" onchange="solSet('${id}','part',this.value)"></label>`:''}
    <label class="f"><span>Zone du chantier (transport)</span><select onchange="solSet('${id}','zone',this.value)">${ZONES.map(([k,l,p])=>`<option value="${k}" ${s.zone===k?'selected':''}>${l}${p?' (+'+p+' %)':''}</option>`).join('')}</select></label>
    <label class="f"><span>Entretien annuel proposé (FCFA / an)</span><input inputmode="decimal" value="${esc(s.entretien?s.entPrix:'')}" placeholder="vide = pas d'entretien" onchange="solSet('${id}','entretien',!!num(this.value));solSet('${id}','entPrix',num(this.value)||60000)"></label>`;
  h=h.replace('<h3>Lieu et choix techniques</h3><div class="grid2">','<h3>Lieu et choix techniques</h3><div class="grid2">'+sel);
  if(m!=='auto')h=h.replace(/<label class="f"><span>Jours d'autonomie sans soleil<\/span>[\s\S]*?<\/label>/,'');
  h=h.replace(`<button class="btn block" style="margin-top:10px" onclick="solDevis('${id}')">`,`<button class="btn sec block" style="margin-top:10px" onclick="pdfSolaire('${id}')">📄 Fiche de dimensionnement (PDF pour le client)</button><button class="btn block" style="margin-top:8px" onclick="solDevis('${id}')">`);
  if(m==='secours')h=h.replace(/🔋 Batteries : [^<]*/,`🔋 Batteries : ${FN(c.Eo)} Wh pendant ${N(num(s.coupH)||6)} h de coupure ÷ (${N(c.dod*100,0)} % × 90 %) = ${N(c.Cwh/1000,1)} kWh`).replace(/☀️ Panneaux : [^<]*/,`☀️ Panneaux : recharge des ${FN(c.Eo)} Wh + 20 % ÷ (${N(c.psh,1)} h × ${N(c.eta*100,0)} %) = ${FN(c.Ppv)} Wc`);
  if(m==='hybride')h=h.replace(/🔋 Batteries : [^<]*/,`🔋 Batteries : 40 % de ${FN(c.E)} Wh pour la soirée ÷ (${N(c.dod*100,0)} % × 90 %) = ${N(c.Cwh/1000,1)} kWh`).replace(/☀️ Panneaux : [^<]*/,`☀️ Panneaux : ${N(c.part*100,0)} % de ${FN(c.E)} Wh ÷ (${N(c.psh,1)} h × ${N(c.eta*100,0)} %) = ${FN(c.Ppv)} Wc`);
  return h}}
/* devis : protections, rack, transport, conditions et échéancier */
{const sd=solDevis;solDevis=async function(cid){await sd.apply(this,arguments);try{const ch=S.chantiers.find(c=>c.id===cid),s={...SOLDEF,...(ch.sol||{})},c=solCalc(s),d=S.devis.find(x=>x.id===ui.devisId);if(!d)return;
  const lots=JSON.parse(JSON.stringify(d.lots)),A=(ref,q,note)=>{const a=art(ref)||{};return{id:uid(),type:'mat',ref,designation:(a.nom||ref)+(note?' — '+note:''),unite:a.unite||'u',qte:q,pu:prixOf(ref)}},F=(t,u,q,pu)=>({id:uid(),type:'mat',ref:'',designation:t,unite:u,qte:q,pu});
  const cab=lots.find(l=>/Câblage/.test(l.nom));if(cab){cab.lignes.push(A('el-parafoudre',1,'côté maison (AC)'),A('el-d20',2,'départs de l\'onduleur'));if(c.nBat>1)cab.lignes.push(F('Support (rack) des batteries avec barres de liaison','pièce',1,35000))}
  const z=ZONES.find(x=>x[0]===s.zone);if(z&&z[2]>0){const t=totDevis({lots}),v=Math.round(t.mat*z[2]/100/100)*100;lots.push({id:uid(),nom:'Transport',lignes:[F(`Transport et approvisionnement du matériel – ${z[1]} (+${z[2]} %)`,'forfait',1,v)]})}
  const mode=SOLMODES[s.mode||'auto'][0];
  await save('devis',{...d,lots,acompte:60,objet:d.objet.replace('Installation solaire','Installation solaire '+(s.mode==='secours'?'de secours':s.mode==='hybride'?'hybride':'autonome')),
    conditions:`Type d'installation : ${mode}.\nDimensionnement : consommation ${FN(c.E)} Wh/jour, ensoleillement ${N(c.psh,1)} kWh/m²/jour${s.mode==='secours'?`, ${N(num(s.coupH)||6)} h de coupure couvertes`:s.mode==='hybride'?`, ${N(c.part*100,0)} % de la consommation couverte par le soleil`:`, ${num(s.aut)||1} jour(s) d'autonomie`}.\nGarantie de l'installation : 1 an. Garanties des fabricants transmises au client : panneaux 10 à 25 ans, onduleur 2 ans, batteries selon le fabricant.\n${s.entretien?`Entretien annuel proposé en option : ${FN(num(s.entPrix)||60000)} FCFA par an (nettoyage des panneaux, contrôle des batteries, des connexions et des protections).\n`:''}Paiement : 60 % à la commande, 30 % à la fin de la pose, 10 % à la mise en service et réception.`});
  render()}catch(e){console.error(e)}}}
/* fiche de dimensionnement pour le client */
async function pdfSolaire(cid){const ch=S.chantiers.find(c=>c.id===cid);if(!ch)return;if(!SIGN)lastGen=()=>pdfSolaire(cid);const s={...SOLDEF,...(ch.sol||{})},c=solCalc(s);
  const {doc,y:y0,col}=pdfBase('DIMENSIONNEMENT SOLAIRE',ch.nom||'',SOLMODES[s.mode||'auto'][0]);let y=y0+2;
  const yb=Math.max(box(doc,14,y,88,'Client',[ch.client||'',ch.lieu||''].filter(Boolean),col),box(doc,108,y,88,'Site',[SOLVILLES[s.ville||'douala'][0],`Ensoleillement : ${N(c.psh,1)} kWh/m²/jour`].filter(Boolean),col));y=yb+5;
  doc.autoTable({...tstyle(col),startY:y,head:[['Appareil','Puissance (W)','Nombre','Heures / jour','Énergie (Wh/jour)']],body:[...c.A.map(a=>[T(a.n),N(num(a.p)),N(num(a.q)),N(num(a.h)),FN(num(a.p)*num(a.q)*num(a.h))]),[{content:'TOTAL',colSpan:4,styles:{fontStyle:'bold',halign:'right'}},{content:FN(c.E)+' Wh',styles:{fontStyle:'bold'}}]],columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}}});y=doc.lastAutoTable.finalY+6;
  doc.autoTable({...tstyle(col),startY:y,head:[['Élément','Résultat']],body:[['Puissance appelée en même temps',`${FN(c.Pc)} W`],['Panneaux solaires',`${c.nPan} × ${c.panW} Wc = ${N(c.Pinst/1000,2)} kWc`],['Batteries',`${c.nBat} × ${T((art(c.bref)||{}).nom||c.bref)} = ${N(c.nBat*c.bWh/1000,1)} kWh`],['Onduleur',`${c.nOnd>1?c.nOnd+' × ':''}${T((art(c.ond[1])||{}).nom||'')}`],['Tension du système',`${c.V} V`],['Production moyenne attendue',`${N(c.Pinst*c.psh*c.eta/1000,1)} kWh par jour`],
    ['Couverture des besoins',s.mode==='hybride'?`environ ${N(c.part*100,0)} % de la consommation`:s.mode==='secours'?`${N(num(s.coupH)||6)} h de coupure ENEO par jour`:`100 % de la consommation, ${num(s.aut)||1} jour(s) d'autonomie`]],columnStyles:{0:{cellWidth:70}}});y=doc.lastAutoTable.finalY+6;
  doc.setFontSize(8.5);doc.setTextColor(90,95,105);doc.splitTextToSize(T('Calcul établi sur l\'ensoleillement du mois le moins favorable. La production réelle dépend de l\'orientation (plein sud, inclinaison 10 à 15°), de l\'absence d\'ombre et de la propreté des panneaux. Ajouter des appareils non prévus peut décharger les batteries plus vite et réduire leur durée de vie.'),182).forEach(l=>{doc.text(l,14,y);y+=4.2});doc.setTextColor(30,35,43);
  y+=6;signatures(doc,y,'Le client','L\'entreprise');await savePdf(doc,`Dimensionnement solaire - ${T(ch.nom||'')}.pdf`)}
