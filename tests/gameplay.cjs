// 运行真实启动、地图投影与控制循环。仅替换 WebGL 输出、Canvas 绘图与浏览器事件。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const scripts=[...read('index.html').matchAll(/<script src="([^"]+_v1\.0\.js)"/g)].map(m=>read(m[1]));
scripts.unshift(read('js/models/GLTFLoader.js'));
const events={}, elements=new Map();
function element(id) {
  const classes=new Set(['map','bag','hud','timePanel'].includes(id)?['hidden']:[]);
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
    focus(){},blur(){},setAttribute(k,v){this[k]=String(v);},querySelector(){return null;},querySelectorAll(){return [];},
    getContext:()=>ctx,clientLeft:0,clientTop:0,getBoundingClientRect:()=>({left:80,top:50}),
    get clientWidth(){return this.width/2;},get clientHeight(){return this.height/2;}
  };
}
const THREE={...require('../js/lib/three.min.js'),WebGLRenderer:class {
  domElement=element(); shadowMap={}; setSize(){} setPixelRatio(){} setAnimationLoop(){}
}};
const document={body:element(),createElement:element,
  head:{appendChild(script){
    assert.equal(script.src,'models/trex_walk.glb.js');
    script.remove=()=>{};
    new Function('window',read(script.src))(window);
    script.onload();
  }},getElementById(id){
  if(!elements.has(id)) elements.set(id,element(id));
  return elements.get(id);
}};
const storage=new Map();
const window={THREE,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},innerWidth:1280,innerHeight:720,addEventListener(k,f){
  const before=events[k];
  events[k]=e=>{before?.(e); f(e);};
}};
const code=scripts.join('\n').replace('  const clock = new THREE.Clock();',
  '  ('+verify.toString()+')();\n  const clock = new THREE.Clock();');
new Function('THREE','window','document','events','assert','setTimeout',code+'\nboot();')(
  THREE,window,document,events,assert,()=>0);

