/* 云端漫游 v1.0 · 建筑群（下）：农场、风车、港口、沙滩、灯塔、机场、海上帆船 */
'use strict';

// 帆船：船身 + 桅杆 + 两面三角帆，船头朝局部 +Z
function sailboat(b, x, z, ry, hull, sail) {
  b.at(x, 0, z, ry);
  b.box(3.6, 2.0, 10, 0, -0.7, 0, hull);
  b.add(new THREE.ConeGeometry(2.55, 4, 4).rotateY(Math.PI / 4), hull, b.xf(0, 0.2, 7, 0, Math.PI / 2, 0, 1, 1, 0.5));
  b.box(3.0, 0.5, 9, 0, 1.3, 0, P.woodL);
  b.cyl(0.22, 0.22, 13, 0, 1.3, 0.8, P.woodD, 6);
  b.tri([0, 2.6, 0.4], [0, 13.6, 0.4], [0, 2.6, -5.2], sail);
  b.tri([0, 2.4, 1.4], [0, 11.5, 1.2], [0, 2.4, 5.6], P.wallWhite);
  b.tri([0, 14.3, 0.8], [0, 15.3, 0.8], [0, 14.8, -1.6], P.roofRed);
}

// ---------- 农场 ----------
function buildFarm(b, s) {
  const rng = mulberry32(605);
  const y = s.h - 0.3;
  b.at(s.x - 50, y, s.z - 10, 0.25);                               // 谷仓
  b.box(16, 9, 26, 0, 0, 0, P.wallRed); b.gable(17.4, 8, 27.4, 0, 9, 0, P.roofGray);
  b.box(6, 6, 0.5, 0, 0, 13.1, P.wallWhite); b.box(6.5, 0.6, 0.6, 0, 6, 13.1, P.wallWhite);
  b.at(s.x - 26, y, s.z - 22, 0);                                  // 筒仓
  b.cyl(4.2, 4.2, 15, 0, 0, 0, P.stoneL, 12); b.cone(4.6, 4.5, 0, 15, 0, P.roofGray, 12);
  house(b, s.x - 8, s.z + 14, 12, 10, 7.5, 5.5, P.wallWhite, P.roofRed, 0.4);   // 农舍
  for (const [hx, hz] of [[-30, 8], [-35, 14], [-27, 17]]) { b.at(s.x + hx, y, s.z + hz, 0); b.cyl(2.2, 2.2, 2.6, 0, 0, 0, P.hay, 10); }
  const crops = [col(0x7cc24a), col(0xf2c94c), col(0xf2994a)];
  [[40, -40], [40, 12], [-40, 52]].forEach(([fx, fz], i) => {       // 田地与篱笆
    b.at(s.x + fx, y, s.z + fz, 0);
    b.box(44, 0.5, 36, 0, 0, 0, P.soil);
    for (let r = 0; r < 6; r++) b.box(40, 0.8, 3.2, 0, 0.5, -14 + r * 5.6, crops[i]);
    for (const sz of [-19, 19]) {
      b.box(46, 0.3, 0.3, 0, 1.5, sz, P.woodL); b.box(46, 0.3, 0.3, 0, 0.8, sz, P.woodL);
      for (let k = -23; k <= 23; k += 5.75) b.box(0.4, 2, 0.4, k, 0, sz, P.wood);
    }
    for (const sx of [-23, 23]) {
      b.box(0.3, 0.3, 38, sx, 1.5, 0, P.woodL); b.box(0.3, 0.3, 38, sx, 0.8, 0, P.woodL);
      for (let k = -19; k <= 19; k += 6.33) b.box(0.4, 2, 0.4, sx, 0, k, P.wood);
    }
  });
  for (let i = 0; i < 7; i++) {                                     // 绵羊
    b.at(s.x + 5 + (rng() - 0.5) * 36, y, s.z + 62 + (rng() - 0.5) * 26, rng() * 6.283);
    b.ball(1.0, 0, 1.25, 0, P.white, 1.35, 1, 1).ball(0.5, 0, 1.6, 1.45, P.dark);
    for (const [lx, lz] of [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]]) b.box(0.25, 0.9, 0.25, lx, 0, lz, P.dark);
  }
}

