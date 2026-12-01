/* fdprop.js — proposition d'ajustement des fondations avant de créer le devis.
   Le tableau (saisi ou lu sur le plan) est indicatif : on le compare aux minimums calculés selon le sol, les niveaux et les charges (BAEL).
   Chaque correction est proposée avec sa raison et une case à cocher ; les éléments surdimensionnés sont aussi signalés. */
const FDK={L:['longueur','m'],l:['largeur','m'],e:['épaisseur','m'],a:['côté a','m'],b:['côté b / largeur','m'],h:['hauteur','m'],len:['longueur','m'],d:['aciers HA','HA'],esp:['espacement des aciers','cm'],cd:['cadres HA','HA'],ce:['espacement des cadres','cm'],arm:['armatures','']};
const FDWHY={sem:{L:'Côté minimum ou surface d\'appui demandés par la portance du sol',l:'Côté minimum ou surface d\'appui demandés par la portance du sol',e:'Rigidité : épaisseur ≥ (débord ÷ 4) + 5 cm',d:'Ferraillage minimal (BAEL)',esp:'Espacement maximal des aciers (BAEL)'},
 am:{a:'Section minimale des poteaux selon les charges',b:'Section minimale des poteaux selon les charges',arm:'Aciers minimaux des poteaux',cd:'Cadres minimaux',ce:'Espacement maximal des cadres'},
 lon:{b:'Section minimale du chaînage bas',h:'Section minimale du chaînage bas',arm:'Aciers minimaux du chaînage',cd:'Cadres minimaux',ce:'Espacement maximal des cadres'}};
const fdFmt=(k,v)=>{const u=(FDK[k]||['',''])[1];return v==null||v===''?'vide':u==='m'?N(num(v),2)+' m':u==='cm'?N(num(v))+' cm':u==='HA'?'HA'+num(v):String(v)};
const fdAjBrut=fdAjuster;
function fdPropose(p){const out=[];if(!p||!p.fond||p.fdAuto==='non')return out;const O=p.fond,r=fdAjBrut(p),F=r.F,eq=(a,b)=>(typeof a==='number'||typeof b==='number')?num(a)===num(b):String(a??'')===String(b??'');
 ['sem','am','lon'].forEach(t=>(F[t]||[]).forEach((x,i)=>{const o=(O[t]||[])[i]||{};Object.keys(x).forEach(k=>{if(!FDK[k]||eq(x[k],o[k]))return;let nv=x[k];if((k==='esp'||k==='ce')&&num(nv)){nv=[25,20,15,12.5,10,7.5,5].find(v=>v<=num(nv)+1e-9)||num(nv);if(num(o[k])&&nv>=num(o[k]))return}out.push({key:`${t}:${i}:${k}`,t,i,nom:x.nom||o.nom,k,old:o[k],nv,dir:'up',why:(FDWHY[t]||{})[k]||'Minimum calculé selon le sol',on:true})})}));
 /* surdimensionnement : béton et acier en trop */
 try{const m=fdMinima(p);if(m){const D=m.RD,r2=x=>Math.ceil(x*20-1e-9)/20,aR=(D.sem_a||60)/100,amin=r2(Math.max(0.6,0.8*aR)),has=(t,i,k)=>out.some(z=>z.key===`${t}:${i}:${k}`);
  const S=F.sem||[],nTot=S.reduce((a,s)=>a+num(s.n),0),Sp=S.reduce((a,s)=>a+num(s.n)*num(s.L)*num(s.l),0),Sr=nTot*aR*aR;
  if(S.length&&Sr>0&&Sp>1.4*Sr){const k=Math.sqrt(1.15*Sr/Sp);S.forEach((s,i)=>['L','l'].forEach(c=>{if(has('sem',i,c))return;const v=Math.max(amin,r2(num(s[c])*k));if(v<num(s[c])-0.04)out.push({key:`sem:${i}:${c}`,t:'sem',i,nom:s.nom,k:c,old:s[c],nv:v,dir:'down',why:`Surface d'appui ${N(Sp/Sr*100,0)} % du besoin : réduction possible en gardant 15 % de sécurité`,on:false})}))}
  const aAm=Math.max(...((F.am||[]).length?F.am.map(a=>num(a.a)):[(D.am_b||D.pot_b||15)/100]));
  S.forEach((s,i)=>{if(has('sem',i,'e'))return;const Ls=Math.max(...['L','l'].map(c=>{const z=out.find(q=>q.key===`sem:${i}:${c}`);return z?num(z.nv):num(s[c])})),eN=r2(Math.max((D.sem_h||25)/100,(Ls-aAm)/4+0.05));if(num(s.e)>eN+0.1)out.push({key:`sem:${i}:e`,t:'sem',i,nom:s.nom,k:'e',old:s.e,nv:eN,dir:'down',why:'Épaisseur supérieure à ce que demande la rigidité',on:false})});
  (F.lon||[]).forEach((l,i)=>[['b',(D.lon_b||15)/100],['h',(D.lon_h||20)/100]].forEach(([c,mn])=>{if(!has('lon',i,c)&&num(l[c])>1.5*mn)out.push({key:`lon:${i}:${c}`,t:'lon',i,nom:l.nom,k:c,old:l[c],nv:r2(mn),dir:'down',why:'Section nettement plus forte que le minimum calculé',on:false})}))}}catch(e){console.error(e)}
 /* espacements arrondis vers le bas aux valeurs de chantier */
 out.forEach(z=>{if(['esp','ce'].includes(z.k)){const v=num(z.nv),r=[7.5,10,12.5,15,20,25,30].filter(x=>x<=v+1e-9).pop();if(r)z.nv=r}});
 return out}
