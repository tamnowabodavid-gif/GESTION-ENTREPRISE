/* elec2.js — assistant installation électrique (NF C 15-100), étape 5.7.
   Pièce par pièce : points lumineux et prises proposés selon la norme, appareils spéciaux, puis calcul des circuits,
   des sections de fils, du tableau, des protections, de la terre, et création du devis par lots. */
const ELEC_DEF={pieces:[['sejour',5,4],['cuisine',3,3],['chambre',3.5,3.5],['chambre',3.5,3],['douche',2,1.5],['couloir',4,1.2]].map(([t,L,l])=>({t,L,l,...elecDef(t,L,l)})),
  ce:1,cuis:false,pompe:0,ext:2,phase:'mono',bran:'non',lb:20,parafoudre:true,terre:true,essais:40000};
function elRow(p,i){return `<div class="elr" data-i="${i}" style="display:grid;grid-template-columns:1.6fr .7fr .7fr .6fr .6fr .6fr auto;gap:4px;align-items:center;margin-bottom:4px">
  <select data-e="t" onchange="elAuto(this)">${PIECES.map(([k,l])=>`<option value="${k}" ${p.t===k?'selected':''}>${l}</option>`).join('')}</select>
  <input data-e="L" inputmode="decimal" value="${esc(p.L)}" onchange="elAuto(this)" title="Longueur (m)"><input data-e="l" inputmode="decimal" value="${esc(p.l)}" onchange="elAuto(this)" title="Largeur (m)">
  <input data-e="pl" inputmode="decimal" value="${esc(p.pl)}" title="Points lumineux"><input data-e="pr" inputmode="decimal" value="${esc(p.pr)}" title="Prises 16 A"><input data-e="cl" inputmode="decimal" value="${esc(p.cl)}" title="Climatiseurs">
  <button type="button" class="btn ghost small delb" onclick="this.parentNode.remove();elTot()">×</button></div>`}
function elAuto(e){const r=e.closest('.elr'),g=k=>r.querySelector(`[data-e=${k}]`),d=elecDef(g('t').value,num(g('L').value),num(g('l').value));g('pl').value=d.pl;g('pr').value=d.pr;g('cl').value=d.cl;elTot()}
function elLire(f){const P=[...f.querySelectorAll('.elr')].map(r=>{const g=k=>r.querySelector(`[data-e=${k}]`).value;const t=g('t');return{t,L:num(g('L')),l:num(g('l')),pl:num(g('pl')),pr:num(g('pr')),cl:num(g('cl')),al:elecDef(t,num(g('L')),num(g('l'))).al}});
  const v=k=>{const x=f.querySelector(`[name=${k}]`);return x?(x.type==='checkbox'?x.checked:x.value):''};
  return{pieces:P,ce:num(v('ce')),cuis:!!v('cuis'),pompe:num(v('pompe')),ext:num(v('ext')),phase:v('phase')||'mono',bran:v('bran')||'non',lb:num(v('lb')),parafoudre:!!v('parafoudre'),terre:!!v('terre'),essais:num(v('essais'))}}
function elCalc(s){const P=s.pieces||[],nPL=P.reduce((a,p)=>a+num(p.pl),0)+num(s.ext),nPR=P.reduce((a,p)=>a+num(p.pr),0),nCl=P.reduce((a,p)=>a+num(p.cl),0),ce=num(s.ce),pompe=num(s.pompe),cuis=!!s.cuis;
  const cE=Math.max(nPL?1:0,Math.ceil(nPL/8)),cP=Math.max(nPR?1:0,Math.ceil(nPR/8)),cS=nCl+ce+pompe+(cuis?1:0),circ=cE+cP+cS,tri=s.phase==='tri',nDiff=Math.max(2,Math.ceil(circ/8));
  const modules=2+(tri?4:2)*nDiff+circ+(s.parafoudre?2:0),tab=modules<=26?['el-tab2',1]:modules<=39?['el-tab3',1]:['el-tab3',Math.ceil(modules/39)];
  return{nPL,nPR,nCl,ce,pompe,cuis,cE,cP,cS,circ,tri,nDiff,modules,tab,points:nPL+nPR+cS}}
