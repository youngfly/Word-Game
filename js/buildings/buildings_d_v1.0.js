/* 云端漫游 v1.0 · 建筑群（外）：古罗马神庙群、中式园林、清真寺 */
'use strict';

// 柱：柱础 + 柱身 + 柱头（y 为柱底）
function stoneColumn(b, x, y, z, r, h, color, cap) {
  b.box(r * 2.6, 0.5, r * 2.6, x, y, z, color);
  const accent = color.clone().multiplyScalar(0.78);
  b.cyl(r*0.82,r,h,x,y+0.5,z,color,16);
  b.cyl(r*1.14,r*1.19,0.38,x,y+0.5,z,accent,16);
  b.cyl(r*1.21,r*0.84,0.64,x,y+h-0.12,z,color,16);
  b.cyl(r*0.94,r*0.94,0.18,x,y+h-0.32,z,accent,16);
  const f = b.detail(x,y,z);
  for (let i = 0; i < 12; i++) {
    const a = i*Math.PI/6;
    const pt = (radius,h) => [radius*Math.sin(a),h,radius*Math.cos(a)];
    beam(f,pt(r*0.995,0.92),pt(r*0.83,h-0.29),r*0.094,accent);
  }
  b.box(r * 2.5, 0.6, r * 2.5, x, y + 0.5 + h, z, cap || color);
}


// ---------- 古罗马神庙群：主神庙、圆形神殿、凯旋门、斗兽场、水道桥 ----------
function buildRome(b, s) {
  const y = s.h - 0.3;
  const rng = mulberry32(1415);
  const MARBLE = col(0xf3eee2), MARBLE_D = col(0xd9d2c2), ROOF = col(0xc9603c), BRONZE = col(0x8a6a3a);
  const PAVE = col(0xe2d8c0), DARK = col(0x4a4038), SAND = col(0xe6d9b8), CYPRESS = col(0x2f6b45);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);
  const cypress = (lx, lz, h) => { A(lx, lz); b.cyl(0.4, 0.5, 1.6, 0, 0, 0, P.trunk, 5); b.cone(1.9, h, 0, 1.2, 0, CYPRESS, 7); };

  A(0, 0);
  b.box(170, 0.4, 140, 0, 0, 0, PAVE);                          // 广场石板

  // 主神庙：三层台基 + 围柱 + 檐部 + 三角楣
  A(0, -18);
  for (let i = 0; i < 3; i++) b.box(42 - i * 2.4, 0.9, 64 - i * 2.4, 0, i * 0.9, 0, i % 2 ? MARBLE_D : MARBLE);
  const ty = 2.7, CH = 13, CR = 1.15;
  b.box(24, 13, 44, 0, ty, 0, MARBLE_D);                        // 内殿
  b.box(5, 9, 0.6, 0, ty, 22.2, DARK);                          // 大门
  for (let i = 0; i < 8; i++) {                                 // 前后各 8 根柱
    const cx = -15.4 + i * 4.4;
    stoneColumn(b, cx, ty, 27, CR, CH, MARBLE);
    stoneColumn(b, cx, ty, -27, CR, CH, MARBLE);
  }
  for (let i = 1; i < 12; i++) {                                // 两侧各 10 根柱
    const cz = -27 + i * 4.9;
    stoneColumn(b, -15.4, ty, cz, CR, CH, MARBLE);
    stoneColumn(b, 15.4, ty, cz, CR, CH, MARBLE);
  }
  b.box(37, 2.2, 60, 0, ty + CH + 1.1, 0, MARBLE);              // 檐部
  b.box(38, 0.8, 61, 0, ty + CH + 3.3, 0, ROOF);                // 屋檐线
  b.gable(37, 7.5, 60, 0, ty + CH + 4.1, 0, MARBLE);
  for (const sign of [-1,1]) {
    beam(b,[0,27.63,0],[sign*19.4,19.78,0],61.26,ROOF,0.49);
    const face = b.detail(0,0,0,sign > 0 ? 0 : Math.PI);
    face.gable(31,5.73,0.37,0,20.35,30.08,MARBLE_D);
    face.box(38.3,0.54,0.82,0,19.77,30.34,MARBLE);
    for (const s of [-1,1]) beam(face,[0,27.53,30.64],[s*19.4,19.74,30.64],0.73,MARBLE,0.66);
    for (let k = -9; k <= 9; k++) face.box(0.61,1.52,0.48,k*1.95,17.23,30.03,MARBLE_D);
    for (let k = -3; k <= 3; k++) {
      const h = 3.28-0.65*Math.abs(k);
      face.cyl(0.52,0.88,h,k*3,20.76,30.26,MARBLE,7);
      face.ball(0.58,k*3,21.28+h,30.26,MARBLE,1,1.18,1,0);
    }
  }            // 三角楣与屋顶
  for (const sz of [-1, 1]) {                                   // 山花顶饰
    b.ball(0.9, 0, ty + CH + 12.2, sz * 29.6, P.gold, 1, 1, 1, 0);
    for (const sx of [-1, 1]) b.ball(0.8, sx * 18, ty + CH + 4.8, sz * 29.6, P.gold, 1, 1, 1, 0);
  }

  // 两座圆形神殿
  for (const lx of [-56, 56]) {
    A(lx, 22);
    b.cyl(9.5, 10.5, 1.6, 0, 0, 0, MARBLE_D, 16);
    b.cyl(4.2, 4.2, 8, 0, 1.6, 0, MARBLE, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283;
      stoneColumn(b, Math.sin(a) * 8, 1.6, Math.cos(a) * 8, 0.75, 8, MARBLE);
    }
    b.cyl(9.2, 9.2, 1.2, 0, 10.2, 0, MARBLE_D, 16);
    b.cone(9.6, 5, 0, 11.4, 0, ROOF, 16);
    b.ball(0.8, 0, 17, 0, P.gold, 1, 1, 1, 0);
  }

  // 凯旋门
  A(0, 50);
  for (const px of [-13,-6,6,13]) {
    b.box(3.4,15,9,px,0,0,MARBLE);
    b.box(3.67,1.6,9.5,px,0,0,MARBLE_D);
    b.box(3.68,0.6,9.5,px,9,0,MARBLE_D);
  }
  b.overhead().box(31,3.2,9.6,0,15,0,MARBLE_D);
  const crown = b.overhead();
  crown.box(27,4.5,8.6,0,18.2,0,MARBLE);
  crown.box(28.5,0.8,9.4,0,22.7,0,MARBLE_D);
  for (const px of [-9.5,0,9.5]) {
    const radius = px ? 1.8 : 4.3, spring = px ? 7.6 : 10.3;
    arcade(crown,px,spring,0,radius,radius,9,MARBLE,MARBLE_D);
    if (px) crown.box(3.6,5.26,9,px,9.74,0,MARBLE);
  }
  for (const s of [-1,1]) {
    crown.box(13,3,0.26,0,19,s*4.38,BRONZE);
    for (let i = 0; i < 3; i++) crown.box(10.8-i,0.14,0.15,0,19.7+i*0.64,s*4.56,MARBLE_D);
  }
  for (const px of [-14.4, -6.4, 6.4, 14.4]) for (const pz of [-4.8, 4.8]) stoneColumn(b, px, 0, pz, 0.55, 11, MARBLE_D);
  crown.box(3, 3, 3, 0, 23.5, 0, MARBLE_D);
  crown.ball(1.3, 0, 28, 0, BRONZE, 1, 1.3, 1, 0);                  // 门顶雕像

  // 斗兽场：三层环形看台 + 沙地
  A(62, -42);
  // 椭圆外圈按弦长排三层拱券，内圈看台逐级退台。
  const bays = 28, step = 2*Math.PI/bays;
  const point = (i,t,y) => [(31-t)*Math.sin(i*step),y,(25-t)*Math.cos(i*step)];
  for (let i = 0; i < bays; i++) {
    const [x,,z] = point(i,0,0), [nx,,nz] = point(i+1,0,0);
    const width = Math.hypot(nx-x,nz-z), angle = Math.atan2(z-nz,nx-x);
    b.box(1.82,17.94,2.16,x,0,z,MARBLE_D,angle);
    const face = b.overhead((x+nx)/2,0,(z+nz)/2,angle);
    const radius = (width-1.64)/2;
    for (let j = 0; j < 3; j++) {
      const y0 = j*6;
      arcade(face,0,y0+3.18,0,radius,2.04,1.72,MARBLE,MARBLE_D);
      // 逐段共用边界，避免楼板在相邻拱券接缝处闪烁。
      for (const [low,high,t,c] of [[5.45,5.84,1.24,MARBLE_D],[5.84,6,1.38,MARBLE]]) {
        const outer = k => point(k,-t,y0+low), inner = k => point(k,t,y0+low);
        const up = k => point(k,-t,y0+high), back = k => point(k,t,y0+high);
        panel(b,outer(i),outer(i+1),up(i+1),up(i),c);
        panel(b,inner(i),inner(i+1),back(i+1),back(i),c);
        if (high === 6) panel(b,up(i),up(i+1),back(i+1),back(i),c);
        if (low === 5.45) panel(b,outer(i),outer(i+1),inner(i+1),inner(i),c);
      }
      face.cyl(0.37,0.43,5.52,-width/2,y0,1.03,MARBLE,8);
      face.box(1.1,0.35,0.92,-width/2,y0+5.06,1.09,MARBLE);
    }
    for (let row = 0; row < 12; row++) {
      const t = 3.1+row*1.03, high = 14.6-row*1.08;
      panel(b,point(i,t,high),point(i+1,t,high),point(i+1,t+1.03,high),point(i,t+1.03,high),MARBLE);
      panel(b,point(i,t+1.03,high),point(i+1,t+1.03,high),point(i+1,t+1.03,high-1.1),point(i,t+1.03,high-1.1),MARBLE_D);
    }
    panel(b,point(i,3.1,0),point(i+1,3.1,0),point(i+1,3.1,14.6),point(i,3.1,14.6),MARBLE_D);
    panel(b,point(i,15.46,0),point(i+1,15.46,0),point(i+1,15.46,1.7),point(i,15.46,1.7),MARBLE_D);
    b.tri([0,0.56,0],point(i,15.46,0.56),point(i+1,15.46,0.56),SAND);
  }

  // 水道桥：一排拱门
  A(-74, 0);
  for (let i = 0; i < 8; i++) {
    const pz = -49 + i * 14;
    b.box(3.2, 16, 3.2, 0, 0, pz, MARBLE_D);
    b.box(3.7,0.54,3.56,0,10.08,pz,MARBLE);
    if (i < 7) arcade(b.overhead(0,0,pz+7,Math.PI/2),0,10.42,0,5.4,5.15,3.2,MARBLE,MARBLE_D);
  }
  b.overhead().box(4.6, 2.2, 104, 0, 16, 0, MARBLE);
  b.overhead().box(3.2,0.43,104,0,18.2,0,P.water);
  for (const x of [-1.97,1.97]) b.overhead().box(0.7,1.04,104,x,18.2,0,MARBLE_D);

  // 广场上的纪念柱、喷泉、雕像与柏树
  for (const lx of [-22, 22]) {
    A(lx, 28);
    stoneColumn(b, 0, 0, 0, 1.1, 16, MARBLE, MARBLE_D);
    b.ball(1.2, 0, 19.5, 0, BRONZE, 1, 1.3, 1, 0);
  }
  A(0, 28);
  b.cyl(7, 7.6, 1.2, 0, 0.4, 0, MARBLE_D, 16);
  b.cyl(6.2, 6.2, 0.3, 0, 1.5, 0, P.water, 16);
  b.cyl(0.7, 0.9, 3.2, 0, 1.2, 0, MARBLE, 8);
  b.ball(1.1, 0, 4.8, 0, MARBLE, 1, 1, 1, 0);
  for (const [lx, lz] of [[-40, 50], [40, 50], [-30, 6], [30, 6]]) {   // 雕像
    A(lx, lz);
    b.box(2.2, 2.6, 2.2, 0, 0, 0, MARBLE_D);
    b.box(1.2, 3.2, 0.9, 0, 2.6, 0, MARBLE);
    b.ball(0.6, 0, 6.4, 0, MARBLE, 1, 1, 1, 0);
  }
  for (const lx of [-84, -68, -52, -36, 36, 52, 68, 84]) cypress(lx, 68, 9 + rng() * 4);
  for (const lz of [-60, -30, 0, 30]) { cypress(-92, lz, 9 + rng() * 4); cypress(92, lz, 9 + rng() * 4); }
  for (const lx of [-14, 14]) for (const lz of [36, 44]) bench(b, s.x + lx, y + 0.4, s.z + lz, Math.PI / 2);
}

