/* 云端漫游 v1.0 · 建筑群（补充）：日本园林、沙漠、火山岛、湖上游船 */
'use strict';

// 四棱台（上下底都是矩形）：日式屋顶、石垣、方尖碑都用它
function frustumGeo(wb, db, wt, dt, h) {
  const xb = wb / 2, zb = db / 2, xt = wt / 2, zt = dt / 2;
  const A = [-xb, 0, -zb], B = [xb, 0, -zb], C = [xb, 0, zb], D = [-xb, 0, zb];
  const E = [-xt, h, -zt], F = [xt, h, -zt], G = [xt, h, zt], K = [-xt, h, zt];
  const tris = [A, B, F, A, F, E, B, C, G, B, G, F, C, D, K, C, K, G, D, A, E, D, E, K, E, F, G, E, G, K];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

// ---------- 日本园区 ----------
// 鸟居：朱红立柱 + 笠木 + 贯
function torii(b, x, y, z, ry, w, h) {
  b.at(x, y, z, ry);
  const R = col(0xe0452c), K = col(0x2a2a30);
  for (const sx of [-1, 1]) {
    b.cyl(w * 0.065, w * 0.08, h, (sx * w) / 2, 0, 0, R, 8);
    b.cyl(w * 0.11, w * 0.12, h * 0.06, (sx * w) / 2, 0, 0, K, 8);
  }
  b.box(w * 1.34, h * 0.09, w * 0.14, 0, h * 0.94, 0, R);
  b.box(w * 1.44, h * 0.045, w * 0.17, 0, h * 1.03, 0, K);
  b.box(w * 1.16, h * 0.07, w * 0.09, 0, h * 0.74, 0, R);
  b.box(w * 0.09, h * 0.2, w * 0.06, 0, h * 0.76, 0, R);
}

// 石灯笼
function stoneLantern(b, x, y, z) {
  b.at(x, y, z, 0);
  b.box(1.6, 0.4, 1.6, 0, 0, 0, P.stoneD);
  b.box(0.55, 2.0, 0.55, 0, 0.4, 0, P.stoneD);
  b.box(1.6, 0.35, 1.6, 0, 2.4, 0, P.stone);
  b.glowBox(1.1, 1.0, 1.1, 0, 2.75, 0, P.lamp);
  b.cone(1.3, 0.8, 0, 3.75, 0, P.stoneD, 4, Math.PI / 4);
  b.ball(0.26, 0, 4.65, 0, P.stoneD);
}

// 樱花 / 红枫：同一造型，换叶色
function blossomTree(b, x, y, z, ry, s, leaf, leafL) {
  b.at(x, y, z, ry);
  b.cyl(0.35 * s, 0.5 * s, 3.4 * s, 0, 0, 0, P.woodD, 6);
  b.ball(2.9 * s, 0, 5.0 * s, 0, leaf, 1.1, 0.85, 1.1);
  b.ball(2.0 * s, 1.7 * s, 6.1 * s, 0.5 * s, leafL, 1, 1, 1, 0);
  b.ball(1.8 * s, -1.5 * s, 5.8 * s, -0.7 * s, leaf, 1, 1, 1, 0);
}

// 拱桥（沿局部 X 方向）
function archBridge(b, x, y, z, ry, len, w, rise, color) {
  b.at(x, y, z, ry);
  const n = 10, seg = len / n;
  for (let i = 0; i < n; i++) {
    const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, um = (u0 + u1) / 2;
    const h0 = rise * (1 - u0 * u0), h1 = rise * (1 - u1 * u1);
    const ang = Math.atan2(h1 - h0, seg), L = Math.hypot(seg, h1 - h0);
    b.add(new THREE.BoxGeometry(L + 0.25, 0.6, w), color, b.xf((um * len) / 2, (h0 + h1) / 2 + 0.3, 0, 0, 0, ang));
    for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(L + 0.25, 0.95, 0.35), color, b.xf((um * len) / 2, (h0 + h1) / 2 + 1.05, sz * (w / 2 - 0.2), 0, 0, ang));
  }
  for (const sx of [-0.55, 0.55]) b.box(0.9, rise * 0.45 + 1, w, (sx * len) / 2, 0, 0, P.woodD);
}

