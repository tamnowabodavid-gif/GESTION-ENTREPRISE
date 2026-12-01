/* murs.js — métré des murs « mur par mur » (comme un bureau d'études), contrôle par les pièces,
   granulats vendus à la tonne et parpaings fabriqués sur le chantier. */
const EP_REF={10:'pp-10',12:'pp-12c',15:'pp-15c',20:'pp-20c'};
const epOfRef=r=>String(r||'').includes('10')?10:String(r||'').includes('12')?12:String(r||'').includes('20')?20:15;
/* ---------- tableau des murs : épaisseur et ouvertures de chaque mur ---------- */
{const ar=axeRow;axeRow=function(sens,len,nom,auto,pos,deb,ep,ouv){let h=ar.apply(this,arguments);const o=ouv||{},nb=Object.values(o).reduce((a,b)=>a+num(b),0);
  const sel=`<select data-a="ep" title="Épaisseur du mur" style="max-width:86px">${[['','Épaisseur auto'],['10','10 cm'],['12','12 cm'],['15','15 cm'],['20','20 cm']].map(([v,l])=>`<option value="${v}" ${String(ep||'')===v?'selected':''}>${l}</option>`).join('')}</select>`;
  const det=`<details class="axo" style="grid-column:1/-1;margin:2px 0 4px"><summary class="sm" style="cursor:pointer">🚪 Portes et fenêtres de ce mur <b data-a="nbo">${nb?'('+nb+')':''}</b></summary><div style="display:grid;grid-template-columns:1fr 60px;gap:3px;margin-top:4px">${OUV_TYPES.map(([k,l])=>`<span class="sm">${esc(l)}</span><input data-ou="${k}" inputmode="decimal" value="${esc(o[k]||'')}" placeholder="0" oninput="murNbO(this)">`).join('')}</div><div class="sm mute" style="margin-top:4px">Les ouvertures non affectées à un mur sont réparties sur les murs du même type.</div></details>`;
  return h.replace('<button type="button" class="btn ghost small delb"',sel+'<button type="button" class="btn ghost small delb"').replace(/<\/div>$/,det+'</div>')}}
function murNbO(i){const r=i.closest('.axr'),n=[...r.querySelectorAll('[data-ou]')].reduce((a,x)=>a+num(x.value),0),b=r.querySelector('[data-a=nbo]');if(b)b.textContent=n?'('+n+')':''}
{const ra=readAxes;readAxes=function(W,box){const r=ra.apply(this,arguments),rows=[...(box||W.querySelector('#axes')||W).querySelectorAll('.axr')];
  r.forEach((a,i)=>{const row=rows[i];if(!row)return;const e=row.querySelector('[data-a=ep]');a.ep=e?e.value:'';const o={};row.querySelectorAll('[data-ou]').forEach(x=>{if(num(x.value))o[x.dataset.ou]=num(x.value)});a.ouv=o});return r}}
