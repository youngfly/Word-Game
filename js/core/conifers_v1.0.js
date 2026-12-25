/* 云端漫游 · 针叶林。生长点由主种子决定，针束与木纹各用独立的随机序列。 */
'use strict';

function detailedConifer(kind,level=0) {
  // 杉木的枝叶向上分叉，云杉的侧枝向下披垂，柏树以朝上的扁平鳞枝包住树芯。
  const spruce=kind==='pine', cedar=kind==='sugi', cliff=kind==='cliff', near=level===0;
  const [seed,height,radius,bark,shade,leaf,spring]={
    pine:[17277,10.85,.41,0x704731,0x163d32,0x2d6947,0x75a55b],
    sugi:[18329,16.42,.51,0x874a2e,0x143f30,0x366b3c,0x94b74d],
    cypress:[53128,14.65,.35,0x66432b,0x173d2d,0x416a33,0x99ae54],
    cliff:[63517,10.52,.37,0x573e33,0x17352d,0x396539,0x9baa4b]
  }[kind];
  const wood=col(bark),dark=col(shade),green=col(leaf),bud=col(spring);
  const rng=mulberry32(seed), detail=mulberry32(seed+13), grain=mulberry32(seed+23);
  const g=new GeoBuilder(), tau=2*Math.PI;
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const offset=(p,a,r,h)=>vec(p.x+r*Math.cos(a),p.y+h,p.z+r*Math.sin(a));
  const lerpPoint=(a,b,t)=>a.clone().lerp(b,t);
  const point=(p,c)=>{g.p.push(p.x,p.y,p.z);g.c.push(c.r,c.g,c.b);};
  function tri(p,q,r,a,b=a,c=a){point(p,a);point(q,b);point(r,c);}

  // 沿弯曲轴线放样，枝条外皮的棱沟贯穿相邻截面，端点收细后藏在叶丛中。
  function limb(path,radii,sides){
    const grooves=Array.from({length:sides},(_,i)=>.64+.42*grain()+.21*(i%2));
    let axis,last;
    for(let i=0;i<path.length;i++){
      const t=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      if(!axis) axis=Math.abs(t.x)>.85?vec(0,0,1):vec(1,0,0);
      axis.addScaledVector(t,-axis.dot(t)).normalize();
      const right=t.clone().cross(axis),ring=[];
      for(let j=0;j<sides;j++){
        const a=tau*j/sides+.035*i,r=radii[i]*(.84+.17*grooves[j]);
        ring.push(path[i].clone().addScaledVector(axis,r*Math.cos(a)).addScaledVector(right,r*Math.sin(a)));
      }
      if(last) for(let j=0;j<sides;j++){
        const k=(j+1)%sides, base=wood.clone().multiplyScalar(grooves[j]*(.85+.26*grain()));
        const tip=base.clone().multiplyScalar(.87+.24*grain());
        tri(last[j],last[k],ring[k],base,base,tip);
        tri(last[j],ring[k],ring[j],base,tip,tip);
        if(near && sides>10 && grain()<.58){
          const line=lerpPoint(last[j],ring[j],.24).lerp(path[i],-.025);
          tri(last[j],line.clone().lerp(lerpPoint(last[k],ring[k],.25),.24),ring[j],base.clone().multiplyScalar(.48));
        }
      }
      last=ring;
    }
  }

  const trunk=cliff ?
    [[0,-.55,0],[0,.12,0],[.11,.88,-.05],[.24,2.58,0],[.85,3.77,.16],
      [1.35,4.55,.1],[1.23,5.49,.19],[1.04,6.9,.28],[1.75,8.95,0],[1.63,9.91,.12]].map(p=>vec(...p)) :
    [-.26,.12,.88,2.1,.3*height,.49*height,.68*height,.84*height,.94*height,.982*height]
      .map((y,i)=>vec(i>2?.055*Math.sin(i*1.46):0,y,i>2?.052*Math.cos(i*1.8):0));
  limb(trunk,[1.48,1.42,1,.88,.74,.64,.48,.33,.17,.045].map(k=>k*radius),near?17:6);
  for(let j=0;j<7;j++){
    const a=tau*j/7+.3*rng(), r=radius*(2.39+1.23*rng());
    const root=offset(trunk[1],a,r,-.29);
    if(near) limb([trunk[2],offset(trunk[1],a-.14,r*.46,.18),offset(trunk[1],a+.1,r*.74,-.03),root],
      [.55,.56,.29,.09].map(k=>k*radius),6);
    else limb([trunk[2],root],[.54*radius,.08],3);
  }
  function stem(y){
    let i=1;
    while(i<trunk.length-1 && trunk[i].y<y)i++;
    return lerpPoint(trunk[i-1],trunk[i],(y-trunk[i-1].y)/(trunk[i].y-trunk[i-1].y));
  }

  // 一束针叶的叶基、明暗中脊和不等长的锯齿状梢端，围着小枝向四周错层生长。
  // 中景把同一根大枝的针叶并成一个包络，保留顶端色差和朝向。
  function spray(start,end,w,light,flat=1){
    const d=end.clone().sub(start), unit=d.clone().normalize();
    const u=Math.abs(unit.y)>.95?vec(1,0,0):vec(0,1,0);
    u.cross(unit).normalize();
    const v=unit.clone().cross(u).multiplyScalar(flat);
    const ring=[],n=near?6:5,phase=detail()*tau;
    const hue=dark.clone().lerp(green,.48+detail()*.52).multiplyScalar(light);
    const tip=hue.clone().lerp(bud,.12+detail()*.21),base=hue.clone().multiplyScalar(.56);
    for(let k=0;k<n;k++){
      const a=phase+tau*k/n,r=w*(.79+.36*detail());
      const side=u.clone().multiplyScalar(r*Math.cos(a)).addScaledVector(v,r*Math.sin(a));
      const p=lerpPoint(start,end,.39+.24*detail()).add(side);
      ring.push({p,side,c:hue.clone().multiplyScalar(.86+.35*side.y/w+.26*detail())});
    }
    for(let k=0;k<n;k++){
      const a=ring[k],b=ring[(k+1)%n];
      tri(start,b.p,a.p,base,b.c,a.c);
      tri(a.p,b.p,end,a.c,b.c,tip);
      if(!near) continue;
      const mid=lerpPoint(a.p,b.p,.5), fork=lerpPoint(a.side,b.side,.5);
      const outer=mid.clone().addScaledVector(fork,.47+.33*detail()).addScaledVector(d,.15+.25*detail());
      const inner=lerpPoint(start,mid,.52);
      tri(inner,outer,a.p,a.c,tip,a.c);
      tri(inner,b.p,outer,base,b.c,tip);
      // 长针束透出轮廓，枝叶背面保留相对暗的颜色。
      const spike=outer.clone().addScaledVector(d,.1+.19*detail()).addScaledVector(a.side,.25);
      tri(mid,spike,lerpPoint(mid,a.p,.49),a.c,tip,b.c);
    }
  }

  function whorls(){
    const rows=cedar?10:11;
    for(let i=0;i<rows;i++){
      const t=i/rows,count=cedar?5:7;
      for(let j=0;j<count;j++){
        const a=tau*j/count+i*2.4+.22*rng();
        const y=(cedar?5.57:1.82)+t*(cedar?9.35:8.09)+.34*rng();
        const r=(cedar?3.72:3.27)*(1-.84*t)*(.69+.47*rng());
        const rise=cedar?.56+.86*rng():.37+.65*rng();
        const p=stem(y),q=offset(p,a-.06,r*.37,cedar?.04:-.24*(1-t));
        const b=offset(p,a+.05,r*.72,rise*.32);
        const e=offset(p,a,r,rise);
        const gain=.79+.35*t+.18*rng(),w=(cedar?1.09:.81)*(1-.63*t);
        if(!near){
          spray(p,offset(e,a,.38*w,.04),w*1.31,gain,cedar?1.1:.89);
          if(i<4)tri(p,offset(q,a+1.57,w*.66,-w*.78),b,dark);
          continue;
        }
        limb([p,q,b,e],[.109,.088,.05,.014].map(k=>k*(1-.67*t)),4);
        spray(p,b,w*.69,gain*.78);
        spray(q,e,w*.43,gain);
        const shoots=cedar?11:7;
        for(let k=0;k<shoots;k++){
          const f=.11+.82*(k+detail()*.85)/shoots,side=k%2?1:-1;
          const root=f<.37?lerpPoint(p,q,f/.37):f<.72?lerpPoint(q,b,(f-.37)/.35):lerpPoint(b,e,(f-.72)/.28);
          const spread=w*(1.17-.7*f)*(.78+detail()*.4);
          const lift=cedar?spread*(detail()*1.83-.54):-spread*(.68+detail()*.72)+.47*f;
          const end=offset(root,a+side*(.71+.57*detail()),spread,lift);
          spray(root,end,w*((cedar?.31:.27)+.19*detail()),gain*(.86+.19*f));
        }
      }
    }
    const end=vec(0,height,0);
    spray(stem(height-1.58),end,.34,1.18);
    if(near)for(let j=0;j<10;j++){
      const y=height-1.49+j*.113;
      spray(stem(y),offset(stem(y),2.4*j,.45-j*.042,.31),.16-.011*j,1.2);
    }
  }

  function spire(){
    for(let i=0;i<95;i++){
      const t=i/95,a=i*2.4+.22*rng(),h=1.11+11.24*t;
      const w=.53+.35*Math.sin((.1+.9*t)*Math.PI)-.28*t;
      const r=(1.15+.45*Math.sin(4*t)-.49*t)*(.83+.26*rng());
      const p=stem(h),q=offset(p,a,r*.72,.42);
      const tip=offset(p,a,r,1.69+.65*rng()),gain=.78+.4*t+.16*rng();
      if(!near){spray(p,offset(tip,a,w*.45,.24),w*1.53,gain);continue;}
      limb([p,q,tip],[.071,.05,.011],3);
      spray(p,tip,w*.88,gain*.72);
      for(let j=0;j<6;j++){
        const dir=a+(j%2?1:-1)*(.6+detail()*.88), u=j/6;
        const base=lerpPoint(q,tip,u);
        const end=offset(base,dir,w*(.82-.52*u),.81+.4*detail());
        spray(base,end,w*(.46-.14*u),gain);
      }
      if(detail()<.53){
        const fruit=offset(q,a,w*.68,.45);
        limb([q,fruit],[.026,.012],3);
        g.ball(.072,fruit.x,fruit.y,fruit.z,col(0x99905f),1,1.14,1,0);
      }
    }
    spray(stem(height-2.6),vec(.16,height,0),.51,1.1);
  }

  function ledges(){
    // 崖松保留裸露的曲干。低枝横出、枝梢向光回折，向阳面形成水平的薄冠。
    const pollen=col(0xc79438),scale=col(0x8b582d);
    const tiers=[[2.73,3.62,.29],[3.48,2.68,3.8],[4.56,3.77,5.35],[5.23,3.62,2.67],
      [6.08,3.21,.05],[6.73,2.82,4.36],[7.43,2.53,1.58],[8.07,2.24,3.26],
      [8.7,1.86,5.61],[9.04,1.34,.95]];
    for(const [y,r,a] of tiers){
      const p=stem(y),q=offset(p,a-.17,.36*r,.39),b=offset(p,a+.09,.71*r,.31),e=offset(p,a,r,.88);
      limb([p,q,b,e],[.14,.105,.077,.027],near?7:3);
      for(let j=0;j<7;j++){
        const ang=a+(j%2?1:-1)*(.7+1.47*rng());
        const root=j<2?q:j<4?b:e;
        const k=.76+.37*rng(),tip=offset(root,ang,k,.26+.42*rng());
        const gain=.84+.28*(y/height)+.16*rng();
        if(!near){spray(root,offset(tip,ang,.56,.18),1.25,gain,.57);continue;}
        const hinge=offset(root,ang+.16,.58*k,.09);
        limb([root,hinge,tip],[.071,.046,.015],4);
        spray(root,tip,.68,gain*.74,.62);
        for(let n=0;n<7;n++){
          const az=ang+n*2.4,base=n%3?tip:hinge;
          const shoot=offset(base,az,.48+.48*detail(),.08+.25*detail());
          spray(base,shoot,.34+.21*detail(),gain,.49);
          if(n===4 && j%2===0){
            // 参考崖松近照，枝端的长针围着金棕色的花穗辐射展开。
            const top=offset(shoot,az,.065,.25);
            limb([shoot,top],[.029,.012],4);
            for(let h=0;h<12;h++){
              const angle=az+h*2.4;
              const needle=offset(shoot,angle,.29+.086*Math.cos(h),.21+.12*Math.sin(h*4));
              tri(shoot,needle,offset(shoot,angle+1.57,.026,.043),dark,bud,green);
            }
            for(let h=0;h<3;h++){
              const flower=offset(top,az+h*tau/3,.038,-.064);
              g.ball(.04,flower.x,flower.y,flower.z,h===1?scale:pollen,1,2.22,1,0);
            }
          }
        }
      }
    }
    spray(trunk[8],trunk[9],near?.74:1.1,1.17);
  }
  if(cliff)ledges();
  else if(spruce||cedar)whorls();
  else spire();
  return g.geometry();
}
