/* 云端漫游 v1.0 · 灯塔 */
'use strict';

// ---------- 灯塔 ----------
function buildLighthouse(b, s) {
  b.at(s.x, s.h - 0.5, s.z, s.ang);
  b.cyl(8, 9, 2, 0, 0, 0, P.stoneD, 12);
  const bands = 5, th = 6.5;
  let y = 2;
  for (let i = 0; i < bands; i++) {                                 // 红白相间的塔身
    b.cyl(lerp(5.6, 3.8, (i + 1) / bands), lerp(5.6, 3.8, i / bands), th, 0, y, 0, i % 2 ? P.roofRed : P.white, 12);
    y += th;
  }
  b.cyl(5.0, 5.0, 0.8, 0, y, 0, P.dark, 12);                        // 瞭望台
  b.cyl(2.8, 2.8, 4.2, 0, y + 0.8, 0, P.lamp, 10);                  // 灯室
  GLOW.at(s.x, s.h - 0.5, s.z, 0).cyl(3.0, 3.0, 4.4, 0, y + 0.7, 0, P.white, 10);   // 夜里灯室发亮
  for (let i = 0; i < 16; i++) {
    const a = i*Math.PI/8;
    b.cyl(0.09, 0.09, 1.35, 4.7*Math.sin(a), y+0.8, 4.7*Math.cos(a), P.dark, 5);
    if (i%2 === 0) b.cyl(0.14, 0.14, 4.2, 3.08*Math.sin(a), y+0.8, 3.08*Math.cos(a), P.dark, 6);
  }
  b.add(new THREE.TorusGeometry(4.7, 0.11, 5, 16), P.dark, b.xf(0, y+2.15, 0, 0, Math.PI/2));
  b.cone(3.8, 4, 0, y + 5, 0, P.roofRed, 10);
  b.ball(0.6, 0, y + 9.2, 0, P.gold);
  for (let i = 0; i < 5; i++) {
    const face = b.detail(0,0,0,i*1.57);
    archedWindow(face,0,3.35+i*6.5,5.52-i*0.36,1.31,2.9,P.stoneD,P.run);
  }
  const hx = s.x + Math.cos(s.ang) * 15, hz = s.z - Math.sin(s.ang) * 15;   // 守塔人小屋
  b.at(hx, getHeight(hx, hz) - 0.4, hz, s.ang + 0.3);
  b.box(9, 6, 7, 0, 0, 0, P.wallWhite); b.gable(10.2, 4, 8.2, 0, 6, 0, P.roofRed);
  for (const s of [-1,1]) casement(b.detail(0,0,0,s*Math.PI/2),0,2.08,4.5,2.4,2.26,P.roofTeal);
  b.box(0.94,5,1.12,2.2,5.4,-1.44,P.stoneD);
  b.box(1.5, 2.6, 0.3, -2, 0, 3.6, P.woodD); b.box(1.4, 1.4, 0.3, 2, 2.6, 3.6, P.glass);
}
