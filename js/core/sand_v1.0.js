/* 云端漫游 · 沙地、风积纹与局地扬沙 */

// 无缝的多尺度噪声。红色通道是独立沙粒，绿、蓝通道用于沙丘纹理和卷动的尘团。
function sandTexture() {
  const size=256, data=new Uint8Array(size*size*4), rng=mulberry32(8723);
  const field=Float32Array.from({length:size*size},()=>rng());
  function noise(x,z,n) {
    const u=x*n/size, v=z*n/size, i=Math.floor(u), j=Math.floor(v);
    const a=smoothstep(0,1,u-i), b=smoothstep(0,1,v-j);
    const row=j*size, next=((j+1)%n)*size, k=(i+1)%n;
    return lerp(lerp(field[row+i],field[row+k],a),lerp(field[next+i],field[next+k],a),b);
  }
  for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
    const i=4*(z*size+x);
    let f=0, w=0;
    for(let n=8,a=1;n<=128;n*=2,a*=0.58) { f+=noise(x,z,n)*a; w+=a; }
    data[i]=rng()*255;
    data[i+1]=255*f/w;
    data[i+2]=255*noise(x,z,8);
    data[i+3]=255;
  }
  const tex=new THREE.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

const SAND={
  noise:{value:sandTexture()}, drift:{value:new THREE.Vector2()}, lift:{value:0},
  haze:0, color:new THREE.Color()
};

function sandCover(x,z,h) {
  const mask=desertMask(x,z);
  return mask && mask*smoothstep(0.5,6,h-waterLevelAt(x,z));
}

function shadeSand(shader) {
  Object.assign(shader.uniforms,{sandMap:SAND.noise,sandDrift:SAND.drift,sandLift:SAND.lift});
  shader.vertexShader='attribute float sand; varying float vSand;\n'+
    shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vSand = sand;`);
  shader.fragmentShader=`uniform sampler2D sandMap;
    uniform vec2 sandDrift;
    uniform float sandLift;
    varying float vSand;
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 pSand = vRock.xz;
    float footprint = length(fwidth(pSand));
    if (vSand > 0.001 && footprint < 2.0) {
      // 固定在世界坐标的细沙与弯曲脊线。斜视或远处逐渐滤掉小于像素的细节。
      vec2 q = mat2(0.8,-0.6,0.6,0.8)*pSand;
      vec3 patchNoise = texture2D(sandMap,q*0.009).rgb;
      float bend = texture2D(sandMap,q*vec2(0.051,0.032)).g-0.5;
      float phase = 7.9*q.x + 12.0*bend + 23.0*patchNoise.g + 0.55*sin(q.y*2.1);
      float ridge = sin(phase) + 0.47*sin(2.0*phase+0.6);
      float heightTone = 0.235*ridge*(0.36+0.64*patchNoise.b)*(1.0-smoothstep(0.055,0.32,footprint));
      float grain = texture2D(sandMap,pSand*0.295).r-0.5;
      float grit = texture2D(sandMap,q*0.098).r-0.5;
      float flecks = 0.66*grain+0.31*grit-0.23*smoothstep(0.32,0.48,-grit);
      float shade = heightTone + flecks + 0.31*(patchNoise.g-0.5)+0.12*bend;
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
      // 风掠过沙面时，只有表层浮沙移动。
      if (sandLift > 0.001) {
        vec2 uv = mat2(0.8,-0.6,0.6,0.8)*(pSand-sandDrift);
        float stream = texture2D(sandMap,uv*vec2(0.012,0.095)+bend*0.035).g;
        shade += sandLift*0.38*smoothstep(0.56,0.84,stream);
      }
      diffuseColor.rgb *= 1.0 + vec3(0.88,1.06,1.3)*shade*vSand*(1.0-smoothstep(0.4,2.0,footprint));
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
    const obj=clouds ? new THREE.Mesh(geom,material) : new THREE.Points(geom,material);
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
