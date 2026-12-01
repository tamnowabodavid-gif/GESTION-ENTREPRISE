/* porteurs.js — murs porteurs comme appuis des poutrelles.
   Les murs intérieurs dont la position est connue (axes de l'étape 2, saisis ou lus sur le plan de distribution / de structure)
   sont vérifiés un par un (7 conditions) ; ceux que tu acceptes coupent la portée des poutrelles et remplacent des poutres intermédiaires.
   Sans position connue (plan manquant), le devis continue : les poutres intermédiaires sont gardées par sécurité. */
const PT_LIM={creux:0.6,bourre:1.2};
function ptAxesNiv(p,i){if(!i)return(p.axes||[]).filter(a=>!a.fac);if(p.axEtMode==='diff'){const A=(p.axesN||{})[i];return A&&A.length?A.filter(a=>!a.fac):null}return(p.axes||[]).filter(a=>!a.fac)}
function ptAnalyse(p){const G=typeof dalleGeom==='function'?dalleGeom({...p,ptDec:null}):null;if(!G||!G.lev.length)return null;
 const L=G.L,l=G.l,span=G.sens==='L'?'L':G.sens==='l'?'l':(L<=l?'L':'l'),Lp=span==='L'?L:l,Lperp=span==='L'?l:L,supS=span==='L'?'l':'L';
 const epDef=epOfRef(p.d_ppInt||'pp-15c'),bourre=/p$|#b/.test(p.d_ppInt||''),hmc=Math.max(0,(num(p.H)||3)-0.2),nS=G.lev.length;
 const I0=(p.axes||[]).filter(a=>!a.fac),posOK=a=>a.pos!==''&&a.pos!=null&&!isNaN(+String(a.pos).replace(',','.'));
 const cand=I0.filter(a=>a.sens===supS),sansPos=cand.filter(a=>!posOK(a));
 const LonTab=(p.fond&&p.fond.lon||[]).reduce((s,x)=>s+num(x.len),0),Lmurs=(p.axes||[]).reduce((s,a)=>s+num(a.len),0),fondOK=!(p.fond&&p.fond.lon&&p.fond.lon.length)||LonTab>=0.9*Lmurs;
 const W=cand.filter(posOK).map(a=>{const pos=num(String(a.pos).replace(',','.')),ep=num(a.ep)||epDef,C=[];
  const ok=(b,t,f)=>C.push({ok:!!b,t:b?t:f});
  ok(true,`Perpendiculaire aux poutrelles (mur parallèle à la ${supS==='L'?'longueur':'largeur'})`,'');
  ok(pos>0.5&&pos<Lp-0.5&&a.len>=0.6*Lperp,`Coupe la portée à ${N(pos,2)} m de la façade, sur ${N(a.len,2)} m (${Math.round(a.len/Lperp*100)} % de la largeur du plancher)`,pos<=0.5||pos>=Lp-0.5?`Trop près d'une façade (${N(pos,2)} m) : n'allège pas la portée`:`Mur trop court (${N(a.len,2)} m sur ${N(Lperp,2)} m) : appui partiel`);
  ok(ep>=15,`Épaisseur ${ep} cm`,`Cloison de ${ep} cm : trop mince pour porter (15 cm minimum)`);
  ok(fondOK,p.fond&&p.fond.lon&&p.fond.lon.length?'Longrines du tableau assez longues pour passer sous les murs intérieurs':'Longrine sous le mur (fondation calculée sous tous les murs)',`Longrines du tableau (${N(LonTab,1)} ml) plus courtes que les murs (${N(Lmurs,1)} ml) : vérifie qu'une longrine passe sous ce mur`);
  const niv=[];for(let k=1;k<=nS;k++){const A=ptAxesNiv(p,k-1);const has=k===1||(A?A.some(b=>b.sens===supS&&posOK(b)&&Math.abs(num(String(b.pos).replace(',','.'))-pos)<0.3):false);niv.push(has)}
  const nOK=niv.filter(Boolean).length;ok(nOK>0,nS>1?`Présent sous ${nOK} plancher(s) sur ${nS}${p.axEtMode==='diff'?'':' (étages supposés identiques)'}`:'Présent sous le plancher','Absent sous les planchers');
  ok(true,'Chaînage en tête : poutre d\'étage calculée sur tous les murs','');
  const wo=Object.entries(a.ouv||{}).reduce((s,[k,q])=>{const o=OUV_TYPES.find(x=>x[0]===k);return s+(o?o[3]*num(q):0)},0);ok(wo<=0.5*a.len,wo?`Ouvertures ${N(wo,2)} m sur ${N(a.len,2)} m`:'Pas d\'ouverture déclarée dans ce mur',`Ouvertures trop larges : ${N(wo,2)} m sur ${N(a.len,2)} m`);
  /* contrainte au pied du mur du RDC : planchers au-dessus + murs des étages */
  const trib=Math.min(G.lim||Lp/2,Lp/2),gD=G.dT==='pleine'?25*G.dEp/100+1.5:G.ht>=20?3.3+1.5:2.85+1.5,Nu=nOK*(1.35*gD+1.5*1.5)*trib+1.35*13*ep/100*hmc*Math.max(0,nOK-(G.ter?1:0)),sig=Nu/(ep/100)/1000,lim=bourre?PT_LIM.bourre:PT_LIM.creux;
  ok(sig<=lim,`Contrainte ${N(sig,2)} MPa ≤ ${N(lim,1)} MPa (parpaing ${bourre?'plein ou bourré':'creux'})`,`Contrainte ${N(sig,2)} MPa > ${N(lim,1)} MPa : bourrer le mur, passer en 20 cm ou ajouter des poteaux`);
  return{nom:a.nom||'Mur',pos,len:a.len,ep,C,niv,ok:C.every(c=>c.ok),key:supS+':'+N(pos,2)}});
 return{G,span,Lp,Lperp,supS,W,sansPos,manque:!W.length}}
