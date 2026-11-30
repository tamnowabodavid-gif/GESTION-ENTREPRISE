/* i18n.js — langue de l'interface choisie par chaque utilisateur : français, anglais, espagnol, allemand.
   Les textes de l'application sont traduits à l'affichage (dictionnaire i18n-data.js) ; les données saisies ne sont pas touchées.
   Les documents officiels (PDF des devis, factures, contrats…) restent en français. */
const LANGS={fr:['🇫🇷','Français'],en:['🇬🇧','English'],es:['🇪🇸','Español'],de:['🇩🇪','Deutsch']};
let LANG=(()=>{try{const l=localStorage.getItem('ge_lang');return LANGS[l]?l:'fr'}catch(e){return 'fr'}})();
let TRD=null,TRP=null;
const NUMRE=/\d+(?:[.,\u00a0\u202f ]\d+)*/g;
function trBuild(){TRD=new Map();TRP=[];const D=window.I18N;if(LANG==='fr'||!D||!D[LANG])return;
  D.keys.forEach((k,i)=>{const v=D[LANG][i];if(!v)return;if(k.includes('%s')){const re=new RegExp('^'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/%s/g,'([\\s\\S]+?)').replace(/#/g,'(\\d+(?:[.,\\u00a0\\u202f ]\\d+)*)')+'$');TRP.push([re,v])}else TRD.set(k,v)})}
function trCore(c,d){let v=TRD.get(c);if(v!=null)return v;if(d>3)return null;
  const nums=[],k=c.replace(NUMRE,x=>{nums.push(x);return '#'});if(nums.length){v=TRD.get(k);if(v!=null){let i=0;return v.replace(/#/g,()=>nums[i++]??'#')}}
  const e=c.match(/^([^\p{L}\p{N}«(%]+)([\p{L}«(%][\s\S]*)$/u);if(e){const r=trCore(e[2],d+1);if(r!=null)return e[1]+r}
  const p=c.match(/^([\s\S]*?\S)(\s*[:…·*!?.]+)$/);if(p){const r=trCore(p[1],d+1);if(r!=null)return r+p[2]}
  for(const[re,v2]of TRP){const m=c.match(re);if(m){let i=1;return v2.replace(/%s|#/g,()=>m[i++]??'')}}
  if(c.includes(' · ')){let ch=false;const P=c.split(' · ').map(x=>{const r=trCore(x,d+1);if(r!=null){ch=true;return r}return x});if(ch)return P.join(' · ')}
  return trDate(c)}
/* dates écrites en toutes lettres (« lundi 30 novembre ») */
const FRJ=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],FRM=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const LJ={en:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],es:['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],de:['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag']};
const LM={en:['January','February','March','April','May','June','July','August','September','October','November','December'],es:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],de:['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']};
const FRMC=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
function trDate(c){const W=c.toLowerCase().match(/[a-zàâäéèêëîïôöûüç.]+/g);if(!W)return null;const ok=W.every(w=>FRJ.includes(w)||FRM.includes(w)||FRMC.includes(w)||w==='à'||w==='le');if(!ok)return null;
  let r=c;FRJ.forEach((j,i)=>r=r.replace(new RegExp('\\b'+j+'\\b','gi'),LJ[LANG][i]));FRM.forEach((m,i)=>r=r.replace(new RegExp(m+'(?![\\p{L}])','giu'),LM[LANG][i]));FRMC.forEach((m,i)=>r=r.split(m).join(LM[LANG][i].slice(0,3)+'.'));return r.replace(/\bà\b/g,LANG==='en'?'at':LANG==='es'?'a las':'um')}
function tr(s){if(LANG==='fr'||s==null)return s;if(!TRD)trBuild();const t=String(s),m=t.match(/^(\s*)([\s\S]*?)(\s*)$/);if(!m[2])return t;
  if(m[2].includes('\n'))return m[1]+m[2].split('\n').map(x=>tr(x)).join('\n')+m[3];const r=trCore(m[2],0);return r==null?t:m[1]+r+m[3]}
window.tr=tr;
/* ---------- traduction de l'écran ---------- */
const ORIG=new WeakMap(),TA=['placeholder','title','aria-label'];
const skip=el=>!el||el.closest('script,style,textarea,[contenteditable],.notr');
function trText(n){const p=n.parentElement;if(skip(p))return;const o=ORIG.get(n);let fr=n.nodeValue;if(o&&n.nodeValue===o.t)fr=o.f;const t=tr(fr);ORIG.set(n,{f:fr,t});if(t!==n.nodeValue)n.nodeValue=t}
function trAttr(el){if(!el||el.closest('script,style,.notr'))return;TA.forEach(a=>{if(!el.hasAttribute(a))return;const k='__i18n_'+a,o=el[k],v=el.getAttribute(a);let fr=v;if(o&&v===o.t)fr=o.f;const t=tr(fr);el[k]={f:fr,t};if(t!==v)el.setAttribute(a,t)})}
function trTree(root){if(LANG==='fr'&&!trTree.was)return;if(root.nodeType===3){trText(root);return}if(root.nodeType!==1&&root.nodeType!==9)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n=root.nodeType===1?root:w.nextNode();while(n){if(n.nodeType===3)trText(n);else if(n.attributes&&n.attributes.length)trAttr(n);n=w.nextNode()}}
let trQ=new Set(),trT=false;
const trObs=new MutationObserver(L=>{if(LANG==='fr'&&!trTree.was)return;L.forEach(m=>{if(m.type==='childList')m.addedNodes.forEach(x=>trQ.add(x));else trQ.add(m.target)});
  if(!trT){trT=true;queueMicrotask(()=>{trT=false;const Q=[...trQ];trQ.clear();Q.forEach(x=>{if(x.isConnected)trTree(x)})})}});
trObs.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:TA});
/* boîtes de dialogue du système */
{const c0=window.confirm.bind(window),a0=window.alert.bind(window),p0=window.prompt.bind(window);window.confirm=m=>c0(tr(m));window.alert=m=>a0(tr(m));window.prompt=(m,d)=>p0(tr(m),d)}
/* ---------- choisir sa langue ---------- */
function setLang(l,keep){if(!LANGS[l])return;const was=LANG!=='fr';LANG=l;TRD=null;try{localStorage.setItem('ge_lang',l)}catch(e){}document.documentElement.lang=l;trTree.was=was||l!=='fr';
  if(!keep&&typeof TEAM!=='undefined'&&TEAM.on&&typeof pfMoi==='function'&&typeof save==='function'){const p=pfMoi()||{};if(p.lang!==l){const lien=!TEAM.admin?{uid:TEAM.user.uid,employeId:(TEAM.me||{}).employeId||'',interv:(TEAM.me||{}).interv||[],role:(TEAM.me||{}).role||''}:{role:'gerant'};save('profils',{...p,...lien,id:pfId(),lang:l}).catch(()=>{})}}
  trTree(document.body);if(typeof scheduleRender==='function')scheduleRender()}
function formLangue(){const h=`<h2>🌐 Langue · Language · Idioma · Sprache</h2><div class="list">${Object.entries(LANGS).map(([k,[f,n]])=>`<button class="it click notr" style="width:100%;border:0;background:${LANG===k?'var(--acc2)':'transparent'};text-align:left;font-size:16px;padding:12px" onclick="setLang('${k}');langFermer()">${f} ${n}${LANG===k?' ✓':''}</button>`).join('')}</div>
  <div class="sm mute" style="margin-top:8px">Les documents officiels (devis, factures, contrats, reçus) restent en français.</div><button class="btn sec block" style="margin-top:10px" onclick="langFermer()">OK</button>`;
  let r=document.getElementById('langRoot');if(!r){r=document.createElement('div');r.id='langRoot';document.body.appendChild(r)}r.innerHTML=`<div class="modal-bg" style="z-index:1300" onclick="if(event.target===this)langFermer()"><div class="modal">${h}</div></div>`}
function langFermer(){const r=document.getElementById('langRoot');if(r)r.innerHTML=''}
/* bouton de langue : écran de connexion, Mon compte, menu */
new MutationObserver(()=>{const m=document.querySelector('#modalRoot .modal');if(!m||m.querySelector('.langb'))return;if(m.querySelector('#lgTel,#lgMail')||/Mon compte|My account|Mi cuenta|Mein Konto/.test((m.querySelector('h2')||{}).textContent||''))
  m.querySelector('h2').insertAdjacentHTML('afterend',`<button class="btn ghost small langb notr" style="margin:-6px 0 8px" onclick="formLangue()">${LANGS[LANG][0]} ${LANGS[LANG][1]} · 🌐</button>`)}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',()=>{if(typeof menuItems!=='function')return;const mi=menuItems;menuItems=function(){const T=mi(),a=T.find(x=>x[0]==='Assistance');(a?a[1]:T[T.length-1][1]).unshift({ic:'🌐',l:'Langue',f:'formLangue()'});return T}});
/* la langue choisie suit la personne sur ses autres appareils */
setInterval(()=>{try{if(typeof TEAM!=='undefined'&&TEAM.on&&typeof pfMoi==='function'){const p=pfMoi();if(p&&p.lang&&p.lang!==LANG&&!setLang.vu){setLang.vu=1;setLang(p.lang,true)}else if(p)setLang.vu=1}}catch(e){}},3000);
document.documentElement.lang=LANG;if(LANG!=='fr'){trTree.was=true;document.addEventListener('DOMContentLoaded',()=>trTree(document.body))}