// ---------- 风车（返回需要旋转的叶片） ----------
function buildWindmills(b, s, scene) {
  const list = [];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4, x = s.x + Math.sin(a) * 30, z = s.z + Math.cos(a) * 30;
    b.at(x, s.h - 0.3, z, a);                                      // 正面朝外
    b.cyl(2.4, 4.2, 17, 0, 0, 0, P.wallWhite, 10);
    b.cyl(3.5, 3.5, 0.5, 0, 9, 0, P.woodD, 10);
    b.cone(3.3, 4.5, 0, 17, 0, P.roofBrown, 10);
    b.box(1.6, 3, 0.4, 0, 0, 4.1, P.woodD); b.glowBox(1.2, 1.4, 0.4, 0, 11, 2.9, P.glass);
    const blades = new GeoBuilder().at(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const r = k * Math.PI / 2, bx = -6.2 * Math.sin(r), by = 6.2 * Math.cos(r);
      blades.add(new THREE.BoxGeometry(2.4, 11, 0.25), P.wallCream, blades.xf(bx, by, 0, 0, 0, r));
      blades.add(new THREE.BoxGeometry(0.3, 11, 0.3), P.wood, blades.xf(bx, by, 0.05, 0, 0, r));
    }
    blades.add(new THREE.CylinderGeometry(0.9, 0.9, 1.4, 8), P.woodD, blades.xf(0, 0, 0, 0, Math.PI / 2));
    const m = blades.mesh(MAT);
    m.position.set(x + Math.sin(a) * 4.4, s.h + 15.5, z + Math.cos(a) * 4.4);
    m.rotation.y = a;
    scene.add(m);
    list.push(m);
  }
  return list;
}

// ---------- 港口 ----------
function buildHarbor(b, s) {
  const rng = mulberry32(808);
  b.at(s.x, 0, s.z, s.ang);                                        // 局部 +Z 朝海
  b.box(170, 6, 18, 0, -3, 60, P.stoneD);                          // 石砌码头
  b.box(170, 0.5, 18, 0, 3, 60, P.pave);
  for (const px of [-50, 0, 50]) {                                 // 三座栈桥
    b.box(7, 0.6, 70, px, 2.2, 104, P.wood);
    for (let k = 0; k < 5; k++) for (const sx of [-3, 3]) b.cyl(0.45, 0.45, 9, px + sx, -6, 76 + k * 15, P.woodD, 6);
  }
  // 仓库
  house(b, s.x - 50, s.z + 18, 30, 18, 11, 6, P.wallCream, P.roofBlue, 0);
  house(b, s.x, s.z + 12, 26, 16, 10, 6, P.wallYellow, P.roofBlue, 0);
  house(b, s.x + 48, s.z + 20, 24, 16, 10, 6, P.wallPeach, P.roofRed, 0);
  // 港务楼
  b.at(s.x + 80, getHeight(s.x + 80, s.z + 5) - 0.4, s.z + 5, 0);
  b.box(10, 8, 10, 0, 0, 0, P.wallWhite); b.box(4, 17, 4, 3, 0, 3, P.wallWhite);
  b.box(5, 3, 5, 3, 17, 3, P.glass); b.cone(4, 3.5, 3, 20, 3, P.roofRed, 4, Math.PI / 4);
  // 码头上的货箱与木桶
  for (let i = 0; i < 12; i++) {
    b.at(s.x + (rng() * 2 - 1) * 78, 3.5, s.z + 54 + rng() * 10, rng() * 1.5);
    if (i % 3 === 0) b.cyl(1, 1, 2.2, 0, 0, 0, P.wood, 10);
    else { b.box(2.4, 2.4, 2.4, 0, 0, 0, i % 2 ? P.woodL : P.wood); if (i % 4 === 1) b.box(2, 2, 2, 0.2, 2.4, 0.1, P.woodD, 0.5); }
  }
  // 停泊的帆船
  const hulls = [P.wallWhite, P.roofRed, P.wallBlue, P.wallYellow, P.roofGreen];
  [[-41, 96, 0], [-59, 118, 3.1], [-9, 112, 0.2], [9, 92, 3.3], [41, 124, 0], [59, 100, 3.0], [-25, 170, 0.5], [30, 185, -0.4]]
    .forEach(([lx, lz, ry], i) => sailboat(b, s.x + lx, s.z + lz, ry, hulls[i % hulls.length], BRIGHT[i % BRIGHT.length]));
}

