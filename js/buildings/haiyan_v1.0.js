/* 圆明园西洋楼 · 海晏堂。局部 +Z 从主楼指向池前，整座庭院朝西。 */
'use strict';

const ZODIAC = Array.from('鼠牛虎兔龙蛇马羊猴鸡狗猪', (name,i)=>{
  // 两列相向而坐，八字向池前张开，留出中轴看贝壳。
  const row=i%6, side=i<6 ? -1 : 1;
  return { name, x:side*(10+row*1.78), z:9.6+row*4.5, yaw:-side*1.19 };
});

function buildHaiyan(b,s,scene) {
  const at=(x=0,z=0,a=0)=>b.at(s.x-z,s.h,s.z+x,s.ang+a);
  const ivory=col(0xffefce), stone=col(0xe5c89f), ash=col(0xad8966);
  const cinnabar=col(0x9d3a2a), glaze=col(0x186f68), gold=col(0xd5a146);
  const glass=col(0x284455), hedge=col(0x326344);
  const water=col(0x4cb2b6);
  at();
  // 外圈石径、嵌边方砖与对称花圃，北侧接月洞门。
  b.box(104,0.3,96,0,-0.18,2,stone);
  b.box(101,0.32,93,0,-0.16,2,P.pave);
  const paving=b.detail();
  for (const side of [-1,1]) {
    for (const z of [-17,-5,7,19,30]) {
      const x=side*45;
      b.cyl(0.75,1.22,5,x,0,z,ash,7);
      b.cyl(0.22,3,10,x,2,z,hedge,9);
      b.cyl(0.1,2.14,7,x,6,z,P.pine,9);
    }
    for (const x of [27,36]) {
      b.box(7,0.53,14,x*side,0,30,ivory);
      b.box(6.46,0.86,13.32,x*side,0,30,hedge);
      b.box(5.48,0.22,12.4,x*side,0.68,30,P.leaf);
      for (let k=-2;k<=2;k++) for (const dx of [-1.6,0,1.6]) {
        paving.ball(0.72,x*side+dx,0.93,30+k*2.28,k%2 ? P.wallPink : P.roofRed,1,0.63,1,0);
      }
    }
  }

  // 十一开间，三段退进的石砌台基与两层正立面。
  const finishPalace=courtSection(b,s.h,y=>{
    if(y<=6.42) return y*COURT_FLOOR/6.42;
    if(y<=16.5) return COURT_FLOOR*(1+(y-6.42)/(16.5-6.42));
    return 2*COURT_FLOOR+y-16.5;
  });
  at(0,-15);
  b.box(77.6,16.5,20,0,0,0,stone);
  b.box(21,16.5,22,0,0,1,stone);
  b.box(81,6.1,11,0,0,14,ash);
  b.box(82,0.43,12,0,6,14,ivory);
  for (const [y,h,w,d,color] of [[0.1,1,79,21,ash],[6,0.52,79,21,ivory],[15,0.58,78,21,ash],
    [15.58,0.5,79,22,ivory],[16.08,0.36,80,23,gold]]) b.box(w,h,d,0,y,0,color);
  tiledRoof(b,16.56,81.4,24.6,63,1.1,5.3,glaze,glaze.clone().multiplyScalar(0.69),1.02);
  b.box(65,0.53,1.34,0,21.83,0,gold);
  for (const sign of [-1,1]) {
    beam(b,[32*sign,22.08,0],[34*sign,23.36,0],0.58,gold);
    b.ball(0.63,34*sign,23.48,0,glaze);
  }
  // 三面窗列，背面与两端同样处理，避免空中绕行时出现白墙。
  for (const [x,z,yaw,n] of [[0,-25,Math.PI,5],[-38.8,-15,-Math.PI/2,1],[38.8,-15,Math.PI/2,1]]) {
    const f=at(x,z,yaw).detail();
    for (let i=-n;i<=n;i++) {
      const u=i*(n===1 ? 6 : 7);
      archedWindow(f,u,7.53,0.15,3.5,6.3,ivory,glass);
      casement(f,u,1.46,0.12,2.75,3.48,ivory,2);
    }
  }
  for (let bay=-5;bay<=5;bay++) {
    const x=bay*7, center=Math.abs(bay)<=1, z=center ? -3 : -5;
    at(x,z);
    const f=b.detail();
    b.box(6.5,8.28,0.27,0,6.73,0.08,cinnabar);
    b.box(5.42,7.86,0.36,0,6.84,0.14,ash);
    archedWindow(f,0,7.08,0.41,4.06,6.8,ivory,bay===0 ? P.woodD : glass);
    f.add(new THREE.TorusGeometry(2.27,0.16,5,16,Math.PI),gold,f.xf(0,11.85,0.61));
    for (let i=1;i<6;i++) {
      const a=i*Math.PI/6;
      beam(f,[0,11.85,0.57],[2*Math.cos(a),11.85+2*Math.sin(a),0.57],0.082,ivory);
    }
    for (const u of [-1,1]) {
      f.box(0.1,4.8,0.13,u,7.05,0.58,ivory);
      f.box(4.06,0.12,0.13,0,9.38+u*0.96,0.58,ivory);
    }
    f.box(0.68,0.81,0.43,0,13.74,0.67,ivory);
    if (bay) f.glowBox(3.66,4.43,0.08,0,7.23,0.48,P.glass);
    for (const dx of center ? [-3.04,3.04] : [-2.98]) {
      stoneColumn(b,dx,6.42,1,0.52,7.58,ivory,stone);
      const capital=b.detail(dx,14.55,1.58);
      for (const sign of [-1,1]) {
        capital.add(new THREE.TorusGeometry(0.21,0.092,5,9),gold,capital.xf(sign*0.44,0,0));
      }
    }
    if (bay===5) stoneColumn(b,3,6.42,1,0.52,7.58,ivory,stone);
    // 底层券洞和石缝
    const base=at(x,4.5).detail();
    archedWindow(base,0,0.55,0.09,3.72,4.83,stone,P.woodD);
    for (let i=0;i<6;i++) for (const sign of [-1,1])
      base.box(1.29,0.87,0.37,sign*2.84,0.24+0.94*i,0.12,stone);
  }
  // 中央弧形山花、双卷草、花心和琉璃宝顶。
  at(0,-1);
  b.box(22,1.02,3,0,15,-0.6,ivory);
  const relief=b.detail();
  const crown=x=>16.1+4.68*Math.exp(-x*x/22)+0.72*Math.cos(x*0.61);
  for (let i=-22;i<22;i++) {
    const x=i/2, u=x+0.5;
    const left=[x,crown(x),0],right=[u,crown(u),0];
    panel(b,[x,15.9,0],[u,15.9,0],right,left,stone);
    beam(b,left,right,0.56,ivory);
    beam(relief,[x,crown(x)-0.46,0.12],[u,crown(u)-0.46,0.12],0.18,gold);
  }
  for (const side of [-1,1]) {
    for (const x of [5.8,10.3,16,23,30,37.5]) {
      const y=x<11 ? crown(x) : 16.34, z=x<11 ? 0 : -2.8;
      b.cyl(0.51,0.85,0.85,x*side,y,z,ivory);
      b.cyl(0.77,0.26,1.23,x*side,y+0.85,z,stone);
      b.ball(0.42,x*side,y+2.31,z,gold);
    }
    const scroll=t=>[side*(3.9+1.8*t*Math.cos(8*t)),17.26+1.25*t*Math.sin(8*t),0.35];
    for (let j=0;j<21;j++) beam(relief,scroll(j/21),scroll((j+1)/21),0.24,ivory);
  }
  b.ball(1.63,0,18.2,0.2,glaze,1,1,0.33);
  relief.add(new THREE.TorusGeometry(1.63,0.2,6,24),ivory,relief.xf(0,18.2,0.45));
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    relief.ball(0.27,0.89*Math.cos(a),18.2+0.89*Math.sin(a),0.67,gold,1,1,0.44);
  }
  b.ball(0.59,0,18.2,0.7,gold,1,1,0.42);
  b.cyl(0.57,1.18,1.38,0,21.29,0,ivory);
  b.ball(0.87,0,22.98,0,gold);
  // 前庭两翼石阶与斜栏杆。
  at();
  for (const side of [-1,1]) {
    const x=27*side;
    for (let i=0;i<20;i++) b.box(10,6.25-i*0.31,0.77,x,0.12,5.3+i*0.76,i%2 ? ivory : stone);
    const rail=b.detail();
    for (const u of [x-5,x+5]) {
      for (let i=0;i<=10;i++) rail.cyl(0.21,0.34,1.68,u,6.15-0.615*i,5+1.52*i,ivory,8);
      for (const y of [6.42,7.85]) beam(b,[u,y,5],[u,y-6.15,20.2],0.65,ivory);
    }
    for (const [a,d] of [[1,21.6],[32.5,40.5]]) {
      b.box(d-a,0.38,0.72,side*(a+d)/2,7.64,4.85,ivory);
      for (let i=a;i<=d;i+=1.25) rail.cyl(0.16,0.28,1.34,i*side,6.37,4.85,ivory,7);
    }
  }
  finishPalace();
  return buildZodiacCourt(b,s,scene,stone,ivory,water);
}

