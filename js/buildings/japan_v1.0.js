/* 天守阁城郭、庭院与稻荷山道 */
'use strict';

const JPN={floorHeight:2*PERSON_HEIGHT,tile:col(0x376e6b),edge:col(0x243539),lacquer:col(0xbb3019),
  wood:col(0x472c25),plaster:col(0xfffaeb),gold:col(0xf7c34e),moss:col(0x64823d)};

// 护城河的岸墙在水下收脚，错缝石块上方是白灰墙与瓦当。
function castleBanks(b,s) {
  const rng=mulberry32(821);
  for(let side=0;side<4;side++) {
    const a=side*Math.PI/2;
    b.at(s.x,s.h,s.z,a);
    const d=b.detail();
    for(const inner of [true,false]) {
      const radius=inner?MOAT.inner:MOAT.outer, sign=inner?1:-1;
      const point=(u,h)=>[u*(radius-sign*h*2.04),h,radius-sign*h*2.04];
      panel(b,point(-1,-6),point(1,-6),point(1,0),point(-1,0),JPN.edge);
      for(let j=0;j<5;j++) {
        const n=Math.round(radius/1.42)+j%2;
        for(let i=0;i<n;i++) {
          const stone=(k,h)=>{
            const p=point(k/n*2-1,h);
            p[2]+=sign*0.12;
            return p;
          };
          panel(d,stone(i,-j),stone(i+0.98,-j),stone(i+0.98,-j-0.95),stone(i,-j-0.95),
            col(0x958c79).multiplyScalar(0.64+rng()*0.65));
        }
      }
    }
    function wall(left,right) {
      const x=(left+right)/2,w=right-left;
      b.box(w,1.25,2.7,x,-0.12,107,P.stoneD);
      b.box(w,2.05,1.38,x,1,107,JPN.plaster);
      b.box(w,0.51,2.1,x,3,107,JPN.edge);
      b.box(w,0.18,0.68,x,3.51,107,JPN.tile);
      for(let u=left+2;u<right;u+=4.6) d.box(0.38,0.67,1.46,u,1.88,107,JPN.wood);
    }
    if(side===0 || side===2) {
      const mid=side===0?0:56;
      wall(-108,mid-7); wall(mid+7,108);
      const f=b.detail();
      for(const sign of [-1,1]) {
        b.box(1.3,JPN.floorHeight,6,mid+sign*6.25,0,106,JPN.wood);
        f.box(0.5,JPN.floorHeight-.8,0.6,mid+sign*5.78,0,108.88,P.black);
      }
      const upper=.38+JPN.floorHeight;
      b.box(19,.46,7,mid,upper-.46,106,JPN.wood);
      b.box(17,JPN.floorHeight,6,mid,upper,106,JPN.plaster);
      for(let i=-2;i<=2;i++) casement(f,mid+i*3,upper+1.8,109,1.55,2.7,JPN.edge,3,false);
      b.at(s.x+Math.cos(a)*mid+Math.sin(a)*106,s.h,s.z-Math.sin(a)*mid+Math.cos(a)*106,a);
      tiledRoof(b,upper+JPN.floorHeight,21,10,14,0.7,3.4,JPN.tile,JPN.edge,0.67,true);
      b.at(s.x,s.h,s.z,a);
      // 两段独立桥面，栏杆内留出车身和行人的净宽。
      for(const z of [119,146]) b.deck(11.4,27.2,mid,0.38,z);
      b.overhead().box(13,1.15,54,mid,-0.78,132.5,JPN.wood);
      const deck=b.detail();
      for(let i=0;i<54;i++) deck.box(12.96,0.12,0.96,mid,0.28,106+i,
        col(0xab7752).multiplyScalar(0.83+rng()*0.22));
      for(const sign of [-1,1]) {
        const x=mid+sign*6.06;
        for(let i=0;i<=12;i++) {
          const z=106+4.4*i;
          b.box(0.59,2.1,0.59,x,0,z,JPN.wood);
          deck.ball(0.34,x,2.23,z,JPN.tile,1,1.4,1,0);
          if(i%3===0) b.cyl(0.61,0.79,10,x,-10,z,JPN.wood);
        }
        for(const y of [0.81,1.24,1.79]) b.box(0.28,0.22,53,x,y,132.5,JPN.wood);
      }
    } else wall(-108,108);
    // 四隅二重櫓
    b.at(s.x+99*(Math.cos(a)+Math.sin(a)),s.h,s.z+99*(Math.cos(a)-Math.sin(a)),a);
    b.add(frustumGeo(19,19,15,15,4),col(0x8b847b));
    for(let i=0;i<2;i++) {
      const w=15-i*4,y=4+i*JPN.floorHeight;
      const wall=JPN.floorHeight-(i?0:1.65);
      b.box(w,wall,w,0,y,0,JPN.plaster);
      b.box(w+0.2,1.35,w+0.2,0,y,0,JPN.wood);
      for(let k=0;k<4;k++) {
        const f=b.detail(0,y,0,k*Math.PI/2);
        for(const u of [-1,0,1]) casement(f,u*w*0.28,2.1,w/2,1.63,1.82,JPN.wood,3,false);
      }
      tiledRoof(b,y+wall,w+4,w+4,i?6:w-1,i?0.65:w-1,i?4.6:1.65,JPN.tile,JPN.edge,0.76,true);
    }
  }
}