// 天守阁：石垣 + 三重白墙 + 灰蓝色屋顶 + 顶层金鯱
function tenshu(b, x, y, z, ry) {
  b.at(x, y, z, ry);
  const WALL = col(0xfbf7ee), WALL_D = col(0xe4dccb), ROOF = col(0x4d5a66), ROOF_D = col(0x3b4650), STONE = col(0x9c988f), STONE_D = col(0x807c75);
  b.add(frustumGeo(52, 46, 42, 36, 9), STONE, b.xf(0, 0, 0));               // 石垣
  b.box(42.6, 0.7, 36.6, 0, 9, 0, STONE_D);
  b.box(9, 5.6, 3, 0, 9.7, 17.2, WALL);                                     // 入口
  b.box(3.6, 4.2, 0.4, 0, 9.7, 18.8, P.dark);
  b.gable(11, 2.6, 4.4, 0, 15.3, 17.2, ROOF_D);
  const tiers = [[32, 8, 27], [25, 7, 21], [19, 6.5, 16]];
  let yy = 9.7;
  for (const [w, h, d] of tiers) {
    b.box(w, h, d, 0, yy, 0, WALL);
    b.box(w + 0.5, 0.9, d + 0.5, 0, yy + h - 0.9, 0, WALL_D);
    b.add(frustumGeo(w + 12, d + 12, w + 1.2, d + 1.2, 4.2), ROOF, b.xf(0, yy + h, 0));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      // 屋檐四角起翘
      b.add(new THREE.ConeGeometry(1.0, 4.4, 4), ROOF_D, b.xf((sx * (w + 12)) / 2, yy + h + 1.3, (sz * (d + 12)) / 2, Math.atan2(sx, sz), Math.PI / 2 - 0.45, 0));
    }
    b.gable(w * 0.45, 3.8, 2.2, 0, yy + h + 2.0, (d + 12) / 2 - 2.4, WALL_D);     // 千鸟破风
    b.gable(w * 0.45, 3.8, 2.2, 0, yy + h + 2.0, -(d + 12) / 2 + 2.4, WALL_D);
    for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) b.box(0.5, h * 0.34, w * 0.16, sx * (w / 2 + 0.05), yy + h * 0.3, k * d * 0.27, P.dark);
    for (let k = -1; k <= 1; k++) b.box(w * 0.16, h * 0.34, 0.5, k * w * 0.27, yy + h * 0.3, d / 2 + 0.05, P.dark);
    yy += h + 4.2;
  }
  b.box(13, 6, 11, 0, yy, 0, WALL);                                         // 顶层
  b.box(14.4, 1.2, 12.4, 0, yy + 2.4, 0, WALL_D);
  for (const sx of [-1, 1]) b.box(0.5, 2, 3.2, sx * 6.55, yy + 3.6, 0, P.dark);
  b.box(4.4, 2, 0.5, 0, yy + 3.6, 5.55, P.dark);
  b.add(frustumGeo(26, 23, 5, 3, 7.5), ROOF, b.xf(0, yy + 6, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.add(new THREE.ConeGeometry(1.0, 4.4, 4), ROOF_D, b.xf(sx * 13, yy + 7.3, sz * 11.5, Math.atan2(sx, sz), Math.PI / 2 - 0.45, 0));
  }
  b.gable(7.4, 4, 2.2, 0, yy + 8, 9.4, WALL_D);
  b.gable(7.4, 4, 2.2, 0, yy + 8, -9.4, WALL_D);
  b.box(7.4, 1.1, 1.3, 0, yy + 13.2, 0, ROOF_D);                             // 正脊
  for (const sx of [-1, 1]) b.add(new THREE.ConeGeometry(0.95, 3.4, 5), P.gold, b.xf(sx * 3.2, yy + 15.4, 0, 0, 0, -sx * 0.45));   // 金鯱
}

