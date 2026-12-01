/* standing.js — second œuvre en 3 standings (standard, moyen standing, haut standing), choisi pour le devis,
   modifiable lot par lot (exceptions), avec un comparatif des 3 prix pour le client. */
CARREAUX.splice(CARREAUX.length-1,0,['60120','60 × 120 grand format rectifié','rv-60120',0.6,1.2,7]);
const STN={std:'Standard',moy:'Moyen standing',haut:'Haut standing'};
const STLOTS=[['carr','Carrelage et faïence'],['men','Menuiseries'],['plaf','Plafonds'],['peint','Peinture'],['san','Sanitaires'],['elec','Appareillage et luminaires'],['end','Enduits']];
const ST={
 std:{carr:{c:{sejour:'4040',sam:'4040',chambre:'4040',couloir:'4040',bureau:'4040',cuisine:'4040',douche:'3030a',wc:'3030a',buanderie:'3030a',veranda:'4040a',magasin:'4040',autre:'4040'},fh:{douche:1.5,wc:1.2,cuisine:0.6,buanderie:1.2},fa:'2540'},
  men:{porte:'me-porte-iso',fen:'me-fen-naco',quinc:'std',placard:'non'},plaf:'bo-cp5',peint:{gamme:'pe-eau',liss:0,satin:'non'},san:'std',elec:{appar:'std',lum:'reglette'},end:{bag:'non'}},
 moy:{carr:{c:{sejour:'6060',sam:'6060',chambre:'4545',couloir:'6060',bureau:'4545',cuisine:'4545',douche:'3030a',wc:'3030a',buanderie:'3030a',veranda:'4040a',magasin:'4040',autre:'4545'},fh:{douche:2.1,wc:1.5,cuisine:0.6,buanderie:1.2},fa:'3060'},
  men:{porte:'me-porte-iso',fen:'me-fen-alu',quinc:'moy',placard:'chambres'},plaf:'to-lambris',peint:{gamme:'pe-pantex800',liss:60,satin:'non'},san:'moy',elec:{appar:'moy',lum:'plafonnier'},end:{bag:'non'}},
 haut:{carr:{c:{sejour:'60120',sam:'60120',chambre:'6060',couloir:'6060',bureau:'6060',cuisine:'6060',douche:'3030a',wc:'3030a',buanderie:'4040a',veranda:'4040a',magasin:'4545',autre:'6060'},fh:{douche:'H',wc:'H',cuisine:1.2,buanderie:1.5},fa:'3060'},
  men:{porte:'me-porte-massif',fen:'me-fen-alu-hg',quinc:'haut',placard:'chambres'},plaf:'to-staff',peint:{gamme:'pe-pantex1300',liss:100,satin:'oui'},san:'haut',elec:{appar:'haut',lum:'spots'},end:{bag:'oui'}}};
