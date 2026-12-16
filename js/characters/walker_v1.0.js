/* 云端漫游 v1.0 · 行人：在机场出生的人物，可在地面行走（碰撞规则与载具一致，另外会被停着的载具挡住） */
'use strict';

function buildPerson(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const SKIN = col(0xf7c9a3), SKIN_D = col(0xe0a87a), SHIRT = col(0xf2703f), SHIRT_D = col(0xd95a2a);
  const PANTS = col(0x4f6b8f), PANTS_D = col(0x3a5270), CAP = col(0xffd23f), CAP_D = col(0xe0b820);
  const HAIR = col(0x5a3a20), SHOE = col(0x3a2a1e), SHOE_D = col(0x2a1a0e);
  const b = new GeoBuilder().at(0, 0, 0, 0);

  // 躯干：上身 + 衣领 + 腰带（上身从腰 1.15 到肩 2.15）
  b.bevel(0.9, 1.0, 0.55, 0, 1.15, 0, SHIRT);                           // 上身
  b.box(0.95, 0.13, 0.58, 0, 2.02, 0, SHIRT_D);                       // 衣领
  b.box(0.95, 0.2, 0.6, 0, 1.1, 0, PANTS);                            // 腰带
  b.box(0.15, 0.15, 0.05, 0, 1.12, 0.31, col(0xc9a832));              // 皮带扣

  // 脖子
  b.cyl(0.2, 0.23, 0.25, 0, 2.13, 0, SKIN, 8);

  // 头：脸 + 头发 + 耳朵 + 眼睛 + 鼻子 + 嘴（头心在 2.8，脖子以上）
  b.ball(0.5, 0, 2.8, 0, SKIN, 1, 1, 1, 1);                           // 脸
  b.ball(0.52, 0, 2.81, -0.08, HAIR, 1, 0.72, 1, 1);                 // 头发（后脑）
  b.ball(0.45, 0, 2.95, 0.15, HAIR, 1, 0.7, 0.9, 1);                 // 头发（头顶）
  for (const sx of [-1, 1]) {
    b.ball(0.12, sx * 0.48, 2.8, 0, SKIN_D, 1, 0.8, 0.9, 1);          // 耳朵
    b.ball(0.07, sx * 0.18, 2.95, 0.42, P.dark, 1, 1, 1, 0);          // 眼睛
    b.ball(0.04, sx * 0.12, 2.92, 0.44, P.white, 1, 1, 1, 0);         // 眼白
  }
  b.box(0.12, 0.15, 0.1, 0, 2.7, 0.48, SKIN_D);                       // 鼻子
  b.box(0.2, 0.06, 0.05, 0, 2.55, 0.47, col(0xc97070));               // 嘴

  // 帽子：帽身 + 帽檐 + 帽顶装饰
  b.ball(0.56, 0, 3.01, -0.04, CAP, 1, 0.67, 1, 2);                   // 帽身
  b.bevel(0.75, 0.08, 0.5, 0, 2.85, 0.42, CAP);                         // 帽檐
  b.box(0.75, 0.04, 0.3, 0, 2.88, 0.42, CAP_D);                       // 帽檐下沿
  b.ball(0.1, 0, 3.38, -0.1, col(0xf25f4c), 1, 1, 1, 1);              // 帽顶小球

  // 帆布背包、卷毯与皮扣
  const canvas = col(0x247f83), seam = col(0x174659);
  b.bevel(0.77, 0.82, 0.38, 0, 1.26, -0.41, seam);
  b.bevel(0.71, 0.72, 0.32, 0, 1.31, -0.48, canvas);
  b.bevel(0.56, 0.31, 0.13, 0, 1.36, -0.66, seam);
  b.bevel(0.58, 0.13, 0.15, 0, 1.57, -0.66, canvas);
  b.box(0.12, 0.09, 0.03, 0, 1.54, -0.74, P.gold);
  b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.88, 12), P.wallCream, b.xf(0, 2.02, -0.49, 0, 0, Math.PI/2));
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12), P.woodD, b.xf(s*0.24, 2.02, -0.49, 0, 0, Math.PI/2));
    b.bevel(0.11, 0.82, 0.1, s*0.31, 1.34, 0.26, seam);
    b.box(0.12, 0.08, 0.11, s*0.31, 1.62, 0.26, P.gold);
  }
  group.add(b.mesh(MAT));

  // 四肢：髋/肩 → 膝/肘 → 踝/腕，逐级嵌套，走路时关节依次摆动
  const joint = (parent, x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g); return g; };
  const part = (parent, fn) => { const lb = new GeoBuilder().at(0, 0, 0, 0); fn(lb); parent.add(lb.mesh(MAT)); };
  const leg = (sx) => {
    const hip = joint(group, sx * 0.24, 1.15);
    part(hip, (lb) => lb.bevel(0.38, 0.55, 0.4, 0, -0.55, 0, PANTS));                   // 大腿
    const knee = joint(hip, 0, -0.55);
    part(knee, (lb) => { lb.box(0.34, 0.42, 0.36, 0, -0.42, 0, PANTS_D); lb.box(0.36, 0.08, 0.38, 0, -0.45, 0, PANTS); });   // 小腿 + 裤脚
    const ankle = joint(knee, 0, -0.45);
    part(ankle, (lb) => { lb.bevel(0.36, 0.15, 0.5, 0, -0.15, 0.06, SHOE); lb.box(0.38, 0.06, 0.52, 0, -0.15, 0.06, SHOE_D); });   // 鞋
    return { hip, knee, ankle };
  };
  const arm = (sx) => {
    const shoulder = joint(group, sx * 0.62, 2.0);
    part(shoulder, (lb) => { lb.bevel(0.26, 0.42, 0.28, 0, -0.42, 0, SHIRT); lb.box(0.28, 0.1, 0.3, 0, -0.1, 0, SHIRT_D); });   // 上臂 + 袖口
    const elbow = joint(shoulder, 0, -0.42);
    part(elbow, (lb) => lb.box(0.22, 0.4, 0.24, 0, -0.4, 0, SKIN));                  // 前臂
    const wrist = joint(elbow, 0, -0.4);
    part(wrist, (lb) => lb.box(0.2, 0.2, 0.2, 0, -0.2, 0, SKIN_D));                  // 手
    return { shoulder, elbow, wrist };
  };
  const legL = leg(-1), legR = leg(1), armL = arm(-1), armR = arm(1);

  scene.add(group);
  return { group, legL, legR, armL, armR };
}

