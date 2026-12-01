/* calep.js — calepinage du carrelage pièce par pièce : départ centré, coupes égales des deux côtés (jamais moins d'un tiers de carreau),
   nombre exact de carreaux (pleins + coupés, chutes réemployées) et plan de pose. */
function calAxe(Lx,t){const o=[];{const nf=Math.max(1,Math.floor((Lx-t)/2/t)*2+1),r=(Lx-nf*t)/2;o.push({nf,cut:r,mode:'carreau centré'})}{const nf=Math.floor(Lx/2/t)*2,r=(Lx-nf*t)/2;o.push({nf,cut:r,mode:'joint centré'})}
 const ok=o.filter(x=>x.cut>=-1e-6&&(x.cut<1e-3||x.cut>=t/3-1e-6));const b=(ok.length?ok:o).sort((x,y)=>(y.cut<1e-3?t:y.cut)-(x.cut<1e-3?t:x.cut))[0];return{...b,cut:Math.max(0,b.cut),nc:b.cut>1e-3?2:0}}
function calep(L,l,a,b){if(!(L>0&&l>0&&a>0&&b>0))return null;const X=calAxe(L,a),Y=calAxe(l,b);
 const per=(cut,t)=>cut/t<=0.5?0.5:1,full=X.nf*Y.nf,ex=X.nc*Y.nf,ey=Y.nc*X.nf,co=X.nc*Y.nc,tE=Math.ceil(ex*per(X.cut,a)+ey*per(Y.cut,b))+co;
 return{X,Y,full,ex,ey,co,n:full+tE,a,b,L,l}}
function plCalep(R){const W=640;let s='',y=40;R.slice(0,10).forEach(({nom,c,CP,cart})=>{const S=Math.min(300/CP.L,170/CP.l),w=CP.L*S,h=CP.l*S,ox=20,oy=y+14;s+=pT(20,y,nom,{s:10,b:1,a:'start'});
  let x0=ox;const xs=[];if(CP.X.nc)xs.push([CP.X.cut,1]);for(let i=0;i<CP.X.nf;i++)xs.push([CP.a,0]);if(CP.X.nc)xs.push([CP.X.cut,1]);const ys=[];if(CP.Y.nc)ys.push([CP.Y.cut,1]);for(let j=0;j<CP.Y.nf;j++)ys.push([CP.b,0]);if(CP.Y.nc)ys.push([CP.Y.cut,1]);
  let yy=oy;ys.forEach(([hy,cy])=>{let xx=x0;xs.forEach(([wx,cx])=>{s+=pR(xx,yy,wx*S,hy*S,cx||cy?'#f8c471':'#eaeded','#7f8c8d',.5);xx+=wx*S});yy+=hy*S});
  s+=pR(ox,oy,w,h,'none','#333',1.5)+pL(ox+w/2,oy-4,ox+w/2,oy+h+4,'#c0392b',.8,'4 3')+pL(ox-4,oy+h/2,ox+w+4,oy+h/2,'#c0392b',.8,'4 3');
  const tx=ox+w+14;[`${N(CP.L,2)} × ${N(CP.l,2)} m · ${c[1]}`,`Longueur : ${CP.X.mode}, ${CP.X.nf} carreaux pleins${CP.X.nc?`, coupes de ${N(CP.X.cut*100,0)} cm de chaque côté`:''}`,`Largeur : ${CP.Y.mode}, ${CP.Y.nf} carreaux pleins${CP.Y.nc?`, coupes de ${N(CP.Y.cut*100,0)} cm de chaque côté`:''}`,`${CP.full} pleins + ${CP.ex+CP.ey} coupes en bord + ${CP.co} angles`,`= ${CP.n} carreaux + 3 % de casse = ${Math.ceil(CP.n*1.03)}${cart?` (≈ ${cart})`:''}`].forEach((t,i)=>s+=pT(tx,oy+12+i*14,t,{s:8.5,a:'start',b:i===4}));
  y=oy+Math.max(h,75)+26});
 s+=pT(20,y,'Gris : carreaux pleins · orange : carreaux coupés · pointillés rouges : axes de départ (tracer au cordeau avant la pose).',{s:8.5,a:'start',c:'#555'});
 return pSVG(W,y+16,s,'CALEPINAGE DU CARRELAGE PAR PIÈCE')}
{const pa4=plansAll;plansAll=function(r){const out=pa4(r);try{if(r&&r.calep&&r.calep.length)out.push({k:'calep',t:'Carrelage – calepinage par pièce',svg:plCalep(r.calep)})}catch(e){console.error(e)}return out}}
