/* 雪坡、单板与雪崩。坐标以米为单位，速度以米/秒为单位。 */
'use strict';

// 地图落点避开火山口、河谷与裸岩。镜头朝向下坡，雪崩也沿这些坡面的落差发展。
const SKI_STARTS=SNOW_PEAKS.map((m,i)=>{
  const [d,yaw]=[[45,5],[135,1.88],[45,1.6]][i];
  const x=m.x+d*WORLD_SCALE*Math.sin(yaw),z=m.z+d*WORLD_SCALE*Math.cos(yaw);
  // 首页分批生成地形，等地图实际读取落点时再查询海拔。
  return {id:'ski'+i,name:m.name+' · 雪坡',x,z,get h(){return getHeight(x,z);},yaw,ang:yaw-Math.PI,
    r1:0,arrivalRadius:0};
});

// 同时检查岩块占地覆盖的地形网格，避免雪线下的岩块侧边伸入雪面。
function touchesSnow(x,z,extent) {
  if(snowCover(x,z)>0) return true;
  const x0=Math.floor((x-extent)/CELL),x1=Math.ceil((x+extent)/CELL);
  const z0=Math.floor((z-extent)/CELL),z1=Math.ceil((z+extent)/CELL);
  for(let i=x0;i<=x1;i++) for(let j=z0;j<=z1;j++) {
    if(snowCover(i*CELL,j*CELL)>0) return true;
  }
  return false;
}

// 迎风陡壁的片岩与顶面积雪，不占用三条主滑线。
function buildAlpineRocks(b,scene) {
  const rng=mulberry32(1925);
  for(const peak of SNOW_PEAKS) {
    const rocks=new GeoBuilder(),ice=new GeoBuilder();
    for(let i=0;i<670*WORLD_SCALE**2;i++) {
      const a=rng()*Math.PI*2,r=.14+.74*rng(),x=peak.x+peak.rx*Math.cos(a)*r,z=peak.z+peak.rz*Math.sin(a)*r;
      const y=getHeight(x,z),slope=getSlope(x,z);
      if(y<145 || slope*WORLD_SCALE<.86 || riverDist(x,z)<66*WORLD_SCALE || nearSite(x,z,12)) continue;
      if(SKI_STARTS.some(p=>distSeg(x,z,p.x,p.z,p.x+460*WORLD_SCALE*Math.sin(p.yaw),p.z+460*WORLD_SCALE*Math.cos(p.yaw))<36)) continue;
      const radius=1.7+rng()*5.66,h=radius*(.65+rng()*.83);
      const color=col(0x5a5858).multiplyScalar(.7+.6*rng());
      // 先取完这组岩块的尺寸，让另外两座山的随机布局保持不变。
      const heights=[rng(),rng(),rng()];
      if(peak===FUJI && touchesSnow(x,z,1.6*radius)) continue;
      rocks.at(x,y,z,a);
      ice.at(x,y,z,a);
      for(let j=-1;j<=1;j++) {
        const dx=j*radius*.72,dy=h*(.57+.43*heights[j+1]);
        rocks.ball(1,dx,-.46*h,0,color,radius*.77,dy+h*.46,radius*.86,0);
        if(snowCover(x,z,y,slope)>.39)
          ice.ball(1,dx,dy*.81,0,col(0xe0ebf3),radius*.5,dy*.22,radius*.53,0);
      }
      b.collision.at(x,y-h,z).cyl(radius*.66,radius*1.28,h*2,0,0,0,color,7);
    }
    if(rocks.p.length) relicMesh(scene,rocks,peak.name+' · 片岩',0);
    if(ice.p.length) scene.add(ice.mesh(MAT,false));
  }
}

function powderPoints(scene,count,size,name) {
  const data=new THREE.BufferAttribute(new Float32Array(count*3),3);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',data);
  const mat=new THREE.PointsMaterial({color:0xf2fbff,size,transparent:true,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));');
  };
  const mesh=new IslandPoints(g,mat);
  mesh.frustumCulled=false;
  mesh.name=name;
  mesh.visible=false;
  scene.add(mesh);
  return {mesh,data,show(n) {mesh.visible=n>0;g.setDrawRange(0,n);data.needsUpdate=true;}};
}

