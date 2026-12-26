/* 镜湖发射场。动画使用米、秒和相对质量，离塔后逐渐加快演示时间。 */
'use strict';

function createLaunchSequence(scene,s,{vehicle,bells,arms,clamps,jib}) {
  const origin=vehicle.position.clone(),focus=new THREE.Vector3(s.x,s.h+55,s.z);
  const exhaust=launchExhaust(scene,origin,bells);
  const velocity=new THREE.Vector3();
  const ignition=4.6, release=7.2;
  const swing=i=>.15+(8-i)*.29;
  let elapsed=0, mass=1, active=false, frameTime=0, pitch=0;
  function pose() {
    jib.rotation.y=1.62*smoothstep(0,4.2,elapsed);
    arms.forEach(({mesh},i)=>{
      const begin=swing(i);
      mesh.rotation.y=Math.PI/2*smoothstep(begin,begin+2.28,elapsed);
    });
    for(const {mesh,side} of clamps)
      mesh.rotation.z=-side*1.42*smoothstep(release-.22,release+.33,elapsed);
  }
  function reset() {
    elapsed=frameTime=pitch=0;
    active=false;
    mass=1;
    velocity.set(0,0,0);
    vehicle.position.copy(origin);
    vehicle.rotation.set(0,0,0);
    vehicle.visible=true;
    pose();
    exhaust.reset();
  }
  function tick(dt) {
    elapsed+=dt;
    const height=vehicle.position.y-origin.y;
    // 摆臂脱开时，短促的白汽从箭侧接口喷出，随后由风场带走。
    for(const i of [1,4,6]) {
      const age=elapsed-swing(i);
      if(age>.35 && age<1.18) {
        const {mesh,span}=arms[i];
        exhaust.vent(mesh.position.x+span,mesh.position.y+.75,mesh.position.z);
      }
    }
    // 净推力随燃料消耗增大。先垂直清塔，再逐渐向东压低飞行方向。
    const step=dt*(1+3.5*smoothstep(12,25,elapsed));
    if(elapsed>release) {
      pitch=.28*smoothstep(155,3700,height);
      mass=Math.max(.45,mass-.0044*step);
      const thrust=12.1/mass;
      const drag=.000011*Math.exp(-height/8500)*velocity.length()/mass;
      velocity.multiplyScalar(Math.exp(-drag*step));
      velocity.x+=Math.sin(pitch)*thrust*step;
      velocity.y+=(Math.cos(pitch)*thrust-9.81)*step;
      vehicle.position.addScaledVector(velocity,step);
      vehicle.rotation.z=-pitch;
    }
    exhaust.step(dt,elapsed-ignition,vehicle.position,height,pitch);
    // 离开近景后由发动机光点接续，最后隐入天空。保留空发射台直到下一次 H。
    vehicle.visible=height<4600;
    if(height>11900) {
      active=false;
      exhaust.reset();
    }
  }
  function update(dt,night=0) {
    if(!active) return;
    frameTime+=dt;
    while(frameTime>=1/60 && active) {
      tick(1/60);
      frameTime-=1/60;
    }
    pose();
    if(active) exhaust.draw(night);
  }
  // 动态部件只参与空中净空检查，不能把已收回的廊桥烘焙进静态障碍物。
  function top(x,z,r) {
    if(Math.abs(x-s.x)>34+r || Math.abs(z-s.z)>30+r) return -Infinity;
    let y=-Infinity;
    function bar(mesh,lo,hi,half,h) {
      const u=x-mesh.position.x,v=z-mesh.position.z;
      const c=Math.cos(mesh.rotation.y),sn=Math.sin(mesh.rotation.y);
      const along=u*c-v*sn;
      if(along>=lo-r && along<=hi+r && Math.abs(u*sn+v*c)<=half+r)
        y=Math.max(y,mesh.position.y+h);
    }
    bar(jib,-8,23,1.71,2.46);
    for(const {mesh,span} of arms) bar(mesh,0,span,1.65,2.65);
    const p=vehicle.position;
    if(vehicle.visible && p.y<origin.y+125) {
      const d=Math.hypot(x-p.x,z-p.z)-r;
      if(d<=5.2) y=Math.max(y,p.y+(d<1?110.85:d<3.4?100:71));
    }
    return y;
  }
  // 两个固定机位先交代塔架和发动机。离地后从湖岸仰拍，保留透视缩小。
  function watch(camera) {
    const t=elapsed,p=vehicle.position,h=p.y-origin.y;
    const k=Math.tan(Math.PI/8)/Math.tan(camera.fov*Math.PI/360);
    const reach=k*Math.max(1,.83/camera.aspect);
    const eye=camera.position;
    if(t<4.45) {
      eye.set(s.x+reach*(96-9*t),s.h+68,s.z+reach*181);
      camera.lookAt(s.x,s.h+67,s.z);
    } else if(t<9.6) {
      eye.set(origin.x+reach*27,s.h+16+1.35*(t-4.45),s.z+reach*37);
      camera.lookAt(origin.x,s.h+9+h*.84,s.z);
    } else {
      const lift=smoothstep(0,240,h);
      eye.set(origin.x+reach*(60+92*lift),s.h+24+lift*60,s.z+reach*(164+130*lift));
      camera.lookAt(p.x+Math.sin(pitch)*45-6*(1-lift),p.y+52-28*lift,p.z);
    }
  }
  return {
    focus,top,update,watch,reset,vehicle,arms,jib,clamps,exhaust,
    get active(){return active;},
    get elapsed(){return elapsed;},
    get phase(){
      return !active?(elapsed?'已升空':'待发'):elapsed<ignition?'塔臂撤离':
        elapsed<release?'发动机点火':vehicle.position.y-origin.y<135?'火箭起飞':'持续爬升';
    },
    trigger(){
      if(active) return false;
      reset();
      active=true;
      return true;
    }
  };
}