// ---------- 中式园林：大殿、亭、长廊、池塘、九曲桥、月洞门、假山、竹林 ----------
// 仅用于园内的近景柳树，枝条先向外伸展再垂落，细叶沿长枝交错生长。
function gardenWillow() {
  const g=new GeoBuilder(),rng=mulberry32(522),bark=col(0x634934);
  const greens=[0x497439,0x659343,0x8bb74c,0xa3be59].map(col);
  g.cyl(.33,.59,3.6,0,0,0,bark,12);
  for(let i=0;i<16;i++) {
    const a=i*2.4,h=6+rng()*2.8,r=2.3+rng()*2.36;
    const pos=(u,v,t=a)=>[u*Math.cos(t),v,u*Math.sin(t)];
    const elbow=pos(r*.42,h*.73);
    beam(g,[0,2.7,0],elbow,.26,bark);
    beam(g,elbow,pos(r*.78,h),.14,bark);
    g.ball(1.68,...pos(r*.66,h),greens[i%2],1,.57,1,1);
    for(let j=-2;j<=2;j++) {
      const t=a+.16*j,len=2.6+3*rng(),end=r+rng()*.95;
      const point=u=>pos(r*.72+(end-r*.72)*Math.sin(1.76*u),h+.39*Math.sin(u*4.1)-len*u*u,t+.055*Math.cos(5*u));
      for(let k=0;k<5;k++) beam(g,point(k/5),point((k+1)/5),.037,greens[0]);
      for(let k=0;k<25;k++) {
        const u=k/25,p=point(u),q=point(u+.068),side=k%2?1:-1;
        const dx=Math.sin(t)*side,dz=-Math.cos(t)*side;
        const tip=[q[0]+dx*.37,q[1]-.26,q[2]+dz*.37];
        for(const sign of [-1,1]) g.tri(p,[p[0]+dx*.23+dz*.098*sign,p[1]-.21,p[2]+dz*.23-dx*.098*sign],tip,greens[1+(k+i)%3]);
      }
    }
  }
  return g.geometry();
}

