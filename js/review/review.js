'use strict';

(() => {
const $=id=>document.getElementById(id);
const categories=['全部','建筑','树木','载具','服装','地貌','人物','设施','特效'];
const treeNames={
  pine:'松杉',sugi:'日本柳杉',cypress:'柏树',cliff:'武陵崖松',round:'圆冠阔叶树',birch:'白桦',
  maple:'红枫',willow:'垂柳',garden:'园林垂柳',acacia:'金合欢',jungle:'雨林乔木',
  datePalm:'椰枣树',palm:'椰子树',bamboo:'竹子',bush:'开花灌木',
  cherry:'山野樱树',sakuraWhite:'白樱',sakuraPink:'粉樱'
};

function sceneCategory(key,name){
  if(key==='portrait') return '人物';
  if(['gizaStorm','ski1'].includes(key)||/樱吹雪/.test(name)) return '特效';
  if(['jetboat','ski0'].includes(key)||/起飞滑跑|进近着陆|客机与廊桥|涡扇与起落架|行李牵引车/.test(name)) return '载具';
  if(['yardang','volcano','icefield','snow','source','terraces','spill','rainbow','karst','wuling','meadow','ski2'].includes(key)
    ||/绿洲|风积沙纹|吉萨高原|火山锥|峡谷河流|^赤岩峡谷$|高地草原|沙丘|稀树草原/.test(name)) return '地貌';
  if(/云杉林海|热带雨林|北门竹林|三季作物|玉米与麦田|南瓜藤/.test(name)) return '树木';
  if(['sports','starlight','launch'].includes(key)||/石灯|喷泉|生肖铜像|机群|站亭/.test(name)) return '设施';
  return '建筑';
}

function raftModel(personOnly){
  const raft=bambooRaft(col(0x245c78));
  buildBoatman(raft)(.45);
  if(personOnly){
    const person=raft.getObjectByName('筏工');
    person.getObjectByName('竹篙').visible=false;
    return person;
  }
  return raft;
}

function catalog(){
  const entries=[];
  function add(category,id,name,make,tag='',lod=false){
    entries.push({category,id,name,make,tag,lod});
  }
  const foliage=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  for(const kind of treeKinds){
    add('树木','tree:'+kind,treeNames[kind]||kind,(_,level)=>new THREE.Mesh(treeModel(kind,level),foliage),'植物 植被',true);
  }
  for(const kind of ['cherry','sakuraWhite','sakuraPink']){
    add('树木','tree:'+kind,treeNames[kind],()=>sakuraSpecimen(kind),'樱花 植被');
  }
  for(const [key,name,make] of [
    ['car','小汽车',buildCarModel],['moto','摩托车',buildMotoModel],['horse','马匹',buildHorseModel],
    ['plane','螺旋桨飞机',buildPlane],['heli','直升机',buildHeliModel],['ship','轮船',buildShipModel],
    ['jetboat','摩托快艇',buildJetboatModel],['lakeBoat','镜湖游船',buildLakeBoat],
    ['raft','青溪竹筏与筏工',()=>raftModel(false)],['board','滑雪单板',p=>createSnowboard(p,{canStand:()=>true})],
    ['parachute','降落伞',buildParachute]
  ]) add('载具','vehicle:'+key,name,make);
  for(const item of wardrobeCatalog()){
    add('服装','outfit:'+item.key,item.name,p=>buildPerson(p,item.key==='traveler'?null:item),item.tag+' 衣服 套装');
  }
  add('人物','person:traveler','海岛旅行者',p=>buildPerson(p));
  add('人物','person:boatman','青溪筏工',()=>raftModel(true),'斗笠');
  add('设施','prop:lantern','中式园林 · 六角石灯',()=>new THREE.Mesh(courtLanternGeometry(true),courtLanternMaterial()),'路灯 石灯笼');
  const scenes=reviewViews().map(([key,name],index)=>({
    category:sceneCategory(key,name),id:key+'/'+name,name,key,index,
    tag:({karst:'桂林 漓江 丽江',wuling:'张家界',yardang:'新疆 沙漠',gizaStorm:'沙漠',desert:'沙漠',garden:'中式园林'})[key]
  }));
  return [...scenes.filter(e=>e.category==='建筑'),...entries,...scenes.filter(e=>e.category!=='建筑')];
}

// 单体复用游戏的构造函数，单独布光，不改动玩家或实景模型。
function createStudio(renderer,camera){
  const scene=new THREE.Scene(),cache=new Map(),target=new THREE.Vector3();
  const sky=new THREE.HemisphereLight(0xf5fcff,0xe8daca,.85);
  const sun=new THREE.DirectionalLight(0xfff2db,.85);
  const rim=new THREE.DirectionalLight(0xd2f1ff,.45);
  sun.position.set(5,9,6);
  rim.position.set(-6,5,-7);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-1.3,right:1.3,top:1.3,bottom:-1.3,near:.1,far:25});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.003;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.ShadowMaterial({opacity:.18}));
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  scene.add(sky,sun,rim,floor);
  let current;
  function show(entry,level){
    const key=entry.id+':'+level;
    if(!cache.has(key)){
      const built=entry.make(new THREE.Group(),level);
      const root=built.group||built.mesh||built;
      // 车灯的光锥和地面光斑远比车身长，不参与取景或投影。
      if(built.cones){
        built.pool.visible=false;
        for(const cone of built.cones) cone.visible=false;
      }
      if(built.rider) built.rider.visible=false;
      root.visible=true;
      root.position.set(0,0,0);
      root.rotation.set(0,0,0);
      root.updateMatrixWorld(true);
      const box=new THREE.Box3();
      root.traverseVisible(obj=>{
        if(!obj.isMesh) return;
        obj.castShadow=true;
        if(!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        box.union(obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld));
      });
      const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      const span=Math.max(size.x,size.y,size.z);
      if(!(span>0 && isFinite(span))) throw new Error('模型没有有效的可见网格');
      const model=new THREE.Group();
      model.add(root);
      root.position.set(-center.x,-box.min.y,-center.z);
      model.scale.setScalar(1/span);
      cache.set(key,{model,size:size.divideScalar(span),lights:built.cones?built:null});
    }
    if(current) scene.remove(current.model);
    current=cache.get(key);
    scene.add(current.model);
    target.set(0,current.size.y*.5,0);
    const vehicle=entry.category==='载具';
    return {distance:1,yaw:vehicle?.87:.32,pitch:vehicle?.32:.14};
  }
  function render({distance,yaw,pitch,night}){
    const {x,y,z}=current.size;
    const lights=current.lights;
    if(lights){
      lights.pool.visible=night;
      for(const cone of lights.cones) cone.visible=night;
      lights.beamMat.opacity=night?.22:0;
      lights.poolMat.opacity=night?.5:0;
    }
    const radius=Math.max(.7,Math.hypot(x,z));
    const fit=Math.max(y+.18*radius,radius/camera.aspect,.75*radius)*1.44+radius*.34;
    camera.near=.006;
    camera.far=50;
    camera.updateProjectionMatrix();
    camera.position.setFromSphericalCoords(fit*distance,Math.PI/2-pitch,yaw).add(target);
    camera.lookAt(target);
    sky.intensity=night?.28:.85;
    sun.intensity=night?.14:.85;
    metroNight.value=night?1:0;
    floor.visible=pitch>0;
    renderer.render(scene,camera);
  }
  return {target,show,render};
}

