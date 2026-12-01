/* wizux.js — saisie claire dans l'assistant de devis, même pour un débutant :
   - étape 2 (implantation et fondation) : une fiche par mur, sans ouvertures (le soubassement et la fondation n'en ont pas) ;
     les portes et fenêtres se saisissent une seule fois, pièce par pièce, à l'étape 3 (élévation) ;
   - tableau des fondations : une fiche par semelle, amorce ou longrine, chaque case avec son titre ;
   - modèles d'ouvertures (étape 3) : chaque case avec son titre. */
document.head.insertAdjacentHTML('beforeend',`<style>
.wcard{border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:8px;background:#fcfbf9}
html[data-theme=dark] .wcard{background:#1a1f26}
.axr.wcard{display:block}
.wcard .wh{display:flex;gap:8px;align-items:center;margin-bottom:8px}
.wcard .wh .wic{font-size:18px}
.wcard .wh input,.wcard .wh select{flex:1;min-width:0;font-weight:600}
.wcard .wh .wtag{font-size:11.5px;color:var(--mute);white-space:nowrap}
.wgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.wgrid.c2{grid-template-columns:repeat(2,minmax(0,1fr))}
.wgrid+.wgrid{margin-top:8px}
.wgrid label{display:flex;flex-direction:column;justify-content:flex-end;font-size:11.5px;line-height:1.25;color:var(--mute);font-weight:600;min-width:0}
.wcard input:not([type=checkbox]),.wcard select{display:block;width:100%;min-width:0;box-sizing:border-box;padding:8px 7px;border:1px solid var(--line);border-radius:8px;font-size:14px;background:#fff}
.wgrid label input,.wgrid label select{margin-top:3px}
.wsec{font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:var(--mute);font-weight:700;margin:10px 0 4px}
.wcard details{margin-top:8px}.wcard summary{font-size:13px;cursor:pointer;color:var(--mute)}
.wcard .wchk{display:flex;align-items:center;gap:6px;font-size:13px;margin-top:8px}
.wadd{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px}
#wiz .grid3>label.f>span:first-child,#wiz .grid2>label.f>span:first-child{display:flex;align-items:flex-end;min-height:2.6em}
@media (min-width:700px){.wgrid.c4{grid-template-columns:repeat(4,minmax(0,1fr))}}
</style>`);
const wSel=(attr,opts,v)=>`<select ${attr}>${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(v??'')===String(k)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const wIn=(attr,v,ph,dec=true)=>`<input ${attr} ${dec?'inputmode="decimal"':''} value="${esc(v??'')}" placeholder="${esc(ph||'')}">`;
const wDel=(sel,after)=>`<button type="button" class="btn ghost small delb" title="Retirer" onclick="this.closest('${sel}').remove();${after||''}">✕</button>`;

/* ---------- étape 2 : un mur = une fiche (longueur, sens, épaisseur, position) ---------- */
axeRow=function(sens,len,nom,auto,pos,deb,ep){
  const fac=!!auto||/^(Façade avant|Façade arrière|Pignon gauche|Pignon droit)$/.test(String(nom||''));
  return `<div class="axr wcard" ${auto?'data-auto="'+esc(auto)+'"':''}>
   <div class="wh"><span class="wic">${fac?'🏠':'🧱'}</span><input data-a="nom" value="${esc(nom||'')}" placeholder="Nom du mur (ex. mur chambre 1, axe 7)">${wDel('.axr','wizUpd()')}</div>
   <div class="wgrid">
    <label>Longueur entre axes (m)${wIn('data-a="len"',len,'ex. 12')}</label>
    <label>Parallèle à la${wSel('data-a="sens"',[['L','Longueur'],['l','Largeur']],sens||'l')}</label>
    <label>Épaisseur du mur${wSel('data-a="ep"',[['','Auto'],['10','10 cm'],['12','12 cm'],['15','15 cm'],['20','20 cm']],ep||'')}</label>
   </div>
   ${fac?'':`<details${pos||deb?' open':''}><summary>📍 Position sur le plan (facultatif, pour le plan d'implantation)</summary>
    <div class="wgrid c2" style="margin-top:6px"><label>Distance depuis la façade avant ou le pignon gauche (m)${wIn('data-a="pos"',pos,'ex. 4,20')}</label><label>Le mur commence à (m)${wIn('data-a="deb"',deb,'ex. 0')}</label></div></details>`}
  </div>`};
/* plus d'ouvertures par mur : elles se saisissent pièce par pièce à l'étape 3 */
if(typeof murNbO==='function')murNbO=function(){};

/* ---------- tableau des fondations : une fiche par élément ---------- */
const WHA=[['6','HA6'],['8','HA8'],['10','HA10'],['12','HA12'],['14','HA14'],['16','HA16']];
fdRow.sem=(x={})=>`<div class="fdr wcard" data-t="sem">
  <div class="wh"><span class="wic">⬛</span><span class="wtag">Semelle</span><input data-f="nom" value="${esc(x.nom??'')}" placeholder="S1">${wDel('.fdr')}</div>
  <div class="wsec">Dimensions</div>
  <div class="wgrid"><label>Longueur (m)${wIn('data-f="L"',x.L,'ex. 0,80')}</label><label>Largeur (m)${wIn('data-f="l"',x.l,'ex. 0,80')}</label><label>Épaisseur (m)${wIn('data-f="e"',x.e,'ex. 0,30')}</label></div>
  <div class="wsec">Nombre et aciers</div>
  <div class="wgrid"><label>Nombre de semelles${wIn('data-f="n"',x.n,'ex. 8')}</label><label>Aciers${wSel('data-f="d"',WHA,x.d||10)}</label><label>Espacement des aciers (cm)${wIn('data-f="esp"',x.esp,'ex. 15')}</label></div>
  <div class="wgrid c2"><label>Prix de la fouille d'une semelle (FCFA)${wIn('data-f="px"',x.px,'vide = prix par défaut')}</label></div></div>`;
