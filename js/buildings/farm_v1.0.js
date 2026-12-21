/* 云端漫游 v1.0 · 农场、农田与作物 */
'use strict';

// ---------- 农场 ----------
// 三套作物几何分别实例化，田垄间保留空隙，风场与岛上植被一致。
function plantField(scene,x,y,z,kind) {
  const g=new GeoBuilder(),plants=[],rng=mulberry32(5001+kind);
  const leaf=col(0x61952f),dark=col(0x376527),gold=col(0xe8ac38);
  function blade(a,h,len,w,color) {
    const u=Math.sin(a),v=Math.cos(a);
    const tip=(d,r,t)=>[u*d+v*r,h+t,v*d-u*r];
    const mid=tip(len*.48,0,len*.54),end=tip(len,0,len*.27);
    for(const sign of [-1,1]) {
      const side=tip(len*.56,sign*w,len*.42);
      g.tri([0,h,0],side,mid,color).tri(mid,side,end,sign>0?color:dark);
    }
  }
  if(kind===0) {
    g.cyl(.029,.073,2.12,0,0,0,leaf,6);
    for(let i=0;i<9;i++) blade(i*2.43,.23+i*.18,.92-i*.048,.16,i%3?leaf:dark);
    for(const s of [-1,1]) {
      g.ball(.13,s*.14,1.24+s*.18,0,gold,1,2.06,1,0);
      g.cone(.14,.44,s*.14,.98+s*.18,0,leaf,6);
      g.tri([0,2,0],[s*.23,2.44,0],[s*.13,2.29,.053],gold);
    }
  } else if(kind===1) {
    for(let j=0;j<4;j++) {
      const a=j*2.4,u=.21*Math.sin(a),v=.21*Math.cos(a),h=1.09+rng()*.32;
      g.tri([u-.032,0,v],[u+.032,0,v],[u,h+.17,v],gold);
      g.tri([u,0,v-.032],[u,0,v+.032],[u,h+.17,v],gold);
      for(let k=0;k<6;k++) {
        const t=k%2===0?-1:1,b=h-.21+k*.065;
        g.tri([u,b,v],[u+t*.116,b+.17,v+.035],[u,b+.132,v+.041],k%3?gold:P.hay);
      }
      blade(a,.32,.34,.055,col(0xb6a244));
    }
  } else {
    for(let j=0;j<8;j++) blade(j*2.4,0,.69,.224,j%2?dark:leaf);
    for(const s of [-1,1]) {
      g.ball(.38,s*.43,.32,.25*s,col(0xea781b),1,.88,1,1);
      for(let i=0;i<7;i++) {
        const a=i*6.283/7;
        g.ball(.182,s*.43+.23*Math.sin(a),.32,.25*s+.23*Math.cos(a),i%3?col(0xf28b20):col(0xd5691b),1,1.74,1,0);
      }
      g.cyl(.038,.068,.18,s*.43,.59,.25*s,dark,6);
    }
  }
  const rows=[19,29,14][kind],cols=[32,57,20][kind];
  for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
    const u=(i+.5+rng()*.27)/cols,v=(j+.5+rng()*.17)/rows;
    plants.push({x:x-21+42*u,z:z-17+34*v,y:y+.24,s:.82+rng()*.33,ry:rng()*6.28,tint:.74+rng()*.42});
  }
  const mat=windBend(MAT.clone(),true);
  const groups=[];
  scatter(scene,g.geometry(),mat,plants,groups);
  for(const {mesh} of groups) mesh.name=['作物 · 玉米','作物 · 麦穗','作物 · 南瓜'][kind];
}