function buildJapan(b, s) {
  const y = s.h - 0.3;
  const rng = mulberry32(1615);
  const SAKURA = col(0xffb7c8), SAKURA_L = col(0xffd6e0), MAPLE = col(0xd9482b), MAPLE_L = col(0xf07a3c);
  const BAMBOO = col(0x6fae4a), BAMBOO_L = col(0x9bd060), VERMILION = col(0xe0452c), THATCH = col(0x9a7b4f);
  const FENCE = col(0xd9c08a), GRAVEL = col(0xf3f0e8), ROOF = col(0x4d5a66);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);

  // 天守阁
  tenshu(b, s.x, y, s.z - 42, 0);

  // 参道：一排朱红鸟居通向天守
  A(0, 46);
  b.box(8, 0.3, 132, 0, 0.05, 0, P.pave);
  torii(b, s.x, y, s.z + 108, 0, 21, 18);
  for (let i = 0; i < 7; i++) torii(b, s.x, y, s.z + 96 - i * 12, 0, 9.5, 8.6);
  for (const lz of [100, 62, 20, -10]) for (const sx of [-11, 11]) stoneLantern(b, s.x + sx, y, s.z + lz);

  // 池塘（三个圆叠成不规则水面）与朱红拱桥
  for (const [px, pz, pr] of [[-56, 40, 22], [-38, 54, 15], [-72, 54, 14]]) {
    A(px, pz);
    b.cyl(pr + 1.8, pr + 1.8, 0.5, 0, 0.1, 0, P.stoneD, 18);
    b.cyl(pr, pr, 0.55, 0, 0.2, 0, P.water, 18);
  }
  archBridge(b, s.x - 56, y + 0.4, s.z + 40, 0, 46, 4.6, 4.6, VERMILION);
  for (const [lx, lz] of [[-30, 20], [-84, 28], [-52, 76], [-22, 66]]) stoneLantern(b, s.x + lx, y, s.z + lz);

  // 茶屋
  A(-86, -4, 0.6);
  b.box(14, 0.6, 11, 0, 0, 0, P.woodD);
  b.box(11, 5, 8, 0, 0.6, 0, P.wallWood);
  b.add(frustumGeo(16, 13, 7, 3, 4.4), THATCH, b.xf(0, 5.6, 0));
  b.box(3.6, 3.6, 0.3, 0, 1.2, 4.05, P.wallCream);
  for (const sx of [-1, 1]) b.box(2.1, 2.8, 0.3, sx * 3.5, 1.6, 4.05, P.wallCream);

  // 枯山水：白砂 + 岩石 + 苔藓
  A(62, 46);
  b.box(38, 0.25, 30, 0, 0.1, 0, GRAVEL);
  for (const [rx, rz, rr] of [[-10, -5, 3.4], [-3, 4, 2.3], [7, -6, 3.0], [12, 6, 2.0], [0, -10, 1.7]]) {
    b.ball(rr, rx, rr * 0.35, rz, P.stoneD, 1.2, 0.75, 1, 0);
    b.ball(rr * 0.9, rx, 0.12, rz, col(0x5fae4a), 1.7, 0.22, 1.7, 0);
  }

  // 稻荷小社
  A(64, -10, -0.5);
  b.box(7.4, 0.8, 7.4, 0, 0, 0, P.stoneD);
  b.box(4.4, 3.6, 4.4, 0, 0.8, 0, P.wallRed);
  b.gable(6.6, 2.6, 6.6, 0, 4.4, 0, ROOF);
  b.box(1.6, 2.4, 0.3, 0, 0.8, 2.25, P.dark);
  torii(b, s.x + 64 + Math.sin(-0.5) * 9, y, s.z - 10 + Math.cos(-0.5) * 9, -0.5, 5, 4.6);

  // 樱花与红枫
  const trees = [[-30, 72, 1.2], [30, 74, 1.1], [-42, 8, 1.0], [42, 6, 1.15], [72, 12, 1.0], [-96, 62, 1.1], [96, 62, 1.0],
    [-20, 22, 0.9], [22, 24, 0.95], [-98, -22, 1.1], [90, -34, 1.2], [-58, 82, 1.0], [56, 84, 1.05], [-60, -40, 1.1], [52, -62, 1.0], [-50, -76, 1.05], [24, -84, 1.1]];
  trees.forEach(([tx, tz, sc], i) => {
    if (i % 3 === 2) blossomTree(b, s.x + tx, y, s.z + tz, rng() * 6.283, sc * 1.1, MAPLE, MAPLE_L);
    else blossomTree(b, s.x + tx, y, s.z + tz, rng() * 6.283, sc, SAKURA, SAKURA_L);
  });

  // 竹林
  for (let i = 0; i < 28; i++) {
    const a = rng() * 6.283, d = rng() * 20;
    const bx = s.x + 90 + Math.sin(a) * d * 0.9, bz = s.z - 32 + Math.cos(a) * d, hh = 8 + rng() * 5;
    b.at(bx, y, bz, rng() * 6.283);
    b.cyl(0.22, 0.28, hh, 0, 0, 0, BAMBOO, 5);
    b.ball(1.5, 0.4, hh, 0.2, BAMBOO_L, 1.3, 0.7, 1.3, 0);
    b.ball(1.1, -0.6, hh * 0.72, 0.3, BAMBOO, 1.2, 0.6, 1.2, 0);
  }

  // 竹篱：沿园区边缘围一圈，南侧留出鸟居入口
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.2) continue;
    b.at(s.x + Math.sin(a) * 112, y, s.z + Math.cos(a) * 112, a);
    b.box(17.8, 2.1, 0.5, 0, 0, 0, FENCE);
    b.box(0.7, 2.6, 0.7, 8.6, 0, 0, P.wood);
  }
}

