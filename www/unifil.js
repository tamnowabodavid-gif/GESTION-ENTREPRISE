/* unifil.js — schéma unifilaire du tableau électrique, tiré du métré des circuits du devis */
function plUnifil(u){const U=(u.U||[]).slice(),nA=u.nDA?Math.max(1,Math.ceil(U.filter(x=>x.typeA).length/8)):0,nAC=Math.max(1,(u.nDiff||2)-nA),G=[];
 if(nA)G.push({t:'A',c:U.filter(x=>x.typeA)});const rest=U.filter(x=>!(nA&&x.typeA)),AC=Array.from({length:nAC},()=>({t:'AC',c:[]}));
 /* éclairage et prises répartis sur les différentiels (un défaut ne coupe pas toute la maison) */
 rest.forEach((x,i)=>{const g=AC.slice().sort((a,b)=>a.c.length-b.c.length)[0];g.c.push(x)});G.push(...AC.filter(g=>g.c.length));
 if(nA&&G[0].c.length<8){/* compléter le différentiel type A */}
 const W=640,rh=17;let y=40,s='';const bx=34;
 s+=pR(bx-24,y,150,22,'#fff','#333',1)+pT(bx+51,y+15,'Compteur ENEO '+(u.tri?'triphasé':'monophasé'),{s:9,b:1});y+=22;s+=pL(bx,y,bx,y+14,'#333',2);y+=14;
 s+=pR(bx-24,y,210,22,'#fdebd0','#333',1)+pT(bx+81,y+15,`Disjoncteur général ${u.tri?'4P':'2P'} 40 A (500 mA)`,{s:9,b:1});y+=22;
 s+=pL(bx+186,y-11,bx+230,y-11,'#333',1)+pR(bx+230,y-20,120,18,'#e8f8f5','#333',.8)+pT(bx+290,y-8,'Parafoudre → terre',{s:8});
 const y0=y;y+=16;
 G.forEach((g,gi)=>{const yd=y;s+=pL(bx,yd+11,bx+20,yd+11,'#333',1.5)+pR(bx+20,yd,250,22,g.t==='A'?'#fadbd8':'#d6eaf8','#333',1)+pT(bx+145,yd+15,`Interrupteur différentiel 40 A 30 mA type ${g.t}`,{s:9,b:1});y+=26;
  g.c.forEach(x=>{const yy=y+rh/2;s+=pL(bx+40,yd+22,bx+40,yy,'#333',1)+pL(bx+40,yy,bx+70,yy,'#333',1)+pR(bx+70,yy-7,34,14,'#fff','#333',.8)+pT(bx+87,yy+4,x.dj+' A',{s:8,b:1})+pL(bx+104,yy,bx+116,yy,'#333',1);
   const t=`${x.id} · ${x.lab}${x.nv!=null&&u.multi?' '+NIVL(x.nv):x.nv?' '+NIVL(x.nv):''} · ${N(x.sx)} mm²${x.n?` · ${x.n} ${/Éclairage/.test(x.lab)?'pt'+(x.n>1?'s':''):'pr.'}`:''}${x.du?` · ΔU ${N(x.du,1)} %`:''}`;
   s+=pT(bx+120,yy+4,t,{s:8.5,a:'start'});if(x.pcs&&x.pcs.length){const pc=x.pcs.join(', ');s+=pT(W-8,yy+4,pc.length>34?pc.slice(0,33)+'…':pc,{s:7.5,a:'end',c:'#666'})}y+=rh});y+=8});
 s+=pL(bx,y0,bx,y-30,'#333',2);
 y+=6;s+=pT(16,y,`${U.length} circuits · ${G.length} différentiels 30 mA (${nA?'1 type A pour la cuisson et le lave-linge, ':''}autres type AC) · tableau de ${u.mod||'?'} modules`,{s:9,b:1,a:'start'});y+=14;
 s+=pT(16,y,'Éclairage : 10 A en 1,5 mm² (8 points max) · Prises : 16 A en 2,5 mm² (8 prises max) · Sections relevées si la chute de tension dépasse 3 % (éclairage) ou 5 % (autres).',{s:8,a:'start',c:'#555'});y+=12;
 s+=pT(16,y,'Terre : barrette de coupure → bornier de terre du tableau en 16 mm² vert-jaune ; tous les circuits ont leur conducteur de protection.',{s:8,a:'start',c:'#555'});
 return pSVG(W,y+18,s,'SCHÉMA UNIFILAIRE DU TABLEAU ÉLECTRIQUE')}
{const pa3=plansAll;plansAll=function(r){const out=pa3(r);try{if(r&&r.uni&&r.uni.U&&r.uni.U.length)out.push({k:'uni',t:'Électricité – schéma unifilaire',svg:plUnifil(r.uni)})}catch(e){console.error(e)}return out}}