// 同一个角色骨架，通过髋、膝和肩部的姿态适配不同坐骑。
function buildRider(parent, mount) {
  const p = buildPerson(parent), horse = mount === 'horse';
  p.group.position.set(0,horse ? 2.68 : 0.48,horse ? -0.3 : -0.68);
  if (!horse) p.group.rotation.x=0.36;
  for (const [leg, arm, side] of [[p.legL,p.armL,-1], [p.legR,p.armR,1]]) {
    leg.hip.position.x = side * (horse ? 0.53 : 0.38);
    leg.hip.rotation.set(horse ? -0.69 : -1.12, 0, side * (horse ? 0.6 : 0.35));
    leg.knee.rotation.set(horse ? 0.9 : 1.4, 0, -leg.hip.rotation.z);
    arm.shoulder.rotation.x = horse ? -1.08 : -1.48;
    arm.elbow.rotation.x = -0.38;
  }
  p.group.visible = false;
  return p.group;
}

function createWalker(scene, grid, start, blockers) {
  const model = buildPerson(scene);
  const group = model.group;
  const HW = 0.5;
  const w = { group, pos: new THREE.Vector3(start.x, 0, start.z), yaw: start.yaw || 0, speed: 0, camDist: 9, camH: 4.6, blocked: false, phase: 0 };
  w.pos.y = grid.ground(w.pos.x, w.pos.z);

  // 这个位置能不能站：不能进水、不能太陡、不能压到建筑或树、不能撞上停着的载具
  function canStand(x, z) {
    if (Math.hypot(x, z) > LIMIT - 40) return false;                   // 世界边缘
    if (!grid.dry(x,z) || grid.slope(x,z)>0.95) return false;
    return !grid.solid(x,z,HW,3.45) && !parkedOverlap(blockers,x,z,HW);
  }
  w.canStand = canStand;

  w.step = function (dt, keys) {
    const max = keys.boost ? 15 : 8;                                   // 走路 / 跑步
    if (keys.up) w.speed = lerp(w.speed, max, 1 - Math.exp(-dt * 8));
    else if (keys.down) w.speed = lerp(w.speed, -max * 0.6, 1 - Math.exp(-dt * 8));
    else w.speed = lerp(w.speed, 0, 1 - Math.exp(-dt * 10));
    w.yaw += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * 2.4 * dt;

    // 前进拆成小步，撞上东西就沿着它滑
    const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw);
    const dist = w.speed * dt, steps = Math.max(1, Math.ceil(Math.abs(dist) / 0.6));
    let hit = false;
    for (let i = 0; i < steps; i++) {
      const sx = (fx * dist) / steps, sz = (fz * dist) / steps;
      if (canStand(w.pos.x + sx, w.pos.z + sz)) { w.pos.x += sx; w.pos.z += sz; }
      else if (canStand(w.pos.x + sx, w.pos.z)) { w.pos.x += sx; hit = true; }
      else if (canStand(w.pos.x, w.pos.z + sz)) { w.pos.z += sz; hit = true; }
      else { hit = true; break; }
    }
    if (hit) w.speed *= 0.6;
    w.blocked = hit;
    w.pos.y = grid.ground(w.pos.x, w.pos.z);
  };

  w.sync = function (dt, suspended = false) {
    const k = clamp(Math.abs(w.speed) / 8, 0, 1);
    w.phase += Math.abs(w.speed) * dt * 1.15;
    const sw = Math.sin(w.phase) * k * 0.75;                           // 迈腿摆臂
    const knee = Math.max(0, Math.sin(w.phase + 1.2)) * k * 0.9;       // 抬腿时膝盖弯曲
    const elbow = (0.35 + Math.max(0, Math.sin(w.phase * 1 + 0.8)) * 0.5) * k;   // 跑步时手肘弯曲
    for (const [leg, s] of [[model.legL, 1], [model.legR, -1]]) {
      leg.hip.rotation.x = sw * s;
      leg.knee.rotation.x = -knee * Math.max(0, s * Math.sin(w.phase)) ;
      leg.ankle.rotation.x = knee * 0.3;
    }
    for (const [arm, s] of [[model.armL, -1], [model.armR, 1]]) {
      arm.shoulder.rotation.x = sw * s * 0.8;
      arm.elbow.rotation.x = elbow;
      arm.wrist.rotation.x = 0;
    }
    if (suspended) {
      for (const arm of [model.armL,model.armR]) {
        arm.shoulder.rotation.x = -2.42;
        arm.elbow.rotation.x = -0.68;
      }
      for (const leg of [model.legL,model.legR]) {
        leg.hip.rotation.x = -0.58;
        leg.knee.rotation.x = 0.94;
      }
    }
    group.position.set(w.pos.x, w.pos.y + Math.abs(Math.sin(w.phase)) * 0.12 * k, w.pos.z);
    group.rotation.set(0, w.yaw, 0);
  };
  w.sync(0);
  return w;
}
