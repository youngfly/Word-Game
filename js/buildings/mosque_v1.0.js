/* 云端漫游 v1.0 · 清真寺、穹顶、宣礼塔与喷泉 */
'use strict';

// ---------- 清真寺：穹顶大殿、宣礼塔、庭院回廊、净礼喷泉 ----------
function mosqueMarbleFloor() {
  // 4×4 块石板共用一张纹理，逐块错开纹理采样位置与走向。
  const size=512, pixels=new Uint8ClampedArray(size*size*4);
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const tx=i>>7, tz=j>>7, u=((i&127)+.5)/128, v=((j&127)+.5)/128;
    const seed=hash2(tx+17,tz);
    const x=tx*5+u, z=tz*5+v;
    const cloud=fbm(x*3,z*3,6);
    const drift=fbm(x*1.6,z*1.6,6)-.5;
    const phase=u*(seed>.5?1:-1)+v*.68+seed*8+drift*.88;
    const d=Math.abs(phase-Math.round(phase));
    const vein=(1-smoothstep(0,.026,d))*42+(1-smoothstep(0,.135,d))*19;
    const seam=Math.min(u,v,1-u,1-v)<.008;
    const shade=seam?68:seed*9+(cloud-.5)*32+vein*(.45+cloud);
    const p=(j*size+i)*4;
    pixels[p]=251-shade;
    pixels[p+1]=249-shade*.94;
    pixels[p+2]=243-shade*.78;
    pixels[p+3]=255;
  }
  const map=new THREE.DataTexture(new Uint8Array(pixels.buffer),size,size);
  map.encoding=THREE.sRGBEncoding;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(36/4,29/4);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(72,58),new THREE.MeshPhongMaterial({
    map, specular:0x222222, shininess:38
  }));
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  return floor;
}

function mosqueFountain(scene,b,stone,gold,pool) {
  // 以池面为局部零点，沿用八角池的碰撞底座。
  const trim=b.detail(0,1.8,0);
  const rim=[[6.44,-.28],[6.64,-.19],[6.64,.09],[6.51,.22],[5.73,.22],[5.58,.1],[5.58,-.27]];
  trim.add(new THREE.LatheGeometry(rim.map(p=>new THREE.Vector2(...p)),8),stone);
  trim.cyl(6.61,6.61,.065,0,-.35,0,gold,8);
  trim.cyl(.47,.92,1.12,0,-.06,0,stone,16);
  trim.cyl(.68,.68,.13,0,.96,0,gold,16);
  trim.cyl(1.55,.53,.64,0,1.09,0,stone,16);
  trim.cyl(1.58,1.58,.09,0,1.73,0,gold,16);
  trim.cyl(1.48,1.48,.05,0,1.82,0,pool,32);
  trim.cyl(.28,.53,.42,0,1.87,0,gold,16);

  const group=new THREE.Group();
  group.name='穹顶大殿 · 庭院喷泉';
  group.position.set(trim.ox,trim.oy,trim.oz);
  group.scale.setScalar(trim.unit);
  scene.add(group);
  const water=new THREE.MeshPhongMaterial({color:0x92e5fa,specular:0xffffff,
    shininess:46,transparent:true,opacity:.78,depthWrite:false});
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.087,.21,1,12).translate(0,.5,0),water);
  core.position.y=2.25;
  group.add(core);
  const jets=[];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8, x=Math.sin(a), z=Math.cos(a), outer=i%2===0;
    const point=(r,h)=>new THREE.Vector3(x*r,h,z*r);
    if(outer) trim.cyl(.14,.25,.17,x*5.16,-.04,z*5.16,gold,10);
    else trim.ball(.34,x*1.22,1.58,z*1.22,stone,1,1.03,1,1);
    // 外圈向内喷，花盏向外洒水。控制点决定抛物线的高度。
    const path=outer?
      new THREE.QuadraticBezierCurve3(point(5.16,0),point(3.65,5),point(2.14,0)):
      new THREE.QuadraticBezierCurve3(point(1.36,1.86),point(2.76,2.92),point(4.16,0));
    const stream=new THREE.Mesh(new THREE.TubeGeometry(path,32,outer?.055:.069,7),water);
    group.add(stream);
    jets.push({path,stream,outer,a});
  }
  const foam=new THREE.MeshBasicMaterial({color:0xe2fbff,transparent:true,opacity:.8,depthWrite:false});
  const drops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),foam,16*16+96);
  const rings=new THREE.InstancedMesh(new THREE.RingGeometry(.93,1,32).rotateX(-Math.PI/2),foam,32);
  for(const mesh of [drops,rings]){
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  const p=new THREE.Vector3(), matrix=new THREE.Matrix4();
  function update(t,focus){
    group.visible=Math.hypot(focus.x-group.position.x,focus.z-group.position.z)<480;
    if(!group.visible)return;
    const height=3.35+.68*Math.sin(t*1.52)+.28*Math.sin(t*2.7);
    core.scale.y=height;
    let n=0;
    function bead(x,y,z,r){
      drops.setMatrixAt(n++,matrix.makeScale(r,r*1.42,r).setPosition(x,y,z));
    }
    // 主喷顶端散开的水珠沿重力轨迹回落。
    for(let i=0;i<96;i++){
      const f=(t*.62+i*.618)%1, a=i*2.4, r=(.22+hash2(i,1)*1.1)*f;
      const h=2.25+height*(.78+.22*hash2(i,2));
      bead(r*Math.sin(a),h+.87*f-(h-.99)*f*f,r*Math.cos(a),.027+.046*(1-f));
    }
    jets.forEach(({path,stream,outer,a},i)=>{
      const scale=outer?1+.21*Math.sin(t*1.52+2*a):1;
      stream.scale.y=scale;
      for(let j=0;j<12;j++){
        const f=(t*(outer ? .48 : .72)+j/12+i*.37)%1;
        path.getPoint(f,p);
        const spread=.04+.105*f*f;
        bead(p.x+spread*Math.cos(j*4),p.y*scale,p.z+spread*Math.sin(j*4),.037);
      }
      const end=path.v2;
      for(let j=0;j<4;j++){
        const f=(t*2.3+j*.25+a)%1;
        bead(end.x+.38*f*Math.cos(j*2+a),.94*f*(1-f),end.z+.38*f*Math.sin(j*2+a),.043);
      }
      for(let j=0;j<2;j++){
        const f=(t*.91+j*.5+i*.31)%1, r=.08+.65*f;
        rings.setMatrixAt(i*2+j,matrix.makeScale(r,1,r).setPosition(end.x,.018,end.z));
      }
    });
    drops.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
  }
  update(0,group.position);
  return {update};
}

