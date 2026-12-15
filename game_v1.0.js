/* 云端漫游 v1.0 · 主程序：渲染器、键盘操控、自动起飞、飞行、镜头、界面 */
'use strict';

function boot() {
  const $ = (id) => document.getElementById(id);
  const loading = $('loading');
  if (!window.THREE) { loading.textContent = '未找到 three.min.js，请确认它与 index.html 在同一目录'; return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { loading.textContent = '当前浏览器无法启用 WebGL，无法运行本游戏'; return; }

  THREE.ColorManagement.legacyMode = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // ---------- 搭建世界 ----------
  const scene = new THREE.Scene();
  scene.background = HORIZON;
  scene.fog = new THREE.Fog(HORIZON, 700, 6500);
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 1, 40000);

  buildTerrain(scene);
  const water = buildWater(scene);
  const lakes = buildLakes(scene);
  const river = buildRiver(scene);
  const sky = buildSky(scene);
  const snow = buildSnow(scene);
  const storm = buildStorm(scene);
  const trees = buildTrees(scene);
  const clouds = buildClouds(scene);
  const places = new GeoBuilder();
  buildCastle(places, SITE.castle);
  buildTown(places, SITE.town);
  buildVillage(places, SITE.village);
  buildLakeVillage(places, SITE.lakeVillage);
  buildPagoda(places, SITE.pagoda);
  buildFarm(places, SITE.farm);
  buildHarbor(places, SITE.harbor);
  buildBeach(places, SITE.beach);
  buildLighthouse(places, SITE.lighthouse);
  buildRunway(places, SITE.runway);
  buildJapan(places, SITE.japan);
  buildDesert(places, SITE.desert);
  buildRome(places, SITE.rome);
  buildChinaGarden(places, SITE.garden);
  buildMosque(places, SITE.mosque);
  buildIsland(places);
  const volcano = buildVolcano(places, scene);
  scene.add(places.mesh(MAT));
  // 夜间发光的窗户与路灯
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false });
  const glow = GLOW.mesh(glowMat, false);
  glow.visible = false;
  scene.add(glow);
  const mills = buildWindmills(places, SITE.windmill, scene);
  const boats = buildBoats(scene);
  const lakeBoat = buildLakeBoat(scene);
  const { group, prop } = buildPlane(scene);
  const airflow = buildAirflow(scene, group);

  // ---------- 飞机状态：停在跑道南端，机头朝岛心 ----------
  const rw = SITE.runway;
  const plane = { pos: new THREE.Vector3(rw.x, rw.h + 2.6, rw.z + 85), yaw: Math.PI, pitch: 0, roll: 0, speed: 0, turn: 0 };
  // ---------- 载具都停在跑道附近；人物出生在它们旁边 ----------
  // 载具位置每帧同步到这些圆盘里，行人和载具互相都撞不进去（飞机降落后停在别处也照样有效）
  const hb = SITE.harbor, hbS = Math.sin(hb.ang), hbC = Math.cos(hb.ang);   // 港口：局部 +Z 朝海
  const dockX = hb.x + 10 * hbC + 131 * hbS, dockZ = hb.z - 10 * hbS + 131 * hbC;   // 轮船停在中间栈桥靠海的一侧（水足够深，离栈桥留出空隙）
  const blockers = {
    plane: { x: plane.pos.x, z: plane.pos.z, r: 7 },
    car: { x: rw.x + 26, z: rw.z + 40, r: 4.2 },
    moto: { x: rw.x + 36, z: rw.z + 40, r: 2.4 },
    ship: { x: dockX, z: dockZ, r: 8 },
    heli: { x: rw.x + 40, z: rw.z + 60, r: 6 },
    horse: { x: rw.x + 22, z: rw.z + 22, r: 2.2 },
  };
  const grid = buildObstacleGrid(places, trees.obstacles);
  const worldMap = createWorldMap(places, $('map'), $('mini'));   // 按 M 打开的全岛地图 + 右上角小地图
  const car = createCar(scene, grid, { x: rw.x + 26, z: rw.z + 40, yaw: Math.PI }, [blockers.plane, blockers.moto, blockers.ship, blockers.heli, blockers.horse]);
  const moto = createMoto(scene, grid, { x: rw.x + 36, z: rw.z + 40, yaw: Math.PI }, [blockers.plane, blockers.car, blockers.ship, blockers.heli, blockers.horse]);
  const ship = createShip(scene, grid, { x: dockX, z: dockZ, yaw: hb.ang });
  const heli = createHeli(scene, grid, { x: rw.x + 40, z: rw.z + 60, yaw: Math.PI });
  const horse = createHorse(scene, grid, { x: rw.x + 22, z: rw.z + 22, yaw: Math.PI }, [blockers.plane, blockers.car, blockers.moto, blockers.ship, blockers.heli]);
  const walker = createWalker(scene, grid, { x: rw.x + 20, z: rw.z + 6, yaw: 0 }, [blockers.plane, blockers.car, blockers.moto, blockers.ship, blockers.heli, blockers.horse]);   // 面朝南，飞机、汽车、摩托车、直升机、马都在视野里
  let vehicle = null;   // null 步行 / plane 小飞机 / car 小汽车 / moto 摩托车 / ship 轮船 / heli 直升机 / horse 马
  const gv = () => (vehicle === 'moto' ? moto : vehicle === 'ship' ? ship : vehicle === 'horse' ? horse : car);   // 当前驾驶的地面/水面载具
  const focusPos = () => (vehicle === 'plane' ? plane.pos : vehicle ? gv().pos : walker.pos);
  const focusYaw = () => (vehicle === 'plane' ? plane.yaw : vehicle ? gv().yaw : walker.yaw);
  let state = 'ready';   // ready 等待开始 → walk 步行 → takeoff 自动起飞 → fly 飞行 / drive 驾驶 / landing 降落
  let nearVeh = null;
  let time = 0, orbit = 0.6, region = '';
  let clockH = 9;        // 游戏内时间（小时，0~24 循环）；游戏里 24 小时 = 现实 10 分钟
  let shownMin = -1;

  const keys = { up: false, down: false, left: false, right: false, boost: false, brake: false };
  const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'brake' };
  const HINT = {
    walk: '↑ 前进　↓ 后退　← 左转　→ 右转　Shift 跑步　F 上载具　B 物品　M 地图　E 火山喷发',
    plane: '↑ 上升　↓ 下降　← 左转　→ 右转　Shift 加速　空格 减速　F 降落下机　B 物品　M 地图　E 火山喷发',
    ground: '↑ 前进　↓ 刹车 / 倒车　← 左转　→ 右转　Shift 加速　空格 刹车　F 下车　B 物品　M 地图　E 火山喷发',
    ship: '↑ 前进　↓ 刹车 / 倒车　← 左转　→ 右转　Shift 加速　空格 刹车　F 下船　B 物品　M 地图　E 火山喷发',
    heli: '↑ 上升　↓ 下降　← 左转　→ 右转　Shift 前进　空格 后退　F 垂直降落下机　B 物品　M 地图　E 火山喷发',
    horse: '↑ 前进　↓ 后退　← 左转　→ 右转　Shift 奔跑　空格 停下　F 下马　B 物品　M 地图　E 火山喷发',
  };
  const VEH = [
    { id: 'plane', name: '小飞机', reach: 13, pos: () => plane.pos },
    { id: 'car', name: '小汽车', reach: 9, pos: () => car.pos },
    { id: 'moto', name: '摩托车', reach: 7, pos: () => moto.pos },
    { id: 'ship', name: '轮船', reach: 44, pos: () => ship.pos },
    { id: 'heli', name: '直升机', reach: 12, pos: () => heli.pos },
    { id: 'horse', name: '马', reach: 7, pos: () => horse.pos },
  ];

  function start() {
    if (state !== 'ready') return;
    storm.unlock();          // 有了用户操作才能播放雷声
    state = 'walk';
    $('start').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('edge').textContent = '已到世界边缘';
    $('hint').textContent = HINT.walk;
    toast('你在机场出生了，走到载具旁按 F 即可驾驶');
  }

  // ---------- 上下载具 ----------
  function nearestVehicle() {
    let best = null, bd = 1e9;
    for (const v of VEH) {
      const p = v.pos(), d = Math.hypot(p.x - walker.pos.x, p.z - walker.pos.z);
      if (d < v.reach && d < bd) { bd = d; best = v; }
    }
    return best;
  }
  // 把人物放到载具旁边能站的位置（左、右、后左、后右、后方）
  function placeWalkerNear(x, z, yaw, d) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;
    for (const [ox, oz] of [[-rx * d, -rz * d], [rx * d, rz * d], [-rx * d - fx * d, -rz * d - fz * d], [rx * d - fx * d, rz * d - fz * d], [-fx * d * 1.5, -fz * d * 1.5]]) {
      if (walker.canStand(x + ox, z + oz)) {
        walker.pos.set(x + ox, getHeight(x + ox, z + oz), z + oz);
        walker.yaw = yaw; walker.speed = 0;
        return true;
      }
    }
    return false;
  }
  function enterVehicle(v) {
    vehicle = v.id;
    walker.group.visible = false;
    nearVeh = null;
    if (v.id === 'plane') { state = 'takeoff'; $('edge').textContent = '已到世界边缘，正在自动返航'; $('hint').textContent = HINT.plane; toast('正在起飞…'); }
    else if (v.id === 'ship') { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.ship; toast('轮船起航，按住 ↑ 前进'); }
    else if (v.id === 'heli') { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.heli; toast('按住 ↑ 垂直起飞，Shift 前进'); }
    else if (v.id === 'horse') { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.horse; toast('上马了，按住 ↑ 前进，Shift 奔跑'); }
    else { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.ground; toast('按住 ↑ 前进，用 ← → 转向'); }
  }
  // 轮船下船：在船周围一圈圈找能站人的岸
  function placeWalkerOnShore() {
    for (let r = 10; r <= 46; r += 2) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 6.283, x = ship.pos.x + Math.sin(a) * r, z = ship.pos.z + Math.cos(a) * r;
        if (walker.canStand(x, z)) {
          walker.pos.set(x, getHeight(x, z), z);
          walker.yaw = Math.atan2(x - ship.pos.x, z - ship.pos.z); walker.speed = 0;
          return true;
        }
      }
    }
    return false;
  }
  function leaveToWalk(msg) {
    vehicle = null; state = 'walk';
    walker.group.visible = true;
    $('edge').textContent = '已到世界边缘';
    $('hint').textContent = HINT.walk;
    toast(msg);
  }
  function toggleVehicle() {
    if (!vehicle) {
      const v = nearestVehicle();
      if (v) enterVehicle(v); else toast('附近没有载具，走到飞机、汽车、摩托车或轮船旁再按 F');
      return;
    }
    if (vehicle === 'plane') {
      if (state === 'landing') return;
      const floor = Math.max(getHeight(plane.pos.x, plane.pos.z), waterLevelAt(plane.pos.x, plane.pos.z)) + 2.6;
      if (plane.pos.y - floor > 30) { toast('飞机飞得太高，飞低一点再按 F 降落下机'); return; }
      state = 'landing';
      toast('正在降落…');
      return;
    }
    if (vehicle === 'heli') {   // 直升机：停稳在地面才能下机，否则自动垂直降落
      if (state === 'landing') return;
      if (!heli.landed && heli.pos.y - heli.minHeight(heli.pos.x, heli.pos.z).ground > 220) { toast('直升机飞得太高，先降到低空再按 F 降落'); return; }
      state = 'landing';
      toast('正在垂直降落…');
      return;
    }
    const g = gv();
    if (Math.abs(g.speed) > 5) { toast('先停稳再按 F 下车'); return; }
    g.speed = 0;
    if (vehicle === 'ship') {   // 轮船：要在附近找到能站人的岸才能下船
      if (!placeWalkerOnShore()) { toast('船离岸太远，靠岸后再按 F 下船'); return; }
      leaveToWalk('已下船');
      return;
    }
    if (!placeWalkerNear(g.pos.x, g.pos.z, g.yaw, vehicle === 'car' ? 6.2 : 4)) { toast('这里太挤了，换个地方下车'); return; }
    leaveToWalk('已下车');
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  window.addEventListener('keydown', (e) => {
    // 用 e.code 判断按键位置：Shift 的 e.key 是 "Shift"、空格的 e.key 是 " "，不能直接当键名用
    const k = KEYMAP[e.code] || KEYMAP[e.key];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') toast(volcano.trigger());
    if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') {   // M：全岛地图（不触发开始）
      const on = worldMap.toggle();
      if (on && bag.visible) bag.toggle();                        // 地图和物品栏只能同时开一个
      toast(on ? '地图已打开，再按 M 关闭' : '地图已关闭');
      return;
    }
    if (e.code === 'KeyB' || e.key === 'b' || e.key === 'B') {   // B：物品栏（不触发开始）
      const on = bag.toggle();
      if (on && worldMap.visible) worldMap.toggle();              // 地图和物品栏只能同时开一个
      toast(on ? '物品栏已打开，游戏已暂停' : '物品栏已关闭');
      return;
    }
    if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') {   // F：上下载具
      if (state !== 'ready') toggleVehicle();
      return;
    }
    if (state === 'ready' && !e.ctrlKey && !e.metaKey && !e.altKey) start();
  });
  window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code] || KEYMAP[e.key]; if (k) keys[k] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  $('startBtn').addEventListener('click', start);
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- 飞行 ----------
  const fwd = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3();

  function fly(dt) {
    const flying = state === 'fly';
    const turnIn = flying ? (keys.left ? 1 : 0) - (keys.right ? 1 : 0) : 0;
    const pitchIn = flying ? (keys.up ? 1 : 0) - (keys.down ? 1 : 0) : 0;
    const base = flying ? (keys.boost ? 96 : keys.brake ? 22 : 48) : 48;
    // 爬升会掉速，俯冲会加速，所以速度读数会一直有变化
    const targetSpeed = base * (1 - plane.pitch * 0.28);
    plane.speed = lerp(plane.speed, targetSpeed, 1 - Math.exp(-dt * (flying ? 1.6 : 0.8)));
    plane.turn = lerp(plane.turn, turnIn * 0.95, 1 - Math.exp(-dt * 4));
    plane.yaw += plane.turn * dt;
    // 按住上下键改变俯仰，松开后自动改平
    const targetPitch = flying ? pitchIn * 0.6 : (plane.speed > 30 ? 0.2 : 0);
    plane.pitch = lerp(plane.pitch, targetPitch, 1 - Math.exp(-dt * 2.2));

    // 飞到世界边缘时自动掉头返航
    const edge = Math.hypot(plane.pos.x, plane.pos.z) > LIMIT;
    if (edge) {
      let diff = Math.atan2(-plane.pos.x, -plane.pos.z) - plane.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      plane.yaw += clamp(diff, -1, 1) * 1.1 * dt;
    }

    const cp = Math.cos(plane.pitch);
    fwd.set(Math.sin(plane.yaw) * cp, Math.sin(plane.pitch), Math.cos(plane.yaw) * cp);
    plane.pos.addScaledVector(fwd, plane.speed * dt);

    // 不让飞机钻进地面、海面、河面或建筑
    const floor = Math.max(getHeight(plane.pos.x, plane.pos.z), waterLevelAt(plane.pos.x, plane.pos.z)) + (flying ? 4 : 2.6);
    const minAlt = floor + obstacleClearance(plane.pos.x, plane.pos.z);
    if (plane.pos.y < minAlt) plane.pos.y = minAlt;
    if (plane.pos.y < minAlt + 14 && plane.pitch < 0.12) plane.pitch = lerp(plane.pitch, 0.12, 1 - Math.exp(-dt * 5));
    if (plane.pos.y > 620 && plane.pitch > 0) plane.pitch = lerp(plane.pitch, 0, 1 - Math.exp(-dt * 4));
    plane.roll = lerp(plane.roll, -plane.turn * 0.75, 1 - Math.exp(-dt * 5));

    if (state === 'takeoff' && plane.pos.y - floor > 35) {
      state = 'fly';
      toast('起飞成功！用方向键自由飞行');
    }

    // 追尾镜头
    want.set(plane.pos.x - Math.sin(plane.yaw) * 22, plane.pos.y + 7, plane.pos.z - Math.cos(plane.yaw) * 22);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 3;
    if (want.y < camFloor) want.y = camFloor;
    camera.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    look.copy(plane.pos).addScaledVector(fwd, 14); look.y += 2;
    camera.lookAt(look);
    $('edge').classList.toggle('show', edge);
  }

  // ---------- 地面载具（汽车 / 摩托车） ----------
  function drive(dt) {
    const g = gv();
    g.step(dt, keys);
    // 追尾镜头
    want.set(g.pos.x - Math.sin(g.yaw) * g.camDist, g.pos.y + g.camH, g.pos.z - Math.cos(g.yaw) * g.camDist);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 2.5;
    if (want.y < camFloor) want.y = camFloor;
    camera.position.lerp(want, 1 - Math.exp(-dt * 7));
    look.set(g.pos.x + Math.sin(g.yaw) * 6, g.pos.y + 2.2, g.pos.z + Math.cos(g.yaw) * 6);
    camera.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(g.pos.x, g.pos.z) > LIMIT - 70);
  }

  // ---------- 步行 ----------
  function walk(dt) {
    walker.step(dt, keys);
    // 追尾镜头
    want.set(walker.pos.x - Math.sin(walker.yaw) * walker.camDist, walker.pos.y + walker.camH, walker.pos.z - Math.cos(walker.yaw) * walker.camDist);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 2;
    if (want.y < camFloor) want.y = camFloor;
    camera.position.lerp(want, 1 - Math.exp(-dt * 8));
    look.set(walker.pos.x + Math.sin(walker.yaw) * 4, walker.pos.y + 2.4, walker.pos.z + Math.cos(walker.yaw) * 4);
    camera.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(walker.pos.x, walker.pos.z) > LIMIT - 60);
    const near = nearestVehicle();
    if (near && near !== nearVeh) toast('按 F 上' + near.name);
    nearVeh = near;
  }

  // ---------- 直升机 ----------
  function heliCam(dt) {
    want.set(heli.pos.x - Math.sin(heli.yaw) * heli.camDist, heli.pos.y + heli.camH, heli.pos.z - Math.cos(heli.yaw) * heli.camDist);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 3;
    if (want.y < camFloor) want.y = camFloor;
    camera.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    look.set(heli.pos.x + Math.sin(heli.yaw) * 8, heli.pos.y + 2, heli.pos.z + Math.cos(heli.yaw) * 8);
    camera.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(heli.pos.x, heli.pos.z) > LIMIT - 70);
  }
  function heliFly(dt) {
    heli.step(dt, keys);
    heliCam(dt);
  }
  // 自动垂直降落：减速、慢慢降下来，落地后下机；脚下是建筑或树时降不下去
  function landHeli(dt) {
    heli.speed = lerp(heli.speed, 0, 1 - Math.exp(-dt * 2));
    heli.vy = lerp(heli.vy, -9, 1 - Math.exp(-dt * 3));
    heli.steer = lerp(heli.steer, 0, 1 - Math.exp(-dt * 4));
    heli.pos.x += Math.sin(heli.yaw) * heli.speed * dt;
    heli.pos.z += Math.cos(heli.yaw) * heli.speed * dt;
    const m = heli.minHeight(heli.pos.x, heli.pos.z);
    heli.pos.y = Math.max(m.minY, heli.pos.y + heli.vy * dt);
    heli.pitch = lerp(heli.pitch, 0, 1 - Math.exp(-dt * 3));
    heli.roll = lerp(heli.roll, 0, 1 - Math.exp(-dt * 3));
    heliCam(dt);
    if (heli.pos.y <= m.minY + 0.05) {
      if (m.minY - m.ground > 1.5) { state = 'drive'; toast('这里没法降落（建筑、树木或水面），换个空旷的陆地'); return; }
      if (Math.abs(heli.speed) < 1.5) {
        heli.speed = 0; heli.vy = 0; heli.landed = true;
        if (placeWalkerNear(heli.pos.x, heli.pos.z, heli.yaw, 9)) leaveToWalk('已降落下机');
        else { state = 'drive'; toast('这里太挤了，换个地方降落'); }
      }
    }
  }

  // ---------- 降落：飞机自动减速降到地面，落地后下机 ----------
  function landing(dt) {
    if (vehicle === 'heli') { landHeli(dt); return; }
    const floor = Math.max(getHeight(plane.pos.x, plane.pos.z), waterLevelAt(plane.pos.x, plane.pos.z)) + 2.6;
    const minAlt = floor + obstacleClearance(plane.pos.x, plane.pos.z);
    plane.speed = lerp(plane.speed, 0, 1 - Math.exp(-dt * 1.4));
    plane.turn = 0;
    plane.pitch = lerp(plane.pitch, plane.pos.y > minAlt + 1 ? -0.1 : 0, 1 - Math.exp(-dt * 3));
    plane.roll = lerp(plane.roll, 0, 1 - Math.exp(-dt * 4));
    plane.pos.x += Math.sin(plane.yaw) * plane.speed * dt;
    plane.pos.z += Math.cos(plane.yaw) * plane.speed * dt;
    plane.pos.y = Math.max(minAlt, plane.pos.y - 24 * dt);
    want.set(plane.pos.x - Math.sin(plane.yaw) * 22, plane.pos.y + 7, plane.pos.z - Math.cos(plane.yaw) * 22);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 3;
    if (want.y < camFloor) want.y = camFloor;
    camera.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    look.set(plane.pos.x + Math.sin(plane.yaw) * 14, plane.pos.y + 2, plane.pos.z + Math.cos(plane.yaw) * 14);
    camera.lookAt(look);
    if (plane.pos.y <= minAlt + 0.05 && plane.speed < 6) {
      plane.speed = 0; plane.pitch = 0; plane.roll = 0;
      if (placeWalkerNear(plane.pos.x, plane.pos.z, plane.yaw, 10)) leaveToWalk('已降落下机');
      else { state = 'fly'; toast('这里没法下机，飞机重新起飞'); }
    }
  }

  // ---------- 轮船 ----------
  function sail(dt) {
    ship.step(dt, keys);
    const wl = ship.waterSurfaceAt(ship.pos.x, ship.pos.z);   // 镜头跟着当地水面走（上游高、下游低）
    want.set(ship.pos.x - Math.sin(ship.yaw) * ship.camDist, wl + ship.camH, ship.pos.z - Math.cos(ship.yaw) * ship.camDist);
    camera.position.lerp(want, 1 - Math.exp(-dt * 3.5));
    look.set(ship.pos.x + Math.sin(ship.yaw) * 10, wl + 3, ship.pos.z + Math.cos(ship.yaw) * 10);
    camera.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(ship.pos.x, ship.pos.z) > LIMIT - 60);
  }

  // ---------- 物品栏（B 键）：点击载具 → 确认 → 立刻加载到自己身边 ----------
  const BAG = [
    { id: 'plane', icon: '✈️', name: '小飞机', rule: '需要一块比较平整的地面', fail: '附近没有平整的空地，飞机需要一块平地' },
    { id: 'car', icon: '🚗', name: '小汽车', rule: '不能放在水上', fail: '附近没有能放车的陆地' },
    { id: 'moto', icon: '🏍️', name: '摩托车', rule: '不能放在水上', fail: '附近没有能放车的陆地' },
    { id: 'ship', icon: '🚢', name: '轮船', rule: '只能放在水面上', fail: '附近没有足够深的水面，轮船只能放在水上' },
    { id: 'heli', icon: '🚁', name: '直升机', rule: '需要一块平整的陆地', fail: '附近没有平整的陆地放直升机' },
    { id: 'horse', icon: '🐎', name: '马', rule: '不能放在水上', fail: '附近没有能放马的陆地' },
  ];
  const bag = {
    get visible() { return !$('bag').classList.contains('hidden'); },
    toggle() { $('bag').classList.toggle('hidden'); $('bagConfirm').classList.add('hidden'); return this.visible; },
  };
  $('bagGrid').innerHTML = BAG.map((it) => '<button class="bag-item" data-id="' + it.id + '"><span class="ico">' + it.icon + '</span><b>' + it.name + '</b><i>' + it.rule + '</i></button>').join('');
  let bagPick = null;
  $('bagGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.bag-item');
    if (!btn) return;
    bagPick = BAG.find((it) => it.id === btn.dataset.id);
    $('bagAsk').textContent = '把「' + bagPick.name + '」立刻加载到自己身边？';
    $('bagConfirm').classList.remove('hidden');
    btn.blur();
  });
  $('bagYes').addEventListener('click', (e) => { e.target.blur(); $('bagConfirm').classList.add('hidden'); if (bagPick) summon(bagPick.id); });
  $('bagNo').addEventListener('click', (e) => { e.target.blur(); $('bagConfirm').classList.add('hidden'); });

  // 飞机要放得下：周围一小圈都得是平地、没有水、没有建筑和树，也没有别的载具
  function planeSpotOk(x, z) {
    if (Math.hypot(x, z) > LIMIT - 60) return false;
    for (const [ox, oz] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [6, 6], [-6, 6], [6, -6], [-6, -6]]) {
      if (getHeight(x + ox, z + oz) < waterLevelAt(x + ox, z + oz) + 1.0) return false;   // 不能有水
      if (getSlope(x + ox, z + oz) > 0.12) return false;               // 要平整
      if (grid.solid(x + ox, z + oz)) return false;                    // 不能压到建筑或树
    }
    for (const b of [blockers.car, blockers.moto, blockers.ship, blockers.heli, blockers.horse]) if (Math.hypot(x - b.x, z - b.z) < b.r + 9) return false;
    return true;
  }
  // 直升机落点：能停的陆地，并且不压到别的载具
  function heliSpotOk(x, z) {
    if (!heli.canLand(x, z)) return false;
    for (const b of [blockers.plane, blockers.car, blockers.moto, blockers.ship, blockers.horse]) if (Math.hypot(x - b.x, z - b.z) < b.r + 7) return false;
    return true;
  }
  // 按物理规则找一个能放的位置：飞机要平地，汽车摩托不能下水，轮船只能在水面
  function findSpot(id, x, z, yaw) {
    const ok = id === 'plane' ? planeSpotOk : id === 'heli' ? heliSpotOk : id === 'ship' ? (cx, cz) => ship.canFloat(cx, cz, yaw) : (cx, cz) => (id === 'car' ? car : id === 'horse' ? horse : moto).canStand(cx, cz, yaw);
    const far = id === 'ship' ? 46 : 80;
    for (let r = 12; r <= far; r += 4) {
      for (let k = 0; k < 16; k++) {
        const a = yaw + (k / 16) * 6.283, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
        if (ok(cx, cz)) return { x: cx, z: cz };
      }
    }
    return null;
  }
  function summon(id) {
    const it = BAG.find((b) => b.id === id);
    if (vehicle === id) { toast('你已经在这个载具里了'); return; }
    if (vehicle === 'plane') { toast('先降落再加载其他载具'); return; }
    const p = focusPos(), yaw = focusYaw();
    const spot = findSpot(id, p.x, p.z, yaw);
    if (!spot) { toast(it.fail); return; }
    if (id === 'plane') { plane.pos.set(spot.x, getHeight(spot.x, spot.z) + 2.6, spot.z); plane.yaw = yaw; plane.speed = 0; plane.pitch = 0; plane.roll = 0; plane.turn = 0; }
    else if (id === 'ship') { ship.pos.set(spot.x, 0, spot.z); ship.yaw = yaw; ship.speed = 0; ship.steer = 0; }
    else if (id === 'heli') { heli.pos.set(spot.x, heli.minHeight(spot.x, spot.z).ground, spot.z); heli.yaw = yaw; heli.speed = 0; heli.vy = 0; heli.steer = 0; heli.pitch = 0; heli.roll = 0; heli.landed = true; }
    else { const v = id === 'car' ? car : id === 'horse' ? horse : moto; v.pos.set(spot.x, getHeight(spot.x, spot.z), spot.z); v.yaw = yaw; v.speed = 0; v.steer = 0; }
    bag.toggle();   // 关掉物品栏，直接看到载具出现在身边
    toast('已把' + it.name + '加载到身边，走过去按 F 驾驶');
  }

  function updateHud() {
    const ap = focusPos(), sp = vehicle === 'plane' ? plane.speed : vehicle ? Math.abs(gv().speed) : Math.abs(walker.speed);
    $('speed').textContent = Math.round(sp * 3.6);
    $('alt').textContent = Math.round(ap.y);
    const r = regionAt(ap.x, ap.z);
    if (r !== region) {
      region = r;
      const el = $('region');
      el.textContent = r;
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    }
    const mins = Math.floor(clockH * 60);
    if (mins !== shownMin) {
      shownMin = mins;
      $('clock').textContent = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
      $('daynight').textContent = sky.phase;
    }
  }

  function update(dt) {
    time += dt;
    clockH = (clockH + dt * 24 / DAY_SECONDS) % 24;
    const focus = focusPos();
    // 载具的当前位置同步给碰撞圆盘，行人和载具互相都撞不进去
    blockers.plane.x = plane.pos.x; blockers.plane.z = plane.pos.z;
    blockers.car.x = car.pos.x; blockers.car.z = car.pos.z;
    blockers.moto.x = moto.pos.x; blockers.moto.z = moto.pos.z;
    blockers.ship.x = ship.pos.x; blockers.ship.z = ship.pos.z;
    blockers.heli.x = heli.pos.x; blockers.heli.z = heli.pos.z;
    blockers.horse.x = horse.pos.x; blockers.horse.z = horse.pos.z;
    if (state === 'ready') {   // 等待开始：镜头绕着人物缓缓转
      orbit += dt * 0.22;
      want.set(focus.x + Math.sin(orbit) * 30, focus.y + 9, focus.z + Math.cos(orbit) * 30);
      camera.position.lerp(want, 1 - Math.exp(-dt * 3));
      look.copy(focus); look.y += 2;
      camera.lookAt(look);
    } else if (state === 'landing') {
      landing(dt);
    } else {
      // 帧率低时把一帧拆成若干小步，驾驶手感与碰撞才稳定
      const act = vehicle === 'plane' ? fly : vehicle === 'heli' ? heliFly : vehicle === 'ship' ? sail : vehicle ? drive : walk;
      for (let left = dt; left > 1e-4; left -= 0.05) act(Math.min(left, 0.05));
    }
    // 载具的模型始终跟着自己的状态走（停着的也要摆好）
    group.position.copy(plane.pos);
    group.rotation.set(-plane.pitch, plane.yaw, plane.roll);
    car.sync(dt);
    moto.sync(dt);
    ship.sync(dt, time);
    heli.sync(dt, vehicle === 'heli' ? 26 : 0);   // 旋翼只在驾驶时转动
    horse.sync(dt);
    if (moto.rider) moto.rider.visible = vehicle === 'moto';   // 骑手只在玩家骑车时出现
    if (horse.rider) horse.rider.visible = vehicle === 'horse';
    if (!vehicle) walker.sync(dt);
    prop.rotation.z += dt * (vehicle === 'plane' ? 38 : 6);
    airflow.update(dt, time, vehicle === 'plane' ? plane.speed : 0);
    for (const m of mills) m.rotation.z -= dt * 1.1;
    boats.update(time);
    lakeBoat.update(time);
    const ev = volcano.update(time, dt, focus);
    if (ev) toast(ev);
    water.update(time);
    lakes.update(time);
    river.update(time);
    clouds.update(dt, time, sky.night);
    storm.update(dt, time, camera, sky.night);
    snow.update(dt, time, sky.night);
    sky.update(camera, focus, clockH, dt, time);
    const beam = smoothstep(0.12, 0.45, sky.night);   // 驾驶中的地面载具在夜里自动开灯
    car.setBeam(vehicle === 'car' ? beam : 0);
    moto.setBeam(vehicle === 'moto' ? beam : 0);
    worldMap.update(focus, focusYaw(), time);
    glowMat.opacity = sky.night * 0.95;
    glow.visible = sky.night > 0.03;
    updateHud();
  }

  camera.position.set(walker.pos.x + Math.sin(orbit) * 30, walker.pos.y + 9, walker.pos.z + Math.cos(orbit) * 30);
  camera.lookAt(walker.pos);
  loading.classList.add('hidden');
  $('start').classList.remove('hidden');

  const clock = new THREE.Clock();
  window.__dbg = { scene, camera, renderer, walker, plane, ship, car, moto, heli, horse, worldMap, bag, freeze: false };   // 调试用，验证完删掉
  renderer.setAnimationLoop(() => {
    // 按真实经过的时间推进，帧率低时游戏时间也不会变慢；上限 0.5 秒，避免切回标签页时一次跳太多
    const dt = Math.min(clock.getDelta(), 0.5);
    // 打开全岛地图或物品栏时游戏暂停：只刷新地图，不推进任何模拟
    if (window.__dbg.freeze) { if (worldMap.visible) worldMap.update(focusPos(), focusYaw(), time); }
    else if (worldMap.visible) worldMap.update(focusPos(), focusYaw(), time);
    else if (bag.visible) { /* 物品栏打开：暂停 */ }
    else update(dt);
    renderer.render(scene, camera);
  });
}

// 先让“正在生成世界”显示出来，再开始搭建
window.addEventListener('load', () => setTimeout(boot, 50));
