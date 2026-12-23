/* 镜湖东岸 · 参考阿波罗 11 号在 39A 发射台的待发外观。
   局部 +Z 朝入口。箭体和塔架各自合批，远处省略栏杆、波纹板和管线。 */
'use strict';

// 局部 +Z 指向西面的火箭，中央轴线留给车辆与观测视线。
function buildSpaceResearch(b,s,scene) {
  const white=col(0xf4f4ed),pearl=col(0xcbd8de),navy=col(0x193653),glass=col(0x255977);
  const sky=col(0x4787a2),red=col(0xd33a29),steel=col(0x526678),gold=col(0xffb537);
  const pavement=col(0xa2afb4),light=col(0xffedc4);
  b.at(s.x,s.h,s.z,s.ang);
  const d=b.detail(),upper=b.overhead();
  const signs=streetLettering(scene,s,[
    ['航天研究中心','#133551'],['推进实验室','#244a66'],['卫星实验室','#244a66']
  ],'航天研究中心 · 楼牌');
  const sign=(id,x,y,z,w,h)=>signs.add(id,-z,y,x,w,h,s.ang);
  // 分区铺地，入口与场外道路相接，保留两片草坪。
  const startPaving=d.p.length;
  d.box(124,.23,46,0,-.18,-19,pavement);
  d.box(30,.23,50,0,-.17,28,pavement);
  d.box(118,.23,7,0,-.16,11,pearl);
  pavementIndex(scene).add(d.p.slice(startPaving));
  for(const side of [-1,1]) {
    d.box(.21,.025,48,side*10,.077,28,white);
    for(let j=0;j<6;j++) d.box(.18,.025,3,side*5,.077,7+8*j,gold);
    for(let j=0;j<4;j++) {
      const x=side*13,z=18+j*10;
      b.cyl(.11,.18,4.7,x,0,z,steel,8);
      d.box(1.15,.23,.43,x-side*.4,4.6,z,navy);
      d.glowBox(.81,.09,.35,x-side*.51,4.5,z,light);
    }
  }
  // 主楼两翼使用同一组遮阳板和窗格模数，飞控层向发射区挑出。
  function lab(x,w,depth,floors,id) {
    const z=-18,front=z+depth/2,h=4.2*floors;
    b.box(w,h,depth,x,0,z,glass);
    b.box(w+.5,.62,depth+.5,x,0,z,navy);
    for(let j=1;j<=floors;j++) {
      const y=j*4.2;
      b.box(w+1.1,.76,depth+1.1,x,y-.74,z,j===floors?navy:white);
      for(const side of [-1,1]) {
        for(let u=-w/2+2;u<w/2;u+=4) {
          if(j===1 && Math.abs(u)<4 && side===1) continue;
          const face=z+side*(depth/2+.055);
          d.box(3.67,2.68,.13,x+u,y-3.67,face,(j+u/2)%3===0?sky:glass);
          d.box(.15,3.46,.45,x+u-1.89,y-4.2,face,pearl);
          d.box(.083,2.73,.21,x+u,y-3.67,face+side*.12,navy);
          d.box(3.72,.13,.31,x+u,y-1.86,face+side*.14,pearl);
          d.box(3.82,.13,.81,x+u,y-.93,face+side*.35,steel);
          if((j+u+side)%5===0) d.glowBox(3.34,.13,.14,x+u,y-1.1,face+side*.08,light);
        }
      }
    }
    for(const side of [-1,1]) {
      for(let v=-depth/2;v<=depth/2;v+=4)
        d.box(.76,h,.27,x+side*w/2,0,z+v,white);
      b.box(1.3,h+.55,depth+1.2,x+side*(w/2-.56),0,z,white);
      d.box(.83,h-1,.28,x+side*(w/2-.56),.85,front+.67,red);
      for(let j=0;j<3;j++) {
        const u=x+side*(w/2-3.7),v=z-6+j*5;
        d.box(3.4,1.6,4,u,h,v,pearl);
        d.cyl(1.32,1.32,.24,u,h+1.6,v,steel,16);
        for(let t=-2;t<=2;t++) d.box(2.1,.07,.08,u,h+1.85,v+t*.37,white);
      }
    }
    d.box(8,4,.38,x,0,front,navy);
    for(const side of [-1,1]) {
      d.box(2.55,3.42,.18,x+side*1.35,.12,front+.22,sky);
      d.box(.1,1.45,.21,x+side*.26,.94,front+.4,pearl);
    }
    upper.box(12,.48,4.8,x,3.75,front+2,white);
    d.glowBox(11.8,.12,.14,x,3.69,front+4.34,light);
    if(id) sign(id,x,5.65,front+.36,9,2.25);
  }
  lab(0,48,24,5,0);
  b.box(50,1.35,30,0,21,-16,navy);
  b.box(48,5.6,28,0,22.35,-16,sky);
  for(let i=-8;i<=8;i++) d.box(.22,5.6,.6,2.94*i,22.35,-1.88,white);
  b.box(51,1.25,31,0,27.95,-16,white);
  b.box(22,4,15,0,29.2,-19,navy);
  b.box(23,.48,16,0,33.2,-19,pearl);
  sign(0,0,31.1,-11.39,15,3.75);
  b.cyl(.21,.55,12,0,33.68,-19,steel,12);
  for(let j=0;j<4;j++) d.cyl(.48,.48,1.3,0,35+2.8*j,-19,red,10);
  d.glowBox(.62,.62,.62,0,45.67,-19,red);
  for(const side of [-1,1]) {
    lab(46*side,24,32,3,side<0?1:2);
    upper.box(11,3.8,5,side*29,8.4,-14,sky);
    for(const y of [8.2,12.2]) upper.box(11,.44,5.6,side*29,y,-14,white);
    for(const face of [-1,1]) for(let j=0;j<4;j++) {
      const u=side*(24.5+j*2.4),v=-14+face*2.54;
      beam(d,[u,8.55,v],[u+side*2.4,12.2,v],.18,pearl);
    }
  }
  signs.finish();

  // 抛物面测控天线。局部轴从仰角转向发射场，辐条、馈源和支架共用同一坐标系。
  function antenna(side) {
    const x=side*45,z=32,R=10,tilt=.61,az=-side*.22;
    b.cyl(13,13.5,.52,x,-.14,z,pavement,36);
    b.cyl(5.4,7,3.8,x,.38,z,white,24);
    b.cyl(4.9,4.9,1,x,4.18,z,navy,24);
    b.cyl(2.4,3.7,7,x,5.18,z,steel,16);
    for(const k of [-1,1]) beam(b,[x+k*3,5,z],[x+k*2,12,z+1],1.35,pearl);
    const point=(r,a,off=0)=>{
      const u=r*Math.cos(a),v=r*Math.sin(a),h=off+.032*r*r;
      const f=h*Math.cos(tilt)-v*Math.sin(tilt);
      return [x+u*Math.cos(az)+f*Math.sin(az),12+h*Math.sin(tilt)+v*Math.cos(tilt),z+f*Math.cos(az)-u*Math.sin(az)];
    };
    const focus=point(0,0,7.81);
    for(let j=0;j<32;j++) {
      const a=j*Math.PI/16,next=(j+1)*Math.PI/16;
      upper.tri(point(0,0),point(2,a),point(2,next),white);
      for(let r=2;r<R;r+=2) {
        panel(upper,point(r,a),point(r+2,a),point(r+2,next),point(r,next),j%4?white:pearl);
        beam(d,point(r,a,-.14),point(r+2,a,-.14),.13,steel);
      }
      beam(upper,point(R,a),point(R,next),.27,navy);
      if(j%8===0) beam(upper,point(8,a),focus,.18,steel);
    }
    upper.ball(.77,...focus,red,1,1,1,1);
  }
  antenna(-1);
  antenna(1);
}

