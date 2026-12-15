/* 云端漫游 v1.0 · 场景：几何拼装工具、地形、海洋、天空、灯光、树木、白云 */
'use strict';

const col = (hex) => new THREE.Color(hex);
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion();
const _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// 暖色调色板
const P = {
  stone: col(0xd9d4c8), stoneD: col(0xb3ac9f), stoneL: col(0xeee9de), pave: col(0xd2c8b0),
  roofRed: col(0xdc4c3e), roofBlue: col(0x3f73bd), roofOrange: col(0xf28c3e), roofBrown: col(0x8c5b3d),
  roofGreen: col(0x4a9a6c), roofTeal: col(0x2e8088), roofGray: col(0x737a88),
  wallCream: col(0xfff3d6), wallYellow: col(0xffe08a), wallPeach: col(0xffc9a3), wallPink: col(0xffb5b5),
  wallWhite: col(0xfbfaf5), wallWood: col(0xbd8752), wallRed: col(0xcc4a3c), wallBlue: col(0x9cc9ee),
  wood: col(0x9c6b43), woodL: col(0xc89a66), woodD: col(0x6e4a2e), dark: col(0x3b302b),
  glass: col(0x8fd6f2), gold: col(0xf8cb4a), white: col(0xffffff), black: col(0x2a2a30),
  trunk: col(0x7a5234), pine: col(0x2f6b45), pineL: col(0x3f8555), leaf: col(0x5fae4a), leafL: col(0x7cc45a),
  palm: col(0x4fa65a), soil: col(0x8b6a45), hay: col(0xecc45c), water: col(0x4fb4e6),
  run: col(0x4a4d57), line: col(0xf4f4f0), lamp: col(0xffe9a0),
};
const BRIGHT = [col(0xff5a4d), col(0xffc93c), col(0x3fa7f5), col(0x35c2a0), col(0xff8fb1), col(0xff9a3c)];
const WALLS = [P.wallCream, P.wallYellow, P.wallPeach, P.wallPink, P.wallWhite];
const ROOFS = [P.roofRed, P.roofOrange, P.roofBrown, P.roofBlue, P.roofTeal];

// 人字形屋顶（屋脊沿 Z 轴）
function gableGeo(w, h, d) {
  const x = w / 2, z = d / 2;
  const A = [-x, 0, -z], B = [x, 0, -z], C = [0, h, -z], D = [-x, 0, z], E = [x, 0, z], F = [0, h, z];
  const tris = [A, C, B, D, E, F, A, D, F, A, F, C, B, C, F, B, F, E, A, B, E, A, E, D];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

// 把许多基础几何体拼成一个带顶点色的网格
class GeoBuilder {
  constructor() { this.p = []; this.c = []; this.ox = 0; this.oy = 0; this.oz = 0; this.ry = 0; }
  // 设置后续图元的原点与朝向
  at(x, y, z, ry = 0) { this.ox = x; this.oy = y; this.oz = z; this.ry = ry; return this; }
  xf(x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return _m2.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
  }
  base() { return _m.makeRotationY(this.ry).setPosition(this.ox, this.oy, this.oz); }
  add(geo, color, local) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    // 先做局部变换，再做整体变换（不能分两次应用，否则旋转/缩放会绕世界原点进行）
    g.applyMatrix4(local ? this.base().multiply(local) : this.base());
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.c.push(color.r, color.g, color.b); }
    return this;
  }
  box(w, h, d, x, y, z, color, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, this.xf(x, y + h / 2, z, ry)); }
  // 窗户/灯具：本体正常着色，同时在夜间发光集合里登记一份略大的发光体
  glowBox(w, h, d, x, y, z, color, ry = 0) {
    this.box(w, h, d, x, y, z, color, ry);
    GLOW.at(this.ox, this.oy, this.oz, this.ry).box(w + 0.16, h + 0.16, d + 0.16, x, y - 0.08, z, P.white, ry);
    return this;
  }
  cyl(rt, rb, h, x, y, z, color, seg = 10, ry = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, this.xf(x, y + h / 2, z, ry)); }
  cone(r, h, x, y, z, color, seg = 8, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg), color, this.xf(x, y + h / 2, z, ry)); }
  ball(r, x, y, z, color, sx = 1, sy = 1, sz = 1, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, this.xf(x, y, z, 0, 0, 0, sx, sy, sz)); }
  gable(w, h, d, x, y, z, color, ry = 0) { return this.add(gableGeo(w, h, d), color, this.xf(x, y, z, ry)); }
  // 三角形（双面渲染），坐标为局部坐标
  tri(a, b, c, color) {
    const m = this.base();
    for (const p of [a, b, c]) { _v.set(p[0], p[1], p[2]).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); this.c.push(color.r, color.g, color.b); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
  mesh(mat, cast = true) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  }
}

// 夜间发光集合：窗户、路灯等除了正常着色外，还在这里登记一份，天黑后会亮起来
const GLOW = new GeoBuilder();

const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });

