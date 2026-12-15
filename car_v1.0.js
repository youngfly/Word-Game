/* 云端漫游 v1.0 · 地面载具：汽车与摩托车（模型、碰撞网格、驾驶与夜间车灯） */
'use strict';

// ---------- 碰撞网格：把建筑群里高出地面的部分栅格化，载具开不进去 ----------
const OB_CELL = 2, OB_HALF = 2600, OB_N = (OB_HALF * 2) / OB_CELL;

function inTri2D(px, pz, ax, az, bx, bz, cx, cz) {
  const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz);
  const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz);
  const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

function buildObstacleGrid(places, trees, extras) {
  const grid = new Uint8Array(OB_N * OB_N);
  const mark = (x, z) => {
    const ix = Math.floor((x + OB_HALF) / OB_CELL), iz = Math.floor((z + OB_HALF) / OB_CELL);
    if (ix >= 0 && iz >= 0 && ix < OB_N && iz < OB_N) grid[iz * OB_N + ix] = 1;
  };
  const p = places.p;
  let skipped = 0;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i], ay = p[i + 1], az = p[i + 2], bx = p[i + 3], by = p[i + 4], bz = p[i + 5], cx = p[i + 6], cy = p[i + 7], cz = p[i + 8];
    // 贴地的石板、路、台阶可以直接开上去；只把明显高出地面的部分算作障碍
    if (Math.max(ay, by, cy) - getHeight((ax + bx + cx) / 3, (az + bz + cz) / 3) < 1.3) { skipped++; continue; }
    const x0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) + OB_HALF) / OB_CELL)), x1 = Math.min(OB_N - 1, Math.floor((Math.max(ax, bx, cx) + OB_HALF) / OB_CELL));
    const z0 = Math.max(0, Math.floor((Math.min(az, bz, cz) + OB_HALF) / OB_CELL)), z1 = Math.min(OB_N - 1, Math.floor((Math.max(az, bz, cz) + OB_HALF) / OB_CELL));
    let hit = false;
    for (let iz = z0; iz <= z1; iz++) {
      for (let ix = x0; ix <= x1; ix++) {
        if (inTri2D((ix + 0.5) * OB_CELL - OB_HALF, (iz + 0.5) * OB_CELL - OB_HALF, ax, az, bx, bz, cx, cz)) { grid[iz * OB_N + ix] = 1; hit = true; }
      }
    }
    if (!hit) mark((ax + bx + cx) / 3, (az + bz + cz) / 3);   // 太细的三角形至少占一格
  }
  const disc = (x, z, r) => {
    for (let dz = -r; dz <= r; dz += OB_CELL * 0.5) {
      for (let dx = -r; dx <= r; dx += OB_CELL * 0.5) if (dx * dx + dz * dz <= r * r) mark(x + dx, z + dz);
    }
  };
  for (const t of trees) disc(t.x, t.z, t.r);
  for (const e of extras || []) disc(e.x, e.z, e.r);
  let cells = 0;
  for (let i = 0; i < grid.length; i++) cells += grid[i];
  return {
    cells, triangles: p.length / 9, skipped,
    // 查一个点周围 3×3 格，车身才不会贴进墙里
    solid(x, z) {
      const ix = Math.floor((x + OB_HALF) / OB_CELL), iz = Math.floor((z + OB_HALF) / OB_CELL);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const jx = ix + dx, jz = iz + dz;
          if (jx >= 0 && jz >= 0 && jx < OB_N && jz < OB_N && grid[jz * OB_N + jx]) return true;
        }
      }
      return false;
    },
  };
}

