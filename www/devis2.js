/* devis2.js — assistant de devis clé en main : améliorations de l'étape 5.1
   marge (frais généraux et bénéfice), contrôle du prix au m², zone du chantier (transport), pavés autobloquants,
   choix rapides des portes, fenêtres et plafond. */
const ZONES=[['dla',"Douala ou Yaoundé",0],['ville',"Autre grande ville (Bafoussam, Garoua, Kribi, Limbé…)",5],['ouest',"Ouest, Nord-Ouest, Sud-Ouest (hors grandes villes)",8],['nord','Grand Nord, Est, Adamaoua',12],['rural','Zone rurale difficile d\'accès',15]];
const PORTES_INT=[['me-porte-iso','Isoplane (standard)'],['me-porte-massif','Bois massif (iroko / sapelli)']];
const FENETRES=[['me-fen-alu','Alu vitrée coulissante'],['me-fen-naco','Persiennes naco (lames de verre)'],['me-fen-metal','Métallique vitrée']];
const PLAFONDS=[['bo-cp5','Contreplaqué'],['to-lambris','Lambris PVC'],['to-staff','Staff'],['bo-lambris','Lambris bois']];
const dvCfg=()=>{const c=(S.config||{}).devisCle||{};return{marge:c.marge!=null?num(c.marge):10,mode:c.mode||'cache',min:num(c.min)||150000,max:num(c.max)||250000}};
const dvOpt=(L,v)=>L.map(([k,l])=>`<option value="${k}" ${k===v?'selected':''}>${l}</option>`).join('');
/* champs ajoutés aux étapes de l'assistant */
{const fa=formAssistant;formAssistant=function(){const r=fa.apply(this,arguments);setTimeout(()=>{try{const W=$('#wiz');if(!W)return;const st=n=>W.querySelector(`.wstep[data-s="${n}"]`),C=dvCfg();
  const s3=st(3);if(s3&&!W.querySelector('[name=mqPorte]'))s3.insertAdjacentHTML('beforeend',`<div class="subh" style="margin-top:12px">Menuiseries et plafond</div><div class="note" style="margin:-4px 0 8px">Appliqué à toute la maison. Le détail reste modifiable à l'étape 6.</div>
    <label class="f"><span class="lbl">Portes intérieures</span><select name="mqPorte" onchange="const x=document.querySelector('#wiz [name=d_porteInt]');if(x){x.value=this.value}">${dvOpt(PORTES_INT,'me-porte-iso')}</select></label>
    <label class="f"><span class="lbl">Fenêtres (séjour, chambres, cuisine)</span><select name="mqFen" onchange="const x=document.querySelector('#wiz [name=d_fenType]');if(x){x.value=this.value}">${dvOpt(FENETRES,'me-fen-alu')}</select></label>
    <label class="f"><span class="lbl">Plafond</span><select name="mqPlaf" onchange="const x=document.querySelector('#wiz [name=d_plaf]');if(x){x.value=this.value}">${dvOpt(PLAFONDS,'bo-cp5')}</select></label>`);
  const s4=st(4);if(s4&&!W.querySelector('[name=zone]'))s4.insertAdjacentHTML('beforeend',`<div class="subh" style="margin-top:12px">Accès et extérieur</div>
    <label class="f"><span class="lbl">Zone du chantier (transport des matériaux)</span><select name="zone">${ZONES.map(([k,l,p])=>`<option value="${k}">${l}${p?' : +'+p+' % des fournitures':''}</option>`).join('')}</select></label>
    <label class="f"><span class="lbl">Pavés autobloquants pour la cour (m², vide = aucun)</span><input name="paves" inputmode="decimal" placeholder="ex. 80"></label>`);
  const s7=st(WSTEPS);if(s7&&!W.querySelector('[name=marge]'))s7.insertAdjacentHTML('beforeend',`<div class="subh" style="margin-top:12px">Frais généraux et bénéfice</div>
    <div class="grid2"><label class="f"><span class="lbl">Pourcentage</span><input name="marge" inputmode="decimal" value="${C.marge}"></label>
    <label class="f"><span class="lbl">Affichage</span><select name="margeMode"><option value="cache" ${C.mode==='cache'?'selected':''}>Réparti dans les prix (invisible)</option><option value="ligne" ${C.mode==='ligne'?'selected':''}>Ligne visible sur le devis</option></select></label></div>
    <div class="note">Ta marge pour les frais de structure (bureau, transport, téléphone, assurance) et le bénéfice. « Réparti dans les prix » augmente chaque prix unitaire ; le client ne voit pas de ligne à part.</div>`)}catch(e){}},0);return r}}