// 园林细部均使用庭院局部坐标。贴面与矮植被不写入碰撞网格。
function gardenCourt(b,s,scene) {
  const rng=mulberry32(4086), floor=.43, y=s.h-.3;
  const d=b.detail(), border=col(0x55605e), ivory=col(0xe7d9b8);
  const grey=col(0xadafa5), light=col(0xd0c9b9), moss=col(0x709451);
  const stone=(base)=>base.clone().multiplyScalar(.87+.21*rng());
  function slab(x,z,w,h,c,level=floor) {
    panel(d,[x,level,z],[x,level,z+h],[x+w,level,z+h],[x+w,level,z],c);
  }
  // 青石错缝铺地，主轴与两侧步道用浅色条石收边。
  for(const sign of [-1,1]) {
    slab(sign*5-.32,-15,.64,79,border,.45);
    for(let i=0;i<39;i++) slab(sign*5-.17,-14+i*2,.34,1.91,ivory,.466);
    for(const z of [-4,6,27,33]) slab(sign>0?5.4:-66,z-.19,60.6,.38,border,.452);
  }
  // 门内的团花地心，嵌套石环与八瓣莲纹。
  const center=[0,.48,44];
  const radial=(angle,r,h)=>[Math.sin(angle)*r,h,44+Math.cos(angle)*r];
  for(let i=0;i<64;i++) {
    const a=i*Math.PI/32, t=a+Math.PI/32;
    d.tri(center,radial(a,4.5,.48),radial(t,4.5,.48),border);
    for(const r of [1,3.84,4.27])
      panel(d,radial(a,r,.49),radial(t,r,.49),radial(t,r+.125,.49),radial(a,r+.125,.49),ivory);
    if(i%8===0) {
      const root=radial(a,.38,.505),tip=radial(a,3.64,.505);
      for(const side of [-1,1]) panel(d,root,radial(a+side*.34,1.81,.505),radial(a+side*.25,2.66,.505),tip,side>0?ivory:light);
    }
  }
  // 花境石缘与地被。空出殿前中轴、长廊和通往桥头的横路。
  const shrubs=[], tufts=[], azalea=new GeoBuilder(),grass=new GeoBuilder();
  for(let i=0;i<16;i++) {
    const a=i*2.4, r=Math.sqrt(rng())*.83, x=Math.sin(a)*r,z=Math.cos(a)*r,h=.45+.48*(1-r);
    azalea.ball(.47,x,h,z,col([0x315937,0x497437,0x6c903f][i%3]),1,.94,1,0);
    if(i%3) for(let j=0;j<4;j++) {
      const t=j*Math.PI/2;
      azalea.ball(.115,x+Math.cos(t)*.105,h+.41,z+Math.sin(t)*.105,col(i%2?0xd65b65:0xffb8a2),1,.74,1,0);
    }
    if(i%3) azalea.ball(.073,x,h+.484,z,P.gold,1,1,1,0);
  }
  for(let i=0;i<16;i++) {
    const a=i*2.4, x=Math.cos(a),z=Math.sin(a),r=.23+.41*rng(),h=.28+.72*rng();
    const p=[x*.11,0,z*.11],q=[x*r,h,z*r];
    for(const sign of [-1,1]) {
      const m=[x*r*.5+sign*z*.077,h*.72,z*r*.5-sign*x*.077];
      grass.tri(p,m,q,col(sign>0?0x8aa743:0x578039));
    }
  }
  function plant(list,x,z,size,h=.52) {
    list.push({x:s.x+x,y:y+h,z:s.z+z,s:size,ry:rng()*6.28,tint:.72+.47*rng()});
  }
  for(const [cx,cz,rx,rz] of [[-27,16,13,8],[-53,49,16,11],[-23,53,16,8],[61,48,11,12],[65,-11,9,10],[-48,-55,17,6],[28,-55,12,5],[-21,39,11,4],[24,-9,10,4]]) {
    const edge=(a,r,h)=>{
      const k=r*(.92+.08*Math.sin(a*3+cx)+.052*Math.sin(a*5+cz));
      return [cx+rx*k*Math.cos(a),h,cz+rz*k*Math.sin(a)];
    };
    for(let j=0;j<48;j++) {
      const a=j*Math.PI/24,t=a+Math.PI/24;
      d.tri([cx,.74,cz],edge(t,1,.61),edge(a,1,.61),stone(moss));
      const p=edge(a,1,.64), q=edge(t,1,.64);
      beam(d,p,q,.43,stone(grey),.49);
    }
    for(let n=0;n<rx*rz*.6;n++) {
      const [x,,z]=edge(n*2.4,.95*Math.sqrt(rng()),0);
      plant(tufts,x,z,.46+rng(),.65);
      if(n%7===0) plant(shrubs,x,z,.66+rng()*.81,.66);
    }
  }
  // 水院移栽的树木用低矮的树池收口，避免树干直接穿过青石板。
  for(const [x,z,r] of [[-30,-37,3.7],[30,-42,3.8],[-60,-39,3],[44,-46,3],[61,-29,2.9],[57,-44,3.3]]) {
    b.decks.push({x:s.x+x,z:s.z+z,y:y+.827,radius:r,range:r});
    d.cyl(r,r,.32,x,.42,z,border,12);
    d.cyl(r-.31,r-.31,.087,x,.74,z,moss,12);
    for(let j=0;j<12;j++) {
      const t=j*Math.PI/6;
      plant(tufts,x+(r-.72)*Math.cos(t),z+(r-.72)*Math.sin(t),.54,.78);
    }
  }
  // 分层的迎客松以同一棵原型实例化，随园林风场摆动。
  const pine=new GeoBuilder(),pines=[],bark=col(0x593f30);
  const stem=[[0,0,0],[.4,2.5,.3],[-.6,4.6,0],[.6,6.1,-.3],[.25,8.1,0]];
  for(let i=1;i<stem.length;i++) beam(pine,stem[i-1],stem[i],.84-i*.126,bark);
  for(let j=0;j<10;j++) {
    const a=j*2.4,r=4.1-j*.36,x=Math.cos(a)*r,z=Math.sin(a)*r,h=3.5+j*.58;
    const elbow=[x*.64,h-.83,z*.6];
    beam(pine,stem[1+Math.floor(j/3)],elbow,.27,bark);
    beam(pine,elbow,[x,h,z],.19,bark);
    for(let k=0;k<9;k++) {
      const u=x+Math.sin(k*2.4)*1.54,v=z+Math.cos(k*2.4)*1.36;
      pine.ball(1.27,u,h+.25*Math.cos(k*4),v,col([0x214e39,0x35704c,0x4e7e4c][k%3]),1.24,.48,.96,0);
    }
    pine.ball(1.8,x,h+.33,z,col(0x508048),1.2,.5,1,1);
  }
  for(const [x,z,k] of [[-30,-37,1.22],[30,-42,1.25],[-59,53,1.14],[-56,-52,1.06],[-23,15,.84],[62,43,1.12],[27,-55,1.2]]) {
    plant(pines,x,z,k,.64);
    b.collision.at(s.x+x,y+.46,s.z+z).cyl(.44*k,.56*k,4*k,0,0,0,bark,8);
    b.flight.at(s.x+x,y+.46,s.z+z).cyl(2.9*k,.88*k,9*k,0,0,0,bark,8);
  }
  scatter(scene,pine.geometry(),windBend(new THREE.MeshLambertMaterial({vertexColors:true})),pines,[]);
  for(const [x,z,k] of [[-60,-39,1.12],[44,-46,.93],[-54,45,.84],[61,-29,1.1],[-34,14,.85],[-38,-56,.86],[66,51,.91]]) {
    b.plant('maple',s.x+x,y+.62,s.z+z,k,rng()*6.28);
  }
  for(const [x,z] of [[-64,-19],[-32,-18],[26,-33],[63,-16],[-44,51],[-29,56]]) {
    for(let j=0;j<7;j++) b.plant('bamboo',s.x+x+rng()*3,y+.6,s.z+z+rng()*3,.72+rng()*.5,rng()*6.28);
  }
  return {
    reeds:(x,z)=>plant(tufts,x,z,1.1+rng()*1.2,.68),
    finish(){
      const mat=windBend(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
      scatter(scene,azalea.geometry(),mat,shrubs,[]);
      scatter(scene,grass.geometry(),mat,tufts,[]);
    }
  };
}

function gardenPond(b,s,scene,beds) {
  const rng=mulberry32(5173), y=s.h-.3;
  const pools=[[30,30,20],[50,20,14],[20,48,12]];
  const path=[[8,30],[21,36],[30,30],[39,24],[49,30],[63,30]];
  const nearBridge=(x,z)=>path.slice(1).some(([u,v],i)=>distSeg(x,z,...path[i],u,v)<2.45);
  for(const [x,z,r] of pools) b.at(s.x+x,y,s.z+z).pond(r);
  b.at(s.x,y,s.z);
  const d=b.detail(), rim=col(0x85867d), edge=[];
  // 仅采样三座相交池盆的外弧，拼成同一片水面。碰撞仍使用精确圆形。
  function arc(cx,cz,r,a,t) {
    const n=Math.ceil((t-a)*r/.84);
    for(let i=0;i<n;i++) {
      const angle=lerp(a,t,i/n);
      edge.push(new THREE.Vector2(cx+r*Math.cos(angle),cz+r*Math.sin(angle)));
    }
  }
  const [cx,cz,R]=pools[0];
  let last=-Math.PI;
  for(const [x,z,r] of pools.slice(1)) {
    const len=Math.hypot(x-cx,z-cz),angle=Math.atan2(z-cz,x-cx);
    const half=Math.acos((R*R+len*len-r*r)/(2*R*len));
    const outer=Math.PI-Math.acos((r*r+len*len-R*R)/(2*r*len));
    arc(cx,cz,R,last,angle-half);
    arc(x,z,r,angle-outer,angle+outer);
    last=angle+half;
  }
  arc(cx,cz,R,last,Math.PI);
  const surface=new THREE.ShapeGeometry(new THREE.Shape(edge)).rotateX(Math.PI/2);
  gardenWater(scene,surface,s.x,y+.75,s.z,'碧荷池');
  edge.forEach(({x,y:z},i)=>{
    if(nearBridge(x,z)) return;
    const radius=.53+rng()*.54;
    d.ball(radius,x,.59,z,i%3?rim:P.stoneD,1.14,.46+rng()*.26,1,0);
    if(i%5===0) beds.reeds(x,z);
    if(i%4===0) d.ball(.41,x,.94,z,col(0x637f45),1.34,.5,1,0);
  });
  // 荷叶做出缺口、放射叶脉和翻边，花瓣分两层围合莲蓬。
  const pads=[];
  for(let i=0;i<175;i++) {
    const [u,v,r]=pools[i%3], a=rng()*6.28,l=(r-1.55)*Math.sqrt(rng());
    const x=u+Math.cos(a)*l,z=v+Math.sin(a)*l,size=.44+.65*rng();
    if(nearBridge(x,z)||pads.some(p=>Math.hypot(p.x-x,p.z-z)<.94*(size+p.size))) continue;
    pads.push({x,z,size});
    const h=.79+rng()*.13,root=[x,h,z],leaf=col([0x48824a,0x76a751,0x376f4a][i%3]);
    const point=t=>[x+size*Math.cos(t),h+.11+.063*Math.cos(t*3),z+size*Math.sin(t)];
    for(let j=0;j<12;j++) {
      const t=a+j*.487;
      d.tri(root,point(t),point(t+.487),leaf);
      if(j%2===0) beam(d,root,point(t),.018,col(0xb5c878));
    }
    if(i%4) continue;
    b.plantSamples.lotus={x:s.x+x,z:s.z+z};
    const top=h+.35+rng()*.44;
    d.cyl(.035,.045,top-h,x,h,z,leaf,5);
    d.cyl(.15,.095,.18,x,top,z,P.gold,8);
    for(let j=0;j<14;j++) {
      const t=j*Math.PI/7+a, k=j%2;
      const petal=(r,h,da)=>[x+r*Math.cos(t+da),top+h,z+r*Math.sin(t+da)];
      const base=petal(.08,0,0), tip=petal(k?.3:.53,k?.56:.31,0),mid=petal(k?.27:.38,.105,0);
      for(const side of [-1,1]) panel(d,base,petal(.29,.18,side*.47),tip,mid,col(k?0xffc3cb:0xf57896));
    }
  }
  // 折桥在拐点用相邻两段的角平分线收口，扶手和桥边共用端点。
  const tangent=i=>{
    const [x,z]=path[i],[u,v]=path[i+1];
    return new THREE.Vector2(u-x,v-z).normalize();
  };
  const joints=path.map(([x,z],i)=>{
    const prev=tangent(Math.max(0,i-1)), next=tangent(Math.min(i,path.length-2));
    const t=prev.clone().add(next).normalize(), k=1.5/t.dot(prev);
    return (side,h)=>[x+t.y*k*side,h,z-t.x*k*side];
  });
  const red=col(0x993b28), pale=col(0xd7d4c7);
  for(let i=0;i<path.length;i++) {
    const [x,z]=path[i];
    d.cyl(.55,.68,.91,x,.38,z,P.stoneD,10);
    if(!i) continue;
    const [u,v]=path[i-1], len=Math.hypot(x-u,z-v),count=Math.ceil(len/2.8);
    b.deck(3,len+1.6,(x+u)/2,1.4,(z+v)/2,Math.atan2(x-u,z-v));
    b.overhead().box(2.95,.37,len,(x+u)/2,1,(z+v)/2,rim,Math.atan2(x-u,z-v));
    const point=(side,h,t)=>joints[i-1](side,h).map((p,k)=>lerp(p,joints[i](side,h)[k],t));
    for(let j=0;j<count*3;j++) {
      const a=j/(count*3),c=(j+1)/(count*3);
      panel(d,point(-1,1.4,a),point(1,1.4,a),point(1,1.4,c),point(-1,1.4,c),j%2?pale:col(0xc9c9bc));
    }
    for(const side of [-1,1]) {
      for(const [h,w,color] of [[1.19,.4,rim],[1.64,.12,red],[2.32,.13,red],[2.59,.2,red]]) {
        beam(d,point(side,h,0),point(side,h,1),w,color);
      }
      for(let j=i===1?0:1;j<=count;j++) {
        const [px,,pz]=point(side,0,j/count);
        d.cyl(.12,.145,1.32,px,1.39,pz,red,8);
        d.ball(.17,px,2.78,pz,P.gold,1,1.18,1,0);
        if(j) for(let k=1;k<5;k++) {
          const [bx,,bz]=point(side,0,(j-k/5)/count);
          d.box(.076,.68,.076,bx,1.64,bz,red);
        }
      }
    }
  }
}

// 朱漆纱灯、鎏金箍与流苏。夜间只点亮灯腹。
function gardenLantern(d,x,y,z,r) {
  const red=col(0xd73921),gold=col(0xe5ac4d);
  d.ball(r,x,y,z,red,1,1.21,1,1);
  GLOW.at(d.ox,d.oy,d.oz,d.ry).ball(r*1.02,x,y,z,col(0xff8d40),1,1.21,1,1);
  for(const sign of [-1,1]) d.cyl(.54*r,.54*r,.18*r,x,y+sign*1.08*r-.09*r,z,gold,12);
  d.cyl(.034,.034,r,x,y+1.13*r,z,P.woodD,6);
  d.cyl(.04,.11,.63*r,x,y-1.8*r,z,gold,7);
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    const p=t=>[x+r*Math.cos(a)*Math.cos(t),y+1.2*r*Math.sin(t),z+r*Math.sin(a)*Math.cos(t)];
    for(let k=-2;k<2;k++) beam(d,p(k*.55),p((k+1)*.55),.034,gold);
  }
}

