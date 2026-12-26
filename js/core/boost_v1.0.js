'use strict';

function createBoostJet(group,name,x,y,z,size,water=false) {
  const jet=new THREE.Group();
  jet.name=name+(water?' · 加速水柱':' · 加速尾焰');
  jet.position.set(x,y,z);
  jet.visible=false;
  group.add(jet);
  jet.scale.setScalar(size);

  // 沿排气管的局部 -Z 轴构造双层火焰，随车身一起倾斜。
  function flame(radius,length,start,end,opacity) {
    const profile=[[0.75,0],[1,0.13],[0.63,0.48],[0.46,0.68],[0,1]];
    const geo=new THREE.LatheGeometry(profile.map(([r,t])=>new THREE.Vector2(r*radius,t*length)),16);
    const pos=geo.attributes.position, colors=[], hot=new THREE.Color(start), tip=new THREE.Color(end);
    for(let i=0;i<pos.count;i++) colors.push(...hot.clone().lerp(tip,pos.getY(i)/length).toArray());
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.rotateX(-Math.PI/2);
    const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
      vertexColors:true,transparent:true,opacity,depthWrite:false
    }));
    mesh.renderOrder=opacity===1?1:2;
    jet.add(mesh);
    return mesh;
  }
  const core=flame(0.125,0.72,0xffffff,water?0xcaffff:0xffed91,1);
  const plume=flame(0.215,1,0x31bcff,water?0x65deff:0xff5a08,0.68);
  const sparks=new THREE.BufferGeometry();
  const dots=new THREE.BufferAttribute(new Float32Array(12*3),3);
  sparks.setAttribute('position',dots);
  const spray=new IslandPoints(sparks,new THREE.PointsMaterial({
    color:water?0xeaffff:0xffce62,size:size*(water ? .13 : .065),transparent:true,depthWrite:false
  }));
  spray.frustumCulled=false;
  jet.add(spray);
  return (time,power)=>{
    jet.visible=power>0;
    if(!jet.visible) return;

    jet.scale.z=size*(1.35+2.35*power+0.13*Math.sin(41*time)+0.08*Math.cos(67*time));
    jet.rotation.x=(water ? .23 : .055)+0.032*Math.sin(28*time);
    plume.rotation.y=0.04*Math.sin(37*time);
    core.scale.z=1+0.12*Math.sin(53*time);
    for(let i=0;i<dots.count;i++) {
      const t=(time*(3+i%4*0.3)+i*0.618)%1, r=0.07+0.23*t;
      dots.setXYZ(i,r*Math.sin(i*2.4),r*Math.cos(i*2.4)-(water ? .55*t*t : 0),-t*1.15);
    }
    dots.needsUpdate=true;
  };
}

// 只在加速时复制已抗锯齿、已编码的画面。中心和界面保持清晰。
function createBoostView(camera) {
  const base=camera.fov, origin=new THREE.Vector2(), size=new THREE.Vector2();
  const screen=new THREE.Scene(), ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const frame={value:null}, strength={value:0};
  const material=new THREE.ShaderMaterial({
    uniforms:{frame,strength},depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 coord;
      void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D frame;
      uniform float strength;
      void main(){
        vec2 ray=coord-vec2(.5,.54);
        float edge=smoothstep(.14,.51,length(ray*vec2(1.,.54)));
        vec3 color=texture2D(frame,coord).rgb;
        if(edge>0.){
          vec2 delta=ray*(edge*strength*.095/12.);
          for(int i=1;i<=12;i++) color+=texture2D(frame,coord-delta*float(i)).rgb;
          color/=13.;
        }
        gl_FragColor=vec4(color,1.);
      }
    `
  });
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  return {
    strength,
    update(dt,power,enabled) {
      const target=power>0 ? .35+.65*Math.sqrt(power) : 0;
      const k=enabled ? 1-Math.exp(-dt*(target>0?10:8)) : 1;
      const next=lerp(strength.value,target,k);
      strength.value=next<.003?0:next;
      const fov=base+10*strength.value;
      if(camera.fov!==fov) {
        camera.fov=fov;
        camera.updateProjectionMatrix();
      }
    },
    draw(renderer) {
      if(!strength.value) return;
      renderer.getDrawingBufferSize(size);
      const old=frame.value;
      if(!old || old.image.width!==size.x || old.image.height!==size.y) {
        if(old) old.dispose();
        // 当前 Three.js r149 要求显式指定格式，否则复制画面时会产生 GL_INVALID_ENUM。
        frame.value=new THREE.FramebufferTexture(size.x,size.y,THREE.RGBAFormat);
        frame.value.minFilter=frame.value.magFilter=THREE.LinearFilter;
      }
      renderer.copyFramebufferToTexture(origin,frame.value);
      renderer.render(screen,ortho);
    }
  };
}
