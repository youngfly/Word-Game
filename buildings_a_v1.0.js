/* 云端漫游 v1.0 · 建筑群（上）：城堡、小镇、村庄、湖畔小屋、寺庙 */
'use strict';

function flag(b, x, y, z, color) {
  b.cyl(0.2, 0.2, 7, x, y, z, P.dark, 6);
  b.tri([x, y + 7, z], [x, y + 5.1, z], [x + 3.6, y + 6.05, z], color);
}

// 小屋：墙体 + 屋顶 + 门窗烟囱，门朝局部 +Z。每栋的屋顶样式、层数、门窗配色都随机，所以不会长得都一样
const houseRng = mulberry32(2024);
function house(b, x, z, w, d, h, rh, wall, roof, ry) {
  const r = houseRng;
  b.at(x, getHeight(x, z) - 0.4, z, ry);
  const two = h > 6.5 && r() < 0.35;                    // 约三分之一加高成两层
  const hh = two ? h * 1.5 : h, top = hh + 0.5;
  b.box(w + 0.6, 0.7, d + 0.6, 0, 0, 0, P.stoneD);        // 石头墙基
  b.box(w, hh, d, 0, 0.5, 0, wall);
  // 屋顶：人字（屋脊沿 Z / 沿 X）、四坡、带老虎窗、截顶四坡
  const style = Math.floor(r() * 5);
  if (style === 0) b.gable(w + 1.3, rh, d + 1.3, 0, top, 0, roof);
  else if (style === 1) b.gable(d + 1.3, rh, w + 1.3, 0, top, 0, roof, Math.PI / 2);
  else if (style === 2) b.add(frustumGeo(w + 1.5, d + 1.5, w * 0.3, d * 0.15, rh), roof, b.xf(0, top, 0));
  else if (style === 3) {
    b.gable(w + 1.3, rh, d + 1.3, 0, top, 0, roof);
    b.gable(w * 0.5, rh * 0.55, d * 0.5, w * 0.2, top + rh * 0.3, 0, roof);
  } else {
    b.add(frustumGeo(w + 1.5, d + 1.5, w * 0.55, d * 0.55, rh * 0.75), roof, b.xf(0, top, 0));
    b.box(w * 0.5, rh * 0.3, d * 0.5, 0, top + rh * 0.75, 0, roof);
  }
  if (r() < 0.75) b.box(1.0, rh * 0.9 + 1, 1.0, (r() < 0.5 ? -1 : 1) * w * 0.26, top + rh * 0.2, -d * 0.18, P.stoneD);   // 烟囱
  // 门（颜色随机），有时带彩色雨棚
  const trim = [P.woodD, P.roofRed, P.roofBlue, P.roofGreen, P.wood][Math.floor(r() * 5)];
  b.box(1.6, 2.8, 0.3, 0, 0.5, d / 2 + 0.05, trim);
  if (r() < 0.5) b.add(new THREE.BoxGeometry(3.0, 0.2, 1.5), BRIGHT[Math.floor(r() * BRIGHT.length)], b.xf(0, 3.7, d / 2 + 0.65, 0, 0.35, 0));
  // 窗：正面两扇（配花箱或百叶），侧面各一扇
  const win = r() < 0.5 ? P.glass : col(0x9adcf5), ww = 1.2 + r() * 0.5, wy = 0.5 + hh * 0.42;
  for (const sx of [-1, 1]) {
    const wx = sx * w * 0.3;
    b.glowBox(ww, 1.4, 0.3, wx, wy, d / 2 + 0.05, win);
    if (r() < 0.45) {                                     // 窗台花箱
      b.box(ww + 0.5, 0.3, 0.5, wx, wy - 0.3, d / 2 + 0.25, P.woodL);
      b.box(ww + 0.3, 0.35, 0.4, wx, wy, d / 2 + 0.25, col(0x5fae4a));
      b.ball(0.22, wx - 0.3, wy + 0.4, d / 2 + 0.25, col(0xff5f7a), 1, 1, 1, 0);
      b.ball(0.22, wx + 0.3, wy + 0.4, d / 2 + 0.25, col(0xffd23f), 1, 1, 1, 0);
    } else if (r() < 0.5) {                               // 百叶窗
      for (const s2 of [-1, 1]) b.box(0.35, 1.5, 0.12, wx + s2 * (ww / 2 + 0.25), wy, d / 2 + 0.1, trim);
    }
    b.glowBox(0.3, 1.3, 1.3, sx * (w / 2 + 0.05), 0.5 + hh * 0.45, (r() - 0.5) * d * 0.4, win);
  }
  if (two) {                                              // 二层正面窗 + 小阳台
    b.glowBox(1.4, 1.4, 0.3, 0, 0.5 + hh * 0.74, d / 2 + 0.05, win);
    b.box(3.2, 0.25, 1.3, 0, 0.5 + hh * 0.5, d / 2 + 0.6, P.woodD);
    for (const sx of [-1, 1]) b.box(0.2, 0.9, 1.3, sx * 1.5, 0.75 + hh * 0.5, d / 2 + 0.6, P.woodL);
    b.box(3.2, 0.2, 0.15, 0, 1.55 + hh * 0.5, d / 2 + 1.2, P.woodL);
  }
  if (r() < 0.3) {                                        // 侧边的小棚子
    const sx = r() < 0.5 ? -1 : 1;
    b.box(2.6, 2.4, d * 0.55, sx * (w / 2 + 1.3), 0.5, -d * 0.1, P.wallWood);
    b.add(new THREE.BoxGeometry(3.0, 0.2, d * 0.65), P.roofBrown, b.xf(sx * (w / 2 + 1.3), 3.1, -d * 0.1, 0, 0, -sx * 0.25));
  }
}