// 将门前石阶和石垣顶平台的通行高度一起登记。
function castleStairs(b,s) {
  b.at(s.x,s.h,s.z);
  b.deck(16,7.8,0,4.775,-12,Math.PI/2,9.4/16,32,.005);
  b.deck(8,3.7,0,9.4,-21.8);
  const d=b.detail();
  const steps=b.overhead();
  for(let i=0;i<32;i++) {
    const h=(i+1)*9.4/32;
    steps.box(8.3,h,0.51,0,0,-4.25-0.5*i,i%2?P.stoneD:col(0x9f9789));
    d.box(8.25,0.075,0.51,0,h,-4.25-0.5*i,P.stone);
  }
  steps.box(8.3,9.4,3.65,0,0,-21.8,P.stoneD);
  for(const side of [-1,1]) {
    const u=side*4.24;
    for(let i=0;i<=8;i++) b.box(0.42,1.54,0.42,u,i*9.4/8,-4-2*i,JPN.wood);
    for(const y of [0.62,1.46]) beam(b,[u,y,-4],[u,9.4+y,-20],0.28,JPN.wood);
    d.box(1.7,4.15,0.14,side*0.88,9.42,-22.94,JPN.wood);
    for(let i=0;i<4;i++) d.box(1.72,0.16,0.18,side*0.88,10.16+i*0.94,-22.86,P.black);
    d.ball(0.19,side*0.28,11.32,-22.68,JPN.gold);
    d.box(0.31,4.55,0.46,side*2.05,9.4,-22.97,JPN.edge);
    d.glowBox(0.72,1.42,0.71,side*3.34,11.13,-23.02,P.lamp);
  }
  d.box(4.89,0.46,0.84,0,13.8,-23.02,JPN.edge);
  d.ball(0.57,0,14.63,-23.19,JPN.gold,1,1,0.41,1);
}

function stoneFoxes(b,x,y,z) {
  const stone=col(0xb6b2a4);
  for(const side of [-1,1]) {
    b.at(x+side*5.68,y,z,-side*0.53);
    b.box(2.28,0.38,2.6,0,0,0,P.stoneD);
    b.box(1.87,1.05,2.27,0,0.38,0,col(0x716c63));
    b.box(2.11,0.26,2.46,0,1.43,0,P.stone);
    b.ball(0.71,0,2.25,-0.37,stone,1,0.86,1.13);
    const f=b.detail();
    f.ball(0.61,0,2.81,0.13,stone,0.91,1.62,0.88);
    f.ball(0.62,0,3.78,0.25,stone,1,0.91,1);
    f.ball(0.36,0,3.64,0.84,P.stone,1,0.73,1.39);
    f.ball(0.14,0,3.72,1.28,JPN.edge);
    f.ball(0.54,0,3.18,0.22,JPN.lacquer,1,0.43,1.1);
    f.tri([-0.43,3.26,0.69],[0.43,3.26,0.69],[0,2.43,0.78],JPN.lacquer);
    for(const a of [-1,1]) {
      f.cone(0.29,0.88,a*0.33,4.02,0.21,stone,7);
      f.ball(0.087,a*0.31,3.91,0.75,P.black);
      f.cyl(0.16,0.13,1.22,a*0.26,1.75,0.47,stone);
      f.ball(0.23,a*0.26,1.78,0.6,stone,1,0.67,1.52);
    }
    for(let i=0;i<8;i++) f.ball(0.27+0.14*Math.sin(i*0.58),side*0.61,2+i*0.22,-0.62-0.44*Math.sin(i*0.53),stone);
  }
}

// 檐下从亮到暗的墙面，顶部收在梁后。明暗直接写入顶点，不增加阴影贴图。
function japanBay(g,x,y,z,w,h,tint,shade=.32) {
  const lo=tint.clone().multiplyScalar(.92),hi=tint.clone().multiplyScalar(shade);
  const a=[x-w/2,y,z],b=[x+w/2,y,z],c=[x+w/2,y+h,z],d=[x-w/2,y+h,z];
  const start=g.c.length;
  panel(g,a,b,c,d,tint);
  for(const [i,v] of [lo,lo,hi,lo,hi,hi].entries()) v.toArray(g.c,start+3*i);
}

