/* 镜湖新城地标。局部坐标以广场中心为原点。 */
'use strict';

function buildCityLandmark(b,scene,t) {
  const g=t.id==='liberty'?new RockCarver():new GeoBuilder(), pavement=col(0xd8d2c2), dark=col(0x586471);
  b.at(t.x,t.h,t.z);
  b.box(126,.25,126,0,.13,0,pavement);
  const flight=b.flight.at(t.x,t.h,t.z),solid=b.collision.at(t.x,t.h,t.z);
  for(const r of [52,53,57]) g.add(new THREE.RingGeometry(r,r+.39,96),dark,g.xf(0,.405,0,0,-Math.PI/2));
  for(const u of [-1,1]) for(const v of [-1,1]) {
    for(let j=0;j<4;j++) {
      const x=u*(15+11*j),z=v*59;
      b.plant('round',t.x+x,t.h+.4,t.z+z,1.12,j);
      b.plant('round',t.x+u*59,t.h+.4,t.z+v*(15+11*j),1.12,j);
    }
  }
  // plant 会改变代理网格的局部原点。
  flight.at(t.x,t.h,t.z);
  solid.at(t.x,t.h,t.z);
  if(t.id==='liberty') buildLiberty(g,solid,flight,t,scene);
  else if(t.id==='burj') cityBurj(g,solid,flight,t);
  else cityIronTower(g,solid,flight,t);
  const mesh=g.mesh(MAT);
  mesh.position.set(t.x,t.h,t.z);
  mesh.name='镜湖新城 · '+t.name;
  scene.add(mesh);
}

// 每层按外边和内边半宽放样。下段四根独立塔腿，中段合拢为方锥桁架。
function cityIronTower(g,solid,flight,t) {
  const tokyo=t.id==='tokyoTower';
  const main=col(tokyo?0xe34020:0x93623f),shadow=col(tokyo?0xad321e:0x543c31);
  const white=col(0xf3eee0),light=tokyo?white:col(0xd1a274),glass=col(0x325369);
  const frame=h=>tokyo && (h>=89&&h<119 || h>=183&&h<211 || h>=241&&h<257)?white:main;
  const glow=GLOW.at(t.x,t.h,t.z);
  const rows=tokyo?
    [[1,46,34],[18,39,29],[36,32,23],[55,26,17],[73,21,13],[91,17,9],[111,14,6],[129,11,3],[145,10,0]]:
    [[1,58,39],[14,51,34],[29,44,28],[43,37,22],[57,32,18],[71,28,14],[86,24,10],[102,21,6],[116,18,0]];
  const foot=tokyo?40:48.5;
  for(const u of [-1,1]) for(const v of [-1,1]) {
    const w=tokyo?13:20;
    g.box(w,3.6,w,u*foot,.38,v*foot,col(0x998b7b));
    g.box(w+.6,.77,w+.6,u*foot,3.6,v*foot,light);
    solid.box(w,6,w,u*foot,0,v*foot,shadow);
  }
  for(let k=1;k<rows.length;k++) {
    const [a,r,p]=rows[k-1],[h,R,P]=rows[k];
    const width=tokyo?1.21:1.65;
    for(const u of [-1,1]) for(const v of [-1,1]) {
      const square=(y,m,n)=>[[u*m,y,v*m],[u*n,y,v*m],[u*n,y,v*n],[u*m,y,v*n]];
      const low=square(a,r,p),high=square(h,R,P);
      for(let j=0;j<4;j++) {
        const next=(j+1)%4;
        beam(g,low[j],high[j],width,frame(a));
        if(P>0) beam(g,high[j],high[next],width*.71,frame(h));
        beam(g,low[j],high[next],width*.41,frame(a));
        beam(g,low[next],high[j],width*.41,frame(a));
        const mid=low[j].map((x,i)=>(x+high[j][i])/2);
        const end=low[next].map((x,i)=>(x+high[next][i])/2);
        beam(g,mid,end,width*.32,frame(a));
      }
      const m=(r+P)/2;
      flight.box(r-P,h-a,r-P,u*m,a,v*m,main);
    }
  }
  if(!tokyo) {
    // 四面抛物线拱及拱上小桁架。
    for(let n=0;n<4;n++) {
      g.at(0,0,0,n*Math.PI/2);
      const arc=(j,offset)=>{const x=j*2.66,y=38-23*(j/14)**2;return [x,y+offset,54-.47*y];};
      for(let j=-14;j<14;j++) {
        for(const d of [0,2.46]) beam(g,arc(j,d),arc(j+1,d),.82,main);
        beam(g,arc(j,0),arc(j+1,2.46),.34,light);
        const q=arc(j,2.46),top=[q[0]*.82,55,31];
        beam(g,q,top,.46,shadow);
        beam(g,top,arc(j+1,2.46),.32,main);
      }
    }
    g.at(0,0,0);
    flight.box(78,19,78,0,37,0,main);
  } else {
    // 东京塔的低层塔脚大楼。
    solid.box(46,19,43,0,.38,0,white);
    g.box(46,19,43,0,.38,0,white);
    for(let i=0;i<2;i++) g.box(46.4,4.8,43.4,0,2.1+i*8.1,0,glass);
    for(const v of [-1,1]) for(let u=-20;u<=20;u+=4)
      g.box(.46,19,.42,u,.38,v*21.72,white);
    g.box(21,.7,6,0,5,24,main);
  }
  function deck(y,w,h) {
    g.box(w,h,w,0,y,0,glass);
    for(const d of [0,h*.52,h]) g.box(w+1.6,.91,w+1.6,0,y+d,0,frame(y));
    for(let n=0;n<4;n++) {
      g.at(0,0,0,n*Math.PI/2);
      for(let j=-10;j<=10;j++) g.box(.28,h,.48,j*w/20,y,w/2,light);
    }
    g.at(0,0,0);
    flight.box(w,h+1,w,0,y,0,main);
    glow.box(w+1.69,.22,w+1.69,0,y+h+.51,0,light);
  }
  if(tokyo) {deck(144,38,10);deck(246,14,8);}
  else {deck(55,68,5);deck(114,39,6);deck(273,14,6);}
  const upper=tokyo?[[145,10],[182,8],[212,6],[246,4],[260,3]]:[[116,18],[151,12.7],[193,8],[236,5.2],[278,3.1]];
  for(let k=1;k<upper.length;k++) {
    const [a,r]=upper[k-1],[h,R]=upper[k],count=Math.ceil((h-a)/8);
    for(let n=0;n<count;n++) {
      const y=lerp(a,h,n/count),end=lerp(a,h,(n+1)/count),w=lerp(r,R,n/count),W=lerp(r,R,(n+1)/count);
      const c=frame(y);
      for(let j=0;j<4;j++) {
        g.at(0,0,0,j*Math.PI/2);
        beam(g,[-w,y,w],[-W,end,W],1.13,c);
        beam(g,[-w,y,w],[w,y,w],.57,c);
        beam(g,[-w,y,w],[W,end,W],.44,c);
        beam(g,[w,y,w],[-W,end,W],.44,c);
      }
      flight.box(w*2,end-y,w*2,0,y,0,c);
    }
  }
  g.at(0,0,0);
  const base=tokyo?257:279;
  g.cyl(1.07,2.29,base-116,0,116,0,shadow,10);
  for(let j=0;j<10;j++) {
    const dy=(t.clear-base)/10,r=(tokyo?3.07:2.16)*(1-j*.091);
    g.cyl(r-.16,r,dy,0,base+j*dy,0,j%2?light:main,12);
    g.cyl(r+.35,r+.35,.57,0,base+j*dy,0,shadow,12);
  }
  flight.box(5,t.clear-base,5,0,base,0,main);
  glow.ball(.68,0,t.clear,0,white);
}