// ---------- 车轮（轴沿 X，原点在轮心）：轮胎 + 胎侧 + 轮辋 + 五根辐条 + 轮毂盖 ----------
function wheelGeometry(r, w) {
  const wb = new GeoBuilder().at(0, 0, 0, 0);
  wb.add(new THREE.CylinderGeometry(r, r, w, 18), P.black, wb.xf(0, 0, 0, 0, 0, Math.PI / 2));                        // 轮胎
  wb.add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, w + 0.04, 18), col(0x34343a), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 胎侧
  wb.add(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w + 0.08, 14), col(0xd9d4c8), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 轮辋
  wb.add(new THREE.CylinderGeometry(r * 0.52, r * 0.52, w + 0.12, 14), col(0x8f939c), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 轮辋内圈
  for (let k = 0; k < 5; k++) {                                                                                          // 五根辐条
    const a = (k / 5) * Math.PI * 2;
    wb.add(new THREE.BoxGeometry(w + 0.16, r * 0.5, r * 0.16), col(0xe8e2d4), wb.xf(0, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, a, 0, 0));
  }
  wb.add(new THREE.CylinderGeometry(r * 0.18, r * 0.18, w + 0.22, 10), col(0x6f737c), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 轮毂盖
  return wb.geometry();
}

// ---------- 夜间车灯：灯罩发光体、渐隐光锥、地上的光斑（强度由 setBeam 按夜色调节） ----------
function addHeadlights(group, lamps, poolW, poolD, poolZ) {
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2c4, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,244,200,1)'); grad.addColorStop(0.5, 'rgba(255,238,180,0.5)'); grad.addColorStop(1, 'rgba(255,238,180,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 64, 64);
  const poolTex = new THREE.CanvasTexture(cv); poolTex.encoding = THREE.sRGBEncoding;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const LEN = 34;
  const coneGeo = new THREE.ConeGeometry(5.6, LEN, 16, 1, true).translate(0, -LEN / 2, 0).rotateX(-Math.PI / 2);   // 顶点在原点、开口朝车头 +Z
  const cp = coneGeo.attributes.position, cc = new Float32Array(cp.count * 3);
  for (let i = 0; i < cp.count; i++) {                              // 从灯头到远端逐渐变暗，光束没有生硬的边缘
    const v = Math.pow(1 - clamp(cp.getZ(i) / LEN, 0, 1), 1.7);
    cc[i * 3] = cc[i * 3 + 1] = cc[i * 3 + 2] = v;
  }
  coneGeo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const cones = [];
  for (const [x, y, z, w, h] of lamps) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), lensMat);
    lens.position.set(x, y, z);
    const cone = new THREE.Mesh(coneGeo, beamMat);
    cone.position.set(x, y, z - 0.06);
    cone.rotation.x = 0.09;                                          // 光束略微朝下
    cone.renderOrder = 2;
    group.add(lens, cone);
    cones.push(cone);
  }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(poolW, poolD).rotateX(-Math.PI / 2), poolMat);
  pool.position.set(0, 0.25, poolZ);
  pool.renderOrder = 1;
  group.add(pool);
  return { lensMat, beamMat, poolMat, cones, pool };
}

