/* 云端漫游 v1.0 · 小镇街区与教堂 */
'use strict';

// ---------- 小镇 ----------
function church(b, x, z, ry) {
  b.at(x, getHeight(x, z) - 0.4, z, ry);
  b.box(10, 12, 16, 0, 0, 0, P.wallWhite);
  b.gable(11.2, 6, 17.2, 0, 12, 0, P.roofRed);
  b.box(5.5, 28, 5.5, 0, 0, 9.5, P.wallWhite);
  b.cone(4.6, 9, 0, 28, 9.5, P.roofGray, 4, Math.PI / 4);
  b.box(0.5, 4, 0.5, 0, 36.5, 9.5, P.gold); b.box(2.2, 0.5, 0.5, 0, 38.2, 9.5, P.gold);
  b.box(2.4, 4.5, 0.4, 0, 0, 12.35, P.woodD);
  for (const sx of [-1, 1]) for (const z of [-5, 0, 5]) b.glowBox(0.4, 5, 1.8, sx * 5.1, 3.5, z, P.glass);
  archedWindow(b.detail(),0,0.4,12.62,2.54,5.36,P.stoneD,P.woodD);
  for (const y of [6,15,22,27.5]) b.box(6.13,0.47,6.13,0,y,9.5,P.stoneD);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,9.5,i*Math.PI/2);
    archedWindow(f,0,16.3,2.8,2,4.37,P.stoneD,P.roofBlue);
    for (const x of [-1.06,1.06]) archedWindow(f,x,23,2.8,1.26,3.74,P.stoneD,P.dark);
  }
  for (const s of [-1,1]) {
    const f = b.detail(0,0,0,s*Math.PI/2);
    for (const x of [-5,0,5]) archedWindow(f,x,3.46,5.35,1.98,6.45,P.stoneD,col(0x456281));
    for (const x of [-7.5,-2.5,2.5,7.5]) {
      f.box(0.78,10,0.93,x,0,5.28,P.stone);
      f.box(1,0.34,1.1,x,9.8,5.28,P.stoneD);
    }
  }   // 钟楼正面的小窗
}

function buildTown(b, s) {
  const rng = mulberry32(301);
  const step = 22, n = Math.floor((s.r1 - 10) / step);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  for (let iz = -n; iz <= n; iz++) {
    for (let ix = -n; ix <= n; ix++) {
      const lx = ix * step, lz = iz * step;
      if (Math.hypot(lx, lz) > s.r1 - 12) continue;      // 圆形边界
      if (Math.hypot(lx, lz) < 32) continue;              // 中心广场
      if (ix % 4 === 0 || iz % 4 === 0) continue;          // 街道
      if (ix === -2 && iz === -2) { church(b, s.x + lx, s.z + lz, 0); continue; }
      house(b, s.x + lx + (rng() - 0.5) * 3, s.z + lz + (rng() - 0.5) * 3,
        11 + rng() * 4, 10 + rng() * 3, 7 + rng() * 5, 5 + rng() * 2, pick(WALLS), pick(ROOFS),
        Math.floor(rng() * 4) * Math.PI / 2 + (rng() - 0.5) * 0.16);
    }
  }
  // 中心广场：喷泉、钟楼、集市摊位
  b.at(s.x, s.h, s.z, 0);
  b.cyl(30, 30, 0.5, 0, -0.2, 0, P.pave, 24);
  b.cyl(7, 7.4, 1.4, 0, 0.3, 0, P.stone, 14); b.cyl(6.2, 6.2, 0.3, 0, 1.5, 0, P.water, 14);
  b.cyl(1, 1.3, 4.5, 0, 0.3, 0, P.stoneL, 8); b.cyl(3, 1.2, 1, 0, 4.8, 0, P.stoneL, 10); b.ball(0.9, 0, 6.6, 0, P.gold);
  b.at(s.x + 20, s.h - 0.3, s.z - 20, 0);
  b.box(7, 26, 7, 0, 0, 0, P.wallCream); b.box(8.2, 2.5, 8.2, 0, 26, 0, P.stoneD);
  b.cone(6.2, 9, 0, 28.5, 0, P.roofRed, 4, Math.PI / 4);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    b.add(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 16), P.white, b.xf(Math.sin(a) * 3.6, 20, Math.cos(a) * 3.6, a, Math.PI / 2));
    b.box(0.35, 1.7, 0.35, Math.sin(a) * 3.85, 20, Math.cos(a) * 3.85, P.dark);
  }
  for (const h of [1.6,8.4,16,24.6]) b.box(7.56,0.4,7.56,0,h,0,P.stoneD);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,0,i*Math.PI/2);
    for (const h of [3,10]) archedWindow(f,0,h,3.56,2.2,4.5,P.stoneD,P.woodD);
    f.add(new THREE.TorusGeometry(2.29,0.18,6,24),P.woodD,f.xf(0,20,3.82));
    beam(f,[0,20,3.98],[1.32,20.68,3.98],0.22,P.dark);
    for (let k = 0; k < 12; k++) {
      const a = k*Math.PI/6;
      f.box(0.18,0.2,0.1,1.9*Math.sin(a),19.9+1.9*Math.cos(a),3.9,P.dark);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    b.at(s.x + Math.sin(a) * 25, s.h, s.z + Math.cos(a) * 25, a + Math.PI);
    b.box(3.6, 1.8, 2.4, 0, 0, 0, P.woodL);
    b.box(4.4, 0.4, 3.4, 0, 3, 0, BRIGHT[i % BRIGHT.length]);
    for (const [px, pz] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) b.box(0.25, 3, 0.25, px, 0, pz, P.woodD);
  }
  // 街道两侧：路灯、行道树、长椅、花坛
  const street = [-4, 0, 4].map((k) => k * step);
  for (const c of street) {
    for (let u = -132; u <= 132; u += 44) {
      if (street.includes(u)) continue;                    // 路口不放
      for (const [lx, lz] of [[u, c], [c, u]]) {
        const dd = Math.hypot(lx, lz);
        if (dd > s.r1 - 16 || dd < 40) continue;
        const wx = s.x + lx, wz = s.z + lz, h = getHeight(wx, wz);
        streetLamp(b, wx + 8.5, h, wz + 8.5);
        if (Math.abs(u) % 88 === 0) bench(b, wx - 8.5, h, wz - 8.5, Math.PI / 4);
        else roundTree(b, wx - 9, h, wz - 9, 0.85 + rng() * 0.35, P.leaf, P.leafL);
      }
    }
  }
  // 广场上的雕像与花坛
  b.at(s.x - 21, s.h - 0.3, s.z + 19, 0.6);
  b.box(4, 3, 4, 0, 0, 0, P.stoneD); b.box(3, 0.5, 3, 0, 3, 0, P.stoneL);
  b.box(1.4, 3.4, 1.0, 0, 3.5, 0, P.stoneL); b.ball(0.75, 0, 7.6, 0, P.stoneL); b.box(2.6, 0.5, 0.8, 0, 5.6, 0, P.stoneL);
  for (const [fx, fz] of [[-14, -14], [14, 14], [-14, 14], [14, -14]]) {
    b.at(s.x + fx, s.h - 0.2, s.z + fz, 0);
    b.box(7, 0.5, 3, 0, 0, 0, P.soil);
    for (let k = -2; k <= 2; k++) b.ball(0.55, k * 1.3, 0.75, 0, BRIGHT[(k + 2) % BRIGHT.length], 1, 1, 1, 0);
  }
}
