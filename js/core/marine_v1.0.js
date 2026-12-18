/* 外海风暴。海况随游戏时钟演进，水龙卷在世界坐标中移动。 */
'use strict';

function buildMarineWeather(scene,thunder,random=Math.random) {
  const rng=mulberry32(73945);
  const sea={wind:new THREE.Vector2(),rain:0,intensity:0,label:'',update};
  const cell=new THREE.Group();
  cell.name='海上风暴 · 水龙卷';
  cell.visible=false;
  scene.add(cell);
  sea.cell=cell;

  // 共用柔边纹理，每层一次绘制。云墙、涡管与海面飞沫有不同的转速和上升速度。
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'white');
  gradient.addColorStop(.52,'rgba(255,255,255,.64)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,64,64);
  const map=new THREE.CanvasTexture(canvas),quad=new THREE.PlaneGeometry(1,1);
  const dummy=new THREE.Object3D();
  function layer(count,color) {
    const material=new THREE.MeshBasicMaterial({map,color,transparent:true,depthWrite:false});
    const mesh=new THREE.InstancedMesh(quad,material,count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    const particles=Array.from({length:count},(_,i)=>{
      const tone=.66+.34*rng();
      mesh.setColorAt(i,new THREE.Color(tone,tone,tone));
      return {phase:rng(),angle:rng()*Math.PI*2,size:.7+.6*rng(),spread:rng()};
    });
    mesh.userData.tint=material.color.clone();
    cell.add(mesh);
    return (opacity,place)=>{
      mesh.visible=opacity>.002;
      if(!mesh.visible) return;
      material.opacity=opacity;
      for(let i=0;i<count;i++) {
        place(particles[i]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    };
  }
  const cloud=layer(95,0x354459),funnel=layer(440,0x324358);
  const bands=layer(180,0x96afbe),spray=layer(310,0xd7f2f7);
  function drawVortex(t,camera,amount) {
    dummy.quaternion.copy(camera.quaternion);
    const bend=18*Math.sin(t*.39), tilt=13*Math.cos(t*.32);
    cloud(.65*sea.intensity,({angle,spread,phase,size})=>{
      const a=angle+t*.15,r=spread*175;
      dummy.position.set(bend+Math.sin(a)*r,142+phase*36+r*.14,tilt+Math.cos(a)*r);
      dummy.scale.set(172*size,84*size,1);
    });
    funnel(.47*amount,({phase,angle,size,spread})=>{
      const h=(phase+t*.063)%1;
      const a=angle+4*h+t*(1.9-1.48*h);
      const r=(7+8*(1-h)**4+54*h**3)*(.42+.58*spread);
      dummy.position.set(bend*h+Math.sin(a)*r+4*Math.sin(h*7+t)*h,151*h,tilt*h+Math.cos(a)*r);
      dummy.scale.set((16+53*h**3)*size,(20+30*h*h)*size,1);
    });
    bands(.19*amount,({phase,size,spread})=>{
      const h=(phase+t*.071)%1,a=t*1.9-h*31+spread*1.1;
      const r=12+11*(1-h)**4+62*h**3;
      dummy.position.set(bend*h+Math.sin(a)*r+4*Math.sin(h*7+t)*h,151*h,tilt*h+Math.cos(a)*r);
      dummy.scale.set((15+32*h*h)*size,(9+9*h)*size,1);
    });
    spray(.55*amount,({phase,angle,size,spread})=>{
      const h=(phase+t*.62)%1, a=angle+t*2.25+h*1.6;
      const r=(13+spread*34)*(1-.61*h);
      dummy.position.set(Math.sin(a)*r,1+25*h*h*(1-spread),Math.cos(a)*r);
      dummy.scale.set((1-h)*12*size,(1-h)*8*size,1);
    });
  }

  // 闪电使用固定缓冲区，雷声按落雷距离延迟。
  const strikes=new THREE.BufferGeometry();
  const points=new THREE.BufferAttribute(new Float32Array(33*3),3);
  strikes.setAttribute('position',points);
  const bolt=new THREE.Line(strikes,new THREE.LineBasicMaterial({color:0xe2f4ff,transparent:true,depthWrite:false}));
  bolt.frustumCulled=false;
  const flash=new THREE.PointLight(0xbcdcff,0,430);
  bolt.visible=false;
  scene.add(bolt,flash);
  let delay=3,age=1;
  function lightning(dt,p) {
    if(sea.intensity>.54 && (delay-=dt)<=0) {
      delay=5+9*rng();
      const a=rng()*Math.PI*2,r=110+230*rng();
      const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
      if(seaExposure(x,z)>.6) {
        for(let i=0;i<=32;i++) {
          const h=i/32;
          points.setXYZ(i,x+24*h+8*Math.sin(h*14)+rng()*8,h*185,z+12*Math.sin(h*20)+rng()*10);
        }
        points.needsUpdate=true;
        flash.position.set(x,45,z);
        age=0;
        thunder(Math.hypot(r,p.y)/343,.25*sea.intensity);
      }
    }
    age+=dt;
    bolt.visible=age<.32 && sea.intensity>.25;
    bolt.material.opacity=age<.085?1:age<.14 ? .15:Math.max(0,1-(age-.14)/.18);
    flash.intensity=bolt.visible?bolt.material.opacity*3:0;
  }

  let elapsed=0,clear,peak,twister,heading,active=false,opacity=0;
  function forecast() {
    clear=32+random()*48;
    peak=42+random()*26;
    twister=random()<.65;
    heading=random()*Math.PI*2;
    active=false;
    opacity=0;
  }
  forecast();
  function openWater(x,z) {
    if(Math.hypot(x,z)>LIMIT-50 || seaExposure(x,z)<.93) return false;
    for(let a=0;a<6.28;a+=Math.PI/4) {
      if(seaExposure(x+55*Math.cos(a),z+55*Math.sin(a))<.65) return false;
    }
    return true;
  }
  function update(dt,t,climateDt,camera,p,yaw,night) {
    elapsed+=climateDt;
    while(elapsed>=clear+peak+40) {
      elapsed-=clear+peak+40;
      forecast();
    }
    const u=elapsed-clear;
    const rain=smoothstep(0,10,u)*(1-smoothstep(peak+27,peak+40,u));
    const gale=smoothstep(13,24,u)*(1-smoothstep(peak+14,peak+27,u));
    WIND.gale.value=gale;
    const exposure=seaExposure(p.x,p.z)*(1-smoothstep(180,400,p.y));
    sea.intensity=gale*exposure;
    sea.rain=rain*exposure*(.66+.34*gale);
    const speed=(14+3*Math.sin(t*1.7)+2*Math.sin(t*.52))*sea.intensity;
    sea.wind.set(Math.cos(heading)*speed,Math.sin(heading)*speed);
    const pos=cell.position;
    if(active) {
      const x=pos.x+Math.cos(heading)*dt*4,z=pos.z+Math.sin(heading)*dt*4;
      if(openWater(x,z)) pos.set(x,0,z);
      if(Math.hypot(pos.x-p.x,pos.z-p.z)>950 || !sea.intensity) active=false;
    }
    if(!active && sea.intensity>.32) {
      for(const offset of [.24,-.34,.8,-.8,1.55,-1.55,Math.PI]) {
        const x=p.x+Math.sin(yaw+offset)*255,z=p.z+Math.cos(yaw+offset)*255;
        if(!openWater(x,z)) continue;
        pos.set(x,0,z);
        active=true;
        opacity=0;
        break;
      }
    }
    cell.visible=active;
    opacity=active?Math.min(1,opacity+dt*.5):0;
    const vortex=twister?opacity*smoothstep(.5,.88,sea.intensity):0;
    if(active) {
      const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
      const spin=vortex*28*(1-smoothstep(22,138,d))/Math.max(16,d);
      sea.wind.x+=spin*(dz-.28*dx);
      sea.wind.y-=spin*(dx+.28*dz);
      cell.children.forEach(mesh=>mesh.material.color.copy(mesh.userData.tint).multiplyScalar(1-night*.68));
      drawVortex(t,camera,vortex);
    }
    lightning(dt,p);
    sea.label=vortex>.3?'海上龙卷风':sea.intensity>.32?'海上大风暴':sea.rain>.14?'海上降雨':'';
  }
  return sea;
}