const entries=catalog(),storageKey='youngfly.review.v1';
let records={},local=true;
try{
  records=JSON.parse(localStorage.getItem(storageKey)||'{}');
  if(!records||typeof records!=='object'||Array.isArray(records)) records={};
}catch{local=false;}
const stateOf=e=>records[e.id]?.status||'待审核';
const buttons=[...$('states').children];
let category='全部',items=[],active=null;
const nodes=new Map();
for(const entry of entries){
  const row=document.createElement('button'),label=document.createElement('span');
  label.textContent=entry.name;
  row.append(label,document.createElement('small'));
  row.title=entry.name+' · '+entry.category;
  row.onclick=()=>{choose(entry);drawer(false);};
  nodes.set(entry,row);
}
for(const name of categories){
  const button=document.createElement('button'),count=document.createElement('span');
  count.textContent=entries.filter(e=>name==='全部'||e.category===name).length;
  button.append(name,count);
  button.onclick=()=>{category=name;filterList();};
  $('categories').append(button);
}
function progress(){
  const pass=entries.filter(e=>stateOf(e)==='已通过').length;
  const bad=entries.filter(e=>stateOf(e)==='需修改').length;
  $('progress').textContent='已审核 '+(pass+bad)+' / '+entries.length;
  $('issues').textContent=bad+' 项需修改';
  $('passed').style.width=100*pass/entries.length+'%';
  $('rework').style.width=100*bad/entries.length+'%';
}
function updateRow(e){
  const row=nodes.get(e),state=stateOf(e);
  row.dataset.state=state;
  row.lastChild.textContent=state;
  row.setAttribute('aria-current',e===active);
}
function filterList(preferred=active){
  const terms=$('search').value.trim().toLowerCase().split(/\s+/);
  const status=$('filter').value;
  items=entries.filter(e=>{
    const text=[e.category,e.name,e.id,e.tag].join(' ').toLowerCase();
    return (category==='全部'||e.category===category)&&(!status||status===stateOf(e))&&terms.every(t=>text.includes(t));
  });
  [...$('categories').children].forEach((b,i)=>b.setAttribute('aria-pressed',category===categories[i]));
  $('result').textContent=category+' · '+items.length+' 项';
  $('sites').replaceChildren(...items.map(e=>nodes.get(e)));
  if(!items.length){
    const p=document.createElement('p');
    p.textContent='没有符合条件的元素';
    const clear=document.createElement('button');
    clear.textContent='清除筛选';
    clear.onclick=()=>resetFilters();
    $('sites').append(p,clear);
  }
  choose(items.includes(preferred)?preferred:items[0]);
}
function resetFilters(entry){
  category='全部';
  $('filter').value=$('search').value='';
  filterList(entry);
}
function save(status){
  if(!active) return;
  records[active.id]={status,note:$('note').value,updatedAt:new Date().toISOString()};
  try{
    localStorage.setItem(storageKey,JSON.stringify(records));
    local=true;
  }catch{local=false;}
  updateRow(active);
  progress();
  if($('filter').value && $('filter').value!==status){
    const index=items.indexOf(active);
    filterList(items[index+1]||items[index-1]);
  }else displayState();
}
function displayState(){
  for(const b of buttons){
    b.disabled=!active;
    b.setAttribute('aria-pressed',!!active&&stateOf(active)===b.textContent);
  }
  $('saved').textContent=local?'本机自动保存':'仅本页暂存，请导出';
}
buttons.forEach(b=>b.onclick=()=>save(b.textContent));
$('note').oninput=()=>save(stateOf(active));
$('search').oninput=$('filter').onchange=()=>filterList();
$('export').onclick=()=>{
  const data=entries.map(({id,category,name})=>({id,category,name,status:'待审核',note:'',...records[id]}));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}));
  link.download='游戏元素审核-'+new Date().toISOString().slice(0,10)+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
