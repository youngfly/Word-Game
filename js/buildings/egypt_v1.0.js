/* 埃及神庙。局部 +Z 指向正门外。塔门过梁和柱廊上方的石梁不参与地面碰撞。 */
'use strict';

const EGYPT = {
  sand:col(0xd8ad73), sun:col(0xf0cb8f), shade:col(0xad7951), sienna:col(0x985637),
  red:col(0xb04629), teal:col(0x216963), blue:col(0x234760), ochre:col(0xe8b34d)
};

function templeOrigin(b,s,x=0,z=0,angle=0) {
  const sn=Math.sin(s.ang), cs=Math.cos(s.ang);
  const k=s.scale??1;
  return b.at(s.x+(x*cs+z*sn)*k,s.h,s.z+(z*cs-x*sn)*k,s.ang+angle,k);
}

function obelisk(b,x,z,h) {
  const {shade,sun,sienna,ochre}=EGYPT;
  b.box(5.6,1.46,5.6,x,0,z,shade);
  b.add(frustumGeo(3.4,3.4,2.03,2.03,h-4),sienna,b.xf(x,1.46,z));
  b.add(frustumGeo(2.03,2.03,0.04,0.04,2.54),ochre,b.xf(x,h-2.54,z));
  for (let side=0;side<4;side++) {
    const d=b.detail(x,1.46,z,side*Math.PI/2);
    for (let i=1;i<h-5;i++) {
      const v=1.75-i*0.685/(h-4);
      d.box(i%3 ? 0.68 : 0.24,i%3 ? 0.18 : 0.72,0.12,0,i,v,sun);
      if (i%3===1) d.box(0.18,0.84,0.13,0,i-0.48,v,sun);
    }
  }
}

// 翼日轮，彩绘羽片由内向外收尖。
function wingedSun(g,y,z,r) {
  const {blue,teal,red,ochre}=EGYPT;
  g.ball(r,0,y,z,red,1,1,0.27);
  for (const sign of [-1,1]) {
    for (let i=0;i<10;i++) {
      const x=sign*r*(0.96+i*0.39), end=x+sign*r*0.4;
      const top=y+r*(0.62-0.035*i), low=y+r*(-0.67+i*0.095);
      panel(g,[x,top,z],[end,top-0.03*r,z],[end+sign*r*0.47,low+r*0.095,z],[x+sign*r*0.46,low,z],i%2 ? blue : teal);
      beam(g,[x,top,z],[end,top-0.03*r,z],0.13,ochre);
    }
  }
}