/* copier les axes d'un niveau à l'autre garde l'épaisseur (pas les ouvertures, propres à chaque niveau) */
if(typeof axCopyN==='function'){const ac=axCopyN;axCopyN=function(i){ac.apply(this,arguments);try{const W=$('#wiz'),src=i>1?W.querySelector(`.axN[data-n="${i-1}"] .axl`):W.querySelector('#axes'),dst=W.querySelector(`.axN[data-n="${i}"] .axl`);if(!src||!dst)return;const A=readAxes(W,src);dst.innerHTML=A.map(a=>axeRow(a.sens,a.len,a.nom,'',a.pos,a.deb,a.ep,{})).join('');wizUpd()}catch(e){}}}
/* ---------- calcul mur par mur (appelé par le générateur de devis) ---------- */
function murParp(c){const{p,AX,AXN,nN,hmc,nbPot,pBm,ppE,ppI,O,L,l,ter,Dq,parp}=c;
  if(!AX||AX.length<4||!AX.every(a=>'ep' in a))return false;
  const epE=epOfRef(ppE),epI=epOfRef(ppI),refOf=(ep,ext)=>ep===epOfRef(ext?ppE:ppI)?(ext?ppE:ppI):(EP_REF[ep]||'pp-15c');
  const niv=i=>(i>0&&AXN&&AXN[i]&&AXN[i].length?AXN[i]:AX);
  /* ouvertures : celles affectées à chaque mur, le reste réparti */
  const dim={};O.forEach(x=>dim[x.k]={L:x.L,H:x.H,Q:x.Q,cat:x.cat,label:x.label});
  const aff={};for(let i=0;i<nN;i++)niv(i).forEach(a=>Object.entries(a.ouv||{}).forEach(([k,q])=>aff[k]=(aff[k]||0)+num(q)));
  const reste={ext:0,int:0};Object.entries(dim).forEach(([k,d])=>{const r=Math.max(0,d.Q-(aff[k]||0));reste[d.cat==='int'?'int':'ext']+=r*d.L*d.H});
  const W=[];let Lext=0,Lint=0;
  for(let i=0;i<nN;i++)niv(i).forEach(a=>{const ext=!!a.fac,ep=num(a.ep)||(ext?epE:epI),len=num(a.len);if(!(len>0))return;
    const Ln=ext?len:Math.max(0,len-(epE+epI)/200);const S0=Ln*hmc,o=Object.entries(a.ouv||{}).reduce((s,[k,q])=>s+(dim[k]?num(q)*dim[k].L*dim[k].H:0),0);
    W.push({i,nom:a.nom||(ext?'Façade':'Mur'),ext,ep,len,Ln,S0,o});if(ext)Lext+=Ln;else Lint+=Ln});
  if(!W.length)return false;
  const Ltot=Lext+Lint,dPot=nbPot*pBm*hmc*nN;
  W.forEach(w=>{w.pot=Ltot?dPot*w.Ln/Ltot:0;const LT=w.ext?Lext:Lint;w.rep=LT?(w.ext?reste.ext:reste.int)*w.Ln/LT:0;w.S=Math.max(0,w.S0-w.pot-w.o-w.rep)});
  /* pignons (murs en triangle sous un toit en tôles) */
  let pig=null;if(!ter){const pans=String(Dq('pans','2')),npi={'1':0,'2':2,'4':0,'4p1':1,'perso':Dq('tPign',1)}[pans];const n=npi==null?2:num(npi);
    if(n>0){const hF=(l/2)*Math.tan(Dq('pente',30)*Math.PI/180);pig={n,S:n*l*hF/2,hF}}}
  const G={};const NV=i=>typeof NIVL==='function'?NIVL(i):(i?'R+'+i:'RDC');
  W.forEach(w=>{const k=(w.ext?'ext':'int')+'|'+w.ep;(G[k]=G[k]||{ext:w.ext,ep:w.ep,S:0,steps:[]});G[k].S+=w.S;
    G[k].steps.push(`${NV(w.i)} · ${w.nom} : ${N(w.Ln,2)} ml${w.ext?'':` (entre nus : ${N(w.len,2)} − ${N((epE+epI)/200,2)})`} × ${N(hmc,2)} m = ${N(w.S0,2)} m² − poteaux ${N(w.pot,2)}${w.o?` − ouvertures ${N(w.o,2)}`:''}${w.rep?` − ouvertures réparties ${N(w.rep,2)}`:''} = ${N(w.S,2)} m²`)});
  if(pig){const k='ext|'+epE;(G[k]=G[k]||{ext:true,ep:epE,S:0,steps:[]});G[k].S+=pig.S;G[k].steps.push(`Pignons : ${pig.n} × ${N(l,2)} m × ${N(pig.hF,2)} m (hauteur au faîtage) ÷ 2 = ${N(pig.S,2)} m²`)}
  Object.values(G).sort((a,b)=>(b.ext-a.ext)||(a.ep-b.ep)).forEach(g=>{if(g.S>0)parp(refOf(g.ep,g.ext),g.S,`murs ${g.ext?'extérieurs':'intérieurs'} de ${g.ep} cm`,[...g.steps,`Total = ${N(g.S,2)} m² de maçonnerie`])});
  window.__murDernier={W,Lext,Lint,pig};return true}
/* contrôle croisé : longueur des murs intérieurs du RDC d'après les pièces */
function murControle(p){try{const AX=(p.axes||[]).filter(a=>num(a.len)>0);if(AX.length<4)return null;const epE=epOfRef(p.d_ppExt||'pp-15c'),epI=epOfRef(p.d_ppInt||'pp-15c');
  const intAx=AX.filter(a=>!a.fac).reduce((s,a)=>s+Math.max(0,num(a.len)-(epE+epI)/200),0),P=(p.pieces||[]).filter(x=>!num(x.niv)&&num(x.L)&&num(x.l));if(P.length<2)return null;
  const per=P.reduce((s,x)=>s+2*(num(x.L)+num(x.l)),0),Li=2*((num(p.L)-epE/100)+(num(p.l)-epE/100)),est=Math.max(0,(per-Li)/2);if(!est&&!intAx)return null;
  const ecart=Math.abs(intAx-est)/Math.max(intAx,est,1);return{intAx,est,ecart}}catch(e){return null}}