/* portées réelles entre appuis acceptés */
{const dg=dalleGeom;dalleGeom=function(p){const G=dg(p);try{if(!G||!G.lev.length||!p||!p.ptDec)return G;const A=ptAnalyse(p);if(!A||!A.W.length)return G;
 const lim=G.ht*22.5/100,per=[];let nPI=0,nTr=0,smax=0,lenP=0;
 G.lev.forEach((lv,k)=>{const P=[0,...A.W.filter(w=>p.ptDec[w.key]&&w.niv[k]).map(w=>w.pos).sort((a,b)=>a-b),A.Lp],gaps=P.slice(1).map((x,i)=>x-P[i]).filter(g=>g>0.05);
  gaps.forEach(g=>{const n=Math.max(1,Math.ceil(g/lim-1e-9));nPI+=n-1;nTr+=n;smax=Math.max(smax,g/n);lenP+=g+0.2*n});per.push(gaps)});
 const portee=smax||G.portee,need=G.dT==='pleine'?portee*100/30:portee*100/22.5;
 G.nPI=nPI;G.nTrav=Math.max(1,Math.round(nTr/G.lev.length));G.portee=portee;G.need=need;G.ok=G.ht>=need-0.5;G.kApp=lenP/(A.Lp*G.lev.length);G.appuis=A.W.filter(w=>p.ptDec[w.key]).map(w=>`${w.nom} à ${N(w.pos,2)} m`);G.gaps=per;
 G.warn=G.warn.filter(w=>!/trop mince|Portée de/.test(w));if(!G.ok)G.warn.push(`Plancher de ${G.ht} cm trop mince pour ${N(portee,2)} m de portée (il faut ${N(need,0)} cm).`)}catch(e){console.error(e)}return G}}
{const dg2=dalleGeom;dalleGeom=function(p){const G=dg2(p);if(G)G.lim=G.ht*22.5/100;return G}}
/* écran de vérification avant de créer le devis (après les fondations) */
{const wg=wizGo;wizGo=async function(d){if(d<0)ptReset();if(d>0&&wizStep===WSTEPS&&!window.__ptOk){const o=wizRead();delete o.ptDec;const A=ptAnalyse(o);
  if(A&&A.W.length){window.__ptA=A;const base=A.G.nPI,row=(w,j)=>`<div style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:6px 0"><label class="row" style="gap:8px"><input type="checkbox" data-pt="${j}" ${w.ok?'checked':''}><b class="sm" style="flex:1">${esc(w.nom)} – ${N(w.len,2)} m, ${w.ep} cm</b><span class="sm">${w.ok?'✔ porteur':'✗ refusé'}</span></label>${w.C.map(c=>`<div class="sm" style="color:${c.ok?'inherit':'var(--warn,#b26b00)'}">${c.ok?'✔':'✗'} ${esc(c.t)}</div>`).join('')}</div>`;
   plBox(`<h3>🧱 Murs porteurs : appuis des poutrelles</h3><div class="sm mute">Poutrelles de ${N(A.Lp,2)} m (sens de la ${A.span==='L'?'longueur':'largeur'}). Sans appui, il faut ${base} poutre(s) intermédiaire(s). Chaque mur coché coupe la portée et peut remplacer une poutre. Les murs qui ne passent pas toutes les vérifications ne sont pas cochés.</div>
    ${A.W.map(row).join('')}${A.sansPos.length?`<div class="sm mute">Sans position (non vérifiés) : ${A.sansPos.map(a=>esc(a.nom||'mur')).join(', ')}</div>`:''}
    <div class="res" id="ptRes" style="margin-top:8px"></div>
    <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost" onclick="plFerme()">← Revenir</button><button class="btn sec" onclick="ptValider(false)">Aucun mur porteur</button><button class="btn" onclick="ptValider(true)">✓ Valider et continuer</button></div>`);
   const upd=()=>{const dec={};A.W.forEach((w,j)=>{const c=document.querySelector(`[data-pt="${j}"]`);dec[w.key]=!!(c&&c.checked)});const G=dalleGeom({...o,ptDec:dec});const r=$('#ptRes');if(r&&G)r.innerHTML=`<div class="r"><span>Portée la plus longue</span><b>${N(G.portee,2)} m</b></div><div class="r"><span>Poutres intermédiaires</span><b>${base} → ${G.nPI}</b></div><div class="r"><span>Plancher ${G.ht} cm (minimum ${N(G.need,0)} cm)</span><b>${G.ok?'✔':'⚠️'}</b></div>`};
   document.querySelectorAll('[data-pt]').forEach(c=>c.onchange=upd);upd();return}}
 return wg.apply(this,arguments)}}