const stLvl=(o,lot)=>{const x=o['d_st_'+lot];return x&&x!=='auto'?x:(o.standing||'moy')};
const stDesc=lv=>{const s=ST[lv];return[`Carrelage : séjour ${CARREAUX.find(c=>c[0]===s.carr.c.sejour)[1]}, chambres ${CARREAUX.find(c=>c[0]===s.carr.c.chambre)[1]} ; faïence des douches ${s.carr.fh.douche==='H'?'toute hauteur':s.carr.fh.douche+' m'}`,`Menuiseries : ${s.men.porte==='me-porte-massif'?'portes bois massif':'portes isoplanes'}, ${({'me-fen-naco':'fenêtres naco','me-fen-alu':'fenêtres alu coulissantes','me-fen-alu-hg':'fenêtres alu haut de gamme'})[s.men.fen]}`,`Plafonds : ${({'bo-cp5':'contreplaqué','to-lambris':'lambris PVC','to-staff':'staff'})[s.plaf]}`,`Peinture : ${({'pe-eau':'peinture à eau économique','pe-pantex800':'Seigneurie Pantex 800','pe-pantex1300':'Seigneurie Pantex 1300'})[s.peint.gamme]||s.peint.gamme}${s.peint.liss?`, lissage de ${s.peint.liss} % des murs`:''}${s.peint.satin==='oui'?', finition satinée partout':''}`,`Sanitaires et appareillage : gamme ${STN[lv].toLowerCase()}`,`Éclairage : ${({reglette:'réglettes LED',plafonnier:'plafonniers LED',spots:'spots encastrés + plafonniers'})[s.elec.lum]}`]};
/* ---------- application sur les données (comparatif) ---------- */
function stParams(p,lvG){const o=JSON.parse(JSON.stringify(p));o.standing=lvG;const H=num(o.H)||3;
 const L=lot=>ST[stLvl(o,lot)];
 {const c=L('carr').carr;(o.pieces||[]).forEach(r=>{if(c.c[r.type])r.carreau=c.c[r.type];const f=c.fh[r.type];if(f!=null)r.fh=f==='H'?H:f;if(num(r.fh)>0)r.faience=c.fa})}
 {const m=L('men').men;o.d_porteInt=m.porte;o.d_fenType=m.fen;o.d_quinc=m.quinc;o.d_placard=m.placard;(o.ouvLib||[]).forEach(x=>{if(x.t==='pc')x.mat=m.porte;if(['fs','fc','fk'].includes(x.t))x.mat=m.fen})}
 o.d_plaf=L('plaf').plaf;{const g=L('peint').peint;o.d_gamme=g.gamme;o.d_liss=String(g.liss);o.d_satinTout=g.satin}
 o.d_sanit=L('san').san;{const e=L('elec').elec;o.d_appar=e.appar;o.d_lumType=e.lum}o.d_bagAngle=L('end').end.bag;return o}