// 塔门斜墙上嵌成对的侧身浮雕与竖排饰带。
function templePylon(b,z,w,h) {
  const {sand,sun,shade,sienna,teal,red,ochre}=EGYPT;
  const wing=(w-14)/2;
  for (const side of [-1,1]) {
    const cx=(7+wing/2)*side;
    b.add(frustumGeo(wing,10,wing-4,6,h),sand,b.xf(cx,0,z));
    b.add(frustumGeo(wing-3.8,6.2,wing-2.5,7.4,1.45),sun,b.xf(cx,h,z));
    b.box(wing-2.3,0.52,7.6,cx,h+1.45,z,shade);
    const d=b.detail(cx,0,z);
    const pt=(u,v)=>[side*u*wing,v*h,5.08-2*v];
    for (let j=1;j<14;j++) {
      const v=j/14;
      beam(d,pt(-0.495+v*2/wing,v),pt(0.495-v*2/wing,v),0.065,shade);
    }
    for (const q of [-0.34,0.34]) {
      for (const offset of [-0.034,0.034]) beam(d,pt(q+offset,0.1),pt(q+offset,0.92),0.13,shade);
      for (let i=0;i<11;i++) {
        const [x,y,f]=pt(q,0.126+i*0.07);
        if (i%3===0) d.ball(0.41,x,y,f,shade,1,1,0.4,0);
        else d.box(1.26,0.24,0.19,x,y,f,shade);
        if (i%2) d.box(0.18,0.89,0.21,x,y-0.36,f,shade);
      }
    }
    const figure=(color,...vertices)=>{
      const v=vertices.map(([u,y])=>pt(u,y));
      for (let i=2;i<v.length;i++) d.tri(v[0],v[i-1],v[i],color);
    };
    // 侧身王像、短裙、王冠和权杖。轮廓沿斜墙的法向略微抬起。
    figure(sienna,[-0.065,0.66],[0.062,0.665],[0.042,0.46],[-0.042,0.46]);
    figure(shade,[-0.042,0.46],[0.042,0.46],[0.116,0.322],[-0.112,0.322]);
    for (let i=-3;i<=3;i++) beam(d,pt(0.01*i,0.46),pt(0.032*i,0.322),0.13,sun);
    for (const sign of [-1,1]) {
      const leg=(u,y)=>pt(u*sign,y);
      panel(d,leg(0.01,0.322),leg(0.083,0.322),leg(0.15,0.12),leg(0.123,0.12),sienna);
      beam(d,leg(0.15,0.12),leg(0.15-sign*0.073,0.12),0.61,sienna);
    }
    figure(sienna,[-0.06,0.66],[-0.156,0.56],[-0.136,0.51],[-0.04,0.59]);
    figure(sienna,[-0.136,0.51],[-0.156,0.56],[-0.197,0.688],[-0.214,0.664]);
    figure(sienna,[0.061,0.662],[0.13,0.72],[0.158,0.67],[0.052,0.59]);
    figure(sienna,[0.13,0.72],[0.158,0.67],[0.208,0.824],[0.183,0.84]);
    beam(d,pt(-0.201,0.123),pt(-0.201,0.809),0.32,shade);
    beam(d,pt(-0.22,0.79),pt(-0.18,0.79),0.38,shade);
    d.ball(h*0.055,...pt(-0.014,0.708),sienna,0.91,1.12,0.31);
    figure(shade,[-0.041,0.736],[0.022,0.734],[0.056,0.87],[0.007,0.864],[-0.047,0.79]);
    beam(d,pt(-0.066,0.663),pt(0.061,0.665),0.55,ochre);
    beam(d,pt(-0.06,0.637),pt(0.061,0.639),0.33,teal);
    b.box(2,h*0.71,11,side*7,0,z,sun);
  }
  const beamTop=b.overhead();
  beamTop.box(16,3.8,10,0,h*0.71-1,z,shade);
  beamTop.box(17,0.71,11.2,0,h*0.71+2.75,z,sun);
  for (const sign of [-1,1]) {
    const d=b.detail(0,h*0.71+1,z+sign*5.07,sign<0?Math.PI:0);
    wingedSun(d,0,0,1.36);
    for (const x of [-6.8,6.8]) for (let j=0;j<3;j++)
      d.box(1.35,0.52,0.57,x,-2.6-j*0.72,0.22,[ochre,red,teal][j]);
  }
}

// 盛开的纸莎草柱头与较矮的束茎柱头。
function papyrusColumn(b,x,z,h,open) {
  const {sand,sun,shade,blue,teal,red,ochre}=EGYPT;
  const r=open ? 1.75 : 1.16;
  b.cyl(r*1.26,r*1.36,0.89,x,0,z,shade,12);
  b.cyl(r*0.91,r,h-3.6,x,0.8,z,sand,12);
  b.cyl(r*(open ? 1.56:1.09),r*0.9,1.7,x,h-2.8,z,sun,12);
  b.cyl(r*(open ? 1.56:0.88),r*(open ? 1.56:1.09),0.5,x,h-1.1,z,shade,12);
  b.box(r*2.3,0.6,r*2.3,x,h-0.6,z,sun);
  const d=b.detail(x,0,z);
  for (const [offset,c] of [[3.17,teal],[3.49,red],[3.81,ochre],[4.13,blue]]) {
    d.cyl(r*0.97,r*0.97,0.31,0,h-offset,0,c,12);
  }
  for (let i=1;i<(h-5)/2;i++) {
    const v=r*(1.025-0.09*(2*i-0.8)/(h-3.6));
    d.cyl(v,v,0.082,0,2*i,0,shade,12);
  }
  if (open) for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    const pt=(angle,dist,y)=>[Math.sin(angle)*r*dist,y,Math.cos(angle)*r*dist];
    d.tri(pt(a,0.97,h-2.76),pt(a+0.23,1.6,h-1.12),pt(a-0.23,1.6,h-1.12),i%2?teal:ochre);
  }
}

