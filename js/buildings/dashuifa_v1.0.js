/* 长春园西洋楼 · 远瀛观与大水法。石龛朝南，+Z 是观水方向。 */
'use strict';

function buildDashuifa(b,s,scene) {
  const ivory=col(0xfff2d5),stone=col(0xe5cca7),shadow=col(0xa5805d),bronze=col(0x734c2c);
  const blue=col(0x217481),gold=col(0xd3a03e),glass=col(0x2a4753),water=col(0x379cab);
  const at=(x=0,z=0,a=0)=>b.at(s.x+x,s.h,s.z+z,a);
  const spray=new GeoBuilder().at(s.x,s.h,s.z),paths=[];
  function jet(from,to,rise,radius) {
    const source=new THREE.Vector3(...from),sink=new THREE.Vector3(...to);
    const mid=source.clone().lerp(sink,.5);mid.y+=rise;
    const path=new THREE.QuadraticBezierCurve3(source,mid,sink);
    spray.add(new THREE.TubeGeometry(path,22,radius,6),col(0xb9ecf5));
    paths.push(path);
  }
  at();
  b.box(99,.59,95,0,-.47,-2,stone);
  // 远瀛观的高台、通长露台与折角翼楼。
  b.box(75,10.6,31,0,0,-28,stone);
  for(const [x,w,depth,z] of [[0,42,16,-31],[-28,15,21,-29],[28,15,21,-29]]) {
    const h=2*COURT_FLOOR;
    at(x,z);
    b.box(w,h,depth,0,10.6,0,ivory);
    for(const y of [10.6,11.55,10+h,10.6+h]) b.box(w+1.31,.51,depth+1.15,0,y,0,y<13?shadow:stone);
    tiledRoof(b,11.26+h,w+3,depth+3,w*.67,1.07,x?4.96:6.72,blue,gold,.85);
    const d=b.detail(),count=x?3:7;
    d.box(w+.62,.34,depth+.62,0,10.6+COURT_FLOOR-.17,0,stone);
    for(let j=0;j<=count;j++) {
      const u=w*(j/count-.5);
      d.cyl(.49,.64,h-.93,u,11.2,depth/2+.63,stone,16);
      for(const y of [11,11.6,9.65+h,10.11+h]) d.box(1.61,.42,1.65,u,y,depth/2+.58,ivory);
      for(const side of [-1,1]) d.add(new THREE.TorusGeometry(.28,.11,5,14),gold,
        d.xf(u+side*.45,9.57+h,depth/2+1.17));
      if(j===count) continue;
      const cx=u+w/(2*count);
      for(const level of [0,COURT_FLOOR]) {
        archedWindow(d,cx,11.79+level,depth/2+.19,3.44,4.74,stone,glass);
        for(let k=0;k<3;k++) d.box(3.48,.075,.14,cx,12.55+level+k*.92,depth/2+.43,gold);
      }
    }
    for(const sign of [-1,1]) for(let i=-1;i<=1;i++) for(const level of [0,COURT_FLOOR])
      archedWindow(b.detail(0,0,0,sign*Math.PI/2),i*5.05,11.79+level,w/2+.12,3.27,4.74,stone,glass);
  }
  at();
  for(let i=-29;i<=29;i++) {
    const x=i*1.26;
    b.detail().cyl(.158,.227,1.51,x,10.62,-13.34,ivory,8);
    if(!(i%4)) b.detail().ball(.43,x,12.62,-13.34,ivory);
  }
  b.box(75,.39,.72,0,12.06,-13.34,ivory);
  // 露台基座和池畔的石铺装。
  for(const sign of [-1,1]) {
    for(let j=0;j<9;j++) {
      const x=sign*(16.1+2.47*j);
      const wall=b.detail(x,0,-12.35);
      wall.box(.34,10.1,.29,0,.17,0,shadow);
      wall.box(1.55,1.55,.41,1.22*sign,7.3,0,ivory,Math.PI/4);
    }
    for(let j=0;j<8;j++) {
      const x=sign*44,z=j*10.5-37;
      b.box(4.81,1.24,8.65,x,0,z,stone);
      for(let k=-1;k<=1;k++) b.detail().ball(2,x,1.69,z+2.65*k,col(0x3b6737),1,.79,1,1);
    }
  }
  // 背景石龛，扇贝放射纹与狮首。七层跌水沿台阶进入菊花式水池。
  b.box(25,12.3,4,0,0,-11,stone);
  const d=b.detail();
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/32,c=(i+1)*Math.PI/32;
    const point=(t,r)=>[r*Math.cos(t),10.6+Math.sin(t)*r,-8.63];
    d.tri([0,10.6,-9],point(a,10.8),point(c,10.8),i%2?stone:ivory);
    beam(d,point(a,10.8),point(c,10.8),.86,ivory);
    beam(d,point(a,8.03),point(c,8.03),.4,shadow);
    if(i%2===0) beam(d,point(a,1.04),point(a,7.93),.21,gold);
  }
  b.flight.at(s.x,s.h,s.z).box(23,10.4,2,0,11,-9,stone);
  d.ball(1.32,0,21.83,-8.69,gold,1,1.16,.42);
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) {
      const x=side*(9.4+j*2.14);
      d.cyl(.77,.93,11.94,x,1,-7.68,ivory,18);
      for(const y of [1,2,11.73,12.48]) d.box(2.29,.55,2.3,x,y,-7.68,stone);
      d.ball(.81,x,13.71,-7.68,gold);
    }
    for(let i=0;i<11;i++) {
      const x=side*(15+i*2.1),z=-9+.067*i*i,h=11.4-i*.85;
      b.box(2.55,h,3.2,x,0,z,stone,-side*i*.061);
      d.box(2.76,.56,3.65,x,h,z,ivory,-side*i*.061);
      d.ball(.53,x,h+1.27,z,ivory);
      if(i%2===0) d.cyl(.69,1.19,1.01,x,h+.46,z,stone,12);
    }
  }
  for(const x of [-5,0,5]) {
    const h=x?9.31:12.56;
    for(let i=0;i<14;i++) {
      const a=i*Math.PI/7;
      d.ball(.57,x+1.34*Math.sin(a),h+1.33*Math.cos(a),-7.97,shadow);
    }
    d.ball(1.38,x,h,-7.66,gold,1,1.16,.78,2);
    for(const sign of [-1,1]) {
      d.ball(.17,x+sign*.57,h+.37,-6.71,glass);
      d.ball(.53,x+sign*.36,h-.45,-6.47,stone);
    }
    d.ball(.34,x,h-.02,-6.34,bronze);
    d.ball(.46,x,h-.92,-6.42,glass);
    jet([x,h-.92,-6.13],[x,7.23,-2.21],1.2,.26);
  }
  for(let j=0;j<7;j++) {
    const z=-2.67+j*1.86,y=7.11-.86*j,w=14.8+j*1.31;
    b.box(w+1.63,y,2.1,0,0,z,ivory);
    spray.box(w,.15,2.04,0,y,z,water);
    spray.box(w,.99,.18,0,y-.89,z+1.04,col(0x81d1dd));
    for(const sign of [-1,1]) d.ball(.57,sign*(w/2+.38),y+.15,z,stone);
  }
  // 铜鹿及十只猎犬，四肢分别弯曲，喷水点跟随口鼻的位置。
  const center=22;
  b.cyl(1,1,1.2,0,0,center,ivory,48);
  b.add(new THREE.CylinderGeometry(1,1,1.06,80),stone,b.xf(0,.56,center,0,0,0,21,1,13.6));
  b.collision.at(s.x,s.h,s.z).add(new THREE.CylinderGeometry(1,1,1.6,44),stone,
    b.collision.xf(0,.81,center,0,0,0,21,1,13.6));
  spray.add(new THREE.CylinderGeometry(1,1,.12,80),water,spray.xf(0,1.17,center,0,0,0,20.6,1,13.27));
  for(let i=0;i<84;i++) {
    const a=i*Math.PI/42;
    d.ball(.83,21*Math.sin(a),1.18,center+13.61*Math.cos(a),ivory,1,.61,1,1);
  }
  function animal(x,z,a,deer) {
    const scale=deer?1.62:.95,coat=deer?gold:bronze;
    const fig=new GeoBuilder();
    const sy=deer?2:1.31,neck=deer?3.47:1.87;
    fig.ball(1,0,sy,0,coat,.53,.61,1.26,2);
    beam(fig,[0,sy,.74],[0,neck,1.25],.58,coat,.62);
    fig.ball(.56,0,neck,1.39,coat,.8,.94,1.17,2);
    fig.ball(.34,0,neck-.12,1.93,coat,.92,.78,1.41);
    fig.ball(.163,0,neck-.08,2.29,glass);
    for(const sign of [-1,1]) {
      fig.ball(.081,.377*sign,neck+.12,1.62,glass);
      fig.cone(.16,.6,sign*.32,neck+.23,1.24,coat,8);
      for(const v of [-1,1]) {
        const knee=[sign*.32,sy*.51,v*.69-sign*.33];
        beam(fig,[sign*.31,sy,v*.67],knee,.231,coat);
        beam(fig,knee,[sign*.36,.09,v*.9+sign*.41],.153,coat);
        fig.ball(.164,sign*.36,.11,v*.9+sign*.41,bronze,1,.72,1.68);
      }
      if(deer) {
        beam(fig,[sign*.21,neck+.28,1.26],[sign*1.14,neck+1.67,.53],.141,gold);
        for(let j=0;j<3;j++) beam(fig,[sign*(.33+j*.29),neck+.47+j*.43,1.18-j*.23],
          [sign*(.47+j*.41),neck+1.28+j*.44,1.32-j*.19],.097,gold);
      }
    }
    beam(fig,[0,sy,-.86],[0,sy+.47,-1.84],.17,coat);
    if(!deer) beam(fig,[0,sy+.47,-1.84],[.35,sy+1.13,-1.53],.15,coat);
    b.cyl(1.32*scale,1.58*scale,.76,x,1.2,z,shadow,14);
    const start=d.c.length;
    d.add(fig.geometry(),coat,d.xf(x,1.93,z,a,0,0,scale,scale,scale));
    for(let j=0;j<fig.c.length;j++) d.c[start+j]=fig.c[j];
    if(!deer) jet([x+Math.sin(a)*2.2*scale,1.93+scale*(neck-.17),z+Math.cos(a)*2.2*scale],
      [x*.26,1.25,center+(z-center)*.3],5.8,.087);
  }
  animal(0,center,-.66,true);
  for(let i=0;i<10;i++) {
    const a=(i+.5)*Math.PI/5,x=16.8*Math.sin(a),z=9.57*Math.cos(a);
    animal(x,center+z,Math.atan2(-x,-z),false);
  }
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    jet([-1.22,8.22,center+1.41],[9*Math.sin(a),1.27,center+7.35*Math.cos(a)],10.5,.09);
  }
  for(const sign of [-1,1]) {
    const x=sign*31,z=21;
    b.cyl(7.53,7.92,1.34,x,0,z,ivory,32);
    b.cyl(.85,1.41,16,x,1.32,z,stone,16);
    spray.cyl(7.22,7.22,.14,x,1.34,z,water,36);
    for(let j=0;j<13;j++) {
      const r=5.9-j*.376,h=2.8+j*1.12;
      d.cyl(r,r*.59,.64,x,h,z,ivory,30);
      d.cyl(r+.1,r+.1,.124,x,h+.65,z,gold,30);
      spray.cyl(r,r,.08,x,h+.77,z,water,30);
      for(let i=0;i<9;i++) {
        const a=i*Math.PI*2/9+j*.43,pt=(v,y)=>[x+Math.sin(a)*v,y,z+Math.cos(a)*v];
        jet(pt(r,h+.8),pt(r+.36,j?h-.37:1.44),.49,.061);
      }
    }
    jet([x,17.26,z],[x+1.28,16.98,z],9.35,.21);
  }
  // 所有水柱、水帘合批，流动高光按世界高度下落，水滴沿各自抛物线运动。
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.81,side:THREE.DoubleSide});
  if(THREE.TSL) mat.userData.waterJets=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=WIND.time;
    shader.uniforms.ripples=SAND.noise;
    shader.vertexShader='varying vec3 jetPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n jetPos=position;');
    shader.fragmentShader='varying vec3 jetPos; uniform float clock; uniform sampler2D ripples;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 q=vec2(jetPos.x+.73*jetPos.z,jetPos.y-.56*jetPos.z);
      float flow=texture2D(ripples,q*.094+vec2(clock*.019,clock*.17)).g;
      float lace=texture2D(ripples,q*.234+vec2(.026,.23)*clock).g;
      diffuseColor.rgb+=.22*(flow-.5)+.11*(lace-.5)+.19*smoothstep(.68,.84,flow*.54+lace*.46);
      `);
  };
  const mesh=spray.mesh(mat,false);
  mesh.name='大水法 · 石龛跌水与双塔';scene.add(mesh);
  const drops=new THREE.BufferGeometry(),xyz=new THREE.BufferAttribute(new Float32Array(paths.length*6*3),3);
  drops.setAttribute('position',xyz);
  const beads=new IslandPoints(drops,new THREE.PointsMaterial({size:.152,color:0xffffff,transparent:true,opacity:.87}));
  beads.frustumCulled=false;beads.position.set(s.x,s.h,s.z);scene.add(beads);
  const point=new THREE.Vector3();
  return {paths,update(t,focus) {
    mesh.visible=beads.visible=Math.hypot(focus.x-s.x,focus.z-s.z)<790;
    if(!beads.visible)return;
    paths.forEach((path,i)=>{
      for(let j=0;j<6;j++) {
        const k=i*6+j;
        path.getPoint((t*(i<21?.54:1.29)+k*.1717)%1,point);
        xyz.setXYZ(k,point.x+.105*Math.cos(k),point.y+.093,point.z+.134*Math.sin(k));
      }
    });
    xyz.needsUpdate=true;
  }};
}