/* ---------- application à l'écran de l'assistant ---------- */
function stUI(lot){const W=$('#wiz');if(!W)return;const o={standing:(W.querySelector('[name=standing]')||{}).value||'moy'};W.querySelectorAll('[name^=d_st_]').forEach(e=>o[e.name]=e.value);
 const set=(n,v)=>{const e=W.querySelector(`[name="${n}"]`);if(!e)return;if(e.tagName==='SELECT'&&![...e.options].some(x=>x.value===String(v)))e.insertAdjacentHTML('beforeend',`<option value="${esc(v)}">${esc(v)}</option>`);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
 const H=num((W.querySelector('[name=H]')||{}).value)||3,lots=lot?[lot]:STLOTS.map(x=>x[0]);
 lots.forEach(k=>{const s=ST[stLvl(o,k)];
  if(k==='carr'){Object.entries(s.carr.c).forEach(([t,c])=>{if(PIECE_DEF[t])PIECE_DEF[t][0]=c});Object.entries(s.carr.fh).forEach(([t,f])=>{if(PIECE_DEF[t])PIECE_DEF[t][1]=f==='H'?H:f});
   W.querySelectorAll('#pieces .pcard').forEach(c=>{const t=c.querySelector('[data-p=type]').value,cs=c.querySelector('[data-p=carreau]'),fh=c.querySelector('[data-p=fh]'),fa=c.querySelector('[data-p=faience]');if(s.carr.c[t]&&cs)cs.value=s.carr.c[t];const f=s.carr.fh[t];if(f!=null&&fh)fh.value=f==='H'?H:f;if(fa&&num(fh&&fh.value)>0)fa.value=s.carr.fa})}
  if(k==='men'){set('d_quinc',s.men.quinc);set('d_placard',s.men.placard);set('mqPorte',s.men.porte);set('mqFen',s.men.fen);set('d_porteInt',s.men.porte);set('d_fenType',s.men.fen);W.querySelectorAll('#olib .olr').forEach(r=>{const t=r.querySelector('[data-l=t]').value,m=r.querySelector('[data-l=mat]');if(t==='pc')m.value=s.men.porte;if(['fs','fc','fk'].includes(t))m.value=s.men.fen})}
  if(k==='plaf'){set('mqPlaf',s.plaf);set('d_plaf',s.plaf)}
  if(k==='peint'){set('d_gamme',s.peint.gamme);set('d_liss',String(s.peint.liss));set('d_satinTout',s.peint.satin)}
  if(k==='san')set('d_sanit',s.san);
  if(k==='elec'){set('d_appar',s.elec.appar);set('d_lumType',s.elec.lum)}
  if(k==='end')set('d_bagAngle',s.end.bag)});
 const d=$('#stDesc');if(d)d.innerHTML=stDesc(o.standing).map(x=>`<div class="sm">• ${esc(x)}</div>`).join('');if(typeof wizUpd==='function')wizUpd()}
{const fa=formAssistant;formAssistant=function(){const r=fa.apply(this,arguments);setTimeout(()=>{try{const W=$('#wiz'),s3=W&&W.querySelector('.wstep[data-s="3"]');if(!s3||W.querySelector('[name=standing]'))return;const h=s3.querySelector('h3');
  h.insertAdjacentHTML('afterend',`<div class="f" style="border:2px solid var(--brand,#e67e22);border-radius:12px;padding:10px;margin:0 0 12px"><span class="lbl">⭐ Standing des finitions (second œuvre)</span><select name="standing" onchange="stUI()">${opt(Object.entries(STN),'moy')}</select>
   <div id="stDesc" style="margin-top:6px"></div><div class="sm mute" style="margin-top:4px">Le standing règle le carrelage, la faïence, les menuiseries, les plafonds, la peinture, les sanitaires et l'éclairage. Tout reste modifiable ensuite ; un lot peut avoir son propre standing à l'étape 6 (« Standing par lot »).</div></div>`);
  ['mqFen'].forEach(n=>{const e=W.querySelector(`[name=${n}]`);if(e&&![...e.options].some(x=>x.value==='me-fen-alu-hg'))e.insertAdjacentHTML('beforeend','<option value="me-fen-alu-hg">Alu haut de gamme</option>')});
  W.addEventListener('change',e=>{if(e.target.name&&e.target.name.startsWith('d_st_'))stUI(e.target.name.slice(5))});stUI()}catch(e){console.error(e)}},20);return r}}
/* ---------- comparatif des 3 standings ---------- */
function stComparer(did){const d=S.devis.find(x=>x.id===did),p=d&&d.params;if(!p)return;const so=/^(Enduits|Chapes|Menuiseries|Peinture|Plomberie|Électricité|Charpente)/;
 const R=Object.keys(STN).map(lv=>{const q=stParams(p,lv),lots=genDevis(q),t=totDevis({...d,lots}),so2=sum(lots.filter(l=>so.test(l.nom)),l=>sum(l.lignes.filter(z=>!z.off),z=>z.pct!=null?0:num(z.qte)*num(z.pu)));return{lv,t,so2,lots,q}});
 const Sf=sum((p.pieces||[]),r=>num(r.L)*num(r.l))||num(p.L)*num(p.l)*(num(p.etages)+1),cur=p.standing||'moy';
 const h=`<div class="sm mute" style="margin-bottom:8px">Même projet, même gros œuvre : seul le second œuvre change. Les lots que tu as mis en exception gardent leur standing.</div>
  <div style="overflow:auto"><table class="sm" style="width:100%;border-collapse:collapse"><tr><th></th>${R.map(x=>`<th style="text-align:right;padding:4px">${STN[x.lv]}${x.lv===cur?' ✓':''}</th>`).join('')}</tr>
  <tr style="border-top:1px solid var(--line)"><td>Second œuvre (fournitures + main-d'œuvre)</td>${R.map(x=>`<td style="text-align:right;padding:4px">${F(x.so2)}</td>`).join('')}</tr>
  <tr style="border-top:1px solid var(--line)"><td><b>Total HT du devis</b></td>${R.map(x=>`<td style="text-align:right;padding:4px"><b>${F(x.t.ht)}</b></td>`).join('')}</tr>
  <tr style="border-top:1px solid var(--line)"><td>Prix au m² de plancher</td>${R.map(x=>`<td style="text-align:right;padding:4px">${F(Math.round(x.t.ht/Math.max(1,Sf)))}</td>`).join('')}</tr>
  <tr style="border-top:1px solid var(--line)"><td>Écart avec ${STN[cur].toLowerCase()}</td>${R.map(x=>{const b=R.find(y=>y.lv===cur).t.ht,e=x.t.ht-b;return `<td style="text-align:right;padding:4px">${e?(e>0?'+':'')+F(e):'—'}</td>`}).join('')}</tr></table></div>
  ${R.map(x=>`<details style="margin-top:6px"><summary class="sm"><b>${STN[x.lv]}</b> : ce qui est compris</summary>${stDesc(x.lv).map(s=>`<div class="sm">• ${esc(s)}</div>`).join('')}</details>`).join('')}`;
 window.__stR=R;openForm({title:'⭐ Comparatif des 3 standings',fields:[{type:'html',html:h},{k:'lv',label:'Changer le standing de ce devis',type:'select',opts:[['','Garder '+STN[cur].toLowerCase()],...Object.entries(STN).filter(([k])=>k!==cur)]}],submit:'Valider',
  onSave:async o=>{if(!o.lv)return;const x=window.__stR.find(y=>y.lv===o.lv);await save('devis',{...d,lots:x.lots,params:x.q});toast(`Devis passé en ${STN[o.lv].toLowerCase()}`)}})}
{const de=devisEditor;devisEditor=function(ch,d){const h=de(ch,d);if(!d.params||!d.params.L)return h;return h.replace('<button class="btn ghost small" onclick="ui.devisId=null;render()">← Tous les devis</button>',`<button class="btn ghost small" onclick="ui.devisId=null;render()">← Tous les devis</button><button class="btn sec small" onclick="stComparer('${d.id}')">⭐ Standings${d.params.standing?' ('+STN[d.params.standing]+')':''}</button>`)}}
/* ---------- catalogue des 3 standings : produit, prix, qualité et durabilité, rendu, source ---------- */
const STCAT=[
 ['Carrelage de sol',[
  ['std','rv-4040','Céramique standard 40 × 40','Émail mince : se raye et s\'use dans les passages ; 8 à 10 ans','Simple, joints bien visibles','Marché Douala : 4 000 à 7 000 F/m²'],
  ['moy','rv-6060','Grès cérame 60 × 60','Faible porosité, résiste à l\'eau et à l\'usure ; 15 à 20 ans','Moderne, moins de joints, pièces plus grandes à l\'œil','Marché Douala : 7 000 à 12 000 F/m²'],
  ['haut','rv-60120','Grand format 60 × 120 rectifié / imitation bois','Grès cérame épais, joints de 2 mm ; 25 ans et plus','Sol continu aspect pierre ou parquet, très haut de gamme','Imitation bois, Douala : 10 000 à 18 000 F/m²']]],
 ['Faïence murale',[
  ['std','rv-faience','Faïence 25 × 40, hauteur 1,50 m en douche','Correcte en zone humide, joints nombreux','Classique','Céramique standard : 4 000 à 7 000 F/m²'],
  ['moy','rv-faience3060','Faïence 30 × 60, hauteur 2,10 m','Meilleure tenue, moins de joints','Salle d\'eau soignée','Prix estimé, à vérifier'],
  ['haut','rv-faience3060','Faïence 30 × 60 rectifiée toute hauteur','Toute la douche protégée de l\'eau','Salle de bain d\'hôtel','Prix estimé, à vérifier']]],
 ['Peinture',[
  ['std','pe-eau','Peinture à eau économique (seau 25 kg)','Couvre mal (3 couches), ne se lave pas, farine ; 2 à 3 ans','Mat terne, traces visibles','Annonce Douala : 25 000 F le seau'],
  ['moy','pe-pantex800','Seigneurie Pantex 800 (seau 30 kg)','Bonne opacité, intérieur et extérieur ; 4 à 5 ans','Mat propre et uniforme','53 000 à 68 000 F (nuances.cm, Siobati)'],
  ['haut','pe-pantex1300','Seigneurie Pantex 1300 + finition satinée','Haut rendement, résiste à l\'humidité et au vieillissement ; 6 à 8 ans','Teintes nettes, murs lavables, aspect satiné','65 000 F en promotion, 87 500 F prix normal (nuances.cm)']]],
 ['Plafonds',[
  ['std','bo-cp5','Contreplaqué 5 mm + couvre-joints','Craint l\'humidité et les termites ; 8 à 10 ans','Joints et lattes visibles','Prix estimé, à vérifier'],
  ['moy','to-lambris','Lambris PVC (ou BA13)','Imputrescible, ne craint pas l\'eau ; 15 ans','Lisse et propre','Prix estimé, à vérifier'],
  ['haut','to-staff','Staff avec corniches + spots','Lisse sans joint, durable si bien fixé','Plafond décoré, éclairage intégré','Staff fourni et posé à Douala : 8 000 à 17 000 F/m²']]],
 ['Menuiseries',[
  ['std','me-fen-naco','Portes isoplanes, fenêtres naco + grilles','Naco : étanchéité faible, la sécurité vient des grilles','Fonctionnel','Prix estimés, à vérifier'],
  ['moy','me-fen-alu','Portes isoplanes, fenêtres alu coulissantes','Alu durable, bonne étanchéité','Moderne et lumineux','Prix estimés, à vérifier'],
  ['haut','me-fen-alu-hg','Portes bois massif, fenêtres alu renforcées vitrage feuilleté','Bois massif très résistant ; vitrage de sécurité','Haut de gamme, isolation au bruit','Prix estimés, à vérifier']]],
 ['Sanitaires et robinetterie',[
  ['std','pl-wc','WC complet d\'entrée de gamme, robinetterie simple','Plastique et chromage léger ; 3 à 5 ans pour la robinetterie','Basique','Robinet de lavabo simple : 8 800 à 10 900 F (Jumia, zone FCFA)'],
  ['moy','pl-wc','WC complet de marque (type Roca), mitigeurs chromés','Céramique de qualité, mitigeurs fiables ; 8 à 10 ans','Soigné','WC Roca complet : 75 000 F ; mitigeur avec raccords : 15 500 F (Jumia, zone FCFA)'],
  ['haut','pl-wc','WC suspendu ou japonais, vasques, robinetterie premium','Haut de gamme ; 15 ans et plus','Salle de bain contemporaine','Mitigeur premium : 25 000 F environ (Jumia, zone FCFA) ; WC suspendu à vérifier']]],
 ['Appareillage et éclairage',[
  ['std','el-inter','Interrupteurs et prises génériques, réglettes LED','Plastique fin, contacts fragiles','Simple','Interrupteur double générique : 3 000 F (Jumia, zone FCFA)'],
  ['moy','el-vv','Appareillage Legrand ou Schneider, plafonniers LED','Fiable, normes CE ; 15 ans','Propre et homogène','Legrand double va-et-vient : 5 500 F (Jumia, zone FCFA)'],
  ['haut','el-inter','Gamme design (Céliane, Odace), spots encastrés','Haut de gamme, finitions métal ou verre','Décoratif, éclairage d\'ambiance','Prix estimés (≈ 3,5 × le standard), à vérifier']]]];
function stCatalogue(){const h=STCAT.map(([fam,R])=>`<div style="margin:0 0 12px"><div class="subh">${esc(fam)}</div>${R.map(([lv,ref,nom,q,r,src])=>`<div style="border:1px solid var(--line);border-radius:8px;padding:6px;margin:4px 0"><div class="row between"><b class="sm">${STN[lv]}</b><span class="sm">${ref?F(prixOf(ref))+' / '+((art(ref)||{}).unite||''):''}</span></div>
  <div class="sm">${esc(nom)}</div><div class="sm mute">Qualité et durabilité : ${esc(q)}</div><div class="sm mute">Rendu : ${esc(r)}</div><div class="sm" style="color:${/estim/.test(src)?'var(--warn,#b26b00)':'#27ae60'}">Prix : ${esc(src)}</div></div>`).join('')}</div>`).join('');
 openForm({title:'⭐ Catalogue des 3 standings',fields:[{type:'html',html:`<div class="sm mute" style="margin-bottom:8px">Chaque standing se distingue par le prix d'achat, la qualité et la durabilité du matériau, et le rendu final dans la maison. Les prix verts viennent du marché (Douala ou zone FCFA) ; les orange sont estimés : corrige-les dans le catalogue avec tes prix fournisseurs.</div>${h}`}],submit:'Fermer',onSave:()=>{}})}
{const fa=formAssistant;formAssistant=function(){const r=fa.apply(this,arguments);setTimeout(()=>{try{const d=$('#stDesc');if(d&&!$('#stCatBtn'))d.insertAdjacentHTML('afterend','<button type="button" id="stCatBtn" class="btn ghost small" style="margin-top:6px" onclick="stCatalogue()">📚 Voir le catalogue des 3 standings (prix, qualité, rendu)</button>')}catch(e){}},60);return r}}