// ---------- 沙漠 ----------
function pyramid(b, x, y, z, base, h, color, cap) {
  const r = base / Math.SQRT2;
  b.at(x, y, z, 0);
  b.add(new THREE.ConeGeometry(r, h, 4), color, b.xf(0, h / 2, 0, Math.PI / 4));
  if (cap) b.add(new THREE.ConeGeometry(r * 0.21, h * 0.17, 4), cap, b.xf(0, h - h * 0.085 + 0.3, 0, Math.PI / 4));
}

// 狮身人面像：面朝局部 +Z
function sphinx(b, x, y, z, ry) {
  const S = col(0xe2bf80), SD = col(0xc9a262), BLUE = col(0x2f5fa8), GOLD = P.gold;
  b.at(x, y, z, ry);
  b.box(13, 2.2, 36, 0, 0, -3, SD);                                    // 基座
  b.box(10, 8, 28, 0, 2.2, -7, S);                                     // 躯干
  b.box(10.6, 2.4, 28.6, 0, 9.2, -7, SD);                              // 背部
  for (const sx of [-3.6, 3.6]) b.box(3, 3.2, 18, sx, 2.2, 13, S);     // 前爪
  b.box(7.4, 8.6, 7, 0, 10.2, 6.5, S);                                 // 头
  b.box(10.8, 9.6, 5.2, 0, 9.4, 3.4, GOLD);                            // 头巾
  for (let i = 0; i < 4; i++) b.box(11, 1.2, 5.4, 0, 9.4 + i * 2.4, 3.4, i % 2 ? BLUE : GOLD);
  b.box(9.4, 2.6, 8.2, 0, 17.6, 6.2, GOLD);
  b.box(9.6, 1.0, 8.4, 0, 15.6, 6.2, BLUE);
  for (const sx of [-1.9, 1.9]) b.box(1.5, 0.8, 0.4, sx, 14.4, 10.05, P.dark);   // 眼睛
  b.box(1.1, 1.9, 0.6, 0, 12.2, 10.1, SD);                             // 鼻子
  b.box(3.4, 0.6, 0.4, 0, 11.1, 10.05, SD);                            // 嘴
}

function camel(b, x, y, z, ry) {
  const C = col(0xc9a06a), CD = col(0xa9814f);
  b.at(x, y, z, ry);
  b.box(1.5, 1.6, 4.2, 0, 2.6, 0, C);
  b.ball(1.0, 0, 4.4, -0.4, CD, 0.9, 1, 1, 0);
  b.box(0.7, 2.6, 0.8, 0, 3.4, 2.2, C);
  b.box(0.8, 0.8, 1.7, 0, 5.6, 2.9, C);
  for (const [lx, lz] of [[-0.5, 1.5], [0.5, 1.5], [-0.5, -1.5], [0.5, -1.5]]) b.box(0.4, 2.6, 0.4, lx, 0, lz, CD);
}