// ---------- 汽车模型：车头朝 +Z，原点在四个车轮的接地面 ----------
function buildCarModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const BODY = col(0xf26a4b), BODY_D = col(0xd9502f), BODY_L = col(0xf98a6b), ROOF = col(0xfff3d6), GLASS = col(0x8fd6f2), GLASS_D = col(0x5fb4d8);
  const BUMPER = col(0x4a4d57), TAIL = col(0xd9482b), GRILLE = col(0x2a2c32), CHROME = col(0xd9d4c8), DARK = col(0x3a3a40);
  const b = new GeoBuilder().at(0, 0, 0, 0);
  b.box(4.2, 1.5, 8.2, 0, 1.0, 0, BODY);                              // 车身
  b.box(4.4, 0.5, 8.4, 0, 0.8, 0, BODY_D);                            // 裙边
  b.box(4.26, 0.25, 8.3, 0, 1.9, 0, BODY_L);                          // 腰线
  b.box(3.8, 0.15, 2.4, 0, 2.5, 2.85, BODY_L);                        // 引擎盖
  b.box(1.7, 0.22, 1.7, 0, 2.62, 2.85, BODY);                         // 引擎盖隆起
  b.box(3.8, 0.15, 1.5, 0, 2.5, -3.4, BODY_L);                        // 后备箱盖
  b.box(3.7, 1.5, 4.2, 0, 2.5, -0.5, ROOF);                           // 座舱
  b.box(3.76, 1.05, 0.2, 0, 2.6, 1.65, GLASS);                        // 前挡风
  b.box(3.76, 1.05, 0.2, 0, 2.6, -2.65, GLASS);                       // 后窗
  b.box(3.4, 0.1, 0.3, 0, 2.55, 1.85, DARK);                          // 雨刮器
  b.box(4.6, 0.5, 0.6, 0, 0.9, 4.2, BUMPER);                          // 前保险杠
  b.box(4.6, 0.5, 0.6, 0, 0.9, -4.2, BUMPER);                         // 后保险杠
  b.box(4.2, 0.18, 0.3, 0, 0.95, 4.38, CHROME);                       // 保险杠饰条
  b.box(2.4, 0.55, 0.16, 0, 1.25, 4.12, GRILLE);                      // 中网
  for (let i = -2; i <= 2; i++) b.box(0.08, 0.5, 0.2, i * 0.45, 1.25, 4.13, CHROME);   // 中网饰条
  b.box(1.4, 0.4, 0.1, 0, 1.2, 4.19, col(0xf5f5f0));                  // 前牌照
  b.box(1.4, 0.4, 0.1, 0, 1.2, -4.19, col(0xf5f5f0));                 // 后牌照
  for (const sx of [-1, 1]) {
    b.box(0.2, 1.05, 1.5, sx * 1.9, 2.6, 0.35, GLASS);                // 前侧窗
    b.box(0.2, 1.05, 1.4, sx * 1.9, 2.6, -1.35, GLASS);               // 后侧窗
    b.box(0.24, 1.15, 0.26, sx * 1.9, 2.55, -0.5, ROOF);              // B 柱
    b.box(0.24, 1.15, 0.22, sx * 1.9, 2.55, 1.6, ROOF);               // A 柱
    b.box(0.24, 1.15, 0.22, sx * 1.9, 2.55, -2.6, ROOF);              // C 柱
    b.box(0.36, 0.26, 0.26, sx * 2.22, 2.35, 1.35, BODY_D);           // 后视镜
    b.box(0.1, 0.2, 0.06, sx * 2.38, 2.38, 1.35, GLASS_D);            // 镜片
    b.box(0.07, 0.12, 0.5, sx * 2.13, 1.75, 0.2, CHROME);             // 前门把手
    b.box(0.07, 0.12, 0.5, sx * 2.13, 1.75, -1.3, CHROME);            // 后门把手
    b.box(0.05, 0.95, 0.06, sx * 2.12, 1.0, 0.95, DARK);              // 车门缝
    b.box(0.05, 0.95, 0.06, sx * 2.12, 1.0, -0.55, DARK);
    b.box(0.1, 0.75, 2.4, sx * 2.12, 0.5, 2.6, DARK);                 // 前轮拱
    b.box(0.1, 0.75, 2.4, sx * 2.12, 0.5, -2.6, DARK);                // 后轮拱
    b.box(0.95, 0.6, 0.2, sx * 1.4, 1.6, 4.12, P.lamp);               // 车灯灯罩
    b.box(0.6, 0.34, 0.22, sx * 1.4, 1.72, 4.14, col(0xfff6d8));      // 灯芯
    b.box(0.45, 0.28, 0.2, sx * 1.4, 0.95, 4.22, col(0xffe9a8));      // 雾灯
    b.box(0.85, 0.45, 0.2, sx * 1.4, 1.6, -4.12, TAIL);               // 尾灯
    b.box(0.5, 0.22, 0.22, sx * 1.4, 1.7, -4.14, col(0xff8a6b));      // 尾灯亮条
    b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 8), CHROME, b.xf(sx * 1.2, 0.6, -4.3, Math.PI / 2, 0, 0));   // 排气管
    b.box(0.1, 0.12, 3.3, sx * 1.5, 4.0, -0.5, DARK);                 // 行李架
  }
  b.cyl(0.03, 0.03, 0.9, 0, 4.0, -2.2, DARK, 5);                      // 天线
  b.ball(0.08, 0, 4.95, -2.2, DARK, 1, 1, 1, 0);
  group.add(b.mesh(MAT));
  const lights = addHeadlights(group, [[-1.4, 1.9, 4.26, 0.95, 0.65], [1.4, 1.9, 4.26, 0.95, 0.65]], 22, 34, 19);
  const wheelGeo = wheelGeometry(1.0, 0.9);
  const wheels = [];
  for (const [wx, wz] of [[-2.1, 2.6], [2.1, 2.6], [-2.1, -2.6], [2.1, -2.6]]) {
    const w = new THREE.Mesh(wheelGeo, MAT);
    w.castShadow = true;
    w.position.set(wx, 1.0, wz);
    w.rotation.order = 'YXZ';
    group.add(w);
    wheels.push(w);
  }
  group.scale.setScalar(0.85);
  scene.add(group);
  return { group, wheels, ...lights };
}