// 圆冠小树（行道树、庭院树）
function roundTree(b, x, y, z, s, leaf, leafL) {
  b.at(x, y - 0.3, z, 0);
  b.cyl(0.45 * s, 0.6 * s, 3.2 * s, 0, 0, 0, P.trunk, 5);
  b.ball(2.9 * s, 0, 5.4 * s, 0, leaf, 1, 0.9, 1);
  b.ball(2.0 * s, 1.5 * s, 6.9 * s, 0.5 * s, leafL, 1, 1, 1, 0);
  b.ball(1.8 * s, -1.4 * s, 6.5 * s, -0.7 * s, leaf, 1, 1, 1, 0);
}

// 路灯（夜里会亮）
function streetLamp(b, x, y, z) {
  b.at(x, y - 0.2, z, 0);
  b.cyl(0.24, 0.32, 0.5, 0, 0, 0, P.dark, 6);
  b.cyl(0.12, 0.14, 5.2, 0, 0.5, 0, P.dark, 6);
  b.box(0.95, 0.2, 0.95, 0, 5.7, 0, P.dark);
  b.glowBox(0.8, 0.9, 0.8, 0, 5.9, 0, P.lamp);
  b.cone(0.8, 0.5, 0, 6.8, 0, P.dark, 4, Math.PI / 4);
}

function bench(b, x, y, z, ry) {
  b.at(x, y - 0.1, z, ry);
  b.box(2.6, 0.2, 0.8, 0, 0.7, 0, P.woodL);
  b.box(2.6, 0.9, 0.15, 0, 0.9, -0.4, P.woodL);
  for (const sx of [-1, 1]) b.box(0.2, 0.7, 0.7, sx * 1.1, 0, 0, P.dark);
}