function buildDesert(b, s) {
  const y = s.h - 0.5;
  const rng = mulberry32(3141);
  const SAND = col(0xe6c583), SAND_D = col(0xd2ab66), GOLD = col(0xf2c14e), STONE_L = col(0xe8d3a6);

  // 三大金字塔
  pyramid(b, s.x - 30, y, s.z - 45, 118, 74, SAND, GOLD);
  pyramid(b, s.x + 80, y, s.z - 72, 76, 48, SAND_D, GOLD);
  pyramid(b, s.x + 64, y, s.z + 4, 46, 29, SAND, null);
  // 狮身人面像
  sphinx(b, s.x - 6, y, s.z + 64, 0.5);
  // 方尖碑
  for (const [ox, oz] of [[-56, 84], [40, 92]]) {
    b.at(s.x + ox, y, s.z + oz, 0);
    b.box(4.6, 1.4, 4.6, 0, 0, 0, P.stoneD);
    b.add(frustumGeo(3.3, 3.3, 2.0, 2.0, 26), STONE_L, b.xf(0, 1.4, 0));
    b.add(new THREE.ConeGeometry(1.5, 3.6, 4), GOLD, b.xf(0, 29.2, 0, Math.PI / 4));
  }
  // 绿洲：水塘 + 椰子树
  const ox = s.x - 114, oz = s.z + 46;
  b.at(ox, y, oz, 0);
  b.cyl(16, 16, 0.5, 0, 0.1, 0, SAND_D, 16);
  b.cyl(13.5, 13.5, 0.55, 0, 0.2, 0, P.water, 16);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + 0.3, r = 17 + rng() * 7;
    palmTree(b, ox + Math.sin(a) * r, y, oz + Math.cos(a) * r, rng() * 6.283, 7 + rng() * 3.5);
  }
  // 骆驼商队
  for (const [cx, cz, ry] of [[-30, 100, 1.2], [-42, 108, 1.3], [-54, 116, 1.25], [24, 62, -0.4]]) camel(b, s.x + cx, y, s.z + cz, ry);
  // 帐篷
  for (const [tx, tz, c] of [[98, 62, col(0xd94f3d)], [112, 48, col(0x3f73bd)], [104, 78, col(0xf28c3e)]]) {
    b.at(s.x + tx, y, s.z + tz, 0);
    b.cone(6, 5.4, 0, 0, 0, c, 8);
    b.box(2, 2.6, 0.4, 0, 0, 5.2, P.dark);
  }
  // 沙丘：压扁的沙色椭球，分布在沙漠边缘
  for (let i = 0; i < 24; i++) {
    const a = rng() * 6.283, d = 150 + rng() * 130, r = 14 + rng() * 18;
    const dx = s.x + Math.sin(a) * d, dz = s.z + Math.cos(a) * d, h = getHeight(dx, dz);
    if (h < 2) continue;
    b.at(dx, h - r * 0.1, dz, rng() * 6.283);
    b.ball(r, 0, 0, 0, i % 2 ? SAND : SAND_D, 2.3, 0.26, 1.3, 1);
  }
}

// ---------- 火山岛上的海岛村落：椰子树、小木屋、码头、礁石 ----------
function buildIsland(b) {
  const V = VOLCANO, rng = mulberry32(808);
  for (let i = 0; i < 24; i++) {                                       // 椰子树
    const a = rng() * 6.283, r = V.r + 12 + rng() * 80;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > 2.5 && h < 14) palmTree(b, x, h - 0.3, z, rng() * 6.283, 7 + rng() * 3.5);
  }
  for (let i = 0; i < 6; i++) {                                        // 小木屋
    const a = 2.2 + i * 0.28, r = V.r + 50 + (i % 2) * 14;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > 2.5) house(b, x, z, 7 + rng() * 2, 6.5 + rng() * 2, 4.2 + rng() * 1.2, 3 + rng() * 1.2, P.wallWood, [P.roofRed, P.roofTeal, P.roofBrown][i % 3], a + Math.PI);
  }
  // 码头：朝主岛方向伸进海里
  const d0 = Math.atan2(-V.x, -V.z), dx = Math.sin(d0), dz = Math.cos(d0);
  let t = V.r;
  while (getHeight(V.x + dx * t, V.z + dz * t) > 0.6 && t < V.isle + 80) t += 2;
  b.at(V.x + dx * t, 0, V.z + dz * t, d0);
  b.box(5, 0.5, 40, 0, 1.6, 14, P.wood);
  for (let k = 0; k < 4; k++) for (const sx of [-2.2, 2.2]) b.cyl(0.35, 0.35, 8, sx, -6, -2 + k * 11, P.woodD, 6);
  for (let i = 0; i < 14; i++) {                                       // 岸边礁石
    const a = rng() * 6.283, r = V.isle * 0.78 + rng() * 30;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > -1 && h < 4) { b.at(x, h - 0.5, z, 0); b.ball(2 + rng() * 2.5, 0, 0.8, 0, P.stoneD, 1.3, 0.8, 1.1, 0); }
  }
}