function gardenHall(b,s,scene) {
  const jade=col(0x21716c), ink=col(0x183f47), gold=col(0xe4af57),red=col(0x9d3727);

  // 复层檐口的筒瓦端头、滴水和挑檐椽。
  for(const [h,w,l,lift] of [[10.6,42,26,1.86],[17.3,33,16,1.65]]) {
    for(let side=0;side<4;side++) {
      const f=b.detail(0,0,0,side*Math.PI/2), width=side%2?l:w,z=(side%2?w:l)/2;
      const count=Math.round(width/.57);
      for(let i=0;i<=count;i++) {
        const u=i*2/count-1,x=u*width/2,y=h+lift*u**4;
        f.add(new THREE.CylinderGeometry(.13,.14,.22,8),ink,f.xf(x,y-.09,z+.035,0,Math.PI/2));
        f.tri([x-.12,y-.19,z+.105],[x+.12,y-.19,z+.105],[x,y-.4,z+.11],jade);
        f.box(.17,.16,.85,x,y-.45,z-.49,red);
      }
    }
  }
  for(const sign of [-1,1]) {
    const f=b.detail(0,0,0,sign===1?0:Math.PI);
    for(let i=-3;i<=3;i++) {
      const x=i*4.4;
      f.box(3.57,.48,.28,x,9.18,11.02,ink);
      for(const k of [-1,1]) {
        beam(f,[x,9.24,11.19],[x+k*.78,9.57,11.19],.063,gold);
        beam(f,[x+k*.78,9.57,11.19],[x+k*1.59,9.24,11.19],.063,gold);
      }
      if(!i) continue;
      for(const k of [-1,1]) {
        f.box(.065,1.33,.06,x+1.42*k,2.21,8.64,gold);
        f.box(2.9,.065,.06,x,2.85+k*.65,8.65,gold);
      }
      for(let j=-2;j<=2;j++) for(const k of [-1,1]) {
        const u=x+j*.56;
        beam(f,[u-.28,6.13,8.69],[u,6.13+k*.49,8.69],.061,red);
        beam(f,[u,6.13+k*.49,8.69],[u+.28,6.13,8.69],.061,red);
      }
    }
    for(let i=0;i<8;i++) {
      const x=i*4.4-15.4;
      for(const y of [2.18,2.4,8.74,8.97]) f.cyl(.59,.59,.086,x,y,10.6,gold,16);
      for(const k of [-1,1]) {
        beam(f,[x,8.54,10.63],[x+k*1.55,9.97,10.63],.33,jade);
        f.box(.63,.26,.88,x+k*.94,9.98,11.56,jade);
        f.box(.43,.18,.43,x+k*.94,10.22,11.64,gold);
      }
    }
    for(const x of [-13.2,-4.4,4.4,13.2]) gardenLantern(f,x,8.04,11.66,.67);
    if(sign>0) for(const x of [-19.8,19.8]) for(let i=-3;i<=3;i++) {
      const z=3.6*i;
      f.box(.53,1.6,.53,x,1.6,z,P.stoneL);
      f.ball(.34,x,3.33,z,P.stoneL,1,1.3,1,1);
      if(i<3) for(const h of [1.82,2.76]) f.box(.26,.22,3.6,x,h,z+1.8,P.stoneL);
    }
  }
  // 殿前白石栏板和分块台基，中间留下上阶入口。
  const base=b.detail();
  for(const sign of [-1,1]) {
    for(let j=0;j<6;j++) {
      const x=sign*(5.1+j*2.94);
      base.bevel(.48,1.48,.48,x,1.6,12.9,P.stoneL);
      base.ball(.34,x,3.18,12.9,P.stoneL,1,1.27,1,1);
      if(j===5) continue;
      const mid=x+sign*1.47;
      base.box(2.75,.88,.23,mid,1.8,12.9,P.stoneL);
      base.box(2.82,.22,.39,mid,2.69,12.9,P.stoneL);
      base.add(new THREE.TorusGeometry(.31,.048,5,16),P.stoneD,base.xf(mid,2.26,13.04));
      base.box(2.87,.7,.13,mid,.64,14.04,col(0xa5a49d));
    }
  }
  if(typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=192;
  const ctx=canvas.getContext('2d');
  if(!ctx?.fillText) return;
  ctx.fillStyle='#ffe2a1';ctx.font='bold 151px KaiTi, STKaiti, serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('堂 荷 聽',384,102);
  const texture=new THREE.CanvasTexture(canvas);
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.17),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  plaque.position.set(s.x,s.h-.3+9.1,s.z-34+11.422);
  plaque.name='中式园林 · 听荷堂匾额';
  scene.add(plaque);
}

// 院墙按段留出门洞，北侧给祈年殿支路留足空间。
function gardenBoundary(b,s,segments=[[-21,-64,106,0],[-49,64,50,0],[49,64,50,0],
    [-74,-54,20,Math.PI/2],[-74,48,32,Math.PI/2],[74,-25,34,Math.PI/2],[74,17,18,Math.PI/2],[74,51,26,Math.PI/2]]) {
  const wall=col(0xebe8db), cap=col(0x424c51),brick=col(0x798184);
  for(const [x,z,len,angle] of segments) {
    b.at(s.x+x,s.h-.3,s.z+z,angle);
    const d=b.detail(),n=Math.round(len/10), bay=len/n;
    b.box(len,1.61,.78,0,.38,0,wall);
    b.box(len,.55,.96,0,.38,0,brick);
    b.box(len,1.13,.78,0,4.11,0,wall);
    b.overhead().gable(1.76,.68,len+.57,0,5.23,0,cap,Math.PI/2);
    d.box(len+.8,.17,.31,0,5.87,0,cap);
    for(let j=0;j<n;j++) {
      const u=(j+.5)*bay-len/2;
      // 真正镂空的菱格漏窗，墙下部仍连续，无法穿墙。
      for(const side of [-1,1]) {
        b.box((bay-2.8)/2,2.12,.78,u+side*(bay+2.8)/4,1.99,0,wall);
        d.box(.15,2.24,.94,u+side*1.39,1.93,0,brick);
        d.box(3,.15,.97,u,2.98+side*1.06,0,brick);
        for(const k of [-1,1]) {
          beam(d,[u,3.05+side,0],[u+1.3*k,3.05,0],.11,cap);
          beam(d,[u,3.05+side*.54,0],[u+.72*k,3.05,0],.09,cap);
        }
      }
      d.box(2.76,.09,.1,u,3,0,cap);
      d.box(.09,2.11,.1,u,1.99,0,cap);
    }
    for(let j=0;j<=n;j++) {
      const u=j*bay-len/2;
      d.box(.45,4.93,1.06,u,.42,0,wall);
      d.box(.66,.86,1.21,u,.42,0,brick);
    }
    for(let j=0;j<len*2;j++) for(const sign of [-1,1]) {
      const u=j*.5-len/2;
      beam(d,[u,5.95,0],[u,5.26,.87*sign],.08,brick);
    }
  }
}

// 只更新镜头附近的落叶。水平速度逐步跟随风向，落地后不再随风场改变位置。
function fallingBambooLeaves(scene,stems) {
  const rng=mulberry32(7183), capacity=320, leaf=new GeoBuilder();
  const root=[-.25,0,0],tip=[.32,-.032,0],ridge=[-.025,.033,0];
  for(const sign of [-1,1]) {
    const edge=[-.026,0,sign*.069];
    panel(leaf,root,edge,tip,ridge,sign>0?P.white:col(0xbdd991));
  }
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const mesh=new THREE.InstancedMesh(leaf.geometry(),material,capacity);
  mesh.name='竹林 · 飘叶';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.count=0;
  const palette=[0x91b342,0xb1c452,0x729733,0xdbbb59,0xb6b84c].map(col);
  for(let i=0;i<capacity;i++) mesh.setColorAt(i,palette[i%palette.length]);
  scene.add(mesh);
  const nearby=[], pool=Array.from({length:capacity},()=>({fresh:true})), transform=new THREE.Object3D();
  const anchor=new THREE.Vector3(Infinity,0,0);
  let lastTime=0;
  function update(cameraPos) {
    const t=WIND.time.value,dt=clamp(t-lastTime,0,.1);
    lastTime=t;
    if(cameraPos.distanceToSquared(anchor)>36) {
      if(cameraPos.distanceToSquared(anchor)>50*50) mesh.count=0;
      anchor.copy(cameraPos);
      nearby.length=0;
      for(const stem of stems) {
        const dx=stem.x-anchor.x,dz=stem.z-anchor.z;
        if(dx*dx+dz*dz<29*29 && Math.abs(stem.y-anchor.y)<40) nearby.push(stem);
      }
    }
    if(!nearby.length) {
      mesh.count=0;
      mesh.visible=false;
      return;
    }
    const wind=WIND.vector.value, speed=wind.length();
    const count=Math.min(capacity,Math.ceil(nearby.length*(1.12+.1*Math.min(speed,6))));
    const warm=mesh.count===0;
    mesh.visible=true;
    for(let i=mesh.count;i<count;i++) pool[i].fresh=true;
    mesh.count=Math.max(mesh.count,count);
    for(let i=0;i<mesh.count;i++) {
      const p=pool[i];
      // 阵风减弱时让已经飘出的叶子落完再回收。
      if(p.fresh && i>=count) continue;
      if(p.fresh) {
        const stem=nearby[Math.floor(rng()*nearby.length)];
        const j=5+Math.floor(rng()*9), angle=j*2.4+stem.ry;
        const r=(1.13+.98*Math.sin((j-5)*Math.PI/8))*stem.s;
        p.x=stem.x+Math.sin(angle)*r;
        p.z=stem.z+Math.cos(angle)*r;
        p.y=stem.y+(j*.78+.4)*stem.s;
        p.phase=rng()*6.28;
        p.spin=1.7+2.8*rng();
        p.size=.68+.54*rng();
        p.rate=.85+.8*rng();
        p.vx=wind.x*.24;
        p.vz=wind.y*.24;
        p.age=warm?rng()*Math.max(0,(p.y-stem.y-.3)/p.rate):0;
        p.y-=p.age*p.rate;
        p.x+=p.age*p.vx;
        p.z+=p.age*p.vz;
        p.rest=0;
        p.fresh=false;
      }
      const turn=p.phase+p.age*p.spin;
      if(!p.rest) {
        p.age+=dt;
        const drag=1-Math.exp(-1.55*dt);
        p.vx+=(wind.x*.49+Math.sin(turn*1.2)*.94-p.vx)*drag;
        p.vz+=(wind.y*.49+Math.cos(turn*.95)*.83-p.vz)*drag;
        p.x+=p.vx*dt;
        p.z+=p.vz*dt;
        p.y-=p.rate*(1+.36*Math.sin(turn*1.56))*dt;
        const ground=getHeight(p.x,p.z)+.05;
        if(p.y<=ground+.07 && dt>0) {
          p.y=ground+(nearRoad(p.x,p.z,3.25) ? .065 : 0);
          p.rest=dt;
        }
      } else p.rest+=dt;
      const air=1-smoothstep(0,.24,p.rest);
      const scale=p.size*smoothstep(0,.24,p.age)*(1-smoothstep(1.6,2.7,p.rest));
      transform.position.set(p.x,p.y,p.z);
      transform.rotation.set(air*Math.atan2(Math.sin(turn),Math.cos(turn)),turn*.59,air*.84*Math.sin(turn*1.48),'YXZ');
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      if(p.rest>=2.7) p.fresh=true;
    }
    while(mesh.count>count && pool[mesh.count-1].fresh) mesh.count--;
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update};
}

function buildNorthBamboo(b) {
  const g=BAMBOO_GROVE, rng=mulberry32(6819);
  // 竹鞭向周围分蘖，林缘留出散生幼竹，竹秆和碰撞使用相同坐标。
  let countTotal=0;
  for(let u=-g.rx;u<=g.rx;u+=6) for(let v=-g.rz;v<=g.rz;v+=6) {
    const cx=g.x+u+rng()*5, cz=g.z+v+rng()*5;
    const radius=bambooRadius(cx,cz);
    if(radius>1 || rng()<.06+.39*smoothstep(.74,1,radius)) continue;
    const count=2+Math.floor(rng()*4), height=1.05+.51*rng()-.35*smoothstep(.75,1,radius);
    for(let i=0;i<count;i++) {
      const a=i*2.4+rng(),r=.4+2.4*rng();
      const x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;
      if(courtDistance(x,z)<9 || nearRoad(x,z,4.35)) continue;
      const k=height*(.76+.42*rng());
      const stem=b.plant('bamboo',x,getHeight(x,z)-.13,z,k,a);
      stem.tint=.54+.66*rng();
      countTotal++;
    }
  }
  b.plantSamples.bamboo={x:g.x,z:g.z};
  b.groveCount=countTotal;
}

