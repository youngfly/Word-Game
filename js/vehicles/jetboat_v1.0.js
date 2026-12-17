/* 单人喷水推进快艇，局部 +Z 朝艇首，Y=0 为静水线。 */
'use strict';

const JET_DIMS=vehicleDynamics({HW:1.32,HL:3.22,draft:.62,stride:.55,maxF:19,maxBoost:29,maxR:3,
  acc:5.4,brake:4.6,reverse:2.3,drag:.75,resistance:.003,radius:5,turn:2.2,response:12,camDist:13,camH:5.9});

function buildJetboatModel(scene) {
  const group=new THREE.Group(), b=new GeoBuilder();
  group.name='摩托快艇';
  group.rotation.order='YXZ';
  const ink=col(0x12283c), rubber=col(0x19202b), foam=col(0xf8faf4), sea=col(0x00b8c2);
  const blue=col(0x007c93), orange=col(0xff6824), gold=col(0xffc436), silver=col(0xbcd6dc);
  // 由艉至艏的横剖面，折角船底、挡浪棱、橡胶护舷和上扬的前甲板。
  const stations=[[-2.86,.91,.37],[-2.52,1.12,.4],[-1.86,1.23,.42],[-.55,1.29,.47],
    [.55,1.28,.59],[1.28,1.18,.77],[1.96,.97,.86],[2.54,.65,.91],[2.96,.3,.92],[3.16,.025,.89]];
  function section([z,w,h],side) {
    const x=side*w;
    const lift=smoothstep(1.25,3.16,z);
    return [[0,h-1.01+.75*lift,z],[x*.73,h-.69+.45*lift,z],[x*.96,h-.32+.09*lift,z],[x,h-.19,z],[x,h-.085,z],
      [x*.94,h,z],[x*.68,h+.015,z],[0,h+.018,z]];
  }
  const bands=[ink,blue,sea,rubber,foam,sea,ink];
  for(const side of [-1,1]) {
    const rows=stations.map(row=>section(row,side));
    for(let j=1;j<rows.length;j++) {
      const a=rows[j-1],d=rows[j];
      for(let k=0;k<bands.length;k++)
        panel(b,a[k],a[k+1],d[k+1],d[k],k===2 && j<4 ? orange : bands[k]);
      beam(b,a[4],d[4],.055,foam);
      if(j<7) beam(b,a[1],d[1],.055,ink);
    }
    for(const row of [rows[0],rows[rows.length-1]]) {
      for(let i=1;i<row.length-1;i++) b.tri(row[0],row[i],row[i+1],ink);
    }
    // 脚踏、防滑筋、进气口及双色侧板。
    b.bevel(.53,.09,2.36,side*.76,.413,-.7,rubber);
    for(let i=0;i<12;i++) b.box(.39,.035,.043,side*.76,.494,-1.74+i*.18,blue);
    beam(b,[side*.51,.54,-1.81],[side*.58,.94,.76],.12,orange,.22);
    beam(b,[side*.52,.86,-1.85],[side*.42,1.18,.55],.13,sea,.27);
    for(let j=0;j<5;j++) beam(b,[side*.75,.76,.88+j*.14],[side*.59,1.06,1+j*.14],.066,ink);
    beam(b,[side*.79,.91,1.34],[side*.19,1.11,2.58],.095,orange);
    beam(b,[side*.59,1.06,1.82],[side*.21,1.1,2.27],.09,foam);
    beam(b,[side*.47,1.06,-1.85],[side*.42,1.17,-2.34],.085,silver);
    b.bevel(.39,.105,.08,side*.65,.285,-2.875,col(0xff3823));
  }
  // 双色马鞍座、艉部拉手及下水踏板。
  b.bevel(1.04,.58,2.74,0,.42,-.68,sea);
  b.bevel(.96,.26,2.33,0,.91,-.82,orange);
  b.bevel(.88,.23,2.22,0,1.01,-.84,rubber);
  b.bevel(.91,.25,.84,0,1.16,-1.51,ink);
  for(let i=0;i<6;i++) b.box(.69,.022,.026,0,1.402,-1.73+i*.085,blue);
  b.bevel(.99,.14,.16,0,1.1,-2.34,ink);
  b.bevel(1.72,.11,.58,0,.39,-2.49,rubber);
  for(let i=-4;i<=4;i++) b.box(.055,.031,.41,i*.165,.49,-2.5,blue);
  // 导流罩、仪表、把手、后视镜。
  b.ball(1,0,.69,1.34,sea,.8,.6,1.38,2);
  b.ball(1,0,1.02,1.13,foam,.64,.42,1.05,2);
  b.ball(1,0,1.23,1.05,ink,.53,.36,.77,2);
  beam(b,[0,1.05,1.01],[0,1.84,.62],.23,ink);
  b.bevel(.51,.32,.19,0,1.5,.68,rubber);
  b.box(.38,.16,.035,0,1.59,.576,col(0x68e8eb));
  for(const side of [-1,1]) {
    beam(b,[0,1.81,.63],[side*.53,1.85,.57],.088,silver);
    beam(b,[side*.37,1.85,.57],[side*.75,1.85,.54],.13,rubber);
    b.ball(.079,side*.75,1.85,.54,gold);
    beam(b,[side*.43,1.44,1.09],[side*.82,1.68,1.02],.06,ink);
    b.ball(.21,side*.84,1.68,1.02,ink,1,.62,.51);
    b.ball(.18,side*.84,1.68,.973,silver,1,.57,.34);
  }
  // 喷泵尾喷口及两侧的整流片。
  for(const side of [-1,1]) b.box(.095,.4,.4,side*.48,-.34,-2.88,ink);
  b.add(new THREE.CylinderGeometry(.31,.39,.42,18),rubber,b.xf(0,-.09,-2.95,0,-Math.PI/2));
  b.add(new THREE.TorusGeometry(.3,.05,7,24),silver,b.xf(0,-.09,-3.16));
  group.add(b.mesh(MAT));
  const glass=new THREE.Mesh(new THREE.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2),
    new THREE.MeshPhongMaterial({color:0x307a90,transparent:true,opacity:.66,side:THREE.DoubleSide}));
  glass.scale.set(.54,.46,.45);
  glass.position.set(0,1.38,1.23);
  glass.rotation.x=-.35;
  group.add(glass);
  const rider=buildRider(group,'jetboat');
  scene.add(group);
  return {group,rider};
}