function buildRadioTelescope(b,s,scene) {
  const x=58,z=8,axis=24,turn=2*Math.PI;
  const white=col(0xf7faf9),pearl=col(0xd9e5eb),steel=col(0x617889);
  const navy=col(0x233d58),gold=col(0xffb232),red=col(0xd84232);
  b.cyl(11,11.5,1,x,-.4,z,steel,48);
  b.cyl(6,9,10,x,.6,z,pearl,48);
  b.cyl(6.6,6.6,1.4,x,10.6,z,navy,48);
  b.cyl(6.7,6.7,.28,x,11.22,z,gold,48);
  b.box(2.8,3.8,1.8,x,.6,z+8.3,navy);
  b.box(3.4,.24,2.4,x,4.4,z+8.3,steel);
  // 飞行净空覆盖天线转动一周的范围，不能在静止悬停时被转动的边缘扫过。
  const air=b.flight.at(s.x,s.h,s.z);
  air.cyl(21.5,21.5,29,x,axis-10,z,steel,40);
  air.cyl(13,18,2,x,axis+19,z,steel,40);

  // 方位架与反射面分轴旋转，俯仰轴穿过两侧轴承。
  const fork=new GeoBuilder(),dish=new GeoBuilder();
  fork.cyl(6.5,6.5,1.4,0,12-axis,0,white,40);
  for(const side of [-1,1]) {
    const u=side*5;
    for(const v of [-3,3]) beam(fork,[u,-11,v],[u,0,0],1.65,pearl);
    fork.box(1.9,1.2,4,u,-6,0,steel);
    fork.add(new THREE.CylinderGeometry(1.75,1.75,2.3,24),navy,fork.xf(u,0,0,0,0,Math.PI/2));
    fork.ball(.94,u+side*1.16,0,0,gold,.32,1,1);
  }
  beam(dish,[-5,0,0],[5,0,0],1.7,steel);
  dish.cyl(3.4,2.2,4,0,0,0,navy,24);
  // y = r²/(4f)，四根支杆把接收器固定在焦点。
  const f=13,R=18,n=48;
  const point=(r,a,dy=0)=>[r*Math.cos(a),4+r*r/(4*f)+dy,r*Math.sin(a)];
  for(let i=0;i<n;i++) {
    const a=turn*i/n,c=turn*(i+1)/n;
    dish.tri(point(0,0),point(2,c),point(2,a),pearl);
    for(let r=2;r<R;r+=2) {
      panel(dish,point(r,a),point(r,c),point(r+2,c),point(r+2,a),i%6===0?pearl:white);
    }
    beam(dish,point(R,a),point(R,c),.36,navy);
    for(const r of [6,12,17]) beam(dish,point(r,a,-.22),point(r,c,-.22),.28,steel);
    if(i%2===0) {
      const root=point(2,a,-2.8),tip=point(R,a,-.2);
      beam(dish,root,tip,.31,steel);
      for(const r of [6,12]) {
        const joint=root.map((v,j)=>lerp(v,tip[j],(r-2)/16));
        beam(dish,joint,point(r,a,-.2),.19,navy);
        beam(dish,joint,point(r+5,a,-.2),.19,navy);
      }
    }
    if(i%12===0) beam(dish,point(15,a),[0,4+f,0],.3,navy);
  }
  dish.cyl(.62,1.14,1.55,0,4+f,0,gold,24);
  dish.cyl(.7,.7,1.1,0,4+f+1.55,0,red,24);
  const mount=fork.mesh(MAT),reflector=dish.mesh(MAT);
  mount.name='镜湖射电望远镜';
  reflector.name='36 米抛物面天线';
  mount.position.set(s.x+x,s.h+axis,s.z+z);
  mount.add(reflector);
  scene.add(mount);
  return function track(hour) {
    const phase=turn*hour/24;
    mount.rotation.y=3*phase;
    reflector.rotation.x=(37+19*Math.sin(4*phase))*Math.PI/180;
  };
}