// 五座独立建筑共用同一圈粉墙和四座通行门，门洞对准主路中心。
function buildChinaCourt(b,scene) {
  buildCourtStones(scene);
  const c=CHINA_COURT, rng=mulberry32(439);
  const walls=[], gates=[];
  let plaque;
  if(typeof document!=='undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=768; canvas.height=192;
    const ctx=canvas.getContext('2d');
    if(ctx?.fillText) {
      ctx.fillStyle='#ffe7a7';ctx.font='bold 139px KaiTi, STKaiti, serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('群築建式中',384,102);
      plaque=new THREE.Mesh(new THREE.PlaneGeometry(6.6,1.68),new THREE.MeshBasicMaterial({
        map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false
      }));
    }
  }
  for(const [fixed,start,end,center,angle] of [
    [c.north,c.west,c.east,105,Math.PI],[c.south,c.west,c.east,-42,0],
    [c.west,c.north,c.south,92,-Math.PI/2],[c.east,c.north,c.south,92,Math.PI/2]
  ]) {
    const alongX=fixed===c.north || fixed===c.south;
    const point=u=>alongX?[u,fixed]:[fixed,u];
    gates.push([...point(center),angle]);
    for(const [lo,hi] of [[start,center-15],[center+15,end]]) {
      walls.push([...point((lo+hi)/2),hi-lo,angle]);
    }
  }
  gardenBoundary(b,c,walls);
  const red=col(0xac3829),teal=col(0x1d595a),roof=col(0x414e56),dark=col(0x27353c);
  for(const [x,z,a] of gates) {
    b.at(c.x+x,c.h,c.z+z,a);
    for(const sign of [-1,1]) {
      for(const u of [8,15]) {
        const h=u===8?11:7;
        for(const v of [-2.4,2.4]) {
          b.cyl(.56,.63,h,sign*u,0,v,red,12);
          b.cyl(.89,1,.92,sign*u,0,v,P.stoneL,10);
          b.detail().cyl(.69,.69,.24,sign*u,h-1.29,v,P.gold,12);
        }
      }
      b.overhead().box(7.2,1.4,5.6,sign*11.5,5.6,0,teal);
      const wing=b.overhead(sign*11.5,0,0);
      wing.gable(9,2.3,9.6,0,7,0,roof,Math.PI/2);
      wing.box(10,.32,.49,0,9.25,0,dark);
      const d=b.detail();
      for(let i=-8;i<=8;i++) for(const side of [-1,1]) {
        const dx=sign*11.5+i*.55;
        beam(d,[dx,9.38,0],[dx,7.04,side*4.5],.12,dark);
      }
      for(const side of [-1,1]) gardenLantern(d,sign*6.1,7.8,side*3.12,.84);
    }
    b.overhead().box(17,1.86,5.6,0,9.14,0,teal);
    b.overhead().box(17.6,.22,5.92,0,9.05,0,P.gold);
    tiledRoof(b,11,21,11,14,1,3.4,roof,dark,1.23);
    b.overhead().box(15,.5,1,0,14.4,0,dark);
    for(const side of [-1,1]) {
      const f=b.detail(0,0,0,side===1?0:Math.PI);
      for(const sign of [-1,1]) {
        beam(f,[sign*8,7.4,2.4],[sign*5.3,9.5,2.4],.43,teal);
        for(let i=0;i<3;i++) f.box(1.4+i*.7,.44,2+i*.54,sign*8,9.56+i*.44,2.4,i===1?red:teal);
      }
      f.box(7,2.08,.27,0,8.88,2.94,P.gold);
      f.box(6.76,1.84,.22,0,9,3.02,dark);
      if(plaque) {
        const board=plaque.clone();
        board.rotation.y=f.ry;
        board.position.set(f.ox+3.16*Math.sin(f.ry),f.oy+9.92,f.oz+3.16*Math.cos(f.ry));
        scene.add(board);
      }
    }
  }

  // 主路两侧对植柏树，转角和入口留出视线。角落以松、竹、枫围合。
  const plant=(id,x,z,k)=>{
    const u=c.x+x,v=c.z+z;
    if(nearRoad(u,v,10)) return;
    if(x>118 && z>109 && (Math.abs(x-178)<15 || Math.hypot((x-178)/58,(z-171)/41)<1)) return;
    b.plant(id,u,getHeight(u,v)-.16,v,k,rng()*Math.PI*2);
  };
  for(let x=-219;x<282;x+=15) for(const z of [79,105]) {
    if(Math.abs(x)<14 || Math.abs(x-178)<15) continue;
    plant('cypress',x,z,.93+.24*rng());
  }
  for(const [x,z,rx,rz,n] of [[-154,-94,73,24,37],[-35,-99,65,20,31],
    [192,-107,75,12,27],[269,-14,19,69,34],[207,166,73,48,65],[-220,-11,10,71,15],
    [-109,0,11,58,24],[116,174,13,44,21],[-225,171,6,52,14]]) {
    for(let i=0;i<n;i++) {
      const u=x+rx*(2*rng()-1),v=z+rz*(2*rng()-1);
      if(Math.hypot(u-178,v+24)<69 || Math.hypot(u+150,v+22)<45) continue;
      plant(['pine','maple','bamboo','cypress','pine'][i%5],u,v,.85+.66*rng());
    }
  }
  // 连续石灯为夜间步行标出分支口。
  for(const [x,z] of [[-205,92],[-150,92],[-42,92],[0,92],[105,92],[178,92],[-42,225],[-125,225]]) {
    for(const side of [-1,1]) for(const sign of [-1,1]) {
      const u=c.x+x+8.3*side,v=c.z+z+8.3*sign;
      b.at(u,getHeight(u,v),v);
      b.box(1.22,.46,1.22,0,0,0,P.stoneD);
      b.cyl(.27,.39,1.78,0,.46,0,P.stoneL,8);
      b.box(1.32,.24,1.32,0,2.22,0,P.stoneD);
      b.glowBox(.86,1,.86,0,2.46,0,col(0xffc86a));
      b.cone(1.22,.76,0,3.46,0,roof,4,Math.PI/4);
      b.ball(.19,0,4.26,0,P.stoneD,1,1.3,1,0);
    }
  }
}

// 太湖石按不规则轮廓挤出，两面贯通的孔洞与石脊形成明暗层次。
function gardenRocks(b,s) {
  const rng=mulberry32(2670);
  const groups=[
    [63,-13,1.39,-.48],[68,-10,.97,.43],[58,-12,.78,-.24],[65,-8,.56,.25],
    [-52,-34,1.21,.49],[-47,-36,.79,-.72],[-54,-31,.59,1.1],
    [51,-34,1.09,-.78],[47,-36,.68,.37],[54,-32,.53,.74],
    [151,162,1.91,.52],[158,161,1.25,-.47],[148,168,1.01,1.14],[161,165,.65,.41],
    [208,184,1.59,-.56],[202,187,.89,.84],[211,188,.67,.09]
  ];
  for(const [x,z,size,yaw] of groups) {
    b.at(s.x+x,s.h+.23,s.z+z,yaw,size);
    const rock=new THREE.Shape();
    const outline=[[-2.1,0],[-2.45,1.8],[-1.46,3.2],[-2.24,5.4],[-1.38,6.13],[-1.05,9.3],[.48,10.18],[.85,8.1],[2.37,7.68],[1.64,5],[1,4.47],[2.47,2.2],[1.65,0]];
    rock.moveTo(...outline[0]);
    for(const p of outline.slice(1)) rock.lineTo(...p);
    rock.closePath();
    for(const [u,v,w,h] of [[-.24,2.27,.91,1.27],[-.57,5.75,.65,.92],[.88,6.81,.43,.66],[0,8.13,.36,.64]]) {
      const hole=new THREE.Path();
      hole.absellipse(u,v,w,h,0,Math.PI*2,false,.38);
      rock.holes.push(hole);
    }
    const geo=new THREE.ExtrudeGeometry(rock,{depth:1.64,bevelSegments:2,bevelSize:.17,bevelThickness:.27,curveSegments:9});
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) {
      const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
      p.setZ(i,w+.32*Math.sin(u*2.65+v*.81)+.1*Math.cos(v*4.7-u));
    }
    const width=1.04+.19*Math.sin(x*1.84),height=.9+.13*Math.cos(z*.74);
    b.add(geo,col(0x838783).multiplyScalar(.82+.21*Math.sin(x)),b.xf(0,0,-.82,0,0,0,width,height,1));
    const d=b.detail();
    for(let i=0;i<16;i++) {
      const t=i*2.4,r=1.47+rng()*1.51,u=Math.sin(t)*r,v=Math.cos(t)*r*.68;
      d.ball(.48+rng()*.68,u,.36,v,i%2?col(0x969b96):col(0x666f67),1,.8+rng(),1,1);
      if(i%3===0) d.ball(.68,u,.8,v,col(0x59703a),1,.57,1,1);
    }
  }
}