// 一排独立起伏的筒瓦和下凹板瓦。瓦口的半圆封头在街面仰视时可见。
function japanCanopy(g,cx,y,z,width,depth,drop,tile) {
  const n=Math.ceil(width/.46),step=width/n;
  const lip=tile.clone().multiplyScalar(1.38),shadow=tile.clone().multiplyScalar(.44);
  const edge=cx-width/2;
  beam(g,[cx,y-.13,z],[cx,y-drop-.13,z+depth],width,P.dark,.22);
  for(let j=0;j<n;j++){
    const x=edge+step*(j+.5),r=step*.5;
    const point=(u,t)=>[x+r*u,y-t*drop+.105*(1-Math.abs(u)),z+t*depth];
    for(const side of [-1,1]){
      panel(g,point(0,0),point(side,0),point(side,1),point(0,1),side<0?lip:tile);
      g.tri(point(side,1),point(0,1),[x,y-drop-.14,z+depth],shadow);
    }
    for(let k=0;k<5;k++){
      const p=i=>[x+.118*Math.cos(i*Math.PI*.4),y-drop+.116*Math.sin(i*Math.PI*.4),z+depth+.018];
      g.tri([x,y-drop,z+depth+.018],p(k),p(k+1),k<2?lip:tile);
    }
  }
  for(let t=.4;t<depth;t+=.42)
    g.box(width,.036,.065,cx,y-drop*t/depth+.054,z+t,shadow);
  g.box(width+.09,.16,.17,cx,y-drop-.29,z+depth-.09,P.woodD);
}

// 障子以墙面外沿为基准，纸格退进木框，窗台、雨庇和挑撑向外出挑。
function gardenScreen(g,x,y,z,w,h,wood,paper,slats=5) {
  const shade=wood.clone().multiplyScalar(.48);
  g.box(w+.32,h+.26,.18,x,y-.13,z+.07,shade);
  japanBay(g,x,y,z+.23,w,h,paper,.5);
  for(let k=0;k<=slats;k++)
    g.box(k===0||k===slats ? .14 : .067,h+.14,.12,x+w*(k/slats-.5),y-.07,z+.27,wood);
  for(let k=0;k<=4;k++)
    g.box(w+.18,k%2 ? .055 : .105,.14,x,y+k*h/4-.04,z+.28,wood);
  g.box(w+.55,.17,.64,x,y-.26,z+.27,wood);
  g.box(w+.72,.14,.97,x,y+h+.22,z+.44,JPN.edge);
  for(const side of [-1,1]){
    g.box(.24,h+.48,.38,x+side*(w/2+.17),y-.2,z+.22,P.woodD);
    g.box(.29,.11,.44,x+side*(w/2+.17),y+.21,z+.23,JPN.edge);
  }
  for(const a of [-1,1]){
    const u=x+a*w*.4;
    beam(g,[u,y-.69,z+.06],[u,y-.26,z+.47],.13,wood);
    g.box(.15,.13,.8,u,y+h+.1,z+.39,wood);
  }
}

