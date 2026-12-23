/* 云端漫游 v1.0 · 小飞机模型（机头朝 +Z，暖色圆润造型） */
'use strict';

function buildPlane(scene) {
  const Y = col(0xffc533), Y_D = col(0xe0a820), R = col(0xf2543d), R_D = col(0xc93a25), W = col(0xfff6e5), D = col(0x3b3f4a), G = col(0x9adcf5), G_D = col(0x5fb4d8), METAL = col(0xd9d4c8);
  const b = new CurvedBuilder().at(0, 0, 0);
  // 机身与收窄的机尾
  b.add(new THREE.CapsuleGeometry(1.15, 4.0, 5, 12).rotateX(Math.PI / 2), Y);
  b.add(new THREE.ConeGeometry(1.13, 3.0, 12).rotateX(-Math.PI / 2), Y, b.xf(0, 0, -3.7));
  b.box(0.5, 0.12, 5.0, 0, 1.08, -0.6, Y_D);                     // 机背脊线
  b.box(0.5, 0.1, 3.6, 0, -1.12, 0.2, Y_D);                      // 机腹
  // 红色机头、整流罩环与桨毂
  b.ball(1.22, 0, 0, 2.45, R, 1, 1, 0.85, 2);
  b.add(new THREE.CylinderGeometry(1.2, 1.24, 0.5, 14).rotateX(Math.PI / 2), R_D, b.xf(0, 0, 2.95));   // 整流罩环
  b.add(new THREE.CylinderGeometry(0.9, 1.15, 0.5, 14).rotateX(Math.PI / 2), METAL, b.xf(0, 0, 3.3));   // 整流罩前缘
  b.add(new THREE.ConeGeometry(0.5, 1.0, 10).rotateX(Math.PI / 2), D, b.xf(0, 0, 3.9));
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 8).rotateX(Math.PI / 2), METAL, b.xf(sx * 0.75, -0.75, 2.3));   // 排气管
  // 座舱罩：玻璃 + 窗框
  b.ball(0.95, 0, 0.92, 0.4, G, 0.95, 0.85, 1.6, 2);
  b.ball(0.6, 0, 1.25, 0.9, G_D, 0.9, 0.5, 1.2, 2);              // 玻璃高光
  b.box(1.9, 0.1, 0.12, 0, 0.85, 1.25, D);                       // 前窗框
  b.box(1.9, 0.1, 0.12, 0, 0.85, -0.55, D);                      // 后窗框
  for (const sx of [-1, 1]) b.box(0.1, 0.75, 0.12, sx * 0.9, 0.35, 0.35, D);   // 侧窗框
  // 弧形座舱骨架
  for (const z of [-0.24, 1.04]) {
    b.add(new THREE.TorusGeometry(0.84, 0.045, 6, 20, Math.PI), D, b.xf(0, 0.92, z, 0, 0, 0, 1, 0.9, 1));
  }
  for (const s of [-1, 1]) {
    for (const [radius, y, c] of [[0.65,-0.25,W],[0.47,-0.24,D],[0.28,-0.23,Y]]) {
      b.cyl(radius, radius, 0.012, s*5.45, y, 0.5, c, 24);
    }
    for (let i = 0; i < 5; i++) b.box(0.07, 0.36, 0.085, s*1.14, -0.16, 1.42+i*0.14, D);
  }
  // 主翼（带圆角翼尖、白色条纹、襟翼与副翼）
  b.box(10.5, 0.24, 2.3, 0, -0.5, 0.5, R);
  for (const sx of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(1.15, 1.15, 0.24, 12), R, b.xf(sx * 5.25, -0.38, 0.5));
    b.box(0.7, 0.27, 2.34, sx * 3.3, -0.515, 0.5, W);
    b.box(0.26, 0.27, 2.36, sx * 4.6, -0.515, 0.5, Y);            // 翼尖黄条
    b.box(3.6, 0.1, 0.5, sx * 3.0, -0.42, 1.5, R_D);              // 副翼
    b.box(1.6, 0.1, 0.5, sx * 1.6, -0.42, -0.5, R_D);             // 襟翼
    b.box(0.12, 0.9, 0.12, sx * 1.9, -1.3, 0.9, D);               // 翼撑
    b.ball(0.12, sx * 5.25, -0.38, 1.6, sx < 0 ? col(0xff3b30) : col(0x34c759), 1, 1, 1, 0);   // 航行灯
  }
  b.cyl(0.05, 0.05, 1.2, 0, -0.55, 1.9, METAL, 5);                // 空速管
  // 尾翼
  b.box(4.4, 0.2, 1.5, 0, 0.1, -4.0, R);
  for (const sx of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 10), R, b.xf(sx * 2.2, 0.2, -4.0));
    b.box(0.4, 0.23, 1.52, sx * 1.5, 0.09, -4.0, W);
  }
  b.box(0.24, 2.0, 1.5, 0, 0.3, -4.1, R);
  b.box(0.27, 0.4, 1.52, 0, 1.45, -4.1, W);
  b.box(0.28, 0.3, 0.5, 0, 1.0, -4.75, R_D);                     // 方向舵
  // 起落架：支柱 + 轮罩 + 机轮
  for (const sx of [-1, 1]) {
    b.cyl(0.12, 0.12, 1.3, sx * 1.3, -1.75, 0.9, D, 6);
    b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), D, b.xf(sx * 1.3, -1.8, 0.9, 0, 0, Math.PI / 2));
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.44, 8), METAL, b.xf(sx * 1.3, -1.8, 0.9, 0, 0, Math.PI / 2));
    b.ball(0.45, sx * 1.3, -1.45, 0.9, R, 0.6, 0.8, 1.6, 1);      // 轮罩
  }
  b.ball(0.3, 0, -0.6, -4.3, D);
  b.cyl(0.08, 0.08, 0.7, 0, -1.2, -4.3, D, 6);                   // 尾轮支柱

  // 螺旋桨（单独一个网格，方便旋转）
  const pb = new CurvedBuilder().at(0, 0, 0);
  pb.box(0.4, 3.8, 0.14, 0, -1.9, 0, D);
  pb.box(0.42, 0.5, 0.16, 0, 1.4, 0, Y).box(0.42, 0.5, 0.16, 0, -1.9, 0, Y);
  pb.cyl(0.3, 0.3, 0.3, 0, -0.15, 0, METAL, 10);

  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const prop = pb.mesh(PAINT_MAT);
  prop.position.set(0, 0, 3.75);
  group.add(b.mesh(PAINT_MAT), prop);
  scene.add(group);
  return { group, prop };
}