/* la génération applique les choix, la zone, les pavés et la marge */
function dvApres(lots,p){const lotDe=re=>lots.find(x=>re.test(x.nom||'')),ln=(o)=>({id:uid(),ref:'',...o});
  const z=ZONES.find(x=>x[0]===p.zone);if(z&&z[2]>0){const t=totDevis({lots}),v=Math.round(t.matBase*z[2]/100/100)*100,L=lotDe(/^Installation de chantier/)||lots[0];
    if(L&&v>0)L.lignes.push(ln({type:'mat',designation:`Transport et approvisionnement des matériaux – ${z[1]} (+${z[2]} % des fournitures)`,unite:'forfait',qte:1,pu:v}))}
  const pv=0;if(pv>0){let L=lotDe(/^Aménagements extérieurs/);if(!L){L={id:uid(),nom:'Aménagements extérieurs',lignes:[],moBase:true};lots.push(L)}
    L.lignes.push(ln({type:'mat',designation:'Pavés autobloquants 6 cm (fourniture, +5 % de coupes)',unite:'m²',qte:Math.ceil(pv*1.05),pu:7000}),ln({type:'mat',designation:'Sable de pose et de jointoiement (0,05 m³/m²)',unite:'m³',qte:Math.ceil(pv*0.05*10)/10,pu:12000}),ln({type:'mat',designation:'Bordures de pavage',unite:'ml',qte:Math.ceil(Math.sqrt(pv)*4),pu:2500}),ln({type:'mo',designation:'Pose de pavés autobloquants (compactage, lit de sable, bordures)',unite:'m²',qte:pv,pu:2000}))}
  const m=num(p.marge);if(m>0){if(p.margeMode==='ligne'){const t=totDevis({lots});lots.push({id:uid(),nom:'Frais généraux et bénéfice',moBase:false,note:'Frais de structure de l\'entreprise, encadrement, assurances et bénéfice.',lignes:[ln({type:'mo',designation:`Frais généraux et bénéfice (${N(m)} %)`,unite:'forfait',qte:1,pu:Math.round(t.st*m/100/100)*100})]})}
    else lots.forEach(L=>L.lignes.forEach(x=>{if(x.pct==null&&num(x.pu)>0)x.pu=Math.round(num(x.pu)*(1+m/100)/5)*5}))}
  return lots}
{const gd=genDevis;genDevis=function(p){try{
    /* les choix rapides de l'étape 3 remplissent les mêmes réglages que l'étape 6 (si l'étape 6 n'a pas été changée) */
    if(p){[['mqPorte','d_porteInt','me-porte-iso'],['mqFen','d_fenType','me-fen-alu'],['mqPlaf','d_plaf','bo-cp5']].forEach(([a,b,def])=>{if(p[a]&&(!p[b]||p[b]==='auto'||p[b]===def))p[b]=p[a]})}
    const lots=gd.apply(this,arguments);return p&&p.L?dvApres(lots,p):lots}finally{}}}
/* contrôle avant de créer le devis : prix au m² comparé à la fourchette habituelle */
function dvRecap(o){try{const lots=genDevis(JSON.parse(JSON.stringify(o))),t=totDevis({lots,imprevus:5,remise:0,tva:false}),Sf=num(o.L)*num(o.l)*(num(o.etages)+1),pm=Sf?t.ht/Sf:0,C=dvCfg();
  const gc=lots.reduce((a,L)=>a+L.lignes.filter(x=>x.ref==='me-gardecorps').reduce((b,x)=>b+num(x.qte),0),0);
  const hors=pm&&(pm<C.min||pm>C.max);return{t,Sf,pm,hors,gc,C,n:lots.length}}catch(e){return null}}
{const wg=wizGo;wizGo=async function(d){if(d>0&&wizStep===WSTEPS&&!window.__dvOk){const o=wizRead(),r=dvRecap(o);
    if(r){const msg=`Contrôle avant de créer le devis :\n\n• Surface de plancher : ${N(r.Sf,0)} m²\n• Prix estimé (avec 5 % d'imprévus) : ${FN(r.t.ht)} FCFA\n• Soit ${FN(Math.round(r.pm))} FCFA par m²\n• Fourchette habituelle : ${FN(r.C.min)} à ${FN(r.C.max)} FCFA/m²${r.gc?`\n• Garde-corps comptés : ${N(r.gc)} ml`:''}${typeof murCtrlTxt==='function'?murCtrlTxt(o):''}${typeof fdCtrlTxt==='function'?fdCtrlTxt(o):''}\n\n${r.hors?(r.pm<r.C.min?'⚠️ Prix au m² ANORMALEMENT BAS : vérifie les dimensions, les prix du catalogue ou la main-d\'œuvre.':'⚠️ Prix au m² ANORMALEMENT HAUT : vérifie les dimensions, les quantités ou les options.')+'\n\n':''}Créer le devis ?`;
      if(!confirm(msg))return}
    window.__dvOk=true;try{return await wg.apply(this,arguments)}finally{window.__dvOk=false}}
  return wg.apply(this,arguments)}}
/* réglages : marge et fourchette du prix au m² (☰ › Règles de calcul) */
function formDevisCle(){const C=dvCfg();openForm({title:'Devis clé en main : marge et contrôle du prix',values:C,fields:[{k:'marge',label:'Frais généraux et bénéfice par défaut (%)',type:'number'},{k:'mode',label:'Affichage de la marge',type:'select',opts:[['cache','Répartie dans les prix (invisible)'],['ligne','Ligne visible sur le devis']]},
  {k:'min',label:'Prix normal minimum (FCFA par m² de plancher)',type:'number'},{k:'max',label:'Prix normal maximum (FCFA par m² de plancher)',type:'number'}],
  onSave:async o=>{await saveConfig({devisCle:{marge:num(o.marge),mode:o.mode,min:num(o.min),max:num(o.max)}});toast('Réglages des devis enregistrés')}})}
{const mi=menuItems;menuItems=function(){const T=mi();try{if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin){const g=T.find(x=>x[0]==='Outils');if(g)g[1].push({ic:'💹',l:'Marge et prix au m²',f:'formDevisCle()'})}}catch(e){}return T}}