// 三翼沿核心筒每隔一段轮流退台，圆弧翼端与横向银色遮阳带连成一体。
function cityBurj(g,solid,flight,t) {
  const silver=col(0xbcd5e0),blue=col(0x47829f),dark=col(0x28536d);
  const glow=GLOW.at(t.x,t.h,t.z);
  const heights=[.38,33,72,112,151,189,227,264,302,340,378,416,454,489,524,558,589,618,643,668,690,714];
  for(let j=1;j<heights.length;j++) {
    const y=heights[j-1],h=heights[j]-y,r=16.8-.68*j;
    const body=y<10?solid:flight;
    body.cyl(r,r,h,0,y,0,blue,16);
    g.at(0,0,0);
    g.cyl(r,r,h,0,y,0,blue,36);
    const floors=Math.max(1,Math.round(h/7.5));
    for(let k=0;k<floors;k++) g.cyl(r+.31,r+.31,.57,0,y+k*h/floors,0,silver,36);
    for(let side=0;side<3;side++) {
      const a=side*2*Math.PI/3+Math.PI/3;
      const length=42-5.88*Math.floor((j+side)/3),w=10.6-.406*j;
      if(length<=r*.9) continue;
      g.at(0,0,0,a);
      const c=side===1?dark:blue;
      g.box(w*2,h,length,0,y,length/2,c);
      g.cyl(w,w,h,0,y,length,c,24);
      const reach=length+w;
      body.box(w*2,h,reach,Math.sin(a)*reach*.5,y,Math.cos(a)*reach*.5,c,a);
      for(let k=0;k<floors;k++) {
        const base=y+k*h/floors;
        g.box(2*w+.48,.64,length,0,base,length/2,silver);
        g.cyl(w+.24,w+.24,.64,0,base,length,silver,20);
      }
      for(const u of [-1,1]) for(let k=0;k<5;k++)
        g.box(.37,h,.4,u*w,y,length*(1-.15*k),silver);
      for(let n=-4;n<=4;n++) g.cyl(.15,.15,h,w*Math.sin(n*.33),y,length+w*Math.cos(n*.33),silver,5);
      glow.at(t.x,t.h,t.z,a).cyl(w+.39,w+.39,.46,0,y+h-.51,length,P.white,20);
    }
  }
  g.at(0,0,0);
  for(let j=0;j<6;j++) {
    const radius=3.34-j*.49;
    g.cyl(radius-.43,radius,19,0,714+19*j,0,silver,16);
    g.cyl(radius+.25,radius+.25,.87,0,714+j*19,0,dark,12);
  }
  flight.cyl(.65,3.5,114,0,714,0,silver,12);
  glow.ball(.82,0,828,0,P.white);
}
