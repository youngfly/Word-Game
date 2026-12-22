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
function templePylon(b,z,w,h,murals=null,theme=0) {
  const {sand,sun,shade,sienna,teal,red,ochre}=EGYPT;
  const wing=(w-14)/2;
  if(murals) murals.pylon(z,w,h,theme);
  for (const side of [-1,1]) {
    const cx=(7+wing/2)*side;
    b.add(frustumGeo(wing,10,wing-4,6,h),sand,b.xf(cx,0,z));
    b.add(frustumGeo(wing-3.8,6.2,wing-2.5,7.4,1.45),sun,b.xf(cx,h,z));
    b.box(wing-2.3,0.52,7.6,cx,h+1.45,z,shade);
    b.box(2,h*0.71,11,side*7,0,z,sun);
    const d=b.detail(cx,0,z);
    if(murals) {
      for(const sign of [-1,1]) {
        for(const u of [-1,1]) beam(d,[u*(wing/2-.78),0,sign*5],[u*(wing/2-2.78),h,sign*3],.44,shade);
        for(let i=0;i<Math.floor(wing);i++) {
          const x=(i+.5)*(wing-3)/Math.floor(wing)-.5*(wing-3);
          beam(d,[x,h+.05,sign*3.11],[x,h+1.43,sign*3.75],.26,i%3?teal:ochre,.18);
        }
      }
      continue;
    }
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

// 狮身像与坐像共用面部雕刻，颏部是放置原点。头巾两翼随肩部展宽。
function luxorHead(enthroned) {
  const g=new RockCarver(),{figure,pale,accent,cut,deep}=NUBIA;
  royalFace(g,0,0,true);
  g.loft(0,-.42,[[19,2.52,2.05],[21,2.12,2.12],[23,1.96,1.86],[25,2.16,1.91]],figure,28);
  g.loft(0,-.54,[[22,1.45,1.64,-.61],[24,2.34,2.05,-.62],[27.5,2.96,2.57,-.38],
    [28.27,3.34,3.01],[29.25,3.45,3.13],[30.13,2.89,2.82],[30.68,1.94,2.27],
    [30.95,.91,1.32],[31.02,.06,.12]],figure,40,.81);
  if(enthroned) {
    g.loft(0,-.41,[[29.38,3.14,2.96],[30.1,3.18,2.87],[32.52,2.91,2.65],
      [32.91,2.75,2.44],[33.01,2.53,2.26]],figure,32);
    for(const h of [30.06,32.53]) g.cyl(h>31?2.94:3.2,h>31?2.98:3.22,.13,0,h,-.41,accent,36);
  }
  for(const sign of [-1,1]) {
    const p=(u,y,z)=>[u*sign,y,z];
    // 同一条截面同时产生压褶和织纹，避免直线刻纹悬在斜面外。
    const edge=[[19.64,2.33,3.71,1.76],[21.31,2.09,3.97,1.91],[23.67,1.93,4.44,1.28],
      [25.26,2.28,4.61,.12],[27.21,2.37,4.21,-.09],[28.36,2.12,3.91,1.48],[29.61,1.87,3.18,1.76]];
    let last;
    for(let j=0;j<=42;j++) {
      const idx=Math.min(5,Math.floor(j/7)),t=(j-idx*7)/7;
      const [h,u,v,z]=edge[idx].map((n,i)=>lerp(n,edge[idx+1][i],t));
      const ridge=j%2?.081:0;
      const row=[p(u-.39,h,z-.58),p(u,h,z+ridge),p((u+v)*.5,h,z+.14+ridge),p(v,h,z-.12+ridge),
        p(v+.14,h,z-.63),p(v-.08,h,-1.65),p(u-.89,h,-2.69),p(u-1.12,h,-.44)];
      if(last) for(let i=0;i<8;i++) {
        const k=(i+1)%8;
        panel(g,last[i],last[k],row[k],row[i],j%2?accent:figure);
      }
      if(!last) for(let i=1;i<7;i++) g.tri(row[0],row[i],row[i+1],accent);
      last=row;
    }
    for(let i=1;i<7;i++) g.tri(last[0],last[i],last[i+1],figure);
    g.cord([p(.06,28.12,2.32),p(1.39,28.15,2.03),p(2.43,28,1.62),p(3.68,27.91,.94)],.128,cut);
    g.cord([p(.08,28.31,2.51),p(1.53,28.29,2.19),p(2.58,28.19,1.68),p(3.71,28.09,1.19)],.144,pale);
    for(let j=0;j<5;j++) {
      const u=.51+j*.49;
      g.cord([p(u,28.52,2.53-.102*u*u),p(u*.94,29.27,2.6-.103*u*u),
        p(u*.81,30,2.36-.105*u*u),p(u*.55,30.76,1.52-.081*u*u)],.046,accent);
    }
  }
  // 额前圣蛇、颔下编纹假须。
  g.loft(0,2.54,[[27.93,.18,.16],[28.38,.31,.29],[28.94,.51,.28],[29.43,.45,.32],
    [29.8,.23,.31,.19],[29.97,.12,.14,.23]],accent,18);
  g.cord([[0,28,2.71],[0,28.71,2.87],[0,29.47,2.91],[0,29.81,3.09]],.103,pale);
  g.ball(.25,0,29.72,3.07,figure,1,.92,1.37,2);
  for(const side of [-1,1]) g.ball(.055,side*.19,29.79,3.21,deep);
  g.loft(0,2,[[19.9,.68,.61,.6],[20.16,.78,.71,.54],[23.18,.62,.62,.12],[23.65,.48,.52]],accent,16,.58);
  for(let i=0;i<10;i++) for(const sign of [-1,1]) {
    const h=20.17+i*.315,z=3.26-i*.055;
    g.cord([[0,h,z],[sign*.31,h+.12,z-.04],[sign*(.72-i*.015),h+.21,z-.41]],.062,cut,4);
  }
  return g.geometry().translate(0,-23.35,0);
}

// 大道石狮伏卧在台座上，颈胸连为一体，前爪伸至座沿。
function avenueLion() {
  const g=new RockCarver(),{figure,wall,cut,accent}=NUBIA;
  g.ball(1,0,2.46,-.82,wall,1.58,1.01,2.91,3);
  g.loft(0,1.21,[[1.53,1.31,1.32],[2.17,1.62,1.38],[2.9,1.55,1.33],
    [3.45,1.31,1.08,.22],[4.05,1.02,.92,.44],[4.62,.88,.85,.53]],figure,28);
  for(const sign of [-1,1]) {
    const x=sign*1.13;
    g.ball(1,x,2.29,-2.01,wall,.72,.83,1.73,2);
    g.ball(1,x,2.63,1.04,figure,.59,1.11,1.06,2);
    g.loft(x,2.11,[[1.52,.62,1.6],[1.87,.59,1.69],[2.19,.53,1.44,-.23],[2.44,.33,.74,-.7]],figure,22);
    for(let j=0;j<4;j++) g.ball(.17,x+(j-1.5)*.284,1.76,3.67-.046*(j-1.5)**2,figure,1,1.37,2.46,1);
    for(let j=0;j<4;j++) g.cord([[sign*1.39,3.27-j*.13,1.35],[sign*.97,2.98-j*.14,2.3],
      [0,2.81-j*.14,2.59]],.046,j%2?accent:cut);
  }
  g.cord([[-1.23,1.9,-1.15],[-1.91,1.76,-2.17],[-1.46,1.76,-3.31],[0,1.77,-3.87],[1.22,1.77,-3.56]],.136,accent);
  const body=g.geometry(),head=luxorHead(false).scale(.319,.319,.319).translate(0,3.99,1.89);
  for(const key of ['position','normal','color']) {
    const a=body.attributes[key].array,b=head.attributes[key].array;
    const data=new Float32Array(a.length+b.length);
    data.set(a);data.set(b,a.length);
    body.setAttribute(key,new THREE.BufferAttribute(data,3));
  }
  return body;
}

// 按相邻的数对石像切换细节，远处保留头巾、鼻梁、假须与狮爪剪影。
function distantLion() {
  const g=new RockCarver(),{figure,wall,accent}=NUBIA;
  g.ball(1,0,2.4,-.87,wall,1.87,1.11,3.01);
  g.loft(0,1.55,[[1.52,1.56,1.11],[2.97,1.68,1.24],[4.3,.89,.91],
    [5.42,1.22,1.11],[6.19,.88,.95],[6.42,.26,.33]],figure,12);
  g.loft(0,2.12,[[3.99,.37,.45,.19],[4.53,.91,.69],[5.54,.83,.66]],figure,12);
  g.ball(.19,0,4.81,2.84,figure,1,1.96,1.24,0);
  g.box(.42,1.12,.48,0,2.92,2.53,accent);
  for(const side of [-1,1]) {
    g.ball(1,side*1.14,1.95,2,figure,.67,.56,2.14);
    g.loft(side*1.03,1.66,[[3,.36,.92],[4.1,.45,.78],[5.91,.29,.54]],accent,8);
    g.ball(.12,side*.34,5.03,2.74,accent,1.83,.83,1,0);
  }
  return g.geometry();
}

function avenueSculptures(scene,poses) {
  const near=avenueLion(),far=distantLion(),material=nubianMaterial(true,5);
  const group=new THREE.Group();
  group.name='狮身像大道 · 法老石狮';
  for(const geometry of [near,far]) geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),96);
  // 顺序按 Z 排列，使同一段的左右两排同时切换。
  poses.sort((a,b)=>a.elements[14]-b.elements[14]);
  for(let i=0;i<poses.length;i+=10) {
    const segment=poses.slice(i,i+10), lod=new THREE.LOD();
    lod.position.set(AVENUE.x,SITE.luxor.h,(segment[0].elements[14]+segment.at(-1).elements[14])/2);
    const local=new THREE.Matrix4().makeTranslation(-lod.position.x,-lod.position.y,-lod.position.z);
    for(const geometry of [near,far]) {
      const mesh=new THREE.InstancedMesh(geometry,material,segment.length);
      segment.forEach((pose,j)=>mesh.setMatrixAt(j,new THREE.Matrix4().multiplyMatrices(local,pose)));
      mesh.castShadow=mesh.receiveShadow=true;
      lod.addLevel(mesh,geometry===near?0:154);
    }
    group.add(lod);
  }
  scene.add(group);
}

