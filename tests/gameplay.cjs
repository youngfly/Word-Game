// 运行真实启动、地图投影与控制循环。仅替换 WebGL 输出、Canvas 绘图与浏览器事件。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const scripts=[...read('index.html').matchAll(/<script src="([^"]+_v1\.0\.js)"/g)].map(m=>read(m[1]));
const events={}, elements=new Map();
function element(id) {
  const classes=new Set(['map','bag','hud'].includes(id)?['hidden']:[]);
  const ctx=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
    createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),
    measureText:t=>({width:t.length*20})
  },{get:(obj,k)=>obj[k]||(()=>{})});
  return {
    classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
      toggle(k){if(classes.has(k)) classes.delete(k);else classes.add(k);}},
    captured:null,setPointerCapture(id){this.captured=id;},hasPointerCapture(id){return this.captured===id;},
    releasePointerCapture(){this.captured=null;},
    style:{},appendChild(c){this.child=c;},addEventListener(k,f){this[k]=f;},
    getContext:()=>ctx,clientLeft:0,clientTop:0,getBoundingClientRect:()=>({left:80,top:50}),
    get clientWidth(){return this.width/2;},get clientHeight(){return this.height/2;}
  };
}
const THREE={...require('../js/lib/three.min.js'),WebGLRenderer:class {
  domElement=element(); shadowMap={}; setSize(){} setPixelRatio(){} setAnimationLoop(){}
}};
const document={body:element(),createElement:element,getElementById(id){
  if(!elements.has(id)) elements.set(id,element(id));
  return elements.get(id);
}};
const window={THREE,innerWidth:1280,innerHeight:720,addEventListener(k,f){
  const before=events[k];
  events[k]=e=>{before?.(e); f(e);};
}};
const code=scripts.join('\n').replace('  const clock = new THREE.Clock();',
  '  ('+verify.toString()+')();\n  const clock = new THREE.Clock();');
new Function('THREE','window','document','events','assert','setTimeout',code+'\nboot();')(
  THREE,window,document,events,assert,()=>0);