// 坐像面向局部 +Z。膝部以下与上身分开，便于表现岩窟入口的残像。
function seatedKing(b,x,z,k,broken=false) {
  const {sand,sun,shade,sienna}=EGYPT;
  const block=(w,h,d,u,v,f,c)=>b.box(w*k,h*k,d*k,x+u*k,v*k,z+f*k,c);
  const oval=(w,h,d,u,v,f,c)=>b.ball(k,x+u*k,v*k,z+f*k,c,w,h,d);
  block(9.45,1.7,12.4,0,0,2.5,shade);
  block(8,7.8,7,0,1.7,-0.15,sand);
  for (const sign of [-1,1]) {
    const a=sign*1.98;
    block(3.14,6.8,3.31,a,1.7,4.88,sand);
    oval(1.86,1.96,4.59,a,9.1,2.36,sand);
    oval(1.68,1.12,2.32,a,2.19,6.42,sun);
    for (let i=0;i<4;i++) oval(0.39,0.41,0.66,a+(i-1.5)*0.71,2.1,8.15,sand);
  }
  if (broken) return;
  b.add(frustumGeo(6.13*k,5*k,8.4*k,5.6*k,7*k),sand,b.xf(x,9.8*k,z));
  block(6.5,0.56,5.6,0,10.74,0,shade);
  oval(2.1,2.3,2.14,0,17.6,0,sand);
  oval(3.52,3.29,3.02,0,20.11,0,sand);
  b.bevel(4.61*k,4.68*k,3.42*k,x,17.42*k,z+1.65*k,sun);
  oval(1.56,0.68,0.97,0,17.93,2.24,sand);
  oval(0.82,1.05,0.62,0,21.95,2.89,shade);
  for (const sign of [-1,1]) {
    oval(1.53,3.5,1.96,sign*4,13.9,0.7,sand);
    beam(b,[x+sign*4*k,11.7*k,z+k],[x+sign*2.31*k,10.6*k,z+5.19*k],1.94*k,sand);
    oval(1.16,0.82,1.38,sign*2.44,10.68,5.42,sun);
    b.add(frustumGeo(1.38*k,2.91*k,2.48*k,3.66*k,5.71*k),sand,b.xf(x+sign*2.86*k,16.23*k,z+1.42*k));
    oval(0.82,0.32,0.27,sign*1.08,20.14,3.33,shade);
    oval(0.45,0.17,0.14,sign*1.08,20.09,3.55,P.woodD);
    beam(b,[x+sign*0.27*k,20.68*k,z+3.43*k],[x+sign*2.08*k,20.37*k,z+3.43*k],0.22*k,shade);
    for (let j=0;j<7;j++) block(1.37+j*0.12,0.14,0.21,sign*2.86,16.54+j*0.76,2.96+j*0.05,shade);
  }
  b.add(frustumGeo(0.92*k,1.07*k,0.38*k,0.61*k,1.37*k),sand,b.xf(x,19*k,z+3.34*k));
  oval(0.92,0.21,0.29,0,18.59,3.38,sienna);
  block(0.88,2.03,0.9,0,15.46,3.18,shade);
  block(6.34,0.53,5.57,0,21.33,0.78,shade);
  b.cyl(2.54*k,2.25*k,3.12*k,x,21.85*k,z,sand,14);
  b.cyl(2.09*k,1.57*k,2.74*k,x,23.86*k,z,sun,14);
  oval(0.43,0.98,0.39,0,21.95,3.6,sienna);
}

const KARNAK_HALL=[];
for (const side of [-1,1]) {
  for (let i=0;i<6;i++) {
    KARNAK_HALL.push({x:side*8,z:3-i*10,h:23,open:true});
    for (let j=0;j<10;j++) KARNAK_HALL.push({x:side*(15+i*5.8),z:7-j*6.5,h:14,open:false});
  }
  KARNAK_HALL.push({x:side*46,z:-22,h:14,open:false});
}