function luxorSculptures(scene,geometry,poses,name) {
  const mesh=new THREE.InstancedMesh(geometry,nubianMaterial(true),poses.length);
  const bounds=new THREE.Box3();
  geometry.computeBoundingBox();
  poses.forEach((pose,i)=>{
    mesh.setMatrixAt(i,pose);
    bounds.union(geometry.boundingBox.clone().applyMatrix4(pose));
  });
  geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  scene.add(mesh);
}

// 坐像面向局部 +Z，头冠随每尊坐像的比例定位。
function seatedKing(b,x,z,k,heads) {
  const {sand,sun,shade}=EGYPT;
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
  b.add(frustumGeo(6.13*k,5*k,8.4*k,5.6*k,7*k),sand,b.xf(x,9.8*k,z));
  block(6.5,0.56,5.6,0,10.74,0,shade);
  oval(2.1,2.3,2.14,0,17.6,0,sand);
  oval(4.32,1.18,2.91,0,16.59,0,sand);
  const pose=b.base().clone().multiply(b.xf(x,17.52*k,z+.81*k,0,0,0,.95*k,.95*k,.95*k));
  heads.push(pose);
  b.flight.at(b.ox,b.oy,b.oz,b.ry,b.unit).box(8.8*k,12.8*k,6*k,x,14.4*k,z,sand);
  for (const sign of [-1,1]) {
    oval(1.53,3.5,1.96,sign*4,13.9,0.7,sand);
    beam(b,[x+sign*4*k,11.7*k,z+k],[x+sign*2.31*k,10.6*k,z+5.19*k],1.94*k,sand);
    oval(1.16,0.82,1.38,sign*2.44,10.68,5.42,sun);
  }
}