// 神社的拜殿、拜铃、注连绳和纸垂，朝向参拜者。
function shrine(b,x,y,z,angle=0) {
  b.at(x,y,z,angle);
  b.box(17,0.83,13,0,0,0,P.stoneD);
  b.box(16.6,0.32,12.6,0,0.82,0,JPN.wood);
  for(let i=0;i<4;i++) b.box(6.8,(i+1)*0.27,0.77,0,0,8.8-i*0.71,P.stoneD);
  const eave=1.1+JPN.floorHeight;
  b.box(12.6,JPN.floorHeight,7.5,0,1.1,-1.3,JPN.lacquer);
  b.box(11.9,4.97,0.35,0,1.16,2.56,JPN.wood);
  for(const sx of [-7,-3.6,3.6,7]) for(const sz of [-5.2,5.2]) {
    b.cyl(0.39,0.46,JPN.floorHeight-.4,sx,1.09,sz,JPN.lacquer,12);
    b.cyl(0.52,0.52,0.38,sx,1.08,sz,P.black);
    b.box(1.45,0.53,1.45,sx,eave-.6,sz,JPN.gold);
  }
  b.box(17,0.7,12.4,0,eave-1.18,0,JPN.lacquer);
  tiledRoof(b,eave,21,17,12,0.54,5,JPN.edge,JPN.wood,1.11,true);
  b.box(14,0.65,0.8,0,eave+4.91,0,JPN.gold);
  const black=col(0x241f28), cream=col(0xf4dec0);
  // 回廊侧窗和背殿的漆木立柱、镀金柱箍。
  for(const side of [-1,1]){
    const flank=b.detail(0,0,-1.3,side*Math.PI/2);
    gardenScreen(flank,0,2.56,6.3,4.36,3.3,black,cream,8);
    japanCanopy(flank,0,6.46,6.28,6.12,1.64,.46,JPN.tile);
    for(const u of [-3.32,3.32]){
      flank.box(.38,5.8,.46,u,1.13,6.31,JPN.lacquer);
      for(const y of [1.22,6.27]) flank.box(.44,.21,.51,u,y,6.34,JPN.gold);
    }
  }
  const rear=b.detail(0,0,0,Math.PI);
  japanCanopy(rear,0,6.47,5.04,12.86,2.11,.49,JPN.tile);
  for(const u of [-3.72,0,3.72]) gardenScreen(rear,u,2.52,5.05,2.75,3.21,black,cream);
  const f=b.detail();
  // 拜殿缘板顺进深铺排，保留正中的石阶净宽。
  for(let i=-19;i<=19;i++){
    const tone=JPN.wood.clone().multiplyScalar(.74+.08*((i+20)*3%5));
    f.box(.399,.036,3.4,i*.42,1.143,4.55,tone);
  }
  for(const side of [-1,1]){
    // 低栏杆在台阶两侧收头。黑漆擬宝珠下面用金箍隔开朱柱。
    for(const x of [3.65,5.8,7.95]){
      f.box(.18,1.02,.18,side*x,1.16,6.06,JPN.lacquer);
      f.cyl(.142,.142,.09,side*x,2.15,6.06,JPN.gold,8);
      f.ball(.158,side*x,2.36,6.06,black,1,1.22,1,1);
      f.cyl(.024,.091,.16,side*x,2.5,6.06,black,8);
    }
    for(const y of [1.44,1.82,2.03]) f.box(4.56,.108,.13,side*5.8,y,6.06,JPN.lacquer);
    f.box(4.65,.063,.18,side*5.8,2.115,6.06,black);
    for(let j=1;j<12;j++) f.box(.07,.34,.08,side*(3.65+j*4.3/12),1.52,6.06,JPN.lacquer);
    // 朱扉与金铜铰链。
    f.box(.21,4.89,.34,side*2.78,1.18,2.97,black);
    for(const y of [1.58,3.29,5.56]){
      f.box(.86,.13,.088,side*2.44,y,3.16,JPN.gold);
      f.cyl(.078,.078,.33,side*2.72,y-.1,3.22,black,8);
      for(const dx of [2.09,2.41]) f.ball(.035,side*dx,y+.06,3.21,black,1,1,.58,0);
    }
    f.add(new THREE.TorusGeometry(.195,.04,5,12),JPN.gold,f.xf(side*.42,2.97,3.31));
  }
  // 门楣上方的菱格透雕从暗底挑出，深檐下仍能辨识轮廓。
  f.box(12.42,.84,.23,0,6.01,2.61,black);
  for(const y of [5.9,6.78]) f.box(12.65,.145,.52,0,y,2.8,JPN.lacquer);
  for(let j=-9;j<=9;j++){
    const x=j*.64;
    for(const k of [-1,1]){
      beam(f,[x,6.04,2.78],[x+k*.305,6.41,2.78],.052,cream);
      beam(f,[x,6.78,2.78],[x+k*.305,6.41,2.78],.052,cream);
    }
    if(j%3===0) f.ball(.106,x,6.41,2.81,JPN.gold,1,1,.52,0);
  }
  for(let i=-14;i<=14;i++){
    const x=i*.7,lift=1.11*(x/10.5)**4;
    beam(f,[x*.8,eave-.94,5.18],[x,eave-.45+lift,8.31],.19,JPN.lacquer,.22);
    f.box(.21,.21,.21,x,eave-.55+lift,8.33,cream);
  }
  f.box(16.42,.49,.4,0,eave-1.43,5.96,black);
  for(const y of [eave-1.48,eave-1.01]) f.box(16.62,.094,.48,0,y,5.96,JPN.gold);
  for(const x of [-7,-3.6,3.6,7]){
    for(const y of [1.47,6.03,6.32]) f.cyl(.5,.51,.096,x,y,5.2,JPN.gold,12);
    for(let i=0;i<3;i++){
      f.box(1.05+.43*i,.19,1.2+.42*i,x,6.39+i*.35,5.3,i%2?cream:black);
      for(const k of [-1,1]) f.box(.3,.23,.56,x+k*(.38+.21*i),6.55+i*.35,5.73+i*.2,JPN.lacquer);
    }
  }
  for(let j=-2;j<=2;j++) f.add(new THREE.CylinderGeometry(.23,.23,2.83,10),JPN.wood,
    f.xf(j*2.21,eave+5.69,0,0,Math.PI/2));
  for(const k of [-1,1]) {
    casement(f,k*4.38,2.02,2.8,2.1,3.35,JPN.lacquer,5,false);
    for(const y of [1.51,3.22,5.49]){
      f.box(2.13,.21,.18,k*1.36,y,3.05,black);
      for(const dx of [-.87,.87]) f.ball(.086,k*1.36+dx,y+.1,3.17,JPN.gold,1,1,.6,0);
    }
    for(let j=-2;j<=2;j++) f.box(.12,3.92,.11,k*1.36+j*.44,1.7,3.03,black);
    for(const dx of [-.48,0,.48]) f.box(.073,1.52,.12,k*5.4+dx,4.94,5.9,black);
    f.box(1.1,.088,.12,k*5.4,5.69,5.91,black);
    f.box(2.65,4.73,0.23,k*1.36,1.17,2.88,JPN.lacquer);
    f.ball(0.24,k*0.42,3.2,3.1,JPN.gold);
    f.glowBox(0.97,1.6,1,k*5.4,4.9,5.29,P.lamp);
    for(const yy of [4.78,6.36]) f.box(1.19,0.24,1.1,k*5.4,yy,5.29,P.black);
    for(const side of [-1,1]) beam(f,[k*5.6,11.9,side*1.46],[k*5.6,14.6,-side*1.46],0.3,JPN.gold);
  }
  const tie=u=>[u,5.78+0.032*u*u,5.64];
  for(let i=-6;i<6;i++) {
    beam(f,tie(i),tie(i+1),0.19,P.hay);
    if(i%2===0) for(let j=0;j<4;j++) f.box(0.39,0.21,0.08,i+(j%2)*0.16,tie(i)[1]-0.2*j-0.2,5.71,P.white);
  }
  f.ball(0.44,0,5.37,5.72,JPN.gold);
  f.cyl(0.095,0.12,3,0,2.2,5.76,P.hay);
  b.box(3.8,1.18,1.25,0,1.12,5.51,JPN.wood);
  for(let i=-6;i<=6;i++) f.box(0.14,0.11,1.32,i*0.28,2.3,5.51,P.wood);
}