// 铜首与披袍坐身。铜嘴统一留在 (0,3.82,1.14)，使水束与各兽首对齐。
function zodiacFigure(g,name) {
  const bronze=col(0x865130), dark=col(0x412821), light=col(0xb27a48);
  const patina=col(0x325b52), rim=col(0xc89b57), eye=col(0x201814);
  const oval=(x,y,z,w,h,d,c=bronze)=>g.ball(1,x,y,z,c,w,h,d);
  const stroke=(points,r,color=light)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(curve,points.length*3,r,5,false),color);
  };
  const spike=(a,b,r,color)=>{
    const v=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(v);
    const shape=new THREE.ConeGeometry(r,d.length(),8);
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
    shape.translate(...v.lerp(new THREE.Vector3(...b),0.5).toArray());
    g.add(shape,color);
  };
  // 盘坐的衣摆、曲肘、交领与束带
  oval(0,1.89,0,1.19,0.37,0.87,patina);
  g.cyl(0.89,0.71,1.18,0,2,-0.06,patina,12);
  g.cyl(0.77,0.76,0.13,0,2.37,-0.06,rim,12);
  g.cyl(0.46,0.62,0.49,0,3.17,-0.04,bronze,12);
  for (const side of [-1,1]) {
    oval(side*0.65,2.06,0.48,0.66,0.32,0.62,patina);
    oval(side*0.8,2.79,0,0.37,0.54,0.41,patina);
    stroke([[side*0.86,2.89,0],[side*0.91,2.49,0.36],[side*0.53,2.44,0.78]],0.32,patina);
    oval(side*0.4,2.46,0.88,0.28,0.18,0.28,bronze);
    stroke([[side*0.44,3.32,0.32],[side*0.36,3.13,0.69],[-side*0.22,2.57,0.73]],0.063,rim);
    for (let j=0;j<3;j++) stroke([[side*(0.49+j*0.15),2.24,0.63],[side*(0.54+j*0.15),2.15,1.05],
      [side*(0.37+j*0.15),1.96,1.04]],0.032,light);
  }
  const long='马牛羊'.includes(name);
  oval(0,4.12,0, long ? 0.65 : 0.81, name==='蛇'?0.52:0.79,0.75);
  oval(0,3.78,0.57,0.46,0.24,0.5,dark);
  if (name==='鸡') {
    for (let i=-2;i<=2;i++) oval(0,4.86-0.084*i*i,i*0.24,0.18,0.43,0.2,col(0xa64129));
    spike([0,4.16,0.52],[0,3.92,1.49],0.41,rim);
    oval(0,3.52,0.75,0.18,0.29,0.14,col(0xa64129));
  } else if (name==='猪') {
    oval(0,4.01,0.74,0.57,0.4,0.51,light);
  } else if (name==='蛇') {
    oval(0,4,0.6,0.65,0.24,0.59);
    for (let j=0;j<4;j++) oval(0,3.35+j*0.17,0,0.44+j*0.05,0.14,0.47,light);
  } else {
    oval(0,4.01,0.63,long?0.41:0.51,long?0.46:0.29,0.5,light);
    oval(0,4.09,1.04,name==='鼠'?0.14:0.25,0.14,0.15,dark);
  }
  for (const side of [-1,1]) {
    const p=(x,y,z)=>[x*side,y,z];
    const x=name==='猴'?0.37:long?0.39:0.465;
    const depth=name==='猴'?0.83:0.615;
    if (name==='猴') oval(...p(0.32,4.24,0.63),0.38,0.41,0.21,light);
    oval(...p(x,4.31,depth),0.164,0.15,0.12,eye);
    oval(...p(x-0.023,4.35,depth+0.111),0.047,0.048,0.035,rim);
    if (name==='猪') oval(...p(0.19,4.07,1.2),0.09,0.13,0.035,dark);
    if ('鼠猴虎'.includes(name)) {
      const r=name==='鼠'?0.43:0.29;
      const y=name==='猴'?4.16:4.67;
      oval(...p(0.72,y,0),r,r,0.18);
      oval(...p(0.73,y,0.13),r*0.64,r*0.64,0.084,dark);
    }
    if ('马猪龙'.includes(name)) spike(p(0.4,4.56,-0.06),p(name==='猪'?1.02:0.65,5.23,-0.29),0.29,bronze);
    if (name==='兔') {
      oval(...p(0.39,5.23,-0.14),0.255,0.99,0.21);
      oval(...p(0.39,5.33,0),0.13,0.76,0.1,light);
    }
    if (name==='牛') {
      stroke([p(0.44,4.46,-0.1),p(1.06,4.68,-0.11),p(1.27,4.96,0.01)],0.167,rim);
      spike(p(1.27,4.9,0.01),p(1.29,5.41,0.23),0.18,rim);
      oval(...p(0.89,4.31,0),0.49,0.18,0.15);
    }
    if (name==='羊') {
      stroke([p(0.36,4.62,0),p(0.9,4.84,-0.21),p(1.14,4.34,-0.22),p(0.93,4.04,0.24),p(0.87,4.26,0.39)],0.186,rim);
      spike(p(0.12,3.69,0.52),p(0,3.15,0.74),0.17,light);
    }
    if (name==='狗') oval(...p(0.77,4.05,-0.07),0.31,0.64,0.33,dark);
    if (name==='虎') {
      for (let j=0;j<3;j++) {
        spike(p(0.74,4.48-0.24*j,0.24),p(0.49,4.39-0.22*j,0.73),0.119,dark);
        oval(0,4.54+0.094*j,0.576-0.072*j,0.34-j*0.04,0.042,0.067,dark);
      }
      spike(p(0.33,3.96,0.97),p(0.35,3.61,1.02),0.088,rim);
    }
    if (name==='龙') {
      stroke([p(0.34,4.64,-0.24),p(0.67,5.12,-0.36),p(0.9,5.63,-0.54)],0.11,rim);
      spike(p(0.68,5.14,-0.4),p(1.27,5.43,-0.18),0.13,rim);
      spike(p(0.56,5,-0.4),p(0.48,5.59,0.06),0.125,rim);
      stroke([p(0.24,4.05,1.09),p(0.76,4.01,1.21),p(1.19,4.39,0.91),p(1.4,4.2,0.7)],0.054,rim);
      for (let i=0;i<4;i++) spike(p(0.51,4.53-i*0.25,0.1),p(1.07,4.62-i*0.34,-0.58),0.23,patina);
    }
    if (name==='蛇') {
      oval(...p(0.64,3.9,-0.27),0.56,0.85,0.23,patina);
      for (let j=0;j<3;j++) stroke([p(0.71,3.75+j*0.21,0.03),p(0.93,3.83+j*0.21,-0.06),
        p(1.08,3.91+j*0.21,-0.17)],0.038,rim);
    }
    if ('鼠兔'.includes(name)) for (let i=0;i<3;i++)
      beam(g,p(0.21,4,0.98),p(0.97,3.84+i*0.21,1.18),0.033,rim);
  }
  if (name==='马') for (let k=0;k<7;k++)
    oval(0,4.8-k*0.18,-0.16-0.31*Math.sin(k/3),0.22,0.33,0.42,dark);
  oval(0,3.82,1.04,0.143,0.122,0.14,eye);
}

