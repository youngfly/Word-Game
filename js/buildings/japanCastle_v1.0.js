/* 云端漫游 v1.0 · 天守阁、石灯笼、拱桥与日本园区装配 */
'use strict';

// ---------- 日本园区 ----------
// 石灯笼
function stoneLantern(b, x, y, z) {
  b.at(x, y, z, 0);
  const foot=Math.min(y,...[-.8,.8].flatMap(dx=>[-.8,.8].map(dz=>getHeight(x+dx,z+dz))))-.1;
  b.box(1.6,y+.4-foot,1.6,0,foot-y,0,P.stoneD);
  b.box(0.55, 2.0, 0.55, 0, 0.4, 0, P.stoneD);
  b.box(1.6, 0.35, 1.6, 0, 2.4, 0, P.stone);
  b.glowBox(1.1, 1.0, 1.1, 0, 2.75, 0, P.lamp);
  b.cone(1.3, 0.8, 0, 3.75, 0, P.stoneD, 4, Math.PI / 4);
  b.ball(0.26, 0, 4.65, 0, P.stoneD);
}

// 拱桥（沿局部 X 方向）
function archBridge(b, x, y, z, ry, len, w, rise, color) {
  b.at(x, y, z, ry);
  const n = 10, seg = len / n;
  for (let i = 0; i < n; i++) {
    const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, um = (u0 + u1) / 2;
    const h0 = rise * (1 - u0 * u0), h1 = rise * (1 - u1 * u1);
    b.deck(seg+0.22,w-0.65,um*len/2,(h0+h1)/2+0.6,0,0,(h1-h0)/seg);
    const ang = Math.atan2(h1 - h0, seg), L = Math.hypot(seg, h1 - h0);
    b.overhead().add(new THREE.BoxGeometry(L + 0.25, 0.6, w), color, b.xf((um * len) / 2, (h0 + h1) / 2 + 0.3, 0, 0, 0, ang));
    for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(L + 0.25, 0.95, 0.35), color, b.xf((um * len) / 2, (h0 + h1) / 2 + 1.05, sz * (w / 2 - 0.2), 0, 0, ang));
  }
  for (const sx of [-0.55, 0.55]) b.overhead().box(0.9, rise * 0.45 + 1, w, (sx * len) / 2, 0, 0, P.woodD);
}

