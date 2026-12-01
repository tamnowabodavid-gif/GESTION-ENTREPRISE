/* charpplan.js — plans de charpente tirés du devis : ferme type cotée et vue en plan (fermes, pannes, faîtage, ancrages) */
function plFermeSvg(c){const W=640,H0=330,l=c.l,db=c.db,t=Math.tan(c.pg*Math.PI/180),one=c.v===1,hF=c.hF,S=Math.min((W-120)/(l+2*db),(H0-130)/Math.max(0.5,hF+db*t)),ox=60+db*S,oy=60+hF*S+db*t*S*0.2;
 const X=x=>ox+x*S,Y=y=>oy-y*S,bois=c.metal?'#7f8c8d':'#c8a06a',bw=c.metal?3:5;let s='';
 const yR=x=>one?(l+db-x)*t-db*t*0:(x<=l/2?(x+0)*t:(l-x)*t);/* hauteur de l'arbalétrier au-dessus de l'entrait */
 /* murs et chaînages */
 [[0,'mur'],[l,'mur']].forEach(([x])=>{s+=pR(X(x)-0.1*S,Y(0)+6,0.2*S,46,'#e4ddd2',PL_C.trait,1)+pR(X(x)-0.1*S,Y(0),0.2*S,6,'#bbb',PL_C.trait,.8)});
 if(c.rf)s+=pR(X(c.rf)-0.08*S,Y(0)+6,0.16*S,46,'#e4ddd2',PL_C.trait,1)+pT(X(c.rf)+6,Y(0)+40,'appui intermédiaire',{s:8,c:'#c0392b',a:'start'});
 /* entrait */
 s+=pL(X(-0.2),Y(0),X(l+0.2),Y(0),bois,bw)+pT(X(l*0.72),Y(0)+14,'entrait',{s:9});
 /* arbalétriers avec débords */
 if(one){s+=pL(X(-db),Y(-db*t*0)+0,X(l+db),Y((l+db)*t),bois,bw)}
 else{s+=pL(X(-db),Y(-db*t),X(l/2),Y(hF),bois,bw)+pL(X(l/2),Y(hF),X(l+db),Y(-db*t),bois,bw)}
 s+=pT(X(l*0.2),Y(hF*0.42)-8,'arbalétrier',{s:9,r:one?0:-c.pg});
 /* poinçon */
 if(!one)s+=pL(X(l/2),Y(0),X(l/2),Y(hF),bois,bw)+pT(X(l/2)+6,Y(hF*0.35),'poinçon',{s:9,a:'start'});
 /* contrefiches et jambes de force */
 if(c.fT!=='simple'&&!one){s+=pL(X(l/2),Y(0.15*hF),X(l*0.27),Y(0.54*hF),bois,bw-1)+pL(X(l/2),Y(0.15*hF),X(l*0.73),Y(0.54*hF),bois,bw-1)+pL(X(0.12*l),Y(0),X(0.18*l),Y(0.36*hF),bois,bw-1)+pL(X(0.88*l),Y(0),X(0.82*l),Y(0.36*hF),bois,bw-1);
  s+=pT(X(l*0.33),Y(0.3*hF),'contrefiche',{s:8,c:'#555'})+pT(X(0.2*l),Y(0.12*hF),'jambe de force',{s:8,c:'#555',a:'start'})}
 /* pannes */
 const pa=[];if(one){for(let d=0;d<=c.ramp+1e-6;d+=c.pn){const x=-db+d*Math.cos(c.pg*Math.PI/180);pa.push([x,(x+db)*t*0+(x)*t])}}
 else{for(let d=0;d<=c.ramp+1e-6;d+=c.pn){const x=-db+d*Math.cos(c.pg*Math.PI/180);if(x<=l/2+1e-6){pa.push([x,x*t]);pa.push([l-x,x*t])}}pa.push([l/2,hF])}
 pa.forEach(([x,y])=>{s+=pR(X(x)-4,Y(y)-9,8,8,c.metal?'#95a5a6':'#a47c48','#333',.6)});
 /* ancrages */
 [0,l].forEach(x=>s+=pL(X(x)+3,Y(0)-6,X(x)+3,Y(0)+30,'#c0392b',2));
 s+=pT(X(l)-6,Y(0)+30,'2 HA8 en attente dans le chaînage + boulon Ø12',{s:8,c:'#c0392b',a:'end'});
 /* cotes */
 s+=pCotH(X(0),X(l),Y(0)+70,`portée ${N(l,2)} m entre murs`,0);
 if(!one)s+=pCotV(Y(hF),Y(0),X(l+db)+26,`h ${N(hF,2)} m`,0);
 s+=pT(X(-db),Y(-db*t)+16,`débord ${N(db,2)} m`,{s:8,a:'start'})+pT(X(l*0.08),Y(0)-6,`${N(c.pg)}°`,{s:9,c:'#c0392b'});
 const leg=[`${c.metal?'Ferme métallique en tube 40 × 40 soudé':'Ferme en bastaings azobé 8 × 15 traités'} – ${c.fT==='simple'?'ferme simple':c.fT==='jambes'?'avec jambes de force et contrefiches':'portée > 9 m : appui intermédiaire obligatoire'}`,
  `${c.nF} fermes tous les ${N(c.fe)} m ; ${c.nPan} pannes par versant tous les ${N(c.pn)} m (${c.metal?'cornière 40 × 40':c.fe>1.6?'bastaing 8 × 15':'chevron 6 × 8'})`,
  `Bois de la ferme : ${N(c.mlF,1)} ml ; assemblages boulonnés Ø12 ou moisés, entrait ancré sur chaque appui`];
 const yl=Y(0)+100;leg.forEach((x,i)=>s+=pT(W/2,yl+i*15,x,{s:10,b:i===0}));
 return pSVG(W,yl+50,s,`FERME TYPE – ${one?'1 PAN':'2 VERSANTS'} – PENTE ${N(c.pg)}°`)}
