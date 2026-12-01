/* presta2.js — tarifs des prestations (écran de réglage) et 8 ouvrages courants en plus pour les travaux ponctuels :
   réfection de toiture, peinture, points de plomberie, points électriques, pose de portes et fenêtres,
   mur de clôture avec portail, démolition, étanchéité de terrasse. */
function formTarifs(){const T=tarifP();openForm({title:'Tarifs des prestations',values:T,fields:[
  {type:'html',html:'<div class="note">Valeurs proposées à chaque nouveau projet de plans, de structure ou de devis. Tu peux toujours les changer projet par projet.</div>'},
  {k:'planM2',label:'Plans d\'architecture (FCFA par m² de plancher)',type:'number'},{k:'structM2',label:'Étude de structure (FCFA par m² de plancher)',type:'number'},
  {k:'vue3d',label:'Une vue 3D (FCFA)',type:'number'},{k:'visite',label:'Une visite de chantier ou de contrôle (FCFA)',type:'number'},{k:'implant',label:'Plan d\'implantation (FCFA)',type:'number'},
  {k:'devisM2',label:'Devis estimatif (FCFA par m² de plancher)',type:'number'},{k:'devisMin',label:'Devis estimatif : minimum (FCFA)',type:'number'},
  {k:'escalier',label:'Étude d\'escalier (FCFA)',type:'number'},{k:'piscine',label:'Étude de piscine (FCFA)',type:'number'},{type:'html',html:'<div class="subh">Travaux à la tâche (valeurs de départ des devis)</div>'},{k:'fouSem',label:'Fouille d\'une semelle (FCFA l\'unité)',type:'number'},{k:'fouRig',label:'Fouille en rigole (FCFA le mètre)',type:'number'},{k:'impMl',label:'Implantation (FCFA le mètre de ceinture)',type:'number'}],
  onSave:async o=>{const t={};Object.keys(TARIF_DEF).forEach(k=>t[k]=num(o[k]));await saveConfig({tarifs:t});toast('Tarifs enregistrés')}})}
{const mi=menuItems;menuItems=function(){const T=mi();try{if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin){const g=T.find(x=>x[0]==='Outils');if(g)g[1].push({ic:'🏷️',l:'Tarifs des prestations',f:'formTarifs()'})}}catch(e){}return T}}

/* ---------- 8 ouvrages en plus ---------- */
const TOLES_O=[['to-bac4','Bac alu 4/10e'],['to-bac5','Bac alu 5/10e'],['to-bac6','Bac alu 6/10e'],['to-bacgalva','Bac acier prélaqué'],['to-tuile','Alu aspect tuile']];
const PORTES_O=[['me-porte-iso','Isoplane'],['me-porte-massif','Bois massif'],['me-porte-metal','Métallique (entrée)'],['me-porte-service','Métallique (service)']];
const FEN_O=[['me-fen-alu','Alu vitrée'],['me-fen-naco','Naco'],['me-fen-metal','Métallique vitrée']];
const OUI=[['1','Oui'],['0','Non']];
Object.assign(OUV,{
  toiture:{ic:'🏠',nom:'Réfection de toiture (tôles)',f:[['S','Surface de toiture (m²)','80'],['tole','Tôle','to-bac5',TOLES_O],['fa','Faîtière et rives (m)','12'],['ch','Chevrons à remplacer (nombre)','0'],['iso','Isolant sous tôle','1',OUI],['dep','Dépose de l\'ancienne toiture','1',OUI]]},
  peinture:{ic:'🎨',nom:'Peinture',f:[['S','Surface à peindre (m²)','100'],['ty','Type','int',[['int','Intérieur'],['ext','Façade extérieure'],['hum','Pièces humides (satinée)']]],['c','Nombre de couches','2'],['lis','Enduit de lissage','0',OUI]]},
  plomberie:{ic:'🚿',nom:'Plomberie (points d\'eau)',f:[['wc','WC (nombre)','1'],['lav','Lavabos','1'],['dou','Douches','1'],['ev','Éviers','1'],['lm','Longueur moyenne de tuyau par point (m)','8'],['app','Fournir les appareils sanitaires','1',OUI]]},
  electricite:{ic:'💡',nom:'Électricité (points)',f:[['pl','Points lumineux','6'],['pr','Prises','8'],['sp','Prises spécialisées (clim, chauffe-eau)','1'],['tab','Tableau électrique neuf','1',OUI]]},
  menuiserie:{ic:'🚪',nom:'Pose de portes et fenêtres',f:[['np','Portes (nombre)','3'],['pt','Type de porte','me-porte-iso',PORTES_O],['nf','Fenêtres (nombre)','4'],['Lf','Largeur d\'une fenêtre (m)','1.2'],['Hf','Hauteur d\'une fenêtre (m)','1.2'],['ft','Type de fenêtre','me-fen-alu',FEN_O],['gr','Grilles de protection','1',OUI],['fo','Fournir les menuiseries','1',OUI]]},
  cloture:{ic:'🧱',nom:'Mur de clôture avec portail',f:[['ml','Longueur de la clôture (m)','40'],['H','Hauteur (m)','2'],['pp','Parpaings','pp-15c',PPS],['pw','Largeur du portail (m, 0 = sans)','3'],['end','Enduit des deux faces','0',OUI]]},
  demolition:{ic:'🔨',nom:'Démolition',f:[['ty','Ouvrage à démolir','mur',[['mur','Mur en parpaings'],['dalle','Dalle ou dallage béton'],['carr','Carrelage']]],['S','Surface (m²)','20'],['ep','Épaisseur (cm)','15'],['ev','Évacuation des gravats','1',OUI]]},
  etancheite:{ic:'💧',nom:'Étanchéité de terrasse',f:[['S','Surface de la terrasse (m²)','50'],['rel','Relevés en périphérie (m)','30'],['sys','Système','mem',[['mem','Membrane bitumineuse SBS'],['liq','Étanchéité liquide (SEL)']]]]}});
