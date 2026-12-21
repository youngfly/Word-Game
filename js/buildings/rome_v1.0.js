/* 云端漫游 v1.0 · 古罗马神庙、凯旋门、斗兽场与水道桥 */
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
