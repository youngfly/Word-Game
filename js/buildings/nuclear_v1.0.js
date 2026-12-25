/* 云端漫游 · 镜湖新城东南郊 · 星环核电站 */
'use strict';

function buildNuclearStation(b,s,scene) {
  b.updateWindFarm=buildStationWindFarm(b,scene);
  const enamel=col(0xe4ebe9),pearl=col(0xf7f8f3),concrete=col(0xb4bdbe),steel=col(0x596e7c);
  const blue=col(0x226585),aqua=col(0x29acb2),glass=col(0x35718c),amber=col(0xf8a438);
  const asphalt=col(0x52616a),lawn=col(0x7db447);
  const graphite=col(0x344a59),alloy=col(0x93a9b4),safety=col(0xffbc47);
  const signs=streetLettering(scene,s,[['星 环 核 电 站','#17455d'],['星环  ·  01','#195672'],
    ['能源展厅','#226568'],['汽轮机厂房','#225774']],'星环核电站 · 标识');
  const at=(x,z)=>b.at(s.x+x,s.h,s.z+z);
  const tau=Math.PI*2;
  // 环形走台和斜撑在远景保留轮廓，细栏杆随附近建筑细节一起显示。
  function gallery(body,d,y,r,reach,count,rail) {
    body.cyl(r,r+.08,.28,0,y-.42,0,graphite,count);
    body.cyl(r+.08,r+.08,.14,0,y-.14,0,alloy,count);
    const edge=(a,h,offset=0)=>[(r-.12-offset)*Math.sin(a),y+h,(r-.12-offset)*Math.cos(a)];
    for(let i=0;i<count;i++) {
      const a=tau*i/count,f=tau*(i+1)/count;
      d.box(.11,1.36,.11,...edge(a,0),steel,a);
      for(const h of [.62,1.32]) beam(d,edge(a,h),edge(f,h),.096,rail);
      if(i%2===0) beam(d,edge(a,-.37,.14),edge(a,-reach-.48,reach),.24,steel);
    }
  }
  at(0,0);
  b.box(264,.34,204,0,-.24,0,concrete);
  // 环路、中央入口和两侧的绿化隔离带
  for(const side of [-1,1]) {
    b.box(14,.11,160,side*113,.09,4,asphalt);
    b.box(14,.11,76,side*40,.09,-31,asphalt);
    b.box(14,.11,62,side*20,.09,57,asphalt);
    beam(b,[side*40,.165,5],[side*20,.165,28],14,asphalt,.1);
    for(const [x,z] of [[40,7],[20,26]]) b.cyl(7,7,.09,side*x,.11,z,asphalt,24);
    const marks=b.detail();
    for(let k=-6;k<=7;k++) {
      marks.box(.25,.04,5,side*113,.2,k*10,pearl);
      if(k<=0 || k>=3) marks.box(.25,.04,5,side*(k<=0?40:20),.2,k*10,pearl);
    }
    beam(marks,[side*32,.24,14],[side*28,.24,19],.25,pearl,.04);
    b.lawn(110,.09,19,side*69,.09,-88,lawn);
    for(let k=0;k<10;k++) {
      const x=side*(22+k*10);
      b.plant(k%3?'cypress':'round',s.x+x,s.h+.12,s.z-89,.69,k);
    }
  }
  for(const z of [-69,87]) b.box(238,.13,14,0,.1,z,asphalt);
  b.box(21,.17,53,0,.09,-76,asphalt);
  for(let k=-4;k<=4;k++) b.detail().box(1,.04,4,k*2,.26,-80,pearl);
  // 后场水罐、检修廊及环路照明。
  b.box(20,.52,52,0,0,49,steel);
  for(const z of [34,51,68]) {
    b.cyl(7,7,9,0,.5,z,enamel,32);
    b.cyl(7.1,7.1,1.2,0,6,z,aqua,32);
    b.cyl(5.7,7,1.3,0,9.5,z,concrete,32);
    b.cyl(1.3,1.3,.6,0,10.8,z,steel,16);
    for(let j=0;j<12;j++) b.detail().box(1.1,.08,.23,0,1+j*.72,z+7,steel);
  }
  for(const side of [-1,1]) {
    for(let j=0;j<4;j++) {
      const x=side*123,z=-65+j*46;
      b.cyl(.17,.29,11,x,0,z,steel,8);
      beam(b.overhead(),[x,11,z],[x-side*3,12,z],.19,steel);
      b.overhead().glowBox(1.8,.34,.81,x-side*3,11.85,z,P.lamp);
    }
    for(let j=0;j<2;j++) {
      const z=48+j*5;
      beam(b.overhead(),[side*5,7,z],[side*43,7,z],1.1,j?steel:aqua);
    }
  }
  for(const side of [-1,1]) {
    for(const [x,z,len,yaw] of [[side*72,-100,116,0],[side*130,0,200,Math.PI/2],[side*65,100,130,0]]) {
      b.box(len,1.52,.58,x,.09,z,concrete,yaw);
      const d=b.detail(x,0,z,yaw);
      for(let j=0;j<=len;j+=4) d.box(.21,2.9,.21,j-len/2,.12,0,steel);
      for(const h of [1.72,2.27,2.89]) d.box(len,.11,.12,0,h,0,steel);
    }
    b.box(2.4,6,3,side*13,0,-100,blue);
    b.glowBox(.27,4,.14,side*13,1,-101.56,P.lamp);
  }
  b.overhead().box(29,4.2,3.3,0,5.9,-100,blue);
  b.overhead().box(30,.52,3.9,0,10,-100,aqua);
  signs.add(0,0,8,-101.69,16,3.76,Math.PI);

  // 中央圆筒与半球顶，肋条沿穹顶收束。
  at(0,-15);
  b.cyl(30,31,3,0,0,0,steel,64);
  b.cyl(25,25,35,0,3,0,enamel,64);
  const dome=b.overhead(),trim=b.detail();
  const domePoint=(a,t,offset=0)=>[(25.1+offset)*Math.cos(t)*Math.cos(a),
    38+(21+offset)*Math.sin(t),(25.1+offset)*Math.cos(t)*Math.sin(a)];
  for(let j=0;j<20;j++) {
    const t=j*Math.PI/40,next=(j+1)*Math.PI/40;
    for(let k=0;k<96;k++) {
      const a=k*tau/96,f=(k+1)*tau/96;
      const p=domePoint(a,t),q=domePoint(a,next);
      const tint=pearl.clone().lerp(alloy,.044*((Math.floor(j/4)+Math.floor(k/4))%3));
      if(j===19) dome.tri(p,q,domePoint(f,t),tint);
      else panel(dome,p,q,domePoint(f,next),domePoint(f,t),tint);
      if(k%4===0 && j<18) beam(trim,domePoint(a,t,.06),domePoint(a,next,.06),.16,alloy);
      if(j%4===0) beam(trim,domePoint(a,t,.06),domePoint(f,t,.06),.105,alloy);
    }
  }
  for(const [h,w,c] of [[3,4,blue],[7,1,aqua],[28,1.1,aqua],[29.1,5,blue],[36,1.8,steel]]) {
    dome.cyl(25.42,25.42,w,0,h,0,c,64);
  }
  gallery(dome,trim,37.98,27.25,2.5,64,safety);
  gallery(dome,trim,27.65,26.72,2,64,pearl);
  gallery(dome,trim,59.52,5.5,1.6,20,safety);
  dome.cyl(2.42,2.75,1.72,0,59.52,0,pearl,28);
  dome.cyl(2.62,2.62,.24,0,61.24,0,blue,28);
  dome.cyl(.095,.19,3.6,0,61.48,0,steel,10);
  dome.glowBox(.45,.64,.45,0,65.08,0,P.roofRed);
  // 两道沿弧面铺设的窄梯，扶手高出踏步。
  for(const a of [-.88,2.26]) {
    const step=(j,side,h)=>{
      const p=domePoint(a,j*Math.PI/90,h);
      p[0]-=side*.73*Math.sin(a);p[2]+=side*.73*Math.cos(a);
      return p;
    };
    for(let j=0;j<40;j++) {
      beam(trim,step(j,-1,.27),step(j,1,.27),.31,steel,.12);
      for(const side of [-1,1]) {
        beam(trim,step(j,side,.24),step(j+1,side,.24),.15,steel);
        beam(trim,step(j,side,1.26),step(j+1,side,1.26),.095,safety);
        if(j%4===0) beam(trim,step(j,side,.23),step(j,side,1.26),.11,steel);
      }
    }
  }
  for(let k=0;k<32;k++) {
    const a=k*tau/32;
    const bay=b.detail(25*Math.sin(a),0,25*Math.cos(a),a);
    bay.box(.55,19.2,.78,0,8,0,concrete);
    bay.box(.98,.65,1.04,0,7.92,0,alloy);
    bay.box(.92,.78,1.04,0,25.94,0,alloy);
    bay.box(.11,4.82,.12,0,29.14,.44,glass);
    if(k%4===0) bay.glowBox(2.1,.28,.2,0,35.03,.28,P.lamp);
    if(k<14||k>18) {
      for(const y of [12,18,24]) bay.box(4.78,.09,.18,2.39,y,-.2,alloy,Math.PI/32);
      if(k%3===0) {
        bay.box(2.76,4.7,.43,2.4,12.65,-.03,graphite,Math.PI/32);
        for(let n=0;n<10;n++) bay.box(2.64,.13,.33,2.4,13+n*.44,.14,alloy,Math.PI/32);
      }
    }
  }
  // detail() 复用同一批几何，面板局部旋转结束后回到圆筒中心。
  b.detail();
  b.box(19,10,9,0,0,-27,steel);
  b.box(20,.7,10,0,10,-27,aqua);
  trim.box(11,7,.32,0,.22,-31.6,blue);
  for(let j=1;j<11;j++) trim.box(11,.1,.18,0,.3+j*.61,-31.8,concrete);
  signs.add(1,0,8.57,-46.56,10,2.3,Math.PI);
  dome.box(21,.46,4.5,0,7.04,-33,graphite);
  dome.box(21,.2,4.56,0,7.45,-33,aqua);
  for(const side of [-1,1]) {
    b.box(.65,7.1,.65,side*8.84,0,-34.27,alloy);
    trim.box(2.26,3.63,.25,side*7.18,.1,-31.65,graphite);
    trim.box(1.65,1.56,.16,side*7.18,1.67,-31.82,P.glass);
    trim.glowBox(2.6,.21,.18,side*7.18,4.4,-31.8,P.lamp);
    for(let n=0;n<3;n++) {
      const x=side*(6.08+n*1.23);
      trim.cyl(.17,.21,1.24,x,0,-36.31,safety,10);
      trim.cyl(.19,.2,.26,x,.72,-36.31,graphite,10);
    }
    for(let k=0;k<5;k++) trim.box(5.4,.04,.33,side*8.78,.13,-38-k*1.26,pearl,side*.42);
  }
  // 立面上的原子轨道徽记
  for(let k=0;k<3;k++) {
    const a=k*Math.PI/3;
    const ring=t=>[7*Math.cos(t)*Math.cos(a)-2.6*Math.sin(t)*Math.sin(a),
      19+7*Math.cos(t)*Math.sin(a)+2.6*Math.sin(t)*Math.cos(a),-25.59];
    for(let j=0;j<32;j++) beam(trim,ring(j*tau/32),ring((j+1)*tau/32),.34,blue);
  }
  trim.ball(1.33,0,19,-25.67,amber,1,1,.46,2);

  // 两侧厂房与展厅
  for(const side of [-1,1]) {
    const x=side*77,h=side>0?24:14;
    at(x,-31);
    b.box(52,h,48,0,0,0,enamel);
    b.box(53,1.15,49,0,h,0,steel);
    b.box(52.5,2,48.5,0,h-2,0,blue);
    const d=b.detail();
    // 厂房检修管线、抱箍和分层铝板。
    for(const side of [-1,1]){
      for(let k=0;k<3;k++){
        const pipeX=side*(21+k*.83);
        d.cyl(.22,.22,h-1,pipeX,.36,-24.81,k===0?amber:alloy,10);
        for(let y=1;y<h-1;y+=3) d.cyl(.3,.3,.18,pipeX,y,-24.81,steel,10);
      }
      for(let k=-5;k<=5;k++){
        d.box(.16,h-2,.44,4*k+1.95,.2,24.33*side,alloy);
        for(let i=0;i<4;i++) d.box(3.5,.11,.48,4*k+1.95,h-1.69+.36*i,24.4*side,steel);
      }
      for(const y of [6.56,h-2.38]) d.box(51,.29,1,0,y,side*24.55,steel);
    }
    for(let j=0;j<2;j++) {
      const y=3+j*(h-9);
      d.box(50,3.42,48.4,0,y,0,glass);
      for(const sign of [-1,1]) d.box(.2,3.42,46,26*sign,y,0,glass);
    }
    for(let k=-6;k<=6;k++) {
      d.box(.48,h-2,49,k*4,0,0,concrete);
      if(k%2===0) {
        d.box(5,1.7,12,k*3.2,h+1,0,concrete);
        for(const dz of [-3,3]) {
          const u=k*3.2;
          d.cyl(1.84,1.84,.26,u,h+2.7,dz,graphite,20);
          for(let f=0;f<4;f++) d.box(3.48,.12,.27,u,h+3,dz,alloy,f*Math.PI/4);
          d.cyl(.51,.51,.27,u,h+2.96,dz,enamel,10);
        }
      }
    }
    for(let j=-5;j<=5;j++) for(const sign of [-1,1])
      d.box(.5,h-2,.44,26*sign,0,j*4,concrete);
    b.box(15,7.8,4,0,0,-25,blue);
    d.box(11,4,.4,0,.15,-27,glass);
    signs.add(side>0?3:2,x,5.96,-58.08,13.4,3.16,Math.PI);
    const over=b.overhead();
    // 管廊跨越环路，支柱落在两端的台基上。
    const rack=(u,y,dz)=>[-side*u,y,dz];
    for(const dz of [.36,3.64]) {
      for(const y of [5.68,10.48]) beam(over,rack(26,y,dz),rack(58,y,dz),.31,graphite);
      for(let k=0;k<8;k++) {
        const u=26+k*4;
        beam(d,rack(u,5.68,dz),rack(u,10.48,dz),.18,steel);
        beam(d,rack(u,k%2?5.68:10.48,dz),rack(u+4,k%2?10.48:5.68,dz),.19,alloy);
        beam(d,rack(u,11.66,dz),rack(u+4,11.66,dz),.11,safety);
        d.box(.12,1.22,.12,-side*u,10.48,dz,steel);
      }
      for(const u of [27,53]) over.box(.62,5.8,.62,-side*u,0,dz,graphite);
    }
    over.box(31,.24,3.48,-side*41.5,10.4,2,alloy);
    for(let j=-1;j<=1;j++) {
      const y=8+j*1.38;
      const pipe=new THREE.CylinderGeometry(.57,.57,32,12).rotateZ(Math.PI/2);
      over.add(pipe,j?alloy:aqua,over.xf(-side*42,y,2));
      for(let k=0;k<6;k++) d.add(new THREE.CylinderGeometry(.7,.7,.25,12).rotateZ(Math.PI/2),
        steel,d.xf(-side*(28+5*k),y,2));
      beam(over,[j*3,y,23],[j*3,y,55],1.32,j?steel:aqua);
      beam(over,[j*3,y,55],[-side*14+j*3,y,55],1.32,j?steel:aqua);
    }
    at(side*65,45);
    // 双曲面塔壳与开敞式斜柱塔座
    const shell=b.overhead(),detail=b.detail();
    b.cyl(34,35,2,0,0,0,steel,64);
    b.cyl(26,27,8,0,2,0,col(0x41535c),52);
    const radius=y=>17.7*Math.sqrt(1+((y-73)/46)**2);
    const point=(a,y,r=radius(y))=>[r*Math.sin(a),y,r*Math.cos(a)];
    const alert=col(0xc7473d);
    const baseRing=(a,y)=>point(a,y,30.58);
    for(let k=0;k<64;k++) {
      const a=k*tau/64,f=(k+1)*tau/64;
      for(const dir of [-1,1]) beam(shell,point(a,2,33),point(a+dir*.097,10),.72,concrete);
      for(let j=0;j<24;j++) {
        const y=10+j*3.5,v=y+3.5;
        const tone=j===21||j===23?alert:j===22?pearl:enamel;
        const grime=.035*Math.cos(7*a)+.023*Math.sin(19*a+j*.09);
        const value=.75+.21*smoothstep(0,12,j)+grime+.021*(k%2);
        panel(shell,point(a,y),point(f,y),point(f,v),point(a,v),tone.clone().multiplyScalar(value));
        if(j%3===0) beam(detail,point(a,y),point(f,y),.115,alloy);
        if(k%16===0) {
          for(const shift of [0,.046]) beam(detail,point(a+shift,y,radius(y)+.28),
            point(a+shift,v,radius(v)+.28),.14,steel);
          for(let n=0;n<5;n++) {
            const h=y+n*.7,r=radius(h)+.3;
            beam(detail,point(a,h,r),point(a+.046,h,r),.084,steel);
          }
        }
      }
      for(const y of [10.18,11.48]) beam(detail,baseRing(a,y),baseRing(f,y),.14,y>11?safety:steel);
      detail.box(.11,1.3,.11,...baseRing(a,10.18),steel,a);
      beam(shell,point(a,10,30.6),point(f,10,30.6),1.7,steel,.53);
      for(const h of [94.18,95.36]) beam(detail,point(a,h,19.56),point(f,h,19.56),.12,steel);
      detail.box(.11,1.36,.11,...point(a,94,19.56),steel,a);
      panel(shell,point(a,94),point(f,94),point(f,94,18.4),point(a,94,18.4),pearl);
      panel(shell,point(a,94,18.4),point(f,94,18.4),point(f,68,16.4),point(a,68,16.4),steel);
      if(k%8===0) shell.glowBox(.59,.82,.59,...point(a,94,19),P.roofRed);
    }
    shell.cyl(16.5,16.5,.3,0,68,0,steel,48);
    b.collision.at(s.x+side*65,s.h,s.z+45).cyl(32,34,10,0,0,0,concrete,40);
  }
  signs.finish();
  stationVapor(scene,s);
}