function buildChinaGarden(b, s, scene) {
  const y = s.h - 0.3;
  const rng = mulberry32(1503);
  const RED = col(0xc8402e), RED_D = col(0x9c2a20), ROOF = col(0x5b6470), ROOF_D = col(0x3b3f45);
  const WALL = col(0xf5f2ea);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);

  A(0, 0);
  b.box(150, 0.4, 130, 0, 0, 0, col(0x777c74));
  const beds=gardenCourt(b,s,scene);
  // 长廊、亭台和台阶的实际行走高度。
  b.deck(7,62,-72,.636,-6);
  b.decks.push({x:s.x-48,z:s.z+26,y:y+1,radius:6.26,range:6.26});

  // 大殿：台基 + 红墙 + 重檐歇山顶
  A(0, -34);
  b.deck(42,28,0,1.6,0);
  for(let i=0;i<4;i++) b.deck(9,1.12,0,.32*(i+2),14.52+(3-i)*1.1);
  b.box(42, 1.6, 28, 0, 0, 0, P.stoneL);
  for (let i = 0; i < 4; i++) b.box(9, 0.32*(i+1), 1.12, 0, 0.32, 14.52 + (3-i)*1.1, P.stoneL);
  b.box(32, 9, 16, 0, 1.6, 0, RED);
  for (let i = 0; i < 8; i++) b.cyl(0.55, 0.55, 9, -15.4 + i * 4.4, 1.6, 10.6, RED_D, 8);
  b.box(5, 6.5, 0.5, 0, 1.6, 8.1, P.woodD);
  tiledRoof(b,10.6,42,26,30,12,4.5,ROOF,ROOF_D,1.86);
  b.box(26,2.2,9,0,15.1,0,RED);
  tiledRoof(b,17.3,33,16,14,1.6,5,ROOF,ROOF_D,1.65);
  b.box(15,0.9,1.2,0,22.3,0,ROOF_D);
  for (const s of [-1,1]) {
    beam(b,[7.2*s,22.64,0],[8.24*s,24,0],0.86,ROOF_D,0.74);
    const facade = b.detail(0,0,0,s>0 ? 0 : Math.PI);
    facade.box(34,0.53,0.84,0,9.18,10.58,col(0x285859));
    facade.box(34,0.13,0.95,0,9.04,10.58,P.gold);
    for (let j = -3; j <= 3; j++) {
      const x = j*4.4;
      if (!j && s > 0) {
        for (const sign of [-1,1]) {
          facade.box(2.28,6.48,0.26,sign*1.18,1.6,8.41,RED_D);
          for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) {
            facade.ball(0.088,sign*(0.51+col*0.64),2.45+row*1.09,8.57,P.gold,1,1,1,0);
          }
          facade.add(new THREE.TorusGeometry(0.28,0.065,5,12),P.gold,facade.xf(sign*0.51,4.34,8.64));
        }
        continue;
      }
      facade.box(3.85,6.63,0.19,x,1.7,8.4,RED_D);
      casement(facade,x,4.26,8.51,3.35,3.6,RED,5);
      for (const y of [5.36,7.3]) facade.box(3.52,0.09,0.16,x,y,8.68,RED);
      facade.box(3.29,1.55,0.12,x,2.12,8.55,RED);
    }
    for (let i = 0; i < 8; i++) {
      const x = -15.4+i*4.4;
      if (s < 0) facade.cyl(0.55,0.55,9,x,1.6,10.6,RED_D,10);
      facade.cyl(0.85,0.94,0.61,x,1.6,10.6,P.stoneD,10);
      for (let k = 0; k < 3; k++) facade.box(1.3+k*0.68,0.37,1.6+k*0.66,x,9.44+k*0.36,10.6,k===1 ? RED : P.woodD);
    }
    facade.box(5,1.53,0.23,0,8.36,11.22,P.gold);
    facade.box(4.72,1.28,0.22,0,8.47,11.29,col(0x154647));
    for (let i = -3; i <= 3; i++) {
      casement(facade,i*3.54,15.44,4.52,2.85,1.06,RED_D,5,false);
    }
    const side = b.detail(0,0,0,s*Math.PI/2);
    for (const u of [-5,0,5]) casement(side,u,4.05,16,3.26,3.64,RED_D,5);
  }
  gardenHall(b,s,scene);

  // 六角亭
  A(-48, 26);
  b.cyl(6.5, 7, 1, 0, 0, 0, P.stoneL, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.cyl(0.4, 0.4, 6, Math.sin(a) * 5, 1, Math.cos(a) * 5, RED, 8); }
  for (let i = 0; i < 6; i++) {
    const a = i*Math.PI/3;
    const point = (r,h,t) => [r*Math.sin(t),h,r*Math.cos(t)];
    panel(b,point(7.8,7.44,a),point(7.8,7.44,a+Math.PI/3),point(4.7,8.23,a+Math.PI/3),point(4.7,8.23,a),ROOF);
    panel(b,point(4.7,8.23,a),point(4.7,8.23,a+Math.PI/3),point(2,11,a+Math.PI/3),point(2,11,a),ROOF);
    beam(b,point(7.8,7.44,a),point(4.7,8.23,a),0.25,ROOF_D);
    beam(b,point(4.7,8.23,a),point(2,11,a),0.25,ROOF_D);
    beam(b,point(5,6.91,a),point(5,6.91,a+Math.PI/3),0.6,RED_D);
    b.cyl(0.53,0.76,0.71,5*Math.sin(a),6.93,5*Math.cos(a),RED_D,6);
  }
  b.cone(2.2, 3, 0, 11, 0, ROOF, 6);
  b.ball(0.6, 0, 14.4, 0, P.gold, 1, 1, 1, 0);

  // 亭内美人靠、雀替与攒尖顶瓦垄，朝主路的两面留空。
  for(let i=0;i<6;i++) {
    const a=(i+.5)*Math.PI/3, f=b.detail(0,0,0,a);
    f.box(4.92,.32,.34,0,6.49,4.34,col(0x287369));
    f.box(4.97,.076,.39,0,6.42,4.34,P.gold);
    for(const k of [-1,1]) {
      beam(f,[k*2.48,5.38,4.34],[k*1.27,6.48,4.34],.21,RED_D);
      f.cyl(.54,.62,.41,k*2.5,1,4.33,P.stoneD,10);
    }
    if(i!==1 && i!==2) {
      f.box(4.7,.23,.86,0,1.87,4.14,RED_D);
      f.box(4.8,.2,.28,0,2.89,4.54,RED);
      for(let k=-3;k<=3;k++) beam(f,[k*.56,1.3,4],[k*.56,2.95,4.55],.11,RED);
    }
    for(let k=-6;k<=6;k++) {
      const u=k/14;
      beam(f,[u*7.8,7.48,6.755],[u*4.7,8.27,4.07],.09,ROOF_D);
      beam(f,[u*4.7,8.27,4.07],[u*2,11.04,1.73],.09,ROOF_D);
    }
    gardenLantern(f,0,5.98,5.52,.49);
  }

  // 长廊
  A(-72, -6);
  b.box(7, 0.6, 62, 0, 0, 0, P.stoneL);
  for (let i = 0; i < 9; i++) for (const px of [-2.6, 2.6]) b.cyl(0.3, 0.3, 4.2, px, 0.6, -28 + i * 7, RED, 6);
  b.overhead().gable(7.8,2.12,63,0,4.8,0,ROOF);
  b.overhead().box(0.45,0.42,64,0,6.86,0,ROOF_D);
  for (const sx of [-1,1]) {
    b.box(0.38,0.41,62,sx*2.6,4.46,0,RED_D);
    b.box(0.24,0.23,62,sx*2.6,1.58,0,RED_D);
  }
  const corridor=b.detail();
  for(const sign of [-1,1]) {
    for(let i=0;i<9;i++) {
      const z=i*7-28;
      corridor.cyl(.43,.5,.32,sign*2.6,.6,z,P.stoneD,10);
      if(i===8) continue;
      for(const k of [-1,1]) beam(corridor,[sign*2.6,3.59,z+3.5+k*3.43],[sign*2.6,4.53,z+3.5+k*2.23],.22,RED_D);
      for(let j=1;j<12;j++) corridor.box(.09,.92,.09,sign*2.6,.67,z+j*7/12,RED);
      if(i%2===0) gardenLantern(corridor,sign*2.63,3.95,z+3.5,.38);
    }
    for(let j=0;j<=112;j++) beam(corridor,[0,6.96,j*.56-31.36],[sign*3.91,4.84,j*.56-31.36],.105,ROOF_D);
  }


  gardenPond(b,s,scene,beds);
  buildCourtPools(b,s,scene,beds);
  beds.finish();

  // 粉墙与月洞门
  A(0, 64);
  // 月洞门：带厚度的开孔墙，门槛与铺地齐平。
  for(const sign of [-1,1]) {
    b.box(19.5,3.1,1.4,sign*14.25,0,0,WALL);
    b.box(19.5,2.86,1.4,sign*14.25,6.34,0,WALL);
    b.box(19.5,.82,1.61,sign*14.25,0,0,ROOF);
    for(const [x,w] of [[6.35,3.7],[14,4.4],[21.9,4.2]]) b.box(w,3.24,1.4,sign*x,3.1,0,WALL);
    const f=b.detail();
    for(const x of [sign*10,sign*18]) {
      for(const k of [-1,1]) {
        f.box(3.96,.19,1.65,x,4.62+k*1.62,0,ROOF_D);
        f.box(.2,3.32,1.56,x+k*1.8,3.06,0,ROOF_D);
      }
      f.add(new THREE.TorusGeometry(1.34,.1,6,32),ROOF_D,f.xf(x,4.72,0));
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        const point=(t,r)=>[x+r*Math.cos(t),4.72+r*Math.sin(t),0];
        const p=point(a,1.34);
        beam(f,p,point(a,Math.min(1.8/Math.abs(Math.cos(a)),1.62/Math.abs(Math.sin(a)))),.11,ROOF_D);
        for(const k of [-1,1]) beam(f,p,point(a+k*Math.PI/8,.58),.096,ROOF_D);
      }
    }
  }
  const wall = new THREE.Shape();
  wall.moveTo(-4.5,0);
  wall.lineTo(4.5,0); wall.lineTo(4.5,9.2); wall.lineTo(-4.5,9.2); wall.closePath();
  const hole = new THREE.Path();
  hole.absarc(0,4.46,4.17,0,Math.PI*2,true);
  wall.holes.push(hole);
  const lintel = b.overhead();
  lintel.add(new THREE.ExtrudeGeometry(wall,{depth:1.4,bevelEnabled:false,curveSegments:24}),WALL,lintel.xf(0,0,-0.7));
  for (const sz of [-1,1]) lintel.add(new THREE.TorusGeometry(4.3,0.23,8,48),ROOF,lintel.xf(0,4.46,sz*0.72));
  lintel.gable(3.14,1.05,50,0,9.2,0,ROOF,Math.PI/2);
  lintel.box(50.5,0.27,0.53,0,10.15,0,ROOF_D);

  const gate=b.detail();
  for(const sign of [-1,1]) {
    for(let j=0;j<48;j++) {
      const p=t=>[Math.cos(t)*4.32,4.46+Math.sin(t)*4.32,sign*.912];
      beam(gate,p(j*Math.PI/24),p((j+.96)*Math.PI/24),.17,j%3?P.stoneD:P.stoneL,.19);
    }
    for(const x of [-21.8,-6.1,6.1,21.8]) gardenLantern(gate,x,8.21,sign*1.16,.53);
    for(let i=0;i<100;i++) beam(gate,[i*.5-24.75,10.29,0],[i*.5-24.75,9.24,sign*1.59],.112,ROOF_D);
  }

  gardenBoundary(b,s);
  gardenRocks(b,s);

  // 竹林
  A(-22, 56);
  for (let i = 0; i < 36; i++) {
    const bx = (rng() - 0.5) * 30, bz = (rng() - 0.5) * 10, bh = 7 + rng() * 5;
    b.plant('bamboo',s.x-22+bx,y,s.z+56+bz,bh/10,bx);
  }

  // 垂柳
  for (const [lx, lz] of [[132,194],[226,146],[153,209],[204,132],[-20, 20], [58, 44], [8, 56], [-58, 56], [57, -44]]) b.plant('willow',s.x+lx,y+0.4,s.z+lz,1.1,lx);
}