// ---------- 城堡（新天鹅堡风格：白色城墙、蓝色尖顶、高塔与陡坡屋顶） ----------
function buildCastle(b, s) {
  const y = s.h - 0.3, fy = y + 1.6;
  const WALL = col(0xf3eee3), WALL_D = col(0xd9d2c2), ROOF = col(0x3c5a86), ROOF_D = col(0x2f4a73);
  const BRICK = col(0xb9553f), WIN = col(0x34425a), ROCK = col(0x9b958c), ROCK_D = col(0x7f7a73), FLAG = col(0x5fa8e8);
  const rng = mulberry32(909);

  // 岩石基座：城堡坐落在山脊的岩台上
  b.at(s.x, y, s.z, 0);
  b.add(new THREE.CylinderGeometry(88, 94, 1.6, 12), ROCK, b.xf(0, 0.8, 0, 0, 0, 0, 0.62, 1, 1));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.3, rx = 58 + rng() * 26, rz = 84 + rng() * 22, r = 5 + rng() * 7;
    b.ball(r, Math.sin(a) * rx, r * 0.2, Math.cos(a) * rz, i % 2 ? ROCK : ROCK_D, 1.2, 0.8 + rng() * 0.5, 1.2, 0);
  }

  // 红色门楼（阶梯形山墙）与两侧角楼
  b.at(s.x, fy, s.z + 62, 0);
  b.box(24, 17, 16, 0, 0, 0, BRICK);
  [26, 21, 16, 11, 6].forEach((w, i) => b.box(w, 3, 16.6, 0, 17 + i * 3, 0, BRICK));
  b.box(7.5, 10, 0.8, 0, 0, 8.2, P.dark);
  b.box(9.5, 1.2, 1.0, 0, 10, 8.2, WALL);
  for (const x of [-6, 6]) b.box(1.6, 3.2, 0.5, x, 11.5, 8.2, WIN);
  for (const sx of [-1, 1]) {
    b.cyl(2.6, 2.8, 26, sx * 12.5, 0, 7, WALL, 10);
    b.cone(3.5, 9, sx * 12.5, 26, 7, ROOF, 10);
  }

  // 最高的圆塔（门楼东侧）与贴身的楼梯小塔
  b.at(s.x + 26, fy, s.z + 40, 0);
  b.cyl(5.6, 6.6, 60, 0, 0, 0, WALL, 14);
  b.cyl(7.2, 6.0, 3.4, 0, 60, 0, WALL_D, 14);
  b.cyl(4.8, 4.8, 8, 0, 63.4, 0, WALL, 12);
  b.cone(6.4, 17, 0, 71.4, 0, ROOF, 12);
  flag(b, 0, 88, 0, FLAG);
  b.cyl(2.1, 2.1, 50, 6.4, 0, 1.5, WALL, 10);
  b.cone(2.8, 8, 6.4, 50, 1.5, ROOF_D, 10);
  for (let yy = 9; yy <= 51; yy += 9) {
    const r = lerp(6.6, 5.6, yy / 60) + 0.05;
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + yy * 0.07; b.box(1.3, 3.2, 0.6, Math.sin(a) * r, yy, Math.cos(a) * r, WIN, a); }
  }

  // 主楼（长条形大厅、陡坡屋顶、阶梯形山墙、两排拱窗）
  b.at(s.x + 2, fy, s.z - 16, 0);
  b.box(27, 2.4, 65, 0, 0, 0, WALL_D);
  b.box(26, 30, 64, 0, 0, 0, WALL);
  b.gable(27.6, 19, 65.4, 0, 30, 0, ROOF);
  for (let i = 0; i < 6; i++) for (const sz of [-1, 1]) b.box(27.6 - i * 4.4, 3.1, 1.4, 0, 30 + i * 3, sz * 32.4, WALL);
  for (let yy = 9; yy <= 23; yy += 7) for (let k = -4; k <= 4; k++) for (const sx of [-1, 1]) b.box(1.8, 4.2, 0.5, sx * 13.1, yy, k * 6.6, WIN);
  for (let k = -2; k <= 2; k++) b.box(1.8, 4.2, 0.5, k * 4.4, 9, 32.1, WIN);
  b.box(3.4, 9, 6.4, 14.6, 16, -20, WALL);                            // 东侧凸窗
  b.cone(4.2, 6, 14.6, 25, -20, ROOF_D, 4, Math.PI / 4);
  for (const [tx, tz, th] of [[13, 32, 38], [13, -32, 42]]) {        // 东南、东北角的小尖塔
    b.cyl(2.4, 2.4, th, tx, 0, tz, WALL, 10);
    b.cyl(3.0, 2.4, 1.6, tx, th, tz, WALL_D, 10);
    b.cone(3.3, 10, tx, th + 1.6, tz, ROOF, 10);
  }
  b.box(21, 22, 24, 0, 0, 44, WALL);                                  // 南侧配楼（屋脊东西走向）
  b.gable(25.4, 12, 22.4, 0, 22, 44, ROOF, Math.PI / 2);
  for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) b.box(0.5, 4, 1.8, sx * 10.6, 9, 44 + k * 7, WIN);
  b.box(10, 15, 40, -18, 0, -2, WALL);                                // 西侧骑士院
  b.gable(11.2, 6.5, 41.2, -18, 15, -2, ROOF_D);
  for (let k = -2; k <= 2; k++) b.box(0.5, 3.4, 1.6, -23.1, 6, -2 + k * 7, WIN);

  // 西北角的方形主塔
  b.at(s.x - 17, fy, s.z - 54, 0);
  b.box(14, 44, 14, 0, 0, 0, WALL);
  b.box(16, 3, 16, 0, 44, 0, WALL_D);
  b.box(11, 6, 11, 0, 47, 0, WALL);
  b.cone(8.6, 18, 0, 53, 0, ROOF, 4, Math.PI / 4);
  flag(b, 0, 70.5, 0, FLAG);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.cyl(1.9, 1.9, 7, sx * 7, 47, sz * 7, WALL, 8);
    b.cone(2.6, 6.5, sx * 7, 54, sz * 7, ROOF_D, 8);
  }
  for (let yy = 8; yy <= 38; yy += 10) for (const [dx, dz, ry] of [[0, 7.1, 0], [7.1, 0, Math.PI / 2], [0, -7.1, Math.PI], [-7.1, 0, -Math.PI / 2]]) b.box(1.5, 3.4, 0.5, dx, yy, dz, WIN, ry);

  // 西南角带八角顶的方塔
  b.at(s.x - 19, fy, s.z + 24, 0);
  b.box(9, 32, 9, 0, 0, 0, WALL);
  b.cyl(5.2, 5.2, 7, 0, 32, 0, WALL, 8);
  b.cone(6, 12, 0, 39, 0, ROOF_D, 8);
  for (let yy = 8; yy <= 26; yy += 9) b.box(1.4, 3.2, 0.5, 0, yy, 4.6, WIN);

  // 院墙与水井
  b.at(s.x, fy, s.z, 0);
  b.box(3, 12, 26, 20, 0, 30, WALL);
  b.box(3, 12, 13, 16, 0, 51, WALL, -0.675);
  b.box(3, 12, 27, -15, 0, 41, WALL);
  for (let k = 0; k < 5; k++) { b.box(3.6, 2.2, 2.6, 20, 12, 19 + k * 5.5, WALL_D); b.box(3.6, 2.2, 2.6, -15, 12, 29.5 + k * 5.5, WALL_D); }
  b.cyl(2.6, 2.8, 1.8, -4, 0, 47, WALL_D, 10);
  b.cyl(2.1, 2.1, 0.3, -4, 1.6, 47, P.water, 10);
}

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
  b.glowBox(1.6, 3.2, 0.4, 0, 16, 12.35, P.glass);   // 钟楼正面的小窗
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