fdRow.am=(x={})=>`<div class="fdr wcard" data-t="am">
  <div class="wh"><span class="wic">▮</span><span class="wtag">Amorce de poteau</span><input data-f="nom" value="${esc(x.nom??'')}" placeholder="A1">${wDel('.fdr')}</div>
  <div class="wsec">Dimensions</div>
  <div class="wgrid"><label>Côté a (m)${wIn('data-f="a"',x.a,'ex. 0,20')}</label><label>Côté b (m)${wIn('data-f="b"',x.b,'ex. 0,20')}</label><label>Hauteur (m)${wIn('data-f="h"',x.h,'ex. 1,20')}</label></div>
  <div class="wsec">Nombre et aciers</div>
  <div class="wgrid"><label>Nombre d'amorces${wIn('data-f="n"',x.n,'ex. 8')}</label><label>Barres (ex. 4HA12)${wIn('data-f="arm"',x.arm,'4HA12',false)}</label><label>Cadres${wSel('data-f="cd"',WHA.slice(0,2),x.cd||6)}</label></div>
  <div class="wgrid c2"><label>Espacement des cadres (cm)${wIn('data-f="ce"',x.ce,'ex. 15')}</label></div></div>`;
fdRow.lon=(x={})=>`<div class="fdr wcard" data-t="lon">
  <div class="wh"><span class="wic">▬</span><span class="wtag">Longrine</span><input data-f="nom" value="${esc(x.nom??'')}" placeholder="L1">${wDel('.fdr')}</div>
  <div class="wsec">Dimensions</div>
  <div class="wgrid"><label>Longueur entre axes (m)${wIn('data-f="len"',x.len,'total des murs')}</label><label>Largeur (m)${wIn('data-f="b"',x.b,'ex. 0,20')}</label><label>Hauteur (m)${wIn('data-f="h"',x.h,'ex. 0,30')}</label></div>
  <div class="wsec">Aciers</div>
  <div class="wgrid"><label>Barres (ex. 4HA12)${wIn('data-f="arm"',x.arm,'4HA12',false)}</label><label>Cadres${wSel('data-f="cd"',WHA.slice(0,2),x.cd||6)}</label><label>Espacement des cadres (cm)${wIn('data-f="ce"',x.ce,'ex. 15')}</label></div></div>`;
{const fh=fdHtml;fdHtml=function(){let h=fh.apply(this,arguments);
  /* les anciennes lignes de titres de colonnes ne servent plus */
  h=h.replace(/<div class="sm mute" style="display:grid;grid-template-columns:[^"]*">(?:<span>[^<]*<\/span>)+<\/div>/g,'');
  h=h.replace(/<div class="note" style="margin-bottom:6px">Recopie le tableau de ton plan de fondation\.[\s\S]*?<\/div>/,
    `<div class="note" style="margin-bottom:6px">Recopie le tableau de ton plan de fondation : une fiche par type de semelle, d'amorce et de longrine. Sans plan, garde les valeurs proposées. L'assistant vérifie tout avec le sol et les charges (BAEL) et corrige si c'est insuffisant, en expliquant chaque changement.</div>`);
  h=h.replace(/<div class="sm" style="font-weight:600;margin:(?:6|10)px 0 2px">([^<]*)<\/div>/g,'<div class="wsec" style="font-size:12.5px;margin-top:12px">$1</div>');
  h=h.replace(/<button type="button" class="btn sec small" onclick="fdAdd\('(sem|am|lon)'\)">([^<]*)<\/button>/g,'<div class="wadd"><button type="button" class="btn sec small" onclick="fdAdd(\'$1\')">$2</button></div>');
  return h}}