// 天守阁：石垣 + 五重碧瓦 + 白墙与黑金望楼 + 顶层金鯱
function tenshu(b, x, y, z, ry) {
  b.at(x, y, z, ry);
  const WALL = col(0xfbf7ee), WALL_D = col(0xe4dccb), ROOF = JPN.tile, ROOF_D = JPN.edge, STONE = col(0x9c988f), STONE_D = col(0x807c75);
  b.add(frustumGeo(52, 46, 42, 36, 9), STONE, b.xf(0, 0, 0));               // 石垣
  // 石垣分层错缝。每一层按台基坡度收分，底部保留深色灰缝。
  const rock = mulberry32(1425);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,0,i*Math.PI/2), width = i%2 ? 46 : 52;
    const stone = (u,y) => [u*(width-10*y/9),y,(i%2 ? 26 : 23)-5*y/9+0.05];
    for (let row = 0; row < 9; row++) {
      const count = 15-row%2;
      for (let j = 0; j < count; j++) {
        const u = j/count-0.499, v = (j+1)/count-0.501;
        panel(f,stone(u,row),stone(v,row),stone(v,row+0.935),stone(u,row+0.935),
          STONE_D.clone().multiplyScalar(0.78+rock()*0.58));
      }
    }
  }
  b.box(42.6, 0.7, 36.6, 0, 9, 0, STONE_D);
  b.box(9, 5.6, 3, 0, 9.7, 17.2, WALL);                                     // 入口
  b.box(3.6, 4.2, 0.4, 0, 9.7, 18.8, P.dark);
  b.gable(11, 2.6, 4.4, 0, 15.3, 17.2, ROOF_D);
  // 层间瓦檐收在本层内，石垣和最上方的屋顶单独计高。
  const tiers = [[36,30],[31,26],[25,21],[19,16]];
  const rise=1.82,h=JPN.floorHeight-rise;
  let yy = 9.7;
  for (const [w,d] of tiers) {
    b.box(w, h, d, 0, yy, 0, WALL);
    b.box(w + 0.5, 0.9, d + 0.5, 0, yy + h - 0.9, 0, WALL_D);
    tiledRoof(b,yy+h,w+12,d+12,w-2,d-2,rise,ROOF,ROOF_D,.82);
    for (let i = 0; i < 4; i++) {
      const f = b.detail(0,yy,0,i*Math.PI/2);
      const width = i%2 ? d : w, depth = (i%2 ? w : d)/2;
      f.box(width+0.56,0.32,0.48,0,0.15,depth,ROOF_D);
      for (let k = -1; k <= 1; k++) {
        if (!k && !i && yy < 10) continue;
        casement(f,k*width*0.31,h*0.32,depth,width*0.155,h*0.32,ROOF_D,4,false);
      }
      for (let k = -3; k <= 3; k++) {
        f.box(0.38,0.42,3.12,k*width/6.4,h-0.44,depth+1.4,ROOF_D);
      }
      if (i%2) continue;
      // 破风山墙与屋顶相接
      const span = w*0.20, start = h+.32;
      f.gable(span*2,2.46,5.4,0,start,depth+1.15,WALL);
      for (const s of [-1,1]) {
        beam(f,[0,start+2.62,depth+1.18],[s*(span+0.5),start,depth+1.18],5.98,ROOF_D,0.32);
      }
      casement(f,0,start+0.18,depth+3.86,span*.8,.96,ROOF_D,4,false);
    }
    yy += JPN.floorHeight;
  }
  b.box(13,JPN.floorHeight,11,0,yy,0,JPN.wood);
  b.box(15.8, 0.48, 13.8, 0, yy + 2.18, 0, JPN.gold);
  for (const sx of [-1, 1]) b.box(0.5, 2, 3.2, sx * 6.55, yy + 3.6, 0, P.dark);
  b.box(4.4, 2, 0.5, 0, yy + 3.6, 5.55, P.dark);
  const roofY=yy+JPN.floorHeight;
  tiledRoof(b,roofY,26,23,7,1.5,7.5,ROOF,ROOF_D,1.28);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,yy,0,i*Math.PI/2);
    const width = i%2 ? 12 : 14, depth = i%2 ? 7 : 6;
    f.box(width,0.18,0.14,0,3.58,depth+0.68,JPN.gold);
    for(let k=-2;k<=2;k++) {
      f.box(0.15,JPN.floorHeight-2.88,0.29,k*width*0.218,2.66,depth-0.49,JPN.gold);
      f.ball(0.53,k*width*0.211,1.09,depth-0.46,JPN.gold,1,1,0.19,1);
    }
    for (let k = -5; k <= 5; k++) f.box(0.1,1.06,0.14,k*width/10,2.5,depth+0.68,P.woodD);
  }
  b.gable(7.4,4,2.2,0,roofY+2,9.4,WALL_D);
  b.gable(7.4,4,2.2,0,roofY+2,-9.4,WALL_D);
  for (const s of [-1,1]) {
    const f = b.detail(0,roofY,0,s > 0 ? 0 : Math.PI);
    for (const dx of [-1,1]) beam(f,[0,6.2,9.27],[dx*4.35,1.93,9.27],3.32,ROOF_D,0.48);
    casement(f,0,2.33,10.55,2.46,1.52,ROOF_D,4,false);
  }
  b.box(7.4,1.1,1.3,0,roofY+7.2,0,ROOF_D);
  for(const side of [-1,1]) {
    const f=b.detail(3.48*side,roofY+7.9,0);
    f.ball(0.98,0,0.56,0,P.gold,1.26,0.81,0.82,1);
    for(let i=0;i<7;i++) f.ball(0.74-i*0.064,side*(0.43+0.91*Math.sin(i*0.46)),1.06+i*0.42,0,JPN.gold,1,1.15,0.9,1);
    for(const v of [-1,1]) f.cone(0.42,1.24,side*(0.48+v*0.39),3.55,0,JPN.gold,6);
  }
}