// ---------- 摩托车模型：车头朝 +Z，原点在车轮接地面，带一个小骑手 ----------
function buildMotoModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const BODY = col(0x3fa7d6), BODY_D = col(0x2a7fb0), SEAT = col(0x4a3b32), METAL = col(0xd9d4c8), METAL_D = col(0x9c968a);
  const DARK = col(0x3a3a40), TAIL = col(0xd9482b), CHROME = col(0xe8e2d4);
  const JACKET = col(0xf2c94c), JACKET_D = col(0xd9a82a), PANTS = col(0x5b6b8a), HELMET = col(0xfff3d6), VISOR = col(0x8fd6f2);
  const b = new GeoBuilder().at(0, 0, 0, 0);
  b.box(0.45, 0.75, 1.7, 0, 0.5, 0, DARK);                            // 发动机
  for (let i = 0; i < 4; i++) b.box(0.56, 0.07, 1.5, 0, 0.62 + i * 0.16, 0, METAL_D);   // 散热片
  b.box(0.52, 0.32, 0.55, 0, 0.42, 0.72, METAL_D);                    // 曲轴箱
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 10), METAL, b.xf(0, 0.78, 0.5, 0, 0, Math.PI / 2));   // 离合器盖
  b.ball(0.5, 0, 1.45, 0.35, BODY, 0.9, 0.75, 1.4, 1);                // 油箱
  b.ball(0.32, 0, 1.62, 0.35, BODY_D, 0.8, 0.6, 1.2, 1);              // 油箱顶部
  b.cyl(0.12, 0.12, 0.1, 0, 1.78, 0.35, CHROME, 8);                   // 油箱盖
  b.box(0.6, 0.3, 1.1, 0, 1.2, -0.75, SEAT);                          // 座椅
  b.box(0.5, 0.2, 0.5, 0, 1.38, -1.2, SEAT);                          // 座椅后部隆起
  b.box(0.55, 0.25, 0.9, 0, 1.05, -1.5, BODY);                        // 后挡泥板
  b.box(0.45, 0.2, 0.5, 0, 1.3, -1.75, BODY_D);                       // 尾翼
  b.box(0.4, 0.2, 0.1, 0, 1.2, -1.98, TAIL);                          // 尾灯
  b.box(0.3, 0.1, 0.12, 0, 1.25, -2.0, col(0xff8a6b));                // 尾灯亮条
  b.box(0.5, 0.2, 0.8, 0, 1.3, 1.5, BODY);                            // 前挡泥板
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), METAL, b.xf(sx * 0.22, 1.3, 1.25, 0, -0.3, 0));   // 前叉
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), CHROME, b.xf(0, 1.25, 1.28, 0, -0.3, 0));   // 前叉中轴
  b.box(1.5, 0.12, 0.12, 0, 1.98, 0.95, DARK);                        // 车把
  b.box(0.3, 0.2, 0.25, 0, 2.0, 1.05, DARK);                          // 仪表
  for (const sx of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 6), SEAT, b.xf(sx * 0.68, 2.04, 0.95, 0, 0, Math.PI / 2));   // 握把
    b.cyl(0.03, 0.03, 0.4, sx * 0.55, 2.1, 0.95, DARK, 5);            // 后视镜杆
    b.ball(0.13, sx * 0.55, 2.55, 0.95, DARK, 1, 1, 0.4, 0);          // 后视镜
  }
  b.ball(0.3, 0, 1.55, 1.42, BODY, 1, 1, 0.9, 1);                     // 车灯罩
  b.ball(0.22, 0, 1.55, 1.62, P.lamp, 1, 1, 0.5, 1);                  // 灯芯
  b.add(new THREE.CylinderGeometry(0.13, 0.16, 1.5, 8), METAL, b.xf(0.4, 0.75, -0.9, 0, Math.PI / 2, 0));   // 排气管
  b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 8), CHROME, b.xf(0.4, 0.75, -1.75, 0, Math.PI / 2, 0));    // 消音器
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), METAL, b.xf(0.3, 1.0, -1.35, 0.25, 0, 0));           // 后避震
  b.box(0.5, 0.15, 0.9, 0, 0.75, -0.3, METAL_D);                      // 链罩
  group.add(b.mesh(MAT));
  // 骑手单独成一个网格：只有玩家在骑车时才显示
  const rb = new GeoBuilder().at(0, 0, 0, 0);
  rb.box(0.5, 0.6, 0.5, 0, 1.3, -0.3, PANTS);                          // 骑手：腿
  for (const sx of [-1, 1]) rb.box(0.24, 0.3, 0.9, sx * 0.3, 1.25, 0.05, PANTS);   // 骑手：大腿
  rb.box(0.75, 0.95, 0.5, 0, 1.75, -0.45, JACKET);                     // 骑手：上身
  rb.box(0.78, 0.15, 0.52, 0, 2.55, -0.45, JACKET_D);                  // 骑手：衣领
  for (const sx of [-1, 1]) rb.box(0.18, 0.18, 1.4, sx * 0.42, 2.3, 0.25, JACKET);   // 骑手：手臂
  for (const sx of [-1, 1]) rb.ball(0.12, sx * 0.42, 2.36, 0.9, col(0x3a3a40), 1, 1, 1, 0);   // 手套
  rb.ball(0.42, 0, 3.05, -0.45, HELMET, 1, 1, 1, 1);                   // 头盔
  rb.ball(0.43, 0, 3.12, -0.5, col(0xe8dcc0), 1, 0.8, 1, 1);           // 头盔顶部
  rb.box(0.5, 0.2, 0.1, 0, 3.05, -0.06, VISOR);                        // 面罩
  rb.box(0.12, 0.1, 0.4, 0, 3.0, -0.2, col(0xf25f4c));                 // 头盔条纹
  const rider = rb.mesh(MAT);
  group.add(rider);
  const lights = addHeadlights(group, [[0, 1.6, 1.6, 0.42, 0.42]], 16, 28, 15);
  const wheelGeo = wheelGeometry(0.62, 0.34);
  const wheels = [];
  for (const wz of [1.45, -1.35]) {                                   // 前轮、后轮
    const w = new THREE.Mesh(wheelGeo, MAT);
    w.castShadow = true;
    w.position.set(0, 0.62, wz);
    w.rotation.order = 'YXZ';
    group.add(w);
    wheels.push(w);
  }
  scene.add(group);
  return { group, wheels, rider, ...lights };
}

