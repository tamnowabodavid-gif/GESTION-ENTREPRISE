/* signes.js — trois façons de signer un document : signature seule, cachet seul, signature + cachet (image unique) */
let SIGMODE='both';
const SIGLAB={sig:'✍️ Signature seule',cachet:'🔴 Cachet seul',both:'✍️🔴 Signature et cachet'};
sigImgs=function(doc,x,y,w,h){const add=(src,X,Y,mw,mh)=>{if(!src)return;try{const p=doc.getImageProperties(src);let ww=mw,hh=mw*p.height/p.width;if(hh>mh){hh=mh;ww=mh*p.width/p.height}doc.addImage(src,'PNG',X+(mw-ww)/2,Y+(mh-hh)/2,ww,hh)}catch(e){}};
  if(SIGMODE==='sig')add(S.sig,x+2,y,w*0.8,h);
  else if(SIGMODE==='cachet')add(S.cachet,x+w/2-(h+8)/2,y-4,h+8,h+8);
  else if(S.sigcachet)add(S.sigcachet,x,y-5,w,h+10);
  else{if(!NOCACHET)add(S.cachet,x+w-h-2,y-2,h+4,h+4);add(S.sig,x+3,y+1,w*0.6,h-2)}};
signerEtCacheter=async function(fn,mode='both'){const ok=mode==='sig'?!!S.sig:mode==='cachet'?!!S.cachet:!!(S.sigcachet||S.sig||S.cachet);
  if(!ok){toast(mode==='sig'?'Enregistre d\'abord ta signature.':mode==='cachet'?'Enregistre d\'abord ton cachet.':'Enregistre d\'abord ta signature avec cachet.');formSig(()=>signerEtCacheter(fn,mode));return}
  SIGMODE=mode;SIGN=true;try{await fn()}finally{SIGN=false;SIGMODE='both'}};
const spS=savePdf;savePdf=async function(doc,filename){const gen=lastGen,signed=SIGN,mode=SIGMODE;const r=spS(doc,filename);
  const m=document.querySelector('#modalRoot .modal');if(m){const lab=m.querySelector('.pst.ok');if(lab&&signed)lab.textContent=SIGLAB[mode]+' ajouté(e)';
    const b=m.querySelector('#pdfSign');if(b&&gen){b.outerHTML=`<div class="sm mute" style="margin:12px 0 4px">Ajouter au document :</div><div class="sig3">${['sig','cachet','both'].map(k=>`<button type="button" class="btn sec" data-m="${k}">${SIGLAB[k]}</button>`).join('')}</div>`;
      m.querySelectorAll('.sig3 button').forEach(x=>x.onclick=()=>signerEtCacheter(gen,x.dataset.m))}}
  return r};