// ---------- 村庄 ----------
function buildVillage(b, s) {
  const rng = mulberry32(402);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const ring = (count, rad) => {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) / count) * Math.PI * 2 + (rng() - 0.5) * 0.12, r = rad + (rng() - 0.5) * 8;
      house(b, s.x + Math.sin(a) * r, s.z + Math.cos(a) * r,
        10 + rng() * 3, 9 + rng() * 2, 6.5 + rng() * 2.5, 4.5 + rng() * 1.5, pick(WALLS), pick(ROOFS), a + Math.PI + (rng() - 0.5) * 0.3);
    }
  };
  ring(7, 34);
  ring(13, 70);
  b.at(s.x, s.h, s.z, 0);   // 中心水井
  b.cyl(2.6, 2.8, 1.8, 0, 0, 0, P.stoneD, 10); b.cyl(2.1, 2.1, 0.3, 0, 1.6, 0, P.water, 10);
  b.box(0.4, 4.5, 0.4, -2.4, 0, 0, P.woodD); b.box(0.4, 4.5, 0.4, 2.4, 0, 0, P.woodD);
  b.gable(6, 1.8, 3, 0, 4.5, 0, P.roofBrown);
  // 菜园（带篱笆）、谷堆、树木、长椅
  for (const [gx, gz, ry] of [[-20, 16, 0.3], [21, -15, -0.4], [-6, -24, 1.2]]) {
    const wx = s.x + gx, wz = s.z + gz;
    b.at(wx, getHeight(wx, wz) - 0.2, wz, ry);
    b.box(12, 0.3, 8, 0, 0, 0, P.soil);
    for (let i = -2; i <= 2; i++) b.box(11, 0.5, 0.9, 0, 0.3, i * 1.5, i % 2 ? col(0x5fae4a) : col(0x7cc45a));
    for (const sx of [-1, 1]) b.box(0.3, 1.2, 9, sx * 6.4, 0, 0, P.woodL);
    for (const sz of [-1, 1]) b.box(13, 1.2, 0.3, 0, 0, sz * 4.4, P.woodL);
  }
  for (const [hx, hz] of [[8, 22], [12, 26], [-30, -8], [36, 8], [-34, 30], [28, -40]]) {
    const wx = s.x + hx, wz = s.z + hz;
    b.at(wx, getHeight(wx, wz) - 0.3, wz, 0);
    b.ball(2.6, 0, 1.9, 0, P.hay, 1, 0.8, 1, 0); b.cone(1.8, 1.6, 0, 3.2, 0, P.hay, 8);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35, rr = i % 2 ? 52 : 86;
    const wx = s.x + Math.sin(a) * rr, wz = s.z + Math.cos(a) * rr;
    if (getHeight(wx, wz) > 3) roundTree(b, wx, getHeight(wx, wz), wz, 0.9 + rng() * 0.5, i % 3 ? P.leaf : col(0xf07a3c), i % 3 ? P.leafL : col(0xffb347));
  }
  for (const [bx, bz, br] of [[-6, 6, 0.8], [6, 6, -0.8]]) bench(b, s.x + bx, s.h, s.z + bz, br);
  // 小礼拜堂
  const cx = s.x + 62, cz = s.z + 68, ch = getHeight(cx, cz);
  if (ch > 3) {
    b.at(cx, ch - 0.3, cz, -0.7);
    b.box(8, 6, 12, 0, 0, 0, P.wallWhite);
    b.gable(9.2, 4, 13.2, 0, 6, 0, P.roofBrown);
    b.box(3, 11, 3, 0, 0, 7, P.wallWhite);
    b.cone(2.7, 4.5, 0, 11, 7, P.roofBrown, 4, Math.PI / 4);
    b.box(1.6, 3, 0.3, 0, 0, 8.55, P.woodD);
    b.glowBox(1.2, 1.6, 0.3, 0, 4.2, 8.55, P.glass);
    for (const sx of [-1, 1]) b.glowBox(0.3, 2.2, 1.4, sx * 4.05, 2.4, -2, P.glass);
  }
}

