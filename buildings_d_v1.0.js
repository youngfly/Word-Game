/* 云端漫游 v1.0 · 建筑群（外）：古罗马神庙群、中式园林、清真寺 */
'use strict';

// 柱：柱础 + 柱身 + 柱头（y 为柱底）
function stoneColumn(b, x, y, z, r, h, color, cap) {
  b.box(r * 2.6, 0.5, r * 2.6, x, y, z, color);
  b.cyl(r * 0.82, r, h, x, y + 0.5, z, color, 10);
  b.box(r * 2.5, 0.6, r * 2.5, x, y + 0.5 + h, z, cap || color);
}

// 半圆拱券（拱面朝 Z；ry = Math.PI / 2 时拱面朝 X）
function archRing(b, x, y, z, r, tube, color, ry = 0) {
  b.add(new THREE.TorusGeometry(r, tube, 6, 12, Math.PI), color, b.xf(x, y, z, ry));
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
  b.gable(37, 7.5, 60, 0, ty + CH + 4.1, 0, MARBLE);            // 三角楣与屋顶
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
  for (const px of [-12.5, -4.6, 4.6, 12.5]) b.box(4.2, 15, 9, px, 0, 0, MARBLE);
  b.box(31, 3.2, 9.6, 0, 15, 0, MARBLE_D);
  b.box(27, 4.5, 8.6, 0, 18.2, 0, MARBLE);
  b.box(28.5, 0.8, 9.4, 0, 22.7, 0, MARBLE_D);
  for (const [ox, r] of [[-8.55, 2.5], [0, 2.7], [8.55, 2.5]]) archRing(b, ox, 15 - r, 0, r, 0.7, MARBLE_D);
  for (const px of [-14.4, -6.4, 6.4, 14.4]) for (const pz of [-4.8, 4.8]) stoneColumn(b, px, 0, pz, 0.55, 11, MARBLE_D);
  b.box(3, 3, 3, 0, 23.5, 0, MARBLE_D);
  b.ball(1.3, 0, 28, 0, BRONZE, 1, 1.3, 1, 0);                  // 门顶雕像

  // 斗兽场：三层环形看台 + 沙地
  A(62, -42);
  const tube = (r, h, y0, color) => b.add(new THREE.CylinderGeometry(r, r, h, 28, 1, true), color, b.xf(0, y0 + h / 2, 0));
  const tread = (r0, r1, y0, color) => b.add(new THREE.RingGeometry(r0, r1, 28), color, b.xf(0, y0, 0, 0, -Math.PI / 2));
  tube(30, 15, 0, MARBLE); tube(24, 10, 0, MARBLE_D); tube(18, 5, 0, MARBLE);
  tread(24, 30, 15, MARBLE_D); tread(18, 24, 10, MARBLE); tread(0.01, 18, 5, SAND);
  for (let i = 0; i < 28; i++) {                                // 外墙上的拱门
    const a = (i / 28) * 6.283;
    b.box(2.6, 4.4, 0.8, Math.sin(a) * 30.1, 2.2, Math.cos(a) * 30.1, DARK, a);
    b.box(2.6, 3.6, 0.8, Math.sin(a) * 30.1, 8.4, Math.cos(a) * 30.1, DARK, a);
  }

  // 水道桥：一排拱门
  A(-74, 0);
  for (let i = 0; i < 8; i++) {
    const pz = -49 + i * 14;
    b.box(3.2, 16, 3.2, 0, 0, pz, MARBLE_D);
    if (i < 7) archRing(b, 0, 11, pz + 7, 5.4, 1.1, MARBLE, Math.PI / 2);
  }
  b.box(4.6, 2.2, 104, 0, 16, 0, MARBLE);
  b.box(3.2, 0.8, 104, 0, 18.2, 0, P.water);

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
  const WALL = col(0xf5f2ea), PAVE = col(0xdcd6c6), LOTUS = col(0x4f9a4a), PINK = col(0xff8fb1), BAMBOO = col(0x6fae4a), BAMBOO_L = col(0x8fd060);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);

  A(0, 0);
  b.box(150, 0.4, 130, 0, 0, 0, PAVE);

  // 大殿：台基 + 红墙 + 重檐歇山顶
  A(0, -34);
  b.box(42, 1.6, 28, 0, 0, 0, P.stoneL);
  for (let i = 0; i < 4; i++) b.box(9, 0.4, 1.2, 0, i * 0.4, 15.2 + (3 - i) * 1.1, P.stoneL);
  b.box(32, 9, 16, 0, 1.6, 0, RED);
  for (let i = 0; i < 8; i++) b.cyl(0.55, 0.55, 9, -15.4 + i * 4.4, 1.6, 10.6, RED_D, 8);
  b.box(5, 6.5, 0.5, 0, 1.6, 8.1, P.woodD);
  for (const sx of [-10, 10]) b.glowBox(5, 3.5, 0.4, sx, 4, 8.1, P.glass);
  b.add(frustumGeo(42, 26, 30, 12, 4.5), ROOF, b.xf(0, 10.6, 0));          // 下檐
  b.box(26, 2.2, 9, 0, 15.1, 0, RED);
  b.add(frustumGeo(33, 16, 14, 3, 5), ROOF, b.xf(0, 17.3, 0));              // 上檐
  b.box(15, 0.9, 1.2, 0, 22.3, 0, ROOF_D);                                  // 正脊
  for (const sx of [-1, 1]) b.ball(0.8, sx * 7.5, 23.2, 0, P.gold, 1, 1, 1, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                     // 翘角
    b.cone(1.2, 2.6, sx * 20.5, 10.4, sz * 12.5, ROOF, 4);
    b.cone(1.0, 2.2, sx * 16, 17.2, sz * 7.6, ROOF, 4);
  }
  for (const sx of [-1, 1]) b.glowBox(1, 1.4, 1, sx * 6, 8.2, 11.4, col(0xe0452c));   // 红灯笼

  // 六角亭
  A(-48, 26);
  b.cyl(6.5, 7, 1, 0, 0, 0, P.stoneL, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.cyl(0.4, 0.4, 6, Math.sin(a) * 5, 1, Math.cos(a) * 5, RED, 8); }
  b.add(frustumGeo(13, 13, 3, 3, 4), ROOF, b.xf(0, 7, 0));
  b.cone(2.2, 3, 0, 11, 0, ROOF, 6);
  b.ball(0.6, 0, 14.4, 0, P.gold, 1, 1, 1, 0);

  // 长廊
  A(-72, -6);
  b.box(7, 0.6, 62, 0, 0, 0, P.stoneL);
  for (let i = 0; i < 9; i++) for (const px of [-2.6, 2.6]) b.cyl(0.3, 0.3, 4.2, px, 0.6, -28 + i * 7, RED, 6);
  b.gable(6.6, 1.8, 62, 0, 4.8, 0, ROOF);
  for (let i = 0; i < 4; i++) b.glowBox(0.8, 1.1, 0.8, 0, 3.4, -21 + i * 14, col(0xe0452c));

  // 池塘、荷叶与九曲桥
  for (const [px, pz, pr] of [[30, 30, 20], [50, 20, 14], [20, 48, 12]]) {
    A(px, pz);
    b.cyl(pr + 1.6, pr + 1.6, 0.5, 0, 0.1, 0, P.stoneD, 16);
    b.cyl(pr, pr, 0.55, 0, 0.2, 0, P.water, 16);
  }
  for (let i = 0; i < 16; i++) {
    const a = rng() * 6.283, d = rng() * 15;
    A(30 + Math.cos(a) * d, 30 + Math.sin(a) * d);
    b.cyl(1.1, 1.1, 0.12, 0, 0.75, 0, LOTUS, 8);
    if (i % 3 === 0) b.ball(0.45, 0, 1.1, 0, PINK, 1, 0.8, 1, 0);
  }
  A(30, 30);
  const zig = [[-17, 0], [-9, 6], [0, 0], [9, -6], [17, 0]];              // 九曲桥：四段折线
  for (let i = 0; i < zig.length - 1; i++) {
    const [x0, z0] = zig[i], [x1, z1] = zig[i + 1];
    b.box(3, 0.4, Math.hypot(x1 - x0, z1 - z0) + 1.6, (x0 + x1) / 2, 1.0, (z0 + z1) / 2, P.stoneL, Math.atan2(x1 - x0, z1 - z0));
  }
  for (const [x0, z0] of zig) b.cyl(0.45, 0.45, 1.2, x0, 0, z0, P.stoneD, 6);

  // 粉墙与月洞门
  A(0, 64);
  b.box(48, 7, 1.4, 0, 0, 0, WALL);
  b.box(50, 1, 2.6, 0, 7, 0, ROOF);
  b.add(new THREE.CylinderGeometry(4.2, 4.2, 1.7, 20), col(0x2f4a35), b.xf(0, 4.2, 0, 0, Math.PI / 2));   // 门洞
  archRing(b, 0, 4.2, 0, 4.5, 0.7, WALL);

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
    b.cyl(0.16, 0.2, bh, bx, 0, bz, BAMBOO, 5);
    b.ball(1.3, bx, bh + 0.6, bz, BAMBOO_L, 1, 0.7, 1, 0);
  }

  // 垂柳
  const WILLOW = col(0x8fd06a), WILLOW_L = col(0xb4e08a);
  for (const [lx, lz] of [[-20, 20], [58, 44], [10, 62], [-58, 58], [48, -32]]) roundTree(b, s.x + lx, y + 0.4, s.z + lz, 1.5, WILLOW, WILLOW_L);
}