function verify() {
  for(const hz of [30,60,90,120,144,165,240]) {
    const due=createFrameGate();
    let frames=0;
    for(let i=0;i<hz*10;i++) if(due(Math.round(i*1000/hz))) frames++;
    assert.equal(frames,Math.min(hz,60)*10,hz+' Hz 渲染次数');
    assert.ok(due(60000) && !due(60004),'切回游戏后不补帧');
  }
  console.log('默认 60 FPS、低刷新率及后台恢复检查通过');
  const key=code=>events.keydown({code,preventDefault(){}});
  const releaseKey=code=>events.keyup({code});
  const step=(n=1)=>{for(let i=0;i<n;i++) update(0.05);};
  function dress(index) {
    const groups=[walker.group,moto.rider,horse.rider,jetboat.rider,board.rider];
    groups.forEach(g=>g.updateWorldMatrix(true,true));
    const poses=groups.map(g=>figureParts.get(g).map(m=>m.matrixWorld.clone()));
    const previous=[vehicle,state,walker.group.visible];
    const click=(id,data)=>$(id).click({target:{closest:()=>({dataset:data,setAttribute(){}})}});
    key('KeyB');
    click('guideNav',{tab:6});
    assert.equal(($('bagGrid').innerHTML.match(/data-entry=/g)||[]).length,9);
    click('bagGrid',{entry:index});
    const item=wardrobe.items[index];
    assert.equal(wardrobe.current,item.key);
    assert.equal(window.localStorage.getItem('youngfly.outfit'),item.key);
    assert.ok($('bagAsk').innerHTML.includes(item.name) && $('bagYes').classList.contains('hidden'));
    for(const [i,group] of groups.entries()) {
      const visors=group.getObjectByName('人物头部').children.filter(m=>m.name==='宇航服面罩');
      assert.equal(visors.length,Number(item.key==='orbit'));
      group.updateWorldMatrix(true,true);
      for(const [j,part] of figureParts.get(group).entries()) {
        assert.equal(part.geometry,figureGeometry.get(item.key)[j]);
        assert.ok(part.matrixWorld.equals(poses[i][j]),item.name+' 换装改变关节姿态');
        assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
      }
    }
    key('KeyB');
    assert.deepEqual([vehicle,state,walker.group.visible],previous);
  }
  const safe=()=>{
    assert.equal(state,'walk');
    assert.equal(vehicle,null);
    assert.ok(walker.canStand(walker.pos.x,walker.pos.z));
    assert.equal(walker.pos.y,grid.ground(walker.pos.x,walker.pos.z));
    assert.ok(!canopy.visible && walker.group.visible);
  };
  start();
  step();
  {
    const roads=scene.getObjectByName('道路与参道'), ray=new THREE.Raycaster();
    for(const [x,z] of [[1060,-382],[PORT_X+55,SITE.runway.z+6],[1720,866],[1000,783],[1450,618],[694,-639]]) {
      for(const offset of [-5.15,-4.81,-2.11,0.21,2.37,4.84,5.22]) {
        const dx=x===1060?offset:0.13, dz=x===1060?0.13:offset;
        if(x!==1060 && x!==PORT_X+55 && Math.abs(offset)>4) continue;
        ray.set(new THREE.Vector3(x+dx,500,z+dz),new THREE.Vector3(0,-1,0));
        const hits=ray.intersectObject(roads,false);
        assert.equal(hits.length,1,'路口重复或缺失 '+[x+dx,z+dz]);
        assert.ok(Math.abs(roads.geometry.attributes.color.getX(hits[0].face.a)-col(0xbfa27b).r)<1e-5);
      }
    }
    for(let d=1;d<=24;d++) assert.ok(mapWaterColor(d).every((c,i)=>c<mapWaterColor(d-1)[i]));
    for(const [i,lake] of LAKES.entries())for(const seg of [i,i+1]){
      const mouth=RIVER.filter(p=>p.seg===seg && lakeDist(lake,p.x,p.z)<LAKE_HOLD);
      let previous,inside=0;
      for(const {x,z,s} of mouth){
        const d=lakeDist(lake,x,z),depth=s-getHeight(x,z);
        const mapped=mapWaterDepth(x,z,depth);
        if(d<.94){
          inside++;
          assert.ok(Math.abs(mapped-(lake.level-lakeShape(lake.level,d,lake)))<.01);
        }
        if(d>=1+LAKE_BANK)assert.equal(mapped,depth);
        if(previous)assert.ok(Math.abs(previous-mapped)<.6,'河湖交界颜色突变 '+lake.name);
        previous=mapped;
      }
      assert.ok(inside>0);
    }
    assert.equal(mapWaterDepth(430,2740,24),24);
    const source=RIVER.slice(0,19).map(({x,z})=>mapSourceSnow(x,z,getHeight(x,z)));
    assert.ok(source[0]>.95 && source.at(-1)===0);
    for(let i=1;i<source.length;i++){
      assert.ok(source[i]<=source[i-1] && source[i-1]-source[i]<.16,'河源雪色过渡不连续');
    }
    const bank=RIVER[7];
    assert.ok(mapSourceSnow(bank.x+14,bank.z-14,getHeight(bank.x+14,bank.z-14))>source[7]);
    for(const lake of LAKES)assert.equal(mapSourceSnow(lake.x,lake.z,lake.level),0);
    for(const p of RIVER.slice(-12)) assert.ok(getHeight(p.x,p.z)<SEA-23);
  }
  {
    const fleet=[CAR_DIMS,MOTO_DIMS,HORSE_DIMS,SHIP_DIMS,JET_DIMS];
    assert.deepEqual(fleet.map(d=>d.maxBoost),[92,116,30,30,58]);
    assert.deepEqual(fleet.map(d=>d.maxF),[60,72,13,20,38]);
    assert.deepEqual([HELI_DIMS.maxF,HELI_DIMS.vy],[96,16]);
    for(const d of fleet) {
      const full={up:true,boost:true};
      function run(hz) {
        const dt=1/hz;
        let speed=0,dist=0;
        for(let i=0;i<5*hz;i++) speed=driveSpeed(speed,full,d,dt);
        const peak=speed;
        for(let i=0;i<20*hz && speed>0;i++) {
          const next=driveSpeed(speed,{brake:true,...full},d,dt);
          assert.ok(next>=0 && next<speed);
          dist+=(speed+next)*.5*dt;
          speed=next;
        }
        assert.equal(speed,0);
        return {peak,dist};
      }
      const slow=run(30),fast=run(120);
      assert.ok(slow.peak>0 && slow.peak<=d.maxBoost);
      assert.ok(Math.abs(slow.peak-fast.peak)<.2 && Math.abs(slow.dist-fast.dist)<1);
      const coast=driveSpeed(d.maxBoost,{up:true},d,.05);
      assert.ok(coast<d.maxBoost && coast>d.maxBoost-.5);
      assert.equal(turnRate(0,d),0);
      assert.ok(turnRate(d.maxBoost,d)>.6);
      assert.ok(turnRate(d.maxF,d)>turnRate(d.maxBoost,d));
      assert.equal(turnRate(-d.maxR,d),-turnRate(d.maxR,d));
      assert.equal(driveSpeed(0,{boost:true},d,.05),0);
      assert.ok(driveSpeed(1,{down:true},d,.05)>=0);
    }
    assert.ok(driveSpeed(10,{up:true},CAR_DIMS,.05,.15)<driveSpeed(10,{up:true},CAR_DIMS,.05,-.15));
    const old=walker.pos.clone();
    key('KeyW');step(20);assert.equal(Number($('speed').textContent),12);
    key('ShiftLeft');step(24);assert.equal(Number($('speed').textContent),40);
    releaseKey('ShiftLeft');releaseKey('KeyW');step(22);
    assert.equal(Number($('speed').textContent),0);
    key('KeyS');step(10);
    assert.equal(walker.speed,-2.3);
    assert.equal(Number($('speed').textContent),8);
    releaseKey('KeyS');step(6);
    walker.pos.copy(old);step();
    console.log('步行与跑步时速、坡度、制动距离、加速惯性及 30/120 帧一致性通过');
  }
  for(const [letter,arrow,action] of [
    ['KeyW','ArrowUp','up'],['KeyS','ArrowDown','down'],
    ['KeyA','ArrowLeft','left'],['KeyD','ArrowRight','right']
  ]) {
    for(const [first,second] of [[arrow,letter],[letter,arrow]]) {
      key(first);
      assert.ok(keys[action]);
      key(second);
      key(second);
      events.keyup({code:first});
      assert.ok(keys[action],'仍按住 '+second);
      events.keyup({code:second});
      assert.ok(!keys[action]);
    }
  }
  key('KeyW');key('KeyD');key('ShiftLeft');
  assert.ok(keys.up && keys.right && keys.boost);
  events.blur();
  assert.ok(!Object.values(keys).some(Boolean));
  events.keydown({key:'W',preventDefault(){}});
  assert.ok(keys.up);
  events.keyup({key:'w'});
  events.keydown({code:'KeyW',ctrlKey:true});
  assert.ok(!keys.up);
  console.log('WASD 与方向键混用、组合键、重复按键和失焦释放通过');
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
  {
    const dial=$('timeDial'), open=()=>$('timeButton').click();
    dial.getBoundingClientRect=()=>({left:20,top:10,width:280,height:280});
    const hand=a=>({...pointer,clientX:160+63*Math.sin(a),clientY:150-63*Math.cos(a)});
    const before=clockH, climate=climateTime, pos=walker.pos.clone();
    const home=camera.position.clone(), rot=camera.quaternion.clone();
    key('KeyM');open();assert.equal(timeDial.mode,'');key('KeyM');
    key('KeyW');open();releaseKey('KeyW');
    key('Space');key('KeyM');key('KeyH');step(2);
    assert.equal(clockH,before);
    assert.ok(!worldMap.visible && !watching && !keys.up && state==='walk');
    assert.ok($('timeGo').disabled);
    $('time6').click();key('ArrowLeft');
    assert.equal(dial['aria-valuenow'],'355');
    key('Escape');assert.equal(timeDial.mode,'');assert.equal(clockH,before);

    open();
    const a=before*Math.PI/6;
    dial.pointerdown(hand(a));
    for(let i=1;i<=17;i++) dial.pointermove(hand(a+i*Math.PI/2));
    assert.equal(dial['aria-valuenow'],'2880');
    dial.pointermove(hand(a+8*Math.PI));assert.equal(dial['aria-valuenow'],'2700');
    dial.pointermove(hand(a+8.5*Math.PI));dial.pointerup(pointer);
    assert.equal(dial.captured,null);
    assert.equal($('timeValue').textContent,'后天 '+$('clock').textContent);
    $('timeGo').click();
    let nights=0, night=false, zoom=0;
    for(let i=0;i<100 && timeDial.mode;i++) {
      update(.2);
      if(!night && sky.night>.9) nights++;
      night=sky.night>.9;
      zoom=Math.max(zoom,camera.position.distanceTo(home));
    }
    assert.equal(nights,2);
    assert.ok(zoom>100 && walker.pos.equals(pos));
    assert.ok(camera.position.equals(home) && camera.quaternion.equals(rot));
    assert.equal(timeDial.mode,'');
    assert.ok(Math.abs(clockH-before)<1e-8 && Math.abs(climateTime-climate-2*DAY_SECONDS)<1e-7);
    open();$('time12').click();$('timeGo').click();
    for(let i=0;i<20 && timeDial.mode;i++) update(.5);
    assert.ok(Math.abs(clockH-(before+12)%24)<1e-8 && sky.phase==='夜晚');
    assert.ok($('timePanel').classList.contains('hidden'));
    step();recentred();
    console.log('调时取消、四圈限位、跨日昼夜与天气推进、镜头拉远和还原通过');
  }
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
  const hall=SITE.qiniandian;
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    lane(hall,55*Math.sin(a),55*Math.cos(a),-Math.sin(a),-Math.cos(a),38,[walker]);
  }
  travel(hall);
  assert.equal(walker.pos.z,hall.z+hall.arrivalRadius);
  assert.equal(landformAt(walker.pos.x,walker.pos.z),'祈年殿');
  lane(hall,0,hall.arrivalRadius,0,-1,hall.arrivalRadius-6,[walker]);
  for(const [r,y] of [[52,0],[44,2.1],[38,4.2],[30,6.3],[10,7.03]])
    assert.ok(Math.abs(grid.ground(hall.x,hall.z+r)-hall.h-y)<.02);
  assert.ok(!walker.canStand(hall.x,hall.z+5) && !walker.canStand(hall.x+11,hall.z));
  assert.ok(grid.top(hall.x,hall.z,1)>hall.h+38);
  console.log('祈年殿南御路、八面石阶、三层坛面、门洞、屏风和宝顶净空通过');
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
  trees.update(plain,grid);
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
  trees.update(walker.pos,grid);
  assert.equal(grassMeshes().length,0);
  console.log('草原密度、贴地、避水避路、风场绑定和离区释放通过');
  // 近景植被可重复生成。离开地图分块后，返回时应看到相同的花色和位置。
  {
    const plants=()=>scene.children.filter(o=>o.name==='海岛 · 风动草丛'||o.name==='海岛 · 野花');
    const sample=(x,z)=>{
      trees.update(new THREE.Vector3(x,getHeight(x,z)+3,z),grid);
      let blades=0,buds=0;
      const colors=new Set(), point=new THREE.Vector3(), color=new THREE.Color();
      const signatures=[];
      for(const mesh of plants()) {
        const flower=mesh.name==='海岛 · 野花';
        for(let i=0;i<mesh.count;i+=flower?1:13) {
          mesh.getMatrixAt(i,m);
          point.setFromMatrixPosition(m).add(mesh.position);
          const {x:u,y:h,z:v}=point;
          assert.ok(Math.abs(h+.09-getHeight(u,v))<.001);
          assert.ok(h>waterLevelAt(u,v)+4 && !nearRoad(u,v,6));
          assert.ok(desertMask(u,v)<.4 && snowCover(u,v)<.11);
          assert.equal(grid.top(u,v,.3,h+.08,h+1,true),-Infinity);
          if(Math.hypot(u-x,v-z)>30) continue;
          if(flower) {
            mesh.getColorAt(i,color);
            colors.add(color.getHex());
            signatures.push([u,v,color.getHex()]);
            buds++;
          } else blades++;
        }
      }
      assert.ok(blades>50 && buds>20 && colors.size>1,'绿地缺少草和野花 '+[x,z,blades,buds]);
      return signatures;
    };
    const meadow=sample(945,-1400);
    sample(-1810,-1050);sample(-1650,1140);sample(-2930,1350);
    sample(SITE.runway.x+27,SITE.runway.z);
    sample(SITE.farm.x,SITE.farm.z);
    for(const site of [SITE.desert,...SKI_STARTS]) {
      trees.update(new THREE.Vector3(site.x,getHeight(site.x,site.z)+2,site.z),grid);
      assert.equal(plants().length,0);
    }
    assert.deepEqual(sample(945,-1400),meadow);
    trees.update(new THREE.Vector3(945,500,-1400),grid);
    assert.equal(plants().length,0);
    console.log('高地、森林、雨林、摩艾岛和建筑周边花草覆盖、跨区复现与高空回收通过');
  }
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
    for(let i=0;i<240 && v.pos.z>=jp.z+88;i++) v.step(0.05,{up:true});
    assert.ok(v.pos.z<jp.z+88 && !v.blocked,'向前穿过城门');
    const stop=v.pos.z;
    v.speed=0;
    for(let i=0;i<130 && v.pos.z<=stop+4;i++) v.step(0.05,{down:true});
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
  for(let i=0;i<500;i++){
    const p=trex.route.getPointAt(i/500);
    assert.ok(grid.dry(p.x,p.z) && !grid.solid(p.x,p.z,2,4));
    assert.ok(grid.ground(p.x,p.z)>waterLevelAt(p.x,p.z));
  }
  assert.ok(!worldMap.destinations.some(s=>s.id==='trex'||s.id==='horse'));
  worldMap.update(trex.site,0,time);
  const beforeClick=walker.pos.clone();
  $('mini').child.click({clientX:80+MINI_PX/4,clientY:50+MINI_PX/4});
  assert.ok(worldMap.visible && walker.pos.equals(beforeClick),'动物位置应当和普通空白区域一样展开地图');
  key('KeyM');
  for(const s of [...SITES,...SKI_STARTS,INARI,JET_DOCK,SPHINX]) {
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
  {
    const foam=scene.getObjectByName('摩托快艇 · 尾浪'),spray=scene.getObjectByName('摩托快艇 · 飞沫');
    const boat=jetboat;
    assert.ok(boat.canFloat(boat.pos.x,boat.pos.z,boat.yaw));
    assert.ok(!boat.canFloat(JET_DOCK.x,JET_DOCK.z,0));
    assert.ok(!boat.canFloat(ship.pos.x,ship.pos.z,0) && !ship.canFloat(boat.pos.x,boat.pos.z,0));
    assert.ok(!findSpot('jetboat',rw.x,rw.z,0));
    travel(JET_DOCK);step();
    assert.equal(nearVeh.id,'jetboat');
    key('KeyF');step();
    assert.equal(vehicle,'jetboat');
    assert.ok(boat.rider.visible && !walker.group.visible);
    dress(7);
    dress(1);
    assert.equal(boat.rider.children[0].geometry.attributes.position.count,walker.group.children[0].geometry.attributes.position.count);
    key('KeyF');step();safe();
    assert.equal(wardrobe.current,'sailor');
    assert.ok(!boat.rider.visible && grid.deckAt(walker.pos.x,walker.pos.z)>0);
    key('KeyF');key('KeyW');key('ShiftLeft');step(80);
    assert.ok(boat.speed>37 && boat.speed<40);
    step(200);
    assert.ok(Math.abs(boat.speed-JET_DIMS.maxBoost)<.2);
    assert.ok(boat.pos.z>JET_DOCK.z+100 && !boat.blocked && foam.count>0 && spray.count>0);
    key('KeyF');assert.equal(vehicle,'jetboat');
    key('ArrowLeft');step(7);releaseKey('ArrowLeft');
    assert.ok(boat.yaw>.25 && boat.group.rotation.z<0 && boat.rider.rotation.z<0);
    releaseKey('KeyW');releaseKey('ShiftLeft');
    key('Space');step(40);assert.ok(boat.speed>0);
    step(80);releaseKey('Space');
    assert.equal(boat.speed,0);
    key('KeyF');assert.equal(vehicle,'jetboat','外海不能直接下艇');
    key('KeyS');step(9);releaseKey('KeyS');assert.ok(boat.speed<0);
    travel(SITE.runway);step(42);safe();
    assert.ok(!boat.rider.visible && !foam.visible && !spray.visible);

    const lake=LAKES[1];
    arrive({x:lake.x+lake.r,z:lake.z,yaw:Math.PI},'');safe();
    key('KeyB');summon('jetboat');step();
    assert.ok(!bag.visible && nearVeh.id==='jetboat');
    assert.equal(boat.pos.y,lake.level);
    assert.ok(boat.canFloat(boat.pos.x,boat.pos.z,boat.yaw));
    key('KeyF');step();assert.equal(vehicle,'jetboat');
    key('KeyF');step();safe();
    travel(JET_DOCK);key('KeyB');summon('jetboat');step();
    assert.equal(nearVeh.id,'jetboat');
    console.log('摩托快艇码头上下艇、出港加速、侧倾、制动、倒艇、尾浪、湖边召唤和船体避让通过');
  }
  for(const [id,index] of [['car',0],['ship',1]]) {
    enterVehicle(VEH.find(v=>v.id===id));
    dress(index);
    key('KeyF');step();safe();
    assert.equal(wardrobe.current,wardrobe.items[index].key);
    assert.equal(figureParts.get(walker.group)[0].geometry,figureGeometry.get(wardrobe.current)[0]);
  }
  for(const [id,craft] of [['plane',plane],['heli',heli]]) {
    travel(SITE.runway);
    enterVehicle(VEH.find(v=>v.id===id));
    key('KeyP');
    assert.equal(vehicle,id);
    keys.up=true;
    step(id==='plane'?198:68);
    keys.up=false;
    assert.equal(focusPos(),craft.pos);
    dress(id==='plane'?7:6);
    const suit=wardrobe.current;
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
    assert.equal(figureParts.get(walker.group)[0].geometry,figureGeometry.get(suit)[0]);
    keys.brake=true;
    for(let i=0;i<800 && state==='chute';i++) step();
    keys.brake=false;
    safe();
    assert.equal(wardrobe.current,suit);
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
    dress(id==='horse'?4:2);
    dress(id==='horse'?6:7);
    dress(5);
    assert.equal(wardrobe.current,'kimono');
    if(id==='moto') {
      const jet=v.group.getObjectByName('摩托车 · 加速尾焰');
      key('KeyW');step(4);assert.ok(!jet.visible);
      for(const shift of ['ShiftLeft','ShiftRight']) {
        key(shift);step(3);assert.ok(jet.visible && jet.scale.z>0);
        releaseKey(shift);step();assert.ok(!jet.visible);
      }
      key('ShiftLeft');key('Space');step();assert.ok(!jet.visible);
      releaseKey('Space');releaseKey('ShiftLeft');releaseKey('KeyW');
    }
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
  // 一次加速跨过完整的晴天时段后进入雨天，雨滴运动仍只经过一帧。
  const forecast=[.99,0,0,1,0,.99,0];
  const changing=buildWeather(scene,()=>forecast.shift());
  changing.update(.05,28,camera,50,50);
  assert.ok(WIND.rain.value>.95);
  changing.update(.05,28.05,camera,38,88);
  assert.ok(WIND.rain.value<.01);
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
    dress(3);
    dress(7);
    dress(5);
    keys.up=true;step(68);keys.up=false;
    assert.ok(board.speed>6);
    assert.ok(scene.getObjectByName('单板 · 刃边溅雪').visible);
    key('Space');step(100);releaseKey('Space');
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
  // 平地原地跳、助跑跳，按住空格不会连跳或在自动开伞后立刻加速下坠。
  {
    arrive({x:SITE.runway.x,z:SITE.runway.z+45,yaw:0},'');
    const base=walker.pos.clone();
    key('KeyM');key('Space');releaseKey('Space');key('KeyM');safe();
    key('Space');step(10);
    assert.equal(state,'jump');
    assert.ok(walker.pos.y>base.y+.65 && walker.pos.y<base.y+.8 && !canopy.visible && !keys.brake);
    key('KeyB');key('KeyF');
    assert.ok(!bag.visible && !vehicle);
    releaseKey('Space');key('Space');step(14);
    events.keydown({code:'Space',repeat:true,preventDefault(){}});
    safe();releaseKey('Space');
    key('ShiftLeft');key('KeyW');key('Space');step(24);
    releaseKey('Space');releaseKey('KeyW');releaseKey('ShiftLeft');
    safe();assert.ok(walker.pos.z>base.z+10 && walker.pos.z<base.z+14);

    // 同一座高台：原地跳不会开伞，向外跳出边缘才会。
    arrive({x:SITE.maya.x+13,z:SITE.maya.z+16,yaw:0},'');
    key('Space');step(24);releaseKey('Space');safe();
    const parked=plane.pos.clone();
    key('KeyW');key('Space');step(26);
    assert.equal(state,'chute');
    assert.ok(cliffGlide && canopy.visible && plane.pos.equals(parked));
    events.keydown({code:'Space',repeat:true,preventDefault(){}});
    assert.ok(!keys.brake);
    const yaw=walker.yaw;
    key('ArrowLeft');step(3);releaseKey('ArrowLeft');step(7);
    assert.ok(walker.yaw>yaw && canopy.scale.x>1);
    releaseKey('Space');key('Space');assert.ok(keys.brake);
    for(let i=0;i<200 && state==='chute';i++) step();
    releaseKey('KeyW');releaseKey('Space');safe();
    assert.ok(!cliffGlide && walker.vy===0);

    // 斜坡起跳和空中传送都能正确切回步行。
    travel(SKI_STARTS[0]);key('ShiftLeft');key('KeyW');key('Space');step(30);
    assert.ok(state==='chute' && canopy.visible);
    releaseKey('ShiftLeft');releaseKey('KeyW');releaseKey('Space');
    travel(SITE.runway);safe();
    key('Space');step(4);assert.ok(walker.vy>0);
    travel(SITE.dashuifa);releaseKey('Space');safe();assert.equal(walker.vy,0);
  }
  console.log('平地跳跃、助跑、高台和雪坡自动开伞、转向、落地收伞、空中传送通过');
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
  {
    const click=(id,data)=>$(id).click({target:{closest:()=>({dataset:data,setAttribute(){}})}});
    const tab=i=>click('guideNav',{tab:i});
    const card=i=>click('bagGrid',{entry:i});
    key('KeyB');
    assert.ok(bag.visible);
    for(const v of BAG) assert.ok($('bagGrid').innerHTML.includes(v.name));
    card(0);
    assert.equal($('bagYes').textContent,'穿上');
    tab(1);
    assert.ok($('bagYes').classList.contains('hidden'));
    const buildings=$('bagGrid').innerHTML;
    card(0);
    assert.equal($('bagYes').textContent,'前往');
    $('bagYes').click();
    assert.ok(!bag.visible);
    safe();
    assert.ok(Math.hypot(walker.pos.x-SITE.castle.x,walker.pos.z-SITE.castle.z)<300);
    key('KeyB');
    tab(2);
    const terrain=$('bagGrid').innerHTML;
    for(const site of worldMap.destinations) assert.ok((buildings+terrain).includes(site.name),site.name);
    for(const [category,html] of [[1,buildings],[2,terrain]]) {
      tab(category);
      for(let i=0;i<(html.match(/data-entry=/g)||[]).length;i++){
        card(i);
        if($('bagYes').classList.contains('hidden')) continue;
        const title=$('bagAsk').innerHTML.split('</b>')[0].slice(3);
        $('bagYes').click();
        assert.ok($('toast').textContent.includes(title),title+' '+$('toast').textContent);
        safe();
        key('KeyB');tab(category);
      }
    }
    tab(3);card(2);
    assert.ok($('bagAsk').innerHTML.includes('降雨') && $('bagYes').classList.contains('hidden'));
    tab(4);
    const plants=$('bagGrid').innerHTML;
    for(const name of ['白樱','粉樱','荷花','日本柳杉','小麦','高地野花']) assert.ok(plants.includes(name));
    const observations={...places.plantSamples,...trees.plantSamples};
    for(let i=0;i<(plants.match(/data-entry=/g)||[]).length;i++) {
      card(i);
      const name=$('bagAsk').innerHTML.split('</b>')[0].slice(3);
      assert.equal($('bagYes').textContent,'前往观察',name);
      assert.ok(!$('bagYes').classList.contains('hidden'),name);
      $('bagYes').click();
      safe();
      assert.ok($('toast').textContent.includes(name+'观察点'),name);
      for(const [kind,point] of Object.entries(observations)) {
        if(Math.hypot(point.x-walker.pos.x,point.z-walker.pos.z)<30) delete observations[kind];
      }
      key('KeyB');tab(4);
    }
    assert.deepEqual(Object.keys(observations),[]);
    console.log('植物图鉴与各类植株附近的落点通过');
    assert.ok(!(buildings+terrain).includes('霸王龙'));
    tab(5);
    assert.ok($('bagGrid').innerHTML.includes('霸王龙') && $('bagGrid').innerHTML.includes('马'));
    card(1);
    assert.ok($('bagYes').classList.contains('hidden'));
    card(0);
    assert.equal($('bagYes').textContent,'前往观察');
    $('bagYes').click();
    safe();
    assert.ok(siteDistance(trex.site,walker.pos.x,walker.pos.z)<50);
    key('KeyB');
    assert.ok($('bagGrid').innerHTML.includes('马'));
    console.log('动物分类、霸王龙动态观察点及马匹召唤入口通过');
    key('Space');safe();
    key('KeyM');assert.ok(!bag.visible && worldMap.visible);
    key('KeyB');assert.ok(bag.visible && !worldMap.visible);
    key('Escape');assert.ok(!bag.visible);
    console.log('海岛图鉴分类、地点覆盖、地貌传送与面板互斥通过');
    dress(0);
    const restored=buildPerson(new THREE.Group()).group;
    assert.equal(createWardrobe(renderer,[restored]).current,'jade');
    assert.equal(figureParts.get(restored)[0].geometry,figureParts.get(walker.group)[0].geometry);
    dress(5);
    assert.equal(createWardrobe(renderer,[restored]).current,'kimono');
    dress(6);
    assert.equal(wardrobe.current,'aegean');
    dress(7);
    assert.equal(createWardrobe(renderer,[restored]).current,'orbit');
    assert.ok(restored.getObjectByName('宇航服面罩').material.transparent);
    dress(8);
    assert.equal(wardrobe.current,'traveler');
    assert.equal(figureGeometry.size,9);
    console.log('八套新衣、恢复原装、存档、步行与载具同步换装通过');
  }
  console.log('天气、风场、火口、河面下降和流向检查通过',trees.species);
  {
    const testScene=new THREE.Scene(), p=new THREE.Vector3(0,4,3900);
    const cam=camera.clone(), rain=buildWeather(testScene,()=>.99);
    let strikes=0;
    const ocean=buildMarineWeather(testScene,()=>strikes++,()=>0);
    const advance=(seconds,where=p)=>{
      cam.position.copy(where);
      ocean.update(.1,20,seconds,cam,where,0,0);
      rain.update(.1,20,cam,seconds,20,ocean);
    };
    advance(0); // 从本次预报的平静期开始，不继承上一轮游戏的随机海况。
    const calm=waveSurface(p.x,p.z,20);
    advance(42);
    assert.equal(ocean.label,'海上降雨');
    assert.ok(WIND.rain.value>.6 && !ocean.cell.visible);
    advance(16);
    assert.equal(ocean.label,'海上大风暴');
    for(let i=0;i<36;i++) advance(.1);
    assert.equal(ocean.label,'海上龙卷风');
    assert.ok(strikes && ocean.cell.visible && ocean.cell.children.every(m=>m.visible));
    assert.ok(WIND.vector.value.length()>12 && WIND.rain.value>.95);
    assert.ok(Math.abs(waveSurface(p.x,p.z,20)-calm)>.1);
    const centre=ocean.cell.position.clone();
    assert.ok(seaExposure(centre.x,centre.z)>.9);
    advance(.1,centre.clone().add(new THREE.Vector3(25,4,0)));
    assert.ok(ocean.wind.y<-20 && ocean.cell.position.distanceTo(centre)<1);
    for(const boat of [ship,jetboat]) {
      boat.pos.copy(p);
      boat.speed=boat.steer=0;
      boat.step(.1,{});
      boat.sync(.1,20);
      assert.ok(boat.pos.distanceTo(new THREE.Vector3(p.x,0,p.z))>.01);
      assert.ok(Math.abs(boat.group.position.y-waveSurface(boat.pos.x,boat.pos.z,20))<.01);
    }
    for(const q of [SITE.runway,...LAKES,SITE.garden]) {
      advance(.1,new THREE.Vector3(q.x,12,q.z));
      assert.ok(!ocean.cell.visible && !ocean.wind.length() && !WIND.rain.value && !ocean.label);
    }
    advance(56);
    assert.ok(!WIND.gale.value && !ocean.cell.visible && !ocean.label);
    console.log('海上阵雨、强风浪、雷电、水龙卷、船体漂移与内陆隔离通过');
  }
}