function murCtrlTxt(o){const c=murControle(o);return c?`\n• Murs intérieurs du RDC : ${N(c.intAx,1)} ml d'après les axes, ${N(c.est,1)} ml d'après les pièces${c.ecart>0.1?` ⚠️ écart de ${Math.round(c.ecart*100)} % : vérifie qu'aucun mur n'est oublié et que les pièces sont bien saisies.`:' ✔'}`:''}
/* ---------- granulats vendus à la tonne ; parpaings fabriqués sur place ---------- */
const GRAN=[['gr-sable-sanaga','Sable Sanaga','s'],['gr-sable-fin','Sable fin','s'],['gr-sable','Sable de rivière','s'],['gr-sable-carriere','Sable de carrière','s'],['gr-gravier-515','Gravier 5/15','g'],['gr-gravier-1525','Gravier 15/25','g'],['gr-gravier-2540','Gravier 25/40','g'],['gr-tout-venant','Tout-venant','g']];
const granCfg=()=>{const c=(S.config||{}).granT||{};const dS=num(c.dS)||1.6,dG=num(c.dG)||1.5,px={};GRAN.forEach(([r,,t])=>{px[r]=num((c.px||{})[r])||Math.round(prixOf(r)/(t==='s'?dS:dG)/100)*100});return{on:c.on!==false,dS,dG,px}};
function granTonnes(lots){const C=granCfg();if(!C.on)return lots;lots.forEach(L=>(L.lignes||[]).forEach(x=>{const g=GRAN.find(z=>z[0]===x.ref);if(!g||x.unite==='t'||!/m³/.test(x.unite||''))return;const d=g[2]==='s'?C.dS:C.dG;
  x.qte=Math.ceil(num(x.qte)*d*10-1e-9)/10;x.unite='t';x.pu=C.px[x.ref];x.designation=x.designation.replace(/^([^—]*)/,m=>m.trim()+` (vendu à la tonne, ${N(d,2)} t/m³) `)}));return lots}
