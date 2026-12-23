/* 镜湖新城地标。局部坐标以广场中心为原点。 */
'use strict';

function buildCityLandmark(b,scene,t) {
  const g=t.id==='liberty'?new RockCarver():new GeoBuilder(), pavement=col(0xd8d2c2), dark=col(0x586471);
  b.at(t.x,t.h,t.z);
  b.box(126,.25,126,0,.13,0,pavement);
  const flight=b.flight.at(t.x,t.h,t.z),solid=b.collision.at(t.x,t.h,t.z);
  for(const r of [52,53,57]) g.add(new THREE.RingGeometry(r,r+.39,96),dark,g.xf(0,.405,0,0,-Math.PI/2));
  if(b.cityKit){
    // 地标广场放射状铜嵌线、灯带与方位刻度，不挤占通行空间。
    for(let j=0;j<64;j++){
      const a=j*Math.PI/32;
      const f=b.cityKit.facade(t.x,t.h,t.z,a);
      f.box(j%4?.16:.38,.03,j%4?1.33:3.25,0,.394,55,j%4?dark:P.gold);
      if(j%4===0){
        f.box(.12,.03,16,0,.396,43,col(0x987044));
        f.box(3,.035,.53,0,.394,58,dark);
        f.box(2.68,.038,.23,0,.433,58,P.lamp);
      }
    }
  }
  for(const u of [-1,1]) for(const v of [-1,1]) {
    for(let j=0;j<4;j++) {
      const x=u*(15+11*j),z=v*59;
      b.plant('round',t.x+x,t.h+.4,t.z+z,1.12,j);
      b.plant('round',t.x+u*59,t.h+.4,t.z+v*(15+11*j),1.12,j);
    }
  }
  // plant 会改变代理网格的局部原点。
  flight.at(t.x,t.h,t.z);
  solid.at(t.x,t.h,t.z);
  if(t.id==='liberty') buildLiberty(g,solid,flight,t,scene);
  else if(t.id==='burj') cityBurj(g,solid,flight,t);
  else if(t.id==='orientalPearl') cityOrientalPearl(g,solid,flight,t);
  else cityIronTower(g,solid,flight,t);
  const material=t.id==='orientalPearl'?pearlNightMaterial():t.id==='liberty'?MAT:
    metroPanes(t.id==='burj'?'burj':'tower');
  const mesh=g.mesh(material);
  if(g.pearlZones) mesh.geometry.setAttribute('pearlZone',new THREE.Float32BufferAttribute(g.pearlZones,1));
  mesh.position.set(t.x,t.h,t.z);
  mesh.name='镜湖新城 · '+t.name;
  scene.add(mesh);
}

// 在塔身原有表面绘制夜景，沿用场景雾和深度遮挡，不叠加第二层透明外壳。
function pearlNightMaterial(){
  const mat=MAT.clone();
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pearlNight=metroNight;
    shader.uniforms.pearlTime=WIND.time;
    shader.vertexShader='attribute float pearlZone; varying vec4 pearlPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\npearlPos=vec4(position,pearlZone);');
    shader.fragmentShader='varying vec4 pearlPos; uniform float pearlNight,pearlTime;\n'+shader.fragmentShader.replace(
      '#include <output_fragment>',`
      if(pearlNight>.001){
        float h=pearlPos.y, zone=pearlPos.w;
        float phase=h*.043-pearlTime*.52;
        float sweep=pow(.5+.5*cos(phase),8.);
        float facing=abs(normal.z);
        vec3 lit=vec3(.18,.38,.86)*(.42+.44*facing+.65*sweep);
        if(zone>4.5){
          // 航空障碍灯
          lit=vec3(1.,.018,.012)*(.52+1.6*pow(.5+.5*cos(pearlTime*3.14),6.));
        }else if(zone>3.5){
          lit=diffuseColor.g<.28?vec3(.65,.025,.045):vec3(.48,.64,.86);
        }else if(zone>2.5){
          lit=vec3(1.,.68,.34)*(1.05+.24*sweep);
        }else if(zone>1.5){
          // 开间分隔保留在窗带表面，避免整层成为一块白色光斑。
          float bay=floor(atan(pearlPos.x,pearlPos.z)*10.1859);
          lit=mix(vec3(.06,.29,.54),vec3(.98,.59,.29),.5+.5*sin(17.3*bay+floor(h*.25)));
        }else if(zone>.5){
          vec3 rose=mix(vec3(.95,.022,.19),vec3(.58,.038,.88),.5+.5*sin(phase*.7));
          lit=rose*(.49+.42*diffuseColor.r+.28*facing)+vec3(.42,.14,.26)*sweep;
        }else if(h<10.){
          lit=vec3(.95,.52,.19)*(.35+.65*diffuseColor.r);
        }else{
          lit*=.32+.68*diffuseColor.r;
        }
        outgoingLight+=lit*smoothstep(.035,.94,pearlNight);
      }
      #include <output_fragment>`);
  };
  return mat;
}

