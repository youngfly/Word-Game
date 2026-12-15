/* 云端漫游 v1.0 · 马匹：地面载具（走路、小跑、奔跑），碰撞规则与汽车一致；骑手只在玩家骑马时出现 */
'use strict';

const HORSE_DIMS = { HW: 0.9, HL: 1.9, wheelR: 1, steerWheels: [], maxF: 18, maxR: 6, maxBoost: 27, acc: 12, brake: 30, reverse: 8, drag: 6, turn: 2.0, lean: 0, camDist: 12, camH: 5.5, lampZ: 0, lampY: 0 };

function buildHorseModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const COAT = col(0x9c6b43), COAT_D = col(0x7d5231), COAT_L = col(0xb8834f), MANE = col(0x3a2a1e), HOOF = col(0x2a2420);
  const SADDLE = col(0xc9432f), SADDLE_D = col(0xa33320), BLANKET = col(0xffd23f), BLANKET_D = col(0xe0b820), NOSE = col(0xe8c7a6);
  const SKIN = col(0xf7c9a3), SKIN_D = col(0xe0a87a), SHIRT = col(0xf2703f), SHIRT_D = col(0xd95a2a), PANTS = col(0x4f6b8f), PANTS_D = col(0x3a5270);
  const CAP = col(0xffd23f), CAP_D = col(0xe0b820), HAIR = col(0x5a3a20), SHOE = col(0x3a2a1e), LEATHER = col(0x6b4a2a);
  const b = new GeoBuilder().at(0, 0, 0, 0);
  // 躯干：胸、腹、臀，分段做出起伏
  b.box(1.3, 1.4, 3.0, 0, 1.9, -0.1, COAT);                                 // 躯干
  b.box(1.42, 1.2, 1.0, 0, 2.0, 1.15, COAT);                                // 前胸
  b.box(1.38, 1.25, 1.0, 0, 1.95, -1.25, COAT);                             // 后臀
  b.box(1.2, 0.3, 2.6, 0, 1.7, -0.1, COAT_L);                               // 腹部
  // 脖子：两段斜向上
  b.box(0.95, 1.2, 1.0, 0, 2.9, 1.2, COAT);
  b.box(0.85, 1.0, 0.9, 0, 3.6, 1.55, COAT);
  // 头：脸 + 口鼻 + 鼻孔 + 眼睛 + 耳朵
  b.box(0.78, 0.85, 1.1, 0, 3.75, 1.95, COAT);                              // 头
  b.box(0.62, 0.55, 0.9, 0, 3.65, 2.75, NOSE);                              // 口鼻
  b.box(0.66, 0.2, 0.3, 0, 3.9, 2.6, COAT_L);                               // 鼻梁
  for (const sx of [-1, 1]) {
    b.ball(0.07, sx * 0.2, 3.82, 3.15, P.dark, 1, 1, 1, 0);                 // 鼻孔
    b.ball(0.09, sx * 0.4, 4.2, 2.3, P.dark, 1, 1, 1, 0);                   // 眼睛
    b.ball(0.05, sx * 0.42, 4.23, 2.34, P.white, 1, 1, 1, 0);               // 眼白
    b.box(0.2, 0.45, 0.2, sx * 0.27, 4.5, 1.65, COAT_D);                    // 耳朵
    b.box(0.12, 0.3, 0.12, sx * 0.27, 4.55, 1.7, col(0xe8a08a));            // 耳朵内侧
  }
  b.box(0.3, 0.5, 0.3, 0, 4.45, 1.9, MANE);                                 // 额发
  // 鬃毛：沿脖子分四段
  for (let i = 0; i < 4; i++) b.box(0.26, 0.55, 0.42, 0, 3.0 + i * 0.45, 0.95 + i * 0.2, MANE);
  // 尾巴：根 + 三段渐细
  b.box(0.38, 0.5, 0.42, 0, 2.9, -1.85, MANE);
  b.box(0.34, 0.7, 0.38, 0, 2.2, -1.95, MANE);
  b.box(0.28, 0.7, 0.32, 0, 1.55, -2.0, MANE);
  b.box(0.2, 0.5, 0.24, 0, 1.1, -2.0, MANE);
  // 鞍毯、马鞍、脚蹬、肚带
  b.box(1.44, 0.3, 1.6, 0, 3.3, -0.3, BLANKET);                             // 鞍毯
  b.box(1.46, 0.12, 1.62, 0, 3.22, -0.3, BLANKET_D);                        // 鞍毯花边
  b.box(1.0, 0.3, 1.0, 0, 3.5, -0.3, SADDLE);                               // 马鞍
  b.box(0.8, 0.25, 0.3, 0, 3.65, 0.15, SADDLE_D);                           // 前鞍桥
  b.box(0.9, 0.3, 0.3, 0, 3.65, -0.75, SADDLE_D);                           // 后鞍桥
  b.box(1.36, 0.15, 0.2, 0, 2.3, -0.3, LEATHER);                            // 肚带
  for (const sx of [-1, 1]) {
    b.box(0.08, 1.1, 0.08, sx * 0.72, 2.5, -0.3, LEATHER);                  // 脚蹬带
    b.box(0.3, 0.1, 0.4, sx * 0.72, 2.42, -0.3, col(0xc9ccd4));             // 脚蹬
  }
  // 笼头与缰绳
  b.box(0.82, 0.12, 0.12, 0, 3.95, 2.3, LEATHER);                           // 鼻革
  b.box(0.82, 0.12, 0.12, 0, 4.2, 1.75, LEATHER);                           // 项革
  for (const sx of [-1, 1]) b.box(0.06, 0.06, 1.9, sx * 0.42, 3.75, 1.2, LEATHER);   // 缰绳
  group.add(b.mesh(MAT));
  // 四条腿单独成网格：原点在髋部，带膝关节和蹄子，走动时对角腿同相摆动
  const leg = (x, z) => {
    const lb = new GeoBuilder().at(0, 0, 0, 0);
    lb.box(0.38, 0.75, 0.42, 0, -0.75, 0, COAT);                            // 大腿
    lb.box(0.34, 0.2, 0.38, 0, -0.95, 0, COAT_D);                           // 膝关节
    lb.box(0.28, 0.7, 0.3, 0, -1.6, 0, COAT);                               // 小腿
    lb.box(0.3, 0.18, 0.32, 0, -1.72, 0, COAT_L);                           // 球节
    lb.box(0.34, 0.22, 0.36, 0, -1.9, 0, HOOF);                             // 蹄子
    const m = lb.mesh(MAT);
    m.position.set(x, 1.9, z);
    group.add(m);
    return m;
  };
  const legs = [leg(-0.45, 1.0), leg(0.45, 1.0), leg(-0.45, -1.2), leg(0.45, -1.2)];
  // 骑手（与步行的小人是同一身打扮）
  const rb = new GeoBuilder().at(0, 0, 0, 0);
  rb.box(0.9, 1.1, 0.55, 0, 3.8, -0.3, SHIRT);                              // 上身
  rb.box(0.95, 0.15, 0.58, 0, 4.75, -0.3, SHIRT_D);                         // 衣领
  for (const sx of [-1, 1]) {
    rb.box(0.36, 0.95, 0.4, sx * 0.62, 2.75, -0.1, PANTS);                  // 垂在两侧的腿
    rb.box(0.36, 0.2, 0.5, sx * 0.62, 2.6, 0.0, SHOE);                      // 鞋
    rb.box(0.26, 0.26, 0.9, sx * 0.55, 4.35, 0.25, SHIRT);                  // 手臂
    rb.box(0.22, 0.22, 0.3, sx * 0.55, 4.3, 0.85, SKIN_D);                  // 手
  }
  rb.cyl(0.22, 0.24, 0.35, 0, 4.85, -0.3, SKIN, 8);                         // 脖子
  rb.ball(0.5, 0, 5.5, -0.3, SKIN, 1, 1, 1, 1);                             // 脸
  rb.ball(0.52, 0, 5.58, -0.38, HAIR, 1, 0.85, 1, 1);                       // 头发
  for (const sx of [-1, 1]) rb.ball(0.07, sx * 0.18, 5.62, 0.12, P.dark, 1, 1, 1, 0);   // 眼睛
  rb.ball(0.53, 0, 5.65, -0.34, CAP, 1, 0.7, 1, 1);                         // 帽身
  rb.box(0.75, 0.08, 0.5, 0, 5.55, 0.12, CAP);                              // 帽檐
  rb.box(0.75, 0.04, 0.3, 0, 5.58, 0.12, CAP_D);
  rb.ball(0.1, 0, 5.85, -0.4, col(0xf25f4c), 1, 1, 1, 1);                   // 帽顶小球
  const rider = rb.mesh(MAT);
  group.add(rider);
  scene.add(group);
  let phase = 0;
  return {
    group, wheels: [], rider,
    animate(dt, v) {                                                         // 速度越快摆得越大
      const k = clamp(Math.abs(v.speed) / 8, 0, 1);
      phase += Math.abs(v.speed) * dt * 0.9;
      const sw = Math.sin(phase) * k * 0.7;
      legs[0].rotation.x = sw; legs[3].rotation.x = sw;
      legs[1].rotation.x = -sw; legs[2].rotation.x = -sw;
    },
  };
}

function createHorse(scene, grid, start, blockers) { return createVehicle(scene, grid, start, buildHorseModel(scene), HORSE_DIMS, blockers || []); }