function buildAvalanche(scene,random=Math.random) {
  const mist=powderPoints(scene,440,19,'雪崩 · 贴坡雪雾');
  const chips=powderPoints(scene,880,2.2,'雪崩 · 飞雪');
  mist.mesh.material.color.setHex(0xcfdeef);
  const slabs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshLambertMaterial({color:0xd3dfec,transparent:true}),86);
  const transform=new THREE.Object3D();
  slabs.visible=false;slabs.frustumCulled=false;scene.add(slabs);
  const grains=Array.from({length:1320},()=>[random()*2-1,random(),random(),random()*6.283]);
  let delay=25+random()*52,route=[],distance=0,speed=0;
  function reset() {
    route=[];mist.show(0);chips.show(0);slabs.visible=false;
  }
  function trigger(start) {
    reset();
    route=[{x:start.x,z:start.z,y:start.h}];
    let angle=start.yaw;
    // 每隔 3 米沿下坡搜索，在峡谷、水面或雪线处停止。
    for(let i=0;i<170;i++) {
      let best=null,score=-Infinity;
      const p=route[i];
      for(const turn of [0,-.13,.13,-.35,.35]) {
        const a=angle+turn,x=p.x+3*Math.sin(a),z=p.z+3*Math.cos(a),y=getHeight(x,z);
        const value=p.y-y-.85*Math.abs(turn)-1.2*Math.abs(a-start.yaw);
        if(value>score && y<p.y && snowCover(x,z,y)>.19 && riverDist(x,z)>54) {
          score=value;best={x,y,z,a};
        }
      }
      if(!best) break;
      angle=best.a;
      route.push(best);
    }
    if(route.length<10) route=[];
    distance=0; speed=5;
    delay=75+random()*155;
  }
  function update(dt,focus) {
    if(!route.length) {
      if((delay-=dt)>0) return;
      const near=SKI_STARTS.find(p=>Math.hypot(p.x-focus.x,p.z-focus.z)<500);
      trigger(near||SKI_STARTS[Math.floor(random()*SKI_STARTS.length)]);
      if(!route.length) return;
    }
    const last=route.length-1,head=Math.min(last-1,Math.floor(distance/3));
    const slope=(route[head].y-route[head+1].y)/3;
    speed=clamp(speed+dt*(12*slope-0.011*speed*speed),7,36);
    distance+=speed*dt;
    const fade=smoothstep(0,17,distance)*(1-smoothstep(last*3-9,last*3+56,distance));
    const width=6+Math.min(26,distance*.11);
    mist.mesh.material.opacity=.32*fade;
    slabs.visible=true;
    slabs.material.opacity=fade;
    chips.mesh.material.opacity=.81*fade;
    for(let k=0;k<grains.length;k++) {
      const [l,age,r,phase]=grains[k],cloud=k<440;
      const u=clamp((distance-age*(cloud?74:43)-l*l*width)/3,0,last-.001);
      const j=Math.floor(u),f=u-j,p=route[j],q=route[j+1];
      const offset=l*width*(1+age*.35)+Math.sin(phase+distance*.13)*1.9;
      const x=lerp(p.x,q.x,f)+(q.z-p.z)*offset/3,z=lerp(p.z,q.z,f)-(q.x-p.x)*offset/3;
      const y=getHeight(x,z)+r*(cloud?5+age*13:6)*(.73+.27*Math.sin(phase+distance*.17));
      if(k<slabs.count) {
        const size=.63+2.14*r;
        transform.position.set(x,getHeight(x,z)+size*.4+Math.abs(Math.sin(distance*.11+phase))*size,z);
        transform.rotation.set(.27*distance+phase,phase,distance*.18);
        transform.scale.set(size*1.2,size*.63,size);
        transform.updateMatrix();slabs.setMatrixAt(k,transform.matrix);
      }
      (cloud?mist:chips).data.setXYZ(cloud?k:k-440,x,y,z);
    }
    const done=distance>last*3+56;
    mist.show(done?0:440); chips.show(done?0:880);
    slabs.instanceMatrix.needsUpdate=true;
    if(done) reset();
  }
  return {update,trigger,reset,get route(){return route;}};
}