async function ptValider(choix){const A=window.__ptA,dec={};if(A)A.W.forEach((w,j)=>{const c=document.querySelector(`[data-pt="${j}"]`);dec[w.key]=choix&&!!(c&&c.checked)});window.__ptDec=dec;plFerme();window.__ptOk=true;await wizGo(1)}
const ptReset=()=>{window.__ptOk=false;window.__ptDec=null};
{const fa=formAssistant;formAssistant=function(){ptReset();return fa.apply(this,arguments)}}
{const wr=wizRead;wizRead=function(){const o=wr.apply(this,arguments);if(window.__ptDec)o.ptDec=window.__ptDec;return o}}
/* contrôle final : appuis retenus, ou plan manquant */
{const mc=murCtrlTxt;murCtrlTxt=function(o){let t=mc(o);try{const G=dalleGeom(o);if(!G||!G.lev.length)return t;const A=ptAnalyse({...o});
 if(G.appuis&&G.appuis.length)t+=`\n• Murs porteurs retenus comme appuis : ${G.appuis.join(', ')} → ${G.nPI} poutre(s) intermédiaire(s)`;
 else if(!A||A.manque)t+=`\n• Murs porteurs non vérifiés (position des murs intérieurs inconnue) : poutres intermédiaires gardées par sécurité. Pour économiser, indique la position des murs à l'étape 2 ou charge le plan de distribution.`}catch(e){}return t}}
/* ---------- lecture des plans : position des murs ---------- */
if(typeof PLSCH!=='undefined'){const MS='"murs":[{"nom":"Mur séjour/chambre","sens":"L" si parallèle à la longueur du bâtiment sinon "l","pos":distance en m entre la face extérieure de la façade parallèle et l\'axe du mur,"deb":distance en m entre la façade perpendiculaire et le début du mur,"len":longueur m,"ep":épaisseur cm}] (murs intérieurs seulement)';
 PLSCH.distrib=PLSCH.distrib.replace(/}$/,','+MS+'}');PLSCH.implant='{"L":m,"l":m,"poteaux":nombre,"axes":[{"nom":"Axe 2","sens":"L"|"l","len":m,"pos":m (distance à la façade parallèle),"deb":m,"ep":cm}]  (murs intérieurs seulement)}';PLSCH.struct=PLSCH.struct.replace(/}$/,',"axes":[{"nom":"Axe 2","sens":"L"|"l","len":m,"pos":m,"deb":m,"ep":cm}] (murs intérieurs porteurs si indiqués)}')}
function ptAppliquerMurs(M,niv){const W=$('#wiz');if(!W||!M||!M.length)return false;let box=null;if(!num(niv))box=W.querySelector('#axes');else{const s=W.querySelector('[name=axEtMode]');if(s&&s.value!=='diff'){s.value='diff';s.dispatchEvent(new Event('change',{bubbles:true}))}box=W.querySelector(`.axN[data-n="${num(niv)}"] .axl`)}
 if(!box)return false;box.querySelectorAll('.axr:not([data-auto])').forEach(r=>{if(!/^(Façade|Pignon)/.test(r.querySelector('[data-a=nom]').value))r.remove()});
 M.forEach(a=>box.insertAdjacentHTML('beforeend',axeRow(a.sens==='L'?'L':'l',a.len,a.nom||'Mur','',a.pos??'',a.deb??'',a.ep?String(a.ep):'')));wizUpd();return true}
