/* 云端漫游 v1.0 · 轮船：只能在水面上行驶的载具（水太浅会搁浅，码头、栈桥、礁石都会挡住） */
'use strict';

const SHIP_DIMS = { HW: 3.0, HL: 7.5, maxF: 24, maxR: 8, maxBoost: 34, acc: 9, brake: 14, reverse: 6, drag: 3.5, turn: 0.75, camDist: 30, camH: 12 };

function buildShipModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const HULL = col(0xf25f4c), HULL_D = col(0xc9432f), HULL_L = col(0xf9836b), DECK = col(0xf2d9a8), DECK_D = col(0xd9b882);
  const CABIN = col(0xfffaf0), CABIN_D = col(0xe8dcc0), ROOF = col(0x3c5a86), WIN = col(0x8fd8f5), GOLD = col(0xffc93c);
  const RAIL = col(0xfffaf0), DARK = col(0x3a3a40), WOOD = col(0x9c6b43);
  const b = new GeoBuilder().at(0, 0, 0, 0);
  // 船身（局部 z 从 -7 到 4），y = 0 是水线
  b.box(5.6, 2.6, 11, 0, -1.2, -1.5, HULL);
  b.add(new THREE.ConeGeometry(3.96, 5, 4).rotateY(Math.PI / 4), HULL, b.xf(0, 0.1, 6.5, 0, Math.PI / 2, 0, 1, 1, 0.464));   // 船头
  b.box(5.7, 0.5, 11.2, 0, 0.2, -1.5, HULL_D);                           // 船舷色带
  b.box(5.5, 0.25, 10.8, 0, -1.2, -1.5, HULL_D);                         // 水线下
  b.box(5.3, 0.3, 10.9, 0, 1.15, -1.5, HULL_L);                          // 船舷上沿
  b.box(5.2, 0.25, 10.6, 0, 1.4, -1.5, DECK);                            // 甲板
  b.box(5.0, 0.08, 10.4, 0, 1.63, -1.5, DECK_D);                         // 甲板防滑面
  // 舷墙与栏杆
  for (const sx of [-1, 1]) {
    b.box(0.18, 0.5, 10.6, sx * 2.62, 1.6, -1.5, HULL);                  // 舷墙
    for (let k = 0; k < 6; k++) b.cyl(0.07, 0.07, 0.8, sx * 2.62, 2.1, -6.3 + k * 1.9, RAIL, 5);   // 栏杆柱
    b.box(0.1, 0.1, 10.4, sx * 2.62, 2.85, -1.5, RAIL);                  // 栏杆扶手
    for (let i = 0; i < 8; i++) {
      const ring = new THREE.TorusGeometry(0.45, 0.13, 8, 5, Math.PI/4).rotateZ(i*Math.PI/4);
      b.add(ring, i%2 ? P.white : P.roofOrange, b.xf(sx*2.81, 2.32, -4.6, Math.PI/2));
    }
    b.cyl(0.3, 0.3, 0.34, sx * 2.76, 1.05, -4.6, col(0xfffaf0), 10);
    for (const pz of [-5.2, -3.6, -2.0, -0.4, 1.2, 2.8]) {
      b.add(new THREE.TorusGeometry(0.21, 0.055, 6, 14), GOLD, b.xf(sx*2.86, 0.86, pz, Math.PI/2));
      b.ball(0.2, sx*2.85, 0.86, pz, col(0x285679), 0.33, 1, 1);
    }
    b.box(0.12, 1.5, 0.12, sx * 1.9, 2.0, 3.2, RAIL);                    // 船头栏杆柱
    b.box(0.12, 1.5, 0.12, sx * 1.2, 2.0, 4.4, RAIL);
  }
  b.box(3.8, 0.1, 0.1, 0, 3.45, 3.2, RAIL);                              // 船头栏杆
  b.box(2.4, 0.1, 0.1, 0, 3.45, 4.4, RAIL);
  for (const sx of [-1, 1]) b.box(0.1, 0.1, 1.3, sx * 1.55, 3.45, 3.8, RAIL);
  b.box(4.6, 0.9, 0.3, 0, 1.65, -6.9, CABIN);                            // 船尾护栏
  b.box(4.9, 0.12, 0.12, 0, 2.9, -6.9, RAIL);
  // 驾驶舱：两层 + 舱门 + 屋顶栏杆
  b.box(3.8, 2.4, 4.8, 0, 1.65, -2.8, CABIN);                            // 驾驶舱
  b.box(3.86, 0.2, 4.86, 0, 2.3, -2.8, CABIN_D);                         // 腰线
  b.box(4.2, 0.3, 5.2, 0, 4.05, -2.8, ROOF);                             // 舱顶
  b.box(3.0, 0.5, 2.6, 0, 4.35, -3.2, CABIN);                            // 驾驶台
  b.box(3.1, 0.12, 2.7, 0, 4.85, -3.2, ROOF);
  for (const sx of [-1, 1]) for (const wz of [-4.2, -2.8, -1.4]) b.glowBox(0.3, 1.0, 1.0, sx * 1.95, 2.6, wz, WIN);   // 侧窗（夜里会亮）
  for (const sx of [-1, 1]) b.glowBox(0.3, 0.6, 1.6, sx * 1.55, 4.5, -3.2, WIN);   // 驾驶台侧窗
  b.glowBox(2.6, 1.0, 0.3, 0, 2.6, -0.35, WIN);                          // 前窗
  b.glowBox(2.4, 0.6, 0.3, 0, 4.5, -1.85, WIN);                          // 驾驶台前窗
  b.box(1.0, 1.7, 0.12, 0, 1.7, -0.38, WOOD);                            // 舱门
  b.ball(0.08, 0.35, 2.5, -0.3, GOLD, 1, 1, 1, 0);                       // 门把手
  for (const sx of [-1, 1]) b.box(0.08, 0.08, 2.4, sx * 1.45, 5.05, -3.2, RAIL);   // 屋顶栏杆
  b.box(2.9, 0.08, 0.08, 0, 5.05, -2.0, RAIL);
  // 烟囱
  b.cyl(0.85, 0.95, 2.4, 0, 4.35, -3.4, ROOF, 12);                       // 烟囱
  b.cyl(0.9, 0.9, 0.5, 0, 5.9, -3.4, HULL, 12);                          // 烟囱色带
  b.cyl(0.8, 0.85, 0.3, 0, 6.4, -3.4, DARK, 12);                         // 烟囱口
  // 桅杆、信号灯与小旗
  b.cyl(0.12, 0.14, 5.2, 0, 4.35, -0.9, DARK, 6);                        // 桅杆
  b.box(1.6, 0.1, 0.1, 0, 7.6, -0.9, DARK);                              // 桅杆横桁
  b.ball(0.14, 0, 9.6, -0.9, col(0xfff6d8), 1, 1, 1, 0);                 // 桅顶灯
  b.tri([0, 9.5, -0.9], [0, 8.2, -0.9], [0, 8.85, 1.4], GOLD);           // 小旗
  for (const sx of [-1, 1]) b.tri([sx * 0.8, 7.6, -0.9], [0, 9.2, -0.9], [0, 4.6, -0.9], col(0xd9d4c8));   // 缆绳
  // 甲板设备：舱口盖、货箱、长椅、锚
  b.box(1.6, 0.4, 1.8, 0, 1.65, 1.6, DECK_D);                            // 舱口盖
  b.box(1.7, 0.1, 1.9, 0, 2.05, 1.6, ROOF);
  b.box(1.0, 0.9, 1.0, -1.4, 1.65, 0.2, WOOD);                           // 货箱
  b.box(0.9, 0.8, 0.9, 1.5, 1.65, 0.4, col(0xd9a05a));
  b.box(0.8, 0.7, 0.8, 1.4, 2.45, 0.35, WOOD);
  b.box(1.6, 0.2, 0.5, -1.5, 2.2, -5.6, WOOD);                           // 长椅
  b.box(0.3, 0.5, 0.3, 0, 1.65, 6.6, DARK);                              // 锚机
  b.box(1.2, 0.2, 0.2, 0, 1.9, 6.6, DARK);
  for (const sx of [-1, 1]) b.box(0.1, 0.7, 0.1, sx * 1.0, 1.2, 5.0, DARK);   // 锚链
  b.box(0.3, 0.5, 0.1, 0, 1.0, 8.6, DARK);                               // 船头锚
  group.add(b.mesh(MAT));
  scene.add(group);
  return { group };
}

