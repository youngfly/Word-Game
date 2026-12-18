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
function buildChinaGarden(b, s) {
  const y = s.h - 0.3;
  const rng = mulberry32(1503);
  const RED = col(0xc8402e), RED_D = col(0x9c2a20), ROOF = col(0x5b6470), ROOF_D = col(0x3b3f45);
  const WALL = col(0xf5f2ea), PAVE = col(0xdcd6c6), LOTUS = col(0x4f9a4a), PINK = col(0xff8fb1);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);

  A(0, 0);
  b.box(150, 0.4, 130, 0, 0, 0, PAVE);

  // 大殿：台基 + 红墙 + 重檐歇山顶
  A(0, -34);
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
  for (const sx of [-1, 1]) b.glowBox(1, 1.4, 1, sx * 6, 8.2, 11.4, col(0xe0452c));   // 红灯笼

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
  for (let i = 0; i < 4; i++) b.glowBox(0.62, 0.37, 0.62, 0, 4.42, -21 + i * 14, col(0xe0452c));

  // 池塘、荷叶与九曲桥
  for (const [px, pz, pr] of [[30, 30, 20], [50, 20, 14], [20, 48, 12]]) {
    A(px, pz);
    b.pond(pr);
    b.cyl(pr + 1.6, pr + 1.6, 0.5, 0, 0.1, 0, P.stoneD, 16);
    b.cyl(pr, pr, 0.55, 0, 0.2, 0, P.water, 16);
  }
  for (let i = 0; i < 16; i++) {
    const a = rng() * 6.283, d = rng() * 15;
    A(30 + Math.cos(a) * d, 30 + Math.sin(a) * d);
    b.cyl(1.1, 1.1, 0.12, 0, 0.75, 0, LOTUS, 8);
    if (i % 3 === 0) {
      b.ball(0.45, 0, 1.1, 0, PINK, 1, 0.8, 1, 0);
      b.plantSamples.lotus={x:b.ox,z:b.oz};
    }
  }
  A(30, 30);
  const zig = [[-22, 0], [-9, 6], [0, 0], [9, -6], [19, 0], [33, 0]];              // 九曲桥两端延伸至池岸
  for (let i = 0; i < zig.length - 1; i++) {
    const [x0, z0] = zig[i], [x1, z1] = zig[i + 1];
    b.deck(3,Math.hypot(x1-x0,z1-z0)+1.6,(x0+x1)/2,1.4,(z0+z1)/2,Math.atan2(x1-x0,z1-z0));
    b.overhead().box(3, 0.4, Math.hypot(x1 - x0, z1 - z0) + 1.6, (x0 + x1) / 2, 1.0, (z0 + z1) / 2, P.stoneL, Math.atan2(x1 - x0, z1 - z0));
  }
  for (const [x0, z0] of zig) b.cyl(0.45, 0.45, 1.2, x0, 0, z0, P.stoneD, 6);

  // 粉墙与月洞门
  A(0, 64);
  // 月洞门：带厚度的开孔墙，门槛与铺地齐平。
  for (const s of [-1,1]) {
    b.box(19.5,9.2,1.4,s*14.25,0,0,WALL);
    b.box(19.5,0.82,1.61,s*14.25,0,0,ROOF);
    for (const u of [10,18]) for (const sz of [-1,1]) {
      const f = b.detail(0,0,0,sz>0 ? 0 : Math.PI);
      casement(f,s*u,3.1,0.7,3.3,3.24,ROOF_D,4,false);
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

  // 假山
  A(64, -12);
  for (let i = 0; i < 10; i++) {
    const r = 2 + rng() * 3;
    b.ball(r, (rng() - 0.5) * 16, rng() * 6, (rng() - 0.5) * 12, i % 2 ? col(0x8d8a84) : col(0xa39f97), 1, 1.2 + rng(), 1, 0);
  }

  // 竹林
  A(-22, 56);
  for (let i = 0; i < 36; i++) {
    const bx = (rng() - 0.5) * 30, bz = (rng() - 0.5) * 10, bh = 7 + rng() * 5;
    b.plant('bamboo',s.x-22+bx,y,s.z+56+bz,bh/10,bx);
  }

  // 垂柳
  for (const [lx, lz] of [[-20, 20], [58, 44], [10, 62], [-58, 58], [48, -32]]) b.plant('willow',s.x+lx,y+0.4,s.z+lz,1.1,lx);
}

// ---------- 清真寺：穹顶大殿、宣礼塔、庭院回廊、净礼喷泉 ----------
function buildMosque(b, s) {
  const y = s.h - 0.3;
  const WALL = col(0xf7f1e4), WALL_D = col(0xe3d9c4), DOME = col(0xfffdf7), DOME_L = col(0xf6f4ef);
  const PAVE = col(0xf6f2e9), DARK = col(0x3d4a52), GREEN = col(0x2f7d5b);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);
  // 谢赫扎耶德大清真寺的白色洋葱穹顶、金色新月与叶形柱头。
  const pearl=col(0xfffcf2), brass=col(0xce9c43), pool=col(0x269eaf);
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
    b.detail().box(8.82,.12,85.8,sign*44,.48,-19,pool);
    for(let j=-5;j<=5;j++) b.detail().box(8.8,.015,.05,sign*44,.6,-19+j*7.7,pearl);
  }
  b.cyl(6.5, 7, 1.2, 0, 0.4, 0, WALL_D, 8);
  b.cyl(5.6, 5.6, 0.3, 0, 1.5, 0, pool, 8);
  b.cyl(0.6, 0.8, 3, 0, 1.2, 0, WALL, 8);
  b.ball(0.9, 0, 4.6, 0, DOME_L, 1, 1, 1, 0);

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
  for (const [lx, lz] of [[-52, 10], [52, 10], [-52, 52], [52, 52], [-20, 76], [20, 76]]) palmTree(b, s.x + lx, y + 0.3, s.z + lz, rng() * 6.283, 9 + rng() * 3);
  for (const [lx, lz] of [[-44, -44], [44, -44]]) roundTree(b, s.x + lx, y + 0.3, s.z + lz, 1.4, GREEN, col(0x4a9a6c));
}