function elTot(){const f=$('#frm');if(!f)return;const c=elCalc(elLire(f)),el=$('#elRes');if(el)el.innerHTML=`<div class="res"><div class="r"><span>Points lumineux</span><b>${c.nPL} sur ${c.cE} circuit${c.cE>1?'s':''} (10 A, 1,5 mm²)</b></div><div class="r"><span>Prises 16 A</span><b>${c.nPR} sur ${c.cP} circuit${c.cP>1?'s':''} (16 A, 2,5 mm²)</b></div><div class="r"><span>Circuits spécialisés</span><b>${c.cS} (climatiseurs ${c.nCl}, chauffe-eau ${c.ce}, pompe ${c.pompe}${c.cuis?', cuisinière 32 A':''})</b></div><div class="r"><span>Différentiels 30 mA</span><b>${c.nDiff}</b></div><div class="r"><span>Tableau</span><b>${c.modules} modules → ${c.tab[1]>1?c.tab[1]+' × ':''}${c.tab[0]==='el-tab2'?'2 rangées':'3 rangées'}</b></div></div>`}
function formElec(did){const d=did&&S.devis.find(x=>x.id===did),s={...ELEC_DEF,...((d&&d.elec)||{})};
  openForm({title:'⚡ Assistant installation électrique',submit:d?'Recalculer le devis':'Créer le devis',values:s,fields:[
    {type:'html',html:`<div class="note">Pour chaque pièce, les points lumineux et les prises minimums de la norme NF C 15-100 se remplissent tout seuls selon le type et la taille. Ajuste si le client en veut plus.</div>
      <div class="sm mute" style="display:grid;grid-template-columns:1.6fr .7fr .7fr .6fr .6fr .6fr auto;gap:4px;margin-bottom:4px"><span>Pièce</span><span>Long.</span><span>Larg.</span><span>💡</span><span>🔌</span><span>❄️</span><span></span></div>
      <div id="elP">${s.pieces.map(elRow).join('')}</div><button type="button" class="btn sec small" onclick="document.getElementById('elP').insertAdjacentHTML('beforeend',elRow({t:'chambre',L:3.5,l:3,...elecDef('chambre',3.5,3)},0));elTot()">+ Pièce</button>`},
    {type:'html',html:'<div class="subh">Appareils spéciaux et extérieur</div>'},{k:'ce',label:'Chauffe-eau (nombre)',type:'number'},{k:'cuis',label:'Cuisinière électrique (prise 32 A)',type:'checkbox'},{k:'pompe',label:'Pompes à eau (nombre)',type:'number'},{k:'ext',label:'Éclairages extérieurs (nombre)',type:'number'},
    {type:'html',html:'<div class="subh">Alimentation et sécurité</div>'},{k:'phase',label:'Alimentation',type:'select',opts:[['mono','Monophasé (220 V)'],['tri','Triphasé (380 V)']]},
    {k:'bran',label:'Branchement ENEO',type:'select',opts:[['non','Déjà fait / à la charge du client'],['oui','Inclus au devis']]},{k:'lb',label:'Longueur du câble de branchement (m)',type:'number'},
    {k:'parafoudre',label:'Parafoudre',type:'checkbox'},{k:'terre',label:'Mise à la terre (piquet, câble, barrette)',type:'checkbox'},{k:'essais',label:'Essais, mesure de la terre et attestation de conformité (FCFA)',type:'number'},
    {type:'html',html:'<div id="elRes"></div>'}],
    onInput:()=>elTot(),collect:f=>({st:elLire(f)}),
    onSave:async o=>{const st=o.st;if(!st.pieces.length){toast('Ajoute au moins une pièce.');return false}const lots=elLots(st),ch=S.chantiers.find(c=>c.id===ui.cid)||{};
      const base={chantierId:ui.cid,date:today(),validite:30,statut:'brouillon',tva:!!ch.tva,tauxTVA:19.25,imprevus:5,remise:0,acompte:60,objet:`Installation électrique ${st.phase==='tri'?'triphasée':'monophasée'} (NF C 15-100) – ${ch.nom||''}`,
        conditions:`Installation conforme à la norme NF C 15-100 : ${elCalc(st).circ} circuits protégés par ${elCalc(st).nDiff} interrupteurs différentiels 30 mA${st.terre?', mise à la terre':''}${st.parafoudre?', parafoudre':''}.\nGarantie de l'installation : 1 an. Garanties des fabricants transmises au client.\nPaiement : 60 % à la commande, 30 % à la fin de la pose, 10 % à la mise en service et réception.`};
      const id=await save('devis',{...(d||{numero:nextNum('devis','DEV')}),...base,...(d?{numero:d.numero,statut:d.statut}:{}),lots,elec:st});ui.tab='devis';ui.devisId=id;render();toast(d?'Devis recalculé':'Devis électrique créé : vérifie les prix de tes fournisseurs')}});
  setTimeout(elTot,30)}