// ---------- 清真寺：穹顶大殿、宣礼塔、庭院回廊、净礼喷泉 ----------
function buildMosque(b, s) {
  const y = s.h - 0.3;
  const WALL = col(0xf7f1e4), WALL_D = col(0xe3d9c4), DOME = col(0x2e9aa8), DOME_L = col(0x4fb8c2);
  const PAVE = col(0xe8dcc4), DARK = col(0x3d4a52), GREEN = col(0x2f7d5b);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);
  const dome = (x, y0, z, r, color) => b.add(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), color, b.xf(x, y0, z));
  const finial = (x, y0, z) => {
    b.cyl(0.12, 0.12, 2.4, x, y0, z, P.gold, 6);
    b.ball(0.5, x, y0 + 1.2, z, P.gold, 1, 1, 1, 0);
    b.ball(0.35, x, y0 + 2.6, z, P.gold, 1, 1, 1, 0);
  };

  // 庭院与净礼喷泉
  A(0, 30);
  b.box(72, 0.4, 58, 0, 0, 0, PAVE);
  b.cyl(6.5, 7, 1.2, 0, 0.4, 0, WALL_D, 8);
  b.cyl(5.6, 5.6, 0.3, 0, 1.5, 0, P.water, 8);
  b.cyl(0.6, 0.8, 3, 0, 1.2, 0, WALL, 8);
  b.ball(0.9, 0, 4.6, 0, DOME_L, 1, 1, 1, 0);

  // 主殿：台基 + 殿身 + 鼓座 + 大穹顶 + 四角小穹顶
  A(0, -22);
  b.box(52, 1.4, 44, 0, 0, 0, WALL_D);
  b.box(46, 16, 38, 0, 1.4, 0, WALL);
  b.box(48, 1.6, 40, 0, 17.4, 0, WALL_D);
  b.cyl(13, 13.5, 4, 0, 19, 0, WALL, 20);
  dome(0, 23, 0, 13, DOME);
  finial(0, 36, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cyl(5, 5, 2.4, sx * 17, 19, sz * 13, WALL, 14);
    dome(sx * 17, 21.4, sz * 13, 5, DOME_L);
    finial(sx * 17, 26.4, sz * 13);
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) b.glowBox(2.4, 5, 0.5, sx * (9 + i * 5.5), 5, 19.1, P.glass);   // 正面窗
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) b.glowBox(0.5, 5, 2.4, sx * 23.1, 5, -12 + i * 8, P.glass);      // 侧面窗

  // 正面伊万门：尖拱门廊
  A(0, -2);
  b.box(18, 22, 6, 0, 1.4, 0, WALL);
  b.box(9, 13, 1, 0, 1.4, 3.2, DARK);
  archRing(b, 0, 14.4, 3.3, 4.5, 0.8, P.gold);
  b.box(18.6, 1, 6.6, 0, 23.4, 0, WALL_D);
  b.cone(3.4, 4.4, 0, 24.4, 0, DOME, 4, Math.PI / 4);
  finial(0, 28.8, 0);

  // 四座宣礼塔
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A(sx * 30, -22 + sz * 24);
    b.box(6, 3, 6, 0, 0, 0, WALL_D);
    b.cyl(2.3, 2.7, 26, 0, 3, 0, WALL, 12);
    b.cyl(3.4, 3.4, 1, 0, 29, 0, WALL_D, 12);
    b.cyl(2.0, 2.3, 9, 0, 30, 0, WALL, 12);
    b.cyl(2.6, 2.6, 0.8, 0, 39, 0, WALL_D, 12);
    b.cone(2.4, 6, 0, 39.8, 0, DOME, 12);
    finial(0, 45.8, 0);
  }

  // 庭院回廊与大门
  for (const sx of [-1, 1]) {
    A(sx * 36, 30);
    for (let i = 0; i < 8; i++) b.box(1.6, 6, 1.6, 0, 0.4, -24.5 + i * 7, WALL);
    b.box(4, 1.2, 58, 0, 6.4, 0, WALL_D);
    for (let i = 0; i < 7; i++) archRing(b, 0, 6.4, -21 + i * 7, 2.7, 0.5, WALL, Math.PI / 2);
  }
  A(0, 59);
  for (let i = 0; i < 10; i++) b.box(1.6, 6, 1.6, -31.5 + i * 7, 0.4, 0, WALL);
  b.box(72, 1.2, 4, 0, 6.4, 0, WALL_D);
  for (let i = 0; i < 9; i++) archRing(b, -28 + i * 7, 6.4, 0, 2.7, 0.5, WALL);
  b.box(12, 12, 5, 0, 0, 0, WALL);
  b.box(5, 8, 1, 0, 0, 2.4, DARK);
  archRing(b, 0, 8, 2.5, 2.5, 0.6, P.gold);
  b.box(12.6, 0.8, 5.6, 0, 12, 0, WALL_D);
  b.cone(4, 3.5, 0, 12.8, 0, DOME, 4, Math.PI / 4);
  finial(0, 16.3, 0);

  // 棕榈与绿植
  const rng = mulberry32(1912);
  for (const [lx, lz] of [[-52, 10], [52, 10], [-52, 52], [52, 52], [-20, 76], [20, 76]]) palmTree(b, s.x + lx, y + 0.3, s.z + lz, rng() * 6.283, 9 + rng() * 3);
  for (const [lx, lz] of [[-44, -44], [44, -44]]) roundTree(b, s.x + lx, y + 0.3, s.z + lz, 1.4, GREEN, col(0x4a9a6c));
}
