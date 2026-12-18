/* 云端漫游 v1.0 · 直升机：可以垂直起降的载具（↑ 上升 ↓ 下降，Shift 前进，空格后退） */
'use strict';

const HELI_DIMS = vehicleDynamics({ maxF: 48, maxR: 12, reverse: 6, acc: 4.5, brake: 5, drag: 2.6, turn: 2.2, vy: 8, camDist: 20, camH: 8, r: 6 });

function buildHeliModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const BODY = col(0x35b89a), BODY_D = col(0x238a72), BODY_L = col(0x5fd4b6), STRIPE = col(0xfffaf0), GLASS = col(0x9fe0f7), GLASS_D = col(0x5fb4d8);
  const DARK = col(0x3a3a40), METAL = col(0xd9d4c8), RED = col(0xf25f4c), ORANGE = col(0xff9a52);
  const b = new GeoBuilder().at(0, 0, 0, 0);
  // 机身：圆润的座舱 + 收窄的尾段
  b.ball(2.0, 0, 2.5, 0.3, BODY, 1, 0.95, 1.5, 1);                  // 机身
  b.ball(1.7, 0, 2.55, -1.4, BODY, 0.95, 0.9, 1.3, 1);              // 机身后段
  b.ball(1.65, 0, 2.6, 1.7, GLASS, 1, 0.85, 1.1, 1);                // 驾驶舱玻璃
  b.ball(1.7, 0, 2.9, 1.5, GLASS_D, 1, 0.6, 1.05, 1);               // 玻璃高光
  for (const sx of [-1, 1]) {
    b.box(0.14, 1.5, 0.14, sx * 0.95, 2.0, 2.45, STRIPE);           // 座舱窗框
    b.box(0.14, 0.14, 1.6, sx * 1.72, 3.2, 0.9, STRIPE);
    b.box(0.12, 1.4, 0.12, sx * 1.55, 2.0, 0.2, BODY_D);            // 舱门缝
    b.box(0.1, 0.12, 0.4, sx * 1.7, 2.3, 0.9, METAL);               // 门把手
    b.box(0.12, 0.9, 1.1, sx * 1.75, 2.2, 0.9, GLASS_D);            // 侧窗
  }
  b.box(3.9, 0.3, 3.2, 0, 1.9, 0.2, STRIPE);                        // 腰线
  b.box(3.95, 0.12, 3.25, 0, 1.75, 0.2, BODY_L);
  b.box(2.2, 0.5, 2.2, 0, 3.9, -0.2, BODY_D);                       // 发动机舱
  b.box(1.6, 0.35, 1.6, 0, 4.35, -0.2, DARK);                       // 发动机罩
  for (const sx of [-1, 1]) b.cyl(0.22, 0.26, 0.9, sx * 0.7, 4.2, -1.5, METAL, 8);   // 排气管
  b.cyl(0.2, 0.24, 0.9, 0, 4.2, 0.3, DARK, 8);                      // 旋翼轴
  b.cyl(0.45, 0.3, 0.35, 0, 4.95, 0.3, METAL, 10);                  // 桨毂
  // 尾梁、垂尾、平尾
  b.box(0.55, 0.55, 5.2, 0, 2.25, -4.2, BODY);                      // 尾梁
  b.box(0.6, 0.15, 5.0, 0, 2.75, -4.2, BODY_L);                     // 尾梁上沿
  b.box(0.16, 1.7, 1.1, 0, 2.6, -6.5, BODY_D);                      // 垂尾
  b.box(0.2, 0.3, 0.9, 0, 4.25, -6.6, RED);                         // 垂尾顶端
  b.box(1.9, 0.14, 0.7, 0, 3.4, -6.2, RED);                         // 平尾
  for (const sx of [-1, 1]) b.box(0.14, 0.4, 0.5, sx * 0.95, 3.4, -6.2, BODY_D);   // 平尾端板
  // 滑橇起落架
  for (const sx of [-1, 1]) {
    b.box(0.26, 0.26, 5.4, sx * 1.55, 0, 0.3, DARK);                // 滑橇
    b.box(0.3, 0.12, 0.5, sx * 1.55, 0, 3.1, DARK);                 // 滑橇前翘
    for (const sz of [-1.2, 1.6]) b.cyl(0.1, 0.1, 1.3, sx * 1.4, 0.2, sz, DARK, 6);   // 支柱
  }
  b.box(3.1, 0.12, 0.12, 0, 1.25, -1.2, DARK);                      // 支柱横梁
  b.box(3.1, 0.12, 0.12, 0, 1.25, 1.6, DARK);
  // 机头灯与天线
  b.box(0.5, 0.25, 0.3, 0, 1.1, 2.9, RED);                          // 机头灯
  b.ball(0.16, 0, 1.25, 3.0, col(0xfff6d8), 1, 1, 1, 0);
  b.cyl(0.03, 0.03, 0.8, 0, 3.9, -2.0, DARK, 5);                    // 天线
  b.box(0.5, 0.3, 0.1, 0, 2.6, -3.2, ORANGE);                       // 机身编号牌
  for (const s of [-1, 1]) {
    b.bevel(0.68, 0.74, 2.1, s*0.86, 3.65, -0.95, BODY_L);
    for (const [radius, z, c] of [[0.29,-2,METAL],[0.21,-2.02,DARK]]) {
      b.add(new THREE.CylinderGeometry(radius, radius, 0.32, 16), c, b.xf(s*0.86, 4, z, 0, Math.PI/2));
    }
    for (let i = 0; i < 5; i++) b.box(0.08, 0.32, 0.09, s*1.2, 3.86, -1.56+i*0.22, DARK);
  }
  for (let i = 0; i < 3; i++) b.box(0.63, 0.69, 0.21, 0, 2.23, -5.7+i*0.44, P.gold);
  group.add(b.mesh(MAT));
  // 主旋翼与尾桨单独成网格，需要转动
  const rb = new GeoBuilder().at(0, 0, 0, 0);
  rb.box(10.6, 0.12, 0.55, 0, 0, 0, DARK); rb.box(0.55, 0.12, 10.6, 0, 0, 0, DARK);
  for (const s of [-1, 1]) {                                          // 桨尖警示色
    rb.box(0.9, 0.14, 0.58, s * 4.85, 0, 0, ORANGE); rb.box(0.58, 0.14, 0.9, 0, 0, s * 4.85, ORANGE);
  }
  rb.cyl(0.5, 0.5, 0.2, 0, 0.1, 0, METAL, 10);
  const rotor = rb.mesh(MAT);
  rotor.position.set(0, 5.15, 0.3);
  group.add(rotor);
  const tb = new GeoBuilder().at(0, 0, 0, 0);
  tb.box(0.1, 2.1, 0.32, 0, -1.05, 0, DARK); tb.box(0.1, 0.32, 2.1, 0, -0.16, 0, DARK);
  tb.cyl(0.2, 0.2, 0.2, 0, -0.1, 0, METAL, 8);
  const tail = tb.mesh(MAT);
  tail.position.set(0.42, 3.3, -6.5);
  group.add(tail);
  scene.add(group);
  return { group, rotor, tail };
}