function buildFarm(b,s,scene) {
  const rng = mulberry32(605);
  const y = s.h - 0.3;
  b.at(s.x - 50, y, s.z - 10, 0.25);                               // 谷仓
  // 折线坡谷仓，陡下坡为干草阁楼留出空间。
  const barn = col(0x9e392d), metal = col(0x475563);
  b.box(16,8.6,26,0,0,0,barn);
  b.add(frustumGeo(16,26,10,26,5.3),barn,b.xf(0,8.6,0));
  b.gable(10,2.8,26,0,13.9,0,barn);
  for (const sign of [-1,1]) {
    for (const [x1,y1,x2,y2] of [[8.52,8.32,5.12,14.12],[5.12,14.12,0,17]]) {
      beam(b,[sign*x1,y1,0],[sign*x2,y2,0],27.6,metal,0.36);
      for (const sz of [-1,1]) beam(b,[sign*x1,y1,sz*13.85],[sign*x2,y2,sz*13.85],0.22,P.wallWhite,0.52);
    }
    const side = b.detail(0,0,0,sign*Math.PI/2);
    for (let i = -6; i <= 6; i++) {
      side.box(0.15,8.55,0.18,i*2,0,8,barn.clone().multiplyScalar(0.68));
      if (i%2) casement(side,i*2,4.2,8.1,2.15,2.2,P.wallWhite,2);
    }
    const face = b.detail(0,0,0,sign>0 ? 0 : Math.PI);
    face.box(16.4,0.38,0.32,0,8.15,13.1,P.wallWhite);
    face.box(7.52,6.86,0.26,0,0,13.16,P.wallWhite);
    for (const s of [-1,1]) {
      face.box(3.28,6.21,0.24,s*1.77,0.3,13.35,barn);
      for (const j of [-1,1]) beam(face,[s*1.77-j*1.58,0.4,13.52],[s*1.77+j*1.58,6.39,13.52],0.2,P.wallWhite,0.21);
      face.box(0.38,8.4,0.44,s*7.86,0,13,P.wallWhite);
      casement(face,s*5.68,3.7,13,1.85,2.36,P.wallWhite);
    }
    casement(face,0,9.5,13.05,3.4,3.2,P.wallWhite,3);
  }
  b.box(3.5,3.5,3.5,0,15.5,0,P.wallWhite);
  b.cone(3.1,2.5,0,19,0,metal,4,Math.PI/4);
  b.at(s.x - 26, y, s.z - 22, 0);                                  // 筒仓
  b.cyl(4.2, 4.2, 15, 0, 0, 0, P.stoneL, 12); b.cone(4.6, 4.5, 0, 15, 0, P.roofGray, 12);
  for (let i = 0; i < 8; i++) b.cyl(4.29,4.29,0.15,0,0.65+i*2,0,metal,12);
  for (const x of [-0.52,0.52]) b.box(0.12,16,0.12,x,0,4.45,metal);
  for (let i = 1; i <= 23; i++) b.detail().box(1.15,0.09,0.1,0,i*0.68,4.45,metal);
  placeVilla(b,s.x-8,s.z+14,.4,12,10,4);   // 农舍
  for (const [hx, hz] of [[-30, 8], [-35, 14], [-27, 17]]) { b.at(s.x + hx, y, s.z + hz, 0); b.cyl(2.2, 2.2, 2.6, 0, 0, 0, P.hay, 10); }
  [[40, -40], [40, 12], [-40, 52]].forEach(([fx, fz], i) => {       // 田地与篱笆
    b.at(s.x + fx, y, s.z + fz, 0);
    b.box(44, 0.5, 36, 0, 0, 0, P.soil);
    const rows=[19,29,14][i];
    for(let j=0;j<rows;j++) b.box(42,.12,24/rows,0,.49,-17+34*(j+.5)/rows,col(0x754225));
    plantField(scene,s.x+fx,s.h,s.z+fz,i);
    b.plantSamples[['corn','wheat','pumpkin'][i]]={x:s.x+fx,z:s.z+fz+14};
    for (const sz of [-19, 19]) {
      b.box(46, 0.3, 0.3, 0, 1.5, sz, P.woodL); b.box(46, 0.3, 0.3, 0, 0.8, sz, P.woodL);
      for (let k = -23; k <= 23; k += 5.75) b.box(0.4, 2, 0.4, k, 0, sz, P.wood);
    }
    for (const sx of [-23, 23]) {
      b.box(0.3, 0.3, 38, sx, 1.5, 0, P.woodL); b.box(0.3, 0.3, 38, sx, 0.8, 0, P.woodL);
      for (let k = -19; k <= 19; k += 6.33) b.box(0.4, 2, 0.4, sx, 0, k, P.wood);
    }
  });
  for (let i = 0; i < 7; i++) {                                     // 绵羊
    b.at(s.x + 5 + (rng() - 0.5) * 36, y, s.z + 62 + (rng() - 0.5) * 26, rng() * 6.283);
    b.ball(1.0, 0, 1.25, 0, P.white, 1.35, 1, 1).ball(0.5, 0, 1.6, 1.45, P.dark);
    for (const [lx, lz] of [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]]) b.box(0.25, 0.9, 0.25, lx, 0, lz, P.dark);
  }
}