function drawer(open){
  document.body.classList.toggle('open',open);
  $('menu').setAttribute('aria-expanded',open);
  $('shade').hidden=!open;
  if(open&&active) nodes.get(active).scrollIntoView({block:'nearest'});
}
$('menu').onclick=()=>drawer(true);
$('shade').onclick=()=>drawer(false);

THREE.ColorManagement.legacyMode=false;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const canvas=renderer.domElement,stage=$('stage');
stage.append(canvas);
const camera=new THREE.PerspectiveCamera(45,1,.01,16000);
const studio=createStudio(renderer,camera);
let worldPromise,world,viewer,view,start,rotating=false,pending=false,lastFrame=0;
function message(text=''){
  $('message').textContent=text;
  $('message').hidden=!text;
  $('tools').hidden=!!text;
  canvas.hidden=!!text;
}
function failure(error){
  console.error(error);
  viewer=null;
  message('预览失败 · '+error.message);
}
function draw(){
  if(pending||!viewer) return;
  pending=true;
  requestAnimationFrame(ms=>{
    pending=false;
    if(!viewer) return;
    try{
      if(rotating) view.yaw+=Math.min(100,ms-lastFrame)*.00042;
      lastFrame=ms;
      const animated=viewer===studio?studio.render(view):world.render(ms,view);
      if(animated||rotating) draw();
    }catch(error){failure(error);}
  });
}
function reset(){
  rotating=false;
  $('rotate').setAttribute('aria-pressed',false);
  try{
    viewer=active.make?studio:world;
    start=active.make?studio.show(active,$('detail').selectedIndex):world.show(active.index);
    view={...start,night:active.name.includes('夜景')};
    message();
    setNight(view.night);
    const hint=active.key==='launch'?'H 发射 · Esc 复位 · ':active.key==='volcano'?'E 喷发 · ':'';
    $('help').textContent=hint+'拖动旋转 · 右键平移 · 滚轮缩放 · A / D 切换';
  }catch(error){failure(error);}
}
function setNight(night){
  view.night=night;
  stage.classList.toggle('dark',night);
  $('night').setAttribute('aria-pressed',night);
  draw();
}
function choose(entry){
  const old=active;
  active=entry;
  if(old) updateRow(old);
  for(const id of ['prev','next']) $(id).disabled=items.length<2;
  $('counter').textContent=(items.indexOf(entry)+1)+' / '+items.length;
  $('note').disabled=!entry;
  $('note').value=entry?records[entry.id]?.note||'':'';
  displayState();
  $('name').textContent=entry?.name||'暂无匹配项';
  $('kind').textContent=entry?[entry.category,entry.make?'单体模型':'游戏实景',entry.category==='服装'?entry.tag.split(' ')[0]:''].filter(Boolean).join('  /  '):'元素审核';
  if(entry){
    updateRow(entry);
    nodes.get(entry).scrollIntoView({block:'nearest'});
    if(old===entry) return;
    try{history.replaceState(null,'','#'+encodeURIComponent(entry.id));}catch{}
  }
  viewer=null;
  $('help').textContent='';
  stage.classList.remove('dark');
  $('detail').hidden=!entry?.lod;
  $('detail').selectedIndex=0;
  if(!entry){message('请更换分类或清除筛选条件');return;}
  if(entry.make||world){reset();return;}
  message('正在构建游戏实景…');
  if(!worldPromise){
    worldPromise=createReviewWorld(renderer,camera,text=>{
      if(active&&!active.make) $('message').textContent=text;
    }).then(result=>{
      world=result;
      if(active&&!active.make) reset();
    }).catch(error=>{
      if(active&&!active.make) failure(error);
      else console.error(error);
      worldPromise=null;
    });
  }
}
function move(step){
  if(items.length) choose(items[(items.indexOf(active)+step+items.length)%items.length]);
}
$('prev').onclick=()=>move(-1);
$('next').onclick=()=>move(1);
$('reset').onclick=$('detail').onchange=reset;
$('night').onclick=()=>setNight(!view.night);
$('flip').onclick=()=>{view.yaw+=Math.PI;draw();};
$('rotate').onclick=()=>{
  rotating=!rotating;
  $('rotate').setAttribute('aria-pressed',rotating);
  draw();
};
window.addEventListener('keydown',event=>{
  if(event.key==='Escape') drawer(false);
  if(event.target.matches('input,textarea,select')||event.ctrlKey||event.altKey||event.metaKey) return;
  if(event.key==='ArrowLeft'||event.code==='KeyA') move(-1);
  if(event.key==='ArrowRight'||event.code==='KeyD') move(1);
  if(viewer&&event.key==='Escape') reset();
  if(viewer===world&&world&&!event.repeat&&['KeyE','KeyH'].includes(event.code)){
    world.action(event.code);
    draw();
  }
});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{
  if(!viewer||!canvas.hasPointerCapture(e.pointerId)) return;
  if(e.buttons===2||e.shiftKey){
    const factor=camera.position.distanceTo(viewer.target)*.83/stage.clientHeight;
    const delta=new THREE.Vector3(-e.movementX,e.movementY,0).applyQuaternion(camera.quaternion);
    viewer.target.addScaledVector(delta,factor);
  }else{
    view.yaw-=e.movementX*.007;
    view.pitch=clamp(view.pitch+e.movementY*.006,viewer===studio?-1.5:-.55,1.56);
  }
  draw();
};
canvas.onwheel=e=>{
  e.preventDefault();
  if(!viewer) return;
  view.distance=clamp(view.distance*Math.exp(e.deltaY*.001),start.distance*.1,start.distance*4);
  draw();
};
new ResizeObserver(()=>{
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h) return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
  draw();
}).observe(stage);
function fromHash(){
  let id=location.hash.slice(1);
  try{id=decodeURIComponent(id);}catch{}
  resetFilters(entries.find(e=>e.id===id)||entries.find(e=>e.key===id));
}
window.addEventListener('hashchange',fromHash);
entries.forEach(updateRow);
progress();
fromHash();
})();