function createSnowboard(scene,walker) {
  const board=new THREE.Group(), g=new CurvedBuilder();
  const edge=col(0x173e57), top=col(0x17b7c6), bright=col(0xffac37);
  for(let i=-18;i<18;i++) {
    const point=(j,sign,dy=0)=>{
      const t=j/18,k=Math.max(0,Math.abs(t)-.76)/.24;
      return [sign*(.34+.06*t*t)*Math.sqrt(1-k*k),.13+.27*k*k+dy,1.95*t];
    };
    const tint=Math.abs(i+0.5)>14?bright:i===10||i===-11?P.white:top;
    panel(g,point(i,-1),point(i+1,-1),point(i+1,1),point(i,1),tint);
    panel(g,point(i,-1,-.09),point(i,1,-.09),point(i+1,1,-.09),point(i+1,-1,-.09),edge);
    for(const s of [-1,1]) panel(g,point(i,s),point(i+1,s),point(i+1,s,-.09),point(i,s,-.09),edge);
  }
  for(const s of [-1,1]) {
    g.bevel(.64,.1,.48,0,.13,s*.43,edge);
    g.bevel(.26,.27,.42,.04,.15,s*.43,bright);
  }
  board.add(g.mesh(PAINT_MAT));
  const rider=buildPerson(board);
  // 上身围绕髋部取得平衡，两只脚保持在固定器上。
  const chest=new THREE.Group();
  chest.position.y=1.15;
  for(const node of [rider.group.children[0],rider.head,rider.armL.shoulder,rider.armR.shoulder]) {
    node.position.y-=1.15;
    chest.add(node);
  }
  rider.group.add(chest);
  rider.group.rotation.y=Math.PI/2;
  rider.group.position.set(.04,.1,0);
  for(const [arm,leg,side] of [[rider.armL,rider.legL,-1],[rider.armR,rider.legR,1]]) {
    arm.shoulder.rotation.z=side*1.14;
    arm.elbow.rotation.x=-.52;
    leg.hip.position.x=side*.42;
    leg.hip.rotation.x=-.51;
    leg.knee.rotation.x=1.09;
    leg.ankle.rotation.x=-.58;
  }
  if(rider.head) rider.head.rotation.y=-1.12;
  scene.add(board);
  const dust=powderPoints(scene,380,.18,'单板 · 刃边溅雪');
  const spray=Array.from({length:380},()=>({life:0}));
  let cursor=0;
  const wind=new THREE.BufferGeometry(),lines=new THREE.BufferAttribute(new Float32Array(40*6),3);
  wind.setAttribute('position',lines);
  const ribbons=new THREE.LineSegments(wind,new THREE.LineBasicMaterial({color:0xe8faff,transparent:true,depthWrite:false}));
  ribbons.frustumCulled=false; board.add(ribbons);
  const v={pos:new THREE.Vector3(),yaw:0,speed:0,steer:0,camDist:11,camH:5.6,group:board,rider:rider.group};
  const height=getHeight;
  const ok=(x,z)=>snowCover(x,z)>.38 && walker.canStand(x,z);
  v.canStand=ok;
  v.mount=(pos,yaw)=>{
    if(!ok(pos.x,pos.z)) return false;
    v.pos.copy(pos); v.yaw=yaw; v.speed=0; v.steer=0; board.visible=true;
    v.sync(0,0);
    return true;
  };
  v.hide=()=>{
    board.visible=false; dust.show(0);
    for(const p of spray) p.life=0;
  };
  v.hide();
  v.step=(dt,keys)=>{
    const steer=Number(keys.left)-Number(keys.right),p=v.pos;
    v.steer=lerp(v.steer,steer,1-Math.exp(-dt*13));
    v.yaw+=dt*v.steer*(2.8-1.4*smoothstep(0,32*VEHICLE_SPEED,v.speed));
    const u=Math.sin(v.yaw),w=Math.cos(v.yaw);
    const slope=(height(p.x-u,p.z-w)-height(p.x+u,p.z+w))*.5;
    const pull=GRAVITY*slope/Math.hypot(1,slope);
    const brake=keys.brake||keys.down;
    const baseSpeed=v.speed/VEHICLE_SPEED;
    const push=keys.up&&baseSpeed<3?2.4:0;
    // 横板刹车时切向重力减弱，板刃咬雪，可以在陡坡停住。
    const drive=brake?Math.min(0,pull)+Math.max(0,pull)*.35-7:pull+push;
    v.speed=VEHICLE_SPEED*clamp(baseSpeed+dt*(drive-.38-.006*baseSpeed*baseSpeed-.9*Math.abs(v.steer)),0,32);
    const n=Math.max(1,Math.ceil(dt*v.speed/.4)),step=dt*v.speed/(n*Math.hypot(1,slope));
    for(let i=0;i<n;i++) {
      const x=p.x+step*u,z=p.z+step*w;
      if(!ok(x,z)) {
        v.speed=0;
        return snowCover(x,z)>.38;
      }
      p.set(x,height(x,z),z);
    }
    return true;
  };
  v.sync=(dt,t)=>{
    if(!board.visible) return;
    const {pos:p,yaw:a,speed}=v,u=Math.sin(a),w=Math.cos(a),fast=Math.min(1,speed/20);
    const pitch=Math.atan((height(p.x-u,p.z-w)-height(p.x+u,p.z+w))*.5);
    const bank=Math.atan((height(p.x+w,p.z-u)-height(p.x-w,p.z+u))*.5*Math.cos(pitch));
    board.position.copy(p);
    board.rotation.set(pitch,a,bank-.14*v.steer*fast,'YXZ');
    chest.rotation.z=-pitch*.72+.08*fast;
    chest.rotation.x=-bank*.65+v.steer*.3*fast;
    if(rider.skirt?.mesh.parent) rider.skirt.fit();
    ribbons.visible=speed>5;
    ribbons.material.opacity=.32*fast;
    for(let j=0;j<40;j++) {
      const z=7-((t*(6+speed)+j*1.953)%15),x=(j%2?1:-1)*(1.3+(j*.732%2.5)),y=.45+(j*1.419%3.1);
      lines.setXYZ(j*2,x,y,z);
      lines.setXYZ(j*2+1,x+.033*WIND.vector.value.x,y+.11,z-2.4*fast);
    }
    lines.needsUpdate=true;
    if(speed>1) for(let j=0;j<dt*speed*(15+19*Math.abs(v.steer));j++) {
      const s=Math.random()>.5?1:-1,l=s*(.3+Math.random()*2.5);
      const x=p.x-u*.71+w*.34*s,z=p.z-w*.71-u*.34*s;
      Object.assign(spray[cursor++%spray.length],{x,y:height(x,z)+.12,z,
        vx:w*l-u*speed*.16+WIND.vector.value.x*.32,vz:-u*l-w*speed*.16+WIND.vector.value.y*.32,
        vy:1+Math.random()*4*fast,life:.19+Math.random()*.5});
    }
    let n=0;
    for(const q of spray) if(q.life>0) {
      q.life-=dt; q.x+=q.vx*dt; q.z+=q.vz*dt; q.vy-=dt*12; q.y+=dt*q.vy;
      if(q.y<height(q.x,q.z)) q.life=0;
      else dust.data.setXYZ(n++,q.x,q.y,q.z);
    }
    dust.show(n);
  };
  return v;
}