function verify() {
  const key=code=>events.keydown({code,preventDefault(){}});
  const step=(n=1)=>{for(let i=0;i<n;i++) update(0.05);};
  const safe=()=>{
    assert.equal(state,'walk');
    assert.equal(vehicle,null);
    assert.ok(walker.canStand(walker.pos.x,walker.pos.z));
    assert.equal(walker.pos.y,grid.ground(walker.pos.x,walker.pos.z));
    assert.ok(!canopy.visible && walker.group.visible);
  };
  start();
  step();
  const canvas=renderer.domElement;
  const pointer={pointerId:8,button:0,buttons:1,clientX:300,clientY:260,preventDefault(){}};
  function drag() {
    canvas.pointerdown(pointer);
    canvas.pointermove({...pointer,clientX:512,clientY:327});
    step();
    assert.ok(camera.position.distanceTo(follow.position)>1);
    assert.ok(camera.quaternion.angleTo(follow.quaternion)>0.4);
  }
  function recentred() {
    assert.ok(camera.position.distanceTo(follow.position)<0.001);
    assert.ok(camera.quaternion.angleTo(follow.quaternion)<0.001);
    assert.equal(canvas.captured,null);
  }
  const originalYaw=walker.yaw;
  keys.up=true;
  drag();
  assert.equal(walker.yaw,originalYaw);
  canvas.pointerup(pointer);
  step();
  assert.ok(camera.position.distanceTo(follow.position)>0.1,'松手应渐进回正');
  keys.up=false;
  step(18);
  recentred();
  drag();
  events.blur();
  step(18);
  recentred();
  drag();
  canvas.pointercancel(pointer);
  step(18);
  recentred();
  key('KeyM');
  canvas.pointerdown(pointer);
  assert.equal(canvas.captured,null);
  key('KeyM');
  console.log('拖动环视、移动中回正、取消、失焦和地图互斥通过');
  // 按实际模型净宽逐段走过以前被整格扩张、上方横梁和水面拦住的通路。
  function lane(s,x,z,dx,dz,n,users) {
    for(let i=0;i<=n;i+=0.5) for(const v of users) {
      const u=s.x+x+dx*i, w=s.z+z+dz*i;
      assert.ok(v.canStand(u,w,Math.atan2(dx,dz)),s.name+' 受阻 '+[u,w,v.camDist]);
    }
  }
  const roadUsers=[walker,moto,horse,car];
  lane(SITE.japan,0,168,0,-1,168,roadUsers);
  lane(SITE.japan,0,0,-1,0,56,roadUsers);
  lane(SITE.japan,-56,0,0,-1,162,roadUsers);
  lane(SITE.japan,0,0,1,0,61,roadUsers);
  lane(SITE.japan,0,-2,0,-1,20,[walker]);
  lane(SITE.japan,-81,40,1,0,50,roadUsers);
  lane(SITE.garden,-72,-34,0,1,56,[walker,moto,car]);
  lane(SITE.garden,0,80,0,-1,34,roadUsers);
  lane(SITE.harbor,0,45,0,1,89,roadUsers);
  lane(SITE.runway,0,-95,0,1,150,roadUsers);
  lane(SITE.moai,0,40,0,-1,30,[walker]);
  assert.ok(!walker.canStand(SITE.moai.x,SITE.moai.z),'摩艾石台不能穿过');
  const maya=SITE.maya, machu=SITE.machu;
  assert.ok(jungleMask(maya.x,maya.z)>0.8 && zoneWeight(STEPPE,machu.x,machu.z)>0.8);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    let previous=maya.h;
    for(let r=75;r>=0;r-=0.25) {
      const x=maya.x+dx*r,z=maya.z+dz*r,h=grid.ground(x,z);
      assert.ok(walker.canStand(x,z) && Math.abs(h-previous)<0.3,'金字塔石阶或神庙入口受阻 '+[dx,dz,r]);
      previous=h;
    }
    assert.ok(Math.abs(previous-maya.h-36)<0.01);
  }
  lane(machu,0,114,0,-1,195,[walker]);
  lane(machu,-33,42,0,-1,118,[walker]);
  assert.ok(grid.ground(machu.x-33,machu.z-70)>machu.h+31);
  console.log('摩艾石台、金字塔四面登顶、梯田与西侧祭祀区步行通过');

  const plain=new THREE.Vector3(980,45,1545);
  const grassMeshes=()=>scene.children.filter(m=>m.name==='稀树草原 · 风动草丛');
  trees.update(plain);
  const clumps=grassMeshes();
  assert.ok(clumps.reduce((n,m)=>n+m.count,0)>10000);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>'};
  clumps[0].material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.windTime,WIND.time);
  assert.equal(shader.uniforms.windSpeed,WIND.vector);
  assert.ok(shader.vertexShader.includes('transformed.xz+=localWind'));
  const m=new THREE.Matrix4();
  for(const grass of clumps) {
    for(let i=0;i<grass.count;i+=19) {
      grass.getMatrixAt(i,m);
      const {x,y,z}=new THREE.Vector3().setFromMatrixPosition(m).add(grass.position);
      assert.ok(y>waterLevelAt(x,z) && !nearRoad(x,z,5.9));
      assert.ok(Math.abs(y-getHeight(x,z)+0.09)<0.001);
    }
  }
  trees.update(walker.pos);
  assert.equal(grassMeshes().length,0);
  console.log('草原密度、贴地、避水避路、风场绑定和离区释放通过');
  const jp=SITE.japan, port=SITE.harbor;
  assert.ok(grid.ground(jp.x,jp.z-22)>jp.h+9,'登阁石阶必须通到门前');
  for(const [x,z] of [[130,0],[-130,0],[42,130],[0,-130],[130,-130]]) {
    assert.ok(!grid.dry(jp.x+x,jp.z+z),'护城河水面不能落脚');
    assert.ok(waterLevelAt(jp.x+x,jp.z+z)-getHeight(jp.x+x,jp.z+z)>3);
  }
  assert.ok(grid.ground(jp.x,jp.z+130)>MOAT.level+3);
  assert.ok(grid.ground(jp.x-56,jp.z-130)>MOAT.level+3);
  // 末端留出奥社基座，沿中心线及两侧从北桥走到奥社阶前。
  for(let i=1;i<INARI_PATH.length-6;i++) {
    const a=INARI_PATH[i-1],p=INARI_PATH[i];
    for(const offset of [-1,0,1]) for(const t of [0.25,0.5,0.75,1]) {
      const x=lerp(a.x,p.x,t)+offset*Math.cos(p.angle);
      const z=lerp(a.z,p.z,t)-offset*Math.sin(p.angle);
      assert.ok(walker.canStand(x,z),'参道受阻 '+[i,x,z]);
    }
  }
  const gates=scene.getObjectByName('千本鸟居 · 朱红回廊');
  assert.ok(gates.count>150);
  const pillar=new THREE.Matrix4();
  for(let i=0;i<gates.count;i++) {
    gates.getMatrixAt(i,pillar);
    const post=new THREE.Vector3(3.31,0,0).applyMatrix4(pillar);
    assert.ok(post.z<jp.z-MOAT.outer && !walker.canStand(post.x,post.z),'鸟居柱位置与碰撞不匹配');
  }
  const petals=scene.getObjectByName('落英 · 白樱与粉樱');
  const shades=petals.geometry.attributes.petalTint;
  assert.ok(shades.count>5000 && shades.array.includes(1));
  assert.ok(shades.array.some(v=>v<0.5) && shades.array.some((v,i)=>i%3===1 && v>0.8));
  console.log('天守阁双桥、护城河、登阁石阶、双色落樱及整段山道通行通过');
  assert.ok(!walker.canStand(jp.x+6.25,jp.z+106),'城门立柱应阻挡');
  assert.ok(!walker.canStand(jp.x-56,jp.z+52),'池塘应阻挡');
  assert.ok(grid.ground(jp.x-56,jp.z+40)>jp.h+5,'拱桥高度');
  assert.ok(!walker.canStand(port.x+5,port.z+110));
  assert.ok(!ship.canFloat(port.x,port.z+110,0),'船体不能压上栈桥');
  for(let i=4;i<RIVER.length-1;i++) {
    const p=RIVER[i], next=RIVER[i+1];
    assert.ok(ship.canFloat(p.x,p.z,Math.atan2(next.x-p.x,next.z-p.z)),'河道通航 '+i);
  }
  for(const d of places.decks.filter(d=>d.hl>21)) {
    for(let i=-d.hl-5;i<=d.hl;i+=0.5)
      assert.ok(walker.canStand(d.x+i*d.s,d.z+i*d.c),'栈桥及桥头受阻 '+[d.x,d.z,i]);
  }
  for(const road of ROADS) for(let i=1;i<road.length;i++) {
    const [a,b]=road[i-1], [x,z]=road[i], n=Math.ceil(Math.hypot(x-a,z-b));
    const angle=Math.atan2(x-a,z-b);
    for(let j=0;j<=n;j++) for(const v of roadUsers) {
      const u=lerp(a,x,j/n), w=lerp(b,z,j/n);
      assert.ok(v.canStand(u,w,angle),'道路中心线受阻 '+[u,w,v.camDist]);
    }
  }
  assert.ok(walker.canStand(car.pos.x+2.7,car.pos.z),'车侧平地不应被车长挡住');
  assert.ok(!walker.canStand(car.pos.x+1,car.pos.z),'不能进入停放的汽车');
  for(const v of roadUsers) {
    const old=v.pos.clone(), oldYaw=v.yaw;
    v.pos.set(jp.x,jp.h,jp.z+103);
    v.yaw=Math.PI;
    for(let i=0;i<45;i++) v.step(0.05,{up:true});
    assert.ok(v.pos.z<jp.z+88 && !v.blocked,'向前穿过城门');
    const stop=v.pos.z;
    v.speed=0;
    for(let i=0;i<32;i++) v.step(0.05,{down:true});
    assert.ok(v.pos.z>stop+4 && !v.blocked,'窄路倒退');
    v.pos.copy(old); v.yaw=oldYaw; v.speed=0;
  }
  console.log('五条栈桥、'+ROADS.length+' 条道路、停放车辆、前进和倒退通过');
  const town=SITE.town;
  assert.ok(heliSpotOk(town.x,town.z-30) && planeSpotOk(town.x,town.z-30),'镇内开阔地可降落');
  assert.ok(!heliSpotOk(town.x,town.z) && !planeSpotOk(town.x,town.z),'楼顶不可降落');
  assert.ok(!heliSpotOk(ship.pos.x,ship.pos.z) && !planeSpotOk(ship.pos.x,ship.pos.z));
  assert.ok(heli.minHeight(town.x,town.z).minY>town.h+5);
  assert.equal(heli.minHeight(town.x,town.z-30).minY,heli.minHeight(town.x,town.z-30).ground);
  console.log('步行与车辆窄道、桥面、码头、机场、通航和飞行净空通过');
  for(const s of [...SITES,...SKI_STARTS,INARI,{...SPHINX,name:'狮身人面像',r1:49}]) {
    key('KeyM');
    worldMap.update(walker.pos,walker.yaw,time);
    const u=(s.x+3540)*ATLAS_SCALE, v=(s.z+3650)*ATLAS_SCALE;
    worldMap.canvas.click({clientX:80+u/2,clientY:50+v/2});
    assert.ok(!worldMap.visible,s.name);
    safe();
    assert.ok(siteDistance(s,walker.pos.x,walker.pos.z)<s.r1+20,s.name);
    step();
  }
  travel(SITE.runway);
  walker.yaw=Math.PI/2;
  step();
  const dx=SITE.harbor.x-walker.pos.x, dz=SITE.harbor.z-walker.pos.z;
  const k=MINI_PX/(2*MINI_RANGE);
  $('mini').child.click({clientX:80+(MINI_PX/2+dz*k)/2,clientY:50+(MINI_PX/2-dx*k)/2});
  assert.ok(!worldMap.visible && siteDistance(SITE.harbor,walker.pos.x,walker.pos.z)<80);
  console.log('全岛地图各站点及旋转小地图传送通过');
  for(const [id,craft] of [['plane',plane],['heli',heli]]) {
    travel(SITE.runway);
    enterVehicle(VEH.find(v=>v.id===id));
    key('KeyP');
    assert.equal(vehicle,id);
    keys.up=true;
    step(id==='plane'?140:58);
    keys.up=false;
    assert.equal(focusPos(),craft.pos);
    drag();
    canvas.pointerup(pointer);
    const from=craft.pos.clone();
    key('KeyP');
    assert.equal(state,'chute');
    assert.ok(walker.pos.equals(from));
    assert.ok(craft.pos.equals(berths[id]));
    assert.equal(craft.speed,0);
    key('KeyF');
    drag();
    canvas.pointerup(pointer);
    keys.left=true;
    step(8);
    keys.left=false;
    assert.ok(canopy.visible && walker.pos.y<from.y);
    keys.brake=true;
    for(let i=0;i<800 && state==='chute';i++) step();
    keys.brake=false;
    safe();
  }
  enterVehicle(VEH.find(v=>v.id==='plane'));
  plane.pos.set(3500,35,-2000);
  key('KeyP');
  step(145);
  safe();
  for(const [id,v] of [['horse',horse],['moto',moto]]) {
    enterVehicle(VEH.find(a=>a.id===id));
    step();
    assert.ok(v.rider.visible && !walker.group.visible);
    assert.equal(v.rider.children[0].geometry.attributes.position.count,walker.group.children[0].geometry.attributes.position.count);
    travel(SITE.japan);
    step();
    safe();
    assert.ok(!v.rider.visible);
  }
  console.log('两类飞行器起飞、跳伞、返场、陆地和远海落地、骑手切换通过');
  enterVehicle(VEH.find(v=>v.id==='heli'));
  heli.pos.set(840,120,1000);
  key('KeyP');
  assert.equal(state,'chute');
  travel(SITE.desert);
  safe();
  const climate=buildWeather(scene,()=>0);
  climate.update(12,12,camera);
  assert.ok(WIND.rain.value>0.55 && WIND.vector.value.length()>1);
  buildWeather(scene,()=>0.99).update(15,27,camera);
  assert.ok(WIND.rain.value<0.01);
  // 同一片沙地经历静风、阵风、雨天和高空，再传送回岛外，不能残留雾色。
  const desertCamera=camera.clone();
  desertCamera.position.set(DESERT.x,SITE.desert.h+4,DESERT.z);
  WIND.rain.value=0;
  const blow=t=>sandstorm.update(0.05,t,desertCamera);
  WIND.vector.value.set(0,0);
  blow(0);
  assert.ok(!sandstorm.group.visible && SAND.haze===0);
  const clear=buildWeather(scene,()=>0.99);
  clear.update(0.05,8,desertCamera);
  blow(8);
  assert.ok(SAND.haze>0.55 && sandstorm.group.visible);
  const startDrift=SAND.drift.value.clone();
  blow(8.05);
  assert.ok(SAND.drift.value.clone().sub(startDrift).dot(WIND.vector.value)>0);
  for(const layer of sandstorm.group.children) {
    const attr=layer.geometry.attributes.center || layer.geometry.attributes.position;
    for(let i=0;i<attr.count;i++) {
      assert.ok(attr.getY(i)>getHeight(attr.getX(i),attr.getZ(i)));
    }
  }
  sky.update(desertCamera,walker.pos,12);
  assert.ok(scene.fog.far<600);
  WIND.rain.value=0.6;
  blow(9);
  assert.ok(!sandstorm.group.visible && !SAND.haze);
  WIND.rain.value=0;
  desertCamera.position.y+=160;
  blow(10);
  assert.ok(!sandstorm.group.visible && !SAND.haze);
  desertCamera.position.set(0,4,0);
  blow(11);
  sky.update(desertCamera,walker.pos,12);
  assert.ok(!sandstorm.group.visible && !SAND.haze && scene.fog.far===6500);
  console.log('沙漠阵风、尘幕、贴地沙粒、雨天和离开沙区复原检查通过');
  assert.ok(Object.values(trees.species).every(n=>n>0));
  const rim=getHeight(FUJI.x+44,FUJI.z);
  assert.ok(rim>getHeight(FUJI.x,FUJI.z)+12 && rim>getHeight(FUJI.x+210,FUJI.z)+100);
  const geo=river.mesh.geometry.attributes;
  for(let i=5;i<geo.position.count;i+=5) {
    if(geo.aFlow.getX(i)===0) continue;
    assert.ok(geo.position.getY(i)<=geo.position.getY(i-5));
    assert.ok(geo.aFlow.getX(i)>geo.aFlow.getX(i-5));
  }
  // 三条雪坡共享贴地判断。覆盖禁用区、穿脱、刹车、溅雪、传送和自动收板。
  assert.equal(snowCover(SITE.runway.x,SITE.runway.z),0);
  travel(SITE.runway);summon('board');safe();
  for(const start of SKI_STARTS) {
    travel(start);
    assert.ok(board.canStand(start.x,start.z));
    key('KeyF');
    assert.equal(vehicle,'board');
    assert.ok(!walker.group.visible && board.group.visible);
    keys.up=true;step(68);keys.up=false;
    assert.ok(board.speed>6);
    assert.ok(scene.getObjectByName('单板 · 刃边溅雪').visible);
    keys.brake=true;step(40);keys.brake=false;
    assert.equal(board.speed,0);
    key('KeyF');safe();
    key('KeyB');summon('board');
    assert.ok(!bag.visible && vehicle==='board');
    keys.up=true;
    for(let n=0;n<850 && vehicle==='board';n++) {
      assert.ok(snowCover(board.pos.x,board.pos.z)>.38);
      step();
    }
    keys.up=false; safe();
    assert.ok(start.h-walker.pos.y>170 && !board.group.visible,'雪线自动收板 '+start.name);
    avalanche.trigger(start);
    const slides=avalanche.route;
    assert.ok(slides.length>60);
    for(let i=1;i<slides.length;i++) assert.ok(slides[i].y<slides[i-1].y);
    avalanche.update(.2,walker.pos);
    assert.ok(scene.getObjectByName('雪崩 · 贴坡雪雾').visible);
    for(let i=0;i<750&&avalanche.route.length;i++) avalanche.update(.1,walker.pos);
    assert.equal(avalanche.route.length,0);
  }
  travel(SKI_STARTS[1]);key('KeyF');
  keys.left=true;step(3);keys.left=false;
  assert.ok(board.yaw>SKI_STARTS[1].yaw);
  travel(SITE.dashuifa);safe();
  assert.ok(!board.group.visible);
  console.log('三座雪山的单板穿脱、滑行、转弯、制动、离雪收板和雪崩通过');
  // 从异地发射。退出观测不打断飞行，按住 H 不重复创建火箭。
  const original=walker.pos.clone(),pad=SITE.launch,base=launch.vehicle.position.clone();
  key('KeyM');key('KeyH');assert.ok(!launch.active);key('KeyM');
  events.keydown({code:'KeyH',repeat:true});assert.ok(!launch.active);
  key('KeyH');step(36);
  assert.ok(watching && launch.active && launch.jib.rotation.y>0);
  assert.ok(launch.arms[8].mesh.rotation.y>launch.arms[0].mesh.rotation.y);
  assert.ok(walker.pos.equals(original) && camera.position.distanceTo(original)>200);
  const mark=launch.elapsed;
  key('KeyH');assert.equal(launch.elapsed,mark);
  key('Escape');step();recentred();
  assert.ok(!watching && launch.active);
  key('KeyH');step(61);
  const fx=launch.exhaust;
  assert.ok(launch.arms.every(a=>a.mesh.rotation.y>1.56));
  assert.ok(fx.jets[0].visible && !fx.jets[4].visible);
  step(37);
  assert.ok(launch.vehicle.position.equals(base) && fx.jets.every(j=>j.visible));
  assert.ok(fx.fog.geometry.instanceCount>50 && fx.fog.visible);
  assert.ok(fx.fog.geometry.attributes.centerSize.array.every(Number.isFinite));
  step(31);
  assert.ok(launch.clamps.every(c=>Math.abs(c.mesh.rotation.z)>1.3));
  assert.ok(launch.vehicle.position.y>base.y);
  const early=launch.vehicle.position.y;
  step(20);
  assert.ok(launch.vehicle.position.y-early>early-base.y);
  step(170);
  assert.ok(launch.vehicle.position.y>base.y+135 && launch.vehicle.rotation.z<0);
  assert.ok(grid.top(base.x,base.z,.5)<pad.h+10,'离塔后仍有悬空障碍');
  step(249);
  assert.ok(!launch.vehicle.visible && fx.glow.visible && launch.active);
  const projected=fx.glow.position.clone();
  camera.updateMatrixWorld();
  projected.project(camera);
  assert.ok(Math.abs(projected.x)<.05 && Math.abs(projected.y)<.05 && projected.z<1);
  step(105);
  assert.ok(!launch.active && !watching && !fx.fog.visible && !fx.glow.visible);
  assert.ok(walker.pos.equals(original));
  recentred();
  key('KeyH');step();
  assert.ok(launch.vehicle.visible && launch.vehicle.position.equals(base));
  key('Escape');launch.reset();
  console.log('镜湖发射、机械臂避让、分批点火、离台、尾迹、远空光点与重复发射通过');
  console.log('天气、风场、火口、河面下降和流向检查通过',trees.species);
}
