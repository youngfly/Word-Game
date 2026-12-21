/* 云端漫游 v1.0 · 机场、跑道与机库 */
'use strict';

// ---------- 机场 ----------
function buildRunway(b, s) {
  b.at(s.x, s.h, s.z, 0);
  b.box(26, 0.5, 210, 0, -0.1, 0, P.run);                           // 跑道
  for (let z = -90; z <= 90; z += 20) b.box(1.6, 0.56, 9, 0, -0.1, z, P.line);
  for (const x of [-9, -5, 5, 9]) for (const z of [-98, 98]) b.box(2, 0.56, 8, x, -0.1, z, P.line);
  // 停机坪与跑道边灯
  b.cyl(10, 10, 0.26, 40, -0.16, 60, P.run, 48);
  b.add(new THREE.RingGeometry(8, 8.55, 48), P.gold, b.xf(40, 0.13, 60, 0, -Math.PI/2));
  b.box(5, 0.04, 1.15, 40, 0.1, 60, P.line);
  for (const sign of [-1, 1]) {
    b.box(1.15, 0.04, 8, 40+sign*2.8, 0.1, 60, P.line);
    b.box(0.32, 0.05, 206, sign*11.85, 0.4, 0, P.line);
    for (let z = -100; z <= 100; z += 10) {
      b.cyl(0.29, 0.46, 0.35, sign*13.6, -0.05, z, P.run, 8);
      b.glowBox(0.44, 0.23, 0.44, sign*13.6, 0.3, z, Math.abs(z) === 100 ? P.roofRed : P.glass);
    }
  }
  b.at(s.x - 34, s.h - 0.3, s.z + 40, Math.PI / 2);                 // 机库（门朝跑道）
  // 低矢高拱形钢屋架，两端封板沿拱线裁切。
  const steel = col(0x354960), clad = col(0xbcc7cd), glass = col(0x345871);
  b.box(26,10,20,0,0,0,clad);
  const vault = (i,z) => [13.35*Math.cos(i*Math.PI/20),10+5.4*Math.sin(i*Math.PI/20),z];
  for (let i = 0; i < 20; i++) {
    panel(b,vault(i,-10.55),vault(i,10.55),vault(i+1,10.55),vault(i+1,-10.55),
      i%4 ? steel : col(0x43576b));
    for (const s of [-1,1]) b.tri([0,10,s*10],vault(i,s*10),vault(i+1,s*10),clad);
    for (const z of [-10.55,-5,0,5,10.55]) beam(b.detail(),vault(i,z),vault(i+1,z),0.22,steel,0.27);
  }
  for (const s of [-1,1]) {
    const side = b.detail(0,0,0,s*Math.PI/2);
    side.box(20.3,1.55,0.36,0,0,13,steel);
    for (let i = -2; i <= 2; i++) {
      side.box(0.23,10,0.4,i*4.95,0,13,steel);
      if (i < 2) casement(side,i*4.95+2.45,5.28,13,4.2,2.3,steel,3);
    }
    const face = b.detail(0,0,0,s>0 ? 0 : Math.PI);
    for (let i = -2; i <= 2; i++) casement(face,i*3.55,10.45,10,3.01,1.71,steel,2);
    for (const x of [-12.72,-8.47,8.47,12.72]) face.box(0.32,10,0.44,x,0,10,steel);
  }
  b.box(2,3.66,0.25,-10.45,0,10.14,steel);
  b.glowBox(1.45,1.14,0.23,-10.45,2,10.27,glass);
  b.box(1.44,1.44,0.19,10.56,5.16,10.12,steel);
  b.box(0.27,1.02,0.17,10.56,5.36,10.24,P.white);
  b.box(16, 8, 0.4, 0, 0, 10.1, P.dark);
  for (let i = -3; i <= 3; i++) {
    b.box(2.19, 7.7, 0.18, i*2.26, 0.15, 10.36, P.roofGray);
    b.glowBox(1.84, 1.38, 0.18, i*2.26, 5.25, 10.5, P.glass);
  }
  b.box(26.3, 0.45, 20.5, 0, 8.32, 0, P.roofOrange);
  b.box(18.5, 0.28, 1.6, 0, 8.01, 10.65, P.run);
  b.at(s.x-34,s.h-0.3,s.z-20);
  b.box(8,16,8,0,0,0,P.wallWhite);
  b.add(frustumGeo(8.2,8.2,12,12,2.25),steel,b.xf(0,13.64,0));
  b.box(12.5,0.52,12.5,0,15.68,0,steel);
  b.add(frustumGeo(9,9,11,11,4.3),glass,b.xf(0,16.2,0));
  b.box(12.2,0.72,12.2,0,20.5,0,P.roofRed);
  b.box(7.6,1.4,7.6,0,21.2,0,clad);
  b.cyl(0.22,0.4,3,0,22.56,0,steel,8);
  b.box(4.4,0.8,0.9,0,25.56,0,P.wallWhite);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,0,i*Math.PI/2);
    for (let k = -3; k <= 3; k++) {
      beam(f,[k*1.5,16.19,4.55],[k*1.84,20.52,5.55],0.16,steel);
      f.box(0.1,1.23,0.1,k*2,16.19,6,steel);
    }
    f.box(12.17,0.12,0.13,0,17.39,6,steel);
    f.box(1.84,3.65,0.21,0,0,4.14,steel);
    for (let level = 0; level < 3; level++) casement(f,0,4.87+level*4,4,1.82,1.49,steel);
  }
  for (let i = 0; i < 3; i++) {
    b.box(8.15, 0.28, 8.15, 0, 4+i*4, 0, P.roofRed);
  }
  b.cyl(0.085,0.14,6,2,22.6,2,steel,6); b.ball(0.29,2,28.66,2,P.roofRed);
  b.at(s.x + 22, s.h - 0.3, s.z + 60, 0);                           // 风向袋
  b.cyl(0.2, 0.2, 8, 0, 0, 0, P.white, 6);
  b.add(new THREE.ConeGeometry(0.9, 4, 8), P.roofOrange, b.xf(0, 7.6, 2, 0, Math.PI / 2));
}