// 机翼气流：翼面上向后流过的白色气流丝 + 两侧翼尖拖出的涡流
function buildAirflow(scene, group) {
  const rng = mulberry32(909);
  const N = 15;                                   // 每侧气流丝的数量
  const streak = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, fog: false }), N * 2);
  streak.frustumCulled = false;
  group.add(streak);
  const seeds = [];
  for (let i = 0; i < N * 2; i++) seeds.push({ side: i < N ? -1 : 1, x: 1.1 + rng() * 4.7, ph: rng(), sp: 1.5 + rng() * 1.3 });

  // 翼尖涡流：记录翼尖走过的位置，连成一条逐渐变细变淡的光带
  const L = 36;
  const tp = new Float32Array(2 * L * 2 * 3), tc = new Float32Array(2 * L * 2 * 3), idx = [];
  for (let s = 0; s < 2; s++) {
    for (let i = 0; i < L - 1; i++) { const a = (s * L + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const tgeo = new THREE.BufferGeometry();
  tgeo.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  tgeo.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  tgeo.setIndex(idx);
  const trail = new THREE.Mesh(tgeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  trail.frustumCulled = false;
  scene.add(trail);
  const hist = [[], []];
  const d = new THREE.Object3D(), tip = new THREE.Vector3(), right = new THREE.Vector3();

  return {
    update(dt, t, speed) {
      const k = clamp((speed - 12) / 40, 0, 1);              // 速度越快气流越明显
      streak.visible = k > 0.02;
      if (streak.visible) {
        for (let i = 0; i < N * 2; i++) {
          const s = seeds[i];
          s.ph = (s.ph + dt * s.sp * (0.5 + speed / 45)) % 1;
          const u = s.ph, fade = Math.sin(u * Math.PI);
          d.position.set(s.side * (s.x + u * 0.6), -0.2 + Math.sin(u * Math.PI) * 0.18, lerp(2.3, -3.6, u));
          d.scale.set(0.09 * fade + 0.01, 0.05 * fade + 0.01, 2.0 * (0.4 + 0.6 * fade));
          d.updateMatrix();
          streak.setMatrixAt(i, d.matrix);
        }
        streak.instanceMatrix.needsUpdate = true;
        streak.material.opacity = 0.3 + 0.4 * k;
      }
      // 翼尖涡流
      group.updateMatrixWorld();
      right.set(1, 0, 0).applyQuaternion(group.quaternion);
      for (let s = 0; s < 2; s++) {
        const h = hist[s];
        if (k > 0.02) {
          tip.set(s ? 5.75 : -5.75, -0.36, 0.4).applyMatrix4(group.matrixWorld);
          h.unshift(tip.clone());
          if (h.length > L) h.pop();
        } else if (h.length) h.pop();
        for (let i = 0; i < L; i++) {
          const p = h[Math.min(i, h.length - 1)] || tip, a = (s * L + i) * 2, w = 0.34 * (1 - i / L), c = h.length ? k * Math.pow(1 - i / L, 1.5) : 0;
          tp[a * 3] = p.x + right.x * w; tp[a * 3 + 1] = p.y + right.y * w; tp[a * 3 + 2] = p.z + right.z * w;
          tp[a * 3 + 3] = p.x - right.x * w; tp[a * 3 + 4] = p.y - right.y * w; tp[a * 3 + 5] = p.z - right.z * w;
          tc[a * 3] = tc[a * 3 + 1] = tc[a * 3 + 2] = c; tc[a * 3 + 3] = tc[a * 3 + 4] = tc[a * 3 + 5] = c;
        }
      }
      trail.visible = k > 0.02;
      tgeo.attributes.position.needsUpdate = true;
      tgeo.attributes.color.needsUpdate = true;
    },
  };
}