function createShip(scene, grid, start) {
  const model = buildShipModel(scene);
  const group = model.group;
  const { HW, HL } = SHIP_DIMS;
  const s = { group, pos: new THREE.Vector3(start.x, 0, start.z), yaw: start.yaw || 0, speed: 0, steer: 0, blocked: false, camDist: SHIP_DIMS.camDist, camH: SHIP_DIMS.camH };

  // 当地水面高度：河里是河面（上游高、下游低），湖里是各自的湖面，海面是 0
  function waterSurfaceAt(x, z) {
    return waterLevelAt(x, z);
  }
  s.waterSurfaceAt = waterSurfaceAt;

  // 能不能漂在这里：船身各处都要有足够深的水（相对当地水面算），而且不能撞上码头、栈桥、礁石
  function canFloat(x, z, yaw) {
    if (Math.hypot(x, z) > LIMIT - 40) return false;                     // 世界边缘
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;      // 前方与右方
    for (const [lf, ls] of [[0,0], [HL, 0], [-HL, 0], [HL * 0.6, HW], [HL * 0.6, -HW], [-HL * 0.6, HW], [-HL * 0.6, -HW], [0, HW], [0, -HW]]) {
      const px = x + fx * lf + rx * ls, pz = z + fz * lf + rz * ls;
      if (waterSurfaceAt(px, pz) - getHeight(px, pz) < 1.2) return false;   // 水太浅，会搁浅
      if (grid.deckAt(px,pz)>-Infinity) return false;                              // 码头、栈桥、礁石
    }
    // 中央船体也不能穿过窄桥墩；首尾逐渐收窄。
    for(let i=-3;i<=3;i++) {
      const d=i*(HL-0.75)/3, r=Math.min(HW,HL-Math.abs(d));
      const u=x+fx*d, v=z+fz*d;
      if(grid.top(u,v,r,waterSurfaceAt(u,v)-1.2)>-Infinity) return false;
    }
    return true;
  }
  s.canFloat = canFloat;

  s.step = function (dt, keys) {
    if (keys.up) s.speed += SHIP_DIMS.acc * dt;
    if (keys.down) s.speed -= (s.speed > 0 ? SHIP_DIMS.brake : SHIP_DIMS.reverse) * dt;
    if (keys.brake) s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), SHIP_DIMS.brake * 1.2 * dt);
    if (!keys.up && !keys.down && !keys.brake) s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), SHIP_DIMS.drag * dt);
    if (keys.boost && s.speed > 0) s.speed += 6 * dt;
    s.speed = clamp(s.speed, -SHIP_DIMS.maxR, keys.boost ? SHIP_DIMS.maxBoost : SHIP_DIMS.maxF);

    const steerIn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    s.steer = lerp(s.steer, steerIn, 1 - Math.exp(-dt * 3));
    const nextYaw=s.yaw+s.steer * SHIP_DIMS.turn * clamp(Math.abs(s.speed) / 8, 0, 1) * (s.speed < 0 ? -1 : 1) * dt;
    if(nextYaw!==s.yaw && canFloat(s.pos.x,s.pos.z,nextYaw)) s.yaw=nextYaw;

    // 前进拆成小步走，撞上浅滩或码头就沿着它滑
    const dist = s.speed * dt, steps = Math.max(1, Math.ceil(Math.abs(dist) / 1.2));
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    let hit = false, stuck = true;
    for (let i = 0; i < steps; i++) {
      const sx = (fx * dist) / steps, sz = (fz * dist) / steps;
      if (canFloat(s.pos.x + sx, s.pos.z + sz, s.yaw)) { s.pos.x += sx; s.pos.z += sz; stuck = false; }
      else if (Math.abs(sx)>1e-7 && canFloat(s.pos.x + sx, s.pos.z, s.yaw)) { s.pos.x += sx; hit = true; stuck = false; }
      else if (Math.abs(sz)>1e-7 && canFloat(s.pos.x, s.pos.z + sz, s.yaw)) { s.pos.z += sz; hit = true; stuck = false; }
      else { hit=true; break; }
    }
    if (stuck && Math.abs(s.speed) > 0.5) { s.speed *= -0.2; hit = true; }
    else if (hit) s.speed *= Math.exp(-dt * 4);
    s.blocked = hit;
  };

  // 船身随波起伏；船跟着当地水面走（上游高、下游低）
  s.sync = function (dt, t) {
    const base = waterSurfaceAt(s.pos.x, s.pos.z);
    s.pos.y = base;                                                    // 高度表读的是当地水面
    group.position.set(s.pos.x, base + Math.sin(t * 1.2) * 0.18, s.pos.z);
    group.rotation.set(Math.sin(t * 1.1) * 0.02, s.yaw, Math.sin(t * 0.9) * 0.035 + s.steer * clamp(s.speed / SHIP_DIMS.maxF, 0, 1) * 0.06);
  };
  s.sync(0, 0);
  return s;
}