// 海浪与海面着色器同相，湖面与河道按当地水位行驶。
function jetSurface(x,z,t) {
  const level=waterLevelAt(x,z);
  if(level!==SEA) return level;
  // 在当前海面三角形内插值，避免艇身和尾迹在浪峰穿过水面。
  const cell=SEA_SPAN/SEA_SEGMENTS, i=Math.floor(x/cell), j=Math.floor(z/cell);
  const u=x/cell-i,v=z/cell-j;
  const a=jetWave((i+1)*cell,j*cell,t),b=jetWave(i*cell,(j+1)*cell,t);
  if(u+v<=1) return a*u+b*v+jetWave(i*cell,j*cell,t)*(1-u-v);
  return a*(1-v)+b*(1-u)+jetWave((i+1)*cell,(j+1)*cell,t)*(u+v-1);
}
function jetWave(x,z,t) {
  const wave=Math.sin(x*.045+z*.013-t*1.25)*.34+Math.sin(z*.06-x*.02-t*1.05)*.24+
    Math.sin((x+z)*.028-t*.7)*.51;
  return wave*(.1+.9*smoothstep(60,170,riverDist(x,z)))*
    (1-smoothstep(4600,5480,Math.max(Math.abs(x),Math.abs(z))));
}

function jetWake(scene) {
  const rng=mulberry32(3856),drops=Array.from({length:900},()=>({life:0}));
  // 飞沫沿抛物线落水，泡沫在水面横向扩散。边缘以细碎的透明泡孔过渡。
  const pixels=new Uint8Array(64*64*4).fill(255);
  for(let i=0;i<64*64;i++) {
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    pixels[i*4+3]=255*(1-smoothstep(.12,1,r))*(.22+.78*rng());
  }
  const texture=new THREE.DataTexture(pixels,64,64);
  texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  function batch(name,geometry,options) {
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({
      transparent:true,depthWrite:false,...options
    }),drops.length);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0; mesh.renderOrder=3;
    scene.add(mesh);
    return mesh;
  }
  const splash=batch('摩托快艇 · 飞沫',new THREE.IcosahedronGeometry(1,0),{color:0xd4faff,opacity:.7});
  const foam=batch('摩托快艇 · 尾浪',new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),
    {color:0xc7faff,map:texture,opacity:.74});
  const dummy=new THREE.Object3D(),last=new THREE.Vector3();
  let cursor=0,carry=0;
  return (s,dt,t)=>{
    const speed=Math.abs(s.speed),power=clamp(speed/JET_DIMS.maxBoost,0,1);
    const u=Math.sin(s.yaw),v=Math.cos(s.yaw),sign=Math.sign(s.speed);
    // 在上帧和当前帧之间按路程采样，转弯后旧尾迹仍留在水中。
    if(last.distanceTo(s.pos)>Math.max(4,speed*dt+3)) {
      last.copy(s.pos);
      for(const p of drops) p.life=0;
    }
    if(speed<1 && !foam.count && !splash.count) {last.copy(s.pos);return;}
    carry+=Math.max(0,speed-1)*dt*14;
    const n=Math.floor(carry);
    carry-=n;
    for(let i=0;i<n;i++) {
      const p=drops[cursor++%drops.length],side=rng()<.5?-1:1;
      const spray=rng()<.48, out=side*(spray?1.04:.12+rng()*.75);
      const back=sign*(spray?rng()*2:2.95), f=(i+rng())/n;
      const lateral=side*(1.6+rng()*2.8)*power*(1+.57*side*s.steer);
      const thrust=sign*(spray?1:4+rng()*3)*power;
      p.x=lerp(last.x,s.pos.x,f)+v*out-u*back;
      p.z=lerp(last.z,s.pos.z,f)-u*out-v*back;
      p.y=jetSurface(p.x,p.z,t)+.12;
      p.vx=v*lateral-u*thrust; p.vz=-u*lateral-v*thrust;
      p.vy=spray?(2+rng()*5)*power:0;
      p.life=p.duration=spray ? .72 : 1.75;
      p.radius=(.15+rng()*.25)*(.5+power*.65);
      p.yaw=s.yaw;
      p.spray=spray;
    }
    last.copy(s.pos);
    splash.count=foam.count=0;
    for(const p of drops) {
      p.life-=dt;
      if(p.life<=0) continue;
      p.x+=p.vx*dt; p.z+=p.vz*dt;
      const surface=jetSurface(p.x,p.z,t);
      if(p.spray) {
        p.vy-=14*dt;
        p.y+=p.vy*dt;
        if(p.y<=surface) {p.life=0;continue;}
      } else {
        if(getHeight(p.x,p.z)>surface) {p.life=0;continue;}
        p.y=surface+.055;
      }
      const r=p.radius*Math.max(0,p.life/p.duration);
      dummy.position.set(p.x,p.y,p.z);
      dummy.rotation.y=p.yaw;
      if(p.spray) dummy.scale.set(r*.23,r*.31,r*.23);
      else dummy.scale.set(r*3.9,1,r*6.8);
      dummy.updateMatrix();
      const mesh=p.spray?splash:foam;
      mesh.setMatrixAt(mesh.count++,dummy.matrix);
    }
    for(const mesh of [splash,foam]) {
      mesh.visible=mesh.count>0;
      if(mesh.visible) mesh.instanceMatrix.needsUpdate=true;
    }
  };
}

function createJetboat(scene,grid,start,blockers=[]) {
  const model=buildJetboatModel(scene), wake=jetWake(scene);
  const {group,rider}=model;
  model.animate=(s,dt,t)=>{
    const p=s.pos, power=clamp(s.speed/JET_DIMS.maxBoost,0,1);
    const lean=s.steer*power;
    group.position.set(p.x,jetSurface(p.x,p.z,t)+.12*power,p.z);
    group.rotation.set(-.055*power+.015*Math.sin(t*3),s.yaw,.022*Math.sin(t*1.7)-lean*.21);
    rider.rotation.z=-lean*.13;
    wake(s,dt,t);
  };
  const jet=createWatercraft(grid,start,JET_DIMS,model,blockers);
  jet.rider=rider;
  return jet;
}