function createHeli(scene, grid, start) {
  const model = buildHeliModel(scene);
  const group = model.group;
  const h = { group, pos: new THREE.Vector3(start.x, 0, start.z), yaw: start.yaw || 0, speed: 0, vy: 0, steer: 0, pitch: 0, roll: 0, landed: true, camDist: HELI_DIMS.camDist, camH: HELI_DIMS.camH };
  h.pos.y = Math.max(getHeight(h.pos.x, h.pos.z), waterLevelAt(h.pos.x, h.pos.z));

  // 脚下这块地能不能停：不能有水、不能太陡、不能压到建筑或树
  function canLand(x, z) {
    return grid.clearPad(x,z,6,0.25);
  }
  h.canLand = canLand;

  // 只按旋翼覆盖范围内的楼顶、树冠与地表留出净空。
  function minHeight(x, z) {
    const ground = Math.max(getHeight(x, z), waterLevelAt(x, z));
    const top=grid.top(x,z,6,ground+1.28);
    const minY=Math.max(ground,top+1,grid.dry(x,z)?ground:ground+2);
    return {ground,minY};
  }
  h.minHeight = minHeight;

  h.step = function (dt, keys) {
    // 垂直：↑ 上升、↓ 下降，松开就悬停
    const vyIn = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    h.vy=approachSpeed(h.vy,vyIn>0?HELI_DIMS.vy:vyIn*5*VEHICLE_SPEED,5*VEHICLE_SPEED,dt);
    // 反向先制动，松开操纵杆后逐渐恢复悬停。
    const target=keys.brake?-HELI_DIMS.maxR:keys.boost?HELI_DIMS.maxF:0;
    const accel=target*h.speed<0?HELI_DIMS.brake:
      target<0?HELI_DIMS.reverse:target>0?HELI_DIMS.acc:HELI_DIMS.drag;
    h.speed=approachSpeed(h.speed,target,accel,dt);
    const steerIn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    h.steer = lerp(h.steer, steerIn, 1 - Math.exp(-dt * 10));
    h.yaw += h.steer * HELI_DIMS.turn*(1-.5*smoothstep(0,HELI_DIMS.maxF,Math.abs(h.speed))) * dt;

    const dist = h.speed * dt, steps = Math.max(1, Math.ceil(Math.abs(dist) / 1.2));
    const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    for (let i = 0; i < steps; i++) { h.pos.x += (fx * dist) / steps; h.pos.z += (fz * dist) / steps; }

    const { ground, minY } = minHeight(h.pos.x, h.pos.z);
    h.pos.y += h.vy * dt;
    if (h.pos.y <= minY) { h.pos.y = minY; if (h.vy < 0) h.vy = 0; }
    if (h.pos.y > 600) { h.pos.y = 600; if (h.vy > 0) h.vy = 0; }
    h.landed = h.pos.y - ground < 0.3 && Math.abs(h.speed) < 1.5 && canLand(h.pos.x,h.pos.z);

    // 前进时低头、转弯时侧倾
    h.pitch = lerp(h.pitch, clamp(h.speed / HELI_DIMS.maxF, -0.3, 1) * 0.22, 1 - Math.exp(-dt * 3));
    h.roll = lerp(h.roll, -h.steer * 0.25 * clamp(Math.abs(h.speed) / 10, 0.3, 1), 1 - Math.exp(-dt * 4));
  };

  // spin：旋翼转速（停着不转，驾驶时高速转）
  h.sync = function (dt, spin) {
    model.rotor.rotation.y += dt * spin;
    model.tail.rotation.x += dt * spin * 1.6;
    group.position.copy(h.pos);
    group.rotation.set(h.pitch, h.yaw, h.roll);
  };
  h.sync(0, 0);
  return h;
}
