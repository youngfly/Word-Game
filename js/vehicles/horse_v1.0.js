/* 云端漫游 v1.0 · 马匹：地面载具（走路、小跑、奔跑），碰撞规则与汽车一致；骑手只在玩家骑马时出现 */
'use strict';

const HORSE_DIMS = vehicleDynamics({ height:6.15, HW: 0.9, HL: 1.9, wheelR: 1, steerWheels: [], maxF: 6.5, maxR: 1.4, maxBoost: 15, acc: 4.3, brake: 4.2, reverse: 2.6, drag: 1.5, resistance: .003, radius: 2.5, turn: 2.65, lean: 0, camDist: 12, camH: 5.5, lampZ: 0, lampY: 0 });

function buildHorseModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const COAT = col(0x9c6b43), COAT_D = col(0x7d5231), COAT_L = col(0xb8834f), MANE = col(0x3a2a1e), HOOF = col(0x2a2420);
  const SADDLE = col(0xc9432f), SADDLE_D = col(0xa33320), BLANKET = col(0xffd23f), BLANKET_D = col(0xe0b820), NOSE = col(0xe8c7a6);
  const LEATHER = col(0x6b4a2a);
  const b = new CurvedBuilder().at(0, 0, 0, 0);
  // 躯干：胸、腹、臀，分段做出起伏
  b.bevel(1.3, 1.4, 3.0, 0, 1.9, -0.1, COAT);                                 // 躯干
  b.bevel(1.42, 1.2, 1.0, 0, 2.0, 1.15, COAT);                                // 前胸
  b.bevel(1.38, 1.25, 1.0, 0, 1.95, -1.25, COAT);                             // 后臀
  b.bevel(1.2, 0.3, 2.6, 0, 1.7, -0.1, COAT_L);                               // 腹部
  // 脖子：两段斜向上
  b.bevel(0.95, 1.2, 1.0, 0, 2.9, 1.2, COAT);
  b.bevel(0.85, 1.0, 0.9, 0, 3.6, 1.55, COAT);
  // 头：脸 + 口鼻 + 鼻孔 + 眼睛 + 耳朵
  b.bevel(0.78, 0.85, 1.1, 0, 3.75, 1.95, COAT);                              // 头
  b.bevel(0.62, 0.55, 0.9, 0, 3.65, 2.75, NOSE);                              // 口鼻
  b.bevel(0.66, 0.2, 0.3, 0, 3.9, 2.6, COAT_L);                               // 鼻梁
  for (const sx of [-1, 1]) {
    b.ball(0.07, sx * 0.2, 3.82, 3.15, P.dark, 1, 1, 1, 0);                 // 鼻孔
    b.ball(0.09, sx * 0.4, 4.2, 2.3, P.dark, 1, 1, 1, 0);                   // 眼睛
    b.ball(0.05, sx * 0.42, 4.23, 2.34, P.white, 1, 1, 1, 0);               // 眼白
    b.box(0.2, 0.45, 0.2, sx * 0.27, 4.5, 1.65, COAT_D);                    // 耳朵
    b.box(0.12, 0.3, 0.12, sx * 0.27, 4.55, 1.7, col(0xe8a08a));            // 耳朵内侧
  }
  b.bevel(0.3, 0.5, 0.3, 0, 4.45, 1.9, MANE);                                 // 额发
  for (const s of [-1, 1]) {
    b.bevel(0.28, 0.65, 0.74, s*0.72, 2.55, -0.82, LEATHER);
    b.bevel(0.32, 0.27, 0.78, s*0.72, 2.96, -0.82, COAT_L);
    b.box(0.04, 0.16, 0.14, s*0.89, 2.88, -0.82, P.gold);
  }
  // 鬃毛：沿脖子分四段
  for (let i = 0; i < 4; i++) b.bevel(0.26, 0.55, 0.42, 0, 3.0 + i * 0.45, 0.95 + i * 0.2, MANE);
  // 尾巴：根 + 三段渐细
  b.bevel(0.38, 0.5, 0.42, 0, 2.9, -1.85, MANE);
  b.bevel(0.34, 0.7, 0.38, 0, 2.2, -1.95, MANE);
  b.bevel(0.28, 0.7, 0.32, 0, 1.55, -2.0, MANE);
  b.bevel(0.2, 0.5, 0.24, 0, 1.1, -2.0, MANE);
  // 鞍毯、马鞍、脚蹬、肚带
  b.bevel(1.44, 0.3, 1.6, 0, 3.3, -0.3, BLANKET);                             // 鞍毯
  b.box(1.46, 0.12, 1.62, 0, 3.22, -0.3, BLANKET_D);                        // 鞍毯花边
  b.bevel(1.0, 0.3, 1.0, 0, 3.5, -0.3, SADDLE);                               // 马鞍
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
  group.add(b.mesh(SOFT_MAT));
  // 前腿以腕关节向前折，后腿在膝关节和跗关节形成反向的两道弯。
  const legs=[];
  const hoofHeight=.22;
  for(const front of [true,false]) for(const side of [-1,1]) {
    const tag=(side<0?'左':'右')+(front?'前':'后');
    const segment=(parent,name,x,y,z,draw)=>{
      const part=new CurvedBuilder();
      draw(part);
      const mesh=part.mesh(SOFT_MAT);
      mesh.name=tag+name;
      mesh.position.set(x,y,z);
      parent.add(mesh);
      return mesh;
    };
    const thigh=front?null:segment(group,'大腿',side*.45,1.9,-1.2,g=>{
      g.bevel(.53,.81,.66,0,-.66,0,COAT);
      g.ball(.24,0,-.59,0,COAT,1,1,1.1);
    });
    const upper=front ? .92 : .68, lower=front ? .78 : .64;
    const arm=segment(thigh||group,front?'上段':'膝关节',front?side*.45:0,front?1.9:-.59,front?1:0,g=>{
      g.cyl(front ? .235 : .205,.146,upper,0,-upper,0,COAT,9);
      g.ball(.184,0,-upper,0,COAT_D,.95,1.12,1.06);
    });
    const joint=segment(arm,front?'腕关节':'跗关节',0,-upper,0,g=>{
      g.cyl(.137,.114,lower,0,-lower,0,COAT,8);
      g.ball(.146,0,-lower,0,COAT_L,1,1.04,1);
    });
    const hoof=segment(joint,'蹄',0,-lower,0,g=>{
      g.cyl(.136,.159,.13,0,-.13,.022,COAT_L,8);
      g.bevel(.34,.16,.41,0,-hoofHeight,.068,HOOF);
    });
    legs.push({front,side,thigh,arm,joint,hoof,upper,lower});
  }
  const rider = buildRider(group, 'horse');
  scene.add(group);
  const seatY=rider.position.y;
  let phase=0, effort=0, gallop=0;
  return {
    group, wheels: [], rider,
    animate(dt, v) {
      const speed=Math.abs(v.speed), blend=1-Math.exp(-dt*12);
      effort=lerp(effort,Math.min(speed/8,1),blend);
      gallop=lerp(gallop,smoothstep(7,HORSE_DIMS.maxF,speed),blend);
      if(effort<.001 && !speed) effort=0;
      // 高速时主要加大步幅，限制步频，避免冲刺时快速抖动。
      phase+=Math.sign(v.speed)*dt*14*Math.tanh(speed/11);
      const stride=effort*(.58+.48*gallop);
      const beat=lerp(.045*Math.cos(2*phase),-.13*Math.cos(phase+1.43),gallop);
      const lift=effort*beat;
      // 只移动模型，碰撞位置和跟随镜头不参与马背起伏。
      group.position.y+=lift;
      rider.position.y=seatY-.28*lift;
      rider.rotation.x=effort*gallop*(.12+.035*Math.cos(phase));
      for(const {front,side,thigh,arm,joint,hoof,upper,lower} of legs) {
        // 小跑对角着地，疾驰时后蹄先蹬，前蹄随后着地，两侧略微错开。
        const offset=(front?0:Math.PI)+(side>0?Math.PI:0);
        const lead=(front?0:2.18)+(side>0 ? .69 : 0);
        const angle=phase+lerp(offset,lead,gallop);
        const swing=Math.sin(angle), contact=Math.cos(angle);
        const fold=(1-smoothstep(-.94,.02+.58*gallop,contact))*effort;
        // 收腿经过腹下时缩短内侧行程，给同侧的另一只蹄留出空间。
        let forward=-stride*swing;
        if(front ? forward<0 : forward>0) forward*=1-.24*gallop*swing*swing;
        let down=1.9+lift-hoofHeight-fold*(.36+.35*gallop);
        let hip=0;
        if(thigh) {
          hip=-.46+.42*effort*swing-.42*fold;
          thigh.rotation.x=hip;
          forward+=.59*Math.sin(hip);
          down-=.59*Math.cos(hip);
        }
        // 从抬蹄轨迹反求两段骨骼的转角，伸展到极限时让蹄自然离地。
        const bend=(front?1:-1)*Math.acos(clamp(
          (forward*forward+down*down-upper*upper-lower*lower)/(2*upper*lower),-1,1));
        const pitch=-Math.atan2(forward,down)-Math.atan2(lower*Math.sin(bend),upper+lower*Math.cos(bend));
        arm.rotation.x=pitch-hip;
        joint.rotation.x=bend;
        hoof.rotation.x=fold*(.62+.37*swing)-pitch-bend;
      }
    },
  };
}

function createHorse(scene, grid, start, blockers) { return createVehicle(scene, grid, start, buildHorseModel(scene), HORSE_DIMS, blockers || []); }
