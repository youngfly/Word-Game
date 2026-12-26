/* 云端漫游 · 沙地、风积纹与局地扬沙 */

// R 是细粒，GB 供其他地表、扬尘共用，A 单独存沙脊高度。
function sandTexture() {
  const size=256, data=new Uint8Array(size*size*4), rng=mulberry32(8723);
  const field=Float32Array.from({length:size*size},()=>rng());
  function noise(x,z,n) {
    const u=x*n/size, v=z*n/size, i=Math.floor(u), j=Math.floor(v);
    const a=smoothstep(0,1,u-i), b=smoothstep(0,1,v-j);
    const row=j*size, next=((j+1)%n)*size, k=(i+1)%n;
    return lerp(lerp(field[row+i],field[row+k],a),lerp(field[next+i],field[next+k],a),b);
  }
  // 整周期、方向相近的波列在相消处自然分叉。保留振幅低谷，在下风侧形成窄陡坡。
  function ripple(x,z) {
    const a=15*x+z,b=13*x-2*z+1.4,c=17*x-3*z+4.3,d=14*x+4*z+2.9;
    const re=Math.cos(a)+.83*Math.cos(b)+.62*Math.cos(c)+.45*Math.cos(d);
    const im=Math.sin(a)+.83*Math.sin(b)+.62*Math.sin(c)+.45*Math.sin(d);
    const norm=1/Math.sqrt(.36+re*re+im*im),u=re*norm,v=im*norm;
    return clamp(.49+.425*(u+.14*(u*u-v*v)-.4*u*v),0,1);
  }
  for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
    const i=4*(z*size+x);
    let f=0, w=0;
    for(let n=8,a=1;n<=128;n*=2,a*=0.58) { f+=noise(x,z,n)*a; w+=a; }
    data[i]=rng()*255;
    data[i+1]=255*f/w;
    data[i+2]=255*noise(x,z,8);
    data[i+3]=255*ripple(x*2*Math.PI/size,z*2*Math.PI/size);
  }
  const tex=new THREE.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// 只在脚下维护一张局部压痕图。红色是压实深度，绿色是鞋边挤起的沙。
function sandTracks(){
  const size=512,span=24,scale=size/span;
  const data=new Uint8Array(size*size*4),map=new THREE.DataTexture(data,size,size);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const bounds=new THREE.Vector3(0,0,1/span),prints=[],ankle=new THREE.Vector3();
  let phase,elapsed=0,dirty=false;
  function stamp(p){
    const cx=(p.x-bounds.x)*scale,cy=(p.z-bounds.y)*scale;
    const age=smoothstep(1,55,p.age),fade=1-age;
    for(let j=Math.max(0,Math.floor(cy)-9);j<=Math.min(size-1,cy+9);j++){
      for(let i=Math.max(0,Math.floor(cx)-9);i<=Math.min(size-1,cx+9);i++){
        const dx=(i+.5-cx)/scale,dz=(j+.5-cy)/scale;
        const u=(dx*p.c-dz*p.s)*p.side,v=dx*p.s+dz*p.c;
        const toe=Math.hypot((u+.01)/.19,(v-.105)/.197);
        const heel=Math.hypot((u-.014)/.152,(v+.174)/.121);
        const d=Math.min(toe,heel,Math.hypot((u-.05)/.084,(v+.058)/.134));
        if(d>1.38) continue;
        // 纹路间距大于两像素，积沙先抹平细纹与鞋边、再填满压痕。
        const tread=.88+.12*fade*Math.cos(51*(v+.44*Math.abs(u)));
        const k=4*(j*size+i);
        data[k]=Math.max(data[k],255*fade*tread*(1-smoothstep(.72-.36*age,1.06,d)));
        data[k+1]=Math.max(data[k+1],215*fade*fade*(1-smoothstep(.02,.28,Math.abs(d-1.1))));
      }
    }
  }
  function update(dt,w,walking){
    const wind=WIND.vector.value.length();
    const erosion=dt*(1+.09*wind*wind+2*WIND.rain.value);
    for(const p of prints) p.age+=erosion;
    while(prints.length && prints[0].age>=55){prints.shift();dirty=true;}
    // 步态相位越过半周期时，前脚从摆动转入支撑。倒走时交换左右脚。
    const current=walking?Math.floor(w.phase/Math.PI):undefined;
    if(walking && phase!==undefined && current!==phase && Math.abs(w.speed)>.12){
      const side=current%2===0?1:-1;
      const model=figureModels.get(w.group);
      (side>0?model.legR:model.legL).ankle.getWorldPosition(ankle);
      const c=Math.cos(w.yaw),s=Math.sin(w.yaw),x=ankle.x+.062*s,z=ankle.z+.062*c;
      const h=getHeight(x,z);
      if(sandCover(x,z,h)>.48 && Math.abs(w.pos.y-getHeight(w.pos.x,w.pos.z))<.12 &&
          !nearRoad(x,z,5) && simbelSkirt(x,z)<.1){
        prints.push({x,z,c,s,side,age:0});
        if(prints.length>96) prints.shift();
        dirty=true;
      }
    }
    phase=current;
    elapsed+=erosion;
    if(!dirty && (!prints.length || elapsed<1)) return;
    dirty=false;
    elapsed=0;
    data.fill(0);
    // 纹理跟随玩家时仅按整像素平移，旧脚印保持在同一块沙地上。
    bounds.set(Math.round(w.pos.x*scale)/scale-span/2,Math.round(w.pos.z*scale)/scale-span/2,1/span);
    for(const p of prints) if(Math.abs(p.x-w.pos.x)<13 && Math.abs(p.z-w.pos.z)<13) stamp(p);
    map.needsUpdate=true;
  }
  return {map,bounds,update};
}

