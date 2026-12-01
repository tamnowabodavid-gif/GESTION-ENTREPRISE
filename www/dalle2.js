/* dalle2.js — dalles niveau par niveau : surface réelle de chaque plancher (balcons, porte-à-faux, trémie d'escalier déduite),
   sens et portée des poutrelles, vérification de la hauteur du plancher, poutres intermédiaires, chevêtres de trémie,
   coffrage de rive, durée d'étaiement tirée du délai de décoffrage, garde-corps des balcons. */
function dalleGeom(p){try{const Dq=(k,d)=>{const v=p['d_'+k];if(v==null||v===''||v==='auto')return d;return typeof d==='number'?num(v):v},R={...RG(),...(p.reg||{})};
 const L=num(p.L),l=num(p.l),A=L*l,et=num(p.etages),ter=p.toiture==='terrasse',H=num(p.H)||3,dT=p.dalle==='aucune'?'pleine':p.dalle;if(!(L&&l))return null;
 const dEp=Dq('dalleEp',R.dallePl),ent=Dq('pouEnt',60)/100,ec=Dq('comprEp',5),hT=Dq('hourdisT','pp-hourdis'),hh={'pp-hourdis12':12,'pp-hourdis':16,'pp-hourdis20':20}[hT]||16;
 const ht=dT==='pleine'?dEp:dT==='coulees'?Dq('pouH',16)+ec:hh+ec;
 /* trémie d'escalier (mêmes formules que le calcul de l'escalier) */
 let TR=null;if(et){const Hs=H+dEp/100,hv=Dq('escH',17)/100,nC=Math.round(Dq('escM',Math.ceil(Hs/hv-1e-9))),h=Hs/nC,g=Dq('escG',Math.min(32,Math.max(25,Math.round(63-2*h*100))))/100,lg=Dq('escL',1),ty=Dq('escType',Dq('escPal','oui')!=='non'?'U':'droit');
  const tre=Math.ceil((2+dEp/100)/h)*g,larg=ty==='U'?2*lg+0.1:lg;TR={tre,larg,S:tre*larg,ty}}
 /* planchers */
 const lev=[];if(p.dalle!=='aucune'){for(let i=1;i<=et;i++){const S=Dq('dS'+i,A),bal=Dq('dBal'+i,0),gcB=Dq('dGc'+i,bal>0?bal/1.5+3:0),tr=TR?TR.S:0;lev.push({i,nom:'Plancher du '+NIVL(i),S,bal,gc:gcB,tr,Seff:Math.max(0,S+bal-tr),per:2*(L+l)+(bal>0?bal/1.5+3:0)})}
  if(ter){const S=Dq('dSt',A);lev.push({i:et+1,nom:'Dalle de toiture-terrasse',S,bal:0,gc:0,tr:0,Seff:S,per:2*(L+l)})}}
 /* sens et portée des poutrelles */
 const sens=Dq('pouSens','auto'),Lp=sens==='L'?L:sens==='l'?l:Math.min(L,l),Lperp=Lp===L?l:L,lim=ht*22.5/100,p0=Dq('pouPortee',0);
 const nTrav=Math.max(1,p0?Math.round(Lp/p0):Math.ceil(Lp/lim-1e-9)),portee=Lp/nTrav,need=dT==='pleine'?portee*100/30:portee*100/22.5,ok=ht>=need-0.5;
 const kApp=(portee+0.2)/portee,nPou=Math.ceil(Lperp/ent)+1;
 /* poutres intermédiaires sous les poutrelles */
 const cHp=Dq('chainH',R.poutH),spanP=Lperp/Math.max(1,Math.ceil(Lperp/4.5-1e-9)),hp=Math.max(cHp,Math.ceil(spanP*100/12/5)*5),nPI=(nTrav-1)*lev.length;
 const decof=Dq('decof',dT==='pleine'?28:21),mois=Dq('etaiMois',Math.max(1,Math.ceil(lev.length*decof/30)));
 const warn=[];if(lev.length&&!ok)warn.push(`Plancher de ${ht} cm trop mince pour ${N(portee,2)} m de portée (il faut ${N(need,0)} cm) : ${dT==='pleine'?'épaissis la dalle':'prends un hourdis plus haut'} ou ajoute un appui intermédiaire.`);
 if(lev.length&&portee>5.5&&dT!=='pleine')warn.push(`Portée de ${N(portee,2)} m : au-delà de 5,5 m, prévois une poutre intermédiaire.`);
 return{L,l,A,et,ter,dT,dEp,ht,ent,TR,lev,Stot:lev.reduce((s,x)=>s+x.Seff,0),Smax:Math.max(0,...lev.map(x=>x.Seff)),sens,Lp,Lperp,nTrav,portee,need,ok,kApp,nPou,cHp,hp,spanP,nPI,decof,mois,warn,gcBal:lev.reduce((s,x)=>s+x.gc,0)}}catch(e){console.error(e);return null}}