function plCharpPlan(c){const W=640,LL=c.L+2*c.db,ll=c.l+2*c.db,S=Math.min((W-120)/LL,280/ll),ox=(W-LL*S)/2,oy=50,X=x=>ox+(x+c.db)*S,Y=y=>oy+(y+c.db)*S;let s='';
 s+=pR(X(-c.db),Y(-c.db),LL*S,ll*S,'#f4f6f7',PL_C.trait,1)+pR(X(0),Y(0),c.L*S,c.l*S,'none','#888',1,'stroke-dasharray="5 3"');
 /* fermes (parallèles à la largeur) */
 const xs=[];if(c.pi>=2){for(let i=1;i<=c.nF;i++)xs.push(c.L*i/(c.nF+1))}else{for(let i=0;i<c.nF;i++)xs.push(-c.db+LL*i/Math.max(1,c.nF-1))}
 xs.forEach((x,i)=>{s+=pL(X(x),Y(-c.db),X(x),Y(c.l+c.db),c.metal?'#7f8c8d':'#a47c48',3);s+=pT(X(x),Y(-c.db)-4,'F'+(i+1),{s:8,b:1})});
 /* pannes */
 const nP=c.nPan,one=c.v===1;for(let k=0;k<nP;k++){const f=k/(Math.max(1,nP-1));if(one){const y=-c.db+ll*f;s+=pL(X(-c.db),Y(y),X(c.L+c.db),Y(y),'#2e86c1',1)}else{const y1=-c.db+(ll/2)*f,y2=c.l+c.db-(ll/2)*f;s+=pL(X(-c.db),Y(y1),X(c.L+c.db),Y(y1),'#2e86c1',1)+pL(X(-c.db),Y(y2),X(c.L+c.db),Y(y2),'#2e86c1',1)}}
 if(!one)s+=pL(X(-c.db),Y(c.l/2),X(c.L+c.db),Y(c.l/2),'#c0392b',2.5)+pT(X(c.L+c.db)-4,Y(c.l/2)-4,'faîtage',{s:8,c:'#c0392b',a:'end'});
 if(c.ar){const h=c.l/2;[[0,0],[c.L,0],[0,c.l],[c.L,c.l]].slice(0,c.ar).forEach(([x,y])=>{s+=pL(X(x),Y(y),X(x===0?h:c.L-h),Y(c.l/2),'#8e44ad',2)})}
 if(c.pi)s+=pT(X(-c.db)-4,Y(c.l/2),'pignon',{s:8,a:'end',r:-90})+(c.pi>1?pT(X(c.L+c.db)+10,Y(c.l/2),'pignon',{s:8,r:-90}):'');
 if(c.rf)s+=pL(X(0),Y(c.rf),X(c.L),Y(c.rf),'#c0392b',1.5,'6 3')+pT(X(0)+4,Y(c.rf)+11,`appui intermédiaire à ${N(c.rf,2)} m`,{s:8,c:'#c0392b',a:'start'});
 s+=pCotH(X(-c.db),X(c.L+c.db),Y(c.l+c.db)+22,`${N(LL,2)} m (débords compris)`,0)+pCotV(Y(-c.db),Y(c.l+c.db),X(-c.db)-24,`${N(ll,2)} m`);
 if(xs.length>1)s+=pCotH(X(xs[0]),X(xs[1]),Y(c.l+c.db)+44,`${N(xs[1]-xs[0],2)} m`,0);
 s+=pT(W/2,Y(c.l+c.db)+72,`${c.nF} fermes (marron) · pannes tous les ${N(c.pn)} m (bleu) · ${c.ar?c.ar+' arêtiers (violet) · ':''}gouttières en bas de pente, descentes aux angles`,{s:10});
 return pSVG(W,Y(c.l+c.db)+90,s,'CHARPENTE – VUE EN PLAN')}
{const pa=plansAll;plansAll=function(r){const out=pa(r);try{if(r&&r.charp)out.push({k:'charp',t:'Charpente – ferme type',svg:plFermeSvg(r.charp)},{k:'charp2',t:'Charpente – vue en plan',svg:plCharpPlan(r.charp)})}catch(e){console.error(e)}return out}}
/* ---------- débit du bois des fermes : pièces, entures et découpe dans des bastaings de 4 m ---------- */
function chPieces(c){const one=c.v===1,P=[],r2=x=>Math.round(x*100)/100,EN=0.5,BL=c.barre||4;
 const add=(rep,nom,len,q)=>{if(!(len>0.05)||!q)return;if(len<=BL)P.push({rep,nom,len:r2(len),q});else{const n=Math.ceil((len-EN)/(BL-EN)-1e-9),lp=r2((len+(n-1)*EN)/n);P.push({rep,nom:nom+` (${n} morceaux avec enture de ${N(EN*100,0)} cm)`,len:lp,q:q*n})}};
 const lA=one?c.ramp:c.ramp,lE=c.l+0.4;
 add('A','Arbalétrier (débord compris)',lA,one?1:2);add('E',c.rf?'Entrait (enture au droit de l\'appui intermédiaire)':'Entrait',lE,1);if(!one)add('P','Poinçon',c.hF,1);
 if(c.fT!=='simple'&&!one){add('J','Jambe de force',c.ramp*0.35/2,2);add('C','Contrefiche',c.hF*0.8,2)}
 return P}