// ---------- 火山岛：熔岩湖 + 可喷发的熔岩弹与烟柱 ----------
function buildVolcano(b, scene) {
  const V = VOLCANO, cx = V.x, cz = V.z, cy = V.floor + 10;
  const rng = mulberry32(4242);
  b.at(0, 0, 0, 0);
  for (let i = 0; i < 18; i++) {                                       // 火山口沿的岩石
    const a = (i / 18) * 6.283 + rng() * 0.2, r = V.cr + 6 + rng() * 10, rr = 5 + rng() * 5;
    const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    b.ball(rr, x, getHeight(x, z) + rr * 0.2, z, i % 2 ? col(0x4a4244) : col(0x383236), 1.2, 0.9, 1.2, 0);
  }
  // 熔岩湖（自发光，喷发时会变大变亮）
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(38, 20).rotateX(-Math.PI / 2), poolMat);
  pool.position.set(cx, cy, cz);
  scene.add(pool);

  const NL = 90, NS = 70;
  const lava = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xff4a00, emissiveIntensity: 0.55, flatShading: true }), NL);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.88, depthWrite: false }), NS);
  lava.frustumCulled = smoke.frustumCulled = false;
  const d = new THREE.Object3D(), c = new THREE.Color();
  const LP = [], SP = [];
  for (let i = 0; i < NL; i++) {
    LP.push({ x: 0, y: -500, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size: 1 });
    lava.setColorAt(i, c.setHSL(0.02 + rng() * 0.08, 1, 0.48 + rng() * 0.2));
  }
  for (let i = 0; i < NS; i++) {
    SP.push({ x: 0, y: -500, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1 });
    smoke.setColorAt(i, c.setScalar(0.7));
  }
  scene.add(lava, smoke);

  let phase = 'idle', timer = 0, cool = 25, accL = 0, accS = 0, li = 0, si = 0;
  const DUR = 11;          // 一次喷发持续多久
  const INTERVAL = 45;     // 每隔多少秒自动喷发一次
  function spawnLava(k) {
    const p = LP[li]; li = (li + 1) % NL;
    const a = rng() * 6.283, r = rng() * 16, sp = (10 + rng() * 40) * k;
    p.x = cx + Math.sin(a) * r; p.z = cz + Math.cos(a) * r; p.y = cy + 1;
    p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; p.vy = (95 + rng() * 95) * (0.4 + 0.6 * k);
    p.life = 7; p.size = 2.2 + rng() * 3;
  }
  function spawnSmoke(k) {
    const p = SP[si], idx = si; si = (si + 1) % NS;
    const a = rng() * 6.283, r = rng() * (k ? 26 : 12), sp = k ? 8 + rng() * 16 : 2 + rng() * 3;
    p.x = cx + Math.sin(a) * r; p.z = cz + Math.cos(a) * r; p.y = cy + 3;
    p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; p.vy = k ? 42 + rng() * 34 : 13 + rng() * 8;
    p.max = p.life = k ? 7 + rng() * 3 : 6 + rng() * 3;
    p.size = k ? 13 + rng() * 12 : 5 + rng() * 5;
    smoke.setColorAt(idx, k ? c.setScalar(0.16 + rng() * 0.16) : c.setScalar(0.62 + rng() * 0.2));
    smoke.instanceColor.needsUpdate = true;
  }

  return {
    // 按键触发；返回给界面显示的提示
    trigger() {
      if (phase === 'erupt') return '火山正在喷发';
      phase = 'erupt'; timer = DUR; cool = INTERVAL;
      return '火山喷发了！';
    },
    // 每隔 INTERVAL 秒自动喷发一次；返回提示文字（没有则为空）
    update(t, dt) {
      let ev = '';
      if (phase === 'idle') {
        cool -= dt;
        if (cool <= 0) { phase = 'erupt'; timer = DUR; cool = INTERVAL; ev = '火山喷发了！'; }
      } else {
        timer -= dt;
        if (timer <= 0) { phase = 'idle'; ev = '火山渐渐平静下来'; }
      }
      const hot = phase === 'erupt';
      const k = hot ? clamp(Math.min((DUR - timer) / 1.5, timer / 1.5), 0, 1) : 0;
      accL += dt * 30 * k;
      while (accL >= 1) { accL -= 1; spawnLava(k); }
      accS += dt * (hot ? 3 + 8 * k : 1.5);
      while (accS >= 1) { accS -= 1; spawnSmoke(hot ? 1 : 0); }
      for (let i = 0; i < NL; i++) {
        const p = LP[i];
        if (p.life > 0) {
          p.life -= dt; p.vy -= 70 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.vy < 0 && p.y < getHeight(p.x, p.z)) p.life = 0;
        }
        d.position.set(p.x, p.y, p.z);
        d.scale.setScalar(p.life > 0 ? p.size : 0);
        d.updateMatrix();
        lava.setMatrixAt(i, d.matrix);
      }
      lava.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NS; i++) {
        const p = SP[i];
        let sc = 0;
        if (p.life > 0) {
          p.life -= dt;
          const age = 1 - p.life / p.max;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.vx *= 1 - dt * 0.25; p.vz *= 1 - dt * 0.25;
          sc = p.size * (0.35 + 0.95 * age) * (age > 0.72 ? (1 - age) / 0.28 : 1);
        }
        d.position.set(p.x, p.y, p.z);
        d.scale.setScalar(sc);
        d.updateMatrix();
        smoke.setMatrixAt(i, d.matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;
      pool.scale.setScalar(1 + 0.06 * Math.sin(t * 2.6) + 0.3 * k);
      poolMat.color.setHSL(0.05 + 0.03 * k, 1, 0.5 + 0.12 * k);
      return ev;
    },
  };
}