function buildMosque(b, s, scene) {
  const k=s.scale, y=s.h-.3*k;
  const WALL = col(0xf7f1e4), WALL_D = col(0xe3d9c4), DOME = col(0xfffdf7), DOME_L = col(0xf6f4ef);
  const PAVE = col(0xf6f2e9), DARK = col(0x3d4a52), GREEN = col(0x2f7d5b);
  const A = (lx, lz, ry = 0) => b.at(s.x+lx*k,y,s.z+lz*k,ry,k);
  // 谢赫扎耶德大清真寺的白色洋葱穹顶、金色新月与叶形柱头。
  const pearl=col(0xfffcf2), brass=col(0xce9c43), pool=col(0x269eaf);
  // 独立湖心石台。保留水面和湖床，步行与船只共用台面的实际轮廓。
  b.at(s.x,s.h,s.z);
  const baseDepth=s.h-LAKES[1].level+LAKES[1].depth+1;
  function terrace(width,back,front) {
    const w=width*k, d=(front-back)*k, z=(front+back)*k/2;
    b.deck(w,d,0,0,z);
    b.box(w-.72,baseDepth-.62,d-.72,0,-baseDepth,z,col(0xc6baa3));
    b.box(w-.2,.18,d-.2,0,-.62,z,GREEN);
    b.box(w,.44,d,0,-.44,z,PAVE);
    for(const side of [-1,1]) {
      b.box(.45,.035,d,side*(w/2-1.2),0,z,GREEN);
      b.box(.13,.035,d,side*(w/2-1.7),0,z,brass);
    }
  }
  terrace(112,-54,65);
  terrace(54,65,81);
  // 临水边沿的嵌石线在正门处断开，留出靠船入口。
  for(const sign of [-1,1]) {
    for(const [x,z,w] of [[28,-53.4,56],[41.5,64.4,29],[15.5,80.4,23]]) {
      b.box(w*k,.04,.45,sign*x*k,0,z*k,GREEN);
      b.box(w*k,.04,.13,sign*x*k,0,z*k-Math.sign(z)*.5,brass);
    }
  }
  function finial(x,y0,z,k=1) {
    const a=b.overhead(x,y0,z);
    a.cyl(.073*k,.15*k,2.56*k,0,0,0,brass,12);
    for(let i=0;i<3;i++) a.ball((.48-.103*i)*k,0,(.31+.67*i)*k,0,brass,1,.88,1,1);
    const crescent=t=>[(.66*Math.cos(t))*k,(2.99+.66*Math.sin(t))*k,0];
    for(let i=0;i<18;i++) {
      const t=1.04+4.19*i/18;
      beam(a,crescent(t),crescent(t+4.19/18),k*(.048+.14*Math.sin(i*Math.PI/18)),brass);
    }
  }
  function dome(x,y0,z,r,color) {
    const profile=[[.91,0],[1,.12],[1.035,.29],[1,.47],[.88,.68],[.69,.859],[.42,1.005],[.18,1.13],[.06,1.23],[0,1.25]];
    const a=b.overhead(x,y0,z);
    a.add(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([u,v])=>new THREE.Vector2(u*r,v*r))).getPoints(r>4?28:13),r>4?52:20),color);
    a.cyl(r*.98,r*1.02,r*.081,0,-.036*r,0,pearl,32);
    a.cyl(r*.98,r*.98,.128,0,0,0,brass,32);
    a.cyl(.095*r,.196*r,.117*r,0,1.118*r,0,brass,24);
    finial(x,y0+1.215*r,z,clamp(r*.121,.28,1.43));
    if(r>4) for(let i=0;i<20;i++) {
      const angle=i*Math.PI/10,face=b.detail(x,y0,z,angle);
      archedWindow(face,0,-.27*r,r+.13,r*.122,r*.234,WALL_D,DARK);
      face.cyl(.086,.14,.29*r,r*.13,-r*.29,r*.993,brass,8);
    }
  }
  function capital(x,z) {
    const d=b.detail(x,0,z);
    d.cyl(.91,1.02,.62,0,.43,0,WALL_D,12);
    d.cyl(.59,.71,4.49,0,1,0,pearl,16);
    for(const y of [1.05,4.61,5.23]) d.cyl(.72,.72,.16,0,y,0,brass,16);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5,u=Math.sin(a),v=Math.cos(a);
      d.tri([u*.59,4.69,v*.59],[u*1.14-.26*v,6.31,v*1.14+.26*u],
        [u*1.14+.26*v,6.31,v*1.14-.26*u],brass);
      d.ball(.108,u*.69,2.3+.43*Math.cos(a*2),v*.69,i%2?GREEN:brass,1,2,1,0);
    }
  }
  // 庭院与净礼喷泉
  A(0, 30);
  b.box(72, 0.4, 58, 0, 0, 0, PAVE);
  // 石面介于原碰撞台面与花枝嵌石之间。
  const floor=mosqueMarbleFloor();
  floor.scale.setScalar(k);
  floor.position.set(s.x,y+.412*k,s.z+30*k);
  scene.add(floor);
  // 院坪上的花枝嵌石。每片叶由两色石材拼出。
  const mosaic=b.detail();
  for(const sign of [-1,1]) for(let i=0;i<7;i++) {
    const x=sign*(23+Math.cos(i*1.71)*4),z=(i-3)*7.1;
    for(let j=0;j<9;j++) {
      const a=j*2*Math.PI/9+i*.46,u=Math.sin(a),v=Math.cos(a);
      const mid=[x,.437,z],end=[x+u*3.12,.437,z+v*3.12];
      mosaic.tri(mid,[x+u*1.47+v*.53,.437,z+v*1.47-u*.53],end,i%3?col(0xb87956):pool);
      mosaic.tri(mid,end,[x+u*1.47-v*.53,.437,z+v*1.47+u*.53],i%3?brass:GREEN);
    }
    mosaic.cyl(.44,.44,.022,x,.439,z,brass,12);
    if(i) beam(mosaic,[x,.425,z],[sign*(23+Math.cos((i-1)*1.71)*4),.425,z-7.1],.15,GREEN,.018);
  }
  for(const sign of [-1,1]) {
    b.box(9.83,.49,87,sign*44,0,-19, WALL_D);
    b.box(8.82,.12,85.8,sign*44,.48,-19,pool);
    for(let j=-5;j<=5;j++) b.detail().box(8.8,.015,.05,sign*44,.6,-19+j*7.7,pearl);
  }
  b.cyl(6.5, 7, 1.2, 0, 0.4, 0, WALL_D, 8);
  b.cyl(5.6, 5.6, 0.3, 0, 1.5, 0, pool, 8);
  const fountain=mosqueFountain(scene,b,pearl,brass,pool);

  // 主殿：台基 + 殿身 + 鼓座 + 大穹顶 + 四角小穹顶
  A(0, -22);
  b.box(52, 1.4, 44, 0, 0, 0, WALL_D);
  b.box(46, 16, 38, 0, 1.4, 0, WALL);
  b.box(48, 1.6, 40, 0, 17.4, 0, WALL_D);
  b.cyl(13, 13.5, 4, 0, 19, 0, WALL, 20);
  dome(0, 23, 0, 13, DOME);
  for(const sx of [-1,1]) {
    b.cyl(3.85,4,2,sx*19,19,0,WALL,22);
    dome(sx*19,21,0,3.95,pearl);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cyl(5, 5, 2.4, sx * 17, 19, sz * 13, WALL, 14);
    dome(sx * 17, 21.4, sz * 13, 5, DOME_L);

  }
  for (let i = 0; i < 4; i++) {
    const face = b.detail(0,0,0,i*Math.PI/2);
    const depth = i%2 ? 23 : 19;
    for (let k = -3; k <= 3; k++) {
      if (!i && Math.abs(k) < 2) continue;
      const x = k*(i%2 ? 5.4 : 6.63);
      archedWindow(face,x,4.1,depth+0.08,2.86,6.43,WALL_D,DARK);
      archedWindow(face,x,12.6,depth+0.08,1.84,3.54,WALL_D,DOME);
    }
    face.box(i%2 ? 38.4 : 46.4,0.48,0.42,0,11.21,depth,DOME);
    face.box(i%2 ? 38.4 : 46.4,0.13,0.45,0,11.74,depth,P.gold);
  }

  // 正面伊万门：尖拱门廊
  A(0, -2);
  b.box(18,22,2,0,1.4,-2,WALL);
  for (const s of [-1,1]) {
    b.box(4,22,5.7,s*7,1.4,0.3,WALL);
    b.box(0.74,21.9,0.32,s*8.12,1.48,3.18,DOME);
    b.box(0.69,11.4,0.38,s*5.38,1.44,3.22,DOME);
    for (let k = 0; k < 10; k++) b.box(1.17,1.17,0.28,s*6.77,2.2+k*2.02,3.18,k%2 ? brass : WALL_D);
  }
  arcade(b,0,12.86,0.97,5,7.74,4.4,WALL,DOME,true);
  b.box(10,2.34,4.38,0,21.06,0.97,WALL);
  b.box(17.12,0.58,0.44,0,22.24,3.16,DOME);
  archedWindow(b.detail(),0,1.43,-0.84,7.2,13.4,WALL_D,DARK);
  for (let i = 0; i < 4; i++) b.box(12-i*0.44,.34+i*.29,1.43,0,.28,6.9-i*1.33,WALL_D);
  b.box(18.6, 1, 6.6, 0, 23.4, 0, WALL_D);
  dome(0,24.4,0,3.45,pearl);
  const screen=b.detail();
  for(let n=-6;n<=6;n++) {
    const x=n*.5,h=10.3+Math.sqrt(12.25-x*x);
    screen.box(.059,h,.12,x,1.43,-.46,brass);
  }
  for(let j=0;j<8;j++) for(const sign of [-1,1])
    beam(screen,[-3.36,4.7+j*.92+sign*2.62,-.41],[3.36,4.7+j*.92-sign*2.62,-.41],.043,brass);
  for(const sign of [-1,1]) for(let i=0;i<4;i++){
    const x=sign*(10.4+4.42*i);
    // 支柱对齐相邻两道拱的拱脚，最里侧收进门柱。
    const foot=x+sign*2.21;
    b.cyl(.55,.68,5.1,foot,1.4,3.5,WALL,16);
    const trim=b.detail();
    trim.cyl(.78,.85,.42,foot,1.4,3.5,WALL_D,16);
    trim.cyl(.75,.53,.52,foot,5.8,3.5,brass,16);
    trim.cyl(.8,.8,.14,foot,6.31,3.5,WALL_D,16);
    arcade(b.overhead(),x,6.2,3.5,2.21,3.47,.84,WALL,brass,true);
    b.overhead().box(4.45,.61,4.3,x,10.07,1.8,WALL_D);
    dome(x,10.68,1.8,2.02,pearl);
  }

  // 四座宣礼塔
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A(sx*36,sz>0?59:-46);
    b.box(6, 3, 6, 0, 0, 0, WALL_D);
    b.cyl(2.3, 2.7, 26, 0, 3, 0, WALL, 12);
    b.cyl(3.4, 3.4, 1, 0, 29, 0, WALL_D, 12);
    b.cyl(2.0, 2.3, 9, 0, 30, 0, WALL, 12);
    b.cyl(2.6, 2.6, 0.8, 0, 39, 0, WALL_D, 12);
    b.cyl(1.44,1.82,5.82,0,39.8,0,WALL,16);
    for(const y of [18,29,39.8,45.5]){
      const radius=y<=29?3.46:y===39.8?2.91:2.13;
      b.cyl(radius,radius*.71,.96,0,y-.91,0,WALL_D,24);
      b.cyl(radius,radius,.17,0,y,0,brass,24);
      for(let k=0;k<20;k++) {
        const d=b.detail(0,0,0,k*Math.PI/10);
        d.box(.17,.93,.16,0,y,radius-.09,pearl);
        d.box(radius*.339,.127,.188,0,y+.91,radius-.11,WALL_D);
      }
    }
    dome(0,45.6,0,1.92,pearl);
    for (const y0 of [16,26,37]) b.cyl(y0<29 ? 2.71 : 2.31,y0<29 ? 2.71 : 2.31,0.46,0,y0,0,DOME,12);
    for (let k = 0; k < 12; k++) {
      const f = b.detail(0,0,0,k*Math.PI/6);
      f.box(0.18,1.47,0.2,0,30,3.26,WALL);
      beam(f,[0,31.43,3.26],[1.63,31.43,2.82],0.22,WALL_D);
      if (!(k%3)) archedWindow(f,0,32.43,2.23,0.98,3.64,WALL_D,DARK);
    }

  }

  // 庭院回廊与大门
  for (const sx of [-1, 1]) {
    A(sx * 36, 30);
    for (let i = 0; i < 8; i++) b.cyl(.55,.63,6,0,.4,-24.5+i*7,WALL,16);
    for(let i=0;i<8;i++) capital(0,-24.5+i*7);
    for(let i=0;i<7;i++) dome(0,7.61,-21+i*7,2.38,DOME);
    b.overhead().box(5.51, 1.2, 58, 0, 6.4, 0, WALL_D);
    for (let i = 0; i < 7; i++) arcade(b.overhead(0,0,-21+i*7,Math.PI/2),0,3.06,0,2.7,2.92,1.6,WALL,WALL_D,true);
  }
  A(0, 59);
  for (let i = 0; i < 10; i++) if (i !== 4 && i !== 5) b.cyl(.55,.63,6,-31.5+i*7,.4,0,WALL,16);
  for(let i=0;i<10;i++) if(i!==4&&i!==5) capital(-31.5+i*7,0);
  for(let i=0;i<9;i++) if(i!==3&&i!==4&&i!==5) dome(-28+i*7,7.61,0,2.41,DOME);
  b.overhead().box(72,1.2,5.43,0,6.4,0,WALL_D);
  for (let i = 0; i < 9; i++) if (i !== 3 && i !== 4 && i !== 5) arcade(b.overhead(),-28+i*7,3.06,0,2.83,2.92,1.6,WALL,WALL_D,true);
  for(const side of [-1,1]){
    arcade(b.overhead(),side*8.1,3.06,0,1.83,2.92,1.6,WALL,WALL_D,true);
    dome(side*8.1,7.61,0,1.75,DOME);
  }
  for (const s of [-1,1]) b.box(2,12,5,s*5.25,0,0,WALL);
  arcade(b.overhead(),0,6.8,0,4.25,4.74,5,WALL,DOME,true);
  b.overhead().box(12.6,0.8,5.6,0,12,0,WALL_D);
  dome(0,12.8,0,3.23,pearl);

  // 棕榈与绿植
  const rng = mulberry32(1912);
  for (const [lx, lz] of [[-52, 10], [52, 10], [-52, 52], [52, 52], [-20, 76], [20, 76]]) palmTree(b,s.x+lx*k,s.h,s.z+lz*k,rng()*6.283,(9+rng()*3)*k);
  for (const [lx, lz] of [[-44, -44], [44, -44]]) roundTree(b,s.x+lx*k,s.h,s.z+lz*k,1.4*k,GREEN);
  return fountain;
}
