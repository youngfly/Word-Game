/* 云端漫游 v1.0 · 火山岛村落、熔岩湖与喷发动画 */
'use strict';

// ---------- 火山岛上的海岛村落：椰子树、小木屋、码头、礁石 ----------
function buildIsland(b) {
  const V = VOLCANO, rng = mulberry32(808);
  for (let i = 0; i < 24; i++) {                                       // 椰子树
    const a = rng() * 6.283, r = V.r + (12 + rng() * 80)*WORLD_SCALE;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > 2.5 && h < 14) palmTree(b, x, h - 0.3, z, rng() * 6.283, 7 + rng() * 3.5);
  }
  for (let i = 0; i < 6; i++) {                                        // 小木屋
    const a = 2.2 + i * 0.28, r = V.r + (50 + (i % 2) * 14)*WORLD_SCALE;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > 2.5) house(b, x, z, 7 + rng() * 2, 6.5 + rng() * 2, 4.2 + rng() * 1.2, 3 + rng() * 1.2, P.wallWood, [P.roofRed, P.roofTeal, P.roofBrown][i % 3], a + Math.PI);
  }
  // 北坡木屋旁的小院，前方留出通往山脚的开口。
  for(let i=0;i<6;i++){
    const a=2.2+i*.28,r=V.r+(50+i%2*14)*WORLD_SCALE;
    const point=(u,v)=>[V.x+Math.sin(a)*(r+v)+Math.cos(a)*u,V.z+Math.cos(a)*(r+v)-Math.sin(a)*u];
    for(const side of [-1,1]){
      const [x,z]=point(16*side,4);
      if(getSlope(x,z)<.18) house(b,x,z,6.6,6,4,2.8,P.wallWood,side<0?P.roofTeal:P.roofBrown,a+Math.PI+side*.28);
      for(let j=0;j<4;j++){
        const [px,pz]=point(side*(6+j*5),-11-j%2*3);
        palmTree(b,px,getHeight(px,pz)-.35,pz,j*1.9,7+j);
      }
    }
    for(let j=-5;j<=5;j++){
      const [x,z]=point(j*4,11);
      b.at(x,getHeight(x,z)-.35,z,a);
      b.cyl(.16,.19,1.83,0,0,0,P.woodD,7);
      if(j<5){
        const [xx,zz]=point(j*4+4,11);
        for(const y of [.85,1.53]) beam(b.detail(),[0,y,0],[4,y+getHeight(xx,zz)-getHeight(x,z),0],.16,P.wood);
      }
    }
  }
  // 码头：朝主岛方向伸进海里
  const d0 = Math.atan2(-V.x, -V.z), dx = Math.sin(d0), dz = Math.cos(d0);
  let t = V.r;
  while (getHeight(V.x + dx * t, V.z + dz * t) > 0.6 && t < V.isle + 80) t += 2;
  b.at(V.x + dx * t, 0, V.z + dz * t, d0);
  b.box(5, 0.5, 40, 0, 1.6, 14, P.wood);
  for (let k = 0; k < 4; k++) for (const sx of [-2.2, 2.2]) b.pile(.35,sx,2,-2+k*11,P.woodD);
  const pier=b.detail();
  for(let i=0;i<64;i++) pier.box(5.07,.065,.602,0,2.09,-5.69+i*.625,i%4?P.wood:P.woodL);
  for(const side of [-1,1]) for(let j=0;j<4;j++){
    const z=-2+11*j,x=side*2.2;
    pier.cyl(.28,.31,1.24,x,2,z,P.woodD,10);
    for(let i=0;i<3;i++) pier.cyl(.315,.315,.056,x,2.93+i*.068,z,col(0xd6bf89),12);
    if(j<3) {
      const mid=[x,2.53,z+5.5];
      beam(pier,[x,3,z],mid,.071,P.woodL);
      beam(pier,mid,[x,3,z+11],.071,P.woodL);
    }
  }
  // 岸线逐条射线采样，在岬角砌出高低错落的六方玄武岩柱，沙湾留作登陆。
  const shoreRng=mulberry32(3419);
  for(let i=0;i<64;i++){
    const a=(i+shoreRng()*.58)*Math.PI/32,u=Math.sin(a),v=Math.cos(a);
    if(u*dx+v*dz>.995) continue;
    let r=1430;
    while(r<1870 && getHeight(V.x+u*r,V.z+v*r)>1) r+=5;
    if(r>1710){
      for(let row=-2;row<=2;row++) for(let j=-4;j<=4;j++){
        const along=(j+(row&1)*.5)*4.85,dist=r+row*4.2;
        const x=V.x+dist*u+along*v,z=V.z+dist*v-along*u;
        const h=getHeight(x,z),rise=2.4+shoreRng()*5+1.8*(2-row)-.37*Math.abs(j);
        b.at(x,h-3,z,a);
        b.cyl(2.74,2.87,rise+3,0,0,0,col(0x41404a).multiplyScalar(.6+shoreRng()*.65),6);
        b.detail().cyl(2.45,2.74,.32,0,rise+3,0,col(0x706c69),6);
      }
    }else{
      for(let j=0;j<12;j++){
        const dist=r-34-shoreRng()*104,along=shoreRng()*93-46;
        const x=V.x+dist*u+along*v,z=V.z+dist*v-along*u,h=getHeight(x,z);
        if(h>3 && getSlope(x,z)<.38) palmTree(b,x,h-.43,z,6.28*shoreRng(),6+7*shoreRng());
      }
    }
  }
  // 沿山腰的熔岩脊散布成组的碎岩，较大岩块计入行走碰撞。
  for(let i=0;i<110;i++){
    const a=shoreRng()*6.283,r=157+shoreRng()*580;
    for(let j=0;j<8;j++){
      const angle=a+.042*(shoreRng()-.5),dist=r+j*4;
      const x=V.x+Math.sin(angle)*dist,z=V.z+Math.cos(angle)*dist;
      const size=.57+shoreRng()**2*4;
      b.at(x,getHeight(x,z)-size*.32,z,angle);
      const g=size>1.8?b:b.detail();
      g.ball(size,0,0,0,col(j%3?0x474046:0x723e30),1,.84,1.42,0);
    }
  }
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
  if(THREE.TSL) poolMat.userData.lavaPool=true;
  // 湖面伸入内壁，由真实地形裁出湖岸。两层漂移动噪声分开表现暗色岩壳和高温裂纹。
  poolMat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{magmaTime,magmaHeat,crustMap:SAND.noise});
    shader.vertexShader='varying vec2 lavaUV; uniform float magmaTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      lavaUV=position.xz;
      transformed.y+=.17*sin(position.x*.33+magmaTime)*cos(position.z*.37-magmaTime*.61);
    `);
    shader.fragmentShader='varying vec2 lavaUV; uniform float magmaTime,magmaHeat; uniform sampler2D crustMap;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=lavaUV*.006;
      vec2 drift=texture2D(crustMap,q+vec2(.007,-.003)*magmaTime).gb;
      float cell=texture2D(crustMap,q*1.63+drift*.071-vec2(.004,.009)*magmaTime).b;
      float crack=1.-smoothstep(.01,.115+.075*magmaHeat,abs(cell-.49));
      vec3 crust=mix(vec3(.052,.013,.009),vec3(.75,.047,.004),smoothstep(.25,.72,drift.x));
      diffuseColor.rgb=mix(crust,diffuseColor.rgb*vec3(1.55,2.4,1.),crack+.16*magmaHeat*(1.-crack));
    `);
  };
  const pool = new THREE.Mesh(new THREE.RingGeometry(0,82,96,32).rotateX(-Math.PI / 2), poolMat);
  pool.name='火山岛 · 熔岩湖';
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
      magmaTime.value=t;
      magmaHeat.value=k;
      pool.position.y=cy+.42*Math.sin(t*2.6)+6*k;
      poolMat.color.setHSL(0.05 + 0.03 * k, 1, 0.5 + 0.12 * k);
      return ev;
    },
  };
}