// ---------- 沙滩 ----------
function buildBeach(b, s) {
  const rng = mulberry32(707);
  const sin = Math.sin(s.ang), cos = Math.cos(s.ang);
  const W = (lx, lz) => [s.x + lx * cos + lz * sin, s.z - lx * sin + lz * cos];   // 局部坐标 → 世界坐标（局部 +Z 朝海）
  for (let i = 0; i < 18; i++) {                                    // 遮阳伞与躺椅
    const lx = (rng() * 2 - 1) * 115, lz = 10 + rng() * 120;
    if (Math.hypot(lx, lz) > 135) continue;
    const [x, z] = W(lx, lz), y = getHeight(x, z);
    if (y < 1.0) continue;
    b.at(x, y, z, rng() * 6.283);
    b.cyl(0.13, 0.13, 3.6, 0, 0, 0, P.white, 6);
    b.cone(2.8, 1.2, 0, 3.3, 0, BRIGHT[i % BRIGHT.length], 8);
    b.box(1.2, 0.35, 3, 2.2, 0.1, 0, P.wallWhite);
  }
  for (let i = 0; i < 6; i++) {                                     // 彩色小屋
    const [x, z] = W(-100 + i * 40, -70 + (i % 2) * 14);
    house(b, x, z, 8, 7, 5, 3.6, BRIGHT[(i * 2 + 1) % BRIGHT.length], P.wallWhite, s.ang + (rng() - 0.5) * 0.3);
  }
  for (let i = 0; i < 14; i++) {                                    // 椰子树
    const [x, z] = W((rng() * 2 - 1) * 125, -110 + rng() * 100);
    palmTree(b, x, getHeight(x, z) - 0.3, z, rng() * 6.283, 7 + rng() * 3);
  }
  b.at(s.x, 0, s.z, s.ang);                                         // 伸向海里的栈桥
  b.box(7, 0.6, 110, 30, 2.2, 205, P.wood);
  for (let k = 0; k < 8; k++) for (const sx of [-3, 3]) b.cyl(0.45, 0.45, 12, 30 + sx, -9, 158 + k * 14, P.woodD, 6);
}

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
  GLOW.at(s.x, y - 0.5, s.z, 0).cyl(3.0, 3.0, 4.4, 0, y + 0.7, 0, P.white, 10);   // 夜里灯室发亮
  b.cone(3.8, 4, 0, y + 5, 0, P.roofRed, 10);
  b.ball(0.6, 0, y + 9.2, 0, P.gold);
  const hx = s.x + Math.cos(s.ang) * 15, hz = s.z - Math.sin(s.ang) * 15;   // 守塔人小屋
  b.at(hx, getHeight(hx, hz) - 0.4, hz, s.ang + 0.3);
  b.box(9, 6, 7, 0, 0, 0, P.wallWhite); b.gable(10.2, 4, 8.2, 0, 6, 0, P.roofRed);
  b.box(1.5, 2.6, 0.3, -2, 0, 3.6, P.woodD); b.box(1.4, 1.4, 0.3, 2, 2.6, 3.6, P.glass);
}

// ---------- 机场 ----------
function buildRunway(b, s) {
  b.at(s.x, s.h, s.z, 0);
  b.box(26, 0.5, 210, 0, -0.1, 0, P.run);                           // 跑道
  for (let z = -90; z <= 90; z += 20) b.box(1.6, 0.56, 9, 0, -0.1, z, P.line);
  for (const x of [-9, -5, 5, 9]) for (const z of [-98, 98]) b.box(2, 0.56, 8, x, -0.1, z, P.line);
  b.at(s.x - 34, s.h - 0.3, s.z + 40, Math.PI / 2);                 // 机库（门朝跑道）
  b.box(26, 10, 20, 0, 0, 0, P.wallBlue);
  b.add(new THREE.CylinderGeometry(13, 13, 20, 12, 1, false, 0, Math.PI), P.roofGray, b.xf(0, 10, 0, Math.PI / 2, 0, Math.PI / 2));
  b.box(16, 8, 0.4, 0, 0, 10.1, P.dark);
  b.at(s.x - 34, s.h - 0.3, s.z - 20, 0);                           // 塔台
  b.box(8, 16, 8, 0, 0, 0, P.wallWhite); b.box(10, 4.5, 10, 0, 16, 0, P.glass);
  b.box(11, 0.8, 11, 0, 20.5, 0, P.roofRed); b.cone(3, 3, 0, 21.3, 0, P.roofRed, 4, Math.PI / 4);
  b.box(0.3, 5, 0.3, 0, 24, 0, P.dark); b.ball(0.6, 0, 29.2, 0, P.roofRed);
  b.at(s.x + 22, s.h - 0.3, s.z + 60, 0);                           // 风向袋
  b.cyl(0.2, 0.2, 8, 0, 0, 0, P.white, 6);
  b.add(new THREE.ConeGeometry(0.9, 4, 8), P.roofOrange, b.xf(0, 7.6, 2, 0, Math.PI / 2));
}

// ---------- 海上巡游的帆船 ----------
function buildBoats(scene) {
  const hulls = [P.wallWhite, P.roofRed, P.wallYellow, P.wallBlue];
  const boats = [];
  for (let i = 0; i < 4; i++) {
    const b = new GeoBuilder();
    sailboat(b, 0, 0, 0, hulls[i], BRIGHT[(i * 2) % BRIGHT.length]);
    const mesh = b.mesh(MAT);
    scene.add(mesh);
    boats.push({ mesh, r: 1900 + i * 150, a: i * 1.7 + 0.4, w: 0.011 - i * 0.0015, phase: i * 2.1 });
  }
  return {
    update(t) {
      for (const o of boats) {
        const a = o.a + t * o.w;
        o.mesh.position.set(Math.sin(a) * o.r, Math.sin(t * 1.3 + o.phase) * 0.3, Math.cos(a) * o.r);
        o.mesh.rotation.set(Math.sin(t * 1.1 + o.phase) * 0.04, a + Math.PI / 2, Math.sin(t * 0.9 + o.phase) * 0.06, 'YXZ');
      }
    },
  };
}