// 白砂耙纹在石组附近转成同心涟漪。
function zenCourt(b,s) {
  b.at(s.x+60,s.h,s.z+45);
  const rocks=[[-13,-5,3.1],[-4,6,2.35],[9,-4,3.4],[15,7,1.65]];
  b.box(48,0.14,33,0,0,0,col(0xe9e1cf));
  const rake=b.detail(), line=col(0xbaad9b);
  for(let j=-23;j<=23;j++) {
    const point=x=>[x,0.16,j*0.66+0.35*Math.sin(x*0.23+j*0.16)];
    for(let i=-24;i<24;i++) {
      const a=point(i),p=point(i+1);
      if(rocks.some(([x,z,r])=>Math.hypot(x-i-0.5,z-a[2])<r+3.55)) continue;
      panel(rake,a,p,[p[0],0.16,p[2]+0.095],[i,0.16,a[2]+0.095],line);
    }
  }
  for(const [x,z,r] of rocks) {
    b.ball(r,x,r*0.42,z,col(0x666361),0.8,1.14,0.95,0);
    b.ball(r*0.64,x+r*0.72,0.6,z+0.73,col(0x837e75),1.1,0.93,0.86,0);
    rake.ball(r+0.6,x,0.15,z,JPN.moss,1.02,0.17,1,1);
    const moss=mulberry32(4200+x);
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10,u=x+Math.cos(a)*(r+.29),v=z+Math.sin(a)*(r+.29);
      const radius=.31+moss()*.41;
      rake.ball(radius,u,.24,v,col(j%3?0x6d873b:0x95a94b),1.12,.41+moss()*.36,.94,0);
      if(j%4===0) rake.ball(.28,u+.23,.27,v+.38,P.stoneD,1.24,.68,.85,0);
    }
    for(let j=0;j<5;j++) rake.add(new THREE.RingGeometry(r+0.96+j*0.58,r+1.08+j*0.58,48),line,rake.xf(x,0.17,z,0,-Math.PI/2));
  }
  for(const side of [-1,1]) {
    b.box(49,0.43,0.58,0,0,side*16.54,P.stoneD);
    b.box(0.58,0.43,33,side*24,0,0,P.stoneD);
  }
  b.box(48,3.3,0.79,0,0,-17,JPN.plaster);
  b.box(49,0.39,1.36,0,3.25,-17,JPN.edge);
  // 土墙筒瓦、下部竹编篱、黑绳绑扎，砂庭中间留白。
  for(let j=-44;j<=44;j++){
    const x=j*.54;
    rake.box(.17,.14,1.49,x,3.61,-17,JPN.tile);
    rake.box(.15,1.21,.14,x,.43,-16.49,col(j%3?0xb5a06e:0x9d8753));
    if(j%4===0) for(const y of [.73,1.37])
      rake.box(.114,.18,.11,x,y,-16.26,JPN.edge);
  }
  for(const y of [.73,1.37,3.01]) rake.box(48,.112,.17,0,y,-16.36,P.woodD);
  for(const side of [-1,1]){
    for(let j=-7;j<=7;j++){
      rake.box(.26,1.06,.29,side*24,.44,j*2.18,JPN.wood);
      rake.box(.31,.11,.32,side*24,1.48,j*2.18,JPN.edge);
    }
    for(const y of [.74,1.25]) rake.box(.16,.14,32,side*24,y,0,P.wood);
  }
  b.box(48,0.51,4.8,0,0,19,JPN.wood);
  b.deck(46,4.8,0,.63,19);
  for(let i=-11;i<=11;i++) {
    rake.box(1.97,0.12,4.8,i*2,0.51,19,P.wood);
    if(i%2===0) rake.box(0.38,3.32,0.93,i*2,0,-17,JPN.wood);
  }
}