// 五个独立喷口。噪声跟随热气向下输运，近喷口亮白，外缘逐渐夹带冷空气。
function launchExhaust(scene,origin,bells) {
  const group=new THREE.Group();
  group.name='镜湖 · 发动机尾焰';
  scene.add(group);
  const light=new THREE.PointLight(0xff7826,0,57,1.7);
  scene.add(light);
  // 扰动纹理只生成一次，贴图边缘首尾相接，喷流和烟雾共用。
  const pixels=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++) {
    const u=(i%128)/128,v=Math.floor(i/128)/128;
    for(let k=0;k<3;k++) {
      const f=8<<k,x=u*f+31*k,y=v*f;
      pixels[i*4+k]=255*lerp(lerp(vnoise(x,y),vnoise(x-f,y),u),
        lerp(vnoise(x,y-f),vnoise(x-f,y-f),u),v);
    }
    pixels[i*4+3]=255;
  }
  const noise=new THREE.DataTexture(pixels,128,128);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.magFilter=noise.minFilter=THREE.LinearFilter;
  noise.needsUpdate=true;
  const clock={value:0},turbulence={value:noise};
  const cone=new THREE.CylinderGeometry(1,1,1,28,28,true).translate(0,-.5,0);
  const disk=new THREE.CircleGeometry(1.64,32);
  const throats=[];
  const jets=bells.map(([x,z],i)=>{
    const mat=new THREE.ShaderMaterial({
      uniforms:{clock,turbulence,phase:{value:i*.37},heat:{value:0}},
      transparent:true,depthWrite:false,side:THREE.FrontSide,
      vertexShader:`
        uniform float clock,phase;
        varying vec2 flow;
        varying float edge;
        void main() {
          float f=-position.y;
          flow=vec2(uv.x,f);
          float wave=sin(f*39.-clock*17.+phase)+.5*sin(f*67.-clock*26.);
          float width=(1.58+3.6*f+.18*wave)*(.98-.80*smoothstep(.42,1.,f));
          vec3 p=vec3(position.x*width+.46*f*wave,position.y,position.z*width);
          vec3 toEye=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
          edge=abs(dot(normalize(mat3(modelMatrix)*normal),toEye));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform sampler2D turbulence;
        uniform float clock,phase,heat;
        varying vec2 flow;
        varying float edge;
        void main(){
          vec2 uv=flow*vec2(.5,1.85)+vec2(phase,-clock*2.3);
          vec3 n=texture2D(turbulence,uv).rgb;
          float f=flow.y+.45*(dot(n,vec3(.55,.3,.15))-.5)+.19*(1.-edge);
          float hot=1.-smoothstep(.12,.96,f);
          vec3 color=mix(vec3(1.,.095,.005),vec3(1.,.69,.09),hot);
          color=mix(color,vec3(1.,.99,.82),1.-smoothstep(.08,.48,f));
          gl_FragColor=vec4(color,heat*smoothstep(.0,.58,edge+.13)*(1.-smoothstep(.42,1.,f)));
          #include <encodings_fragment>
        }`
    });
    const jet=new THREE.Mesh(cone,mat);
    jet.position.set(x,.03,z);
    jet.renderOrder=2;
    group.add(jet);
    const throat=new THREE.Mesh(disk,new THREE.MeshBasicMaterial({
      color:0xfff3bd,transparent:true,depthWrite:false,fog:false
    }));
    throat.rotation.x=Math.PI/2;
    throat.position.set(x,0,z);
    group.add(throat);
    throats.push(throat);
    return jet;
  });

  // 地面蒸汽和高空尾迹均在世界坐标内运动。只更新存活颗粒，合批绘制软边烟团。
  const cap=460,random=mulberry32(3901),clouds=[];
  const geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2,2));
  const data=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);
  const tint=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('centerSize',data);
  geometry.setAttribute('smoke',tint);
  const fog=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{turbulence,clock,day:{value:1}},
    vertexShader:`
      attribute vec4 centerSize,smoke;
      varying vec2 disk;
      varying vec4 shade;
      void main(){
        disk=position.xy;
        shade=smoke;
        vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
        p.xy+=disk*centerSize.w;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D turbulence;
      uniform float clock,day;
      varying vec2 disk;
      varying vec4 shade;
      void main(){
        float r=dot(disk,disk);
        if(r>1.) discard;
        vec3 n=texture2D(turbulence,disk*.24+vec2(shade.z,shade.z-clock*.056)).rgb;
        float eddy=dot(n-.5,vec3(.72,.37,.21));
        float alpha=(1.-smoothstep(.02,1.,r+eddy))*shade.x;
        vec3 c=mix(vec3(.29,.27,.25),vec3(.92,.95,1.),shade.y);
        c*=day*(.78+.22*disk.y+.43*eddy);
        gl_FragColor=vec4(mix(c,vec3(1.,.29,.036),shade.w),alpha);
        #include <encodings_fragment>
      }`
  }));
  fog.name='镜湖 · 导流蒸汽与尾迹';
  fog.frustumCulled=false;
  fog.renderOrder=1;
  scene.add(fog);
  // 从下方仰视也能看到发动机发光，远处只保留一个随距离衰减的亮点。
  const glow=new IslandPoints(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]),
    new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{power:{value:0}},
      vertexShader:`
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(15200./max(1.,-p.z),6.,170.);
        }`,
      fragmentShader:`
        uniform float power;
        void main() {
          float r=length(gl_PointCoord-vec2(.5))*2.;
          float core=1.-smoothstep(.14,.47,r);
          gl_FragColor=vec4(mix(vec3(1.,.34,.03),vec3(1.,1.,.91),core),power*(core+.45*exp(-3.9*r)));
          #include <encodings_fragment>
        }`
    }));
  glow.name='镜湖 · 远空光点';
  glow.renderOrder=3;
  scene.add(glow);
  let plume=0,steam=0;
  function reset(){
    clouds.length=0;
    steam=plume=light.intensity=0;
    glow.visible=fog.visible=group.visible=false;
    geometry.instanceCount=0;
  }
  reset();
  function spawn(x,y,z,vx,vy,vz,size,life,kind) {
    if(clouds.length>=cap) return;
    clouds.push({x,y,z,vx,vy,vz,size,life,kind,age:0,seed:random()});
  }
  function vent(x,y,z) {
    spawn(x,y,z,-7-random()*6,-2-random()*4,random()*5-2.5,
      .46+random()*.34,1.1+random()*.8,'vent');
  }
  function step(dt,t,p,height,tilt){
    clock.value=t;
    const wind=WIND.vector.value;
    for(let i=clouds.length-1;i>=0;i--){
      const c=clouds[i];
      c.age+=dt;
      if(c.age>=c.life){clouds[i]=clouds[clouds.length-1];clouds.pop();continue;}
      const ground=c.kind==='ground';
      const mix=1-Math.exp(-dt*(ground?1.14:1.75));
      c.vx+=mix*(wind.x-c.vx);
      c.vz+=mix*(wind.y-c.vz);
      c.vy+=mix*((ground?5:1.8)-c.vy);
      c.x+=c.vx*dt;
      c.y+=c.vy*dt;
      c.z+=c.vz*dt;
    }
    if(t<=0) return;
    group.position.copy(p);
    group.rotation.z=-tilt;
    const far=1-smoothstep(2400,4400,height);
    group.visible=far>0;
    let thrust=0;
    for(let i=0;i<jets.length;i++){
      const jet=jets[i],power=smoothstep(0,1.53,t-(i===0 ? 0 : i<=2 ? .28 : .55));
      thrust+=power/jets.length;
      jet.visible=power>0;
      throats[i].material.opacity=power*far;
      jet.material.uniforms.heat.value=power*far;
      const length=(39+2.4*Math.sin(34*t+i)+2*Math.sin(51*t-i))*power;
      const width=(.37+.63*power)*(1+.46*smoothstep(100,2100,height));
      jet.scale.set(width,Math.min(length,height+7.79),width);
    }
    light.position.copy(p);
    light.position.y-=3.7;
    light.intensity=thrust*(4.4+.45*Math.sin(t*37)+.23*Math.sin(t*54))*far;
    glow.position.copy(p);
    glow.position.y-=Math.min(14,3+height*.18);
    glow.visible=true;
    glow.material.uniforms.power.value=thrust*(.24+.76*smoothstep(80,700,height))*(1-smoothstep(9200,11800,height));
    // 地面冲击沿槽口向两侧导流。离台越高，冲击越弱，烟团惯性外冲后上浮。
    steam+=dt*thrust*38*(1-smoothstep(12,66,height));
    while(steam>=1){
      steam--;
      for(const sign of [-1,1]) {
        const vx=(random()-.5)*15;
        spawn(origin.x+vx*.44,origin.y-6.25,origin.z+sign*(11+random()*4),
          vx,random()*3,sign*(19+random()*21),2.5+random()*2,3.6+random()*2.7,'ground');
      }
    }
    plume+=dt*thrust*lerp(32,58,smoothstep(300,1800,height))*smoothstep(12,45,height)*far;
    while(plume>=1){
      plume--;
      const spread=1+height*.004;
      spawn(p.x-Math.sin(tilt)*24+(random()-.5)*6,p.y-24,p.z+(random()-.5)*6,
        random()*6-3,-28-random()*16,random()*6-3,3.2+spread,1.8+random()*1.1,'trail');
    }
  }
  function draw(night) {
    fog.material.uniforms.day.value=1-.81*night;
    for(let i=0;i<clouds.length;i++){
      const c=clouds[i],f=c.age/c.life;
      const radius=c.size*(.61+2.9*Math.sqrt(f));
      data.setXYZW(i,c.x,c.y,c.z,radius);
      const venting=c.kind==='vent',ground=c.kind==='ground';
      const opacity=(ground ? .66 : venting ? .22 : .31)*smoothstep(0,ground ? .075 : .014,f)*(1-smoothstep(.4,1,f));
      const heat=venting ? 0 : (ground ? .75 : .97)*(1-smoothstep(0,.21,f));
      tint.setXYZW(i,opacity,venting ? 1 : .28+c.seed*.61,c.seed,heat);
    }
    data.needsUpdate=tint.needsUpdate=true;
    geometry.instanceCount=clouds.length;
    fog.visible=clouds.length>0;
  }
  return {jets,fog,glow,step,draw,reset,vent};
}
