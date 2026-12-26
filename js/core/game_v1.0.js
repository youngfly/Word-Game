/* 云端漫游 v1.0 · 主程序：渲染器、键盘操控、自动起飞、飞行、镜头、界面 */
'use strict';

// 以显示器回调时间排帧，保留不足一帧的余量，避免高刷屏累计误差。
function createFrameGate(fps=60) {
  const interval=1000/fps;
  let next;
  return now=>{
    if(next===undefined || now-next>=interval) next=now; // 首帧或长时间暂停后不补帧
    if(now+.75<next) return false; // 容忍浏览器时间戳取整
    next+=interval;
    return true;
  };
}

// 默认跟随相机独立更新。鼠标只改变渲染相机，松手时回到此刻的跟随视角。
function createFreeLook(canvas, camera, enabled) {
  const base = new THREE.PerspectiveCamera();
  const pivot = new THREE.Vector3(), offset = new THREE.Vector3(), angles = new THREE.Euler(0,0,0,'YXZ');
  const rotation = new THREE.Quaternion(), direction = new THREE.Vector3();
  const maxLookUp = 85*Math.PI/180;
  const upwardRange = () => Math.max(0,maxLookUp-Math.asin(clamp(base.getWorldDirection(direction).y,-1,1)));
  let pointer = null, x = 0, y = 0, yaw = 0, pitch = 0;
  function release(e) {
    if (pointer === null || (e?.pointerId != null && e.pointerId !== pointer)) return;
    const id = pointer;
    pointer = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.style.cursor = '';
  }
  canvas.addEventListener('pointerdown', e => {
    if (!enabled() || pointer !== null || e.button !== 0) return;
    pointer = e.pointerId;
    x = e.clientX; y = e.clientY;
    canvas.setPointerCapture(pointer);
    canvas.style.cursor = 'grabbing';
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (pointer !== e.pointerId) return;
    if (!(e.buttons & 1) || !enabled()) { release(e); return; }
    yaw -= (e.clientX-x)*0.006;
    pitch = clamp(pitch+(e.clientY-y)*0.006,-upwardRange(),1.25);
    x = e.clientX; y = e.clientY;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,release);
  window.addEventListener('blur',release);
  function reset() { release(); yaw = pitch = 0; }
  function update(dt, subject, centerHeight) {
    if (!enabled()) reset();
    if (pointer === null) {
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      const decay = Math.exp(-10*dt);
      yaw *= decay; pitch *= decay;
      if (Math.abs(yaw)+Math.abs(pitch)<0.001) yaw=pitch=0;
    }
    camera.position.copy(base.position);
    camera.quaternion.copy(base.quaternion);
    if (!yaw && !pitch) return;
    pivot.copy(subject); pivot.y += centerHeight;
    offset.subVectors(base.position,pivot);
    const elevation = Math.atan2(offset.y,Math.hypot(offset.x,offset.z));
    const azimuth = Math.atan2(offset.x,offset.z);
    // 仰视时相机降到目标附近的高度就停下，继续拖动只转镜头。
    const tilt = clamp(elevation+pitch,Math.min(elevation,-.08),1.4)-elevation;
    // 在目标局部坐标系旋转位置与朝向，保留原镜头的前视量。
    rotation.setFromEuler(angles.set(-tilt,azimuth+yaw,0));
    offset.applyAxisAngle(up,-azimuth).applyQuaternion(rotation);
    camera.position.copy(pivot).add(offset);
    const p=camera.position;
    p.y=Math.max(p.y,Math.max(getHeight(p.x,p.z),waterLevelAt(p.x,p.z))+1.25);
    const actual = Math.atan2(p.y-pivot.y,Math.hypot(offset.x,offset.z));
    const lookTilt = pitch<0 ? Math.min(-pitch,upwardRange()) : elevation-actual;
    rotation.setFromEuler(angles.set(lookTilt,azimuth+yaw,0));
    camera.quaternion.premultiply(inverse.setFromAxisAngle(up,-azimuth)).premultiply(rotation);
  }
  const up=new THREE.Vector3(0,1,0), inverse=new THREE.Quaternion();
  return {base,update,reset,release};
}

async function boot() {
  const $ = (id) => document.getElementById(id);
  const loading = $('loading');
  // 生成阶段使用原有节点编号，给首次材质上传和预绘留出进度。
  function progress(step,stage) {
    const percent=Math.round((step<=92 ? step*70/92 : 70+(step-92)*30/8)*10)/10;
    $('loadingBar').value=percent;
    $('loadingFill').style.transform='scaleX('+(percent/100)+')';
    for(const item of loading.querySelectorAll('[data-phase]'))
      item.classList.toggle('reached',step>=Number(item.dataset.phase));
    $('loadingPercent').textContent=percent+'%';
    $('loadingStage').textContent=stage;
    // 后台页可能收不到动画帧。让出主线程后继续生成，前台仍留一帧显示进度。
    return new Promise(resolve=>{
      if(document.hidden){
        // 后台定时器可能被限速，优先排入浏览器任务队列。
        if(window.scheduler?.yield) return window.scheduler.yield().then(resolve);
        setTimeout(resolve,0);
        return;
      }
      // 在两帧之间切走标签页，或整个窗口被遮挡时，也能进入下一阶段。
      let frame;
      const fallback=setTimeout(()=>{
        window.cancelAnimationFrame(frame);
        resolve();
      },150);
      frame=window.requestAnimationFrame(()=>{
        // 帧回调之后再开始计算，先让浏览器绘制本次进度。
        const resume=()=>{clearTimeout(fallback);resolve();};
        if(window.scheduler?.yield) window.scheduler.yield().then(resume);
        else frame=window.requestAnimationFrame(resume);
      });
    });
  }
  if (!window.THREE) { loading.textContent = '未找到 Three.js 运行库，请检查 js/lib 目录是否完整'; return; }
  await progress(1,'初始化图形环境');
  let renderer;
  // 抗锯齿在各自的后期处理管线中完成。
  const gpu=window.islandGPU;
  if(gpu) {
    try { renderer=await gpu.createRenderer(); }
    catch(error) { gpu.fallback(error);return; }
  } else try { renderer = new THREE.WebGLRenderer({ antialias: false }); }
  catch (e) { loading.textContent = '当前浏览器无法启用 WebGL，无法运行本游戏'; return; }
  if(!gpu && renderer.capabilities && !renderer.capabilities.isWebGL2 && !renderer.extensions.has('WEBGL_depth_texture')){
    renderer.dispose();
    loading.textContent='增强光影需要深度纹理支持，请启用浏览器硬件加速或使用支持 WebGL 2 的设备';
    return;
  }

  if(gpu) THREE.ColorManagement.enabled=true;
  else THREE.ColorManagement.legacyMode=false;
  function fitDisplay(){
    const w=window.innerWidth,h=window.innerHeight;
    // 仅限制高分屏的额外超采样，不降低 CSS 分辨率或界面清晰度。
    const scale=Math.max(1,Math.sqrt(2560*1440/Math.max(1,w*h)));
    const ratio=Math.min(window.devicePixelRatio || 1,2,scale);
    if(renderer.getPixelRatio?.()!==ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(w,h);
  }
  fitDisplay();
  if(!gpu) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if(renderer.domElement.dataset) renderer.domElement.dataset.renderer=gpu?'webgpu':'webgl';
  document.body.appendChild(renderer.domElement);

  // ---------- 搭建世界 ----------
  const scene = new THREE.Scene();
  scene.background = HORIZON;
  scene.fog = new THREE.Fog(HORIZON, 700, 6500);
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 1, 40000);

  async function runStages(steps){
    let step=steps.next();
    while(!step.done){
      await progress(...step.value);
      step=steps.next();
    }
    return step.value;
  }
  await runStages(terrainSteps);
  const terrain=await runStages(buildTerrainStages(scene));
  await progress(36,'铺设河湖与海洋');
  const water = buildWater(scene);
  await progress(37,'填充镜湖与翡翠湖');
  const lakes = buildLakes(scene);
  await progress(38,'连接河道与入海口');
  const river = buildRiver(scene);
  await progress(39,'生成天空与天气');
  const skyStart=scene.children.length;
  const sky = buildSky(scene);
  await progress(40,'生成雨雪与雷暴');
  const snow = buildSnow(scene);
  const storm = buildStorm(scene);
  const weather = buildWeather(scene);
  await progress(41,'模拟海风与沙尘');
  const marine = buildMarineWeather(scene,storm.thunder);
  const sandstorm = buildSandstorm(scene);
  await progress(42,'种植森林与草地');
  const atmosphere=scene.children.slice(skyStart);
  const trees = await runStages(buildTreeStages(scene,terrain));
  await progress(55,'铺开云层');
  const clouds = buildClouds(scene);
  await progress(56,'搭建城镇与地标');
  await gameFontReady;
  const firstBuilding=scene.children.length;
  const { places, launch, volcano, mills, buildingDetails, waterClock, waterworks, fountain, qiniandian } = await runStages(buildLandmarkStages(scene));
  await progress(78,'生成全岛建筑光影');
  installIslandLighting(places,scene.children.slice(firstBuilding),terrain.material);
  await progress(80,'布置灯光与载具');
  // 夜间发光的窗户与路灯
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false });
  const glow = GLOW.mesh(glowMat, false);
  glow.visible = false;
  scene.add(glow);
  await progress(81,'布置船只与小飞机');
  const boats = buildBoats(scene);
  const lakeBoat = buildLakeBoat(scene);
  const { group, prop } = buildPlane(scene);
  const airflow = buildAirflow(scene, group);

  // ---------- 飞机状态：停在跑道南端，机头朝岛心 ----------
  const rw = SITE.runway;
  const plane = { pos: new THREE.Vector3(rw.x, rw.h + 2.6, rw.z + 85), yaw: Math.PI, pitch: 0, roll: 0, speed: 0, turn: 0 };
  // 机场只停小飞机，保留直升机返航坐标。
  // 载具位置每帧同步到这些圆盘里，行人和载具互相都撞不进去（飞机降落后停在别处也照样有效）
  const hb = SITE.harbor, hbS = Math.sin(hb.ang), hbC = Math.cos(hb.ang);   // 港口：局部 +Z 朝海
  const dockX = hb.x + 10 * hbC + 131 * hbS, dockZ = hb.z - 10 * hbS + 131 * hbC;   // 轮船停在中间栈桥靠海的一侧（水足够深，离栈桥留出空隙）
  const blockers = {
    plane: { x: plane.pos.x, z: plane.pos.z, r: 7 },
    car: { x: rw.x + 26, z: rw.z + 40, r: 4.2 },
    moto: { x: rw.x + 36, z: rw.z + 40, r: 2.4 },
    ship: { x: dockX, z: dockZ, r: 8 },
    jetboat: { x: JET_BERTH.x, z: JET_BERTH.z, r: 3.5 },
    heli: { x: rw.x + 40, z: rw.z + 60, r: 6 },
    horse: { x: rw.x + 22, z: rw.z + 22, r: 2.2 },
  };
  await progress(82,'检查道路与建筑边界（1/4）');
  const grid = await runStages(buildObstacleStages(places, trees.obstacles));
  await progress(87,'组装可驾驶载具');
  const car = createCar(scene, grid, { x: rw.x + 26, z: rw.z + 40, yaw: Math.PI }, [blockers.plane, blockers.moto, blockers.ship, blockers.jetboat, blockers.heli, blockers.horse]);
  const moto = createMoto(scene, grid, { x: rw.x + 36, z: rw.z + 40, yaw: Math.PI }, [blockers.plane, blockers.car, blockers.ship, blockers.jetboat, blockers.heli, blockers.horse]);
  const ship = createShip(scene, grid, { x: dockX, z: dockZ, yaw: hb.ang }, [blockers.jetboat]);
  const jetboat=createJetboat(scene,grid,JET_BERTH,[blockers.ship]);
  const boatsById={ship,jetboat};
  const heli = createHeli(scene, grid, { x: rw.x + 40, z: rw.z + 60, yaw: Math.PI });
  const horse = createHorse(scene, grid, { x: rw.x + 22, z: rw.z + 22, yaw: Math.PI }, [blockers.plane, blockers.car, blockers.moto, blockers.ship, blockers.jetboat, blockers.heli]);
  for(const [id,body,dims] of [['car',car,CAR_DIMS],['moto',moto,MOTO_DIMS],['horse',horse,HORSE_DIMS],['ship',ship,SHIP_DIMS],['jetboat',jetboat,JET_DIMS]]) {
    Object.assign(blockers[id],{body,dims});
  }
  const summonOnly = {car, moto, heli, horse};
  for (const [id, craft] of Object.entries(summonOnly)) {
    blockers[id].active = false;
    craft.group.visible = false;
  }
  await progress(88,'创建角色与服装');
  // 镜湖新城西侧住宅街，沿街望向城区。
  const home = { x: SITE.metro.x - 485, z: SITE.metro.z + 12, yaw: 0.42 };
  const walker = createWalker(scene, grid, home, Object.values(blockers));
  await progress(89,'绘制全岛地图');
  const worldMap=createWorldMap(grid,$('map'),$('mini'),travel);
  await progress(90,'准备滑雪与雪崩效果');
  const board=createSnowboard(scene,walker);
  const avalanche=buildAvalanche(scene);
  await progress(91,'准备图鉴与操控');
  let vehicle = null;   // null 步行 / plane 小飞机 / car 小汽车 / moto 摩托车 / ship 轮船 / jetboat 摩托快艇 / heli 直升机 / horse 马
  const vehicles={board,moto,ship,jetboat,horse,car};
  const boostView=createBoostView(camera);
  const boostJets={
    moto:[createBoostJet(moto.group,'摩托车',.4,.75,-2.11,1)],
    car:[-1,1].map(s=>createBoostJet(car.group,'汽车',s*1.2,.6,-4.54,1.15)),
    plane:[-1,1].map(s=>createBoostJet(group,'飞机',s*.75,-.75,1.96,1.85)),
    heli:[-1,1].map(s=>createBoostJet(heli.group,'直升机',s*.7,4.55,-1.65,1.45)),
    ship:[-1,1].map(s=>createBoostJet(ship.group,'轮船',s*1.55,.32,-7.45,2.7,true)),
    jetboat:[createBoostJet(jetboat.group,'摩托快艇',0,0,-3.16,1.9,true)]
  };
  function updateBoost(dt,enabled) {
    let power=0;
    if(enabled && vehicle && keys.boost && !keys.brake) {
      if(vehicle==='plane' && state==='fly') power=plane.speed/(82*VEHICLE_SPEED);
      else if(vehicle==='heli' && state==='drive') power=heli.speed/HELI_DIMS.maxF;
      else if(state==='drive' && keys.up && !keys.down && blockers[vehicle]?.dims)
        power=gv().speed/blockers[vehicle].dims.maxBoost;
    }
    power=clamp(power,0,1);
    for(const id in boostJets) {
      for(const jet of boostJets[id]) jet(time,id===vehicle?power:0);
    }
    boostView.update(dt,power,enabled && !!vehicle);
  }
  const gv=()=>vehicles[vehicle];
  const focusPos = () => (vehicle === 'plane' ? plane.pos : vehicle === 'heli' ? heli.pos : vehicle ? gv().pos : walker.pos);
  const focusYaw = () => (vehicle === 'plane' ? plane.yaw : vehicle === 'heli' ? heli.yaw : vehicle ? gv().yaw : walker.yaw);
  let state = 'ready';   // ready 等待开始 / walk 步行 / jump 腾空 / chute 滑翔 / takeoff 起飞 / fly 飞行 / drive 驾驶 / landing 降落
  let watching=false;
  const timeDial=createTimeDial(camera);
  let parkRide=null;
  const racketGame=createRacketGame(scene,camera,$);
  const view = createFreeLook(renderer.domElement,camera,()=>!racketGame.active && !parkRide && !timeDial.mode && !watching && state!=='ready' && !worldMap.visible && !bag.visible);
  const follow = view.base;
  let nearVeh = null;
  let time = 0, region = '';
  let clockH = 9;        // 游戏内时间（小时，0~24 循环）；游戏里 24 小时 = 现实 10 分钟
  let climateTime=0;     // 风雨和云层跟随岛上时间，粒子和载具保留正常帧间隔
  let shownMin = -1;

  const keys = { up: false, down: false, left: false, right: false, boost: false, brake: false };
  const KEYMAP = {
    ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right',
    KeyW:'up', KeyS:'down', KeyA:'left', KeyD:'right',
    ShiftLeft:'boost', ShiftRight:'boost', Space:'brake', KeyC:'descend'
  };
  // 同方向可同时按下两个键，最后一个松开时才停止动作。
  const held = new Set();
  function controlCode(e) {
    if (KEYMAP[e.code]) return e.code;
    if (e.key===' ') return 'Space';
    return /^[wasd]$/i.test(e.key) ? 'Key'+e.key.toUpperCase() : e.key;
  }
  const HINT = {
    suit:'空格 上升　松开悬停　C 降落至地面或城市楼顶　W/S 前后　A/D 转向　Shift 加速　M 地图',
    armor:'空格 起飞　WASD 移动　Shift 跑步　F 上载具　B 图鉴　M 地图',
    board:'↑ 蹬板　← → 压刃转向　↓ / 空格 刹车　F 收板　M 地图',
    walk: 'WASD / 方向键 移动　Shift 跑步　空格 跳跃　F 上载具　B 图鉴　M 地图　E 火山喷发　H 火箭发射',
    jump: 'WASD / 方向键 调整方向　高处下落自动开伞',
    plane: '↑ 上升　↓ 下降　← 左转　→ 右转　Shift 加速　空格 减速　P 跳伞　F 降落下机　B 图鉴　M 地图　E 火山喷发',
    ground: '↑ 前进　↓ 刹车 / 倒车　← 左转　→ 右转　Shift 加速　空格 刹车　F 下车　B 图鉴　M 地图　E 火山喷发',
    jetboat: 'W / ↑ 油门　S / ↓ 减速或倒艇　A D / ← → 转向　Shift 加速　空格 制动　F 靠岸下艇　M 地图',
    ship: '↑ 前进　↓ 刹车 / 倒车　← 左转　→ 右转　Shift 加速　空格 刹车　F 下船　B 图鉴　M 地图　E 火山喷发',
    heli: '↑ 上升　↓ 下降　← 左转　→ 右转　Shift 前进　空格 后退　P 跳伞　F 垂直降落下机　B 图鉴　M 地图　E 火山喷发',
    horse: '↑ 前进　↓ 后退　← 左转　→ 右转　Shift 奔跑　空格 停下　F 下马　B 图鉴　M 地图　E 火山喷发',
  };
  const VEH = [
    { id: 'plane', name: '小飞机', reach: 13, pos: () => plane.pos },
    { id: 'car', name: '小汽车', reach: 9, pos: () => car.pos },
    { id: 'moto', name: '摩托车', reach: 7, pos: () => moto.pos },
    { id: 'ship', name: '轮船', reach: 44, pos: () => ship.pos },
    { id:'jetboat', name:'摩托快艇', reach:36, pos:()=>jetboat.pos },
    { id: 'heli', name: '直升机', reach: 12, pos: () => heli.pos },
    { id: 'horse', name: '马', reach: 7, pos: () => horse.pos },
  ];

  function start() {
    if (state !== 'ready') return;
    storm.unlock();          // 有了用户操作才能播放雷声
    state = 'walk';
    $('start').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('mini').classList.remove('hidden');
    $('edge').textContent = '已到世界边缘';
    $('hint').textContent = HINT.walk;
    toast('按住鼠标左键拖动环视，按 B 召唤载具，靠近后按 F 驾驶');
  }

  // ---------- 上下载具 ----------
  function nearestVehicle() {
    let best = null, bd = 1e9;
    for (const v of VEH) {
      if (blockers[v.id].active === false) continue;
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
        walker.pos.set(x + ox,grid.ground(x + ox, z + oz), z + oz);
        walker.yaw = yaw; walker.speed = 0;
        return true;
      }
    }
    return false;
  }
  function enterVehicle(v) {
    vehicle = v.id;
    if(vehicle==='horse') horseLookY=horse.pos.y;
    walker.group.visible = false;
    nearVeh = null;
    if (v.id === 'plane') { state = 'takeoff'; $('edge').textContent = '已到世界边缘，正在自动返航'; $('hint').textContent = HINT.plane; toast('正在起飞…'); }
    else if (boatsById[v.id]) {
      state='drive';
      $('edge').textContent='已到世界边缘';
      $('hint').textContent=HINT[v.id];
      toast(v.name+'起航，按住 W 或 ↑ 前进');
    }
    else if (v.id === 'heli') { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.heli; toast('按住 ↑ 垂直起飞，Shift 前进'); }
    else if (v.id === 'horse') { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.horse; toast('上马了，按住 ↑ 前进，Shift 奔跑'); }
    else { state = 'drive'; $('edge').textContent = '已到世界边缘'; $('hint').textContent = HINT.ground; toast('按住 ↑ 前进，用 ← → 转向'); }
  }
  // 靠岸下船：在船周围一圈圈找能站人的岸
  function placeWalkerOnShore(craft) {
    const reach=VEH.find(v=>v.id===vehicle).reach;
    for (let r = craft===jetboat ? 4 : 10; r <= reach; r += 2) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 6.283, x = craft.pos.x + Math.sin(a) * r, z = craft.pos.z + Math.cos(a) * r;
        if (walker.canStand(x, z)) {
          walker.pos.set(x,grid.ground(x, z), z);
          walker.yaw = Math.atan2(x - craft.pos.x, z - craft.pos.z); walker.speed = 0;
          return true;
        }
      }
    }
    return false;
  }
  function leaveToWalk(msg) {
    if(vehicle==='board') board.hide();
    if(vehicle==='jetboat') jetboat.rider.visible=false;
    vehicle = null; state = 'walk';
    walker.group.visible = true;
    $('edge').textContent = '已到世界边缘';
    $('hint').textContent = HINT.walk;
    toast(msg);
  }
  const canopy = buildParachute(walker.group);
  const berths = { plane: plane.pos.clone(), heli: heli.pos.clone() };
  let jumpTime=0, cliffGlide=false, openingSpeed=0;
  function parkAircraft() {
    const craft = vehicle === 'plane' ? plane : heli;
    const home = berths[vehicle];
    // 停机位被地面载具占用时沿跑道向北错开。
    let z = home.z;
    for (let i=0;i<7;i++) {
      if (!Object.entries(blockers).some(([id,b])=>id!==vehicle && b.active!==false &&
          Math.hypot(home.x-b.x,z-b.z)<b.r+blockers[vehicle].r)) break;
      z -= 18;
    }
    craft.pos.set(home.x,home.y,z);
    craft.yaw=Math.PI;
    craft.speed=craft.pitch=craft.roll=0;
    if (vehicle==='plane') plane.turn=0;
    else { heli.vy=heli.steer=0; heli.landed=true; }
    Object.assign(blockers[vehicle],{x:home.x,z});
  }

  function arrive(spot, message) {
    view.reset();
    walker.pos.set(spot.x,grid.ground(spot.x,spot.z),spot.z);
    walker.yaw=spot.yaw;
    walker.speed=walker.phase=walker.vy=0;
    canopy.visible=false;
    cliffGlide=false;
    nearVeh=null;
    leaveToWalk(message);
    walker.sync(0);
    $('edge').classList.remove('show');
    follow.position.set(spot.x-Math.sin(spot.yaw)*walker.camDist,walker.pos.y+walker.camH,spot.z-Math.cos(spot.yaw)*walker.camDist);
    follow.lookAt(spot.x,walker.pos.y+2.4,spot.z);
  }

  function travel(site) {
    if(timeDial.mode) return;
    if (bag.visible) return;
    if (!site) { worldMap.toggle(); return; }
    leaveLaunchView();
    const runway=site.id==='runway';
    const spot=drySpot(walker,site.x,site.z,runway?20:site.arrivalRadius??site.r1*0.76,
      runway?Math.PI/2:site.id==='harbor'?Math.PI:site.ang||0);
    if (!spot) { toast('附近没有安全落点'); return; }
    if (state==='ready') start();
    if (vehicle==='plane'||vehicle==='heli') parkAircraft();
    else if (vehicle) { gv().speed=0; gv().steer=0; }
    if (worldMap.visible) worldMap.toggle();
    arrive(spot,'已抵达'+site.name+(site.id?.startsWith('ski')?'，按 F 穿上滑雪板':''));
  }

  function bailOut() {
    if (vehicle!=='plane' && vehicle!=='heli') return;
    const p=focusPos();
    if (p.y-Math.max(getHeight(p.x,p.z),waterLevelAt(p.x,p.z))<15) {
      toast('先升到离地 15 米以上再跳伞');
      return;
    }
    walker.pos.copy(p);
    walker.yaw=focusYaw();
    walker.speed=0;
    parkAircraft();
    vehicle=null;
    openCanopy(false);
  }

  function openCanopy(fromCliff) {
    cliffGlide=fromCliff;
    openingSpeed=fromCliff?clamp(-walker.vy,4,15):15;
    if(fromCliff && walker.speed<0) {
      walker.yaw+=Math.PI;
      walker.speed=-walker.speed;
    }
    if(!fromCliff) walker.vy=0;
    canopy.rotation.z=0;
    canopy.scale.set(.12,.55,.3);
    state='chute';
    jumpTime=0;
    walker.group.visible=canopy.visible=true;
    $('edge').classList.remove('show');
    $('hint').textContent='A D / ← → 转向　W / ↑ 加速滑翔　S / ↓ 减速　空格 快速下降　M 地图';
    toast(fromCliff?'滑翔伞已自动展开':'已开伞，飞行器已返回机场');
  }

  function glide(dt) {
    const p=walker.pos;
    jumpTime+=dt;
    const open=smoothstep(0,cliffGlide ? .55 : .85,jumpTime);
    canopy.scale.set(lerp(.12,cliffGlide?1.24:1,open),.55+.45*open,.3+.7*open);
    const turn=Number(keys.left)-Number(keys.right);
    canopy.rotation.z=lerp(canopy.rotation.z,-turn*0.15,dt*4);
    walker.yaw+=turn*dt*Math.min(1,6/Math.max(1,walker.speed));
    const cruise=cliffGlide?10:8;
    walker.speed=approachSpeed(walker.speed,keys.up?15:keys.down?4:cruise,5,dt);
    const dx=Math.sin(walker.yaw), dz=Math.cos(walker.yaw);
    const x=p.x+dt*(walker.speed*dx+WIND.vector.value.x);
    const z=p.z+dt*(walker.speed*dz+WIND.vector.value.y);
    // 接近树木、楼顶时先挡住水平移动，让玩家还能转向和继续下降。
    const roof=grid.top(x,z,0.6,grid.ground(x,z)+1.28);
    if (Math.hypot(x,z)<LIMIT-30 && p.y>roof) { p.x=x; p.z=z; }
    walker.vy=approachSpeed(walker.vy,keys.brake?-10:-lerp(openingSpeed,cliffGlide?2.4:5,open),GRAVITY,dt);
    p.y+=dt*walker.vy;
    let floor=Math.max(grid.ground(p.x,p.z),waterLevelAt(p.x,p.z));
    if (p.y<=grid.top(p.x,p.z,0.6,floor+1.28)+1) {
      const clearing=drySpot(walker,p.x,p.z,3,walker.yaw,150);
      if (clearing) { p.x=clearing.x; p.z=clearing.z; floor=grid.ground(p.x,p.z); }
    }
    if (p.y<=floor) {
      const spot=drySpot(walker,p.x,p.z,0,walker.yaw,4200) ||
        drySpot(walker,rw.x,rw.z,20);
      if (spot) {
        spot.yaw=walker.yaw;
        arrive(spot,Math.hypot(spot.x-p.x,spot.z-p.z)>4?'已避开障碍，转至附近安全陆地':'安全着陆');
        return;
      }
    }
    want.set(p.x-dx*18,p.y+8,p.z-dz*18);
    want.y=Math.max(want.y,getHeight(want.x,want.z)+3);
    follow.position.lerp(want,1-Math.exp(-dt*5));
    follow.lookAt(p.x,p.y+4,p.z);
  }

  function equipBoard() {
    if(vehicle || state!=='walk') { toast('请先步行到积雪坡面'); return; }
    if(!board.mount(walker.pos,walker.yaw)) { toast('滑雪板仅限雪山积雪区，按 M 选择雪坡'); return; }
    vehicle='board'; state='drive';
    walker.group.visible=false;
    $('hint').textContent=HINT.board;
    if(bag.visible) bag.toggle();
    toast('已穿上滑雪板，顺坡滑行，空格刹车');
  }
  function unstrap(msg) {
    walker.pos.copy(board.pos); walker.yaw=board.yaw; walker.speed=0;
    leaveToWalk(msg);
    walker.sync(0);
  }
  function leaveRide() {
    places.starlight.leave();
    camera.near=parkRide.near;
    camera.updateProjectionMatrix();
    parkRide=null;
    walker.group.visible=true;
    clearControls();
    view.reset();
    view.update(0,walker.pos,2);
    $('hint').textContent=HINT.walk;
    toast('已返回上客区');
  }
  function toggleVehicle() {
    const court=state==='walk' && !vehicle && racketCourtAt(walker.pos);
    if(court && !worldMap.visible) {
      clearControls();
      view.reset();
      walker.speed=0;
      walker.group.visible=false;
      $('toast').classList.remove('show');
      racketGame.start(court);
      return;
    }
    const station=state==='walk' && !vehicle && places.starlight.near(walker.pos);
    if(station) {
      clearControls();
      view.reset();
      parkRide={near:camera.near,last:null,speed:0,direction:new THREE.Vector3()};
      camera.near=.08;
      camera.updateProjectionMatrix();
      walker.speed=0;
      walker.group.visible=false;
      places.starlight.board(station,time);
      $('hint').textContent=station.name+'　第一视角　F / Esc 返回上客区';
      toast('开始体验'+station.name+'，结束后自动返回');
      return;
    }
    if(vehicle==='board') { unstrap('已收起滑雪板'); return; }
    if (!vehicle) {
      const v = nearestVehicle();
      if (v) enterVehicle(v); else if(board.canStand(walker.pos.x,walker.pos.z)) equipBoard(); else toast('附近没有载具，靠近载具后再按 F');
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
    if (Math.abs(g.speed) > 1) { toast(boatsById[vehicle]?'先减速靠岸再按 F':'先停稳再按 F 下车'); return; }
    g.speed = 0;
    if (boatsById[vehicle]) {
      if (!placeWalkerOnShore(g)) { toast('船离岸太远，靠岸后再按 F 下船'); return; }
      g.steer=0;
      leaveToWalk(vehicle==='jetboat'?'已下艇':'已下船');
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

  function leaveLaunchView() {
    if(!watching) return;
    watching=false;
    $('hud').classList.remove('launch-view');
    $('launchStatus').classList.add('hidden');
    view.update(0,focusPos(),0);
  }
  renderer.domElement.addEventListener('click',leaveLaunchView);
  $('timeButton').addEventListener('click',()=>{
    if(racketGame.active || parkRide || timeDial.mode || watching || state==='ready' || worldMap.visible || bag.visible) return;
    clearControls();
    view.release();
    timeDial.open(clockH,focusPos());
  });
  window.addEventListener('keydown', (e) => {
    if(!loading.classList.contains('hidden')) return;
    if(timeDial.mode) { timeDial.keydown(e); return; }
    if(racketGame.active) {
      const code=e.code || (/^[fjkr]$/i.test(e.key)?'Key'+e.key.toUpperCase():controlCode(e));
      if(e.ctrlKey || e.altKey || e.metaKey) return;
      if(!e.repeat && (code==='KeyF' || code==='Escape' || e.key?.toLowerCase()==='f')) {
        racketGame.leave();
        clearControls();
        walker.group.visible=true;
        view.reset();
        view.update(0,walker.pos,2);
        $('hint').textContent=HINT.walk;
        return;
      }
      const action=KEYMAP[code];
      if(['up','down','left','right'].includes(action)) {
        held.add(code);
        keys[action]=true;
      } else if(['Space','KeyJ','KeyK','KeyR'].includes(code)) {
        if(!e.repeat) racketGame.press(code,keys);
      } else return;
      e.preventDefault();
      return;
    }
    if(parkRide) {
      if(!e.repeat && (e.code==='KeyF' || e.key?.toLowerCase()==='f' || e.code==='Escape')) leaveRide();
      return;
    }
    if(bag.visible && e.target===$('guideSearch') && (e.isComposing || e.code!=='Escape')) return;
    const guideKey=e.code==='KeyB'||e.key?.toLowerCase()==='b';
    const mapKey=e.code==='KeyM'||e.key?.toLowerCase()==='m';
    if ((guideKey || mapKey) && (e.repeat || e.ctrlKey || e.metaKey || e.altKey)) return;
    if (bag.visible && !guideKey && !mapKey) {
      if(e.code==='Escape') bag.toggle();
      return;
    }
    if(e.code==='KeyN' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey &&
       !worldMap.visible && !watching && (state==='walk'||state==='ready')) {
      travel({name:'镜湖东北九街',x:SITE.metro.x+2*CITY_BLOCK,
        z:SITE.metro.z-CITY_BLOCK,ang:-Math.PI/4,arrivalRadius:0});
      return;
    }
    // 用 e.code 判断按键位置：Shift 的 e.key 是 "Shift"、空格的 e.key 是 " "，不能直接当键名用
    const code = controlCode(e), k = KEYMAP[code];
    if(k==='descend' && state!=='suit') return;
    if (k && code.startsWith('Key') && (e.ctrlKey || e.metaKey || e.altKey)) return;
    if(e.code==='KeyH' || e.key?.toLowerCase()==='h') {
      if(e.repeat || e.ctrlKey || e.altKey || e.metaKey || worldMap.visible || bag.visible) return;
      if(state==='ready') start();
      if(!launch.active) launch.trigger();
      view.reset();
      watching=true;
      $('hud').classList.add('launch-view');
      $('launchStatus').classList.remove('hidden');
      $('toast').classList.remove('show');
      return;
    }
    if(watching && (e.code==='Escape' || k || e.code==='KeyF' || e.code==='KeyP')) leaveLaunchView();
    if (k) {
      e.preventDefault();
      const first=!e.repeat && !held.has(code);
      held.add(code);
      if(k==='brake') {
        // 同一次空格只负责起跳，长按到开伞时不触发快速下降。
        if(!first || worldMap.visible || bag.visible || state==='jump') return;
        if(state==='walk') {
          if(wardrobe.current==='kestrel'){
            if(!walker.beginSuit()){
              toast('上方有遮挡，请到空旷处起飞');
              return;
            }
            state='suit';
            keys.brake=true;
            return;
          }
          walker.beginJump(undefined,keys);
          state='jump';
          return;
        }
      }
      keys[k]=true;
    }
    if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') toast(volcano.trigger());
    if (mapKey) {   // M：全岛地图（不触发开始）
      const on = worldMap.toggle();
      if (on && bag.visible) bag.toggle();                        // 地图和图鉴只能同时开一个
      toast(on ? '悬停圆点查看地名，点击圆点传送' : '地图已关闭');
      return;
    }
    const airborne=state==='jump'||state==='chute'||state==='suit';
    if (airborne && guideKey) { toast('请先安全着陆'); return; }
    if (guideKey) {   // B：图鉴（不触发开始）
      const on = bag.toggle();
      if (on && worldMap.visible) worldMap.toggle();              // 地图和图鉴只能同时开一个
      if (on) { clearControls(); view.release(); $('toast').classList.remove('show'); }
      return;
    }
    if (worldMap.visible || bag.visible || airborne) return;
    if (e.code === 'KeyP' || e.key?.toLowerCase()==='p') {
      if (!e.repeat) bailOut();
      return;
    }
    if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') {   // F：上下载具
      if (state !== 'ready' && !e.repeat) toggleVehicle();
      return;
    }
    if (state === 'ready' && !e.ctrlKey && !e.metaKey && !e.altKey) start();
  });
  window.addEventListener('keyup', e => {
    const code = controlCode(e);
    if (!held.delete(code)) return;
    const action = KEYMAP[code];
    keys[action] = [...held].some(other => KEYMAP[other] === action);
  });
  function clearControls() {
    held.clear();
    for (const k in keys) keys[k] = false;
  }
  window.addEventListener('blur',clearControls);
  $('startBtn').addEventListener('click', start);
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    fitDisplay();
  });

  // ---------- 飞行 ----------
  const fwd = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3();

  function fly(dt) {
    const flying = state === 'fly';
    const turnIn = flying ? (keys.left ? 1 : 0) - (keys.right ? 1 : 0) : 0;
    const pitchIn = flying ? (keys.up ? 1 : 0) - (keys.down ? 1 : 0) : 0;
    // 小型固定翼：滑跑、巡航和爬升共用有限推力，转弯率由倾角与空速决定。
    const target=flying?(keys.brake?28:keys.boost?82:51):46;
    const baseSpeed=plane.speed/VEHICLE_SPEED;
    const thrust=clamp((target-baseSpeed)*.65,-5.5,6.2);
    const drag=.00055*baseSpeed*baseSpeed;
    const accel=thrust-drag-GRAVITY*Math.sin(plane.pitch);
    plane.speed=VEHICLE_SPEED*Math.max(0,baseSpeed+accel*dt);
    const turnLimit=1.28-.53*smoothstep(24,82,baseSpeed);
    let turnTarget=turnIn*turnLimit;
    // 按住上下键改变俯仰，松开后自动改平
    const targetPitch = flying ? pitchIn * 0.35 : (baseSpeed > 26 ? 0.23 : 0);
    plane.pitch = lerp(plane.pitch, targetPitch, 1 - Math.exp(-dt * 2.2));

    // 飞到世界边缘时自动掉头返航
    const edge = Math.hypot(plane.pos.x, plane.pos.z) > LIMIT;
    if (edge) {
      let diff = Math.atan2(-plane.pos.x, -plane.pos.z) - plane.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      turnTarget=clamp(diff,-turnLimit,turnLimit);
    }
    plane.turn=lerp(plane.turn,turnTarget,1-Math.exp(-dt*9));
    plane.yaw+=plane.turn*dt;

    const cp = Math.cos(plane.pitch);
    fwd.set(Math.sin(plane.yaw) * cp, Math.sin(plane.pitch), Math.cos(plane.yaw) * cp);
    const distance=plane.speed*dt;
    const clearance=3+4*Math.abs(Math.sin(plane.roll));
    if(!grid.advanceAir(plane.pos,fwd.x*distance,fwd.z*distance,9,clearance)) plane.speed=0;
    plane.pos.y+=fwd.y*distance;

    // 不让飞机钻进地面、海面、河面或建筑
    const floor = Math.max(getHeight(plane.pos.x, plane.pos.z), waterLevelAt(plane.pos.x, plane.pos.z)) + (flying ? 4 : 2.6);
    const minAlt = Math.max(floor,grid.top(plane.pos.x,plane.pos.z,9,floor-1.3)+clearance);
    if (plane.pos.y < minAlt) plane.pos.y = minAlt;
    if (flying && plane.pos.y < minAlt + 14 && plane.pitch < 0.12) plane.pitch = lerp(plane.pitch, 0.12, 1 - Math.exp(-dt * 5));
    if (plane.pos.y > 620 && plane.pitch > 0) plane.pitch = lerp(plane.pitch, 0, 1 - Math.exp(-dt * 4));
    plane.roll = lerp(plane.roll, -.88*plane.turn/turnLimit, 1 - Math.exp(-dt * 5));

    if (state === 'takeoff' && plane.pos.y - floor > 35) {
      state = 'fly';
      toast('起飞成功！用方向键自由飞行');
    }

    // 追尾镜头
    want.set(plane.pos.x - Math.sin(plane.yaw) * 22, plane.pos.y + 7, plane.pos.z - Math.cos(plane.yaw) * 22);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 3;
    if (want.y < camFloor) want.y = camFloor;
    follow.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    look.copy(plane.pos).addScaledVector(fwd, 14); look.y += 2;
    follow.lookAt(look);
    $('edge').classList.toggle('show', edge);
  }

  // ---------- 地面载具（汽车 / 摩托车） ----------
  let horseLookY=horse.pos.y;
  function drive(dt) {
    const g = gv();
    if(g===board) {
      if(!board.step(dt,keys)) {unstrap('到达雪线，已自动收板');return;}
    } else g.step(dt, keys);
    // 追尾镜头
    want.set(g.pos.x - Math.sin(g.yaw) * g.camDist, g.pos.y + g.camH, g.pos.z - Math.cos(g.yaw) * g.camDist);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 2.5;
    if (want.y < camFloor) want.y = camFloor;
    follow.position.lerp(want, 1 - Math.exp(-dt * 7));
    look.set(g.pos.x + Math.sin(g.yaw) * 6, g.pos.y + 2.2, g.pos.z + Math.cos(g.yaw) * 6);
    if(g===horse) {
      // 与追尾相机同步缓动，过滤路面小起伏，陡坡上限制高度滞后。
      horseLookY=clamp(lerp(horseLookY,g.pos.y,1-Math.exp(-dt*7)),g.pos.y-.7,g.pos.y+.7);
      look.y=horseLookY+2.2;
    }
    if(g===board) {
      follow.position.y=Math.max(follow.position.y,getHeight(follow.position.x,follow.position.z)+2.6);
      look.y=getHeight(look.x,look.z)+2;
    }
    follow.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(g.pos.x, g.pos.z) > LIMIT - 70);
  }

  // ---------- 步行 ----------
  function walk(dt) {
    if(state==='suit') state=walker.flySuit(dt,keys);
    else state=state==='jump'?walker.stepJump(dt,keys):walker.step(dt,keys);
    if(state==='chute') { openCanopy(true); return; }
    // 追尾镜头
    // 入山后收近尾随镜头，随脚下坡度抬降，避开连续的鸟居横梁。
    const trail=1-smoothstep(3.6,9,inariDistance(walker.pos.x,walker.pos.z));
    const distance=state==='suit'?12+Math.abs(walker.speed)*.065:lerp(walker.camDist,5.3,trail);
    want.set(walker.pos.x-Math.sin(walker.yaw)*distance,walker.pos.y+walker.camH,walker.pos.z-Math.cos(walker.yaw)*distance);
    if(trail>0 && state!=='suit') want.y=lerp(want.y,getHeight(want.x,want.z)+4.2,trail);
    const dock=1-smoothstep(4,14,siteDistance(JET_DOCK,walker.pos.x,walker.pos.z));
    want.y+=dock*4;
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 2;
    if (want.y < camFloor) want.y = camFloor;
    follow.position.lerp(want, 1 - Math.exp(-dt * 8));
    look.set(walker.pos.x + Math.sin(walker.yaw) * 4, walker.pos.y + 2.4, walker.pos.z + Math.cos(walker.yaw) * 4);
    look.y-=dock*2.5;
    follow.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(walker.pos.x, walker.pos.z) > LIMIT - 60);
    if(state==='jump' || state==='suit') {
      if($('hint').textContent!==HINT[state]) $('hint').textContent=HINT[state];
      return;
    }
    const court=racketCourtAt(walker.pos);
    if(court) {
      if(nearVeh!==court) toast(TENNIS_COURTS.includes(court)?'按 F 开始网球单打':'按 F 开始羽毛球单打');
      nearVeh=court;
      $('hint').textContent=court.name+'　F 挑战电脑';
      return;
    }
    const station=places.starlight.near(walker.pos);
    if(station) {
      if(nearVeh!==station) toast('按 F 体验'+station.name);
      nearVeh=station;
      $('hint').textContent='F 体验'+station.name+'　第一视角';
      return;
    }
    const near = nearestVehicle();
    if (near && near !== nearVeh) toast('按 F 上' + near.name);
    nearVeh = near;
    const hint=wardrobe.current==='kestrel'?HINT.armor:
      !near && snowCover(walker.pos.x,walker.pos.z)>.38?'F 穿滑雪板　↑ 行走　← → 转向　空格 跳跃　B 图鉴　M 地图':HINT.walk;
    if($('hint').textContent!==hint) $('hint').textContent=hint;
  }

  // ---------- 直升机 ----------
  function heliCam(dt) {
    want.set(heli.pos.x - Math.sin(heli.yaw) * heli.camDist, heli.pos.y + heli.camH, heli.pos.z - Math.cos(heli.yaw) * heli.camDist);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 3;
    if (want.y < camFloor) want.y = camFloor;
    follow.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    look.set(heli.pos.x + Math.sin(heli.yaw) * 8, heli.pos.y + 2, heli.pos.z + Math.cos(heli.yaw) * 8);
    follow.lookAt(look);
    $('edge').classList.toggle('show', Math.hypot(heli.pos.x, heli.pos.z) > LIMIT - 70);
  }
  function heliFly(dt) {
    heli.step(dt, keys);
    heliCam(dt);
  }
  // 自动垂直降落：减速、慢慢降下来，落地后下机；脚下是建筑或树时降不下去
  function landHeli(dt) {
    heli.speed=approachSpeed(heli.speed,0,HELI_DIMS.brake,dt);
    heli.vy=approachSpeed(heli.vy,-VEHICLE_SPEED*clamp((heli.pos.y-heli.minHeight(heli.pos.x,heli.pos.z).minY)*.8,.6,5),5*VEHICLE_SPEED,dt);
    heli.steer = lerp(heli.steer, 0, 1 - Math.exp(-dt * 4));
    heli.advance(dt);
    const m = heli.minHeight(heli.pos.x, heli.pos.z);
    heli.pos.y = Math.max(m.minY, heli.pos.y + heli.vy * dt);
    heli.pitch = lerp(heli.pitch, 0, 1 - Math.exp(-dt * 3));
    heli.roll = lerp(heli.roll, 0, 1 - Math.exp(-dt * 3));
    heliCam(dt);
    if (heli.pos.y <= m.minY + 0.05) {
      if (!heliSpotOk(heli.pos.x,heli.pos.z)) { state = 'drive'; toast('这里没法降落（建筑、树木或水面），换个空旷的陆地'); return; }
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
    let airSpeed=plane.speed;
    plane.turn = 0;
    plane.roll = lerp(plane.roll, 0, 1 - Math.exp(-dt * 4));
    const clearance=3+4*Math.abs(Math.sin(plane.roll));
    if(!grid.advanceAir(plane.pos,Math.sin(plane.yaw)*airSpeed*dt,Math.cos(plane.yaw)*airSpeed*dt,9,clearance)) airSpeed=0;
    const {x,z}=plane.pos;
    const floor=Math.max(getHeight(x,z),waterLevelAt(x,z))+2.6;
    const minAlt=Math.max(floor,grid.top(x,z,9,floor-1.3)+clearance);
    plane.speed=approachSpeed(airSpeed,plane.pos.y>minAlt+1?Math.min(25*VEHICLE_SPEED,airSpeed):0,5.5*VEHICLE_SPEED,dt);
    plane.pitch=lerp(plane.pitch,plane.pos.y>minAlt+1?-0.1:0,1-Math.exp(-dt*3));
    plane.pos.y = Math.max(minAlt, plane.pos.y - VEHICLE_SPEED*clamp((plane.pos.y-minAlt)*.75,.7,6)*dt);
    want.set(plane.pos.x - Math.sin(plane.yaw) * 22, plane.pos.y + 7, plane.pos.z - Math.cos(plane.yaw) * 22);
    const camFloor = Math.max(getHeight(want.x, want.z), waterLevelAt(want.x, want.z)) + 3;
    if (want.y < camFloor) want.y = camFloor;
    follow.position.lerp(want, 1 - Math.exp(-dt * 4.5));
    look.set(plane.pos.x + Math.sin(plane.yaw) * 14, plane.pos.y + 2, plane.pos.z + Math.cos(plane.yaw) * 14);
    follow.lookAt(look);
    if (plane.pos.y <= minAlt + 0.05 && plane.speed < 1) {
      plane.speed = 0; plane.pitch = 0; plane.roll = 0;
      if (!planeSpotOk(x,z)) { state='takeoff'; toast('这里无法降落，请选择平坦开阔的陆地'); return; }
      if (placeWalkerNear(plane.pos.x, plane.pos.z, plane.yaw, 10)) leaveToWalk('已降落下机');
      else { state = 'takeoff'; toast('这里没法下机，飞机重新起飞'); }
    }
  }

  // ---------- 水上载具 ----------
  function sail(dt) {
    const craft=gv(), fast=craft===jetboat;
    craft.step(dt,keys);
    const {pos,yaw,camDist,camH}=craft;
    const wl=waterLevelAt(pos.x,pos.z), dx=Math.sin(yaw), dz=Math.cos(yaw);
    const distance=camDist+(fast?Math.abs(craft.speed)*.075:0);
    want.set(pos.x-dx*distance,wl+camH,pos.z-dz*distance);
    want.y=Math.max(want.y,getHeight(want.x,want.z)+2);
    follow.position.lerp(want,1-Math.exp(-dt*(fast?6:3.5)));
    const ahead=fast?5:10;
    look.set(pos.x+dx*ahead,wl+(fast?1.25:3),pos.z+dz*ahead);
    follow.lookAt(look);
    $('edge').classList.toggle('show',Math.hypot(pos.x,pos.z)>LIMIT-60);
  }

  // ---------- 图鉴（B 键）：点击载具 → 确认 → 立刻加载到自己身边 ----------
  const BAG = [
    {id:'board',icon:'🏂',name:'滑雪板',rule:'可在雪山积雪区和云霁冰原滑行'},
    { id: 'plane', icon: '✈️', name: '小飞机', rule: '需要一块比较平整的地面', fail: '附近没有平整的空地，飞机需要一块平地' },
    { id: 'car', icon: '🚗', name: '小汽车', rule: '不能放在水上', fail: '附近没有能放车的陆地' },
    { id: 'moto', icon: '🏍️', name: '摩托车', rule: '不能放在水上', fail: '附近没有能放车的陆地' },
    { id:'jetboat', icon:'🚤', name:'摩托快艇', rule:'在海岸、湖边或河边下水', fail:'附近水太浅或没有空位，试试靠近水边' },
    { id: 'ship', icon: '🚢', name: '轮船', rule: '只能放在水面上', fail: '附近没有足够深的水面，轮船只能放在水上' },
    { id: 'heli', icon: '🚁', name: '直升机', rule: '需要一块平整的陆地', fail: '附近没有平整的陆地放直升机' },
    { id: 'horse', icon: '🐎', name: '马', rule: '不能放在水上', fail: '附近没有能放马的陆地' },
  ];
  const wardrobe=createWardrobe(renderer,[walker.group,moto.rider,horse.rider,jetboat.rider,board.rider]);
  const guideArt=createGuideArt(renderer,scene,buildingDetails,trees,[...atmosphere,glow,walker.group],{
    plane:group,car:car.group,moto:moto.group,heli:heli.group,ship:ship.group,jetboat:jetboat.group,
    horse:horse.group,board:board.group,canopy,lakeBoat:lakeBoat.mesh
  });
  trees.selectCliffPine(walker);
  const bag = createGuide($, BAG, worldMap, summon, travel, {...places.plantSamples,...trees.plantSamples}, wardrobe,guideArt);

  // 飞机要放得下：周围一小圈都得是平地、没有水、没有建筑和树，也没有别的载具
  function planeSpotOk(x, z) {
    return grid.clearPad(x,z,9,0.12) &&
      !parkedOverlap([blockers.car,blockers.moto,blockers.ship,blockers.jetboat,blockers.heli,blockers.horse],x,z,9);
  }
  // 直升机落点：能停的陆地，并且不压到别的载具
  function heliSpotOk(x, z) {
    return heli.canLand(x,z) &&
      !parkedOverlap([blockers.plane,blockers.car,blockers.moto,blockers.ship,blockers.jetboat,blockers.horse],x,z,6);
  }
  // 按物理规则找一个能放的位置：飞机要平地，汽车摩托不能下水，轮船只能在水面
  function findSpot(id, x, z, yaw) {
    const craft=boatsById[id];
    const ok=id==='plane'?planeSpotOk:id==='heli'?heliSpotOk:craft?
      (cx,cz)=>craft.canFloat(cx,cz,yaw):(cx,cz)=>vehicles[id].canStand(cx,cz,yaw);
    const far=craft?VEH.find(v=>v.id===id).reach:80;
    for (let r = id==='jetboat' ? 8 : 12; r <= far; r += 4) {
      for (let k = 0; k < 16; k++) {
        const a = yaw + (k / 16) * 6.283, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
        if (ok(cx, cz)) return { x: cx, z: cz };
      }
    }
    return null;
  }
  function summon(id) {
    if(id==='board') {equipBoard();return;}
    const it = BAG.find((b) => b.id === id);
    if (vehicle === id) { toast('你已经在这个载具里了'); return; }
    if (vehicle === 'plane' || (vehicle === 'heli' && !heli.landed)) { toast('先降落再加载其他载具'); return; }
    const p = focusPos(), yaw = focusYaw();
    const spot = findSpot(id, p.x, p.z, yaw);
    if (!spot) { toast(it.fail); return; }
    if (id === 'plane') { plane.pos.set(spot.x, getHeight(spot.x, spot.z) + 2.6, spot.z); plane.yaw = yaw; plane.speed = 0; plane.pitch = 0; plane.roll = 0; plane.turn = 0; }
    else if (boatsById[id]) {
      const craft=boatsById[id];
      craft.pos.set(spot.x,waterLevelAt(spot.x,spot.z),spot.z);
      craft.yaw=yaw;
      craft.speed=craft.steer=0;
      craft.blocked=false;
      craft.sync(0,time);
    }
    else if (id === 'heli') { heli.pos.set(spot.x, heli.minHeight(spot.x, spot.z).ground, spot.z); heli.yaw = yaw; heli.speed = 0; heli.vy = 0; heli.steer = 0; heli.pitch = 0; heli.roll = 0; heli.landed = true; }
    else { const v = id === 'car' ? car : id === 'horse' ? horse : moto; v.pos.set(spot.x, grid.ground(spot.x, spot.z), spot.z); v.yaw = yaw; v.speed = 0; v.steer = 0; }
    Object.assign(blockers[id],spot,{active:true});
    if (summonOnly[id]) summonOnly[id].group.visible = true;
    bag.toggle();   // 关掉图鉴，直接看到载具出现在身边
    toast('已把' + it.name + '加载到身边，走过去按 F 驾驶');
  }

  const previousPos=new THREE.Vector3();
  function updateHud(dt,subject,beforeState) {
    const ap=focusPos();
    // 用本帧实际位移计算速度，包含跳跃和风漂，排除换乘和传送。
    const landingOnFoot=state==='walk' && beforeState!=='walk';
    const distance=previousPos.distanceTo(ap);
    // 台阶吸附、着陆避障的瞬时位置修正不计入行驶速度。
    const actor=vehicle==='plane'?plane:vehicle==='heli'?heli:vehicle?gv():walker;
    const vertical=actor.vy || 0;
    const wind=state==='chute'?WIND.vector.value.length():0;
    const expected=Math.hypot(actor.speed,vertical)+wind;
    const measured=dt>0?distance/dt:0;
    const sp=ap!==subject || landingOnFoot?0:measured>expected+2?expected:measured;
    $('speed').textContent = Math.round((parkRide?parkRide.speed:sp) * 3.6);
    $('alt').textContent = Math.round(parkRide?camera.position.y:ap.y);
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
    }
    const condition=sky.phase+(marine.label?' · '+marine.label:WIND.rain.value>0.12?' · 下雨':
      SAND.haze>0.55?' · 沙尘暴':SAND.lift.value>0.25?' · 风沙':'');
    if ($('daynight').textContent!==condition) $('daynight').textContent=condition;
    if(timeDial.mode==='play' && $('timeWeather').textContent!==condition) $('timeWeather').textContent=condition;
  }

  function update(dt) {
    if(timeDial.mode==='edit') return;
    const lapse=timeDial.mode==='play' ? timeDial.advance(dt) : null;
    const climateDt=lapse ? lapse.seconds : dt;
    climateTime+=climateDt;
    time += dt;
    places.airportFlights(time);
    launch.update(dt,sky.night);
    if(watching && !launch.active) leaveLaunchView();
    clockH = lapse ? lapse.hour : (clockH + dt * 24 / DAY_SECONDS) % 24;
    const focus = focusPos();
    marine.update(dt,time,climateDt,camera,watching?launch.focus:focus,focusYaw(),sky.night);
    const beforeState=state;
    previousPos.copy(focus);
    // 载具的当前位置同步给碰撞圆盘，行人和载具互相都撞不进去
    blockers.plane.x = plane.pos.x; blockers.plane.z = plane.pos.z;
    blockers.car.x = car.pos.x; blockers.car.z = car.pos.z;
    blockers.moto.x = moto.pos.x; blockers.moto.z = moto.pos.z;
    blockers.ship.x = ship.pos.x; blockers.ship.z = ship.pos.z;
    blockers.jetboat.x=jetboat.pos.x; blockers.jetboat.z=jetboat.pos.z;
    blockers.heli.x = heli.pos.x; blockers.heli.z = heli.pos.z;
    blockers.horse.x = horse.pos.x; blockers.horse.z = horse.pos.z;
    if(racketGame.active) {
      // 对打只接管角色和镜头，世界时钟、风雨和日照仍按正常帧间隔更新。
      racketGame.update(dt,keys);
    } else if(parkRide) {
      // 保留步行者和跟随镜头的上客位置。
    } else if(lapse) {
      // 播放期间人物和载具保持原位，跟随相机保留进入前的姿态。
    } else if(watching) {
      // 观测期间保留玩家和载具的位置，避免镜头移开时载具继续前行。
      $('launchStatus').textContent='镜湖发射场　'+launch.phase+'　·　Esc 返回';
    } else if (state === 'ready') {
      // 住宅街两旁紧邻房屋，开场镜头只沿街轻摆。
      introCamera(follow);
    } else if (!vehicle) {
      // 一帧内可能完成起跳、开伞或着陆，按当前状态逐小步更新。
      for(let left=dt;left>1e-5;left-=1/40) {
        const step=Math.min(left,1/40);
        if(state==='chute') glide(step);
        else walk(step);
      }
    } else if (state === 'landing') {
      for(let left=dt;left>1e-4 && state==='landing';left-=.025) landing(Math.min(left,.025));
    } else {
      // 帧率低时把一帧拆成若干小步，驾驶手感与碰撞才稳定
      const act = vehicle === 'plane' ? fly : vehicle === 'heli' ? heliFly : boatsById[vehicle] ? sail : drive;
      for (let left=dt; left>1e-4 && vehicle; left-=.025) act(Math.min(left,.025));
    }
    // 载具的模型始终跟着自己的状态走（停着的也要摆好）
    group.position.copy(plane.pos);
    group.rotation.set(-plane.pitch, plane.yaw, plane.roll);
    car.sync(dt);
    moto.sync(dt);
    updateBoost(dt,!lapse && !watching);
    ship.sync(dt, time);
    jetboat.rider.visible=vehicle==='jetboat';
    jetboat.sync(dt,time);
    heli.sync(dt, vehicle === 'heli' ? 26 : 0);   // 旋翼只在驾驶时转动
    horse.sync(dt);
    if (moto.rider) moto.rider.visible = vehicle === 'moto';   // 骑手只在玩家骑车时出现
    if (horse.rider) horse.rider.visible = vehicle === 'horse';
    if (!vehicle && !racketGame.active) walker.sync(dt,state);
    const walkingOnGround=state==='walk' && !vehicle && !racketGame.active && walker.group.visible;
    SAND.tracks.update(dt,walker,walkingOnGround);
    snowTracks.update(dt,walker,walkingOnGround,wardrobe.current);
    prop.rotation.z += dt * (vehicle === 'plane' ? 38 : 6);
    airflow.update(dt, time, vehicle === 'plane' ? plane.speed : 0);
    for (const m of mills) m.rotation.z -= dt * 1.1;
    places.updateWindFarm(dt);
    waterClock.update(clockH,time,focus);
    places.metroClocks.update(clockH);
    places.trackTelescope(clockH);
    if(places.starlight(time,camera)) leaveRide();
    waterworks.update(time,focus);
    fountain.update(time,focus);
    boats.update(time);
    lakeBoat.update(time);
    const ev = volcano.update(time, dt, focus);
    if (ev) toast(ev);
    water.update(time);
    lakes.update(time);
    river.update(time);
    if(parkRide) {
      if(parkRide.last && dt>0) parkRide.speed=parkRide.last.distanceTo(camera.position)/dt;
      parkRide.last??=new THREE.Vector3();
      parkRide.last.copy(camera.position);
      camera.getWorldDirection(parkRide.direction);
    } else if(watching) launch.watch(camera);
    else if(!lapse && !racketGame.active) view.update(dt,focusPos(),state==='chute'?4:vehicle==='horse'?3.7:vehicle==='ship'?3:vehicle==='plane'?0:2);
    weather.update(dt,time,camera,climateDt,climateTime,marine);
    places.bambooLeaves.update(camera.position);
    sandstorm.update(dt,time,camera);
    sky.update(camera, watching?launch.focus:focus, clockH, dt, time);
    metroNight.value=sky.night;
    clouds.update(climateDt, time, sky.night);
    storm.update(dt, time, camera, sky.night);
    snow.update(dt, time, sky.night);
    board.sync(dt,time);
    avalanche.update(dt,focus);
    const beam = smoothstep(0.12, 0.45, sky.night);   // 驾驶中的地面载具在夜里自动开灯
    car.setBeam(vehicle === 'car' ? beam : 0);
    moto.setBeam(vehicle === 'moto' ? beam : 0);
    if(parkRide) worldMap.update(camera.position,Math.atan2(parkRide.direction.x,parkRide.direction.z),time);
    else if(!timeDial.mode) worldMap.update(focus, focusYaw(), time);
    glowMat.opacity = sky.night * 0.95;
    glow.visible = sky.night > 0.03;
    updateHud(dt,focus,beforeState);
  }

  function introCamera(cam) {
    const yaw = walker.yaw + Math.sin(time * 0.22) * 0.16;
    cam.position.copy(walker.pos);
    cam.position.x -= Math.sin(yaw) * walker.camDist;
    cam.position.z -= Math.cos(yaw) * walker.camDist;
    cam.position.y += walker.camH;
    cam.lookAt(walker.pos.x + Math.sin(yaw)*4, walker.pos.y + 2.4, walker.pos.z + Math.cos(yaw)*4);
  }
  introCamera(camera);
  follow.position.copy(camera.position);
  follow.quaternion.copy(camera.quaternion);
  // 在加载页预绘主街和园林，避免进入新区时集中上传细部网格。
  await progress(92,'准备环境反射与后期光影');
  let islandFilm;
  if(!gpu) islandFilm=createIslandFilm(renderer,camera);
  if(gpu){
    await progress(93,'编译 WebGPU 管线与光照');
    update(0);
    const saved=camera.clone(),lit=glow.visible;
    try{
      islandFilm=gpu.createFilm(renderer,camera,scene,terrain,boostView);
      glow.visible=true;
      for(const [step,site,dx,dz,label] of [[94,SITE.metro,-144,210,'镜湖新城'],[96,SITE.japan,82,180,'日式园林'],
          [98,null,0,0,'住宅街']]){
        await progress(step,'预绘 WebGPU '+label);
        if(site){
          camera.position.set(site.x+dx,site.h+56,site.z+dz);
          camera.lookAt(site.x,site.h+25,site.z);
        }else camera.copy(saved);
        await islandFilm.compile();
        renderWorld();
        await renderer.backend.device.queue.onSubmittedWorkDone();
      }
    }catch(error){
      gpu.fallback(error);
      return;
    }finally{
      camera.copy(saved);
      glow.visible=lit;
    }
  } else if(renderer.setScissorTest) {
    // WebGL 预绘使用小裁剪区，保留正常的视锥和着色器。
    const probe=camera.clone(),city=SITE.metro;
    const rect=renderer.getScissor(new THREE.Vector4());
    const scissor=renderer.getScissorTest();
    const visible=glow.visible;
    try {
      renderer.setScissor(0,0,8,8);
      renderer.setScissorTest(true);
      glow.visible=true;
      for(const [stage,site,x,z,label] of [[93,city,0,360,'镜湖南街'],[97,city,-360,0,'镜湖西街'],
          [98,SITE.garden,0,245,'中式园林'],[98.8,SITE.japan,0,195,'日式庭园'],[99.4,SITE.japan,-56,-165,'天守阁']]) {
        probe.position.set(site.x+x,site.h+(site===city?96:58),site.z+z);
        probe.lookAt(site.x,site.h+(site===city?80:18),site.z);
        // 祈年殿和近景树木按视距切换，预热时也要选到实际使用的模型。
        if(site!==city){
          qiniandian.update(probe.position);
          trees.update(probe.position,grid);
        }
        if(stage===93) {
          // 首次预绘需要上传全岛网格。仅切分可绘制对象，保留每批相同的灯光和父子关系。
          const batches=Array.from({length:8},()=>[]);
          let i=0;
          scene.traverseVisible(obj=>{
            if(obj.geometry && obj.material && obj.layers.test(probe.layers))
              batches[i++%batches.length].push([obj,obj.layers.mask]);
          });
          try {
            for(const batch of batches) for(const [obj] of batch) obj.layers.mask=0;
            for(const [n,batch] of batches.entries()){
              await progress(stage+n*.5,'预绘镜湖南街（'+(n+1)+'/8）');
              for(const [obj,mask] of batch) obj.layers.mask=mask;
              islandFilm.begin(probe,true);
              renderer.render(scene,probe);
              islandFilm.finish();
              for(const [obj] of batch) obj.layers.mask=0;
            }
          } finally {
            for(const batch of batches) for(const [obj,mask] of batch) obj.layers.mask=mask;
          }
        } else {
          await progress(stage,'预加载'+label);
          islandFilm.begin(probe,true);
          renderer.render(scene,probe);
          islandFilm.finish();
        }
      }
    } finally {
      renderer.setScissor(rect);
      renderer.setScissorTest(scissor);
      glow.visible=visible;
    }
    await progress(99.8,'呈现镜湖住宅街');
    update(0);
    renderWorld();
  }
  await progress(100,'世界已就绪');
  loading.classList.add('hidden');
  $('start').classList.remove('hidden');

  const clock = new THREE.Clock();
  window.__dbg = { scene, camera, renderer, walker, plane, ship, jetboat, car, moto, heli, horse, worldMap, bag, freeze: false };   // 调试用，验证完删掉
  const frameDue=createFrameGate();
  renderer.setAnimationLoop(now => {
    if(!frameDue(now)) return;
    // 按真实经过的时间推进，帧率低时游戏时间也不会变慢；上限 0.5 秒，避免切回标签页时一次跳太多
    const dt = Math.min(clock.getDelta(), 0.5);
    // 打开全岛地图或图鉴时游戏暂停：只刷新地图，不推进任何模拟
    if (window.__dbg.freeze) { if (worldMap.visible) worldMap.update(focusPos(), focusYaw(), time); }
    else if (worldMap.visible) worldMap.update(focusPos(), focusYaw(), time);
    else if (bag.visible) { /* 图鉴打开：暂停 */ }
    else update(dt);
    if (!watching && (worldMap.visible || bag.visible)) view.update(dt,focusPos(),0);
    renderWorld();
  });

  function renderWorld() {
    for (const mesh of buildingDetails) {
      const bounds = mesh.geometry.boundingSphere;
      mesh.visible = camera.position.distanceTo(bounds.center) < bounds.radius + 650;
    }
    trees.update(camera.position,grid);
    qiniandian.update(camera.position);
    if(gpu){islandFilm.render();return;}
    islandFilm.begin();
    renderer.render(scene, camera);
    islandFilm.finish();
    boostView.draw(renderer);
  }
}

// 先让“正在生成世界”显示出来，再开始搭建
window.addEventListener('load', () => {
  if(!document.getElementById('loadingBar')) return; // 保留最先出现的脚本错误
  boot().catch(error=>{
    console.error(error);
    document.getElementById('loading').textContent='加载失败：'+error.message;
  });
});