function gardenPaths(b,s) {
  const rng=mulberry32(412);
  b.at(s.x,s.h,s.z);
  const d=b.detail();
  for(const [x,z,w,l] of [[0,44,10,123],[-56,-51,6,109],[0,0,118,6],[61,8,6,29],
    [-16,40,33,4],[17,64,36,4],[-87,25,4,33],[-29,-83,58,4]]) {
    b.box(w,0.085,l,x,0,z,col(0xc7b698));
    if(w>8 && l>10) for(let i=0;i<48;i++) for(let k=-1;k<=1;k++)
      d.box(3.24,0.06,2.48,k*3.3,0.054,i*2.55-15.9,col(0xbbb4a6).multiplyScalar(0.9+0.17*rng()));
  }
  // 露地：飞石穿过苔岛、手水钵与竹篱。
  b.at(s.x-81,s.h,s.z-53);
  for(let i=0;i<24;i++) {
    const a=i*0.2618;
    b.cyl(1.27,1.41,0.18,13*Math.sin(a),0,11*Math.cos(a),P.stoneD,7,a);
  }
  for(let k=0;k<12;k++) {
    const x=Math.sin(k*2.4)*7,z=Math.cos(k*2.4)*6;
    b.detail().ball(3.6,x,0,z,JPN.moss,1.3,0.26,1,1);
    if(k%3===0) b.ball(2.2,x,0.74,z,col(0x636c66),0.85,1.38,1.06,0);
  }
  for(let i=0;i<12;i++) b.cyl(1.27,1.39,0.21,Math.sin(i*0.8)*2,0,13+i*2.13,P.stone,7,i);
  b.cyl(1.42,1.04,1.26,6,0,16,P.stoneD,12);
  b.cyl(1.19,1.19,0.045,6,1.26,16,P.water,14);
  for(const y of [0.73,1.84]) b.box(35,0.15,0.15,0,y,-17,P.wood);
  for(let i=0;i<43;i++) b.detail().cyl(0.15,0.15,2.5+rng()*0.28,i*0.81-17,0,-17,P.hay,6);
}