// ---------- 清真寺：穹顶大殿、宣礼塔、庭院回廊、净礼喷泉 ----------
function mosqueMarbleFloor() {
  // 4×4 块石板共用一张纹理，逐块错开纹理采样位置与走向。
  const size=512, pixels=new Uint8ClampedArray(size*size*4);
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const tx=i>>7, tz=j>>7, u=((i&127)+.5)/128, v=((j&127)+.5)/128;
    const seed=hash2(tx+17,tz);
    const x=tx*5+u, z=tz*5+v;
    const cloud=fbm(x*3,z*3,6);
    const drift=fbm(x*1.6,z*1.6,6)-.5;
    const phase=u*(seed>.5?1:-1)+v*.68+seed*8+drift*.88;
    const d=Math.abs(phase-Math.round(phase));
    const vein=(1-smoothstep(0,.026,d))*42+(1-smoothstep(0,.135,d))*19;
    const seam=Math.min(u,v,1-u,1-v)<.008;
    const shade=seam?68:seed*9+(cloud-.5)*32+vein*(.45+cloud);
    const p=(j*size+i)*4;
    pixels[p]=251-shade;
    pixels[p+1]=249-shade*.94;
    pixels[p+2]=243-shade*.78;
    pixels[p+3]=255;
  }
  const map=new THREE.DataTexture(new Uint8Array(pixels.buffer),size,size);
  map.encoding=THREE.sRGBEncoding;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(36/4,29/4);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(72,58),new THREE.MeshPhongMaterial({
    map, specular:0x222222, shininess:38
  }));
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  return floor;
}

function mosqueFountain(scene,b,stone,gold,pool) {
  // 以池面为局部零点，沿用八角池的碰撞底座。
  const trim=b.detail(0,1.8,0);
  const rim=[[6.44,-.28],[6.64,-.19],[6.64,.09],[6.51,.22],[5.73,.22],[5.58,.1],[5.58,-.27]];
  trim.add(new THREE.LatheGeometry(rim.map(p=>new THREE.Vector2(...p)),8),stone);
  trim.cyl(6.61,6.61,.065,0,-.35,0,gold,8);
  trim.cyl(.47,.92,1.12,0,-.06,0,stone,16);
  trim.cyl(.68,.68,.13,0,.96,0,gold,16);
  trim.cyl(1.55,.53,.64,0,1.09,0,stone,16);
  trim.cyl(1.58,1.58,.09,0,1.73,0,gold,16);
  trim.cyl(1.48,1.48,.05,0,1.82,0,pool,32);
  trim.cyl(.28,.53,.42,0,1.87,0,gold,16);

  const group=new THREE.Group();
  group.name='穹顶大殿 · 庭院喷泉';
  group.position.set(trim.ox,trim.oy,trim.oz);
  group.scale.setScalar(trim.unit);
  scene.add(group);
  const water=new THREE.MeshPhongMaterial({color:0x92e5fa,specular:0xffffff,
    shininess:46,transparent:true,opacity:.78,depthWrite:false});
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.087,.21,1,12).translate(0,.5,0),water);
  core.position.y=2.25;
  group.add(core);
  const jets=[];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8, x=Math.sin(a), z=Math.cos(a), outer=i%2===0;
    const point=(r,h)=>new THREE.Vector3(x*r,h,z*r);
    if(outer) trim.cyl(.14,.25,.17,x*5.16,-.04,z*5.16,gold,10);
    else trim.ball(.34,x*1.22,1.58,z*1.22,stone,1,1.03,1,1);
    // 外圈向内喷，花盏向外洒水。控制点决定抛物线的高度。
    const path=outer?
      new THREE.QuadraticBezierCurve3(point(5.16,0),point(3.65,5),point(2.14,0)):
      new THREE.QuadraticBezierCurve3(point(1.36,1.86),point(2.76,2.92),point(4.16,0));
    const stream=new THREE.Mesh(new THREE.TubeGeometry(path,32,outer?.055:.069,7),water);
    group.add(stream);
    jets.push({path,stream,outer,a});
  }
  const foam=new THREE.MeshBasicMaterial({color:0xe2fbff,transparent:true,opacity:.8,depthWrite:false});
  const drops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),foam,16*16+96);
  const rings=new THREE.InstancedMesh(new THREE.RingGeometry(.93,1,32).rotateX(-Math.PI/2),foam,32);
  for(const mesh of [drops,rings]){
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  const p=new THREE.Vector3(), matrix=new THREE.Matrix4();
  function update(t,focus){
    group.visible=Math.hypot(focus.x-group.position.x,focus.z-group.position.z)<480;
    if(!group.visible)return;
    const height=3.35+.68*Math.sin(t*1.52)+.28*Math.sin(t*2.7);
    core.scale.y=height;
    let n=0;
    function bead(x,y,z,r){
      drops.setMatrixAt(n++,matrix.makeScale(r,r*1.42,r).setPosition(x,y,z));
    }
    // 主喷顶端散开的水珠沿重力轨迹回落。
    for(let i=0;i<96;i++){
      const f=(t*.62+i*.618)%1, a=i*2.4, r=(.22+hash2(i,1)*1.1)*f;
      const h=2.25+height*(.78+.22*hash2(i,2));
      bead(r*Math.sin(a),h+.87*f-(h-.99)*f*f,r*Math.cos(a),.027+.046*(1-f));
    }
    jets.forEach(({path,stream,outer,a},i)=>{
      const scale=outer?1+.21*Math.sin(t*1.52+2*a):1;
      stream.scale.y=scale;
      for(let j=0;j<12;j++){
        const f=(t*(outer ? .48 : .72)+j/12+i*.37)%1;
        path.getPoint(f,p);
        const spread=.04+.105*f*f;
        bead(p.x+spread*Math.cos(j*4),p.y*scale,p.z+spread*Math.sin(j*4),.037);
      }
      const end=path.v2;
      for(let j=0;j<4;j++){
        const f=(t*2.3+j*.25+a)%1;
        bead(end.x+.38*f*Math.cos(j*2+a),.94*f*(1-f),end.z+.38*f*Math.sin(j*2+a),.043);
      }
      for(let j=0;j<2;j++){
        const f=(t*.91+j*.5+i*.31)%1, r=.08+.65*f;
        rings.setMatrixAt(i*2+j,matrix.makeScale(r,1,r).setPosition(end.x,.018,end.z));
      }
    });
    drops.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
  }
  update(0,group.position);
  return {update};
}