// ---------- 地形 ----------
function terrainColor(x, z, h, slope) {
  const n = fbm(x * 0.012, z * 0.012, 3);
  const n2 = fbm(x * 0.05 + 40, z * 0.05 + 17, 2);
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const SAND = [0.96, 0.88, 0.64], SAND_WET = [0.80, 0.72, 0.50], DEEP = [0.10, 0.33, 0.50];
  const GRASS_A = [0.52, 0.78, 0.35], GRASS_B = [0.38, 0.64, 0.29], FOREST = [0.27, 0.50, 0.27];
  const ROCK = [0.58, 0.55, 0.52], ROCK_D = [0.44, 0.42, 0.42], SNOW = [0.98, 0.99, 1.0];
  let c;
  // 相对当地水面的高度：湖里、河里按当地水面算，其余按海面算
  const wl = waterLevelAt(x, z), hr = h - wl;
  if (hr < 0.4) {
    c = mix(SAND_WET, DEEP, smoothstep(0.4, -16, hr)); // 水下：湿沙过渡到深蓝
  } else {
    const sandTop = 3.4 + n * 1.6;
    const grass = mix(mix(GRASS_A, GRASS_B, n), FOREST, smoothstep(30, 80, h) * 0.8);
    c = mix(SAND, grass, smoothstep(sandTop, sandTop + 1.2, hr));
    const rock = mix(ROCK, ROCK_D, n2);
    c = mix(c, rock, smoothstep(0.75, 1.15, slope) * smoothstep(4, 9, h));   // 陡坡露岩
    c = mix(c, rock, smoothstep(95, 130, h + n * 20) * 0.85);               // 高山岩石带
    c = mix(c, SNOW, smoothstep(125, 150, h + n * 28) * (1 - smoothstep(1.3, 2.0, slope) * 0.7)); // 雪线
  }
  if (hr > 0.4) {
    // 沙漠：沙丘色
    const dm = desertMask(x, z);
    if (dm > 0) {
      const dune = fbm(x * 0.018 + 9, z * 0.018 + 4, 2);
      c = mix(c, mix([0.97, 0.85, 0.57], [0.87, 0.70, 0.42], dune), dm);
    }
    // 热带雨林：更浓更深的绿
    const jm = jungleMask(x, z);
    if (jm > 0) c = mix(c, mix([0.17, 0.42, 0.21], [0.27, 0.56, 0.27], n2), jm * 0.92);
    // 火山岛：玄武岩，火山口内是烧红的岩石
    const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
    if (dv < VOLCANO.r) {
      const w = (1 - smoothstep(VOLCANO.r * 0.72, VOLCANO.r * 0.98, dv)) * smoothstep(3, 16, h);
      c = mix(c, mix([0.36, 0.33, 0.34], [0.25, 0.23, 0.25], n2), w);
      if (dv < VOLCANO.cr * 1.15) c = mix(c, [0.56, 0.18, 0.10], 1 - smoothstep(VOLCANO.cr * 0.45, VOLCANO.cr * 1.15, dv));
    }
    // 河岸：沙色
    const rd = riverDist(x, z);
    if (rd < RIVER_HW + RIVER_BANK) c = mix(c, [0.92, 0.84, 0.62], (1 - smoothstep(RIVER_HW * 0.7, RIVER_HW + RIVER_BANK, rd)) * 0.8);
  }
  const shade = 0.94 + n2 * 0.12;
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

function buildTerrain(scene) {
  const pos = new Float32Array(N1 * N1 * 3), colr = new Float32Array(N1 * N1 * 3);
  for (let iz = 0; iz < N1; iz++) {
    for (let ix = 0; ix < N1; ix++) {
      const i = iz * N1 + ix, x = -HALF + ix * CELL, z = -HALF + iz * CELL, h = H[i];
      pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
      const hl = H[iz * N1 + Math.max(ix - 1, 0)], hr = H[iz * N1 + Math.min(ix + 1, SEG)];
      const hu = H[Math.max(iz - 1, 0) * N1 + ix], hd = H[Math.min(iz + 1, SEG) * N1 + ix];
      const slope = Math.hypot((hr - hl) / (2 * CELL), (hd - hu) / (2 * CELL));
      const c = terrainColor(x, z, h, slope);
      colr[i * 3] = lin(c[0]); colr[i * 3 + 1] = lin(c[1]); colr[i * 3 + 2] = lin(c[2]);
    }
  }
  const idx = new Uint32Array(SEG * SEG * 6);
  let k = 0;
  for (let iz = 0; iz < SEG; iz++) {
    for (let ix = 0; ix < SEG; ix++) {
      const a = iz * N1 + ix, b = a + 1, c = a + N1, d = c + 1;
      idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// ---------- 海洋与湖面 ----------
function buildWater(scene) {
  const field = buildRiverField(riverStripPoints());
  const uniforms = { uTime: { value: 0 }, uRiver: { value: field.tex }, uRiverBox: { value: field.box } };
  const mat = new THREE.MeshLambertMaterial({ color: 0x2f9fd8, transparent: true, opacity: 0.84, flatShading: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uRiver = uniforms.uRiver;
    shader.uniforms.uRiverBox = uniforms.uRiverBox;
    shader.vertexShader = 'uniform float uTime;\nuniform sampler2D uRiver;\nuniform vec4 uRiverBox;\nvarying float vWave;\nvarying vec2 vWPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = modelMatrix * vec4(position, 1.0);
      float wx = wp.x, wz = wp.z;
      float amp = 1.0 * (1.0 - smoothstep(2300.0, 2900.0, max(abs(wx), abs(wz))));
      float rd = texture2D(uRiver, (vec2(wx, wz) - uRiverBox.xy) * uRiverBox.zw).r * 255.0;
      amp *= mix(0.1, 1.0, smoothstep(60.0, 170.0, rd));     // 河道附近风平浪静
      float wv = sin(wx * 0.045 + uTime * 1.25) * 0.5 + sin(wz * 0.06 + uTime * 1.05) * 0.4 + sin((wx + wz) * 0.028 + uTime * 0.7) * 0.7;
      transformed.y += amp * wv;
      vWave = wv * min(amp, 1.0);
      vWPos = vec2(wx, wz);`);
    // 波谷更深、波峰更亮，浪尖泛起白色浪花，水面还有细碎的波纹在流动
    shader.fragmentShader = 'uniform float uTime;\nuniform sampler2D uRiver;\nuniform vec4 uRiverBox;\nvarying float vWave;\nvarying vec2 vWPos;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (texture2D(uRiver, (vWPos - uRiverBox.xy) * uRiverBox.zw).g > 0.5) discard;   // 河面水带盖住的地方不画海面
      float fade = 1.0 - smoothstep(2300.0, 2900.0, max(abs(vWPos.x), abs(vWPos.y)));
      float near = 1.0 - smoothstep(500.0, 2000.0, length(vViewPosition));   // 远处不画细纹，避免出现摩尔纹
      float detail = (sin(vWPos.x * 0.31 + uTime * 2.3) + sin(vWPos.y * 0.27 - uTime * 1.9)
                    + sin((vWPos.x * 0.7 + vWPos.y * 0.6) * 0.23 + uTime * 1.5) + sin((vWPos.x * 0.5 - vWPos.y * 0.8) * 0.19 - uTime * 1.2)) * 0.25 * fade * near;
      float crest = vWave + detail * 0.2;
      diffuseColor.rgb *= mix(0.74, 1.16, smoothstep(-1.3, 1.3, crest));
      diffuseColor.rgb += vec3(0.88, 0.95, 1.0) * smoothstep(0.72, 1.2, crest) * 0.36;
      diffuseColor.rgb += vec3(0.05, 0.09, 0.11) * detail * 0.5;`);
  };
  // 内圈：带波浪的网格（覆盖全岛，湖泊也在这里）
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 240, 240).rotateX(-Math.PI / 2), mat));
  // 外圈：一直铺到地平线的平静海面
  const R = 20000, I = 3000, L = R - I;
  for (const [w, d, x, z] of [[R * 2, L, 0, -(I + L / 2)], [R * 2, L, 0, I + L / 2], [L, I * 2, -(I + L / 2), 0], [L, I * 2, I + L / 2, 0]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat);
    m.position.set(x, 0, z);
    scene.add(m);
  }
  // 深海海床：避免透过海水看到地形网格的边缘
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(lin(0.10), lin(0.33), lin(0.50)) }));
  floor.position.y = -24.5;
  scene.add(floor);
  return { update(t) { uniforms.uTime.value = t; } };
}

// ---------- 湖面：每个湖有自己的水面高度（都高于海平面），所以各自铺一张水面 ----------
// 湖岸线带噪声、不是正圆，所以沿每个方向向外找到水面与地形的交点，水面网格贴着真实岸线走，
// 多出来的一点边被湖岸挡住，不会悬在空中
function buildLakes(scene) {
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ color: 0x4fb0e2, transparent: true, opacity: 0.88 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\nvarying vec2 vWPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWPos = vec2(wp.x, wp.z);`);
    // 湖面只有细碎的波光，没有海浪。波光先做一次域扭曲，否则几组正弦叠出来是规则的点阵（远看像马赛克）
    shader.fragmentShader = 'uniform float uTime;\nvarying vec2 vWPos;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float near = 1.0 - smoothstep(300.0, 1400.0, length(vViewPosition));
      vec2 q = vWPos * 0.05;
      q += 0.7 * vec2(sin(q.y * 1.9 + uTime * 0.31), cos(q.x * 1.6 - uTime * 0.27));
      float detail = (sin(q.x * 3.1 + uTime * 1.6) + sin(q.y * 2.7 - uTime * 1.3)
                    + sin((q.x + q.y) * 2.3 + uTime * 1.1) + sin((q.x - q.y) * 1.9 - uTime * 0.9)) * 0.25 * near;
      diffuseColor.rgb *= 0.97 + detail * 0.14;
      diffuseColor.rgb += vec3(0.88, 0.95, 1.0) * smoothstep(0.5, 0.95, detail) * 0.07;`);
  };
  for (const l of LAKES) {
    const N = 144, pos = [l.x, l.level, l.z], idx = [];
    const EDGE = LAKE_HOLD;      // 湖面铺到这里为止，正好与河面水带的起点重合
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283, sx = Math.sin(a), sz = Math.cos(a);
      // 从湖心向外找岸线：地面高于水面就停；出了湖面范围也停（河道那一段由河面水带接手）
      let r = 4;
      while (lakeDist(l, l.x + sx * r, l.z + sz * r) < EDGE && getHeight(l.x + sx * r, l.z + sz * r) < l.level + 0.3) r += 1;
      pos.push(l.x + sx * r, l.level, l.z + sz * r);
      idx.push(0, 1 + i, 1 + ((i + 1) % N));   // 逆时针（从上方看），法线朝上
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    scene.add(m);
  }
  return { update(t) { uniforms.uTime.value = t; } };
}

