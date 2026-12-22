/* 镜湖新城南郊 · 综合体育中心 */
'use strict';

const BADMINTON_COURTS=[115,152].map((x,i)=>({
  id:'badminton'+i,name:'羽毛球场 '+(i+1)+' 号场',x:SITE.sports.x+x,z:SITE.sports.z+6,
  h:SITE.sports.h+.27,arrivalRadius:8,ang:0
}));
const TENNIS_COURTS=[67,132].map((x,i)=>({
  id:'tennis'+i,name:'网球场 '+(i+1)+' 号场',x:SITE.sports.x+x,z:SITE.sports.z-81,
  h:SITE.sports.h+.27,arrivalRadius:18,ang:0
}));
function racketCourtAt(p) {
  return TENNIS_COURTS.find(c=>Math.abs(p.x-c.x)<=10.8 && Math.abs(p.z-c.z)<=23.5 && Math.abs(p.y-c.h)<1.5) ||
    BADMINTON_COURTS.find(c=>Math.abs(p.x-c.x)<=6.1 && Math.abs(p.z-c.z)<=13.4 && Math.abs(p.y-c.h)<1.5);
}

function buildSportsCenter(b,s,scene) {
  b.at(s.x,s.h,s.z);
  const d=b.detail(),roof=b.overhead(),pi=Math.PI;
  const [white,ink,teal,blue,sky,clay,orange,concrete,grass,light,gold,glass]=
    [0xfff9e6,0x152f48,0x16897d,0x2564ad,0x53c8da,0xc75243,0xf08845,0xbecdd1,0x35955a,0x52aa63,0xffc64c,0x356783].map(col);
  const signs=streetLettering(scene,s,[
    ['镜湖综合体育中心','#123658'],['足球场   01','#167359'],['网球场   02','#184986'],
    ['篮球场   03','#9f482c'],['羽毛球场   04','#147b74'],['射击馆   05','#253d56'],
    ['主队    0 : 0    客队','#102337'],['← 足球场      球馆 →','#176460']
  ],'镜湖综合体育中心 · 场馆标识');
  function slab(x,z,w,l,y,c) { b.box(w,y+.12,l,x,-.12,z,c); }
  function stripe(x,z,w,l,y=.245,c=white) { d.box(w,.022,l,x,y,z,c); }
  function ring(x,z,r,y,width=.22,start=0,arc=2*pi,c=white) {
    d.add(new THREE.RingGeometry(r-width,r,64,1,start,arc),c,d.xf(x,y,z,0,-pi/2));
  }
  function border(x,z,w,l,y=.245) {
    for(const a of [-1,1]) {
      stripe(x+a*w/2,z,.22,l,y);
      stripe(x,z+a*l/2,w,.22,y);
    }
  }
  // 所有硬地共用植被避让索引，保留场外草坪。
  const from=b.p.length;
  slab(0,-153,344,45,.105,concrete);
  slab(29,0,19,303,.11,concrete);
  slab(3,0,70,14,.12,concrete);
  slab(103,-35,143,13,.115,concrete);
  slab(103,53,143,15,.115,concrete);
  slab(104,98,128,76,.145,concrete);
  slab(100,-84,15,97,.12,concrete);
  const mid=-78;
  // 跑道直段与两个半圆分别铺装。
  for(const [r,y,c] of [[83,.14,clay],[68,.17,grass]]) {
    slab(mid,0,2*r,116,y,c);
    for(const a of [-1,1]) b.cyl(r,r,y+.12,mid,-.12,a*58,c,96);
  }
  for(let i=0;i<8;i++) slab(mid,-84+i*22,112,11,.19,light);
  for(const {x:worldX} of TENNIS_COURTS) {
    const x=worldX-s.x;
    slab(x,-81,51,73,.16,teal);
    slab(x,-81,21.6,47,.205,blue);
  }
  slab(68,6,46,69,.16,blue);
  slab(68,6,30,56,.205,orange);
  for(const c of BADMINTON_COURTS) slab(c.x-s.x,c.z-s.z,31,59,.2,teal);
  pavementIndex(scene).add(b.p.slice(from));

  // 场地边线、六条分道和球门。
  for(let i=0;i<=6;i++) {
    const r=68+i*2.46;
    for(const a of [-1,1]) {
      stripe(mid+a*r,0,.16,116,.21);
      ring(mid,58*a,r,.22,.16,a<0?0:pi,pi);
    }
  }
  stripe(mid-75.5,43,15,.56);
  border(mid,0,112,179);
  stripe(mid,0,112,.26);
  ring(mid,0,15.5,.26);
  for(const z of [-70,0,70]) d.cyl(.55,.55,.06,mid,.22,z,white,16);
  for(const a of [-1,1]) {
    for(const [w,l] of [[66,27],[31,9]]) {
      stripe(mid,a*(89.5-l),w,.23);
      for(const side of [-1,1]) stripe(mid+side*w/2,a*(89.5-l/2),.22,l);
    }
    for(const side of [-1,1]) {
      b.cyl(.2,.2,4.36,mid+side*6.25,.2,a*89.5,white);
      beam(d,[mid+side*6.25,4.53,a*89.5],[mid+side*6.25,.22,a*94],.16,white);
      b.cyl(.08,.1,3.1,mid+side*56,.2,a*89.5,white);
      d.box(1.4,.87,.08,mid+side*56+.7,2.43,a*89.5,gold);
    }
    roof.box(12.85,.34,.34,mid,4.32,a*89.5,white);
    for(let k=-10;k<=10;k++) beam(d,[mid+k*.61,4.4,a*89.5],[mid+k*.61,.25,a*94],.05,white);
    for(let i=0;i<8;i++) d.box(12.5,.05,.05,mid,.25+i*.52,a*(94-i*.56),white);
    // 两侧看台中央留通道，每片遮阳篷由斜撑承托。
    for(const end of [-1,1]) {
      const z=end*39;
      for(let i=0;i<10;i++) {
        const x=mid+a*(84.7+i*1.85);
        b.box(1.86,1+i*1.13,60,x,0,z,concrete);
        for(let j=-2;j<=2;j++) {
          const c=(i+j+12)%5===0?white:i<5?blue:teal;
          d.box(1.31,.48,10.4,x,1+i*1.13,z+j*12,c);
          d.box(.22,.94,10.4,x+a*.57,1.44+i*1.13,z+j*12,c);
        }
      }
      for(let j=-2;j<=2;j++) {
        const v=z+12*j,x=mid+a*104;
        b.cyl(.54,.74,19,x,0,v,ink);
        beam(roof,[x,14,v],[x-a*14,20,v],.48,ink);
        beam(roof,[x+a,18.6,v],[x-a*22,21,v],11.92,white,.54);
        roof.box(.6,1.3,12,x-a*22,20,v,teal);
      }
      const x=mid+a*76,v=end*97;
      b.cyl(.54,1.28,38,x,0,v,ink);
      b.box(11,5,.8,x,37,v,ink);
      for(let k=-2;k<=2;k++) for(let j=0;j<2;j++)
        d.glowBox(1.8,1.86,.55,x+k*2,37.42+j*2.22,v-end*.48,white);
    }
    b.box(25,11,1.4,mid,6,a*115,ink);
    for(const side of [-1,1]) b.box(.8,7,.8,mid+side*9,0,a*115,ink);
    signs.add(6,mid,12,a*114.26,24,8,a>0?pi:0);
  }
  // 四片网球、羽毛球场。网带高度与场线按同一人物比例换算。
  function netCourt(x,z,tennis) {
    const w=tennis?21.6:12.2,l=tennis?47:26.8,h=tennis?2.1:3.1;
    border(x,z,w,l);
    for(const a of [-1,1]) {
      const service=tennis?12.6:3.96;
      stripe(x+a*(w/2-(tennis?2.7:.92)),z,.18,l);
      stripe(x,z+a*service,tennis?16.2:w,.18);
      if(!tennis) stripe(x,z+a*11.88,w,.18);
      b.cyl(.12,.14,h+.16,x+a*(w/2+.6),.2,z,ink);
      if(!tennis) stripe(x,z+a*8.68,.15,9.44);
    }
    if(tennis) stripe(x,z,.18,25.2);
    b.box(w+1.2,.13,.14,x,h+.16,z,white);
    for(let i=0;i<=5;i++) d.box(w+1.2,.048,.055,x,h+.1-i*.28,z,ink);
    for(let i=-w/2;i<=w/2;i+=.52) d.box(.045,1.42,.045,x+i,h-1.3,z,ink);
  }
  for(const c of TENNIS_COURTS) netCourt(c.x-s.x,c.z-s.z,true);
  for(const c of BADMINTON_COURTS) netCourt(c.x-s.x,c.z-s.z,false);
  for(const z of [-115,-47]) for(const x of [67,132]) {
    for(let i=-3;i<=3;i++) b.cyl(.12,.15,6.6,x+i*7,.15,z,ink);
    for(let j=0;j<=8;j++) d.box(42,.055,.06,x,.4+.76*j,z,glass);
    for(let i=-20;i<=20;i++) d.box(.05,6.35,.06,x+i,.22,z,glass);
  }
  border(68,6,30,56);
  stripe(68,6,30,.21);
  ring(68,6,3.6,.26);
  for(const a of [-1,1]) {
    stripe(68,6+a*22.2,9.8,11.6,.23,clay);
    border(68,6+a*22.2,9.8,11.6,.265);
    ring(68,6+a*16.4,3.6,.28);
    ring(68,6+a*25,13.5,.275,.21,a>0?0:pi,pi);
    b.box(.6,7,.6,68,.2,6+a*30,ink);
    roof.box(.44,.5,4,68,6.54,6+a*28,ink);
    roof.box(3.7,2.2,.21,68,5.98,6+a*26,white);
    d.box(1.5,.88,.24,68,6.34,6+a*26,orange);
    d.add(new THREE.TorusGeometry(.54,.09,6,24),clay,d.xf(68,6.29,6+a*25.34,0,pi/2));
    for(let i=0;i<10;i++) {
      const t=i*pi/5;
      d.cyl(.032,.022,.78,68+.46*Math.sin(t),5.5,6+a*25.34+.46*Math.cos(t),white,5);
    }
  }

  // 射击馆北侧开放，中央通道通往观赛区。
  b.box(114,17,1,110,0,132,ink);
  for(const side of [-1,1]) {
    b.box(1,17,70,110+side*56.5,0,97,glass);
    for(let j=0;j<11;j++) b.box(.9,17,.58,110+side*57,0,64+j*6.5,white);
    b.box(42,12,.8,110+side*35,0,63,glass);
    for(let j=0;j<8;j++) b.box(.5,12,.7,110+side*(15+j*5.7),0,62.4,sky);
  }
  roof.box(116,1.4,75,110,16,97,white);
  for(let i=-5;i<=5;i++) roof.box(7,.43,62,110+i*10,17.42,97,blue);
  roof.box(116,4,2,110,12,62,ink);
  roof.box(118,.62,9,110,11.75,60,sky);
  signs.add(5,110,14,60.94,26,3.7,pi);
  for(let i=-4;i<=4;i++) {
    const x=110+11*i;
    stripe(x,110,10.4,38,.175,i%2?glass:blue);
    stripe(x,91,10.4,.38,.22,gold);
    d.box(8,8,.35,x,1.46,131,white);
    for(let k=0;k<5;k++) d.add(new THREE.CylinderGeometry(3.58-k*.69,3.58-k*.69,.1,32),
      [ink,sky,blue,clay,gold][k],d.xf(x,5.5,130.7-k*.11,0,pi/2));
    b.box(8,1.76,1.32,x,.15,88,ink);
    d.box(8.5,.16,1.58,x,1.91,88,white);
    roof.glowBox(6,.18,1,x,15.6,110,white);
    roof.glowBox(6,.18,1,x,15.6,73,white);
  }
  // 主入口、方向牌与广场绿化。
  for(const side of [-1,1]) {
    b.box(3,12,5,side*17,0,-167,teal);
    b.box(2,14,4,side*20,0,-167,white);
    for(let i=0;i<7;i++) {
      const x=side*(37+20*i);
      b.cyl(4.4,4.68,.78,x,0,-163,white,16);
      d.cyl(4.18,4.18,.22,x,.78,-163,grass,16);
      b.cyl(.32,.62,6,x,0,-163,P.trunk);
      for(let k=0;k<3;k++) d.ball(3.25-.48*k,x,6.4+2*k,-163,k%2?light:grass,1,1.12,1,1);
      b.box(5.2,.83,1.26,x,0,-157,P.wood);
      b.box(5.2,1,.28,x,.81,-157.58,P.wood);
    }
  }
  roof.box(44,5.7,3,0,8.7,-167,ink);
  roof.box(47,.65,6,0,14.4,-167,sky);
  signs.add(0,0,11.52,-168.55,39,5.4,pi);
  signs.add(7,0,11.52,-165.45,32,5.3);
  for(const [id,x,z] of [[1,-37,-148],[2,100,-128],[3,68,-29],[4,133,-29]]) {
    for(const side of [-1,1]) b.cyl(.13,.17,5.1,x+side*6,.1,z,ink);
    roof.box(13,2.25,.5,x,4.4,z,ink);
    for(const side of [-1,1]) signs.add(id,x,5.53,z+side*.28,12.8,2.15,side<0?pi:0);
  }
  signs.finish();
}