const KARNAK_HALL=[];
for (const side of [-1,1]) {
  for (let i=0;i<6;i++) {
    KARNAK_HALL.push({x:side*8,z:3-i*10,h:23,open:true});
    for (let j=0;j<10;j++) KARNAK_HALL.push({x:side*(15+i*5.8),z:7-j*6.5,h:14,open:false});
  }
  KARNAK_HALL.push({x:side*46,z:-22,h:14,open:false});
}

function buildKarnak(b,s,scene) {
  const murals=templeMurals(scene,s);
  const {sand,sun,shade}=EGYPT;
  templeOrigin(b,s);
  b.box(108,0.28,173,0,-0.08,-7,sun);
  for (const side of [-1,1]) {
    b.box(3,8.5,154,side*51,0,-7,sand);
    b.box(3.9,0.68,154,side*51,8.5,-7,shade);
    const edge=b.detail(side*52.5,0,-7,side*Math.PI/2);
    for(let i=0;i<=12;i++) {
      const u=-77+i*154/12;
      edge.box(.32,8.32,.3,u,.18,0,shade);
      edge.box(.13,8.1,.15,u,.24,.15,sun);
    }
    edge.box(154,.32,.52,0,.1,0,shade);
    edge.box(154,.14,.62,0,8.42,.07,sun);
    for (let j=0;j<6;j++) papyrusColumn(b,side*44,29+j*6,11,false);
    obelisk(b,side*17,39,side<0 ? 35 : 29);
  }
  templePylon(b,67,104,29,murals,0);
  templePylon(b,19,96,20,murals,1);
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
  templePylon(b,-61,78,16,murals,2);
  murals.finish();
  b.box(94,9.7,2.8,0,0,-88,sand);
  for (const side of [-1,1]) b.box(3,11,20,side*12,0,-77,sand);
  b.box(20,9,2,0,0,-86,shade);
}