// ---------- 湖畔小屋 ----------
function buildLakeVillage(b, s) {
  const rng = mulberry32(503);
  const l = LAKES[0];
  const ang = Math.atan2(l.x - s.x, l.z - s.z);          // 朝向湖心的方向
  const dx = Math.sin(ang), dz = Math.cos(ang);
  for (let i = 0; i < 9; i++) {                           // 木屋分布在背湖一侧
    const a = ang + Math.PI + (i - 4) * 0.3 + (rng() - 0.5) * 0.06, r = 34 + (i % 2) * 16 + rng() * 4;
    house(b, s.x + Math.sin(a) * r, s.z + Math.cos(a) * r, 9 + rng() * 2, 8 + rng() * 2, 5.5 + rng() * 1.5, 4.5 + rng() * 1.5,
      P.wallWood, [P.roofGreen, P.roofBrown, P.roofRed][i % 3], a + Math.PI);
  }
  let t = 20;                                            // 找到岸边（湖面有自己的高度，不再是海平面）
  while (getHeight(s.x + dx * t, s.z + dz * t) > l.level + 0.3 && t < 200) t += 2;
  const px = s.x + dx * t, pz = s.z + dz * t;
  b.at(px, l.level, pz, ang);                           // 栈桥：架在湖面上
  b.box(4.5, 0.5, 44, 0, 1.6, 16, P.wood);
  for (let k = 0; k < 4; k++) for (const sx of [-2, 2]) b.cyl(0.35, 0.35, 8, sx, -6, -3 + k * 12, P.woodD, 6);
  for (const [bx, bz, br] of [[4.6, 30, 0.2], [-4.6, 20, -0.15]]) {   // 小船
    b.at(px + Math.cos(ang) * bx + dx * bz, l.level, pz - Math.sin(ang) * bx + dz * bz, ang + br);
    b.box(2, 0.9, 5.2, 0, -0.25, 0, P.woodL); b.box(1.4, 0.3, 3.6, 0, 0.5, 0, P.woodD);
  }
  // 瞭望塔
  const tx = s.x - dx * 14 + dz * 30, tz = s.z - dz * 14 - dx * 30, th = getHeight(tx, tz);
  b.at(tx, th - 0.3, tz, 0.4);
  for (const [qx, qz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.cyl(0.3, 0.36, 9, qx, 0, qz, P.woodD, 6);
  b.box(6, 0.4, 6, 0, 9, 0, P.woodL);
  for (const sz of [-1, 1]) b.box(6, 1.1, 0.2, 0, 9.4, sz * 2.9, P.woodL);
  for (const sx of [-1, 1]) b.box(0.2, 1.1, 6, sx * 2.9, 9.4, 0, P.woodL);
  for (const [qx, qz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.cyl(0.2, 0.2, 2.8, qx, 9.4, qz, P.woodD, 5);
  b.gable(7.6, 2.4, 7.6, 0, 12.2, 0, P.roofRed);
  // 篝火（夜里会亮）
  const fx = s.x + dx * 6 - dz * 12, fz = s.z + dz * 6 + dx * 12, fh = getHeight(fx, fz);
  b.at(fx, fh - 0.1, fz, 0);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; b.ball(0.8, Math.sin(a) * 2.6, 0.5, Math.cos(a) * 2.6, P.stoneD, 1, 0.8, 1, 0); }
  b.box(2.6, 0.4, 0.5, 0, 0.1, 0, P.woodD, 0.6).box(2.6, 0.4, 0.5, 0, 0.1, 0, P.woodD, -0.6);
  b.cone(0.9, 2.2, 0, 0.4, 0, col(0xff8a1e), 6);
  GLOW.at(fx, fh - 0.1, fz, 0).cone(1.05, 2.5, 0, 0.35, 0, P.white, 6);
  // 晾晒架与木桶
  for (const [rx, rz, ry] of [[-dz * 20 + dx * 4, dx * 20 + dz * 4, 0.5], [dz * 22 + dx * 2, -dx * 22 + dz * 2, -0.3]]) {
    b.at(s.x + rx, getHeight(s.x + rx, s.z + rz) - 0.2, s.z + rz, ry);
    for (const sx of [-1, 1]) b.box(0.25, 2.4, 0.25, sx * 2.6, 0, 0, P.woodD);
    b.box(5.6, 0.15, 0.15, 0, 2.3, 0, P.woodD);
    b.box(4.2, 1.5, 0.1, 0, 0.7, 0, col(0x9adcf5));
    b.cyl(0.7, 0.7, 1.3, 3.6, 0, 0.6, P.woodL, 8);
  }
}

// ---------- 寺庙（多层宝塔） ----------
function buildPagoda(b, s) {
  const y = s.h - 0.5;
  b.at(s.x, y, s.z, 0);
  b.cyl(19, 21, 2, 0, 0, 0, P.stoneL, 12);
  b.cyl(17, 17, 0.5, 0, 2, 0, P.pave, 12);
  b.box(3, 4.5, 0.5, 0, 2.5, 7.6, P.dark);
  let yy = 2.5, size = 15;
  for (let i = 0; i < 4; i++) {
    b.box(size, 6.5, size, 0, yy, 0, P.wallRed);
    b.add(new THREE.CylinderGeometry(size * 0.62, size * 1.04, 2.4, 4), P.roofTeal, b.xf(0, yy + 6.5 + 1.2, 0, Math.PI / 4));
    yy += 8.1; size *= 0.8;
  }
  b.cone(size * 0.78, 7, 0, yy, 0, P.roofTeal, 4, Math.PI / 4);
  b.cyl(0.3, 0.3, 5, 0, yy + 6, 0, P.gold, 6); b.ball(0.8, 0, yy + 11, 0, P.gold);
  // 山门
  b.at(s.x, y, s.z + 26, 0);
  b.cyl(0.6, 0.7, 9, -6, 0, 0, P.wallRed, 8); b.cyl(0.6, 0.7, 9, 6, 0, 0, P.wallRed, 8);
  b.box(17, 0.9, 1.2, 0, 8.2, 0, P.wallRed); b.box(14, 0.7, 1, 0, 6.6, 0, P.wallRed); b.box(18, 0.5, 1.6, 0, 9.1, 0, P.dark);
  // 石灯
  for (const sx of [-10, 10]) {
    b.box(1.2, 0.5, 1.2, sx, 0, -8, P.stoneD); b.box(0.6, 2.2, 0.6, sx, 0.5, -8, P.stoneD);
    b.box(1.4, 1.2, 1.4, sx, 2.7, -8, P.lamp); b.cone(1.2, 0.9, sx, 3.9, -8, P.stoneD, 4, Math.PI / 4);
  }
}