// 朱柱、黑根卷、岛木、贯与两端上翘的笠木。整条参道共用一套实例几何。
function inariGates(scene,b) {
  const g=new GeoBuilder(), red=col(0xf04417), black=col(0x211e21);
  for(const sign of [-1,1]) {
    const x=sign*3.31;
    g.cyl(0.36,0.43,8.53,x,-0.72,0,red,14);
    g.cyl(0.46,0.48,3.35,x,-1.56,0,black,14);
    g.cyl(0.5,0.5,0.18,x,1.74,0,black,14);
    g.cyl(0.51,0.52,0.24,x,7.54,0,black,12);
    g.box(0.79,0.19,0.65,x,6.63,0,red);
  }
  g.box(8.34,0.43,0.44,0,6.16,0,red);
  g.box(0.68,1.27,0.44,0,6.56,0,red);
  for(const k of [-1,1]){
    g.box(1.04,1.51,.11,0,6.38,k*.27,JPN.gold);
    g.box(.88,1.35,.09,0,6.46,k*.35,black);
    g.add(new THREE.TorusGeometry(.284,.045,5,18),JPN.gold,g.xf(0,7.15,k*.413));
    g.ball(.12,0,7.15,k*.43,JPN.gold,1,1,.48,0);
    for(const h of [1.83,5.94,6.69]) g.cyl(.417,.417,.087,k*3.31,h,0,JPN.gold,10);
  }
  const cap=(i,y)=>[i*0.85,y+0.54*(i/6)**4,0];
  for(let i=-6;i<6;i++) {
    beam(g,cap(i,7.92),cap(i+1,7.92),0.77,red,0.4);
    beam(g,cap(i,8.28),cap(i+1,8.28),1.01,black,0.39);
  }
  const gates=[], rng=mulberry32(7192);
  for(let i=17;i<INARI_PATH.length-19;i+=2) {
    if(i%72>63) continue;
    const p=INARI_PATH[i], big=i===17||i%72===1;
    const scale=big?1.23:0.96+rng()*0.07;
    const h=getHeight(p.x,p.z);
    gates.push({p,h,scale});
    b.collision.at(p.x,h,p.z,p.angle);
    for(const sign of [-1,1]) b.collision.cyl(0.47*scale,0.49*scale,10*scale,sign*3.31*scale,-1.6,0,red,6);
    b.flight.at(p.x,h,p.z,p.angle).box(10.2*scale,2.72*scale,0.93*scale,0,6.1*scale,0,red);
    if(big) {
      b.at(p.x,h,p.z,p.angle);
      const f=b.detail();
      f.box(1.26,1.97,0.26,0,7.79,0.44,JPN.gold);
      f.box(1.08,1.78,0.3,0,7.9,0.47,JPN.edge);
      for(let j=0;j<3;j++) f.box(0.23,0.25,0.09,0,8.14+j*0.52,0.64,JPN.gold,0.78);
    }
  }
  const mesh=new THREE.InstancedMesh(g.geometry(),MAT,gates.length);
  const dummy=new THREE.Object3D();
  gates.forEach(({p,h,scale},i)=>{
    dummy.position.set(p.x,h,p.z);
    dummy.rotation.y=p.angle; dummy.scale.setScalar(scale); dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,col(0xfff9f4).multiplyScalar(0.87+rng()*0.15));
  });
  mesh.name='千本鸟居 · 朱红回廊';
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(INARI.x-87,INARI_PATH[204].h,INARI.z-127),220);
  // 远眺时保留红柱和黑色笠木，省去每座鸟居的金饰与环箍。
  const silhouette=new GeoBuilder();
  for(const side of [-1,1]){
    silhouette.cyl(.4,.45,8.53,side*3.31,-.72,0,red,5);
    silhouette.cyl(.48,.48,3.35,side*3.31,-1.56,0,black,5);
  }
  silhouette.box(8.34,.43,.44,0,6.16,0,red);
  silhouette.box(10.2,.42,.77,0,7.72,0,red);
  silhouette.box(10.2,.48,1.01,0,8.13,0,black);
  const far=silhouette.geometry();
  far.boundingSphere=mesh.geometry.boundingSphere;
  addIslandLevels(scene,mesh,far.boundingSphere,[[560,far]]);
  mesh.frustumCulled=true;
  scene.add(mesh);
  const end=INARI_PATH[INARI_PATH.length-1];
  shrine(b,end.x,getHeight(end.x,end.z)-0.11,end.z);
  stoneFoxes(b,end.x,end.h-0.14,end.z+11.4);
  // 石灯笼与杉木、竹林在弯道外侧错落分布，树干避开相邻折返段。
  for(let i=10;i<INARI_PATH.length-10;i+=2) {
    const p=INARI_PATH[i];
    for(const side of [-1,1]) {
      const lamp=i%18===10;
      const dist=side*(lamp?5.5:8.9+rng()*4);
      const x=p.x+Math.cos(p.angle)*dist,z=p.z-Math.sin(p.angle)*dist;
      if(inariDistance(x,z)<(lamp?4.6:8.6) || Math.hypot(x-end.x,z-end.z)<20) continue;
      const h=getHeight(x,z);
      if(lamp) stoneLantern(b,x,h-0.19,z);
      else b.plant(rng()<0.26?'cypress':'sugi',x,h-0.45,z,1.22+rng()*0.92,rng()*6.28);
    }
  }
  for(let i=0;i<1380;i++) {
    const x=INARI.x-207+rng()*269,z=INARI.z-9-rng()*272,d=inariDistance(x,z);
    if(d<14 || d>48 || Math.hypot(x-end.x,z-end.z)<20) continue;
    const type=rng(),scale=1.04+rng()*1.46,yaw=rng()*6.28,h=getHeight(x,z);
    if(snowCover(x,z,h)>0) continue;
    b.plant(type<0.23?'bamboo':type<0.56?'round':type<0.76?'cypress':'pine',
      x,h-0.43,z,scale,yaw);
  }
  // 北岸林带衔接山脚与参道，避开折返点、北桥和已有的近道杉林。
  const castle=SITE.japan;
  for(let row=0;row<8;row++) for(let i=-22;i<=22;i++) {
    const x=castle.x+i*9+rng()*6-3,z=castle.z-176-row*10-rng()*6;
    const h=getHeight(x,z);
    if(inariDistance(x,z)<24 || snowCover(x,z,h)>0 || rng()<.21) continue;
    const t=rng();
    b.plant(t<.36?'sugi':t<.63?'pine':t<.84?'round':'cypress',
      x,h-.42,z,.93+row*.065+rng()*.82,rng()*6.28);
  }
}

// 参道柳杉的下枝较高，浓荫留在鸟居上方。
function sugiGeometry() {
  const g=new GeoBuilder(), wood=col(0x654334);
  g.cyl(0.19,0.63,13,0,0,0,wood,9);
  for(let i=0;i<16;i++) {
    const a=i*2.4, u=Math.cos(a), v=Math.sin(a),r=2.52-i*0.13,h=6.23+i*0.59;
    beam(g,[0,h,0],[u*r,h+0.7,v*r],0.19,wood);
    g.ball(1.7-i*0.059,r*u,h+0.84,v*r,i%3===0?P.pine:col(0x194934),1.15,0.72,1.03,0);
    if(i%3===0) beam(g,[0,0.89,0],[1.33*u,0,1.33*v],0.37,wood);
  }
  g.cone(2.22,8.3,0,8.1,0,col(0x226344),9);
  return g.geometry();
}