/* le calcul applique seulement les propositions acceptées (devis créés avant : comportement d'origine) */
fdAjuster=function(p){if(!p||!p.fdDec)return fdAjBrut(p);const F=JSON.parse(JSON.stringify(p.fond||{sem:[],am:[],lon:[]})),notes=[];
 fdPropose(p).forEach(z=>{const ok=z.key in p.fdDec?p.fdDec[z.key]:z.dir==='up';if(!ok||!F[z.t]||!F[z.t][z.i])return;F[z.t][z.i][z.k]=z.nv;notes.push(`${z.nom} : ${FDK[z.k][0]} ${fdFmt(z.k,z.old)} → ${fdFmt(z.k,z.nv)}`)});
 const m=fdMinima(p);return{F,notes,sol:m&&m.sol}};
/* écran de proposition, juste avant le contrôle final */
{const wg=wizGo;wizGo=async function(d){if(d>0&&wizStep===WSTEPS&&!window.__fdOk){const o=wizRead();delete o.fdDec;const P=fdPropose(o);
  if(P.length){window.__fdP=P;const sol=[o.d_solNat||o.sol,num(o.d_solPort)?'portance '+N(num(o.d_solPort))+' bar':'',num(o.etages)?'R+'+num(o.etages):'plain-pied'].filter(Boolean).join(' · ');
   const up=P.filter(z=>z.dir==='up'),dn=P.filter(z=>z.dir==='down'),row=(z,j)=>`<label class="row" style="gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--line)"><input type="checkbox" data-fz="${j}" ${z.on?'checked':''} style="margin-top:3px"><span style="flex:1"><b class="sm">${esc(z.nom||'')} – ${FDK[z.k][0]}</b> <span class="sm">${fdFmt(z.k,z.old)} → <b>${fdFmt(z.k,z.nv)}</b> ${z.dir==='up'?'↑':'↓'}</span><div class="sm mute">${esc(z.why)}</div></span></label>`;
   plBox(`<h3>🏗️ Proposition d'ajustement des fondations</h3><div class="sm mute">Ton tableau est indicatif. Il a été comparé aux calculs du sol (${esc(sol)}). Coche ce que tu acceptes.</div>
    ${up.length?`<div class="subh" style="margin-top:10px">À renforcer (${up.length}) – manquant ou trop faible</div>${up.map(z=>row(z,P.indexOf(z))).join('')}`:''}
    ${dn.length?`<div class="subh" style="margin-top:10px">Surdimensionné (${dn.length}) – économie possible</div><div class="sm mute">Non coché par défaut : à toi de décider.</div>${dn.map(z=>row(z,P.indexOf(z))).join('')}`:''}
    <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap"><button class="btn ghost" onclick="plFerme()">← Revenir</button><button class="btn sec" onclick="fdValider(false)">Garder mon tableau</button><button class="btn" onclick="fdValider(true)">✓ Valider et continuer</button></div>`);return}
  window.__fdDec=null}
 return wg.apply(this,arguments)}}
async function fdValider(choix){const P=window.__fdP||[],box=$('#viewerRoot'),dec={};P.forEach((z,j)=>{const c=box.querySelector(`[data-fz="${j}"]`);dec[z.key]=choix&&!!(c&&c.checked)});
 window.__fdDec=dec;plFerme();window.__fdOk=true;try{await wizGo(1)}finally{window.__fdOk=false;window.__fdDec=null}}
{const wr=wizRead;wizRead=function(){const o=wr.apply(this,arguments);if(window.__fdDec)o.fdDec=window.__fdDec;return o}}
{const fc=fdCtrlTxt;fdCtrlTxt=function(o){let t=fc(o);try{if(o&&o.fdDec){const P=fdPropose(o),ref=P.filter(z=>z.dir==='up'&&o.fdDec[z.key]===false);if(ref.length)t+=`\n• ⚠️ ${ref.length} renforcement(s) refusé(s) : ${ref.slice(0,4).map(z=>z.nom+' '+FDK[z.k][0]).join(', ')} – fondation sous ta responsabilité`}}catch(e){}return t}}
