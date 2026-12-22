// 镜湖东岸。路径按弧长采样，沿岸来回走，在两端绕弯。
'use strict';
function createLakeTrex(scene,grid,standingHeight,loadModel) {
  const route=new THREE.CatmullRomCurve3([
    [117,-548],[117,-596],[112,-610],[101,-615],[90,-610],[85,-596],
    [85,-556],[83,-534],[80,-510],[85,-496],[98,-490],[111,-496],[116,-510]
  ].map(([x,z])=>new THREE.Vector3(x*WORLD_SCALE,0,z*WORLD_SCALE)),true);
  const length=route.getLength(), point=new THREE.Vector3(), forward=new THREE.Vector3();
  const site={id:'trex',name:'霸王龙',r1:30,arrivalRadius:30,ang:Math.PI/2};
  const footPosition=new THREE.Vector3();
  let distance=0,actor,loading=false,retry=0;
  function place(){
    const u=(distance%length)/length;
    route.getPointAt(u,point);
    route.getTangentAt(u,forward);
    site.x=point.x;site.z=point.z;
    // 传送点固定在东侧陆地，向西看能同时看到湖和霸王龙。
  }
  place();
  function update(dt,focus){
    distance+=dt*2.6;
    place();
    const range=Math.hypot(focus.x-site.x,focus.z-site.z);
    retry-=dt;
    if(loadModel && !actor && !loading && range<340 && retry<=0){
      loading=true;
      loadModel().then(root=>{
        actor=buildLakeTrex(root,standingHeight);
        scene.add(actor.body);
        update(0,focus);
      }).catch(error=>{
        retry=30;
        console.warn('镜湖霸王龙加载失败',error);
      }).finally(()=>{loading=false});
    }
    if(!actor)return;
    const {body,feet,pose}=actor;
    body.visible=range<280;
    if(!body.visible)return;
    // 模型朝 -X。用累计路程驱动原地动画，远处暂停渲染后也能接上步相。
    const scale=body.scale.x;
    const h=grid.ground(site.x,site.z);
    body.position.set(site.x,h,site.z);
    body.rotation.y=Math.atan2(forward.z,-forward.x);
    pose(distance);
    // 脚掌骨原点高于足底约 0.178 个模型单位。以着地脚对齐湖岸，保留摆动脚的抬升。
    let correction=-Infinity;
    for(const foot of feet){
      foot.getWorldPosition(footPosition);
      const {x,y,z}=footPosition;
      correction=Math.max(correction,grid.ground(x,z)+.178*scale-y);
    }
    body.position.y+=correction;
  }
  return {site,update,route};
}

function buildLakeTrex(body,standingHeight){
  const clip=body.animations.find(a=>a.name==='TRex_Walk_InPlace');
  const feet=['FootL','FootR'].map(name=>body.getObjectByName(name));
  if(!clip || feet.some(foot=>!foot?.isBone))throw Error('霸王龙缺少行走动画或脚掌骨骼');
  body.name='镜湖 · 霸王龙';
  // 以绑定姿势等比缩放，保持原霸王龙的身高和体长，不随步态改变缩放。
  const height=new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3()).y;
  body.scale.setScalar(4.1*standingHeight/height);
  body.traverse(part=>{
    if(part.isMesh)part.castShadow=part.receiveShadow=true;
  });
  const mixer=new THREE.AnimationMixer(body);
  mixer.clipAction(clip).play();
  const stride=2.4*body.scale.x; // blender/TRex/walk.py 中一整个左右步循环的距离
  function pose(distance){
    mixer.setTime((distance%stride)/stride*clip.duration);
  }
  return {body,feet,pose,stride};
}