const PPFAB={10:40,12:36,15:32,20:25};
function ppFabriquer(lots,p){if(!p||!p.ppFab)return lots;const rd=num(p.ppRend)||0,sabSac=num(p.ppSable)||0.25,moPP=num(p.ppMo)||50;let tot=0,sacs=0;
  lots.forEach(L=>{const keep=[];(L.lignes||[]).forEach(x=>{if(/^pp-(?!hourdis)/.test(x.ref||'')&&x.type!=='mo'){const ep=epOfRef(x.ref),r=rd||PPFAB[ep]||32;tot+=num(x.qte);sacs+=num(x.qte)/r;
      L.__fab=(L.__fab||[]).concat([`${FN(num(x.qte))} parpaings de ${ep} (${r} par sac)`])}else keep.push(x)});if(L.__fab){L.lignes=keep}});
  const i0=lots.findIndex(z=>z.__fab);if(i0>=0){const ap=x=>({id:uid(),ref:'',...x}),a=art('cim-multix')||{},src=lots.filter(z=>z.__fab).flatMap(z=>z.__fab);
    const L={id:uid(),nom:'Fabrication des parpaings sur le chantier',note:'Parpaings moulés sur place, séchés et arrosés au moins 7 jours avant la pose. '+src.join(' ; ')+'.',lignes:[],moBase:true};lots.splice(i0,0,L);L.__fab=src;
    L.lignes.push(ap({type:'mat',ref:'cim-multix',designation:`${a.nom||'Ciment'} — fabrication de ${FN(Math.round(tot))} parpaings`,unite:a.unite||'sac',qte:Math.ceil(sacs),pu:prixOf('cim-multix')}),
      ap({type:'mat',ref:'gr-sable',designation:`${(art('gr-sable')||{}).nom||'Sable'} — fabrication des parpaings : ${N(sabSac,2)} m³ par sac de ciment`,unite:'m³',qte:Math.ceil(sacs*sabSac*10)/10,pu:prixOf('gr-sable')}),
      ap({type:'mo',designation:`Fabrication des parpaings sur le chantier (${FN(Math.round(tot))} parpaings, moules et séchage compris)`,unite:'pièce',qte:Math.round(tot),pu:moPP}))}
  lots.forEach(z=>delete z.__fab);return lots}
{const gd=genDevis;genDevis=function(p){const lots=gd.apply(this,arguments);try{return p&&p.L?granTonnes(ppFabriquer(lots,p)):lots}catch(e){console.error(e);return lots}}}
if(typeof genOuvrages==='function'){const go=genOuvrages;genOuvrages=function(){const r=go.apply(this,arguments);try{granTonnes(r.lots)}catch(e){}return r}}
/* champs ajoutés à l'assistant : parpaings fabriqués, prix d'une journée */
{const fa=formAssistant;formAssistant=function(){const r=fa.apply(this,arguments);setTimeout(()=>{try{const W=$('#wiz');if(!W)return;const st=n=>W.querySelector(`.wstep[data-s="${n}"]`);
  const s1=st(1);if(s1&&!W.querySelector('[name=ppFab]'))s1.insertAdjacentHTML('beforeend',`<div class="subh" style="margin-top:12px">Parpaings</div>
    <label class="f"><span class="lbl">Les parpaings sont</span><select name="ppFab" onchange="document.getElementById('ppFabBox').style.display=this.value?'':'none'"><option value="">Achetés chez un fabricant</option><option value="1">Fabriqués sur le chantier</option></select></label>
    <div id="ppFabBox" style="display:none"><div class="grid3"><label class="f"><span class="lbl">Parpaings par sac (vide = auto : 40 en 10, 32 en 15, 25 en 20)</span><input name="ppRend" inputmode="decimal"></label><label class="f"><span class="lbl">Sable par sac (m³)</span><input name="ppSable" inputmode="decimal" value="0.25"></label><label class="f"><span class="lbl">Main-d'œuvre par parpaing (FCFA)</span><input name="ppMo" inputmode="decimal" value="50"></label></div></div>`);
  const s7=st(WSTEPS);if(s7&&!W.querySelector('[name=moJourPx]'))s7.insertAdjacentHTML('beforeend',`<label class="f" style="margin-top:10px"><span class="lbl">Prix moyen d'une journée de travail (mode « À la journée », FCFA)</span><input name="moJourPx" inputmode="decimal" value="6000"></label>`);
  const s2=st(2);if(s2&&!W.querySelector('#murAide'))s2.insertAdjacentHTML('afterbegin',`<div class="note" id="murAide" style="margin-bottom:8px">🧱 <b>Métré mur par mur</b> : pour chaque mur, indique sa longueur entre axes, son épaisseur et, en touchant « 🚪 », ses portes et fenêtres. Les murs intérieurs sont comptés entre nus (sans les croisements), les poteaux et les ouvertures sont déduits, les pignons sont ajoutés. Le détail apparaît dans l'avant-métré.</div>`)}catch(e){}},0);return r}}
/* réglages : granulats à la tonne */
function formGranulats(){const C=granCfg();openForm({title:'Sable et gravier vendus à la tonne',values:{on:C.on,dS:C.dS,dG:C.dG,...C.px},fields:[
  {k:'on',label:'Compter le sable et le gravier en tonnes dans les devis',type:'checkbox'},{k:'dS',label:'Densité du sable (t/m³)',type:'number'},{k:'dG',label:'Densité du gravier (t/m³)',type:'number'},
  {type:'html',html:'<div class="subh">Prix à la tonne (FCFA)</div>'},...GRAN.map(([r,l])=>({k:r,label:l,type:'number'}))],
  onSave:async o=>{const px={};GRAN.forEach(([r])=>px[r]=num(o[r]));await saveConfig({granT:{on:!!o.on,dS:num(o.dS)||1.6,dG:num(o.dG)||1.5,px}});toast('Prix des granulats enregistrés')}})}
{const mi=menuItems;menuItems=function(){const T=mi();try{if(typeof TEAM==='undefined'||!TEAM.on||TEAM.admin){const g=T.find(x=>x[0]==='Outils');if(g)g[1].push({ic:'⚖️',l:'Sable et gravier à la tonne',f:'formGranulats()'})}}catch(e){}return T}}