function buildJapan(b, s, scene) {
  const y = s.h - 0.3;
  const rng = mulberry32(1615);
  const VERMILION = col(0xe0452c), THATCH = col(0x9a7b4f);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);

  // 天守阁
  tenshu(b, s.x, y, s.z - 42, 0);

  castleBanks(b,s);
  castleStairs(b,s);
  gardenPaths(b,s);
  zenCourt(b,s);
  shrine(b,s.x+61,s.h,s.z-21);
  for(const x of [50,72]) stoneLantern(b,s.x+x,s.h,s.z-7);
  inariGates(scene,b);
  castleBlossoms(b,s,scene);

  // 与护城河共用波光与雨滴，石岸沿三段相交的池缘铺设。
  const pond=new GeoBuilder();
  const pondMat=new THREE.MeshLambertMaterial({color:0x247e79,side:THREE.DoubleSide});
  pondMat.onBeforeCompile=shader=>{
    shader.uniforms.uTime=WIND.time;
    shader.fragmentShader='uniform float uTime;\n'+shader.fragmentShader;
    surfaceLight(shader,'0.055');
  };
  for (const [px, pz, pr] of [[-56, 40, 22], [-38, 57, 15], [-72, 57, 14]]) {
    A(px, pz);
    b.pond(pr);
    b.cyl(pr + 1.8, pr + 1.8, 0.5, 0, 0.1, 0, P.stoneD, 18);
    pond.at(s.x+px,s.h+0.45,s.z+pz);
    pond.add(new THREE.CircleGeometry(pr,48),P.white,pond.xf(0,0,0,0,-Math.PI/2));
    for(let i=0;i<40;i++) {
      const a=i*Math.PI/20,x=Math.cos(a)*pr,z=Math.sin(a)*pr;
      if(Math.abs(pz+z-40)<4 || b.ponds.some(p=>Math.hypot(pond.ox+x-p.x,pond.oz+z-p.z)<p.r-0.2)) continue;
      b.detail().ball(1.21,x,0.57,z,i%3?P.stoneD:P.stone,1.35,0.41+rng()*0.52,1.12,0);
    }
  }
  scene.add(pond.mesh(pondMat,false));
  archBridge(b, s.x - 56, y + 0.4, s.z + 40, 0, 46, 4.6, 4.6, VERMILION);
  A(-56,40);
  const rail=b.detail();
  for(const sign of [-1,1]) for(let i=-5;i<=5;i++) {
    const x=i*4.54, level=1.04+4.6*(1-(x/23)**2);
    rail.box(0.39,1.86,0.39,x,level,sign*2.1,VERMILION);
    rail.ball(0.24,x,level+1.94,sign*2.1,JPN.gold,1,1.51,1,1);
    if(i<5) beam(rail,[x,level+1.48,sign*2.1],[x+4.54,2.52+4.6*(1-((x+4.54)/23)**2),sign*2.1],0.29,JPN.wood);
  }
  for (const [lx, lz] of [[-30, 20], [-84, 28], [-52, 76], [-22, 66]]) stoneLantern(b, s.x + lx, y, s.z + lz);

  // 茶屋
  A(-86, -4, 0.6);
  b.box(14, 0.6, 11, 0, 0, 0, P.woodD);
  const eave=.6+JPN.floorHeight;
  b.box(11,JPN.floorHeight,8,0,.6,0,P.wallWood);
  b.add(frustumGeo(16,13,7,3,4.4),THATCH,b.xf(0,eave,0));
  b.box(3.6, 3.6, 0.3, 0, 1.2, 4.05, P.wallCream);
  for (const sx of [-1, 1]) b.box(2.1, 2.8, 0.3, sx * 3.5, 1.6, 4.05, P.wallCream);

  const shoji = b.detail();
  for (const x of [-3.5,0,3.5]) {
    const half = x ? 1.05 : 1.8;
    for (let i = -2; i <= 2; i++) shoji.box(0.085,3.42,0.13,x+i*half/2,1.25,4.24,P.woodD);
    for (let i = 0; i < 5; i++) shoji.box(half*2,0.08,0.14,x,1.4+i*0.78,4.24,P.woodD);
  }
  for (const x of [-6,6]) b.box(.26,JPN.floorHeight,.26,x,.6,5.16,P.woodD);
  b.box(14.3,.29,11.32,0,eave-.26,0,P.woodD);
  // 竹林
  for (let i = 0; i < 28; i++) {
    const a = rng() * 6.283, d = rng() * 20;
    const bx = s.x + 70 + Math.sin(a) * d * 0.82, bz = s.z - 67 + Math.cos(a) * d, hh = 8 + rng() * 5;
    b.plant('bamboo',bx,y,bz,hh/10,rng()*6.283);
  }


}