// ---------- 镜湖上的游船：绕湖巡航 ----------
function buildLakeBoat(scene) {
  const b = new GeoBuilder().at(0, 0, 0);
  const HULL = col(0xfdfbf6), TRIM = col(0xe0452c), CABIN = col(0xfff3d6), WIN = col(0x7fc8ee);
  b.box(7.4, 2.8, 24, 0, -0.9, 0, HULL);                                         // 船身
  b.add(new THREE.ConeGeometry(5.25, 7, 4).rotateY(Math.PI / 4), HULL, b.xf(0, 0.3, 15.5, 0, Math.PI / 2, 0, 1, 1, 0.5));   // 船头
  b.box(7.8, 0.5, 24.4, 0, 1.9, 0, TRIM);                                        // 船舷
  b.box(5.6, 3.6, 15, 0, 2.4, -1.5, CABIN);                                      // 客舱
  for (let k = -2; k <= 2; k++) for (const sx of [-1, 1]) b.box(0.3, 1.7, 2.1, sx * 2.85, 3.3, -1.5 + k * 2.8, WIN);
  b.box(4.6, 1.7, 0.3, 0, 3.3, 6.05, WIN);
  b.box(6.6, 0.5, 16.4, 0, 6.0, -1.5, P.roofTeal);                               // 舱顶
  b.cyl(1.0, 1.15, 3.8, 0, 6.5, -4, TRIM, 8);                                    // 烟囱
  b.cyl(1.2, 1.2, 0.6, 0, 9.7, -4, P.dark, 8);
  b.cyl(0.14, 0.14, 5, 0, 6.5, 3, P.dark, 6);                                    // 桅杆
  b.tri([0, 11.4, 3], [0, 9.4, 3], [3.2, 10.4, 3], col(0xffc93c));
  b.box(1.4, 0.9, 1.4, 0, 2.4, 11.5, P.woodL);
  const mesh = b.mesh(MAT);
  scene.add(mesh);
  const l = LAKES[0], R = 96;
  return {
    update(t) {
      const a = t * 0.075 + 1.2;
      mesh.position.set(l.x + Math.sin(a) * R, l.level + 0.35 + Math.sin(t * 1.3) * 0.22, l.z + Math.cos(a) * R);   // 漂在镜湖自己的湖面上
      mesh.rotation.set(Math.sin(t * 1.1) * 0.03, a + Math.PI / 2, Math.sin(t * 0.9) * 0.05, 'YXZ');
    },
  };
}