// ---------- 载具：状态、驾驶与碰撞（汽车与摩托共用，尺寸与手感由 dims 决定） ----------
const CAR_DIMS = { HW: 1.9, HL: 3.4, wheelR: 0.85, steerWheels: [0, 1], maxF: 46, maxR: 14, maxBoost: 66, acc: 24, brake: 46, reverse: 14, drag: 7, turn: 1.5, lean: 0, camDist: 17, camH: 7.5, lampZ: 3.8, lampY: 2.4 };
const MOTO_DIMS = { HW: 0.7, HL: 1.9, wheelR: 0.62, steerWheels: [0], maxF: 58, maxR: 10, maxBoost: 82, acc: 30, brake: 52, reverse: 8, drag: 6, turn: 2.1, lean: 0.42, camDist: 12, camH: 5.2, lampZ: 1.7, lampY: 1.7 };

function createVehicle(scene, grid, start, model, dims, blockers) {
  const { group, wheels, lensMat, beamMat, poolMat, cones, pool } = model;
  // 车灯是可选的（马没有车灯）；挂在场景上，切回飞机时不会触发着色器重编译
  const spot = lensMat ? new THREE.SpotLight(0xfff0c8, 0, 75, 0.6, 0.7, 1.0) : null;
  if (spot) scene.add(spot, spot.target);
  const lensDay = col(0xcfc7a8), lensNight = col(0xfffbe6);
  const { HW, HL } = dims;                                            // 车身半宽 / 半长（碰撞体积）
  const v = { group, wheels, rider: model.rider || null, camDist: dims.camDist, camH: dims.camH, pos: new THREE.Vector3(start.x, 0, start.z), yaw: start.yaw || 0, speed: 0, steer: 0, pitch: 0, roll: 0, lean: 0, blocked: false };
  v.pos.y = getHeight(v.pos.x, v.pos.z);

  // 这个位置能不能站住：不能进水、不能太陡、不能压到建筑或树
  function canStand(x, z, yaw) {
    if (Math.hypot(x, z) > LIMIT - 60) return false;                   // 世界边缘
    if (getHeight(x, z) < waterLevelAt(x, z) + 0.9) return false;        // 海、湖、河
    if (riverDist(x, z) < RIVER_HW + 2) return false;                  // 河
    if (getSlope(x, z) > 0.85) return false;                           // 太陡的山坡
    for (const b of blockers) if (Math.hypot(x - b.x, z - b.z) < b.r + Math.max(HW, HL) * 0.8) return false;   // 停着的其他载具
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;   // 前方与右方
    return !grid.solid(x, z) && !grid.solid(x + fx * HL, z + fz * HL) && !grid.solid(x - fx * HL, z - fz * HL)
      && !grid.solid(x + rx * HW, z + rz * HW) && !grid.solid(x - rx * HW, z - rz * HW);
  }

  v.canStand = canStand;

  v.step = function (dt, keys) {
    // 油门：↑ 前进，↓ 刹车/倒车，Shift 加速；松开后慢慢滑行停下
    if (keys.up) v.speed += dims.acc * dt;
    if (keys.down) v.speed -= (v.speed > 0 ? dims.brake : dims.reverse) * dt;
    if (keys.brake) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), dims.brake * 1.4 * dt);
    if (!keys.up && !keys.down && !keys.brake) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), dims.drag * dt);
    if (keys.boost && v.speed > 0) v.speed += 16 * dt;
    v.speed = clamp(v.speed, -dims.maxR, keys.boost ? dims.maxBoost : dims.maxF);

    // 转向：速度越快转得越慢，倒车时方向相反
    const steerIn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    v.steer = lerp(v.steer, steerIn, 1 - Math.exp(-dt * 7));
    v.yaw += v.steer * dims.turn * clamp(Math.abs(v.speed) / 12, 0, 1) * (v.speed < 0 ? -1 : 1) * dt;

    // 前进：拆成小步走，高速时也不会穿过薄的墙；撞上后沿着墙滑，撞死则弹回一点
    const dist = v.speed * dt, steps = Math.max(1, Math.ceil(Math.abs(dist) / 1.2));
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    let hit = false, stuck = true;
    for (let i = 0; i < steps; i++) {
      const sx = (fx * dist) / steps, sz = (fz * dist) / steps;
      if (canStand(v.pos.x + sx, v.pos.z + sz, v.yaw)) { v.pos.x += sx; v.pos.z += sz; stuck = false; }
      else if (canStand(v.pos.x + sx, v.pos.z, v.yaw)) { v.pos.x += sx; hit = true; stuck = false; }
      else if (canStand(v.pos.x, v.pos.z + sz, v.yaw)) { v.pos.z += sz; hit = true; stuck = false; }
      else break;
    }
    if (stuck && Math.abs(v.speed) > 0.5) { v.speed *= -0.25; hit = true; }
    else if (hit) v.speed *= Math.exp(-dt * 6);
    v.blocked = hit;

    // 贴着地形走，车身随坡度俯仰和侧倾
    const rx = fz, rz = -fx;
    const hF = getHeight(v.pos.x + fx * HL, v.pos.z + fz * HL), hB = getHeight(v.pos.x - fx * HL, v.pos.z - fz * HL);
    const hR = getHeight(v.pos.x + rx * HW, v.pos.z + rz * HW), hL = getHeight(v.pos.x - rx * HW, v.pos.z - rz * HW);
    v.pos.y = getHeight(v.pos.x, v.pos.z);
    const k = 1 - Math.exp(-dt * 10);
    v.pitch = lerp(v.pitch, Math.atan2(hF - hB, HL * 2), k);
    v.roll = lerp(v.roll, Math.atan2(hR - hL, HW * 2), k);
  };

  v.sync = function (dt) {
    group.position.copy(v.pos);
    v.lean = lerp(v.lean, v.steer * clamp(v.speed / dims.maxF, 0, 1) * dims.lean, 1 - Math.exp(-dt * 8));   // 摩托过弯时压弯
    group.rotation.set(-v.pitch, v.yaw, v.roll + v.lean);
    const spin = (v.speed * dt) / dims.wheelR;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].rotation.x += spin;
      if (dims.steerWheels.includes(i)) wheels[i].rotation.y = v.steer * 0.45;   // 前轮转向
    }
    if (model.animate) model.animate(dt, v);                               // 马腿摆动之类的自定义动画
    if (!spot) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    spot.position.set(v.pos.x + fx * dims.lampZ, v.pos.y + dims.lampY, v.pos.z + fz * dims.lampZ);
    spot.target.position.set(v.pos.x + fx * 32, v.pos.y - 1, v.pos.z + fz * 32);
    spot.target.updateMatrixWorld();
  };

  // 夜间车灯：k = 0 白天（熄灭）→ 1 深夜（全亮）
  v.setBeam = function (k) {
    if (!spot) return;
    spot.intensity = k * 16;
    lensMat.color.copy(lensDay).lerp(lensNight, k);
    beamMat.opacity = k * 0.22;
    poolMat.opacity = k * 0.5;
    for (const c of cones) c.visible = k > 0.02;
    pool.visible = k > 0.02;
  };
  v.setBeam(0);
  return v;
}

function createCar(scene, grid, start, blockers) { return createVehicle(scene, grid, start, buildCarModel(scene), CAR_DIMS, blockers || []); }
function createMoto(scene, grid, start, blockers) { return createVehicle(scene, grid, start, buildMotoModel(scene), MOTO_DIMS, blockers || []); }