function buildLaunchPad(b,s,scene) {
  const white=col(0xf8f7ef), black=col(0x151b23), red=col(0xd33a29), oxide=col(0x952f25);
  const steel=col(0x475565), silver=col(0xabbac4), pearl=col(0xd8e1e3), dark=col(0x27313b);
  const gold=col(0xffbd36), blue=col(0x21487b), concrete=col(0xb2aea2), glass=col(0x224356);
  const X=8,T=-10, TAU=2*Math.PI;
  b.at(s.x,s.h,s.z);
  const d=b.detail(), air=b.flight.at(s.x,s.h,s.z);
  const local=()=>new GeoBuilder().at(s.x,s.h,s.z);
  function add(g,name,x=0,y=0,z=0) {
    const mesh=g.mesh(MAT);
    mesh.name=name;
    mesh.position.set(s.x+x,s.h+y,s.z+z);
    mesh.geometry.translate(-mesh.position.x,-mesh.position.y,-mesh.position.z);
    scene.add(mesh);
    return mesh;
  }
  function rail(x,y,z,u,v,g=d) {
    const n=Math.ceil(Math.hypot(x-u,z-v)/2.8);
    for(let i=0;i<=n;i++) g.box(.07,1.07,.07,lerp(x,u,i/n),y,lerp(z,v,i/n),gold);
    for(const h of [.53,1.04]) beam(g,[x,y+h,z],[u,y+h,v],.067,gold);
  }

  // 圆柱分片直接赋予滚转识别色，避免黑白面重叠。一级、二级同径，三级收窄。
  const rocket=local();
  const polar=(r,y,a)=>[X+r*Math.sin(a),y,r*Math.cos(a)];
  function shell(y,top,r,rt,paint,phase=0) {
    for(let i=0;i<64;i++) {
      const a=i*TAU/64,c=(i+1)*TAU/64;
      const ink=Array.isArray(paint)?paint[Math.floor((i+phase)/8)%2]:paint;
      panel(rocket,polar(r,y,a),polar(r,y,c),polar(rt,top,c),polar(rt,top,a),ink);
    }
  }
  const roll=[black,white];
  shell(11.3,18.7,5,5,roll,0);
  shell(18.7,41,5,5,white);
  shell(41,46.9,5,5,roll,8);
  shell(46.9,50.2,5,5,black);
  shell(50.2,69.4,5,5,white);
  shell(69.4,73.4,5,5,roll,0);
  shell(73.4,74.6,5,5,black);
  shell(74.6,78.7,5,3.3,white);
  shell(78.7,80.4,3.3,3.3,roll,8);
  shell(80.4,90,3.3,3.3,white);
  shell(90,91.1,3.3,3.3,black);
  shell(91.1,98.6,3.3,1.96,white);
  shell(98.6,104.1,1.96,1.96,silver);
  shell(104.1,107.9,2.02,.52,white);
  for(const y of [11.3,12,18.7,22.5,41,46.9,50.2,54,68,73.4,74.6,78.7,80.4,89.8,91,98.6,104.1]){
    const r=(y<78?5:y<98?3.3:2.02)+.058;
    rocket.cyl(r,r,.135,X,y-.067,0,y===46.9||y===73.4?black:silver,48);
  }
  for(let i=0;i<96;i++) {
    const a=i*TAU/96;
    for(const [y,h,r] of [[11.6,6.8,5],[41.2,5.5,5],[50.3,3.45,5],[74.7,3.86,4.96]]) {
      const top=r-(y>74?1.59:0);
      const ink=(y<20||y===41.2) && ((i%24<12)===(y<20))?dark:pearl;
      beam(rocket,polar(r,y,a),polar(top,y+h,a),.082,ink);
    }
  }
  const glyphs={
    C:'301001031434',H:'0004 3034 0232',I:'0030 m0m4 0434',N:'04003430',
    A:'040110203134 0232',3:'00303202 323404',9:'043430000232'
  };
  function letter(g,char,x,y,w,h,ink,point) {
    for(const line of glyphs[char].split(' ')) {
      let prev;
      for(let i=0;i<line.length;i+=2) {
        const u=line[i]==='m'?0:line[i]/3-.5;
        const p=point(x+w*u,y+h*(.5-line[i+1]/4));
        if(prev) beam(g,prev,p,w*.21,ink,w*.21);
        prev=p;
      }
    }
  }
  // 以 30 × 20 网格绘制五星红旗。四颗小星各有一个尖角朝向大星。
  function flag(a) {
    const point=(u,v,r)=>polar(r,39.6-v*.112,a+(u-15)*.112/5);
    for(let i=0;i<15;i++) {
      const u=i*2;
      panel(rocket,point(u,0,5.053),point(u,20,5.053),point(u+2,20,5.053),point(u+2,0,5.053),scarlet);
    }
    for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]) {
      const angle=r===3?-Math.PI/2:Math.atan2(5-y,5-x);
      const tip=i=>{
        const theta=angle+i*Math.PI/5, length=r*(i%2?.382:1);
        return point(x+length*Math.cos(theta),y+length*Math.sin(theta),5.081);
      };
      for(let i=0;i<10;i++) rocket.tri(point(x,y,5.081),tip(i+1),tip(i),yellow);
    }
  }
  const scarlet=col(0xde2910),yellow=col(0xffde00);
  for(let i=0;i<4;i++) {
    const a=i*TAU/4;
    const wrap=(u,y)=>polar(5.07,y,a+u/5);
    for(const [j,c] of [...'CHINA'].entries()) {
      letter(rocket,c,0,35.1-2.58*j,1.46,1.95,scarlet,wrap);
      letter(rocket,c,0,66.7-2.21*j,1.2,1.57,scarlet,wrap);
    }
    flag(a);
    const angle=a+Math.PI/4;
    beam(rocket,polar(5,13,angle),polar(5,48,angle),.26,pearl,.22);
    beam(rocket,polar(5,51,angle),polar(5,72,angle),.18,silver);
    // 发动机整流罩、三角尾翼和包边。
    const [x,,z]=polar(4.43,0,angle);
    rocket.cyl(.22,1.85,6.1,x,11.35,z,white,20);
    const tip=polar(7.7,11.4,angle),root=polar(5,11.35,angle),high=polar(5,15.1,angle);
    rocket.tri(root,tip,high,silver);
    beam(rocket,tip,high,.16,white);
    beam(rocket,tip,root,.18,dark);
  }
  rocket.cyl(5,5,.26,X,11.25,0,dark,48);
  // 五个钟形喷口，外圈四台围绕中央一台。
  const bells=[[0,0],[2.36,2.36],[-2.36,2.36],[2.36,-2.36],[-2.36,-2.36]];
  for(const [x,z] of bells) {
    for(const [y,r,rt,h] of [[8,1.76,1.55,1],[9,1.55,.73,1.64],[10.64,.73,.89,.69]]) {
      rocket.add(new THREE.CylinderGeometry(rt,r,h,28,1,true),steel,rocket.xf(X+x,y+h/2,z));
    }
    for(let k=0;k<6;k++) {
      const r=1.8-k*.078;
      rocket.cyl(r,r,.074,X+x,8+k*.3,z,k%2?steel:silver,24);
    }
    rocket.cyl(1.69,1.69,.06,X+x,8.04,z,black,28);
  }
  // 服务舱板缝、逃逸塔及头锥。
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    beam(rocket,polar(1.96,98.7,a),polar(1.96,104,a),.064,steel);
    if(i%3===0) {
      const [x,y,z]=polar(2,101.4,a);
      rocket.box(.71,.82,.32,x,y,z,white,a);
      const u=a+Math.PI/4;
      beam(rocket,polar(.95,107.18,u),polar(.38,112.6,u),.135,white);
      for(let j=0;j<3;j++) {
        const r=.91-j*.18,h=107.57+j*1.65;
        beam(rocket,polar(r,h,u),polar(r-.18,h+1.65,u+TAU/4),.081,silver);
      }
    }
  }
  rocket.cyl(.51,.51,.31,X,107.8,0,black,24);
  rocket.cyl(.44,.53,5.05,X,112.28,0,white,24);
  rocket.cyl(.46,.46,.57,X,116.77,0,black,24);
  rocket.cone(.44,1.51,X,117.34,0,white,24);
  const vehicle=add(rocket,'镜湖 · 土星五号',X,8,0);

  // 脐带塔。角柱、横梁及斜撑保留远景轮廓，塔芯为电梯井和成束的竖管。
  const tower=local();
  const bottom=7.8,step=6,levels=18,roof=bottom+step*levels;
  tower.box(3.6,108,3.7,T-1.3,bottom,-1.4,oxide);
  for(const x of [T-2.68,T+.08]) tower.box(.21,108,.22,x,bottom,.5,pearl);
  for(let i=0;i<5;i++) {
    const x=T+.94+i*.58;
    tower.cyl(.21,.21,108,x,bottom,-2.44,i%2?white:silver,8);
    for(let j=0;j<levels;j++) d.cyl(.29,.29,.25,x,bottom+step*j+1,-2.44,steel,8);
  }
  for(const x of [T-5,T+5]) for(const z of [-5,5])
    tower.box(.75,108,.75,x,bottom,z,red);
  for(let j=0;j<=levels;j++) {
    const y=bottom+step*j;
    tower.box(11.26,.37,11.26,T,y-.37,0,steel);
    for(const sign of [-1,1]) {
      tower.box(11.55,.42,.28,T,y-.4,sign*5.59,red);
      tower.box(.28,.42,11.55,T+sign*5.59,y-.4,0,red);
      rail(T-5.5,y,sign*5.5,T+5.5,sign*5.5);
      rail(T+sign*5.5,y,-5.5,T+sign*5.5,5.5);
    }
    if(j===levels) break;
    for(const sign of [-1,1]) for(const dir of [-1,1]) {
      beam(tower,[T+dir*5,y,sign*5],[T-dir*5,y+step,sign*5],.255,red);
      beam(tower,[T+sign*5,y,dir*5],[T+sign*5,y+step,-dir*5],.255,red);
    }
    // 塔内折返楼梯。
    for(const sign of [-1,1]) {
      const h=y+(sign>0?0:3), z=sign>0?3.55:1.89;
      beam(d,[T-3.4*sign,h,z],[T+3.4*sign,h+3,z],1.32,silver,.24);
      beam(d,[T-3.4*sign,h+1,z+.65],[T+3.4*sign,h+4,z+.65],.068,gold);
      for(let n=0;n<10;n++) d.box(.72,.13,1.32,T+(n-4.5)*.68*sign,h+.3*n,z,pearl);
    }
    if(j%3===0) tower.glowBox(1.52,.37,.38,T,y+4.95,5.45,white);
  }
  air.box(11.4,108,11.4,T,bottom,0,red);
  const arms=[],clamps=[];
  // 九道摆臂随箭体收窄逐渐伸长，最上层为封闭式白色登舱室。
  for(const [i,y] of [15.2,39.5,48.7,53.4,69.3,76.4,87.5,96.1,104.6].entries()) {
    const crew=i===8, end=X-[5,5,5,5,5,4.24,3.3,2.38,1.7][i];
    const x0=T+7.35,span=end-x0,mid=x0+span/2;
    tower.box(2.6,.61,2.15,x0-1.18,y-.38,0,red);
    tower.cyl(.68,.68,3.35,x0,y-.66,0,oxide,14);
    const arm=local();
    arm.box(span,.36,2.96,mid,y-.28,0,red);
    for(const sign of [-1,1]) {
      const z=sign*1.31;
      arm.box(span,.19,.18,mid,y+1.73,z,red);
      for(let j=0;j<6;j++)
        beam(arm,[x0+span*j/6,y+(j%2)*1.78,z],[x0+span*(j+1)/6,y+((j+1)%2)*1.78,z],.15,red);
      rail(x0,y,z,end,z,arm);
      beam(arm,[x0,y-1.78,z*.61],[mid,y-.28,z*.61],.19,oxide);
      if(!crew) beam(arm,[x0,y+.71,z*.53],[end,y+.71,z*.53],.43,pearl);
    }
    if(crew) {
      arm.box(4.18,2.65,3.26,end-2,y,0,white);
      arm.box(span-4,.21,3.1,x0+(span-4)/2,y+2.39,0,pearl);
      for(const sign of [-1,1]) for(let j=0;j<3;j++)
        arm.box(.67,.88,.07,end-1-j*1.06,y+1.22,sign*1.65,glass);
    } else arm.box(.63,2,2.32,end-.28,y-.12,0,silver);
    arms.push({mesh:add(arm,'连接臂 '+(i+1),x0,y,0),span});
  }

  // 顶部回转吊机、配重、吊钩和航空灯。
  tower.cyl(2.24,2.47,5.3,T,roof,0,steel,20);
  air.cyl(2.24,2.47,5.3,T,roof,0,steel,12);
  const boom=roof+5.8;
  const crane=local();
  crane.box(31,.65,2.6,T+7.5,boom-.5,0,red);
  crane.box(4.5,2.5,3.43,T-5.6,boom,0,dark);
  crane.box(2.87,2.41,3.12,T,boom,0,white);
  crane.box(2.52,1.18,3.18,T,boom+.96,0,glass);
  for(const z of [-1,1]) {
    beam(crane,[T,boom+7,z],[T-7,boom+2.46,z],.15,steel);
    beam(crane,[T,boom+7,z],[T+23,boom+1.9,z],.14,steel);
    beam(crane,[T,boom+7,z],[T-1,boom,z],.39,red);
    beam(crane,[T,boom+7,z],[T+2,boom,z],.39,red);
    beam(crane,[T+2,boom+1.9,z],[T+23,boom+1.9,z],.23,red);
    for(let j=0;j<12;j++) beam(crane,[T+2+j*1.75,boom+1.9*(j%2),z],
      [T+2+(j+1)*1.75,boom+1.9*((j+1)%2),z],.145,red);
    beam(crane,[T+22,boom,z*.35],[T+22,boom-5,z*.35],.061,dark);
  }
  crane.box(.77,.97,.94,T+22,boom-5.15,0,gold);
  const jib=add(crane,'塔顶吊机',T,boom,0);
  tower.cyl(.094,.21,4.3,T,boom+7,0,pearl,8);
  tower.glowBox(.49,.56,.49,T,boom+11.3,0,red);
  air.box(2.8,11.9,2,T,boom,0,red);
  add(tower,'镜湖 · 发射塔与登舱桥');

  // 台座中间留出导流槽，混凝土台肩分开建碰撞，桥下可以穿行。
  const pad=local();
  pad.box(94,.18,86,0,-.12,0,concrete);
  pavementIndex(scene).add(pad.p.slice());
  pad.box(11,.08,21,0,-.004,33,steel);
  for(let i=-4;i<=4;i++) {
    d.box(.055,.013,86,i*10,.06,0,steel);
    d.box(94,.013,.055,0,.06,i*10,steel);
  }
  pad.box(13,.16,34,X,-.074,0,dark);
  for(const z of [-12.2,12.2]) {
    pad.box(13,2.34,5.6,X,5.46,z,dark);
    air.box(13,2.34,5.6,X,5.46,z,dark);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<6;i++) d.box(.16,.026,1.77,side*4.53,.08,24+i*3.4,white);
    const x=X+side*10.5;
    b.box(8,5.47,30,x,0,0,steel);
    for(let j=-3;j<=3;j++) pad.box(8.6,5.27,.61,x,0,j*4.73,silver);
    pad.box(.35,.16,34,X+side*6.19,-.054,0,gold);
    for(const z of [-4.2,4.2]) {
      const foot=X+side*6.78;
      pad.box(1.41,2.42,1.46,foot,7.8,z,red);
      const hold=local();
      beam(hold,[foot,9.33,z],[X+side*4.12,11.73,z*.68],.64,oxide);
      clamps.push({mesh:add(hold,"压紧臂",foot,9.33,z),side});
      pad.box(1.27,.77,1.57,foot,9.94,z,gold);
    }
  }
  b.box(14,5.47,30,-13.5,0,0,steel);
  for(const [x,w] of [[-9.5,22],[18.5,8]]) {
    pad.box(w,2.34,30,x,5.46,0,dark);
    air.box(w,2.34,30,x,5.46,0,dark);
  }
  for(const sign of [-1,1]) {
    const z=sign*15.1;
    rail(-20.5,7.8,z,22.5,z);
    for(const y of [5.48,7.56]) pad.box(43,.23,.28,1,y,z,steel);
    for(let i=0;i<22;i++) pad.box(.2,2.14,.26,-20+i*2,5.52,z,steel);
    for(const x of [-20.5,22.5]) rail(x,7.8,0,x,z);
  }
  pad.box(11.7,4.33,.4,-10.6,.77,15.1,blue);
  for(const [i,c] of [...'39A'].entries()) letter(pad,c,-13.5+i*2.86,2.91,1.83,2.82,white,(x,y)=>[x,y,15.39]);
  // 正面检修舱、导流槽边缘的防撞条和平台外侧的成束管路。
  for(const x of [-18.61,-1.82,18.52]) {
    pad.box(2.91,3.86,.34,x,.39,15.35,dark);
    for(let i=0;i<12;i++) d.box(2.59,.13,.12,x,.71+i*.28,15.56,silver);
    pad.glowBox(1.46,.18,.36,x,4.64,15.4,pearl);
  }
  for(const sign of [-1,1]) {
    const x=X+sign*6.94;
    pad.box(.88,5.4,.4,x,.07,15.21,black);
    for(let i=0;i<5;i++) {
      const y=.13+i*1.05;
      panel(d,[x-.44,y,15.43],[x+.44,y+.52,15.43],
        [x+.44,y+1.01,15.43],[x-.44,y+.49,15.43],gold);
    }
    for(let i=0;i<3;i++) {
      const u=1+sign*22.07,y=1.39+i*.98;
      const pipe=i===1?red:pearl;
      pad.add(new THREE.CylinderGeometry(.29,.29,27,12),pipe,pad.xf(u,y,0,0,Math.PI/2));
      for(let j=-3;j<=3;j++)
        d.add(new THREE.CylinderGeometry(.38,.38,.19,12),steel,d.xf(u,y,j*4,0,Math.PI/2));
    }
    for(const z of [-10,0,10]) b.box(.53,3.99,.52,1+sign*22.08,0,z,steel);
  }
  // 球形储罐和环廊，管廊沿后场接入塔基。
  for(const [x,z,r] of [[-33,-26,7.25],[34,-26,5.35]]) {
    const h=r+3;
    for(let j=0;j<8;j++) {
      const a=j*TAU/8,u=x+.69*r*Math.sin(a),v=z+.69*r*Math.cos(a);
      b.cyl(.32,.47,h,u,0,v,steel,8);
      pad.cyl(.69,.77,.61,u,0,v,concrete,10);
    }
    pad.add(new THREE.SphereGeometry(r,32,20),white,pad.xf(x,h,z));
    pad.cyl(r+.44,r+.44,.19,x,h,z,silver,40);
    pad.cyl(1.46,1.54,.64,x,h+r-.14,z,steel,16);
    air.cyl(r,r,r*2,x,h-r,z,white,16);
    for(let j=0;j<16;j++) {
      const a=j*TAU/16,c=(j+1)*TAU/16;
      rail(x+(r+.37)*Math.sin(a),h,z+(r+.37)*Math.cos(a),x+(r+.37)*Math.sin(c),z+(r+.37)*Math.cos(c));
    }
    for(const dx of [-.51,.51]) {
      beam(pad,[x+dx,4.95,z],[x+dx,4.95,-12],.56,silver);
      beam(pad,[x+dx,4.95,-12],[x*.46,4.95,-12],.56,silver);
    }
    air.box(1.6,.56,14,x,4.67,-19,silver);
    air.box(Math.abs(x)*.54,.56,.56,x*.73,4.67,-12,silver);
    b.box(.48,4.66,.48,x,0,-12,steel);
    pad.box(2,.27,1,x,4.4,-12,steel);
  }
  for(const sign of [-1,1]) for(const z of [-36,29]) {
    const x=sign*43;
    b.cyl(.18,.38,16,x,0,z,steel,10);
    pad.box(3.45,1.43,.56,x,15.8,z,dark);
    for(let k=-1;k<=1;k++) pad.glowBox(.92,.94,.29,x+k*1.08,16.05,z-.36*Math.sign(z),pearl);
  }
  add(pad,'镜湖 · 39A 发射平台');
  b.trackTelescope=buildRadioTelescope(b,s,scene);
  return createLaunchSequence(scene,s,{vehicle,bells,arms,clamps,jib});
}