// 薄片带凹口和中脊。每株树的花瓣从自己的树冠起落，复用全岛风场与时间。
function fallingBlossoms(scene,trees,s) {
  const rng=mulberry32(5456), geometry=new THREE.InstancedBufferGeometry();
  const edge=[[0,-1],[0.52,-0.47],[0.68,0.26],[0.35,0.83],[0,0.62],[-0.35,0.83],[-0.68,0.26],[-0.52,-0.47]];
  const pos=[],roots=[],seeds=[],colors=[];
  for(let i=0;i<edge.length;i++) pos.push(0,0,0.2,...edge[i],0,...edge[(i+1)%edge.length],0);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  for(const tree of trees) for(let i=0;i<102;i++) {
    const a=rng()*6.28,d=Math.sqrt(rng())*5.21*tree.s;
    const x=tree.x+d*Math.cos(a),z=tree.z+d*Math.sin(a);
    roots.push(x,s.h+0.16,z,tree.s*(4.65+rng()*2.8));
    seeds.push(rng(),rng(),rng(),rng());
    const c=col(tree.white?(i%2?0xfffbfa:0xffedf4):(i%2?0xff97be:0xffbad6));
    colors.push(c.r,c.g,c.b);
  }
  geometry.instanceCount=roots.length/4;
  geometry.setAttribute('origin',new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(seeds),4));
  geometry.setAttribute('petalTint',new THREE.InstancedBufferAttribute(new Float32Array(colors),3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(s.x,s.h+6,s.z),265);
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.time=WIND.time;
    shader.uniforms.petalLight=waterSky;
    shader.uniforms.breeze=WIND.vector;
    shader.vertexShader=`uniform float time; uniform vec2 breeze;
      attribute vec4 origin, seed; attribute vec3 petalTint;
      varying vec3 shadePetal;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      float age=fract(seed.x+time*(0.083+seed.y*0.068));
      float spin=seed.w*29.0+time*(1.8+seed.z*2.4);
      float fall=min(age,0.885);
      float flutter=sin(spin*1.43);
      vec3 drift=vec3((breeze*fall*(1.1+seed.z*1.9)+
        vec2(sin(spin*0.67),cos(spin*0.42))*0.81*(1.0-smoothstep(0.76,0.885,age))),max(0.0,1.0-age*1.13)*origin.w).xzy;
      float air=smoothstep(0.0,0.65,drift.y);
      drift.y+=flutter*0.14*air;
      vec3 v=position;
      v.yz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*v.yz;
      v.xy=mat2(cos(spin*0.7),sin(spin*0.7),-sin(spin*0.7),cos(spin*0.7))*v.xy;
      v=mix(position.xzy,v,air);
      float size=(0.032+seed.z*0.061)*smoothstep(0.0,0.045,age)*(1.0-smoothstep(0.93,1.0,age));
      vec3 transformed=origin.xyz+drift+v*size;
      float height=transformed.y;
      if(height<origin.y+0.05) transformed.y=origin.y+0.006*seed.w;
      shadePetal=petalTint;
    `);
    shader.fragmentShader='uniform vec3 petalLight; varying vec3 shadePetal;\n'+shader.fragmentShader.replace('#include <output_fragment>',
      'outgoingLight=shadePetal*(0.18+0.86*smoothstep(0.0,0.72,petalLight.b));\n#include <output_fragment>');
  };
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='落英 · 白樱与粉樱';
  scene.add(mesh);
}

function castleBlossoms(b,s,scene) {
  const rng=mulberry32(6587), trees=[];
  function plant(x,z,scale) {
    const white=trees.length%5===1 || trees.length%5===3;
    const tree={x:s.x+x,z:s.z+z,s:scale,white};
    b.plant(white?'sakuraWhite':'sakuraPink',tree.x,s.h-0.14,tree.z,scale,rng()*6.28);
    trees.push(tree);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<8;i++) plant(side*(9.6+2*rng()),-9+i*12.35+rng()*2,1.17+0.26*rng());
    for(let i=0;i<12;i++) {
      const u=-83+i*15;
      if(Math.abs(u+56)>7) plant(u,side*(92+rng()*6),1.1+0.65*rng());
      if(Math.abs(u)>17 && Math.abs(u-40)>9) plant(side*(94+rng()*6),u,1.24+rng()*0.45);
    }
    for(let i=0;i<13;i++) {
      const u=-141+i*23;
      if(Math.abs(u)>12 && Math.abs(u+56)>10) plant(u,side*161,1.16+0.45*rng());
    }
  }
  for(const [x,z] of [[-80,18],[-31,14],[-19,49],[-26,75],[-61,81],[-44,66],[-72,73],
    [-38,-24],[-35,-49],[-66,-33],[-72,-72],[-42,-71],[37,-68],[55,-56],[80,-34],
    [39,-22],[82,8],[29,19],[34,35],[31,58],[58,77],[81,72]]) plant(x,z,1.13+0.57*rng());
  // 城外町屋沿街的樱花沿用城内的风场和落樱。
  for(const side of [-1,1]) for(const row of [-1,1]) {
    for(const u of [20,39,57,75,87,105,125])
      plant(-6+side*u,200+row*(8.4+rng()),.68+.28*rng());
    plant(-6+side*85,200+row*21,1.08);
  }
  for(const side of [-1,1]) {
    for(let j=0;j<16;j++) plant(side*(170+rng()*1.8),-134+j*21,.82+rng()*.42);
    plant(side*149,190,.92);
  }
  fallingBlossoms(scene,trees,s);
}