function cityOrientalPearl(g,solid,flight,t) {
  const tau=2*Math.PI,white=col(0xede9df),metal=col(0xa9bac5),rim=col(0x526374);
  const glass=col(0x32536b),red=col(0xcd3049);
  const ruby=[0xae2457,0xcb356b,0xe34e80,0xf07296,0xbc396b].map(col);
  // 未指定的顶点为塔柱、斜撑及裙房；其余分区在合批前按图元标记。
  const zones=g.pearlZones=[];
  function mark(start,zone){
    while(zones.length<start/3) zones.push(0);
    while(zones.length<g.p.length/3) zones.push(zone);
  }
  const ring=(r,y,h,c)=>g.cyl(r,r,h,0,y,0,c,64);
  // 圆形裙房和朝南的雨棚。斜撑独立登记，三组桥墩之间保留穿行空间。
  solid.cyl(20,21,9,0,.38,0,white,48);
  const lobby=g.p.length;
  g.cyl(20,21,9,0,.38,0,glass,64);
  mark(lobby,2);
  for(const y of [.4,5.16,9.2]) ring(21.35,y,.48,white);
  for(const y of [6.98,7.56,8.14]) ring(21.22,y,.13,metal);
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    g.cyl(.21,.28,9,20.67*Math.sin(a),.4,20.67*Math.cos(a),metal,8);
  }
  flight.box(15,.66,7,0,5.7,22,white);
  g.box(15,.66,7,0,5.7,22,white);
  g.box(14,.23,6.8,0,6.36,22,red);
  for(const u of [-6,6]){
    solid.cyl(.38,.46,5.4,u,.38,24,white);
    g.cyl(.38,.46,5.4,u,.38,24,white,12);
  }
  for(let i=0;i<3;i++){
    const a=(i+.5)*tau/3,s=Math.sin(a),c=Math.cos(a);
    const x=7.6*s,z=7.6*c;
    g.cyl(4.4,4.65,255,x,9.6,z,white,24);
    flight.cyl(4.55,4.65,255,x,9.6,z,white,16);
    g.cyl(.65,.65,251,x+4.22*s,10,z+4.22*c,metal,10);
    for(const y of [36,54,146,174,202,230]) g.cyl(4.81,4.81,.68,x,y,z,metal,24);
    const foot=new THREE.Vector3(44*s,2,44*c),end=new THREE.Vector3(x,79,z);
    const axis=end.clone().sub(foot),length=axis.length();
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    const transform=new THREE.Matrix4().makeRotationFromQuaternion(rotation).setPosition(foot.clone().lerp(end,.5));
    for(const builder of [g,solid]){
      builder.cyl(6.2,7.2,2.7,foot.x,.38,foot.z,metal,20);
      builder.add(new THREE.CylinderGeometry(3.52,4.5,length,18),white,transform);
    }
    const pearl=foot.clone().lerp(end,.29);
    const ballStart=g.p.length;
    g.ball(6.65,pearl.x,pearl.y,pearl.z,ruby[2],1,1,1,2);
    mark(ballStart,1);
    flight.ball(6.65,pearl.x,pearl.y,pearl.z,red);
    g.cyl(6.8,6.8,1.26,pearl.x,pearl.y-.63,pearl.z,glass,32);
    for(const y of [156,214]) beam(g,[x,y,z],[7.6*Math.sin(a+tau/3),y,7.6*Math.cos(a+tau/3)],3.6,metal);
  }
  // 交错的三角玻璃幕墙，在观光层外缘另建连续窗带。
  function sphere(y,r,segments,rows){
    const start=g.p.length;
    const point=(j,i)=>{
      const lat=Math.PI*(j/rows-.5),a=tau*(i+.5*(j%2))/segments;
      return [r*Math.cos(lat)*Math.sin(a),y+r*Math.sin(lat),r*Math.cos(lat)*Math.cos(a)];
    };
    for(let j=0;j<rows;j++) for(let i=0;i<segments;i++){
      const a=point(j,i),b=point(j,i+1),k=i+j%2;
      const c=point(j+1,k),d=point(j+1,k+1);
      const shade=(i*7+j*3)%5;
      if(j) g.tri(a,b,c,ruby[shade]);
      if(j<rows-1) g.tri(b,d,c,ruby[(shade+2)%5]);
    }
    mark(start,1);
    flight.add(new THREE.SphereGeometry(r,32,20),red,flight.xf(0,y,0));
  }
  function gallery(y,r,h,n){
    const start=g.p.length;
    ring(r,y,h,glass);
    mark(start,2);
    flight.cyl(r+.43,r+.43,h+.38,0,y-.19,0,glass,48);
    const edge=g.p.length;
    for(const v of [y,y+h]){
      ring(r+.43,v-.19,.38,white);
    }
    mark(edge,3);
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      g.box(.18,h,.3,r*Math.sin(a),y,r*Math.cos(a),i%4?metal:white,a);
    }
  }
  sphere(93,25,48,24);
  gallery(89,25.3,4,64);
  gallery(97,25,2.1,64);
  for(let i=0;i<5;i++){
    const y=130+i*26;
    sphere(y,7.1,20,10);
    ring(7.25,y-.72,1.44,glass);
  }
  sphere(267,22.5,48,24);
  gallery(258,22.64,3.1,64);
  gallery(262.5,23.2,5,64);
  gallery(271,22.45,2.7,64);
  g.cyl(4.7,7.4,67,0,283,0,white,32);
  flight.cyl(4.7,7.4,67,0,283,0,white,20);
  for(let i=0;i<6;i++) ring(7.43-i*.4,292+i*9,.84,metal);
  sphere(351,8.3,32,16);
  gallery(349.5,8.55,3.3,32);
  // 分节天线与障碍灯，最高点相对广场 468 米。
  for(let i=0;i<11;i++){
    const r=3.28-i*.26,y=357+i*10;
    const aerial=g.p.length;
    g.cyl(r-.26,r,10,0,y,0,i%2?white:red,16);
    ring(r+.27,y,.46,rim);
    mark(aerial,4);
    if(i%3===0){
      const beacon=g.p.length;
      ring(r+.31,y+.42,.46,red);
      mark(beacon,5);
    }
  }
  flight.cyl(.52,3.4,t.clear-357,0,357,0,red,12);
  const tip=g.p.length;
  g.ball(.65,0,467.35,0,red);
  mark(tip,5);
}