// 北侧的卡纳克与南侧的卢克索共用一条有开口的仪仗大道。
function buildLuxor(b,s,scene) {
  const heads=[],lions=[];
  const {sun,shade,sand}=EGYPT;
  templeOrigin(b,s);
  b.box(76,0.29,161,0,-0.09,-2,sun);
  templePylon(b,62,74,22);
  obelisk(b,-20,75,32);
  b.box(5.6,1.45,5.6,20,0,75,shade);
  for (const side of [-1,1]) {
    seatedKing(b,side*11.6,69,0.64,heads);
    seatedKing(b,side*28,68,0.51,heads);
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
  templeMurals(scene,s,true).finish();
  const k=AVENUE.scale,start=SITE.karnak.z+75*k,length=(s.z-78*k-start)/k;
  b.at(s.x,s.h-0.1*k,start,0,k);
  b.box(31,0.36,length,0,0,length/2,sun);
  const pavers=b.detail();
  for (let dz=1;dz<length;dz+=3) pavers.box(13.6,0.032,0.075,0,0.26,dz,sand);
  for (const side of [-1,1]) b.box(0.46,0.06,length,6.82*side,0.26,length/2,shade);
  for (const side of [-1,1]) {
    // 在路口两侧分别等距排布，保留每列 37 尊石狮与横向通路。
    for (let i=0;i<37;i++) {
      const z=i<18?lerp(start+12*k,AVENUE.z-16*k,i/17):
        lerp(AVENUE.z+16*k,start+(length-8)*k,(i-18)/18);
      b.at(s.x+side*11.3*k,s.h,z,-side*Math.PI/2,k);
      b.box(5.1,1.44,8.8,0,-.2,0,shade);
      b.box(4.82,0.28,8.52,0,1.24,0,sun);
      lions.push(b.base().clone());
      b.flight.at(b.ox,b.oy,b.oz,b.ry,k).box(3.7,2.1,6.8,0,1.52,-.46,sand);
      b.flight.box(3,3.28,2.4,0,3.25,1.76,sand);
    }
  }
  avenueSculptures(scene,lions);
  luxorSculptures(scene,luxorHead(true),heads,'卢克索 · 法老坐像头冠');
}