function buildKarnak(b,s) {
  const {sand,sun,shade}=EGYPT;
  templeOrigin(b,s);
  b.box(108,0.28,173,0,-0.08,-7,sun);
  for (const side of [-1,1]) {
    b.box(3,8.5,154,side*51,0,-7,sand);
    b.box(3.9,0.68,154,side*51,8.5,-7,shade);
    for (let j=0;j<6;j++) papyrusColumn(b,side*44,29+j*6,11,false);
    obelisk(b,side*17,39,side<0 ? 35 : 29);
  }
  templePylon(b,67,104,29);
  templePylon(b,19,96,20);
  // 大多柱厅中路两列共 12 根高柱，两翼各 61 根较矮的柱子。
  for (const {x,z,h,open} of KARNAK_HALL) papyrusColumn(b,x,z,h,open);
  const lintels=b.overhead();
  for (const side of [-1,1]) {
    lintels.box(4.18,1.9,56,side*8,23,-22,shade);
    lintels.box(4.4,0.55,56,side*8,24.9,-22,sun);
    for (let i=0;i<6;i++) {
      const x=side*(15+i*5.8);
      for (let j=0;j<9;j++) {
        if ((i+j)%5!==0) lintels.box(2.74,1.36,6.54,x,14,3.75-j*6.5,shade);
      }
    }
  }
  templePylon(b,-61,78,16);
  b.box(94,9.7,2.8,0,0,-88,sand);
  for (const side of [-1,1]) b.box(3,11,20,side*12,0,-77,sand);
  b.box(20,9,2,0,0,-86,shade);
}

// 北侧的卡纳克与南侧的卢克索共用一条有开口的仪仗大道。
function buildLuxor(b,s) {
  const {sun,shade,sand}=EGYPT;
  templeOrigin(b,s);
  b.box(76,0.29,161,0,-0.09,-2,sun);
  templePylon(b,62,74,22);
  obelisk(b,-20,75,32);
  b.box(5.6,1.45,5.6,20,0,75,shade);
  for (const side of [-1,1]) {
    seatedKing(b,side*11.6,69,0.64);
    seatedKing(b,side*28,68,0.51);
    b.box(2.54,7,139,side*36,0,-8,sand);
    for (let i=0;i<7;i++) {
      papyrusColumn(b,side*28,2+i*8,11,false);
      papyrusColumn(b,side*8,-6-i*9,19,true);
    }
    b.overhead().box(4.21,1.72,58,side*8,19,-33,shade);
    b.overhead().box(3,1.24,52,side*28,11,26,shade);
    for (let i=0;i<4;i++) papyrusColumn(b,side*(8+i*6.5),-70,12,false);
  }
  b.box(72,10,3,0,0,-79,sand);
  const k=AVENUE.scale,start=SITE.karnak.z+75*k,length=(s.z-78*k-start)/k;
  b.at(s.x,s.h-0.1*k,start,0,k);
  b.box(31,0.36,length,0,0,length/2,sun);
  const pavers=b.detail();
  for (let dz=1;dz<length;dz+=3) pavers.box(13.6,0.032,0.075,0,0.26,dz,sand);
  for (const side of [-1,1]) pavers.box(0.46,0.06,length,6.82*side,0.26,length/2,shade);
  for (const side of [-1,1]) {
    for (let dz=12;dz<length-5;dz+=10.6) {
      const z=start+dz*k;
      if (Math.abs(z-AVENUE.z)<12*k) continue; // 留出横穿大道的通路
      b.at(s.x+side*11.3*k,s.h,z,-side*Math.PI/2,k);
      b.box(5.1,1.24,8.8,0,0,0,shade);
      b.box(4.82,0.28,8.52,0,1.24,0,sun);
      b.ball(1.84,0,2.63,-0.68,sand,1,0.82,1.75);
      for (const sign of [-1,1]) {
        b.box(1.07,0.76,3.4,sign,1.52,2.23,sun);
        b.ball(0.59,sign*1.15,4.47,1.45,shade,1,1.44,0.67);
      }
      b.ball(1.33,0,4.53,1.69,sand);
      b.box(1.36,1.35,1.15,0,3.68,2.36,sun);
      b.box(2.19,0.28,1.29,0,4.96,2.1,shade);
    }
  }
}