function elLots(s){const c=elCalc(s),P=s.pieces||[],lots=[];let cur;const lot=(nom,note)=>{cur={id:uid(),nom,note:note||'',lignes:[]};lots.push(cur)};
  const A=(ref,q,note,type)=>{if(!(q>0))return;const a=art(ref);if(!a)return;cur.lignes.push({id:uid(),type:type||(String(ref).startsWith('mo-')?'mo':'mat'),ref,designation:a.nom+(note?' — '+note:''),unite:a.unite,qte:Math.ceil(q*10-1e-9)/10,pu:prixOf(ref)})};
  const F=(t,u,q,pu,type)=>{if(q>0&&pu>0)cur.lignes.push({id:uid(),type:type||'mat',ref:'',designation:t,unite:u,qte:q,pu})};
  lot('Tableau et protections',`Tableau ${c.modules} modules : disjoncteur général, ${c.nDiff} interrupteurs différentiels 30 mA, un disjoncteur par circuit (NF C 15-100).`);
  A(c.tab[0],c.tab[1]);A(c.tri?'el-dg4':'el-dg2',1);A(c.tri?'el-diff4':'el-diff2',c.nDiff);A('el-d10',c.cE,'éclairage');A('el-d16',c.cP+c.pompe,'prises et pompe');A('el-d20',c.nCl+c.ce,'climatiseurs et chauffe-eau');if(c.cuis)A('el-d32',1,'cuisinière');
  lot('Circuits d\'éclairage',`${c.nPL} points lumineux sur ${c.cE} circuit(s) de 8 points maximum, fil 1,5 mm².`);
  A('el-f15',c.nPL*20,'20 m par point (phase, neutre, terre)');A('el-g20',c.nPL*8);A('el-plafonnier',c.nPL-num(s.ext));A('el-applique-ext',num(s.ext),'extérieur');
  let si=0,dbl=0,vv=0,te=0;P.forEach(p=>{if(!num(p.pl))return;const a=p.al||'simple';if(a==='double')dbl++;else if(a==='vv')vv+=2;else if(a==='tele')te++;else si++});
  A('el-inter',si+(num(s.ext)?1:0));A('el-inter-double',dbl);A('el-vv',vv,'va-et-vient');if(te){A('el-telerupteur',te);A('el-poussoir',te*3)}
  lot('Circuits de prises',`${c.nPR} prises 16 A sur ${c.cP} circuit(s) de 8 prises maximum, fil 2,5 mm².`);A('el-f25',c.nPR*24,'24 m par prise');A('el-g20',c.nPR*8);A('el-prise',c.nPR);A('el-derivation',Math.ceil((c.nPL+c.nPR)/3),'éclairage et prises');
  if(c.cS){lot('Circuits spécialisés','Un circuit par appareil : climatiseurs et chauffe-eau 20 A en 2,5 mm², pompe 16 A, cuisinière 32 A en 6 mm².');
    A('el-f25',(c.nCl+c.ce+c.pompe)*45,'15 m par circuit × 3 fils');A('el-g25',c.cS*15);A('el-prise',c.nCl+c.ce+c.pompe,'prises dédiées');if(c.cuis){A('el-f6',36,'cuisinière : 12 m × 3 fils');A('el-prise32',1)}}
  if(s.terre||s.parafoudre){lot('Mise à la terre et parafoudre','Terre obligatoire pour la protection des personnes (différentiels 30 mA) ; parafoudre conseillé contre la foudre et les surtensions du réseau.');
    if(s.terre){A('el-piquet',2);A('el-terre',25,'liaison piquets – barrette – tableau');A('el-barrette',1);A('el-sel',2)}if(s.parafoudre)A('el-parafoudre',1)}
  if(s.bran==='oui'){lot('Branchement ENEO');A(c.tri?'el-eneo3':'el-eneo1',1);A(c.tri?'el-alu4':'el-alu2',num(s.lb)||20,'du poteau au compteur')}
  lot('Main-d\'œuvre, essais et attestation','Pose des gaines, tirage des fils, raccordements, tableau, essais (continuité, isolement, déclenchement des différentiels, mesure de la terre) et attestation de conformité.');
  A('mo-elec-point',c.points,`${c.nPL} points lumineux + ${c.nPR} prises + ${c.cS} circuits spécialisés`);F('Essais, mesure de la terre et attestation de conformité','forfait',1,num(s.essais),'mo');
  return lots.filter(l=>l.lignes.length)}
/* bouton dans l'onglet Devis des projets électricité (et pour tout projet de travaux) */
{const de=devisEditor;devisEditor=function(ch,d){let h=de(ch,d);if(d.elec)h=h.replace('<button class="btn ghost small" onclick="ui.devisId=null;render()">← Tous les devis</button>','<button class="btn ghost small" onclick="ui.devisId=null;render()">← Tous les devis</button><button class="btn sec small" onclick="formElec(\''+d.id+'\')">⚡ Modifier l\'assistant électricité</button>');return h}}
{const tdv=tDevis;tDevis=function(ch){let h=tdv(ch);if(ui.devisId)return h;const b=typeof brOf==='function'?brOf(ch):'';if(b!=='elec'&&typ(ch)!=='cle'&&typ(ch)!=='travaux')return h;
  const btn=`<button class="btn${b==='elec'?'':' sec'}" onclick="formElec()">⚡ Assistant électricité</button>`;
  return h.replace(/<div class="qbtns" style="margin:0">/,m=>m+btn)}}