const SAND={
  tracks:sandTracks(), migration:{value:new THREE.Vector2()},
  noise:{value:sandTexture()}, drift:{value:new THREE.Vector2()}, lift:{value:0},
  haze:0, color:new THREE.Color()
};

function sandCover(x,z,h) {
  const mask=desertMask(x,z);
  return mask && mask*smoothstep(0.5,6,h-waterLevelAt(x,z));
}

function shadeSand(shader) {
  Object.assign(shader.uniforms,{sandMotion:SAND.migration,soleMap:{value:SAND.tracks.map},soleArea:{value:SAND.tracks.bounds}});
  Object.assign(shader.uniforms,{sandMap:SAND.noise,sandDrift:SAND.drift,sandLift:SAND.lift});
  shader.vertexShader='attribute float sand; varying float vSand;\n'+
    shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vSand = sand;`);
  shader.fragmentShader=`uniform sampler2D sandMap;
    uniform vec2 sandDrift;
    uniform vec2 sandMotion;
    uniform sampler2D soleMap;
    uniform vec3 soleArea;
    uniform float sandLift;
    varying float vSand;
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 pSand = vRock.xz;
    float footprint = length(fwidth(pSand));
    float sandRelief=0.;
    if (vSand > 0.001 && footprint < 2.0) {
      // 沙脊随风缓慢迁移，长波形变受固定地形影响，短波形变顺风偏转。
      vec2 q = mat2(0.8,-0.6,0.6,0.8)*pSand;
      vec3 patchNoise = texture2D(sandMap,q*0.009).rgb;
      float bend = texture2D(sandMap,q*vec2(.019,.034)).b-.5;
      vec2 drift=mat2(.8,-.6,.6,.8)*sandMotion*smoothstep(5.,10.,vRock.y);
      vec2 mobile=q-drift;
      float curl=texture2D(sandMap,(q-1.63*drift)*vec2(.054,.071)).b-.5;
      vec2 bedUV=mobile+vec2(1.42*(patchNoise.b-.5)+.61*bend+.105*curl,1.2*bend);
      // 宽脊间距约一米，细脊约四十厘米，沿坡向远望时分两档淡出。
      float fine=1.-smoothstep(.056,.21,footprint);
      float medium=1.-smoothstep(.15,.48,footprint);
      float strength=.52+.48*smoothstep(.12,.81,patchNoise.b+.48*curl);
      float ridge=texture2D(sandMap,bedUV*vec2(.166,.128)).a-.49;
      float broad=texture2D(sandMap,(bedUV+.54*drift)*vec2(.069,.048)+vec2(.32,.11)).a-.49;
      // 细粒和小片砾砂保持在世界坐标上，随 mipmap 淡出以免远处闪烁。
      float grain = texture2D(sandMap,pSand*.72).r-.5;
      float grit = texture2D(sandMap,q*.253).r-.5;
      float scattered = texture2D(sandMap,q*.102).r-.5;
      vec2 uvSole=(pSand-soleArea.xy)*soleArea.z;
      vec2 sole=vec2(0.);
      if(max(abs(uvSole.x-.5),abs(uvSole.y-.5))<.499) sole=texture2D(soleMap,uvSole).rg;
      sole*=fine*(1.-smoothstep(.46,.498,max(abs(uvSole.x-.5),abs(uvSole.y-.5))));
      strength*=1.-smoothstep(.04,.76,sole.r+.41*sole.g);
      float flecks=.46*grain+.33*grit+.22*scattered+.19*smoothstep(.32,.48,grain+.21*grit);
      float surface=strength*(.039*ridge*fine+.049*broad*medium);
      sandRelief=vSand*(surface+.0011*grain+.001*grit+.014*sole.g-.037*sole.r);
      float trough=1.-smoothstep(-.33,-.04,ridge);
      float shadow=(.4*ridge-.23*trough)*fine+.43*broad*medium;
      float shade=shadow*strength+flecks+.24*(patchNoise.g-.5)+.082*bend-.49*sole.r+.14*sole.g;
      // 雅丹谷地的深色砾带与浅色积沙顺岩垄延伸，边缘过渡到原沙漠。
      vec2 delta=pSand-vec2(${YARDANG.x.toFixed(1)},${YARDANG.z.toFixed(1)});
      if(dot(delta,delta)<310000.) {
        float yaw=${YARDANG.ang.toFixed(5)};
        vec2 valley=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*delta;
        float mask=(1.-smoothstep(200.,267.,abs(valley.x)))*(1.-smoothstep(358.,469.,abs(valley.y)));
        vec2 uv=valley*vec2(.012,.0027)+patchNoise.gb*.085;
        float wash=texture2D(sandMap,uv).g;
        float bed=smoothstep(.32,.72,wash+grit*.17);
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.73,.57,.44),vec3(1.02,.93,.82),bed),
          mask*vSand*(1.-smoothstep(.42,1.96,footprint)));
        shade+=mask*.18*sin(valley.x*.53+patchNoise.b*5.+wash*9.)*(1.-smoothstep(.23,1.6,footprint));
      }
      // 贴地浮沙比下层沙脊移动得快，在波峰上掠起细窄的亮痕。
      if (sandLift > 0.001) {
        vec2 uv = mat2(0.8,-0.6,0.6,0.8)*(pSand-sandDrift);
        float stream = texture2D(sandMap,uv*vec2(0.012,0.095)+bend*0.035).g;
        shade += sandLift*(.19+.18*strength*smoothstep(.04,.4,ridge))*smoothstep(.56,.84,stream);
      }
      diffuseColor.rgb *= 1.0 + vec3(.94,1.04,1.16)*max(-.71,shade)*vSand*(1.0-smoothstep(0.4,2.0,footprint));
    }`);
}

// 干燥沙区的持续阵风，与树冠、降落伞和粒子共用风向。
function sandGust(t,p,wet) {
  if(wet>=0.15) return 0;
  const gust=Math.sin(t*0.19+0.62*Math.sin(t*0.071))+0.21*Math.sin(t*0.8);
  return 5.8*smoothstep(0.04,0.95,gust)*desertMask(p.x,p.z)*
    (1-smoothstep(30,150,p.y-getHeight(p.x,p.z)))*(1-smoothstep(0,0.15,wet));
}

// 每帧在晴雨、昼夜的基础雾距上叠加，按消光率插值，离开沙漠立即还原。
function applySandFog(fog,day) {
  const haze=SAND.haze;
  SAND.color.setRGB(0.81,0.495,0.231).multiplyScalar(0.075+day*0.925);
  fog.color.lerp(SAND.color,haze);
  fog.near=1/(1/fog.near+haze*haze/3);
  fog.far=1/(1/fog.far+haze*haze/165);
}

function buildSandstorm(scene) {
  const rng=mulberry32(1985);
  const group=new THREE.Group();
  group.name='沙漠 · 流沙与尘幕';
  group.visible=false;
  scene.add(group);
  const uniforms={sandMap:SAND.noise,lift:SAND.lift,clock:WIND.time,tint:{value:SAND.color}};
  // 近处跳动的沙粒和低空尘幕各用固定缓冲区，共两次绘制。
  function layer(count,clouds) {
    const geom=clouds ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
    const Attribute=clouds ? THREE.InstancedBufferAttribute : THREE.BufferAttribute;
    // 尘幕额外记录中心离地高度，用来柔化贴地交界。
    const stride=clouds?4:3;
    const centers=new Attribute(new Float32Array(stride*count),stride).setUsage(THREE.DynamicDrawUsage);
    const seeds=new Attribute(Float32Array.from({length:count},()=>rng()),1);
    geom.setAttribute('seed',seeds);
    if(clouds) {
      const plane=new THREE.PlaneGeometry(1,1);
      geom.setAttribute('position',plane.attributes.position);
      geom.setAttribute('uv',plane.attributes.uv);
      geom.setIndex(plane.index);
      geom.instanceCount=count;
      geom.setAttribute('center',centers);
    } else geom.setAttribute('position',centers);
    const material=new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms,
      defines:clouds?{DUST_BANK:1}:{},
      vertexShader:`
        uniform float lift;
        attribute float seed;
        varying float opacity, phase;
        #ifdef DUST_BANK
          attribute vec4 center;
          varying vec2 vUv; varying float clearance;
        #endif
        void main() {
          phase=seed;
          #ifdef DUST_BANK
            vec4 eye=modelViewMatrix*vec4(center.xyz,1.0);
            float scale=0.5+seed*seed*1.5;
            float d=length(eye.xyz);
            vec2 offset=position.xy*vec2(37.0,4.0+lift*10.0)*scale;
            eye.xy+=offset;
            clearance=center.w+dot(offset,viewMatrix[1].xy);
            opacity=lift*(0.16+0.41*lift)*smoothstep(4.0,16.0,d)*(1.0-smoothstep(65.0,100.0,d));
            vUv=uv;
          #else
            vec4 eye=modelViewMatrix*vec4(position,1.0);
            float d=length(eye.xyz);
            gl_PointSize=clamp((9.0+seed*20.0)/max(1.0,d),1.0,5.0);
            opacity=lift*(0.42+0.5*seed)*smoothstep(1.0,3.0,d)*(1.0-smoothstep(9.0,17.0,d));
          #endif
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        varying float opacity, phase;
        uniform vec3 tint;
        #ifdef DUST_BANK
          uniform sampler2D sandMap;
          uniform float clock;
          varying vec2 vUv; varying float clearance;
        #endif
        void main() {
          #ifdef DUST_BANK
            vec2 p=vUv*2.0-1.0;
            vec2 uv=vUv*vec2(0.61,0.32)+phase*13.0;
            float eddy=texture2D(sandMap,uv*0.62+vec2(0.0,-clock*0.026)).g;
            float dust=texture2D(sandMap,uv+eddy*0.18+vec2(0.0,-clock*0.011)).g;
            float alpha=opacity*(1.0-smoothstep(0.03,1.0,dot(p,p)))*smoothstep(0.24,0.77,dust);
            alpha*=smoothstep(0.0,1.3,clearance);
            vec3 color=tint*(0.28+0.72*eddy+0.39*vUv.y);
          #else
            float alpha=opacity*(1.0-smoothstep(0.13,0.5,length(gl_PointCoord-0.5)));
            vec3 color=tint*mix(0.15,1.6,fract(phase*71.0));
          #endif
          gl_FragColor=vec4(color,alpha);
          #include <encodings_fragment>
        }`
    });
    const obj=clouds ? new THREE.Mesh(geom,material) : new IslandPoints(geom,material);
    obj.frustumCulled=false;
    obj.renderOrder=clouds?2:3;
    group.add(obj);
    const size=clouds?202:35;
    const offsets=Float32Array.from({length:2*count},()=>rng()*size);
    const wrap=v=>v-size*Math.floor(v/size+0.5);
    return (p,t,lift)=>{
      const drift=SAND.drift.value;
      for(let i=0;i<count;i++) {
        const s=seeds.array[i], speed=0.61+0.73*s;
        const x=p.x+wrap(offsets[2*i]+drift.x*speed-p.x);
        const z=p.z+wrap(offsets[2*i+1]+drift.y*speed-p.z);
        const bounce=0.5+0.5*Math.sin(t*(clouds?0.9:5+s*6)+91*s);
        const y=clouds ? (0.7+3.5*s*s+0.77*bounce)*(0.46+lift)
                       : 0.045+s*s*(1+6.8*lift)*(0.29+0.8*bounce);
        centers.setXYZ(i,x,getHeight(x,z)+y,z);
        if(clouds) centers.setW(i,y);
      }
      centers.needsUpdate=true;
    };
  }
  const dust=layer(124,true), grains=layer(1900,false);
  return {
    group,
    update(dt,t,camera) {
      const p=camera.position, wind=WIND.vector.value, speed=wind.length();
      SAND.migration.value.addScaledVector(wind,dt*.006*smoothstep(.4,4.,speed)*(1-smoothstep(.01,.26,WIND.rain.value)));
      const ground=getHeight(p.x,p.z);
      const active=smoothstep(0.08,0.85,sandCover(p.x,p.z,ground))*
        (1-smoothstep(16,98,p.y-ground))*(1-smoothstep(0.01,0.12,WIND.rain.value));
      const lift=SAND.lift.value=active*smoothstep(1.2,6.8,speed);
      SAND.haze=active*(0.16*smoothstep(1.8,4.7,speed)+0.84*smoothstep(4.5,8.1,speed));
      group.visible=lift>0.001;
      if(!group.visible) return;
      SAND.drift.value.addScaledVector(wind,dt*1.48);
      dust(p,t,lift);
      grains(p,t,lift);
    }
  };
}