// 每层按外边和内边半宽放样。下段四根独立塔腿，中段合拢为方锥桁架。
function cityIronTower(g,solid,flight,t) {
  const tokyo=t.id==='tokyoTower';
  const main=col(tokyo?0xee4926:0x93623f),shadow=col(tokyo?0x9d2f21:0x543c31);
  const white=col(0xf3eee0),light=tokyo?white:col(0xd1a274),glass=col(0x325369);
  const frame=h=>tokyo && (h>=184&&h<214 || h>=239&&h<259)?white:main;
  const glow=GLOW.at(t.x,t.h,t.z);
  const rows=tokyo?
    [[3.8,47,34],[16,41,29],[29,35.5,24.5],[42,30.5,20.5],[55,26.4,17],
      [68,22.9,14.4],[81,19.9,12],[94,17.4,10],[107,15.4,8.2],[120,13.7,6.7],[132,12.5,5.4],[144,11.6,4.5]]:
    [[1,58,39],[14,51,34],[29,44,28],[43,37,22],[57,32,18],[71,28,14],[86,24,10],[102,21,6],[116,18,0]];
  const foot=tokyo?40:48.5;
  for(const u of [-1,1]) for(const v of [-1,1]) {
    const w=tokyo?13:20;
    g.box(w,3.6,w,u*foot,.38,v*foot,col(0x998b7b));
    g.box(w+.6,.77,w+.6,u*foot,3.6,v*foot,light);
    solid.box(w,6,w,u*foot,0,v*foot,shadow);
  }
  for(let k=1;k<rows.length;k++) {
    const [a,r,p]=rows[k-1],[h,R,P]=rows[k];
    const width=tokyo?1.08-.0022*a:1.65;
    for(const u of [-1,1]) for(const v of [-1,1]) {
      const square=(y,m,n)=>[[u*m,y,v*m],[u*n,y,v*m],[u*n,y,v*n],[u*m,y,v*n]];
      const low=square(a,r,p),high=square(h,R,P);
      for(let j=0;j<4;j++) {
        const next=(j+1)%4;
        beam(g,low[j],high[j],width,frame(a));
        if(P>0) beam(g,high[j],high[next],width*.71,frame(h));
        beam(g,low[j],high[next],width*.41,frame(a));
        beam(g,low[next],high[j],width*.41,frame(a));
        const mid=low[j].map((x,i)=>(x+high[j][i])/2);
        const end=low[next].map((x,i)=>(x+high[next][i])/2);
        beam(g,mid,end,width*.32,frame(a));
      }
      const m=(r+P)/2;
      flight.box(r-P,h-a,r-P,u*m,a,v*m,main);
    }
    if(tokyo && a>=42){
      // 从拱顶开始横联四根塔腿，内外两层钢梁之间保留透空。
      for(let j=0;j<4;j++){
        g.at(0,0,0,j*Math.PI/2);
        beam(g,[-R,h,R],[R,h,R],.82,main);
        beam(g,[-P,h,P],[P,h,P],.49,shadow);
        for(const sign of [-1,1]){
          beam(g,[sign*p,a,r],[0,h,R],.49,main);
          beam(g,[0,a,r],[sign*P,h,R],.39,main);
          beam(g,[sign*p,a,p],[0,h,P],.32,shadow);
          g.box(1.22,1.16,.34,sign*P,h-.58,R+.32,main);
        }
      }
      g.at(0,0,0);
      flight.box(r*2,.92,r*2,0,h-.46,0,main);
    }
  }
  if(!tokyo) {
    // 四面抛物线拱及拱上小桁架。
    for(let n=0;n<4;n++) {
      g.at(0,0,0,n*Math.PI/2);
      const arc=(j,offset)=>{const x=j*2.66,y=38-23*(j/14)**2;return [x,y+offset,54-.47*y];};
      for(let j=-14;j<14;j++) {
        for(const d of [0,2.46]) beam(g,arc(j,d),arc(j+1,d),.82,main);
        beam(g,arc(j,0),arc(j+1,2.46),.34,light);
        const q=arc(j,2.46),top=[q[0]*.82,55,31];
        beam(g,q,top,.46,shadow);
        beam(g,top,arc(j+1,2.46),.32,main);
      }
    }
    g.at(0,0,0);
    flight.box(78,19,78,0,37,0,main);
  } else {
    // 弧形下弦随塔腿向内收，拱肩通过三角腹杆连接第一道横梁。
    for(let side=0;side<4;side++){
      g.at(0,0,0,side*Math.PI/2);
      const arc=(i,lift)=>{
        const u=i/12,y=40.1-13.4*u*u+lift;
        return [u*25.5,y,30.5+(42-y)*.388];
      };
      beam(g,[-30.5,42,30.5],[30.5,42,30.5],.95,main);
      for(let i=-12;i<12;i++){
        for(const h of [0,1.55]) beam(g,arc(i,h),arc(i+1,h),.52,main);
        beam(g,arc(i,0),arc(i+1,1.55),.24,shadow);
        const node=[(i+.5)*1.72,42,30.5];
        beam(g,arc(i,1.55),node,.33,main);
        beam(g,arc(i+1,1.55),node,.33,main);
      }
      for(let i=-6;i<6;i++){
        const a=arc(i*2,0),b=arc(i*2+2,0);
        flight.at(t.x,t.h,t.z,side*Math.PI/2)
          .box(4.5,42.6-Math.min(a[1],b[1]),Math.abs(a[2]-b[2])+1,
            (a[0]+b[0])/2,Math.min(a[1],b[1]),(a[2]+b[2])/2,main);
      }
    }
    flight.at(t.x,t.h,t.z);
    g.at(0,0,0);
    // 中央电梯井、检修层和外露的折返楼梯。
    g.box(5.6,125,5.6,0,19,0,col(0x56464a));
    flight.box(8,125,9,0,19,0,shadow);
    for(let side=0;side<4;side++){
      g.at(0,0,0,side*Math.PI/2);
      for(const x of [-3,0,3]) g.box(.36,125,.44,x,19,2.97,main);
      for(let i=0;i<30;i++){
        const y=19+i*4.15,u=i%2?2.96:-2.96;
        g.box(6.65,.27,1.53,0,y,3.51,main);
        beam(g,[u,y,4.12],[-u,y+4.15,4.12],.3,side%2?shadow:main);
      }
    }
    g.at(0,0,0);
    // 东京塔的低层塔脚大楼。
    solid.box(46,19,43,0,.38,0,white);
    g.box(46,19,43,0,.38,0,white);
    for(let i=0;i<2;i++) g.box(46.4,4.8,43.4,0,2.1+i*8.1,0,glass);
    for(const v of [-1,1]) for(let u=-20;u<=20;u+=4)
      g.box(.46,19,.42,u,.38,v*21.72,white);
    g.box(21,.7,6,0,5,24,main);
    for(const y of [1,7.38,15.28,19.1]) g.box(47,.56,44,0,y,0,col(0xabaaa6));
    for(const k of [-1,1]){
      g.box(9,3.1,11,k*12,19.6,-3,white);
      for(let i=-2;i<=2;i++) g.box(8,.26,.31,k*12,20.95+i*.48,2.55,shadow);
    }
  }
  function deck(y,w,h) {
    g.box(w,h,w,0,y,0,glass);
    for(const d of [0,h*.52,h]) g.box(w+1.6,.91,w+1.6,0,y+d,0,frame(y));
    for(let n=0;n<4;n++) {
      g.at(0,0,0,n*Math.PI/2);
      for(let j=-10;j<=10;j++) g.box(.28,h,.48,j*w/20,y,w/2,light);
    }
    g.at(0,0,0);
    flight.box(w,h+1,w,0,y,0,main);
    glow.box(w+1.69,.22,w+1.69,0,y+h+.51,0,light);
  }
  if(tokyo) {
    // 主展望台：下托架、两道蓝灰玻璃幕墙和屋面护栏。
    const silver=col(0xcbd2ce),pane=col(0x577b8b);
    g.box(34,11.6,34,0,143.6,0,pane);
    flight.box(35.6,13.8,35.6,0,143,0,white);
    for(let side=0;side<4;side++){
      g.at(0,0,0,side*Math.PI/2);
      for(let i=-8;i<=8;i++){
        g.box(.23,11.7,.34,i*2,143.5,17.05,silver);
        g.box(.12,1.54,.13,i*2,155.4,16.92,white);
        if(i%2===0) beam(g,[i*1.42,133.2,12.29],[i*2,143.5,17],.67,main);
      }
      g.box(34,.15,.17,0,156.87,16.92,white);
      for(const y of [145.2,150.7]) glow.at(t.x,t.h,t.z,side*Math.PI/2)
        .box(33.6,.51,.12,0,y,17.19,col(0xffc78a));
    }
    g.at(0,0,0);
    glow.at(t.x,t.h,t.z);
    for(const y of [143,144.1,149.2,154.6,155.26]) g.box(35,.62,35,0,y,0,silver);
    for(const y of [130,135,140]) g.box(25,.83,25,0,y,0,main);
    // 圆形特别展望台与上方的天线基座。
    g.cyl(7.7,4.6,4.4,0,241,0,silver,40);
    g.cyl(7.6,7.6,8.8,0,245.4,0,glass,48);
    for(const y of [245,248.6,253.6]){
      g.cyl(8,8,.74,0,y,0,white,48);
      glow.cyl(8.07,8.07,.24,0,y+.19,0,white,48);
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      g.cyl(.1,.1,8.3,7.61*Math.sin(a),245.5,7.61*Math.cos(a),silver,6);
    }
    g.cyl(4.3,7.88,3,0,254.3,0,white,48);
    flight.cyl(8,8,16.3,0,241,0,white,32);
  } else {deck(55,68,5);deck(114,39,6);deck(273,14,6);}
  const upper=tokyo?[[155,11],[184,8.7],[214,6.5],[241,4.9],[246,4.1]]:[[116,18],[151,12.7],[193,8],[236,5.2],[278,3.1]];
  for(let k=1;k<upper.length;k++) {
    const [a,r]=upper[k-1],[h,R]=upper[k],count=Math.ceil((h-a)/8);
    for(let n=0;n<count;n++) {
      const y=lerp(a,h,n/count),end=lerp(a,h,(n+1)/count),w=lerp(r,R,n/count),W=lerp(r,R,(n+1)/count);
      const c=frame(y);
      for(let j=0;j<4;j++) {
        g.at(0,0,0,j*Math.PI/2);
        beam(g,[-w,y,w],[-W,end,W],1.13,c);
        beam(g,[-w,y,w],[w,y,w],.57,c);
        beam(g,[-w,y,w],[W,end,W],.44,c);
        beam(g,[w,y,w],[-W,end,W],.44,c);
      }
      flight.box(w*2,end-y,w*2,0,y,0,c);
      if(tokyo && y>=184 && y<214){
        for(const k of [-1,1]){
          g.box(2*w+7,.37,.56,0,y,k*w,white);
          for(const j of [-1,1]) g.cyl(.27,.46,3.62,j*(w+2.35),y,k*w,white,8);
        }
      }
    }
  }
  g.at(0,0,0);
  const base=tokyo?257:279;
  g.cyl(1.07,2.29,base-116,0,116,0,shadow,10);
  if(tokyo){
    for(const [y,h,r,R,c] of [[257,270,4.4,3.6,white],[270,283,3.6,2.9,main],
      [283,298,2.9,2.1,main],[298,319,2.1,1.1,white],[319,333,1.1,.22,main]]){
      g.cyl(R*.61,r*.61,h-y,0,y,0,c,12);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4,pt=(rad,v,angle)=>[rad*Math.sin(angle),v,rad*Math.cos(angle)];
        beam(g,pt(r,y,a),pt(R,h,a),.24,c);
        for(let k=0;k<4;k++){
          const p=k/4,q=(k+1)/4;
          beam(g,pt(lerp(r,R,p),lerp(y,h,p),a),pt(lerp(r,R,q),lerp(y,h,q),a+Math.PI/4),.13,c);
        }
      }
      g.cyl(r+.48,r+.48,.54,0,y,0,c,16);
      flight.cyl(R+.32,r+.48,h-y,0,y,0,c,12);
    }
    for(const y of [260,265,270]){
      g.cyl(6.95,6.95,1.28,0,y,0,y===270?main:white,32);
      flight.cyl(7,7,1.28,0,y,0,white,24);
    }
    glow.ball(.53,0,t.clear,0,main);
    return;
  }
  for(let j=0;j<10;j++) {
    const dy=(t.clear-base)/10,r=2.16*(1-j*.091);
    g.cyl(r-.16,r,dy,0,base+j*dy,0,j%2?light:main,12);
    g.cyl(r+.35,r+.35,.57,0,base+j*dy,0,shadow,12);
  }
  flight.box(5,t.clear-base,5,0,base,0,main);
  glow.ball(.68,0,t.clear,0,white);
}