/* contrôle avant de créer le devis */
{const mc=murCtrlTxt;murCtrlTxt=function(o){let t=mc(o);try{const G=dalleGeom(o);if(G&&G.lev.length){t+=`\n• Dalles : ${G.lev.map(x=>`${x.nom.replace('Plancher du ','')} ${N(x.Seff,1)} m²`).join(', ')} ; poutrelles de ${N(G.portee,2)} m (${G.nTrav} travée${G.nTrav>1?'s':''}), plancher ${G.ht} cm ${G.ok?'✔':'⚠️'}`;G.warn.forEach(w=>t+=`\n• ⚠️ ${w}`)}}catch(e){}return t}}
/* champs par niveau : n'afficher que les niveaux qui existent */
{const wu=wizUpd;wizUpd=function(){const r=wu.apply(this,arguments);try{const W=$('#wiz');if(W){const et=num((W.querySelector('[name=etages]')||{}).value),ter=(W.querySelector('[name=toiture]')||{}).value==='terrasse';
 W.querySelectorAll('[name^=d_dS],[name^=d_dBal],[name^=d_dGc]').forEach(e=>{const m=e.name.match(/(\d+|t)$/),i=m&&m[1],box=e.closest('label')||e.closest('.f')||e.parentNode;if(box)box.style.display=(i==='t'?ter:num(i)<=et)?'':'none'})}}catch(e){}return r}}
/* lecture du plan de plancher : sens, portée, surfaces et balcons par niveau */
if(typeof PLSCH!=='undefined')PLSCH.plancher=PLSCH.plancher.replace(/}$/,',"d_pouSens":"L" si les poutrelles sont parallèles à la longueur du bâtiment, "l" si parallèles à la largeur,"d_pouPortee":portée des poutrelles entre appuis m,"d_dS1":surface du plancher du R+1 m²,"d_dBal1":balcons du R+1 m²,"d_dS2":m²,"d_dBal2":m²,"d_dSt":surface de la dalle de toiture-terrasse m²}');
/* lecture du plan de toiture et des coupes */
if(typeof PLSCH!=='undefined')PLSCH.toiture='{"toiture":"tole"|"terrasse","d_pans":"1"|"2"|"4"|"4p1","d_pente":pente en degrés (convertir un pourcentage),"d_debord":débord m,"d_fermeEsp":espacement des fermes m,"d_panneEsp":espacement des pannes m,"d_charpente":"bois"|"metal","d_refend":distance m de l\'appui intermédiaire des fermes depuis la façade si indiqué,"d_acroH":hauteur d\'acrotère m si terrasse}';
/* lecture du plan de plomberie et d'assainissement */
if(typeof PLSCH!=='undefined')PLSCH.plomb='{"d_wc":nombre de WC,"d_lav":lavabos,"d_dou":douches,"d_evier":éviers,"d_robExt":robinets extérieurs,"d_mal":machines à laver,"d_lvv":lave-vaisselle,"d_distFos":distance moyenne douche → fosse m,"d_distCol":distance arrivée d\'eau → douche m,"d_fosse":volume de fosse m³,"d_fosseLong":m,"d_fosseLarg":m,"d_fosseH":hauteur d\'eau m,"d_compteur":distance au compteur m,"d_egSep":"oui" si les eaux des WC et les autres eaux sont séparées sinon "non"}';