// ---------- 河流水面：沿河道铺一条略宽于河床的水带 ----------
// 河面水带只铺在河道上：采样点落进湖里的那一段不铺（湖面自己铺，两层水面同高会互相闪烁），
// 所以水带按「湖 → 河 → 湖 → 河 → 海」断成几条。每条水带两端各补几个点伸进湖面/海面，
// 让河面从水下缓缓升上来 / 沉下去，看不出接缝。
function riverStripPoints() {
  const runs = [];
  let cur = null;
  for (let i = 0; i < RIVER.length; i++) {
    const p = RIVER[i], a = RIVER[i - 1], b = RIVER[i + 1];
    if (!p.wet) { cur = null; continue; }                       // 湖里的采样点：河面水带在这里断开
    const starts = !a || !a.wet || a.seg !== p.seg;            // 刚从湖里流出来（或新河段）
    const ends = !b || !b.wet || b.seg !== p.seg;              // 马上流进湖里（或河段结束）
    if (starts) {
      cur = [];
      runs.push(cur);
      if (a) {
        // 从湖面进入河道：向上游补几个点，让水面从水下缓缓升上来
        const dx = p.x - a.x, dz = p.z - a.z, len = Math.hypot(dx, dz) || 1;
        for (let k = 5; k >= 1; k--) cur.push({ x: p.x - (dx / len) * k * 7, z: p.z - (dz / len) * k * 7, s: lerp(p.s, p.s - 3.6, k / 5.5), hw: p.hw + 6 });
      }
    }
    cur.push({ x: p.x, z: p.z, s: p.s, hw: p.hw + 6 });
    if (ends) {
      // 从河道流入湖面/海面：向下游补几个点，让水面沉到水下（河段末尾没有下一个采样点时沿用上游方向）
      const q = b || p, o = b ? p : (a || p);
      const dx = q.x - o.x, dz = q.z - o.z, len = Math.hypot(dx, dz) || 1;
      for (let k = 1; k <= 6; k++) cur.push({ x: p.x + (dx / len) * k * 8, z: p.z + (dz / len) * k * 8, s: lerp(p.s, p.s - 4.2, k / 6.5), hw: p.hw + 6 });
    }
  }
  // 每条水带内部算切线（跨水带的邻居不算，否则断点处的河面会扭一下）
  const pts = [];
  runs.forEach((r, run) => {
    for (let i = 0; i < r.length; i++) {
      const a = r[Math.max(i - 1, 0)], b = r[Math.min(i + 1, r.length - 1)];
      const tx = b.x - a.x, tz = b.z - a.z, len = Math.hypot(tx, tz) || 1;
      pts.push({ x: r[i].x, z: r[i].z, s: r[i].s, hw: r[i].hw, run, tx: tx / len, tz: tz / len });
    }
  });
  return pts;
}

// 河道距离场贴图：R 通道是到河面的距离（255 = 很远），G 通道是到河面水带边缘的带符号距离（0.5 正好落在水带边缘上）。
// 河面水带盖住的地方海面不画（否则两层水面互相闪烁、海浪还会从河面里冒出来），河道附近的海浪也压低（否则浪花会漫过河岸）
function buildRiverField(pts) {
  const C = 4, MARGIN = 200;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x - p.hw); x1 = Math.max(x1, p.x + p.hw); z0 = Math.min(z0, p.z - p.hw); z1 = Math.max(z1, p.z + p.hw); }
  x0 -= MARGIN; x1 += MARGIN; z0 -= MARGIN; z1 += MARGIN;
  const W = Math.ceil((x1 - x0) / C), Hh = Math.ceil((z1 - z0) / C);
  const data = new Uint8Array(W * Hh * 4);
  for (let iz = 0; iz < Hh; iz++) {
    for (let ix = 0; ix < W; ix++) {
      const wx = x0 + (ix + 0.5) * C, wz = z0 + (iz + 0.5) * C;
      let best = 255;
      for (const p of pts) { const d = Math.hypot(wx - p.x, wz - p.z); if (d < best) best = d; }
      data[(iz * W + ix) * 4] = Math.round(best);
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (a.run !== b.run) continue;                        // 不同水带之间不相连
    if (a.s < 0.9 || b.s < 0.9) continue;              // 贴近海平面的那几段由海面接手，不挖掉海面（否则河口会留一条硬边）
    const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1, len = Math.sqrt(len2);
    const ix0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - 60 - x0) / C)), ix1 = Math.min(W - 1, Math.ceil((Math.max(a.x, b.x) + 60 - x0) / C));
    const iz0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - 60 - z0) / C)), iz1 = Math.min(Hh - 1, Math.ceil((Math.max(a.z, b.z) + 60 - z0) / C));
    for (let iz = iz0; iz <= iz1; iz++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const i = (iz * W + ix) * 4;
        if (data[i] > 50) continue;
        const wx = x0 + (ix + 0.5) * C, wz = z0 + (iz + 0.5) * C;
        const u = ((wx - a.x) * dx + (wz - a.z) * dz) / len2, lat = Math.abs((wx - a.x) * dz - (wz - a.z) * dx) / len;
        // 到这一段水带的带符号距离：段内看横向距离，段外看端头的直边（河口的边缘才是一条直线，而不是圆头）
        const sd = u >= 0 && u <= 1 ? lat - lerp(a.hw, b.hw, u) : Math.hypot((u < 0 ? -u : u - 1) * len, Math.max(0, lat - (u < 0 ? a.hw : b.hw)));
        const g = Math.round(clamp((16 - sd) / 32, 0, 1) * 255);
        if (g > data[i + 1]) data[i + 1] = g;
      }
    }
  }
  const tex = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, box: new THREE.Vector4(x0, z0, 1 / (W * C), 1 / (Hh * C)) };
}

