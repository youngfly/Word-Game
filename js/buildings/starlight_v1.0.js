/* 镜湖新城西南郊 · 星梦影城乐园 */
'use strict';

function buildStarlight(b,s,scene) {
  const pi=Math.PI,tau=2*pi;
  const [ivory,rose,blue,navy,gold,aqua,red,mint,paving,leaf,glass]=
    [0xffefce,0xffaba4,0x3961ca,0x202956,0xffbc37,0x35cddd,0xe44754,0x5ac1ac,0xe9c4a1,0x388856,0x254974].map(col);
  const colors=[red,gold,mint,blue,rose];
  b.at(s.x,s.h,s.z,s.ang);
  // 北门、放映厅和两列带雨棚的街铺
  b.box(21,.16,110,0,0,27,paving);
  b.box(110,.14,11,0,0,0,paving);
  for(const z of [30,0,-32]) b.cyl(19,19,.19,0,0,z,ivory,48);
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
    if(z>65 && Math.abs(x)<23) continue;
    b.cyl(.4,.6,3,x,0,z,P.trunk);
    b.ball(3,x,5,z,leaf,1,1.5,1);
  }

  // 动态物件共用园区坐标，静态支架留在建筑碰撞网格内。
  const group=new THREE.Group();
  group.position.set(s.x,s.h,s.z);
  group.rotation.y=s.ang;
  scene.add(group);
  const d=b.detail();
  const signs=streetLettering(group,{x:0,h:0,z:0},[
    ['星 梦 影 城 乐 园','#19204a'],['星光照相馆','#3c4279'],['糖果工坊','#aa3758'],
    ['海湾冰室','#157473'],['星际礼品店','#344670'],['玫瑰烘焙坊','#963e47'],
    ['胶片咖啡馆','#724336'],['云端之轮','#284577'],['极速彗星','#963132'],
    ['星光剧场   CINEMA','#2d2349'],['售 票 处','#97293b'],['旋转木马','#8e3658']
  ],'星梦影城 · 灯箱');
  signs.add(0,0,8.55,72.59,13.6,1.43);
  function ring(x,y,z,r,w,color) {
    d.add(new THREE.RingGeometry(r-w,r,64),color,d.xf(x,y,z,0,-pi/2));
  }
  // 环园步道与主轴拼花
  ring(0,.095,0,60,6,paving);
  for(const r of [54.35,59.95]) ring(0,.11,0,r,.3,ivory);
  for(const side of [-1,1]) {
    for(const z of [32,-34]) {
      const end=[side*47,.105,z];
      beam(d,[side*7,.105,z],end,6,paving,.04);
      for(const dz of [-2.8,2.8]) beam(d,[side*7,.135,z+dz],[side*47,.135,z+dz],.2,ivory,.02);
    }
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
      d.cyl(.1,.16,6,x,0,z,navy);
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
    d.box(4.4,.3,1.4,x,1,74.65,gold);
    signs.add(10,x,3.9,74.6,3.8,1.1);
    for(const dx of [-2.2,2.2]) {
      d.box(.34,9,.4,x+dx,.15,74,ivory);
      for(let j=0;j<12;j++) d.ball(.16,x+dx,1+j*.68,74.26,gold,1,1,1,0);
    }
    for(let j=0;j<3;j++) {
      const z=62-8*j;
      const roof=[10,13,9][j]+.6;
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
        d.box(.65,8,.48,side*10.35,0,z+dz,ivory);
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
      for(let j=0;j<30;j++) {
        const a=tau*j/30;
        d.ball(.53,u+3.9*Math.cos(a),.84,z+3.9*Math.sin(a),j%3?rose:red,1,.85,1,0);
        if(j%2===0) d.ball(.56,u+2.55*Math.cos(a),.95,z+2.55*Math.sin(a),gold,1,1,1,0);
      }
      b.cyl(.24,.45,4,u,0,z,P.trunk);
      for(let k=0;k<3;k++) d.ball(2.3-k*.47,u,3+k*1.55,z,leaf,1,.86,1);
      for(const dz of [-5.7,5.7]) {
        b.box(3.6,.18,.92,u,.57,z+dz,P.wood);
        d.box(3.6,.52,.14,u,.88,z+dz-Math.sign(dz)*.4,P.wood);
        for(const dx of [-1.4,1.4]) d.box(.16,1.2,.18,u+dx,0,z+dz-Math.sign(dz)*.38,navy);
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
    for(const [r,y,c] of [[10,.24,ivory],[9.5,.28,aqua]]) {
      d.add(new THREE.CylinderGeometry(r,r,.28,36),c,d.xf(x,y-.14,z,0,0,0,1,1,.62));
    }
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
  for(const side of [-1,1]) {
    for(const dx of [-13,13]) beam(b,[-48+dx,0,side*6],[-48,27,side*2],1.4,ivory);
    for(const r of [19,22]) rim.add(new THREE.TorusGeometry(r,.35,6,72),side===1?gold:red,rim.xf(0,0,side));
  }
  rim.ball(3,0,0,0,red);
  for(let i=0;i<18;i++) {
    const a=i*tau/18;
    for(const side of [-1,1]) beam(rim,[0,0,side],[22*Math.sin(a),22*Math.cos(a),side],.17,ivory);
  }
  for(let i=0;i<72;i++) {
    const a=i*tau/72;
    for(const side of [-1,1]) rim.ball(.36,22*Math.sin(a),22*Math.cos(a),side*1.3,i%2?gold:ivory,1,1,1,0);
  }
  const wheel=moving(rim,-48,27,0);
  for(let i=0;i<18;i++) {
    const a=i*tau/18,x=22*Math.sin(a),y=22*Math.cos(a);
    const cabin=new GeoBuilder();
    cabin.box(3,1.4,3,0,-3,0,colors[i%5]);
    cabin.box(2.7,1.5,2.7,0,-1.6,0,glass);
    cabin.box(3.2,.35,3.2,0,-.25,0,colors[i%5]);
    const pod=cabin.mesh(MAT);
    pod.position.set(x,y,0);
    wheel.add(pod);
    pods.push(pod);

  }

  // 起伏的闭合双轨与短列车
  function rail(a,r=21) {
    return [48+r*Math.cos(a),12+8*Math.sin(3*a)+2*Math.cos(a),1.56*r*Math.sin(a)];
  }
  for(let j=0;j<96;j++) {
    const a=tau*j/96;
    for(const r of [20,22]) beam(b,rail(a,r),rail(a+tau/96,r),.38,red);
    beam(b,rail(a,20),rail(a,22),.24,gold);
    if(j%4===0) {
      const [x,y,z]=rail(a);
      b.cyl(.36,.56,y,x,0,z,navy,8);
    }
  }
  const track=new THREE.CatmullRomCurve3(
    Array.from({length:96},(_,i)=>new THREE.Vector3(...rail(tau*i/96))),true);
  const length=track.getLength(), tangent=new THREE.Vector3(), train=[];
  for(let i=0;i<5;i++) {
    const g=new GeoBuilder();
    g.box(2.5,.95,2.2,0,.27,0,i%2?gold:aqua);
    g.box(2,.65,.38,0,1.2,-.74,navy);
    train.push(moving(g,0,0,0));
  }

  // 旋转木马亭，分色篷顶和木马共用转轴。
  const cx=-42,cz=31;
  b.cyl(11,11.3,.4,cx,0,cz,ivory,48);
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
    carousel.cone(.14,.44,.94,1.16,0,ivory);
    for(const side of [-1,1]) {
      carousel.ball(.063,1.2,1.05,.31*side,navy,1,1,1,0);
      for(const k of [-1,1]) beam(carousel,[k*.6,0,side*.23],[k*.89,-.91,side*.24],.17,ivory);
    }
    beam(carousel,[-.85,.18,0],[-1.41,-.62,0],.25,gold);
    carousel.at(0,0,0);
  }
  carousel.cyl(10.45,10.45,.76,0,6.42,0,red,48);
  carousel.cyl(10.52,10.52,.16,0,6.4,0,gold,48);
  carousel.ball(.84,0,12.13,0,gold);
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
    b.box(7,.75,.27,x,.5,z-.45,red);
    for(let k=-3;k<=3;k++) d.box(.1,.28,1,x+k,.55,z,navy);
  }
  // 候车平台、排队栏杆、站名与轮缘灯
  for(const [x,z,id] of [[-48,10,7],[48,10,8],[-42,44,11]]) {
    b.box(17,.23,5,x,0,z,ivory);
    for(const side of [-1,1]) {
      b.cyl(.15,.25,4.8,x+side*4,0,z,navy);
      for(let k=0;k<5;k++) d.cyl(.06,.08,1.2,x+side*(4+k),0,z+1.8,gold);
      d.box(4,.09,.09,x+side*6,1.06,z+1.8,red);
    }
    d.box(9,1.65,.4,x,3.55,z,navy);
    signs.add(id,x,4.36,z+.23,8.8,1.51);
    signs.add(id,x,4.36,z-.23,8.8,1.51,pi);
  }
  signs.finish();
  function update(t) {
    horses.rotation.y=t*.32;
    earth.rotation.y=t*.28;
    wheel.rotation.z=t*.13;
    for(const pod of pods) pod.rotation.z=-wheel.rotation.z;
    train.forEach((car,i)=>{
      const u=(1+(t*16-i*2.65)/length)%1;
      track.getPointAt(u,car.position);
      track.getTangentAt(u,tangent);
      car.rotation.set(-Math.asin(tangent.y),Math.atan2(tangent.x,tangent.z),0,'YXZ');
    });
  }
  update(0);
  return update;
}