function buildZodiacCourt(b,s,scene,stone,ivory,water) {
  // 水池为八字形直岸加圆弧池头。水面和压顶均在碰撞高度以上。
  const lip=[[-7.5,6],[7.5,6]];
  for (let j=0;j<=32;j++) lip.push([17*Math.cos(j*Math.PI/32),32+7*Math.sin(j*Math.PI/32)]);
  for (let j=0;j<lip.length;j++) {
    const [x,z]=lip[j], [u,v]=lip[(j+1)%lip.length];
    b.tri([0,1.32,23],[u,1.32,v],[x,1.32,z],water);
    panel(b,[x,0.1,z],[u,0.1,v],[u,1.5,v],[x,1.5,z],stone);
    for (const [y,w,c] of [[0.39,0.84,ivory],[1.42,0.7,ivory]]) beam(b,[x,y,z],[u,y,v],w,c,0.35);
  }
  // 贝壳由起伏的扇状壳瓣拼接，扇根收于流水口。
  for (let i=0;i<15;i++) {
    const pt=(k,t)=>{
      const a=((i+k)/15-0.5)*2.84;
      const rib=Math.sin(k*Math.PI);
      return [(0.48+5*t)*Math.sin(a),2.38+(5.68+0.38*rib)*t*Math.cos(a),
        6.86+2.47*(1-t)**2+0.56*rib*t];
    };
    for (let j=0;j<6;j++) for (let k=0;k<4;k++) {
      const a=k/4, d=a+0.25;
      panel(b,pt(a,j/6),pt(d,j/6),pt(d,(j+1)/6),pt(a,(j+1)/6),k===0 ? stone : ivory);
    }
    beam(b,pt(0,1),pt(0.5,1),0.2,ivory);
    beam(b,pt(0.5,1),pt(1,1),0.2,ivory);
  }
  b.ball(1.35,0,2.03,9,ivory,1.6,0.52,1);
  b.ball(0.94,0,3.12,9.23,col(0xf3d395));

  const group=new THREE.Group();
  group.position.set(s.x,s.h,s.z);
  group.rotation.y=s.ang;
  scene.add(group);
  const phase={value:0};
  const spray=new THREE.MeshBasicMaterial({color:0x95e2fa,transparent:true,opacity:0.83,depthWrite:false});
  if(THREE.TSL) spray.sprayTime=phase;
  spray.onBeforeCompile=shader=>{
    shader.uniforms.flowTime=phase;
    shader.vertexShader='varying float along;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nalong = uv.x;');
    shader.fragmentShader='varying float along; uniform float flowTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       float glint = pow(0.5+0.5*sin(along*61.0-flowTime*18.0),4.0);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0),glint*0.75);`);
  };
  // 抛物线从铜嘴出发，落点叠加扩散的波环。
  const rings=new THREE.RingGeometry(0.91,1,32);
  const foam=new THREE.MeshBasicMaterial({color:0xe3ffff,side:THREE.DoubleSide,transparent:true,opacity:0.68});
  function jet(x,y,z,dx,dz,rise,r) {
    const path=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,y,z),
      new THREE.Vector3(x+dx*0.5,y+rise,z+dz*0.5),new THREE.Vector3(x+dx,1.31,z+dz));
    const stream=new THREE.Mesh(new THREE.TubeGeometry(path,28,r,6,false),spray);
    const ring=new THREE.Mesh(rings,foam);
    ring.position.copy(path.v2); ring.position.y=1.36;
    ring.rotation.x=-Math.PI/2;
    stream.add(ring);
    group.add(stream);
    return {stream,ring};
  }
  const jets=ZODIAC.map(({name,x,z,yaw},i)=>{
    b.at(s.x-z,s.h,s.z+x,s.ang+yaw);
    b.box(3.3,0.51,3.3,0,0.15,0,ivory);
    b.box(2.84,0.75,2.84,0,0.66,0,stone);
    b.box(3.2,0.31,3.2,0,1.4,0,ivory);
    zodiacFigure(b.detail(),name);
    const dx=Math.sin(yaw), dz=Math.cos(yaw), length=6.2+(i%6)*0.68;
    return jet(x+dx*1.14,3.82,z+dz*1.14,dx*length,dz*length,3.5,0.096);
  });
  const shell=jet(0,2.61,9.84,0,4.6,2,0.25);
  return { jets, update(hour,t,focus) {
    group.visible=Math.hypot(focus.x-s.x,focus.z-s.z)<420;
    if (!group.visible) return;
    phase.value=t;
    const noon=hour>=12 && hour<12.25, active=Math.floor((hour+1)/2)%12;
    jets.forEach(({stream,ring},i)=>{
      stream.visible=noon || i===active;
      ring.scale.setScalar(0.38+((t+i*0.13)%1)*0.94);
    });
    shell.ring.scale.setScalar(1.1+0.44*Math.sin(4*t));
  }};
}
