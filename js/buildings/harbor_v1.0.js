/* 云端漫游 v1.0 · 港口、仓库与栈桥 */
'use strict';

// 码头库房：砖墩划分装卸跨，卷帘门上方是连续采光窗。
function warehouse(b, x, z, w, d, brick, roof) {
  b.at(x,getHeight(x,z)-0.46,z);
  b.box(w+0.55,1.6,d+0.55,0,-0.6,0,P.stoneD);
  b.box(w,9.4,d,0,0.9,0,brick);
  b.gable(d,3.9,w,0,10.3,0,brick,Math.PI/2);
  for (const s of [-1,1]) {
    beam(b,[0,14.44,0],[0,10.14,s*(d/2+0.94)],w+1.5,roof,0.42);
    const face = b.detail(0,0,0,s > 0 ? 0 : Math.PI);
    const pitch = w/3;
    for (let i = -1; i <= 1; i++) {
      const u = i*pitch;
      casement(face,u,7.48,d/2,pitch-1.3,1.8,P.wallCream,5);
      face.box(5.86,5.66,0.23,u,0.88,d/2+0.08,P.run);
      face.box(5.32,5.28,0.19,u,0.91,d/2+0.24,P.roofGray);
      for (let j = 0; j < 7; j++) face.box(5.35,0.075,0.12,u,1.42+j*0.71,d/2+0.31,P.run);
    }
    for (let i = 0; i <= 3; i++) face.box(0.61,9.44,0.66,pitch*(i-1.5),0.88,d/2,P.stoneD);
    face.box(w+0.38,0.28,2.6,0,6.62,d/2+1.23,roof);
    b.box(w+0.36,0.59,2.84,0,0.36,s*(d/2+1.34),P.stoneD);
    const side = b.detail(0,0,0,s*Math.PI/2);
    for (const u of [-5,0,5]) casement(side,u,4.4,w/2,3.25,3.85,P.stoneL,2);
    casement(side,0,10.52,w/2,3,1.6,P.woodD,4,false);
  }
  b.box(w+1.7,0.39,0.64,0,14.38,0,roof);
}

// ---------- 港口 ----------
function buildHarbor(b, s) {
  const rng = mulberry32(808);
  b.at(s.x, 0, s.z, s.ang);                                        // 局部 +Z 朝海
  b.deck(170,18,0,3.5,60);
  b.box(170, 6, 18, 0, -3, 60, P.stoneD);                          // 石砌码头
  b.box(170, 0.5, 18, 0, 3, 60, P.pave);
  for (const px of [-50, 0, 50]) {                                 // 三座栈桥
    b.deck(7,70,px,2.8,104);
    b.box(7, 0.6, 70, px, 2.2, 104, P.wood);
    for (let k = 0; k < 5; k++) for (const sx of [-3, 3]) b.pile(.45,px+sx,3,76+k*15,P.woodD);
  }
  // 仓库
  warehouse(b,s.x-50,s.z+18,30,18,col(0xb56c50),col(0x3c5561));
  warehouse(b,s.x,s.z+12,26,16,col(0xd1ac7c),col(0x556a76));
  warehouse(b,s.x+48,s.z+20,24,16,col(0xad6247),col(0x554e48));
  // 港务楼
  b.at(s.x + 80, getHeight(s.x + 80, s.z + 5) - 0.4, s.z + 5, 0);
  b.box(10, 8, 10, 0, 0, 0, P.wallWhite); b.box(4, 17, 4, 3, 0, 3, P.wallWhite);
  b.box(5, 3, 5, 3, 17, 3, P.glass); b.cone(4, 3.5, 3, 20, 3, P.roofRed, 4, Math.PI / 4);
  b.add(frustumGeo(11.6,11.6,5,5,2.66),P.roofRed,b.xf(0,8,0));
  b.box(5.8,0.4,5.8,3,16.7,3,P.run);
  for (const s of [-1,1]) {
    const f = b.detail(0,0,0,s*Math.PI/2);
    for (const x of [-2.44,2.44]) for (const y of [1.48,5.15]) casement(f,x,y,5,1.87,1.88,P.roofTeal);
  }
  b.box(1.84,3.35,0.35,0,0.4,5.04,P.woodD);
  casement(b.detail(),-2.9,4.78,5,2.04,2.05,P.roofTeal);
  // 码头上的货箱与木桶
  for (let i = 0; i < 12; i++) {
    let offset=(rng()*2-1)*78;
    // 保持三条栈桥的入口畅通。
    for(const pier of [-50,0,50]) if(Math.abs(offset-pier)<6) offset=pier+(offset<pier?-7:7);
    b.at(s.x+offset,3.5,s.z+54+rng()*10,rng()*1.5);
    if (i % 3 === 0) b.cyl(1, 1, 2.2, 0, 0, 0, P.wood, 10);
    else { b.box(2.4, 2.4, 2.4, 0, 0, 0, i % 2 ? P.woodL : P.wood); if (i % 4 === 1) b.box(2, 2, 2, 0.2, 2.4, 0.1, P.woodD, 0.5); }
  }
  // 停泊的帆船
  const hulls = [P.wallWhite, P.roofRed, P.wallBlue, P.wallYellow, P.roofGreen];
  [[-41, 96, 0], [-59, 118, 3.1], [-9, 112, 0.2], [9, 92, 3.3], [41, 124, 0], [59, 100, 3.0], [-25, 170, 0.5], [30, 185, -0.4]]
    .forEach(([lx, lz, ry], i) => sailboat(b, s.x + lx, s.z + lz, ry, hulls[i % hulls.length], BRIGHT[i % BRIGHT.length]));
}