// 三翼沿核心筒每隔一段轮流退台，圆弧翼端与横向银色遮阳带连成一体。
function cityBurj(g,solid,flight,t) {
  const silver=col(0xbcd5e0),blue=col(0x47829f),dark=col(0x28536d);
  const glow=GLOW.at(t.x,t.h,t.z);
  const heights=[.38,33,72,112,151,189,227,264,302,340,378,416,454,489,524,558,589,618,643,668,690,714];
  for(let j=1;j<heights.length;j++) {
    const y=heights[j-1],h=heights[j]-y,r=16.8-.68*j;
    const body=y<10?solid:flight;
    body.cyl(r,r,h,0,y,0,blue,16);
    g.at(0,0,0);
    g.cyl(r,r,h,0,y,0,blue,36);
    const floors=Math.max(1,Math.round(h/7.5));
    for(let k=0;k<floors;k++) g.cyl(r+.31,r+.31,.57,0,y+k*h/floors,0,silver,36);
    for(let side=0;side<3;side++) {
      const a=side*2*Math.PI/3+Math.PI/3;
      const length=42-5.88*Math.floor((j+side)/3),w=10.6-.406*j;
      if(length<=r*.9) continue;
      g.at(0,0,0,a);
      const c=side===1?dark:blue;
      g.box(w*2,h,length,0,y,length/2,c);
      g.cyl(w,w,h,0,y,length,c,24);
      const reach=length+w;
      body.box(w*2,h,reach,Math.sin(a)*reach*.5,y,Math.cos(a)*reach*.5,c,a);
      for(let k=0;k<floors;k++) {
        const base=y+k*h/floors;
        g.box(2*w+.48,.64,length,0,base,length/2,silver);
        g.cyl(w+.24,w+.24,.64,0,base,length,silver,20);
        g.cyl(w+.28,w+.28,.16,0,base+.73,length,dark,24);
        g.box(2*w+.53,.16,length,0,base+.73,length/2,dark);
      }
      for(const u of [-1,1]) for(let k=0;k<5;k++)
        g.box(.37,h,.4,u*w,y,length*(1-.15*k),silver);
      for(let n=-4;n<=4;n++) g.cyl(.15,.15,h,w*Math.sin(n*.33),y,length+w*Math.cos(n*.33),silver,5);
      glow.at(t.x,t.h,t.z,a).cyl(w+.39,w+.39,.46,0,y+h-.51,length,P.white,20);
    }
  }
  g.at(0,0,0);
  for(let j=0;j<6;j++) {
    const radius=3.34-j*.49;
    g.cyl(radius-.43,radius,19,0,714+19*j,0,silver,16);
    g.cyl(radius+.25,radius+.25,.87,0,714+j*19,0,dark,12);
  }
  flight.cyl(.65,3.5,114,0,714,0,silver,12);
  glow.ball(.82,0,828,0,P.white);
}