/* la longrine sans longueur prend la longueur totale des murs de l'étape 2 */
{const fl=fdLire;fdLire=function(W){const R=fl.apply(this,arguments);try{const L0=sum(readAxes(W),a=>num(a.len));W.querySelectorAll('.fdr[data-t=lon]').forEach(r=>{const o={};r.querySelectorAll('[data-f]').forEach(i=>o[i.dataset.f]=['nom','arm'].includes(i.dataset.f)?i.value.trim():num(i.value));if(!o.len&&L0>0&&(o.b||o.h)&&!R.lon.some(x=>x.nom===o.nom))R.lon.push({...o,len:L0})})}catch(e){}return R}}

/* ---------- étape 3 : modèles d'ouvertures avec un titre sur chaque case ---------- */
olibRow=function(x={}){const o=OTY(x.t||'fc');return `<div class="olr wcard">
  <div class="wh"><input data-l="r" value="${esc(x.r||'')}" placeholder="F5" style="flex:0 0 64px;text-align:center">${wSel('data-l="t" onchange="olibType(this)"',OUV_TYPES.map(o=>[o[0],o[1]]),x.t||'fc')}${wDel('.olr','olibSync()')}</div>
  <div class="wgrid c4"><label>Matériau${wSel('data-l="mat"',OMAT,x.mat||o[5])}</label><label>Largeur (m)${wIn('data-l="L"',x.L!=null?N(x.L):'','ex. 1,20')}</label><label>Hauteur (m)${wIn('data-l="H"',x.H!=null?N(x.H):'','ex. 1,20')}</label><label class="wall" ${o[2]==='fen'?'':'style="display:none"'}>Allège (m)${wIn('data-l="all"',x.all?N(x.all):'','ex. 1')}</label></div>
  <label class="wchk"><input type="checkbox" data-l="gr" ${x.gr?'checked':''}> Grille de protection</label></div>`};

/* ---------- textes de l'étape 2, plus courts ---------- */
{const fa=formAssistant;formAssistant=function(){const r=fa.apply(this,arguments);setTimeout(()=>{try{const W=$('#wiz');if(!W)return;
  const a=W.querySelector('#murAide');if(a)a.innerHTML=`🧱 <b>Murs pour la fondation</b> : la longueur de chaque mur entre axes donne les fouilles, les semelles filantes, les longrines, le soubassement et les chaînages. Ici, <b>pas de portes ni de fenêtres</b> : elles se saisissent à l'étape 3, pièce par pièce, pour l'élévation de chaque niveau.`;
  const s2=W.querySelector('.wstep[data-s="2"]'),n=s2&&[...s2.querySelectorAll('.note')].find(x=>/Relève sur ton plan chaque/.test(x.textContent));
  if(n)n.outerHTML=`<div class="note" style="margin:-4px 0 10px">Les <b>4 façades</b> sont déjà là : mets leur longueur. Ajoute ensuite <b>chaque mur intérieur</b> avec sa longueur entre axes (milieu du mur à milieu du mur).
    <details style="margin-top:6px"><summary style="cursor:pointer">Comment lire mon plan ?</summary><div style="margin-top:6px">Un <b>axe</b> est la ligne qui passe au milieu d'un mur. Sur le plan de fondation ou d'implantation, chaque axe a un nom (A, B, 1, 2…) et une cote. Si tu nommes le mur comme sur ton plan, par exemple « Axe 7 (B à I) », sa position est retrouvée toute seule. Sinon, ouvre « 📍 Position » sous le mur : distance depuis la façade avant (mur dans le sens de la longueur) ou depuis le pignon gauche (mur dans le sens de la largeur). La position ne sert qu'au plan d'implantation ; les quantités n'utilisent que les longueurs.</div></details></div>`}catch(e){console.error(e)}},30);return r}}
/* une porte n'a pas d'allège : la case n'apparaît que pour une fenêtre */
{const ot=olibType;olibType=function(sel){const r=ot.apply(this,arguments);try{const w=sel.closest('.olr').querySelector('.wall');if(w)w.style.display=OTY(sel.value)[2]==='fen'?'':'none'}catch(e){}return r}}