function buildRiver(scene) {
  const pts = riverStripPoints();
  const pos = [], flow = [], side = [], idx = [];
  const ACROSS = 5;                       // 横截面上的顶点数（用来区分河心与岸边）
  let prev = -1, dist = 0, prevRun = -1;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const tx = p.tx, tz = p.tz;
    if (p.run !== prevRun) { prev = -1; dist = 0; prevRun = p.run; }   // 换水带：水带断开，水纹相位重新开始
    else if (i > 0) dist += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);   // 沿河道的累计距离，决定水纹的相位
    const base = pos.length / 3;
    for (let k = 0; k < ACROSS; k++) {
      const t = -1 + (2 * k) / (ACROSS - 1);
      pos.push(p.x + tz * p.hw * t, p.s, p.z - tx * p.hw * t);
      flow.push(dist); side.push(t);
    }
    if (prev >= 0) {
      for (let k = 0; k < ACROSS - 1; k++) idx.push(prev + k, prev + k + 1, base + k, prev + k + 1, base + k + 1, base + k);
    }
    prev = base;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ color: 0x58bdea, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\nattribute float aFlow;\nattribute float aSide;\nvarying float vFlow;\nvarying float vSide;\nvarying float vWy;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vFlow = aFlow; vSide = aSide; vWy = position.y;
        transformed.y += sin(aFlow * 0.35 - uTime * 3.2) * 0.16 * (1.0 - abs(aSide));   // 河心微微起伏`);
    // 顺流而下的水纹、细碎波光与岸边浪花；靠近海平面时颜色与透明度向海面靠拢，河口才没有硬边
    shader.fragmentShader = 'uniform float uTime;\nvarying float vFlow;\nvarying float vSide;\nvarying float vWy;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float ph = vFlow * 0.22 - uTime * 2.4;
        float streak = smoothstep(0.35, 0.95, sin(ph) * 0.5 + 0.5) * (1.0 - abs(vSide) * 0.6);
        float ripple = sin(vFlow * 1.3 - uTime * 6.0 + vSide * 6.0) * 0.5 + 0.5;
        float bank = smoothstep(0.6, 0.95, abs(vSide));
        float seaMix = 1.0 - smoothstep(0.0, 3.2, vWy);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.97, 1.0), (streak * 0.3 + bank * 0.32) * (1.0 - seaMix));
        diffuseColor.rgb *= 0.9 + ripple * 0.16 * (1.0 - seaMix);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.024, 0.354, 0.693), seaMix);   // 海面的线性色
        diffuseColor.a *= smoothstep(-0.3, 1.5, vWy);   // 贴近海平面时整条淡出，河口完全交给海面`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return { mesh, update(t) { uniforms.uTime.value = t; } };
}

// ---------- 天空、昼夜、星空与灯光 ----------
const HORIZON = col(0xfbeedd);
const SUN_DIR = new THREE.Vector3(0.55, 0.72, 0.42).normalize();
const DAY_SECONDS = 600;   // 游戏里的 24 小时 = 现实 10 分钟
const SKY_DAY = { top: col(0x3d8ee0), mid: col(0x9fd2f6), hor: col(0xfbeedd) };
const SKY_DUSK = { top: col(0x2b3f7a), mid: col(0xe8825a), hor: col(0xffc27a) };
const SKY_NIGHT = { top: col(0x040818), mid: col(0x0b1638), hor: col(0x18264d) };
const HEMI_DAY = { sky: col(0xe2f2ff), gnd: col(0xbfa67e) }, HEMI_NIGHT = { sky: col(0x6f86c8), gnd: col(0x2a3048) };
const SUN_HIGH = col(0xfff0d2), SUN_LOW = col(0xff9a5a), MOON_LIGHT = col(0xa9c4ff);