function buildMosque(b, s, scene) {
  const k=s.scale, y=s.h-.3*k;
  const WALL = col(0xf7f1e4), WALL_D = col(0xe3d9c4), DOME = col(0xfffdf7), DOME_L = col(0xf6f4ef);
  const PAVE = col(0xf6f2e9), DARK = col(0x3d4a52), GREEN = col(0x2f7d5b);
  const A = (lx, lz, ry = 0) => b.at(s.x+lx*k,y,s.z+lz*k,ry,k);
  // 谢赫扎耶德大清真寺的白色洋葱穹顶、金色新月与叶形柱头。
  const pearl=col(0xfffcf2), brass=col(0xce9c43), pool=col(0x269eaf);
  // 独立湖心石台。保留水面和湖床，步行与船只共用台面的实际轮廓。
  b.at(s.x,s.h,s.z);
  const baseDepth=s.h-LAKES[1].level+LAKES[1].depth+1;
  function terrace(width,back,front) {
    const w=width*k, d=(front-back)*k, z=(front+back)*k/2;
    b.deck(w,d,0,0,z);
    b.box(w-.72,baseDepth-.62,d-.72,0,-baseDepth,z,col(0xc6baa3));
    b.box(w-.2,.18,d-.2,0,-.62,z,GREEN);
    b.box(w,.44,d,0,-.44,z,PAVE);
    for(const side of [-1,1]) {
      b.box(.45,.035,d,side*(w/2-1.2),0,z,GREEN);
      b.box(.13,.035,d,side*(w/2-1.7),0,z,brass);
    }
  }
  terrace(112,-54,65);
  terrace(54,65,81);
  // 临水边沿的嵌石线在正门处断开，留出靠船入口。
  for(const sign of [-1,1]) {
    for(const [x,z,w] of [[28,-53.4,56],[41.5,64.4,29],[15.5,80.4,23]]) {
      b.box(w*k,.04,.45,sign*x*k,0,z*k,GREEN);
      b.box(w*k,.04,.13,sign*x*k,0,z*k-Math.sign(z)*.5,brass);
    }
  }
  function finial(x,y0,z,k=1) {
    const a=b.overhead(x,y0,z);
    a.cyl(.073*k,.15*k,2.56*k,0,0,0,brass,12);
    for(let i=0;i<3;i++) a.ball((.48-.103*i)*k,0,(.31+.67*i)*k,0,brass,1,.88,1,1);
    const crescent=t=>[(.66*Math.cos(t))*k,(2.99+.66*Math.sin(t))*k,0];
    for(let i=0;i<18;i++) {
      const t=1.04+4.19*i/18;
      beam(a,crescent(t),crescent(t+4.19/18),k*(.048+.14*Math.sin(i*Math.PI/18)),brass);
    }
  }
  function dome(x,y0,z,r,color) {
    const profile=[[.91,0],[1,.12],[1.035,.29],[1,.47],[.88,.68],[.69,.859],[.42,1.005],[.18,1.13],[.06,1.23],[0,1.25]];
    const a=b.overhead(x,y0,z);
    a.add(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([u,v])=>new THREE.Vector2(u*r,v*r))).getPoints(r>4?28:13),r>4?52:20),color);
    a.cyl(r*.98,r*1.02,r*.081,0,-.036*r,0,pearl,32);
    a.cyl(r*.98,r*.98,.128,0,0,0,brass,32);
    a.cyl(.095*r,.196*r,.117*r,0,1.118*r,0,brass,24);
    finial(x,y0+1.215*r,z,clamp(r*.121,.28,1.43));
    if(r>4) for(let i=0;i<20;i++) {
      const angle=i*Math.PI/10,face=b.detail(x,y0,z,angle);
      archedWindow(face,0,-.27*r,r+.13,r*.122,r*.234,WALL_D,DARK);
      face.cyl(.086,.14,.29*r,r*.13,-r*.29,r*.993,brass,8);
    }
  }
  function capital(x,z) {
    const d=b.detail(x,0,z);
    d.cyl(.91,1.02,.62,0,.43,0,WALL_D,12);
    d.cyl(.59,.71,4.49,0,1,0,pearl,16);
    for(const y of [1.05,4.61,5.23]) d.cyl(.72,.72,.16,0,y,0,brass,16);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5,u=Math.sin(a),v=Math.cos(a);
      d.tri([u*.59,4.69,v*.59],[u*1.14-.26*v,6.31,v*1.14+.26*u],
        [u*1.14+.26*v,6.31,v*1.14-.26*u],brass);
      d.ball(.108,u*.69,2.3+.43*Math.cos(a*2),v*.69,i%2?GREEN:brass,1,2,1,0);
    }
  }
  // 庭院与净礼喷泉
  A(0, 30);
  b.box(72, 0.4, 58, 0, 0, 0, PAVE);
  // 石面介于原碰撞台面与花枝嵌石之间。
  const floor=mosqueMarbleFloor();
  floor.scale.setScalar(k);
  floor.position.set(s.x,y+.412*k,s.z+30*k);
  scene.add(floor);
  // 院坪上的花枝嵌石。每片叶由两色石材拼出。
  const mosaic=b.detail();
  for(const sign of [-1,1]) for(let i=0;i<7;i++) {
    const x=sign*(23+Math.cos(i*1.71)*4),z=(i-3)*7.1;
    for(let j=0;j<9;j++) {
      const a=j*2*Math.PI/9+i*.46,u=Math.sin(a),v=Math.cos(a);
      const mid=[x,.437,z],end=[x+u*3.12,.437,z+v*3.12];
      mosaic.tri(mid,[x+u*1.47+v*.53,.437,z+v*1.47-u*.53],end,i%3?col(0xb87956):pool);
      mosaic.tri(mid,end,[x+u*1.47-v*.53,.437,z+v*1.47+u*.53],i%3?brass:GREEN);
    }
    mosaic.cyl(.44,.44,.022,x,.439,z,brass,12);
    if(i) beam(mosaic,[x,.425,z],[sign*(23+Math.cos((i-1)*1.71)*4),.425,z-7.1],.15,GREEN,.018);
  }
  for(const sign of [-1,1]) {
    b.box(9.83,.49,87,sign*44,0,-19, WALL_D);
    b.box(8.82,.12,85.8,sign*44,.48,-19,pool);
    for(let j=-5;j<=5;j++) b.detail().box(8.8,.015,.05,sign*44,.6,-19+j*7.7,pearl);
  }
  b.cyl(6.5, 7, 1.2, 0, 0.4, 0, WALL_D, 8);
  b.cyl(5.6, 5.6, 0.3, 0, 1.5, 0, pool, 8);
  const fountain=mosqueFountain(scene,b,pearl,brass,pool);

  // 主殿：台基 + 殿身 + 鼓座 + 大穹顶 + 四角小穹顶
  A(0, -22);
  b.box(52, 1.4, 44, 0, 0, 0, WALL_D);
  b.box(46, 16, 38, 0, 1.4, 0, WALL);
  b.box(48, 1.6, 40, 0, 17.4, 0, WALL_D);
  b.cyl(13, 13.5, 4, 0, 19, 0, WALL, 20);
  dome(0, 23, 0, 13, DOME);
  for(const sx of [-1,1]) {
    b.cyl(3.85,4,2,sx*19,19,0,WALL,22);
    dome(sx*19,21,0,3.95,pearl);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cyl(5, 5, 2.4, sx * 17, 19, sz * 13, WALL, 14);
    dome(sx * 17, 21.4, sz * 13, 5, DOME_L);

  }
  for (let i = 0; i < 4; i++) {
    const face = b.detail(0,0,0,i*Math.PI/2);
    const depth = i%2 ? 23 : 19;
    for (let k = -3; k <= 3; k++) {
      if (!i && Math.abs(k) < 2) continue;
      const x = k*(i%2 ? 5.4 : 6.63);
      archedWindow(face,x,4.1,depth+0.08,2.86,6.43,WALL_D,DARK);
      archedWindow(face,x,12.6,depth+0.08,1.84,3.54,WALL_D,DOME);
    }
    face.box(i%2 ? 38.4 : 46.4,0.48,0.42,0,11.21,depth,DOME);
    face.box(i%2 ? 38.4 : 46.4,0.13,0.45,0,11.74,depth,P.gold);
  }

  // 正面伊万门：尖拱门廊
  A(0, -2);
  b.box(18,22,2,0,1.4,-2,WALL);
  for (const s of [-1,1]) {
    b.box(4,22,5.7,s*7,1.4,0.3,WALL);
    b.box(0.74,21.9,0.32,s*8.12,1.48,3.18,DOME);
    b.box(0.69,11.4,0.38,s*5.38,1.44,3.22,DOME);
    for (let k = 0; k < 10; k++) b.box(1.17,1.17,0.28,s*6.77,2.2+k*2.02,3.18,k%2 ? brass : WALL_D);
  }
  arcade(b,0,12.86,0.97,5,7.74,4.4,WALL,DOME,true);
  b.box(10,2.34,4.38,0,21.06,0.97,WALL);
  b.box(17.12,0.58,0.44,0,22.24,3.16,DOME);
  archedWindow(b.detail(),0,1.43,-0.84,7.2,13.4,WALL_D,DARK);
  for (let i = 0; i < 4; i++) b.box(12-i*0.44,0.3,1.43,0,0.32+i*0.29,6.9-i*1.33,WALL_D);
  b.box(18.6, 1, 6.6, 0, 23.4, 0, WALL_D);
  dome(0,24.4,0,3.45,pearl);
  const screen=b.detail();
  for(let n=-6;n<=6;n++) {
    const x=n*.5,h=10.3+Math.sqrt(12.25-x*x);
    screen.box(.059,h,.12,x,1.43,-.46,brass);
  }
  for(let j=0;j<8;j++) for(const sign of [-1,1])
    beam(screen,[-3.36,4.7+j*.92+sign*2.62,-.41],[3.36,4.7+j*.92-sign*2.62,-.41],.043,brass);
  for(const sign of [-1,1]) for(let i=0;i<4;i++){
    const x=sign*(10.4+4.42*i);
    // 支柱对齐相邻两道拱的拱脚，最里侧收进门柱。
    const foot=x+sign*2.21;
    b.cyl(.55,.68,5.1,foot,1.4,3.5,WALL,16);
    const trim=b.detail();
    trim.cyl(.78,.85,.42,foot,1.4,3.5,WALL_D,16);
    trim.cyl(.75,.53,.52,foot,5.8,3.5,brass,16);
    trim.cyl(.8,.8,.14,foot,6.31,3.5,WALL_D,16);
    arcade(b.overhead(),x,6.2,3.5,2.21,3.47,.84,WALL,brass,true);
    b.overhead().box(4.45,.61,4.3,x,10.07,1.8,WALL_D);
    dome(x,10.68,1.8,2.02,pearl);
  }

  // 四座宣礼塔
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A(sx*36,sz>0?59:-46);
    b.box(6, 3, 6, 0, 0, 0, WALL_D);
    b.cyl(2.3, 2.7, 26, 0, 3, 0, WALL, 12);
    b.cyl(3.4, 3.4, 1, 0, 29, 0, WALL_D, 12);
    b.cyl(2.0, 2.3, 9, 0, 30, 0, WALL, 12);
    b.cyl(2.6, 2.6, 0.8, 0, 39, 0, WALL_D, 12);
    b.cyl(1.44,1.82,5.82,0,39.8,0,WALL,16);
    for(const y of [18,29,39.8,45.5]){
      const radius=y<=29?3.46:y===39.8?2.91:2.13;
      b.cyl(radius,radius*.71,.96,0,y-.91,0,WALL_D,24);
      b.cyl(radius,radius,.17,0,y,0,brass,24);
      for(let k=0;k<20;k++) {
        const d=b.detail(0,0,0,k*Math.PI/10);
        d.box(.17,.93,.16,0,y,radius-.09,pearl);
        d.box(radius*.339,.127,.188,0,y+.91,radius-.11,WALL_D);
      }
    }
    dome(0,45.6,0,1.92,pearl);
    for (const y0 of [16,26,37]) b.cyl(y0<29 ? 2.71 : 2.31,y0<29 ? 2.71 : 2.31,0.46,0,y0,0,DOME,12);
    for (let k = 0; k < 12; k++) {
      const f = b.detail(0,0,0,k*Math.PI/6);
      f.box(0.18,1.47,0.2,0,30,3.26,WALL);
      beam(f,[0,31.43,3.26],[1.63,31.43,2.82],0.22,WALL_D);
      if (!(k%3)) archedWindow(f,0,32.43,2.23,0.98,3.64,WALL_D,DARK);
    }

  }

  // 庭院回廊与大门
  for (const sx of [-1, 1]) {
    A(sx * 36, 30);
    for (let i = 0; i < 8; i++) b.cyl(.55,.63,6,0,.4,-24.5+i*7,WALL,16);
    for(let i=0;i<8;i++) capital(0,-24.5+i*7);
    for(let i=0;i<7;i++) dome(0,7.61,-21+i*7,2.38,DOME);
    b.overhead().box(5.51, 1.2, 58, 0, 6.4, 0, WALL_D);
    for (let i = 0; i < 7; i++) arcade(b.overhead(0,0,-21+i*7,Math.PI/2),0,3.06,0,2.7,2.92,1.6,WALL,WALL_D,true);
  }
  A(0, 59);
  for (let i = 0; i < 10; i++) if (i !== 4 && i !== 5) b.cyl(.55,.63,6,-31.5+i*7,.4,0,WALL,16);
  for(let i=0;i<10;i++) if(i!==4&&i!==5) capital(-31.5+i*7,0);
  for(let i=0;i<9;i++) if(i!==3&&i!==4&&i!==5) dome(-28+i*7,7.61,0,2.41,DOME);
  b.overhead().box(72,1.2,5.43,0,6.4,0,WALL_D);
  for (let i = 0; i < 9; i++) if (i !== 3 && i !== 4 && i !== 5) arcade(b.overhead(),-28+i*7,3.06,0,2.83,2.92,1.6,WALL,WALL_D,true);
  for(const side of [-1,1]){
    arcade(b.overhead(),side*8.1,3.06,0,1.83,2.92,1.6,WALL,WALL_D,true);
    dome(side*8.1,7.61,0,1.75,DOME);
  }
  for (const s of [-1,1]) b.box(2,12,5,s*5.25,0,0,WALL);
  arcade(b.overhead(),0,6.8,0,4.25,4.74,5,WALL,DOME,true);
  b.overhead().box(12.6,0.8,5.6,0,12,0,WALL_D);
  dome(0,12.8,0,3.23,pearl);

  // 棕榈与绿植
  const rng = mulberry32(1912);
  for (const [lx, lz] of [[-52, 10], [52, 10], [-52, 52], [52, 52], [-20, 76], [20, 76]]) palmTree(b,s.x+lx*k,s.h,s.z+lz*k,rng()*6.283,(9+rng()*3)*k);
  for (const [lx, lz] of [[-44, -44], [44, -44]]) roundTree(b,s.x+lx*k,s.h,s.z+lz*k,1.4*k,GREEN);
  return fountain;
}