// 水汽由一组始终面向相机的薄片组成，随高度膨胀，逐渐被侧风带走。
function stationVapor(scene,s) {
  const g=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
  g.index=quad.index;
  g.setAttribute('position',quad.attributes.position);
  g.setAttribute('uv',quad.attributes.uv);
  const seed=[],rnd=mulberry32(509);
  for(const sign of [-1,1]) for(let i=0;i<92;i++) seed.push(sign,rnd(),rnd(),rnd());
  g.setAttribute('puff',new THREE.InstancedBufferAttribute(new Float32Array(seed),4));
  g.instanceCount=seed.length/4;
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,62,0),248);
  const material=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xf5fafc});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{clock:WIND.time,wind:WIND.vector,sandNoise:SAND.noise});
    shader.vertexShader='attribute vec4 puff;uniform float clock;uniform vec2 wind;varying vec3 mist;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`
        float life=fract(puff.y+clock*(.062+.022*puff.z));
        float a=puff.w*6.283+life*.83;
        vec2 spread=vec2(cos(a),sin(a))*(5.+puff.z*8.+life*17.);
        vec2 drift=wind*life*life*4.1+vec2(sin(a+clock*.51),cos(a*2.+clock*.43))*life*6.;
        vec3 center=vec3(puff.x*65.+spread.x+drift.x,life*112.,spread.y+drift.y);
        vec4 mvPosition=modelViewMatrix*vec4(center,1.);
        mvPosition.xy+=position.xy*(15.+life*54.+puff.z*8.);
        gl_Position=projectionMatrix*mvPosition;
        mist=vec3(uv,life);`);
    shader.fragmentShader='varying vec3 mist; uniform sampler2D sandNoise;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
        float billow=texture2D(sandNoise,mist.xy*.43+mist.z*.2).g;
        float fade=1.-smoothstep(.04,.49,length(mist.xy-.5)+.34*(billow-.5));
        diffuseColor.rgb*=.86+.19*billow+.045*mist.xy.y;
        diffuseColor.a=.29*fade*smoothstep(.0,.065,mist.z)*(1.-smoothstep(.14,.94,mist.z));`);
  };
  const mist=new THREE.Mesh(g,material);
  mist.position.set(s.x,s.h+93,s.z+45);
  mist.name='星环核电站 · 冷却塔水汽';
  scene.add(mist);
}