Object.assign(MO_UNIT,{toiture:'mo-charpente',peinture:'mo-peinture',plomberie:'mo-plombier',electricite:'mo-elec-point',menuiserie:'mo-menuiserie',cloture:'mo-maconnerie',demolition:'mo-manoeuvre',etancheite:'mo-etancheite'});
const OUV_NEUFS=['toiture','peinture','plomberie','electricite','menuiserie','cloture','demolition','etancheite'];
function genOuv8(o){const v=k=>num(o[k]),R=RG(),D=OUV[o.t],L={id:uid(),nom:D.nom+(o.lib?' – '+o.lib:''),note:'',lignes:[]};
  const add=(type,ref,q,note,pu)=>{if(!(q>0))return;const a=art(ref);if(!a)return;L.lignes.push({id:uid(),type,ref,designation:a.nom+(note?' — '+note:''),unite:a.unite,qte:q,pu:pu!=null?pu:prixOf(ref)})};
  const M=(r,q,n)=>add('mat',r,q,n),W=(r,q,n,pu)=>add('mo',r,q,n,pu),libre=(type,d,u,q,pu)=>{if(q>0)L.lignes.push({id:uid(),type,ref:'',designation:d,unite:u,qte:q,pu})};
  const oui=k=>String(o[k]??(D.f.find(x=>x[0]===k)||[])[2])==='1';
  if(o.t==='toiture'){const S=v('S');if(oui('dep'))libre('mo','Dépose de l\'ancienne couverture et évacuation','m²',S,500);
    M(o.tole||'to-bac5',S*1.05,`${N(S)} m² + 5 % recouvrements`);M('to-faitiere',v('fa')*1.05);M('to-tirefond',Math.ceil(S*0.12),'0,12 kg/m²');if(oui('iso'))M('to-isolant',S*1.1,'+10 % recouvrements');if(v('ch'))M('bo-chevron68',v('ch'),'remplacement');W('mo-charpente',S)}
  if(o.t==='peinture'){const S=v('S'),c=v('c')||2,ty=o.ty||'int';M('pe-impression',Math.ceil(S/R.rendImp/25),`${N(S)} m² ÷ ${R.rendImp} m²/kg`);if(oui('lis'))M('pe-lissage',Math.ceil(S/25),'1 sac / 25 m²');
    if(ty==='ext')M('pe-facade',Math.ceil(S*c/R.rendFac/25),`${N(S)} m² × ${c} couches ÷ ${R.rendFac} m²/kg`);else if(ty==='hum')M('pe-satin',Math.ceil(S*c/R.rendInt/20),`${N(S)} m² × ${c} couches ÷ ${R.rendInt} m²/kg`);else M('pe-acryl',Math.ceil(S*c/R.rendInt/25),`${N(S)} m² × ${c} couches ÷ ${R.rendInt} m²/kg`);
    M('pe-rouleau',Math.ceil(S/150)+1);M('pe-pinceau',2);W('mo-peinture',S)}
  if(o.t==='plomberie'){const wc=v('wc'),lav=v('lav'),dou=v('dou'),ev=v('ev'),n=wc+lav+dou+ev,lm=v('lm')||8;M('pl-p25',n*lm,`${n} points × ${N(lm)} m`);M('pl-c25',n*4,'4 coudes par point');M('pl-t25',Math.max(1,n-1));
    M('pl-e50',(lav+dou+ev)*4,'4 m par lavabo, douche, évier');M('pl-c50',(lav+dou+ev)*2);M('pl-e110',wc*4,'4 m par WC');M('pl-c110',wc*2);M('pl-colle',Math.ceil(n/4));M('pl-teflon',n);M('pl-flex',wc+lav+ev);if(dou)M('pl-siphon',dou);
    if(oui('app')){M('pl-wc',wc);M('pl-lavabo',lav);M('pl-rob-lav',lav);M('pl-douche',dou);M('pl-evier',ev)}W('mo-plombier',Math.ceil(n*0.75),`${n} points (environ 0,75 jour par point)`)}
  if(o.t==='electricite'){const pl=v('pl'),pr=v('pr'),sp=v('sp'),n=pl+pr+sp;M('el-f15',pl*20,'éclairage : 20 m par point');M('el-f25',pr*24,'prises : 24 m par point');M('el-f4',sp*30,'prises spécialisées : 30 m par point');
    M('el-g20',(pl+pr)*8);M('el-g25',sp*10);M('el-derivation',Math.ceil(n/3));M('el-inter',Math.ceil(pl*0.7));M('el-plafonnier',pl);M('el-prise',pr+sp);
    if(oui('tab')){M(n>24?'el-tab3':'el-tab2',1);M('el-dg2',1);M('el-diff2',1);M('el-d10',Math.ceil(pl/8));M('el-d16',Math.ceil(pr/8));M('el-d20',sp)}W('mo-elec-point',n)}
  if(o.t==='menuiserie'){const np=v('np'),nf=v('nf'),Sf=nf*v('Lf')*v('Hf');if(oui('fo')){M(o.pt||'me-porte-iso',np);M(o.ft||'me-fen-alu',Sf,`${nf} × ${N(v('Lf'))} × ${N(v('Hf'))} m`)}if(oui('gr'))M('me-grille',Sf,'grilles des fenêtres');W('mo-menuiserie',np+nf)}
  if(o.t==='cloture'){const ml=v('ml'),H=v('H')||2,pw=v('pw'),lm=Math.max(0,ml-pw),Sc=lm*H,np=Math.ceil(lm/3)+1+(pw?2:0),V=lm*0.4*0.25+np*0.04*(H+0.6)+lm*0.0225,pp=o.pp||'pp-15c',ppm=num(R.ppM2)||12.5;
    W('mo-fouilles',lm*0.5*0.6,`tranchée ${N(lm)} m × 0,5 × 0,6`);M('cim-robust',Math.ceil(V*R.dosBA/50),`béton armé ${N(V,2)} m³ × ${R.dosBA} kg/m³`);M('gr-sable-sanaga',V*R.sableBet);M('gr-gravier-515',V*R.gravBet);
    M('fer-10',Math.ceil((4*lm+4*np*(H+1.2))*1.1/R.lBarre),'semelle et poteaux');M('fer-8',Math.ceil(4*lm*1.1/R.lBarre),'chaînage');M('fer-6',Math.ceil(((np*H/0.2)+(lm/0.2))*0.8*1.05/R.lBarre),'cadres');M('fer-fil',Math.ceil(lm*0.15));
    M(pp,Math.ceil(Sc*ppm*1.05),`${N(lm)} m × ${N(H)} m = ${N(Sc,1)} m²`);M('cim-multix',Math.ceil(Sc/8),'mortier de pose');M('gr-sable',Math.ceil(Sc*0.04*10)/10,'mortier de pose');
    if(oui('end')){M('cim-multix',Math.ceil(Sc*2*0.02*350/50),'enduit des deux faces');M('gr-sable-fin',Math.ceil(Sc*2*0.025*10)/10,'enduit');W('mo-enduit',Sc*2)}
    if(pw)libre('mat',`Portail métallique ${N(pw)} m × ${N(H)} m (fourni et posé)`,'forfait',1,Math.round(pw*H*60000/1000)*1000);W('mo-maconnerie',Sc);W('mo-ba',V,'semelle, poteaux et chaînage')}
  if(o.t==='demolition'){const S=v('S'),ty=o.ty||'mur',ep=(v('ep')||15)/100;
    if(ty==='mur')libre('mo','Démolition de murs en parpaings','m²',S,1500);else if(ty==='dalle'){libre('mo','Démolition de dalle ou dallage béton','m²',S,4000);M('ch-marteau',Math.max(1,Math.ceil(S/20)),'location du marteau-piqueur')}else libre('mo','Dépose de carrelage','m²',S,800);
    if(oui('ev'))M('ch-transport',Math.max(1,Math.ceil(S*ep*1.3/6)),`${N(S*ep*1.3,1)} m³ de gravats foisonnés, 6 m³ par voyage`)}
  if(o.t==='etancheite'){const S=v('S'),rel=v('rel'),Se=S+rel*0.3;if((o.sys||'mem')==='mem'){M('et-bitume',Math.ceil(Se/40),'primaire d\'accrochage');M('et-membrane',Math.ceil(Se*1.15/10),`${N(Se,1)} m² (relevés 30 cm) + 15 % recouvrements`)}else M('et-sel',Math.ceil(Se*1.5),'1,5 kg/m²');M('et-crapaudine',Math.max(1,Math.ceil(S/40)));W('mo-etancheite',Se)}
  /* main-d'œuvre : même choix que les autres ouvrages */
  const mm=o.mo||'unit',mv=num(o.mv);
  if(mm==='unit'&&mv)L.lignes.forEach(z=>{if(z.type==='mo'&&z.ref===MO_UNIT[o.t])z.pu=mv});
  if(mm==='forfait'&&mv){L.lignes=L.lignes.filter(z=>z.type!=='mo');L.lignes.push({id:uid(),type:'mo',ref:'',designation:`Main-d'œuvre : ${D.nom.toLowerCase()} (forfait)`,unite:'forfait',qte:1,pu:mv})}
  if(mm==='pct'&&mv){L.lignes=L.lignes.filter(z=>z.type!=='mo');L.lignes.push({id:uid(),type:'mo',ref:'',designation:`Main-d'œuvre (${N(mv)} % des fournitures)`,unite:'%',qte:mv,pct:mv,pu:0})}
  if(mm==='non')L.lignes=L.lignes.filter(z=>z.type!=='mo');
  const disc=new Set(['pièce','sac','barre','feuille','rouleau','seau','pot','panneau','plaque','sachet','forfait','point','voyage','mois','jour','L','kg','vue','visite']);
  L.lignes.forEach(ln=>{if(ln.pct!=null)return;ln.qte=disc.has(ln.unite)?Math.ceil(ln.qte-1e-9):Math.ceil(ln.qte*10-1e-9)/10});return L}
{const go=genOuvrages;genOuvrages=function(list,g){const r=go.apply(this,arguments);try{const nv=(list||[]).filter(o=>OUV_NEUFS.includes(o.t)).map(genOuv8).filter(L=>L.lignes.length);
  if(nv.length){const i=r.lots.findIndex(L=>L.nom==='Matériel et transport');if(i>=0)r.lots.splice(i,0,...nv);else r.lots.push(...nv)}}catch(e){console.error(e)}return r}}