function chDebit(c){const BL=c.barre||4,P=chPieces(c),all=[];P.forEach(p=>{for(let i=0;i<p.q*c.nF;i++)all.push({rep:p.rep,len:p.len})});all.sort((a,b)=>b.len-a.len);
 const bars=[];all.forEach(x=>{const b=bars.find(b=>b.rest>=x.len+0.005);if(b){b.p.push(x);b.rest-=x.len+0.005}else bars.push({p:[x],rest:BL-x.len-0.005})});
 const pat={};bars.forEach(b=>{const k=b.p.map(x=>x.rep+' '+N(x.len,2)).join(' + ');(pat[k]=pat[k]||{n:0,ch:b.rest}).n++});
 const used=all.reduce((s,x)=>s+x.len,0);return{P,bars:bars.length,pat,used,chute:bars.length*BL-used,BL}}
function plDebitSvg(c){const D=chDebit(c),W=640,rows=[];let y=44,s='';
 s+=pT(20,y,'Pièces d\'une ferme',{s:11,b:1,a:'start'});y+=16;
 s+=pT(20,y,'Repère',{s:9,b:1,a:'start'})+pT(80,y,'Pièce',{s:9,b:1,a:'start'})+pT(470,y,'Longueur',{s:9,b:1,a:'end'})+pT(540,y,'Par ferme',{s:9,b:1,a:'end'})+pT(620,y,`× ${c.nF} fermes`,{s:9,b:1,a:'end'});y+=4;
 D.P.forEach(p=>{y+=15;s+=pL(20,y-11,620,y-11,'#ddd',.5)+pT(20,y,p.rep,{s:9,b:1,a:'start'})+pT(80,y,p.nom,{s:9,a:'start'})+pT(470,y,N(p.len,2)+' m',{s:9,a:'end'})+pT(540,y,p.q,{s:9,a:'end'})+pT(620,y,p.q*c.nF,{s:9,a:'end'})});
 y+=28;s+=pT(20,y,`Découpe dans des bastaings de ${N(D.BL)} m (du plus long au plus court, chutes réutilisées)`,{s:11,b:1,a:'start'});y+=8;
 const sc=(W-200)/D.BL;Object.entries(D.pat).sort((a,b)=>b[1].n-a[1].n).forEach(([k,v])=>{y+=24;let x=20;k.split(' + ').forEach(t=>{const L=num(t.split(' ')[1].replace(',','.'));s+=pR(x,y-14,L*sc,16,'#e8d5b0','#8a6a3a',.8)+pT(x+L*sc/2,y-2,t,{s:8});x+=L*sc+1});
  if(v.ch>0.02)s+=pR(x,y-14,v.ch*sc,16,'#f6f6f6','#bbb',.6,'stroke-dasharray="3 2"')+pT(x+v.ch*sc/2,y-2,v.ch>0.25?'chute '+N(v.ch,2):'',{s:7,c:'#888'});
  s+=pT(W-20,y-2,`× ${v.n}`,{s:10,b:1,a:'end'})});
 y+=30;s+=pT(W/2,y,`Total : ${D.bars} bastaings de ${N(D.BL)} m pour ${N(D.used,1)} ml de pièces ; chutes ${N(D.chute,1)} m (${Math.round(D.chute/(D.bars*D.BL)*100)} %)`,{s:10,b:1});
 y+=15;s+=pT(W/2,y,'Entures (pièces de plus de 4 m) : moisage boulonné, placées si possible au droit d\'un appui. Chutes de plus de 0,50 m : cales et échantignolles.',{s:9,c:'#555'});
 return pSVG(W,y+20,s,'CHARPENTE – DÉBIT DU BOIS DES FERMES')}
{const pa2=plansAll;plansAll=function(r){const out=pa2(r);try{if(r&&r.charp&&!r.charp.metal)out.push({k:'charp3',t:'Charpente – débit du bois',svg:plDebitSvg(r.charp)})}catch(e){console.error(e)}return out}}