// 南坡两列错开半个机距，轮毂离地 82 米，叶轮直径 76 米。
function buildStationWindFarm(b,scene) {
  const white=col(0xf4f6f3),shade=col(0xc3d4da),teal=col(0x208993);
  const red=col(0xe54e36),steel=col(0x475968),cement=col(0xa9aeb0);
  const rotor=new GeoBuilder();
  rotor.ball(2.1,0,0,.6,white,1,1,1.52,2);
  // 半径、弦长、向后掠偏移、厚度。沿翼展逐渐收薄并减小扭角。
  const sections=[[1,1.6,0,1.5],[4,1.9,0,1.4],[9,3.6,.45,1.1],
    [16,3,.55,.74],[26,2.1,.2,.46],[33,1.35,-.45,.28],[37,.8,-1.3,.19],[38,.2,-1.8,.1]];
  for(let k=0;k<3;k++){
    const a=k*2*Math.PI/3,c=Math.cos(a),sn=Math.sin(a);
    let prev;
    for(const [r,w,offset,h] of sections){
      const ring=[[.5,0],[.18,.5],[-.5,0],[.18,-.5]].map(([u,v])=>{
        const x=offset+u*w;
        return [x*c-r*sn,x*sn+r*c,v*h+u*w*.35*(1-r/38)+r*r*.0009];
      });
      if(prev) for(let j=0;j<4;j++){
        const n=(j+1)%4,color=r===37?red:white;
        rotor.tri(prev[j],ring[j],ring[n],color).tri(prev[j],ring[n],prev[n],color);
      }
      prev=ring;
    }
  }
  const geometry=rotor.geometry(),rotors=[],yaw=-2.17;
  for(const {x,z} of WIND_FARM){
    const y=getHeight(x,z);
    b.at(x,y,z,yaw);
    b.cyl(5,6,2.4,0,-1.8,0,cement,24);
    b.cyl(2.88,3.1,7,0,.6,0,teal,24);
    b.cyl(1.55,2.88,73,0,7.6,0,white,24);
    b.cyl(2.9,2.92,.45,0,7,0,shade,24);
    b.box(1.42,2.65,.28,0,.6,3.04,steel);
    b.box(1.16,2.42,.3,0,.61,3.06,shade);
    b.bevel(4.8,4.3,11,0,79.8,-1.2,white);
    b.box(4.85,.55,8,0,81.7,-1.3,teal);
    b.box(3.2,1,.18,0,81.5,-6.7,steel);
    b.cyl(.16,.16,1.25,0,84,-4,steel);
    b.glowBox(.48,.52,.48,0,85.2,-4,red);
    b.add(new THREE.CylinderGeometry(1.25,1.25,2.4,16),steel,b.xf(0,82,5,0,Math.PI/2));
    const m=new THREE.Mesh(geometry,MAT);
    m.name='星环风场 · '+(rotors.length+1);
    m.position.set(x+6*Math.sin(yaw),y+82,z+6*Math.cos(yaw));
    m.rotation.set(0,yaw,rotors.length*1.31,'YXZ');
    m.castShadow=m.receiveShadow=true;
    scene.add(m);
    rotors.push(m);
  }
  let speed=.55;
  return dt=>{
    const target=Math.min(1.55,WIND.vector.value.length()*.21);
    speed+=(target-speed)*(1-Math.exp(-dt*.42));
    rotors.forEach((m,i)=>m.rotation.z-=speed*dt*(1+.035*Math.sin(i*4)));
  };
}
