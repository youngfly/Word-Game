/* 镜湖新城西南郊 · 星梦影城乐园 */
'use strict';

function buildStarlight(b,s,scene) {
  const pi=Math.PI,tau=2*pi;
  const [ivory,rose,blue,navy,gold,aqua,red,mint,paving,leaf,glass]=
    [0xffefce,0xffaba4,0x3961ca,0x202956,0xffbc37,0x35cddd,0xe44754,0x5ac1ac,0xe9c4a1,0x388856,0x254974].map(col);
  const colors=[red,gold,mint,blue,rose];
  // 静态建筑、活动设施及站点共用同一比例，人物保持原尺寸。
  const scale=s.scale;
  b.at(s.x,s.h,s.z,s.ang,scale);
  const barrier=b.collision.at(s.x,s.h,s.z,s.ang,scale);
  const wheelX=-74,wheelZ=-5;
  // 只登记铺装面，避免把屋顶、轨道和装饰物下方的草坪一起清掉。
  const pavement=pavementIndex(scene);
  const plazaStart=b.p.length;
  // 北门、放映厅和两列带雨棚的街铺
  b.box(21,.16,110,0,0,27,paving);
  b.box(110,.14,11,0,0,0,paving);
  for(const z of [30,0,-32]) b.cyl(19,19,.19,0,0,z,ivory,48);
  pavement.add(b.p.slice(plazaStart));
  for(const side of [-1,1]) {
    const x=side*10;
    b.box(5,10,6,x,0,71,red);
    for(let i=0;i<3;i++) b.box(5.6-i,1,6.6-i,x,10+i,71,i===1?gold:ivory);
    b.glowBox(.6,8,.3,x,1,74.1,gold);
    for(let i=0;i<3;i++) {
      const z=62-i*8,h=[10,13,9][i],u=side*16;
      b.box(11,h,7.9,u,0,z,[mint,rose,ivory][i]);
      b.box(11.6,.6,8,u,h,z,ivory);
      b.box(.3,3,6,side*10.5,.3,z,glass);
      for(let j=-1;j<=1;j++) {
        b.box(.4,2.5,1.5,side*10.5,5,z+j*2.25,navy);
        b.glowBox(.44,2,1.1,side*10.5,5.2,z+j*2.25,gold);
      }
      for(let j=0;j<8;j++) b.box(2.7,.45,.99,side*9.4,3.6,z-3.5+j,j%2?red:ivory);
    }
    for(let j=1;j<8;j++) {
      const z=21-j*6;
      b.cyl(.09,.16,4,side*9,0,z,navy);
      b.ball(.5,side*9,4,z,gold);
      if(Math.abs(z)>6) {
        b.box(3,.7,5.7,side*13,0,z,leaf);
        for(let k=-1;k<=1;k++) b.ball(.65,side*13,.8,z+k*1.6,colors[(j+k+5)%5],1,.7,1,0);
      }
    }
  }
  b.box(18,3,3,0,7,71,navy);
  for(const y of [7,10]) b.glowBox(19,.3,3.4,0,y,71,gold);
  for(let i=-9;i<=9;i++) for(const y of [7.6,9.5]) b.box(.54,.32,.1,i*.88,y,72.51,ivory);
  // 五角星门徽
  for(let i=0;i<5;i++) {
    const a=i*tau/5;
    b.add(new THREE.ConeGeometry(1.35,3,4),gold,b.xf(-1.6*Math.sin(a),12.8+1.6*Math.cos(a),72,0,0,a));
  }

  // 星冠城堡，塔楼从外堡向中央逐层抬高
  function tower(x,z,r,h) {
    b.cyl(r,r*1.1,h,x,0,z,rose,12);
    for(const y of [1,h*.57,h-.8]) b.cyl(r*1.16,r*1.1,.85,x,y,z,ivory,12);
    for(let j=0;j<8;j++) {
      const a=j*pi/4;
      b.box(r*.4,3,.38,x+r*Math.sin(a),h-4.5,z+r*Math.cos(a),glass,a);
      b.box(.9,1,.8,x+r*Math.sin(a),h,z+r*Math.cos(a),ivory,a);
    }
    b.cone(r*1.32,r*2.9,x,h+.5,z,blue,12);
    b.cyl(.08,.12,3,x,h+r*2.9,z,gold);
    b.ball(.5,x,h+r*2.9+.5,z,gold);
    b.box(2.3,1,.15,x+1.1,h+r*2.9+2,z,red);
  }
  b.box(27,18,13,0,0,-48,ivory);
  b.gable(29,8,15,0,18,-48,blue);
  tower(0,-51,6,36);
  for(const side of [-1,1]) {
    tower(side*12,-44,4.6,25);
    b.box(19,8,4,side*13,0,-33,ivory);
    tower(side*22,-33,3.4,13);
    tower(side*6,-31,3,16);
  }
  arcade(b,0,5,-33,3.6,4,4,ivory,gold,true);
  b.cyl(5,5,.4,0,0,-39,paving,24);
  for(let j=0;j<32;j++) {
    const a=j*tau/32,x=79*Math.sin(a),z=79*Math.cos(a);
    if((z>65 && Math.abs(x)<23) || (x>65 && Math.abs(z)<14)) continue;
    if(x< -30 && x> -59 && z< -46) continue;
    if(x< -70 && Math.abs(z)<25) continue;
    b.cyl(.4,.6,3,x,0,z,P.trunk);
    b.ball(3,x,5,z,leaf,1,1.5,1);
  }

  // 动态物件共用园区坐标，静态支架留在建筑碰撞网格内。
  const group=new THREE.Group();
  group.position.set(s.x,s.h,s.z);
  group.scale.setScalar(scale);
  group.rotation.y=s.ang;
  scene.add(group);
  const d=b.detail();
  const signs=streetLettering(group,{x:0,h:0,z:0},[
    ['星 梦 影 城 乐 园','#19204a'],['星光照相馆','#3c4279'],['糖果工坊','#aa3758'],
    ['海湾冰室','#157473'],['星际礼品店','#344670'],['玫瑰烘焙坊','#963e47'],
    ['胶片咖啡馆','#724336'],['云端之轮','#284577'],['极速彗星','#963132'],
    ['星光剧场   CINEMA','#2d2349'],['售 票 处','#97293b'],['旋转木马','#8e3658'],
    ['F  ·  第一视角乘坐','#116455'],['午夜钟楼 · 鬼屋','#502351'],
    ['云霄跳楼机','#1c5082'],['彩虹旋转茶杯','#a4395f']
  ],'星梦影城 · 灯箱');
  signs.add(0,0,8.55,72.59,13.6,1.43);
  function ring(x,y,z,r,w,color) {
    d.add(new THREE.RingGeometry(r-w,r,64),color,d.xf(x,y,z,0,-pi/2));
  }
  // 环园步道与主轴拼花
  const pathStart=d.p.length;
  ring(0,.095,0,60,6,paving);
  for(const r of [54.35,59.95]) ring(0,.11,0,r,.3,ivory);
  for(const side of [-1,1]) {
    for(const z of [32,-34]) {
      const end=[side*47,.105,z];
      beam(d,[side*7,.105,z],end,6,paving,.04);
      for(const dz of [-2.8,2.8]) beam(d,[side*7,.135,z+dz],[side*47,.135,z+dz],.2,ivory,.02);
    }
  }
  pavement.add(d.p.slice(pathStart));
  for(const side of [-1,1]) {
    for(const x of [5.6,6.2]) d.box(.22,.02,108,side*x,.193,27,gold);
    for(let i=0;i<34;i++) {
      const z=i*3-20;
      d.box(.88,.018,.88,side*5.9,.22,z,navy,pi/4);
      d.box(.5,.02,.5,side*5.9,.24,z,gold,pi/4);
    }
    // 步道外缘的彩旗、修剪灌木和灯柱
    for(let i=1;i<=14;i++) {
      const a=side*i*pi/15,x=64*Math.sin(a),z=64*Math.cos(a);
      if(Math.abs(x)<24 || Math.abs(z)<12) continue;
      if(side<0 && (z>10 && z<36 || z< -35 && x< -27)) continue;
      b.cyl(.1,.16,6,x,0,z,navy);
      d.ball(.28,x,6,z,gold);
      d.box(1.6,3,.1,x+.85,2.75,z,colors[i%5]);
      d.box(.65,.65,.14,x+.85,4.3,z,ivory,0);
      for(let k=0;k<5;k++) {
        const u=a+k*.038;
        d.ball(1.48,67*Math.sin(u),.7,67*Math.cos(u),k%2?leaf:mint,1,1.15,1,0);
      }
    }
    // 北门售票窗、胶片边框和竖向灯带
    const x=side*10;
    d.box(3.8,2.6,.5,x,.7,74.28,navy);
    b.box(4.4,.3,1.4,x,1,74.65,gold);
    signs.add(10,x,3.9,74.6,3.8,1.1);
    for(const dx of [-2.2,2.2]) {
      d.box(.34,9,.4,x+dx,.15,74,ivory);
      for(let j=0;j<12;j++) d.ball(.16,x+dx,1+j*.68,74.26,gold,1,1,1,0);
    }
    for(let j=0;j<3;j++) {
      const z=62-8*j;
      const roof=[10,13,9][j]+.6;
      if(b.cityKit){
        const face=b.cityKit.facade(s.x-side*10.5*scale,s.h,s.z-z*scale,side*pi/2);
        for(const k of [-1,1]) face.boutique(k*1.85*scale,.43*scale,.26*scale,2.47*scale,2.63*scale,(j+(side>0?3:0))%6);
      }
      for(const dz of [-2.25,0,2.25]){
        for(const k of [-1,1])
          d.box(.52,2.62,.21,side*10.12,4.96,z+dz+k*.83,ivory);
        d.box(.79,.22,2.09,side*10.11,7.53,z+dz,gold);
        d.box(.66,.42,1.81,side*10.08,4.99,z+dz,rose);
        d.box(.51,.31,1.72,side*10.08,5.4,z+dz,leaf);
      }
      for(let k=-3;k<=3;k++){
        d.box(.52,.55,.58,side*10.29,roof-.93,z+k,ivory);
        d.ball(.16,side*9.97,roof-.64,z+k,gold,1,1,1,0);
      }
      d.box(10,.22,6.8,side*16,roof,z,navy);
      d.box(7,.46,4.2,side*16,roof+.22,z,glass);
      for(let k=-2;k<=2;k++) d.box(.13,.12,4.3,side*16+k*1.4,roof+.68,z,gold);
      for(const dz of [-3,0,3]) {
        d.box(.25,6.8,1.8,side*21.49,1,z+dz,ivory);
        d.box(.32,6.3,1.4,side*21.5,1.25,z+dz,glass);
        d.box(.42,.25,1.5,side*21.5,4.3,z+dz,gold);
      }
      signs.add((side<0?1:4)+j,side*9.95,4.55,z,7,.94,-side*pi/2);
      for(const dz of [-3.6,3.6]) {
        b.box(.65,8,.48,side*10.35,0,z+dz,ivory);
        d.box(.9,.7,.82,side*10.35,0,z+dz,navy);
      }
      for(let k=-3;k<=3;k++) {
        d.box(.14,3,.09,side*10.29,.32,z+k,gold);
        d.box(.32,.25,.65,side*10.18,1.1,z+k,colors[(k+3+j)%5]);
      }
      d.box(.45,.25,7.7,side*10.2,8,z,ivory);
      for(const dz of [-2.25,0,2.25]) {
        d.box(.6,.16,1.65,side*10.1,6.38,z+dz,navy);
        d.box(.6,2.25,.12,side*10.1,5.1,z+dz,navy);
      }
    }
    // 广场的分层花坛与长椅
    for(const z of [17,47,-19,-51]) {
      const u=side*(z===47?28:z===-51?25:20);
      b.cyl(4.8,4.9,.48,u,0,z,ivory,24);
      d.cyl(4.5,4.5,.25,u,.48,z,leaf,24);
      barrier.cyl(4.46,4.46,1.25,u,0,z,leaf,24);
      for(let j=0;j<30;j++) {
        const a=tau*j/30;
        d.ball(.53,u+3.9*Math.cos(a),.84,z+3.9*Math.sin(a),j%3?rose:red,1,.85,1,0);
        if(j%2===0) d.ball(.56,u+2.55*Math.cos(a),.95,z+2.55*Math.sin(a),gold,1,1,1,0);
      }
      b.cyl(.24,.45,4,u,0,z,P.trunk);
      for(let k=0;k<3;k++) d.ball(2.3-k*.47,u,3+k*1.55,z,leaf,1,.86,1);
      for(const dz of [-5.7,5.7]) {
        b.box(3.6,.14,.76,u,.41,z+dz,P.wood);
        barrier.box(3.6,1,.76,u,0,z+dz,navy);
        b.box(3.6,.52,.14,u,.63,z+dz-Math.sign(dz)*.33,P.wood);
        for(const dx of [-1.4,1.4]) d.box(.16,1.06,.18,u+dx,0,z+dz-Math.sign(dz)*.33,navy);
      }
    }
  }
  for(const r of [10.2,14,15]) ring(0,.214,29,r,.32,gold);
  for(let i=0;i<32;i++) {
    const a=tau*i/32;
    d.box(.95,.02,.95,12*Math.sin(a),.21,29+12*Math.cos(a),i%2?mint:blue,a+pi/4);
  }
  for(let i=0;i<16;i++) {
    const a=tau*i/16;
    d.add(new THREE.ConeGeometry(.9,6,4),i%2?gold:navy,d.xf(4*Math.sin(a),.23,4*Math.cos(a),a,pi/2,0,1,1,.014));
  }
  ring(0,.245,0,7.5,.33,red);
  // 塔顶金边、窗框、雉堞、中央钟面
  function spire(x,z,r,h) {
    for(const k of [.12,.45,.72]) {
      const radius=r*1.32*(1-k);
      d.cyl(radius,radius+.23,.32,x,h+.5+2.9*r*k,z,gold,12);
    }
    for(let j=0;j<8;j++) {
      const a=tau*j/8;
      for(const y of [h*.28,h*.68]) {
        const u=x+r*1.045*Math.sin(a),v=z+r*1.045*Math.cos(a);
        d.box(1.22,2.65,.36,u,y,v,ivory,a);
        d.box(.83,2.25,.4,u,y+.17,v,glass,a);
        d.box(.1,2.25,.44,u,y+.17,v,gold,a);
      }
    }
  }
  spire(0,-51,6,36);
  for(const side of [-1,1]) {
    spire(side*12,-44,4.6,25);
    spire(side*22,-33,3.4,13);
    spire(side*6,-31,3,16);
    for(let j=0;j<7;j++) {
      const x=side*(9+j*1.7);
      d.box(.94,1,.9,x,8,-31.45,ivory);
      d.box(.44,2,.16,x,4.8,-30.98,navy);
      d.box(1,.27,.5,x,4.65,-30.89,gold);
    }
    // 城堡两翼的睡莲池
    const x=side*38,z=-45;
    const pondStart=d.p.length;
    for(const [r,y,c] of [[10,.24,ivory],[9.5,.28,aqua]]) {
      d.add(new THREE.CylinderGeometry(r,r,.28,36),c,d.xf(x,y-.14,z,0,0,0,1,1,.62));
    }
    pavement.add(d.p.slice(pondStart));
    for(let i=0;i<12;i++) {
      const a=tau*i/12,u=x+7*Math.sin(a),v=z+4*Math.cos(a);
      d.cyl(.72,.72,.06,u,.3,v,leaf);
      d.ball(.35,u,.46,v,rose,1,.7,1,0);
    }
  }
  b.box(6.8,5,3,0,9,-33,rose);
  b.cone(5.1,6,0,14,-33,blue,4,pi/4);
  for(const [r,z,c] of [[2.14,-31.36,gold],[1.91,-31.25,navy]]) {
    d.add(new THREE.CylinderGeometry(r,r,.2,32),c,d.xf(0,11.61,z,0,pi/2));
  }
  for(let j=0;j<12;j++) d.ball(.118,1.6*Math.cos(j*pi/6),11.61+1.6*Math.sin(j*pi/6),-31.1,ivory,1,1,1,0);
  beam(d,[0,11.61,-31],[.94,12.24,-31],.14,gold);
  beam(d,[0,11.61,-31],[-.6,12.8,-31],.13,gold);
  function moving(g,x,y,z) {
    const m=g.mesh(MAT);
    m.position.set(x,y,z);
    group.add(m);
    return m;
  }
  // 圆形构件的正面朝 +Z，随座舱合批，避免每个铆钉单独绘制。
  function medallion(g,x,y,z,r,c,depth=.08){
    g.add(new THREE.CylinderGeometry(r,r,depth,24),c,g.xf(x,y,z,0,pi/2));
  }
  function star(g,x,y,z,r,c){
    const point=i=>[x+Math.sin(i*pi/5)*r*(i%2?.46:1),y+Math.cos(i*pi/5)*r*(i%2?.46:1),z];
    for(let i=0;i<10;i++) g.tri([x,y,z+r*.19],point(i+1),point(i),c);
  }
  b.cyl(9,9.4,.85,0,0,29,gold,48);
  b.cyl(8.6,8.6,.12,0,.85,29,aqua,48);
  b.cyl(2,3,2,0,.95,29,navy,24);
  const globe=new GeoBuilder();
  globe.ball(5,0,0,0,blue,1,1,1,4);
  for(let i=0;i<8;i++) globe.add(new THREE.TorusGeometry(5,.06,5,48),aqua,globe.xf(0,0,0,i*pi/8));
  for(let i=-2;i<=2;i++) globe.add(new THREE.TorusGeometry(Math.sqrt(25-4*i*i),.07,5,48),aqua,globe.xf(0,i*2,0,0,pi/2));
  for(const [lon,lat,w,h] of [[0,.55,2,1.1],[.2,.03,1,1.8],[1.1,.6,2,1],[1.8,-.55,1,.7],[3,.6,1.6,1.4],[3.4,-.3,1,1.8],[4.8,.3,1.2,.7]]) {
    globe.add(new THREE.IcosahedronGeometry(1,1),mint,globe.xf(4.9*Math.sin(lon)*Math.cos(lat),4.9*Math.sin(lat),4.9*Math.cos(lon)*Math.cos(lat),lon,-lat,0,w,h,.45));
  }
  const earth=moving(globe,0,7.7,29);
  b.add(new THREE.TorusGeometry(6,.32,8,64),gold,b.xf(0,7.7,29,0,1.18,.2));
  for(let i=0;i<16;i++) {
    const a=i*tau/16;
    const jet=t=>[(8-4*t)*Math.sin(a),1+10*t*(1-t),29+(8-4*t)*Math.cos(a)];
    for(let k=0;k<8;k++) beam(b,jet(k/8),jet((k+1)/8),.12,aqua);
  }

  // 摩天轮吊舱反向补偿轮盘转角，保持水平。
  const rim=new GeoBuilder(),pods=[];
  const wheelPath=b.p.length;
  b.box(28,.16,7,-66,0,wheelZ+10,paving);
  b.box(10,.17,9,-41,0,-5,paving);
  b.box(30,.14,15,wheelX,0,wheelZ,ivory);
  pavement.add(b.p.slice(wheelPath));
  // 斜撑按高度分段，头顶有净空的部分不阻碍步行。
  const truss=b.overhead();
  for(const side of [-1,1]) {
    for(const dx of [-13,13]){
      const leg=y=>[wheelX+dx*(1-y/27),y,wheelZ+side*(6-4*y/27)];
      beam(truss,leg(0),leg(27),1.4,ivory);
      for(let y=0;y<5;y++) beam(barrier,leg(y),leg(y+1),1.4,ivory);
    }
    for(const r of [19,22]) rim.add(new THREE.TorusGeometry(r,.35,6,72),side===1?gold:red,rim.xf(0,0,side));
  }
  rim.ball(3,0,0,0,red);
  for(const side of [-1,1]){
    rim.at(0,0,0,side<0?pi:0);
    medallion(rim,0,0,2.66,3.46,gold,.46);
    medallion(rim,0,0,2.94,3.13,navy);
    star(rim,0,0,3.01,2.74,gold);
    for(let i=0;i<36;i++){
      const a=i*tau/36,r=i%2?19:22,q=41-r;
      beam(rim,[r*Math.sin(a),r*Math.cos(a),1],[q*Math.sin(a+tau/36),q*Math.cos(a+tau/36),1],.13,ivory);
    }
  }
  rim.at(0,0,0);
  for(let i=0;i<18;i++) {
    const a=i*tau/18;
    for(const side of [-1,1]) beam(rim,[0,0,side],[22*Math.sin(a),22*Math.cos(a),side],.17,ivory);
  }
  for(let i=0;i<72;i++) {
    const a=i*tau/72;
    for(const side of [-1,1]) rim.ball(.36,22*Math.sin(a),22*Math.cos(a),side*1.3,i%2?gold:ivory,1,1,1,0);
  }
  const wheel=moving(rim,wheelX,27,wheelZ);
  // 最低吊舱和上下客位置之间保留围栏，站台在围栏外。
  barrier.box(18,2.6,4.8,wheelX,0,wheelZ,navy);
  for(const side of [-1,1]){
    for(const y of [.68,1.4]) d.box(.1,.1,4.8,wheelX+side*9,y,wheelZ,gold);
    for(let i=-9;i<=9;i+=3) d.cyl(.09,.13,1.34,wheelX+i,.14,wheelZ+side*2.4,navy);
    for(const y of [.68,1.4]) d.box(18,.1,.1,wheelX,y,wheelZ+side*2.4,gold);
  }
  const cabinTypes=colors.map(color=>{
    const cabin=new GeoBuilder();
    cabin.box(3,.22,3,0,-3,0,color);
    for(const side of [-1,1]) {
      cabin.box(3,1.18,.14,0,-2.78,side*1.42,color);
      cabin.box(.14,1.18,2.8,side*1.42,-2.78,0,color);
      cabin.box(.64,.51,2.6,side*1.02,-2.78,0,navy);
    }
    for(const u of [-1.32,1.32]) for(const v of [-1.32,1.32])
      cabin.box(.14,1.5,.14,u,-1.6,v,navy);
    cabin.box(3.2,.35,3.2,0,-.25,0,color);
    for(let j=0;j<4;j++){
      cabin.at(0,0,0,j*pi/2);
      cabin.box(3,.1,.12,0,-1.64,1.49,gold);
      cabin.box(3,.1,.12,0,-.34,1.49,ivory);
      cabin.box(3,.14,.15,0,-2.8,1.48,navy);
      if(j%2){
        cabin.box(2.38,.46,.17,0,-2.22,1.27,navy);
        cabin.box(2.36,.12,.64,0,-1.99,1,rose);
      }else{
        medallion(cabin,0,-2.19,1.51,.49,ivory);
        star(cabin,0,-2.19,1.57,.39,color);
        for(const k of [-1,1]) cabin.box(.11,1.1,.1,k*.81,-2.78,1.5,gold);
      }
    }
    cabin.at(0,0,0).cyl(.55,1.48,.4,0,.1,0,navy,12);
    medallion(cabin,0,.18,0,.34,gold,2.38);
    return cabin.geometry();
  });
  for(let i=0;i<18;i++) {
    const a=i*tau/18,x=22*Math.sin(a),y=22*Math.cos(a);
    const pod=new THREE.Mesh(cabinTypes[i%cabinTypes.length],MAT);
    pod.castShadow=pod.receiveShadow=true;
    pod.position.set(x,y,0);
    wheel.add(pod);
    pods.push(pod);

  }

  // 发射直道和回程各有独立的轨道中心线。回环横向错开，进出口留出车身净宽。
  const points=[],loops=[];
  const point=(x,y,z)=>points.push(new THREE.Vector3(x,y,z));
  function loop(x,y,z,r,dir) {
    const start=points.length;
    for(let i=0;i<=48;i++) {
      const a=tau*i/48;
      point(x+dir*r*Math.sin(a),y+r*(1-Math.cos(a)),z-dir*12*(a-Math.sin(a))/tau);
    }
    loops.push({start,end:points.length-1,dir});
  }
  point(55,1,5); point(67,1,5); point(80,3,5); point(92,4,5);
  loop(104,4,5,18,1);
  point(119,4,-7); point(133,4,-7);
  loop(148,4,-7,14,1);
  point(161,4,-19); point(176,9,-19); point(191,21,-25);
  point(199,29,-41); point(193,28,-59); point(176,17,-68);
  point(154,6,-68); point(136,4,-68);
  loop(121,4,-68,16,-1);
  point(106,4,-56); point(91,9,-56); point(72,20,-55);
  point(52,19,-48); point(35,12,-34); point(28,6,-15);
  point(30,2,-3); point(37,1,4); point(45,1,5);
  const track=new THREE.CatmullRomCurve3(points,true);
  track.arcLengthDivisions=3000;
  const length=track.getLength(), train=[];
  // 车身与钢轨共用同一组姿态。翻转段用回环平面的法向定横轴，避免过垂直点时镜头跳转。
  const count=Math.ceil(length/.65),ds=length/count;
  const frames=[],seconds=[0],basis=new THREE.Matrix4();
  const worldUp=new THREE.Vector3(0,1,0);
  for(let i=0;i<count;i++) {
    const t=track.getUtoTmapping(i/count),p=track.getPoint(t),f=track.getTangent(t);
    const loop=loops.find(l=>t*points.length>=l.start && t*points.length<=l.end);
    const right=loop?new THREE.Vector3(0,0,-loop.dir):new THREE.Vector3().crossVectors(worldUp,f);
    const up=new THREE.Vector3().crossVectors(f,right).normalize();
    right.crossVectors(up,f).normalize();
    // 高位转弯与回站弯道向内倾斜。
    const bank=p.x>165?-.83*smoothstep(165,196,p.x):
      p.x<54?-.52*smoothstep(0,22,54-p.x)*smoothstep(0,12,5-p.z):0;
    right.applyAxisAngle(f,bank);
    up.crossVectors(f,right);
    const q=new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(right,up,f));
    frames.push({p,q,right,up});
    const distance=(i+.5)*ds;
    const speed=Math.min(Math.sqrt(1024-19.6*(p.y-4)),Math.sqrt(20*distance),Math.sqrt(8*(length-distance)));
    seconds.push(seconds[i]+ds/speed);
  }
  const duration=seconds[count];
  function distanceAt(t) {
    let lo=0,hi=count;
    while(hi-lo>1) {
      const mid=(lo+hi)>>1;
      if(seconds[mid]<=t) lo=mid; else hi=mid;
    }
    return ds*(lo+(t-seconds[lo])/(seconds[hi]-seconds[lo]));
  }
  // 轨枕与双轨分开合批，支柱只设在轨道下方没有其他车道的位置。
  const steel=b.overhead();
  const railPoint=(frame,side)=>frame.p.clone().addScaledVector(frame.right,side*.93).toArray();
  for(let i=0;i<count;i+=2) {
    const frame=frames[i],next=frames[i+2]||frames[0];
    for(const side of [-1,1]) beam(steel,railPoint(frame,side),railPoint(next,side),.29,red);
    // 低轨及列车扫过的宽度。高架段仍允许从下方穿行。
    if(Math.min(frame.p.y,next.p.y)<4){
      const {x,y,z}=frame.p;
      barrier.cyl(1.42,1.42,2.45,x,Math.max(0,y-.52),z,navy,10);
    }
    if(i%4===0) beam(steel,railPoint(frame,-1),railPoint(frame,1),.2,gold);
    const {x,y,z}=frame.p;
    if(i%16 || y<1.5 || frame.up.y<.6) continue;
    if(frames.some(({p},j)=>Math.abs(i-j)*ds>7 && p.y<y && Math.hypot(p.x-x,p.z-z)<3.6)) continue;
    const base=(getHeight(s.x-x*scale,s.z-z*scale)-s.h)/scale-1;
    b.cyl(.32,.58,y-base,x,base,z,navy,8);
    b.cyl(.8,1,1.45,x,base,z,ivory,8);
    d.cyl(.68,.73,.26,x,base+1.42,z,gold,8);
    d.cyl(.55,.45,.44,x,y-.55,z,blue,8);
    if(y>7) for(const side of [-1,1]) {
      const anchor=frames[(i+side*4+count)%count].p;
      beam(steel,[x,y-4,z],anchor.toArray(),.28,navy);
    }
  }
  for(let i=0;i<5;i++) {
    const g=new GeoBuilder();
    g.box(2.42,.56,2.12,0,.26,0,i%2?gold:aqua);
    g.box(2,.92,.28,0,.8,-.78,navy);
    for(const side of [-1,1]) {
      g.box(.16,.63,2,side*1.09,.8,0,red);
      g.box(.12,.55,.12,side*.72,.8,.65,navy);
    }
    g.box(1.56,.12,.12,0,1.32,.65,navy);
    g.box(2.14,.27,.33,0,1.71,-.78,red);
    g.box(2.21,.21,.17,0,.54,1.06,navy);
    for(const k of [-1,1]){
      g.box(.92,.2,1.07,k*.5,.81,-.11,blue);
      g.box(.78,.48,.23,k*.51,1.52,-.69,blue);
      g.box(.43,.14,.16,k*.39,1.32,.65,gold);
      medallion(g,.77*k,.61,1.17,.15,ivory);
      for(const z of [-.65,.65])
        g.add(new THREE.CylinderGeometry(.23,.23,.24,12),navy,g.xf(k*.93,.25,z,0,0,pi/2));
    }
    star(g,0,.54,1.17,.23,red);
    train.push(moving(g,0,0,0));
  }

  // 旋转木马亭，分色篷顶和木马共用转轴。
  function rideFence(x,z,r){
    barrier.cyl(r,r,1.65,x,0,z,navy,48);
    for(let i=0;i<32;i++){
      const at=(j,y)=>[x+r*Math.sin(j*tau/32),y,z+r*Math.cos(j*tau/32)];
      d.cyl(.075,.105,1.38,...at(i,.2),navy,6);
      for(const y of [.85,1.52]) beam(d,at(i,y),at(i+1,y),.09,gold);
    }
  }
  const cx=-42,cz=31;
  rideFence(cx,cz,10.36);
  const carouselStart=b.p.length;
  b.cyl(11,11.3,.4,cx,0,cz,ivory,48);
  pavement.add(b.p.slice(carouselStart));
  b.cyl(1,1.4,9,cx,0,cz,red,16);
  const carousel=new GeoBuilder();
  carousel.cyl(9.8,10,.38,0,0,0,gold,48);
  carousel.cyl(9.6,9.6,.09,0,.38,0,navy,48);
  for(let j=0;j<16;j++) {
    const a=j*tau/16,x=7*Math.sin(a),z=7*Math.cos(a);
    carousel.add(new THREE.CylinderGeometry(.1,10.6,5,4,1,true,a,tau/16),j%2?red:ivory,carousel.xf(0,9.6,0));
    carousel.ball(.44,10.25*Math.sin(a),6.9,10.25*Math.cos(a),gold);
    carousel.cyl(.083,.083,6.8,x,.45,z,gold,8);
    carousel.at(x,1.74+.29*Math.sin(a*3),z,a);
    carousel.ball(.88,0,0,0,ivory,1.25,.57,.48);
    carousel.box(.89,.43,.93,0,.24,0,colors[j%5]);
    beam(carousel,[.6,0,0],[.97,.97,0],.52,ivory);
    carousel.ball(.43,1.16,.94,0,ivory,1.4,.8,.79);
    const saddle=colors[j%5];
    carousel.ball(.56,0,.16,0,saddle,1.13,.63,1.01);
    carousel.ball(.3,1.49,.83,0,ivory,1.14,.83,.91);
    for(let n=0;n<5;n++) carousel.ball(.18,.38+n*.102,.36+n*.19,0,gold,1,1.36,1,0);
    for(const side of [-1,1]) {
      carousel.cone(.115,.35,1.02,1.13,side*.19,ivory);
      carousel.ball(.055,1.63,.92,side*.21,navy,1,1,1,0);
      beam(carousel,[1.33,.74,.315*side],[1.31,1.13,.315*side],.064,saddle);
      beam(carousel,[1.35,.81,.32*side],[.31,.42,.51*side],.044,gold);
      beam(carousel,[0,.34,.51*side],[0,-.26,.51*side],.077,navy);
      carousel.add(new THREE.TorusGeometry(.139,.037,5,10),gold,carousel.xf(0,-.27,.51*side));
      carousel.ball(.063,1.2,1.05,.31*side,navy,1,1,1,0);
      for(const k of [-1,1]){
        const knee=[k*.82,-.46,side*.24],hoof=[k*.73+side*.17,-.87,side*.24];
        beam(carousel,[k*.57,0,side*.23],knee,.23,ivory);
        beam(carousel,knee,hoof,.16,ivory);
        carousel.box(.27,.16,.22,hoof[0]+.04,-.97,hoof[2],navy);
      }
    }
    beam(carousel,[-.85,.18,0],[-1.41,-.62,0],.25,gold);
    carousel.at(0,0,0);
  }
  carousel.cyl(10.45,10.45,.76,0,6.42,0,red,48);
  carousel.cyl(10.52,10.52,.16,0,6.4,0,gold,48);
  carousel.ball(.84,0,12.13,0,gold);
  for(let i=0;i<16;i++){
    carousel.at(0,0,0,(i+.5)*tau/16);
    beam(carousel,[0,7.09,10.6],[0,12.14,0],.13,gold);
    carousel.ball(.92,0,6.55,10.38,ivory,1.44,.71,.18,1);
    star(carousel,0,6.52,10.57,.49,red);
    for(const k of [-1,1]) carousel.ball(.165,k*1.59,6.77,10.33,gold,1,1,1,0);
    beam(carousel,[0,4.6,1.1],[0,6.7,7],.138,gold);
  }
  carousel.at(0,0,0);
  carousel.cyl(.076,.1,2.7,0,12,0,gold);
  carousel.tri([0,14.7,0],[0,13.6,0],[2.35,14.12,0],red);
  const horses=moving(carousel,cx,.42,cz);
  // 彗星轨道内侧的火箭花园
  b.cyl(6.6,6.9,.55,43,0,-14,ivory,32);
  d.cyl(6.3,6.3,.24,43,.55,-14,leaf,32);
  for(let i=0;i<28;i++) {
    const a=tau*i/28;
    d.ball(.63,43+5.6*Math.cos(a),1,-14+5.6*Math.sin(a),i%2?gold:red,1,.8,1,0);
  }
  b.cyl(1.7,3,3,43,.7,-14,navy,16);
  b.cyl(2.2,2,9,43,3.7,-14,ivory,24);
  b.cone(2.25,5,43,12.7,-14,red,24);
  for(const y of [4,8,12]) d.cyl(2.24,2.24,.38,43,y,-14,gold,24);
  for(let i=0;i<4;i++) {
    const a=i*pi/2,dx=Math.sin(a),dz=Math.cos(a);
    beam(d,[43+1.8*dx,7,-14+1.8*dz],[43+4.3*dx,2,-14+4.3*dz],.55,red,1.8);
    for(const [r,t,c] of [[1,2.13,navy],[.76,2.25,aqua]])
      d.add(new THREE.CylinderGeometry(r,r,.2,16),c,d.xf(43+t*dx,10,-14+t*dz,a,pi/2));
  }
  // 露天电影场，巨幅银幕上的月夜天际线和场记板
  b.box(23,13,1,41,0,51,navy);
  d.box(21,9,.2,41,2,50.4,blue);
  d.ball(2.8,45,7.8,50.18,ivory,1,1,.08,3);
  for(let i=0;i<15;i++) {
    const h=1.2+(i*7%11)*.34,x=31.3+i*1.38;
    d.box(1.32,h,.18,x,2,49.9,navy);
    for(let j=0;j<h-1;j++) d.box(.42,.3,.1,x,2.45+j,49.76,gold);
  }
  signs.add(9,41,12,50.35,12,1.65,pi);
  signs.add(9,41,3.3,51.6,17,2.6);
  for(const x of [37.8,44.2]) {
    for(const [r,z,c] of [[3.1,51.65,gold],[2.76,51.86,ivory]])
      d.add(new THREE.CylinderGeometry(r,r,.3,32),c,d.xf(x,8.5,z,0,pi/2));
    for(let j=0;j<5;j++) {
      const a=tau*j/5;
      d.add(new THREE.CylinderGeometry(.74,.74,.2,12),navy,d.xf(x+1.64*Math.sin(a),8.5+1.64*Math.cos(a),52,0,pi/2));
    }
  }
  for(const x of [30.5,51.5]) for(let j=0;j<9;j++) d.box(.8,.68,.18,x,1+j*1.3,51.58,ivory);
  for(let i=0;i<16;i++) {
    const x=30.5+i*1.4;
    d.box(1.38,1.05,.9,x,13,51,i%2?navy:ivory);
    d.box(1.43,1,.86,x,14+(x-30)*.16,51,i%2?ivory:navy);
  }
  for(let j=0;j<3;j++) for(const side of [-1,1]) {
    const x=41+side*5,z=38+3*j;
    b.box(7,.52,1,x,0,z,red);
    barrier.box(7,1,1,x,0,z,red);
    b.box(7,.75,.27,x,.5,z-.45,red);
    for(let k=-3;k<=3;k++) d.box(.1,.28,1,x+k,.55,z,navy);
  }
  // 新区：钟楼内的环形参观路线、升降座舱和茶杯转盘。
  const ink=col(0x211a38),violet=col(0x634575),copper=col(0xd88e54);
  const extraStart=b.p.length;
  b.box(22,.18,24,-41,0,-19,paving);
  b.box(7,.16,19,-41,0,-40,paving);
  b.box(25,.18,10,-42,0,-45,paving);
  b.box(19,.17,20,-68,0,21,paving);
  b.box(17,.16,6,-56,0,28,paving);
  b.box(19,.16,23,39,0,21,paving);
  pavement.add(b.p.slice(extraStart));
  // 入口敞开，楼板只参加空中碰撞。
  b.box(20,12.9,.6,-41,0,-30,ink);
  for(const side of [-1,1]){
    b.box(.6,12.9,18,-41+side*9.7,0,-21,violet);
    b.box(8,12.9,.65,-41+side*6,0,-12,violet);
    const x=-41+side*7.6;
    b.cyl(2.45,2.55,14,x,0,-12,ink,8);
    b.cone(3.1,6,x,14,-12,violet,8);
    b.ball(.45,x,20,-12,copper);
    for(const y of [1,5.3,9.6]){
      d.cyl(2.63,2.63,.25,x,y,-12,copper,8);
      for(const [u,v] of [[x,-9.56],[-41+side*3.7,-11.64]]){
        d.box(1.75,2.8,.22,u,y+.38,v,ink);
        for(const k of [-1,1]) b.glowBox(.49,2.06,.12,u+k*.32,y+.63,v+.15,gold);
        d.box(1.52,.18,.17,u,y+1.86,v+.24,ink);
        d.box(2.04,.19,.48,u,y+.29,v+.09,copper);
        for(const k of [-1,1]){
          beam(d,[u+k*.92,y+3.12,v+.16],[u,y+3.97,v+.16],.17,copper);
          d.box(.13,2.85,.17,u+k*.88,y+.35,v+.17,copper);
        }
        medallion(d,u,y+3.37,v+.21,.19,gold);
      }
    }
    for(let j=0;j<4;j++){
      const z=-15-j*4,u=-41+side*9.28;
      b.box(.28,3.8,2.8,u,.52,z,copper);
      d.box(.31,3.48,2.5,u-side*.06,.68,z,ink);
      for(const k of [-1,1]) b.glowBox(.14,.33,.38,u-side*.27,2.67,z+k*.52,mint);
      for(const k of [-1,1]){
        d.box(.15,.26,.17,u-side*.38,2.67,z+k*.52,ink);
        beam(d,[u-side*.35,3.21,z+k*.98],[u-side*.35,2.96,z+k*.21],.11,violet);
      }
      for(const k of [-1,1]) d.box(.48,.12,2.94,u,.56+(k+1)*1.82,z,copper);
      b.box(.71,4.1,.33,u,.21,z+1.86,ink);
      d.cyl(.43,.22,.47,u,3.86,z+1.86,copper,8);
    }
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      beam(d,[x+3.09*Math.sin(a),14,-12+3.09*Math.cos(a)],[x,20,-12],.105,copper);
    }
    d.cyl(2.89,2.94,.31,x,13.72,-12,copper,8);
    d.cone(.17,1.86,x,20,-12,ink,8);
    // 正门石柱、斜撑和壁灯。
    const post=-41+2.19*side;
    b.cyl(.28,.34,4.51,post,.2,-11.49,ink,8);
    for(const y of [.24,3.86,4.29]) d.cyl(.45,.45,.22,post,y,-11.49,copper,8);
    beam(d,[post,3.05,-11.47],[-41+1.22*side,4.34,-11.47],.29,ink);
    b.glowBox(.49,.76,.49,post,2.31,-11.02,gold);
    d.cone(.58,.46,post,3.11,-11.02,ink,4,pi/4);
    d.box(.71,.16,.71,post,2.18,-11.02,copper);
    for(const y of [4.53,8.95,13.05]) d.box(3.4,.23,.67,-41+3.94*side,y,-11.61,copper);
  }
  // 紫毯、顶梁和尽头的管风琴均贴墙布置，留出夜游镜头通道。
  d.box(18.6,.04,17.4,-41,.19,-21,ink);
  d.box(3.44,.035,14,-41,.24,-19,col(0x822e54));
  for(const k of [-1,1]) d.box(.11,.03,14,-41+k*1.54,.28,-19,copper);
  for(let j=0;j<5;j++){
    const z=-13.14-j*4;
    d.box(19,.29,.43,-41,4.04,z,ink);
    d.box(18,.05,.11,-41,3.98,z,copper);
    for(const side of [-1,1]) beam(d,[-41+side*9,3,z],[-41+side*7.6,4.08,z],.24,ink);
  }
  b.box(7.8,1.02,.72,-41,.24,-29.28,violet);
  barrier.box(7.2,3.4,.94,-41,0,-29.12,ink);
  for(let i=-10;i<=10;i++){
    const x=-41+i*.33,h=1.32+1.28*Math.abs(Math.cos(i*.33));
    d.cyl(.135,.15,h,x,1.26,-29.31,copper,10);
    d.cyl(.16,.16,.12,x,1.24+h,-29.31,gold,10);
    d.box(.29,.14,.51,x,1.13,-28.84,ivory);
    if(i%4) d.box(.13,.13,.36,x+.15,1.28,-28.91,ink);
  }
  b.overhead().box(20,8.55,18,-41,4.35,-21,violet);
  b.overhead().box(21,.55,19,-41,12.9,-21,ink);
  b.overhead().gable(21,5,19,-41,13.45,-21,ink);
  b.overhead().box(6,7,6,-41,12,-14,violet);
  b.overhead().cone(5,7,-41,19,-14,ink,4,pi/4);
  d.add(new THREE.TorusGeometry(1.91,.18,8,32),copper,d.xf(-41,16.15,-10.85));
  medallion(d,-41,16.15,-10.84,1.84,gold);
  medallion(GLOW.at(s.x,s.h,s.z,s.ang,scale),-41,16.15,-10.78,1.76,gold,.03);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    beam(d,[-41+1.4*Math.sin(a),16.15+1.4*Math.cos(a),-10.7],
      [-41+1.68*Math.sin(a),16.15+1.68*Math.cos(a),-10.7],i%3?.094:.17,ink);
  }
  const hand=(length,width,z)=>{
    const g=new GeoBuilder();
    g.box(width,length,.066,0,-.21,0,ink);
    medallion(g,0,0,0,.155,ink);
    return moving(g,-41,16.15,z);
  };
  const minuteHand=hand(1.56,.11,-10.61),hourHand=hand(1.12,.19,-10.52);
  for(const y of [13.48,18.52]) d.box(6.63,.34,6.63,-41,y,-14,copper);
  for(const k of [-1,1]) d.box(.36,5.1,.43,-41+k*2.71,13.6,-10.95,ink);
  d.cyl(.08,.15,2.6,-41,25.64,-14,copper);
  d.add(new THREE.TorusGeometry(.79,.21,8,24,pi*1.58),gold,d.xf(-41,28.52,-14,0,0,.68));
  d.box(8,1.8,.45,-41,5.05,-11.5,ink);
  signs.add(13,-41,5.95,-11.24,7.85,1.65);
  d.box(6.4,.99,.4,-41,4.05,-11.44,ink);
  signs.add(12,-41,4.55,-11.21,6.2,.94);
  const phantom=new GeoBuilder();
  phantom.ball(.88,0,.35,0,mint,1,1.16,1,2);
  phantom.cyl(.85,1.06,1.15,0,-1,0,mint,16);
  for(let i=0;i<8;i++) phantom.ball(.36,.71*Math.sin(i*pi/4),-1,.71*Math.cos(i*pi/4),mint);
  for(const k of [-1,1]) phantom.ball(.16,k*.32,.51,.8,ink,1,1.68,.6,1);
  const spirit=phantom.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false);
  const ghosts=[spirit,spirit.clone(),spirit.clone()];
  group.add(...ghosts);
  const tour=new THREE.CatmullRomCurve3([[-41,-9],[-41,-15],[-46,-19],[-46,-26],
    [-41,-27],[-35,-25],[-36,-19],[-41,-15],[-41,-9]].map(([x,z])=>new THREE.Vector3(x,2.1,z)));
  // 升降塔，外圈座椅朝外，中央净空容纳桁架。
  rideFence(-68,18,5.56);
  b.cyl(5.5,5.9,.48,-68,0,18,navy,32);
  b.cyl(1.55,1.65,39,-68,0,18,blue,8);
  for(let j=0;j<4;j++){
    const a=j*pi/2;
    const at=(u,y)=>[-68+1.68*Math.sin(a)+u*Math.cos(a),y,18+1.68*Math.cos(a)-u*Math.sin(a)];
    for(let i=0;i<12;i++) beam(d,at(i%2?1:-1,1+i*3),at(i%2?-1:1,4+i*3),.24,ivory);
    b.glowBox(.22,36,.22,...at(1.68,1),aqua);
    for(const u of [-1.38,1.38]){
      d.box(.31,36,.31,...at(u,1),navy,a);
      for(let j=0;j<12;j++) d.box(.46,.24,.46,...at(u,1+j*3),gold,a);
    }
    for(let j=0;j<6;j++) beam(d,at(-1.5,1+j*6),at(1.5,1+j*6),.21,navy);
  }
  for(const y of [37,38.77]) d.cyl(3.33,3.33,.22,-68,y,18,gold,20);
  d.cyl(.13,.17,3.6,-68,41.63,18,navy,10);
  for(let i=0;i<4;i++){
    const a=i*pi/2;
    b.glowBox(.45,.46,.45,-68+2.2*Math.sin(a),39,18+2.2*Math.cos(a),ivory);
  }
  d.tri([-68,45.22,18],[-68,43.76,18],[-65.18,44.49,18],red);
  b.cyl(3.2,2.5,2,-68,37,18,red,16);
  b.ball(2.25,-68,40,18,gold);
  const lift=new GeoBuilder();
  for(let i=0;i<12;i++){
    lift.at(0,0,0,i*tau/12);
    lift.box(1.94,.38,2.4,0,0,3.66,navy);
    lift.box(1.72,2,.42,0,.34,2.97,colors[i%5]);
    lift.box(1.72,.34,1.24,0,.4,3.68,red);
    for(const u of [-.65,.65]) lift.box(.14,1.34,.15,u,.58,4.22,gold);
    lift.box(1.48,.16,.15,0,1.83,4.22,gold);
    lift.box(1.22,.57,.31,0,1.74,3.21,navy);
    lift.box(1.55,.19,.58,0,.19,4.82,ivory);
    lift.box(1.64,.18,.16,0,.02,4.91,red);
    for(const side of [-1,1]){
      const x=.63*side;
      beam(lift,[x,2.16,3.15],[x,1.87,4.22],.17,gold);
      lift.box(.23,.24,.56,x,1.31,4.22,navy);
      medallion(lift,x,.83,4.34,.13,ivory);
    }
  }
  const drop=moving(lift,-68,.5,18);
  // 彩虹茶杯：杯体空心，六只杯子随大盘公转并各自转动。
  rideFence(39,20,8.56);
  b.cyl(8.6,8.9,.34,39,0,20,mint,40);
  const disc=new GeoBuilder();
  disc.cyl(8.45,8.45,.26,0,0,0,ivory,48);
  disc.cyl(.48,.7,6.6,0,0,0,gold);
  disc.cone(3,2.1,0,6.5,0,rose,12);
  disc.ball(.52,0,8.7,0,gold);
  for(const [y,r] of [[.28,8.31],[.28,2.34],[1.26,.78],[5.84,.74]])
    disc.add(new THREE.TorusGeometry(r,.081,6,48),gold,disc.xf(0,y,0,0,pi/2));
  for(let j=0;j<12;j++){
    disc.at(0,0,0,(j+.5)*tau/12);
    disc.box(.16,.039,5.62,0,.27,5.34,j%2?mint:rose);
    beam(disc,[0,6.53,2.99],[0,8.63,0],.085,ivory);
    disc.ball(.235,0,6.45,2.91,j%2?gold:ivory);
    disc.box(.17,.16,.15,0,.08,8.43,colors[j%5]);
  }
  disc.at(0,0,0);
  // 中心瓷壶、壶嘴和提手。
  disc.ball(1.48,0,3.16,0,aqua,1,.88,1,2);
  disc.cyl(.77,1,.25,0,4.22,0,ivory,24);
  disc.ball(.27,0,4.61,0,gold);
  disc.add(new THREE.TorusGeometry(.77,.17,8,24),gold,disc.xf(-1.36,3.24,0));
  beam(disc,[1,2.87,0],[1.87,3.27,0],.64,aqua);
  beam(disc,[1.78,3.11,0],[2.21,4.11,0],.45,aqua);
  disc.cyl(.37,.26,.19,2.21,4,0,gold,14);
  const turntable=moving(disc,39,.35,20),cups=[];
  for(let i=0;i<6;i++){
    const g=new GeoBuilder(),a=i*tau/6,c=colors[i%5];
    g.cyl(2.08,1.9,.22,0,0,0,c,24);
    g.cyl(1.42,1.42,.45,0,.22,0,ivory,24);
    g.add(new THREE.LatheGeometry([[1.32,.24],[1.7,.86],[1.84,1.78],[1.69,1.78],[1.34,.61]].map(p=>new THREE.Vector2(...p)),32),c);
    g.add(new THREE.TorusGeometry(1.78,.1,6,32),gold,g.xf(0,1.78,0,0,pi/2));
    g.add(new THREE.TorusGeometry(.61,.14,6,18),c,g.xf(1.86,1.09,0));
    g.add(new THREE.TorusGeometry(1.94,.063,6,32),gold,g.xf(0,.23,0,0,pi/2));
    g.cyl(.106,.24,.76,0,.64,0,gold,12);
    g.add(new THREE.TorusGeometry(.45,.055,6,20),navy,g.xf(0,1.43,0,0,pi/2));
    for(let j=0;j<8;j++){
      g.at(0,0,0,j*pi/4);
      if(j%2===0) g.box(.063,.07,.44,0,1.39,.22,gold);
      if(j===2) continue;
      medallion(g,0,1.19,1.78,.34,ivory);
      star(g,0,1.19,1.83,.264,c);
    }
    const cup=g.mesh(MAT);
    cup.position.set(5.41*Math.sin(a),.27,5.41*Math.cos(a));
    turntable.add(cup);cups.push(cup);
  }
  // 钟楼后的嘉年华摊屋。
  for(let i=0;i<3;i++){
    const x=-51+i*8,c=colors[i];
    b.box(7.8,5,6,x,0,-53,c);
    b.gable(8,2,7,x,5,-53,navy);
    d.box(7,3,.28,x,1.24,-50,ink);
    b.box(7.6,1.3,1.22,x,0,-49.4,ivory);
    for(let j=-4;j<=4;j++){
      d.box(.86,.46,2,x+j*.86,4.4,-49.1,j%2?ivory:c);
      for(let k=0;k<3;k++) d.ball(.34,x+j*.71,1.81+.84*k,-49.65,colors[(j+k+i+5)%5]);
    }
  }
  // 候车平台、排队栏杆、站名与轮缘灯
  const platformStart=b.p.length;
  const platforms=[[wheelX,wheelZ+10,7],[55,10,8],[-42,44,11],[-41,-9.5,13],[-68,28,14],[39,31,15]];
  b.box(24,.22,3.6,51,0,7.8,ivory);
  for(const [x,z] of platforms) b.box(17,.23,5,x,0,z,ivory);
  pavement.add(b.p.slice(platformStart));
  for(const x of [40,62]) for(const z of [2,9]) b.cyl(.22,.28,5,x,0,z,navy);
  steel.box(24,.38,8.6,51,5,5.5,red);
  // 候车棚的钢桁架、檐口灯带与防滑警戒线。
  for(const z of [1.34,9.66]){
    for(const y of [4.15,4.91]) d.box(23.8,.15,.18,51,y,z,navy);
    for(let i=0;i<24;i++){
      const x=39.12+i*.99;
      beam(d,[x,i%2?4.2:4.96,z],[x+.99,i%2?4.96:4.2,z],.106,ivory);
      if(i%2) b.glowBox(.45,.14,.22,x,3.98,z,gold);
    }
  }
  for(let i=0;i<29;i++) d.box(.66,.045,.21,39.8+i*.8,.241,6.31,i%2?gold:navy);
  for(let x=40;x<=62;x+=2) steel.box(.17,.18,8.8,x,5.38,5.5,gold);
  for(const [x,z,id] of platforms) {
    for(const side of [-1,1]) {
      for(let k=0;k<5;k++) d.cyl(.06,.08,1.2,x+side*(4+k),0,z+1.8,gold);
      b.box(4,.09,.09,x+side*6,1.06,z+1.8,red);
    }
    // 鬼屋的体验提示挂在门楣上，不在门前重复搭设站牌。
    if(id===13) continue;
    for(const y of [3.44,5.18]) d.box(9.51,.13,.62,x,y,z,gold);
    for(const k of [-1,1]){
      d.box(1.12,.41,.28,x+k*4.83,4.14,z,navy);
      d.cyl(.31,.39,.52,x+k*4,.24,z,navy,10);
      d.cyl(.33,.19,.45,x+k*4,5.29,z,gold,10);
      for(let i=0;i<3;i++) b.glowBox(.21,.21,.46,x+k*(4.52+i*.32),4.24,z,ivory);
    }
    for(const side of [-1,1]) {
      b.cyl(.15,.25,4.8,x+side*4,0,z,navy);
    }
    d.box(9,1.65,.4,x,3.55,z,navy);
    signs.add(id,x,4.36,z+.23,8.8,1.51);
    signs.add(id,x,4.36,z-.23,8.8,1.51,pi);
    signs.add(12,x,3.08,z+.24,6.2,.94);
    signs.add(12,x,3.08,z-.24,6.2,.94,pi);
  }
  signs.finish();
  const stations=[
    {name:'极速彗星过山车',x:55,z:10,duration},
    {name:'云端摩天轮',x:wheelX,z:wheelZ+10,duration:tau/.13},
    {name:'旋转木马',x:-42,z:44,duration:tau/.32},
    {name:'午夜钟楼鬼屋',x:-41,z:-9.5,duration:24},
    {name:'云霄跳楼机',x:-68,z:28,duration:16},
    {name:'彩虹旋转茶杯',x:39,z:31,duration:tau/.34}
  ];
  let active=null,start=0;
  const seat=new THREE.Object3D();
  const offsets=stations.map(()=>0);
  function update(t,camera) {
    minuteHand.rotation.z=-t*tau/60;
    hourHand.rotation.z=pi/3-t*tau/720;
    const age=t-start;
    const phase=id=>active===stations[id]?Math.min(age,active.duration):t-offsets[id];
    const cycle=phase(4)%16;
    drop.position.y=.52+33*(smoothstep(0,9,cycle)-smoothstep(10,12.7,cycle))+
      (cycle>12.7?2.4*Math.sin((cycle-12.7)*pi/1.65)**2*(16-cycle)/3.3:0);
    turntable.rotation.y=phase(5)*.34;
    cups.forEach((cup,i)=>cup.rotation.y=phase(5)*(i%2?-.74:.68)+i);
    ghosts.forEach((ghost,i)=>{
      ghost.position.set(-41+Math.sin(t*.88+i)*2.2,2.34+.61*Math.sin(t*2+i),[-23,-29,-17][i]);
      ghost.rotation.y=i===2?pi:Math.sin(t+i)*.7;
    });
    if(active===stations[3]){
      const u=clamp(age/active.duration,0,1);
      seat.position.copy(tour.getPointAt(u));
      const dir=tour.getTangentAt(u);
      seat.rotation.set(0,Math.atan2(-dir.x,-dir.z),0);
    }
    horses.rotation.y=phase(2)*.32;
    earth.rotation.y=t*.28;
    wheel.rotation.z=phase(1)*.13+pi;
    for(const pod of pods) pod.rotation.z=-wheel.rotation.z;
    const distance=distanceAt(phase(0)%duration);
    train.forEach((car,i)=>{
      const u=((distance-i*2.65+length)%length)/ds;
      const j=Math.floor(u)%count,a=frames[j],b=frames[(j+1)%count];
      car.position.lerpVectors(a.p,b.p,u%1);
      car.quaternion.slerpQuaternions(a.q,b.q,u%1);
    });
    if(!active || !camera) return;
    if(age>=active.duration) return true;
    // 座位使用父节点的世界变换，镜头随列车完整翻转，吊舱始终保持水平。
    seat.getWorldPosition(camera.position);
    seat.getWorldQuaternion(camera.quaternion);
  }
  update.near=p=>Math.abs(p.y-s.h)<2.5 &&
    stations.find(r=>Math.hypot(p.x-s.x+r.x*scale,p.z-s.z+r.z*scale)<5*scale);
  update.board=(station,t)=>{
    active=station;
    start=t;
    offsets[stations.indexOf(station)]=t;
    if(active===stations[0]) {
      train[0].add(seat);
      seat.position.set(0,2.14,.02);
      seat.rotation.set(-.07,pi,0,'YXZ');
    } else if(active===stations[1]) {
      pods[0].add(seat);
      seat.position.set(0,-.94,1.14);
      seat.rotation.set(-.32,pi+.52,0,'YXZ');
    } else if(active===stations[2]) {
      horses.add(seat);
      seat.position.set(-.4,3.62,7.26);
      seat.rotation.set(-.29,-pi/2-.34,0,'YXZ');
    } else if(active===stations[3]){
      group.add(seat);
    } else if(active===stations[4]){
      drop.add(seat);
      seat.position.set(0,2.19,3.74);
      seat.rotation.set(-.42,pi,0,'YXZ');
    } else {
      cups[0].add(seat);
      seat.position.set(0,2.13,-.44);
      seat.rotation.set(-.16,pi,0,'YXZ');
    }
  };
  update.leave=()=>{
    seat.removeFromParent();
    active=null;
  };
  update(0);
  return update;
}