function buildSky(scene) {
  const rng = mulberry32(777);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: col(0x3d8ee0) }, mid: { value: col(0x9fd2f6) }, horizon: { value: HORIZON },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color(0, 0, 0) },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 glow; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        c = mix(c, top, smoothstep(0.16, 0.85, h));
        c += glow * pow(max(dot(d, sunDir), 0.0), 6.0) * (1.0 - h * 0.7);   // 日出日落时太阳周围的暖色光晕
        gl_FragColor = vec4(c, 1.0);
        #include <encodings_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  // 太阳光晕
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,252,235,1)'); grad.addColorStop(0.18, 'rgba(255,244,200,0.95)');
  grad.addColorStop(0.45, 'rgba(255,226,160,0.35)'); grad.addColorStop(1, 'rgba(255,220,150,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false }));
  sun.scale.setScalar(4200); sun.renderOrder = -9;
  scene.add(sun);

  // 月亮（带环形山与淡淡的光晕）
  const mc = document.createElement('canvas'); mc.width = mc.height = 128;
  const mg = mc.getContext('2d'), mglow = mg.createRadialGradient(64, 64, 28, 64, 64, 64);
  mglow.addColorStop(0, 'rgba(210,225,255,0.5)'); mglow.addColorStop(1, 'rgba(210,225,255,0)');
  mg.fillStyle = mglow; mg.fillRect(0, 0, 128, 128);
  mg.fillStyle = '#f4f6ff'; mg.beginPath(); mg.arc(64, 64, 29, 0, 6.283); mg.fill();
  mg.fillStyle = 'rgba(188,198,224,0.75)';
  for (const [cx, cy, r] of [[54, 56, 7], [72, 70, 9], [66, 50, 4], [52, 74, 5], [78, 56, 4]]) { mg.beginPath(); mg.arc(cx, cy, r, 0, 6.283); mg.fill(); }
  const mtex = new THREE.CanvasTexture(mc); mtex.encoding = THREE.sRGBEncoding;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mtex, fog: false, depthWrite: false }));
  moon.scale.setScalar(2600); moon.renderOrder = -9;
  scene.add(moon);

  // 星空、银河与流星（只在夜里显现，随时间缓缓转动）
  const night = new THREE.Group(), spin = new THREE.Group();
  night.rotation.z = 0.42; night.add(spin); scene.add(night);
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `attribute float aSize; attribute float aPhase; attribute vec3 aColor; uniform float uTime; uniform float uOpacity;
      varying vec3 vColor; varying float vA;
      void main(){
        vColor = aColor;
        vA = uOpacity * (0.62 + 0.38 * sin(uTime * 2.2 + aPhase));          // 闪烁
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (1.0 + 0.28 * sin(uTime * 3.3 + aPhase * 1.7));
      }`,
    fragmentShader: `varying vec3 vColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, d) * vA);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  function starCloud(count, place, s0, s1, tint) {
    const pos = new Float32Array(count * 3), sz = new Float32Array(count), ph = new Float32Array(count), cl = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const p = place(), R = 15000;
      pos[i * 3] = p.x * R; pos[i * 3 + 1] = p.y * R; pos[i * 3 + 2] = p.z * R;
      sz[i] = s0 + rng() * (s1 - s0);
      ph[i] = rng() * 6.283;
      const c = tint();
      cl[i * 3] = c[0]; cl[i * 3 + 1] = c[1]; cl[i * 3 + 2] = c[2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(cl, 3));
    const pts = new THREE.Points(g, starMat);
    pts.frustumCulled = false; pts.renderOrder = -8;
    spin.add(pts);
  }
  const _v = new THREE.Vector3();
  starCloud(2400, () => {                                    // 满天星
    const u = rng() * 2 - 1, a = rng() * 6.283, s = Math.sqrt(1 - u * u);
    return _v.set(s * Math.cos(a), u, s * Math.sin(a));
  }, 1.6, 4.2, () => { const k = 0.55 + rng() * 0.45; return [k, k * (0.92 + rng() * 0.08), k * (0.85 + rng() * 0.25)]; });
  // 银河：沿着一条倾斜的大圆密集分布的暗星 + 淡淡的星云团
  const mwN = new THREE.Vector3(0.35, 0.45, 0.82).normalize();
  const mwU = new THREE.Vector3(1, 0, 0).cross(mwN).normalize(), mwV = new THREE.Vector3().crossVectors(mwN, mwU);
  starCloud(7000, () => {
    const a = rng() * 6.283, off = (rng() + rng() + rng() - 1.5) * 0.17;
    return _v.copy(mwU).multiplyScalar(Math.cos(a)).addScaledVector(mwV, Math.sin(a)).addScaledVector(mwN, off).normalize();
  }, 1.0, 2.8, () => { const k = 0.24 + rng() * 0.34; return [k * (0.85 + rng() * 0.3), k * 0.9, k * (1.0 + rng() * 0.4)]; });
  starCloud(110, () => {
    const a = rng() * 6.283, off = (rng() + rng() - 1) * 0.16;
    return _v.copy(mwU).multiplyScalar(Math.cos(a)).addScaledVector(mwV, Math.sin(a)).addScaledVector(mwN, off).normalize();
  }, 90, 230, () => { const k = 0.03 + rng() * 0.045, t = rng(); return t < 0.4 ? [k * 0.7, k * 0.8, k * 1.5] : t < 0.75 ? [k * 1.4, k * 0.8, k * 1.5] : [k * 0.8, k * 1.3, k * 1.2]; });

  // 流星：头部亮、尾部渐隐的光条
  const meteors = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.BoxGeometry(1, 1, 1), cols = [], p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getZ(k) > 0 ? 1 : 0; cols.push(t, t, t); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = -7;
    scene.add(m);
    meteors.push({ mesh: m, life: 0, max: 1, head: new THREE.Vector3(), dir: new THREE.Vector3(), len: 600, w: 8, speed: 9000 });
  }
  let meteorTimer = 3;

  const hemi = new THREE.HemisphereLight(0xe2f2ff, 0xbfa67e, 0.52);
  const light = new THREE.DirectionalLight(0xfff0d2, 0.62);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  const sc = light.shadow.camera;
  sc.left = -320; sc.right = 320; sc.top = 320; sc.bottom = -320; sc.near = 10; sc.far = 1700;
  light.shadow.bias = -0.0006; light.shadow.normalBias = 0.8;
  scene.add(hemi, light, light.target);

  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), tmp = new THREE.Color(), tmp2 = new THREE.Color();
  const api = {
    night: 0,          // 0 白天 → 1 深夜
    phase: '白天',
    update(camera, focus, clockH, dt = 0.016, t = 0) {
      const th = ((clockH - 6) / 24) * Math.PI * 2;                 // 6 点日出、12 点正午、18 点日落
      sunDir.set(Math.cos(th), Math.sin(th) * 0.92, Math.sin(th) * 0.38 + 0.14).normalize();
      moonDir.copy(sunDir).negate();
      const sh = sunDir.y;
      const day = smoothstep(-0.14, 0.22, sh), dusk = 1 - smoothstep(0.0, 0.3, Math.abs(sh));
      api.night = 1 - day;
      api.phase = day > 0.85 ? '白天' : day < 0.15 ? '夜晚' : (clockH < 12 ? '日出' : '日落');
      // 天色：白天 → 夜晚，再叠加日出日落的暖色
      const u = skyMat.uniforms;
      u.top.value.copy(SKY_NIGHT.top).lerp(SKY_DAY.top, day).lerp(SKY_DUSK.top, dusk * 0.7);
      u.mid.value.copy(SKY_NIGHT.mid).lerp(SKY_DAY.mid, day).lerp(SKY_DUSK.mid, dusk * 0.8);
      u.horizon.value.copy(SKY_NIGHT.hor).lerp(SKY_DAY.hor, day).lerp(SKY_DUSK.hor, dusk * 0.85);
      u.sunDir.value.copy(sh > -0.2 ? sunDir : moonDir);
      u.glow.value.setRGB(1.0, 0.45, 0.18).multiplyScalar(dusk * 0.55);
      scene.fog.color.copy(u.horizon.value);
      scene.background.copy(u.horizon.value);
      sky.position.copy(camera.position);

      // 太阳与月亮
      sun.position.copy(camera.position).addScaledVector(sunDir, 16000);
      sun.material.opacity = smoothstep(-0.14, 0.02, sh);
      sun.material.color.copy(SUN_LOW).lerp(tmp.setRGB(1, 1, 1), smoothstep(0.0, 0.4, sh));
      moon.position.copy(camera.position).addScaledVector(moonDir, 16000);
      moon.material.opacity = smoothstep(-0.14, 0.02, -sh);

      // 星空
      starMat.uniforms.uTime.value = t;
      starMat.uniforms.uOpacity.value = smoothstep(0.55, 1.0, api.night);   // 天色够暗才看得见星星
      night.position.copy(camera.position);
      spin.rotation.y = -th;
      night.visible = api.night > 0.01;

      // 流星：夜里每隔几秒划过一颗
      meteorTimer -= dt;
      if (api.night > 0.5 && meteorTimer <= 0) {
        meteorTimer = 2.5 + rng() * 5;
        const m = meteors.find((x) => x.life <= 0);
        if (m) {
          const az = rng() * 6.283, el = 0.3 + rng() * 0.75, a2 = rng() * 6.283;
          m.head.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(11000).add(camera.position);
          const out = m.head.clone().sub(camera.position).normalize();          // 从镜头指向流星起点
          m.dir.set(Math.sin(a2), 0, Math.cos(a2)).addScaledVector(out, -0.75).normalize();   // 斜着划向地面
          m.max = m.life = 0.8 + rng() * 0.7;
          m.len = 500 + rng() * 700; m.w = 7 + rng() * 6; m.speed = 7000 + rng() * 5000;
        }
      }
      for (const m of meteors) {
        if (m.life <= 0) { m.mesh.visible = false; continue; }
        m.life -= dt;
        m.head.addScaledVector(m.dir, m.speed * dt);
        const k = m.life / m.max;
        m.mesh.visible = true;
        m.mesh.position.copy(m.head).addScaledVector(m.dir, -m.len / 2);
        m.mesh.lookAt(m.head);
        m.mesh.scale.set(m.w, m.w, m.len);
        m.mesh.material.opacity = Math.min(1, k * 2.5) * api.night;
      }

      // 主光：白天跟着太阳，夜里跟着月亮
      light.target.position.copy(focus);
      if (sh > -0.06) {
        light.position.copy(focus).addScaledVector(sunDir, 850);
        light.color.copy(SUN_LOW).lerp(SUN_HIGH, smoothstep(0.0, 0.4, sh));
        light.intensity = 0.62 * smoothstep(-0.06, 0.22, sh);
      } else {
        light.position.copy(focus).addScaledVector(moonDir, 850);
        light.color.copy(MOON_LIGHT);
        light.intensity = 0.2 * smoothstep(0.0, 0.3, -sh);
      }
      hemi.intensity = lerp(0.2, 0.52, day);
      hemi.color.copy(HEMI_NIGHT.sky).lerp(HEMI_DAY.sky, day);
      hemi.groundColor.copy(HEMI_NIGHT.gnd).lerp(HEMI_DAY.gnd, day);
    },
  };
  return api;
}

// ---------- 雪山上的自动降雪 ----------
function buildSnow(scene) {
  const rng = mulberry32(555);
  const px = [], pz = [], gy = [], sp = [], top = [], puffs = [];
  for (const m of MOUNTAINS) {
    if (m.h < 180) continue;                                  // 只有两座雪山会下雪
    const cy = m.h + 85;                                      // 雪云云底高度（高于山顶）
    const n = m.h > 250 ? 4600 : 2600;
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.283, d = Math.sqrt(rng());         // 落点都在雪云的覆盖范围内
      const x = m.x + Math.cos(a) * d * m.rx * 0.8, z = m.z + Math.sin(a) * d * m.rz * 0.8;
      const h = getHeight(x, z);
      if (h < 100) continue;                                  // 只落在雪线附近及以上
      px.push(x); pz.push(z); gy.push(h); sp.push(20 + rng() * 16); top.push(cy);
    }
    // 雪云：罩在雪山上空的一团云，雪从云底落下
    const np = Math.round((m.rx * m.rz) / 2000);
    for (let i = 0; i < np; i++) {
      const a = rng() * 6.283, d = Math.sqrt(rng()), r = 34 + rng() * 30;
      puffs.push({ x: m.x + Math.cos(a) * d * m.rx * 0.82, y: cy + 14 + rng() * 26 + (1 - d) * 16, z: m.z + Math.sin(a) * d * m.rz * 0.82, r, ph: rng() * 6.283 });
    }
  }
  const n = px.length;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = px[i]; pos[i * 3 + 1] = lerp(gy[i], top[i] - 4, rng()); pos[i * 3 + 2] = pz[i]; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // 雪花用圆形柔边贴图，避免出现方块
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.55, 'rgba(255,255,255,0.85)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 32, 32);
  const dot = new THREE.CanvasTexture(cv); dot.encoding = THREE.sRGBEncoding;
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, map: dot, size: 4.2, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  // 雪云
  const glowDay = col(0xa9b1bb), glowNight = col(0x2a3040);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xf4f6fa, flatShading: true, emissive: 0xa9b1bb });
  const cloud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cloudMat, puffs.length);
  cloud.frustumCulled = false;
  scene.add(cloud);
  const d = new THREE.Object3D();
  return {
    count: n,
    clouds: puffs.length,
    update(dt, t, night = 0) {
      pts.material.opacity = lerp(0.95, 0.55, night);          // 夜里雪花暗一些
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        pos[k + 1] -= sp[i] * dt;
        pos[k] += Math.sin(t * 0.7 + i) * 5 * dt;            // 随风飘动
        pos[k + 2] += Math.cos(t * 0.5 + i * 1.3) * 5 * dt;
        if (pos[k + 1] < gy[i]) { pos[k] = px[i]; pos[k + 1] = top[i] - rng() * 10; pos[k + 2] = pz[i]; }   // 落到地面后回到云底重新飘落
      }
      geo.attributes.position.needsUpdate = true;
      let j = 0;
      for (const p of puffs) {
        const br = 1 + Math.sin(t * 0.6 + p.ph) * 0.07;
        d.position.set(p.x + Math.sin(t * 0.3 + p.ph) * 4, p.y, p.z);
        d.scale.set(p.r * 1.35 * br, p.r * 0.72 * (2 - br), p.r * 1.25 * br);
        d.updateMatrix();
        cloud.setMatrixAt(j++, d.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
      cloudMat.emissive.copy(glowDay).lerp(glowNight, night);
    },
  };
}

// ---------- 热带雨林上空的雷暴云：乌云在雨林里自由游走，伴随闪电、雷声与降雨 ----------
function buildStorm(scene) {
  const rng = mulberry32(3141);
  const R = 95;                                   // 云团半径
  let ground = 0;                                 // 云底高度：取雨林范围内的最高地面再抬高一截
  for (let a = 0; a < 6.283; a += 0.4) {
    for (const k of [0, 0.5, 1]) ground = Math.max(ground, getHeight(JUNGLE.x + Math.sin(a) * JUNGLE.r * k, JUNGLE.z + Math.cos(a) * JUNGLE.r * k));
  }
  const pos = new THREE.Vector3(JUNGLE.x, ground + 105, JUNGLE.z);
  const target = new THREE.Vector3();
  let retarget = 0;
  function pickTarget() {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * JUNGLE.r * 0.7;
    target.set(JUNGLE.x + Math.sin(a) * d, pos.y, JUNGLE.z + Math.cos(a) * d);
    retarget = 25 + rng() * 30;
  }
  pickTarget();

  // 乌云
  const puffs = [];
  for (let i = 0; i < 48; i++) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * R, r = 24 + rng() * 22;
    puffs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d * 0.85, y: 12 + rng() * 30 + (1 - d / R) * 24, r, ph: rng() * 6.283 });
  }
  const cloudDark = col(0x1c2130), cloudFlash = col(0xbfd0ff);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x1c2130 });
  const cloud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cloudMat, puffs.length);
  cloud.frustumCulled = false;
  const d = new THREE.Object3D(), c = new THREE.Color();
  puffs.forEach((p, i) => cloud.setColorAt(i, c.setScalar(0.16 + rng() * 0.12)));   // 深浅不一的乌云
  cloud.instanceColor.needsUpdate = true;
  scene.add(cloud);

  // 雨：云底到地面之间的雨丝
  const NR = 1500;
  const rp = new Float32Array(NR * 6);
  const drops = [];
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xd4e8ff, transparent: true, opacity: 0.55, depthWrite: false }));
  rain.frustumCulled = false;
  scene.add(rain);
  function spawnDrop(p) {
    const a = rng() * 6.283, r = Math.sqrt(rng()) * R * 0.95;
    p.x = pos.x + Math.cos(a) * r; p.z = pos.z + Math.sin(a) * r * 0.85;
    p.gy = getHeight(p.x, p.z);
    p.y = pos.y - 2 - rng() * 30;
  }
  for (let i = 0; i < NR; i++) {
    const p = { x: 0, y: 0, z: 0, gy: 0, sp: 85 + rng() * 45 };
    spawnDrop(p);
    p.y = lerp(p.gy, pos.y - 2, rng());
    drops.push(p);
  }

  // 闪电：锯齿状的光柱 + 分叉
  const flashLight = new THREE.PointLight(0xcfe0ff, 0, 320, 1.0);   // 只照亮落雷点附近的一小片
  scene.add(flashLight);
  let bolt = null, boltAge = 0, boltFrames = 0, flash = 0, boltTimer = 3 + rng() * 3;
  function removeBolt() {
    if (!bolt) return;
    scene.remove(bolt); bolt.geometry.dispose(); bolt.material.dispose(); bolt = null;
  }
  const up = new THREE.Vector3(0, 1, 0), dirV = new THREE.Vector3(), toStorm = new THREE.Vector3(), viewDir = new THREE.Vector3();
  function seg(b, p0, p1, w) {
    dirV.subVectors(p1, p0);
    const len = dirV.length() || 1;
    const m = new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(up, dirV.normalize()), new THREE.Vector3(w, len, w));
    b.add(new THREE.BoxGeometry(1, 1, 1), P.white, m);
  }
  function strike() {
    const a = rng() * 6.283, r = Math.sqrt(rng()) * R * 0.7;
    const gx = pos.x + Math.cos(a) * r, gz = pos.z + Math.sin(a) * r * 0.85;
    const start = new THREE.Vector3(pos.x + (rng() - 0.5) * 30, pos.y - 4, pos.z + (rng() - 0.5) * 30);
    const end = new THREE.Vector3(gx, getHeight(gx, gz), gz);
    let pts = [start, end];
    for (let it = 0; it < 3; it++) {                          // 每次在中点加随机偏移，变成锯齿状
      const np = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const mid = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5), off = pts[i].distanceTo(pts[i + 1]) * 0.2;
        mid.x += (rng() - 0.5) * off * 2; mid.z += (rng() - 0.5) * off * 2; mid.y += (rng() - 0.5) * off;
        np.push(mid, pts[i + 1]);
      }
      pts = np;
    }
    const b = new GeoBuilder().at(0, 0, 0, 0);
    for (let i = 0; i < pts.length - 1; i++) seg(b, pts[i], pts[i + 1], 3.2);
    for (let k = 0; k < 2; k++) {                             // 两根分叉
      const p0 = pts[1 + Math.floor(rng() * (pts.length - 2))];
      seg(b, p0, p0.clone().add(new THREE.Vector3((rng() - 0.5) * 70, -25 - rng() * 45, (rng() - 0.5) * 70)), 1.8);
    }
    removeBolt();
    bolt = new THREE.Mesh(b.geometry(), new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    bolt.frustumCulled = false;
    scene.add(bolt);
    flashLight.position.set(gx, end.y + 45, gz);
    boltAge = 0; boltFrames = 0;
    return end;
  }

  // 雷声：用滤波噪声合成一声闷雷（浏览器要求先有用户操作才能出声）
  let actx = null, noise = null;
  function ensureAudio() {
    if (actx || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const len = Math.floor(actx.sampleRate * 2.6), buf = actx.createBuffer(1, len, actx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      noise = buf;
    } catch (e) { actx = null; }
  }
  function thunder(delay, gain) {
    if (!actx || !noise || actx.state !== 'running') return;
    const t0 = actx.currentTime + delay;
    const src = actx.createBufferSource(); src.buffer = noise;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, t0); lp.frequency.exponentialRampToValueAtTime(70, t0 + 2.2);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.001), t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.5);
    src.connect(lp); lp.connect(g); g.connect(actx.destination);
    src.start(t0); src.stop(t0 + 2.6);
  }

  return {
    pos, radius: R, drops: NR,
    unlock() { ensureAudio(); if (actx && actx.state === 'suspended') actx.resume(); },   // 第一次按键/点击时调用
    update(dt, t, camera, night = 0) {
      // 在雨林里自由游走：朝随机目标点慢慢飘，到了就换一个
      const dx = target.x - pos.x, dz = target.z - pos.z, dist = Math.hypot(dx, dz);
      retarget -= dt;
      if (dist < 12 || retarget <= 0) pickTarget();
      else { pos.x += (dx / dist) * 7 * dt; pos.z += (dz / dist) * 7 * dt; }

      // 乌云
      let i = 0;
      for (const p of puffs) {
        const br = 1 + Math.sin(t * 0.8 + p.ph) * 0.08;
        d.position.set(pos.x + p.x, pos.y + p.y + Math.sin(t * 0.5 + p.ph) * 2, pos.z + p.z);
        d.scale.set(p.r * 1.25 * br, p.r * 0.8 * (2 - br), p.r * 1.15 * br);
        d.updateMatrix();
        cloud.setMatrixAt(i++, d.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;

      // 雨
      for (let k = 0; k < NR; k++) {
        const p = drops[k];
        p.y -= p.sp * dt;
        if (p.y < p.gy || Math.abs(p.x - pos.x) > R * 1.2 || Math.abs(p.z - pos.z) > R * 1.2) spawnDrop(p);
        const j = k * 6;
        rp[j] = p.x; rp[j + 1] = p.y; rp[j + 2] = p.z;
        rp[j + 3] = p.x - 1.5; rp[j + 4] = p.y + 10; rp[j + 5] = p.z - 0.8;
      }
      rainGeo.attributes.position.needsUpdate = true;
      rain.material.opacity = lerp(0.55, 0.35, night);

      // 闪电与雷声：只有视角朝向雷暴云时才劈（看不到也听不到），光照也只落在雷暴云附近
      let facing = false;
      if (camera) {
        toStorm.subVectors(pos, camera.position);
        const far = toStorm.length();
        facing = far < 1600 && camera.getWorldDirection(viewDir).dot(toStorm) / (far || 1) > 0.55;
      }
      boltTimer -= dt;
      if (boltTimer <= 0) {
        boltTimer = 2.5 + rng() * 5;
        if (facing) {
          const hit = strike();
          const far = camera.position.distanceTo(hit);
          thunder(clamp(far / 500, 0, 3), clamp(1 - far / 1500, 0.05, 1) * 0.6);   // 越远雷声来得越晚、越轻
        }
      }
      if (facing && bolt) {
        boltAge += dt; boltFrames++;                             // 至少闪 3 帧，帧率低时也看得见
        if (boltAge > 0.34 && boltFrames >= 3) { flash = 0; removeBolt(); }
        else flash = boltFrames === 1 ? 1 : (boltFrames % 2 ? 0.25 : 0.85);   // 闪两三下
      } else { flash = 0; removeBolt(); }
      if (bolt) bolt.material.opacity = flash;
      flashLight.intensity = flash * 18;
      cloudMat.emissive.copy(cloudDark).lerp(cloudFlash, flash * 0.8);
    },
  };
}

// ---------- 树木 ----------
function nearSite(x, z, margin) {
  for (const s of SITES) if (siteDistance(s, x, z) < s.r1 + margin) return true;
  return false;
}

function treeGeos() {
  const pine = new GeoBuilder().at(0, 0, 0);
  pine.cyl(0.45, 0.6, 2.6, 0, 0, 0, P.trunk, 5);
  pine.cone(3.2, 4.6, 0, 2.0, 0, P.pine, 6).cone(2.5, 4.2, 0, 4.6, 0, P.pine, 6).cone(1.7, 3.8, 0, 7.0, 0, P.pineL, 6);
  const round = new GeoBuilder().at(0, 0, 0);
  round.cyl(0.5, 0.7, 3.4, 0, 0, 0, P.trunk, 5);
  round.ball(3.0, 0, 5.6, 0, P.leaf, 1, 0.9, 1).ball(2.1, 1.6, 7.2, 0.6, P.leafL, 1, 1, 1, 0).ball(1.9, -1.5, 6.8, -0.8, P.leaf, 1, 1, 1, 0);
  // 雨林乔木：高树干、宽树冠、垂下的藤蔓
  const jungle = new GeoBuilder().at(0, 0, 0);
  jungle.cyl(0.7, 1.15, 9.5, 0, 0, 0, P.woodD, 6);
  jungle.ball(6.6, 0, 11, 0, col(0x2f7d3a), 1.3, 0.55, 1.3, 1);
  jungle.ball(4.0, 3.4, 12.6, 1.6, col(0x43964a), 1, 0.7, 1, 0).ball(3.6, -3.2, 13.0, -1.4, col(0x286b33), 1, 0.7, 1, 0);
  jungle.cyl(0.13, 0.13, 5, 2.6, 5.2, 1.4, col(0x3f8a3f), 4).cyl(0.13, 0.13, 4.2, -2.8, 6, -0.9, col(0x3f8a3f), 4);
  // 雨林灌木与花
  const bush = new GeoBuilder().at(0, 0, 0);
  bush.ball(2.2, 0, 1.3, 0, col(0x3a8f45), 1.2, 0.75, 1.2, 0).ball(1.4, 1.5, 1.6, 0.6, col(0x55a84f), 1, 0.8, 1, 0);
  bush.ball(0.55, -0.8, 2.5, 0.9, col(0xff5f7a), 1, 1, 1, 0).ball(0.5, 1.2, 2.3, -0.7, col(0xffd23f), 1, 1, 1, 0);
  return { pine: pine.geometry(), round: round.geometry(), jungle: jungle.geometry(), bush: bush.geometry() };
}

function palmTree(b, x, y, z, ry, h) {
  b.at(x, y, z, ry);
  b.cyl(0.32, 0.5, h, 0, 0, 0, P.wood, 6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    b.add(new THREE.ConeGeometry(0.75, 5.2, 4), P.palm, b.xf(Math.sin(a) * 2.2, h - 0.4, Math.cos(a) * 2.2, a, Math.PI / 2 + 0.35, 0, 1, 1, 0.22));
  }
  b.ball(0.45, 0.3, h - 0.3, 0.2, P.woodD).ball(0.45, -0.3, h - 0.35, -0.2, P.woodD);
}

// 把实例按地块分组，便于视锥剔除
function scatter(scene, geo, mat, items, chunk = 1250) {
  const groups = new Map();
  for (const it of items) {
    const key = Math.floor((it.x + HALF) / chunk) + ',' + Math.floor((it.z + HALF) / chunk);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (const list of groups.values()) {
    const g = geo.clone();
    const mesh = new THREE.InstancedMesh(g, mat, list.length);
    const box = new THREE.Box3();
    let maxS = 0;
    list.forEach((it, i) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry, 0); d.scale.setScalar(it.s); d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, c.setScalar(it.tint));
      box.expandByPoint(d.position); maxS = Math.max(maxS, it.s);
    });
    const sph = new THREE.Sphere();
    box.getBoundingSphere(sph); sph.radius += 14 * maxS;
    g.boundingSphere = sph;
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

function buildTrees(scene) {
  const rng = mulberry32(20261208);
  const pines = [], rounds = [], palms = [], jungles = [], bushes = [];
  let tries = 0;
  while (pines.length + rounds.length < 3600 && tries++ < 80000) {
    const x = (rng() * 2 - 1) * 1900, z = (rng() * 2 - 1) * 1900;
    const h = getHeight(x, z);
    if (h < 4 || h > 100 || getSlope(x, z) > 0.7 || nearSite(x, z, 18)) continue;
    if (h < waterLevelAt(x, z) + 1.5) continue;                            // 湖里、河里不长树
    if (desertMask(x, z) > 0.1 || jungleMask(x, z) > 0.25) continue;          // 沙漠与雨林另有安排
    if (riverDist(x, z) < RIVER_HW + 16) continue;                              // 河道里不长树
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r) continue;
    if (rng() > smoothstep(0.42, 0.6, forestDensity(x, z)) * 0.9 + 0.06) continue;
    const item = { x, y: h - 0.3, z, s: 0.75 + rng() * 0.65, ry: rng() * 6.283, tint: 0.82 + rng() * 0.25 };
    (h > 32 || (z < -300 && rng() < 0.6) ? pines : rounds).push(item);
  }
  tries = 0;
  while (palms.length < 170 && tries++ < 40000) {
    const x = (rng() * 2 - 1) * 1900, z = (rng() * 2 - 1) * 1900;
    const h = getHeight(x, z);
    if (h < 1.4 || h > 5 || getSlope(x, z) > 0.3 || nearSite(x, z, 10)) continue;
    if (h < waterLevelAt(x, z) + 1.0) continue;                            // 水里不长棕榈
    palms.push({ x, y: h - 0.3, z, s: 0.8 + rng() * 0.5, ry: rng() * 6.283, tint: 0.9 + rng() * 0.15 });
  }
  // 热带雨林：高大乔木 + 灌木，密度远高于普通森林
  tries = 0;
  while (jungles.length < 900 && tries++ < 60000) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * JUNGLE.r * 1.15;
    const x = JUNGLE.x + Math.sin(a) * d, z = JUNGLE.z + Math.cos(a) * d;
    const h = getHeight(x, z);
    if (h < 3.2 || getSlope(x, z) > 0.6 || nearSite(x, z, 12) || riverDist(x, z) < RIVER_HW + 14) continue;
    if (h < waterLevelAt(x, z) + 1.5) continue;                            // 湖里、河里不长树
    if (jungleMask(x, z) < 0.22) continue;
    jungles.push({ x, y: h - 0.4, z, s: 0.8 + rng() * 0.7, ry: rng() * 6.283, tint: 0.8 + rng() * 0.3 });
    if (rng() < 0.55) {
      const bx = x + (rng() - 0.5) * 16, bz = z + (rng() - 0.5) * 16, bh = getHeight(bx, bz);
      if (bh > 3 && riverDist(bx, bz) > RIVER_HW + 8) bushes.push({ x: bx, y: bh - 0.3, z: bz, s: 0.9 + rng() * 1.1, ry: rng() * 6.283, tint: 0.85 + rng() * 0.25 });
    }
  }
  const geos = treeGeos();
  const palmGeo = new GeoBuilder();
  palmTree(palmGeo, 0, 0, 0, 8);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  scatter(scene, geos.pine, mat, pines);
  scatter(scene, geos.round, mat, rounds);
  scatter(scene, geos.jungle, mat, jungles);
  scatter(scene, geos.bush, mat, bushes);
  scatter(scene, palmGeo.geometry(), mat, palms);
  return {
    pines: pines.length, rounds: rounds.length, palms: palms.length, jungles: jungles.length, bushes: bushes.length,
    obstacles: [...pines, ...rounds, ...jungles, ...palms].map((o) => ({ x: o.x, z: o.z, r: 1.5 * o.s })),   // 给汽车碰撞用
  };
}

// ---------- 白云：成团随风飘动，飘到世界边缘时渐渐缩小，再从另一侧重新出现 ----------
const CLOUD_GLOW_DAY = col(0x7f8a96), CLOUD_GLOW_NIGHT = col(0x1f2638);
function buildClouds(scene) {
  const rng = mulberry32(77);
  const clouds = [];
  let total = 0;
  for (let i = 0; i < 60; i++) {
    const cx = (rng() * 2 - 1) * 3000, cz = (rng() * 2 - 1) * 3000;
    let cy = 230 + rng() * 150;
    const ground = getHeight(cx, cz);
    if (cy < ground + 90) cy = ground + 90 + rng() * 40;
    const n = 5 + Math.floor(rng() * 5), rx = 28 + rng() * 34, rz = 18 + rng() * 22;
    const puffs = [];
    for (let k = 0; k < n; k++) {
      const a = rng() * 6.283, d = Math.sqrt(rng()), r = 11 + rng() * 13;
      puffs.push({
        x: Math.cos(a) * d * rx, y: (rng() - 0.5) * 10 + r * 0.3, z: Math.sin(a) * d * rz,
        sx: r * (1.1 + rng() * 0.5), sy: r * (0.7 + rng() * 0.25), sz: r * (1 + rng() * 0.4), ph: rng() * 6.283,
      });
    }
    clouds.push({ x: cx, y: cy, z: cz, puffs, vx: 14 + rng() * 12, vz: 4 + rng() * 8, ph: rng() * 6.283 });
    total += n;
  }
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x7f8a96 });
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, total);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const d = new THREE.Object3D();
  const SPAN = 3400;                      // 云飘出这个范围就从对面绕回来
  function place(t) {
    let i = 0;
    for (const c of clouds) {
      const edge = 1 - smoothstep(SPAN * 0.82, SPAN, Math.max(Math.abs(c.x), Math.abs(c.z)));   // 靠近边界时缩小，不会凭空出现
      const bob = Math.sin(t * 0.35 + c.ph) * 3;
      for (const p of c.puffs) {
        const br = 1 + Math.sin(t * 0.6 + p.ph) * 0.07;                                        // 云团缓慢鼓动
        d.position.set(c.x + p.x * edge, c.y + p.y + bob, c.z + p.z * edge);
        d.scale.set(p.sx * br * edge, p.sy * (2 - br) * edge, p.sz * br * edge);
        d.updateMatrix();
        mesh.setMatrixAt(i++, d.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  place(0);
  return {
    count: total,
    update(dt, t, night = 0) {
      for (const c of clouds) {
        c.x += c.vx * dt; c.z += c.vz * dt;
        if (c.x > SPAN) c.x -= SPAN * 2; else if (c.x < -SPAN) c.x += SPAN * 2;
        if (c.z > SPAN) c.z -= SPAN * 2; else if (c.z < -SPAN) c.z += SPAN * 2;
      }
      place(t);
      mat.emissive.copy(CLOUD_GLOW_DAY).lerp(CLOUD_GLOW_NIGHT, night);   // 夜里云层变暗
    },
  };
}
