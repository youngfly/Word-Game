/* 云端漫游 v1.0 · 建筑群（补充）：日本园林、沙漠、火山岛、湖上游船 */
'use strict';

// 四棱台（上下底都是矩形）：日式屋顶、石垣、方尖碑都用它
function frustumGeo(wb, db, wt, dt, h) {
  const xb = wb / 2, zb = db / 2, xt = wt / 2, zt = dt / 2;
  const A = [-xb, 0, -zb], B = [xb, 0, -zb], C = [xb, 0, zb], D = [-xb, 0, zb];
  const E = [-xt, h, -zt], F = [xt, h, -zt], G = [xt, h, zt], K = [-xt, h, zt];
  const tris = [A, B, F, A, F, E, B, C, G, B, G, F, C, D, K, C, K, G, D, A, E, D, E, K, E, F, G, E, G, K];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

// ---------- 日本园区 ----------
// 石灯笼
function stoneLantern(b, x, y, z) {
  b.at(x, y, z, 0);
  b.box(1.6, 0.4, 1.6, 0, 0, 0, P.stoneD);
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
  const tiers = [[36, 7.6, 30], [31, 6.4, 26], [25, 5.6, 21], [19, 5, 16]];
  let yy = 9.7;
  for (const [w, h, d] of tiers) {
    b.box(w, h, d, 0, yy, 0, WALL);
    b.box(w + 0.5, 0.9, d + 0.5, 0, yy + h - 0.9, 0, WALL_D);
    tiledRoof(b,yy+h,w+12,d+12,w-2,d-2,4.2,ROOF,ROOF_D,1.18);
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
      const span = w*0.235, start = h+0.82;
      f.gable(span*2,4.1,5.4,0,start,depth+1.15,WALL);
      for (const s of [-1,1]) {
        beam(f,[0,start+4.35,depth+1.18],[s*(span+0.6),start,depth+1.18],5.98,ROOF_D,0.43);
      }
      casement(f,0,start+0.29,depth+3.86,span*0.87,1.5,ROOF_D,4,false);
    }
    yy += h + 4.2;
  }
  b.box(13, 6, 11, 0, yy, 0, JPN.wood);                                         // 顶层
  b.box(15.8, 0.48, 13.8, 0, yy + 2.18, 0, JPN.gold);
  for (const sx of [-1, 1]) b.box(0.5, 2, 3.2, sx * 6.55, yy + 3.6, 0, P.dark);
  b.box(4.4, 2, 0.5, 0, yy + 3.6, 5.55, P.dark);
  tiledRoof(b,yy+6,26,23,7,1.5,7.5,ROOF,ROOF_D,1.28);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,yy,0,i*Math.PI/2);
    const width = i%2 ? 12 : 14, depth = i%2 ? 7 : 6;
    f.box(width,0.18,0.14,0,3.58,depth+0.68,JPN.gold);
    for(let k=-2;k<=2;k++) {
      f.box(0.15,3.12,0.29,k*width*0.218,2.66,depth-0.49,JPN.gold);
      f.ball(0.53,k*width*0.211,1.09,depth-0.46,JPN.gold,1,1,0.19,1);
    }
    for (let k = -5; k <= 5; k++) f.box(0.1,1.06,0.14,k*width/10,2.5,depth+0.68,P.woodD);
  }
  b.gable(7.4, 4, 2.2, 0, yy + 8, 9.4, WALL_D);
  b.gable(7.4, 4, 2.2, 0, yy + 8, -9.4, WALL_D);
  for (const s of [-1,1]) {
    const f = b.detail(0,yy,0,s > 0 ? 0 : Math.PI);
    for (const dx of [-1,1]) beam(f,[0,12.2,9.27],[dx*4.35,7.93,9.27],3.32,ROOF_D,0.48);
    casement(f,0,8.33,10.55,2.46,1.52,ROOF_D,4,false);
  }
  b.box(7.4, 1.1, 1.3, 0, yy + 13.2, 0, ROOF_D);                             // 正脊
  for(const side of [-1,1]) {
    const f=b.detail(3.48*side,yy+13.9,0);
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
  b.box(11, 5, 8, 0, 0.6, 0, P.wallWood);
  b.add(frustumGeo(16, 13, 7, 3, 4.4), THATCH, b.xf(0, 5.6, 0));
  b.box(3.6, 3.6, 0.3, 0, 1.2, 4.05, P.wallCream);
  for (const sx of [-1, 1]) b.box(2.1, 2.8, 0.3, sx * 3.5, 1.6, 4.05, P.wallCream);

  const shoji = b.detail();
  for (const x of [-3.5,0,3.5]) {
    const half = x ? 1.05 : 1.8;
    for (let i = -2; i <= 2; i++) shoji.box(0.085,3.42,0.13,x+i*half/2,1.25,4.24,P.woodD);
    for (let i = 0; i < 5; i++) shoji.box(half*2,0.08,0.14,x,1.4+i*0.78,4.24,P.woodD);
  }
  for (const x of [-6,6]) b.box(0.26,5.03,0.26,x,0.6,5.16,P.woodD);
  b.box(14.3,0.29,11.32,0,5.34,0,P.woodD);
  // 竹林
  for (let i = 0; i < 28; i++) {
    const a = rng() * 6.283, d = rng() * 20;
    const bx = s.x + 70 + Math.sin(a) * d * 0.82, bz = s.z - 67 + Math.cos(a) * d, hh = 8 + rng() * 5;
    b.plant('bamboo',bx,y,bz,hh/10,rng()*6.283);
  }


}

// ---------- 沙漠 ----------
function pyramid(b, p, ground, index, scene) {
  const {x,z,base,height,rows}=p;
  b.at(x,ground,z);
  const body=new GeoBuilder().at(x,ground,z);
  const color=col(p.tint), granite=col(0xa76c56);
  const step=height/rows;
  const courses=index===1 ? Math.floor(rows*0.8) : rows-2;
  const rng=mulberry32(112+index);
  const d=b.detail();
  for (let i=0;i<courses;i++) {
    const w=base*(1-i/rows);
    const block=index===2 && i<rows*0.25 ? granite : color;
    const tint=block.clone().multiplyScalar(0.86+0.16*rng());
    body.box(w,step,w,0,i*step,0,tint);
    // 各面交错的石块色差，避免一整圈石墙只有水平条纹。
    for (let face=0;face<4;face++) {
      const onFace=(u,y)=>[[u,y,w/2+0.035],[w/2+0.035,y,-u],[-u,y,-w/2-0.035],[-w/2-0.035,y,u]][face];
      for (let u=-w/2+rng()*4;u<w/2;u+=4+rng()*3) {
        const v=Math.min(w/2,u+2+rng()*1.8);
        panel(d,onFace(u,i*step),onFace(v,i*step),onFace(v,(i+1)*step),onFace(u,(i+1)*step),
          tint.clone().multiplyScalar(0.78+rng()*0.44));
      }
    }
  }
  // 哈夫拉塔保留浅色包石，其余两座补齐最上方两层，塔尖准确落在目标高度。
  const w=base*(1-courses/rows);
  body.add(frustumGeo(w,w,.6,.6,height-courses*step),index===1?col(0xffe5b5):color,body.xf(0,courses*step,0));
  const mesh=body.mesh(MAT);
  mesh.name=p.name;
  scene.add(mesh);
  if (!index) {
    const entry=b.detail(3,7,-base/2+4.8,Math.PI);
    entry.box(3.2,2.6,0.48,0,0,0,P.dark);
    for (const side of [-1,1]) for (const h of [2.48,3.6])
      beam(entry,[0,h+1.5,-0.34],[side*3,h,0],1.21,P.stoneL,0.87);
  }
}

// 卧狮面朝正东。以纵向截面塑形，背脊在肩胛和后胯之间略微下沉。
function sphinx(b, x, y, z, ry, scene) {
  const g=new RockCarver(), rng=mulberry32(713);
  const stone=col(0xe7c995), sun=col(0xedcf9b), shade=col(0xc49c6c);
  const fissure=col(0x956d4e), lip=col(0xb68761);
  const sections=[
    [-26.8,2.1,2.6],[-26,4.5,4.6],[-23.2,6.3,6.3],[-19,6.7,7.1],
    [-16.5,6.3,6.85],[-13,5.4,6.2],[-10,5.0,5.9],[-7,4.9,5.98],
    [-4,5.1,6.21],[-1,5.5,6.85],[1.8,5.84,7.61],[4.5,5.61,8.34],
    [6.8,5.1,7.72],[8.9,4.65,6.46],[10.1,3.7,4.17],[10.7,2,2.1]
  ];
  const layer=[0,0.12,0.24,0.3,0.34,0.45,0.54,0.57,0.63,0.76,0.84,0.92,0.98,1];
  const taper=[1,1,0.98,0.91,0.97,0.99,0.94,0.90,0.97,0.91,0.83,0.68,0.48,0];
  for (const side of [-1,1]) {
    let prev;
    for (const [d,w,h] of sections) {
      const row=layer.map((v,i)=>[side*taper[i]*(w+0.22*Math.sin(d+i)),v*h,d]);
      if(prev) for(let i=0;i<layer.length-1;i++)
        panel(g,prev[i],prev[i+1],row[i+1],row[i],i===3||i===7?shade:stone);
      prev=row;
    }
    for(const [d,w,h] of [sections[0],sections.at(-1)]) {
      for(let i=1;i<layer.length;i++) panel(g,[0,h*layer[i-1],d],[side*w*taper[i-1],h*layer[i-1],d],
        [side*w*taper[i],h*layer[i],d],[0,h*layer[i],d],shade);
    }
    // 蜷起的后腿和不规则的水平补砌石层
    g.loft(side*4.46,-17,[[0,2.68,9.9],[1.12,2.73,9.8],[2.18,2.64,8.47,-0.3],
      [3.31,2.43,7.38,-0.92],[4.91,2.3,6.12,-1.2],[6.29,1.64,4.3,-1.6],
      [6.98,0.72,2.4,-1.81]],stone,28,0.85);
    const paw=side*4.08;
    g.loft(paw,14.6,[[0,2.34,12.43],[0.75,2.31,12.48],[1.6,2.22,12.23],
      [2.22,2.14,11.47,-0.31],[2.58,1.92,10.2,-1.21],[2.92,1.63,7.31,-3.14],
      [3.42,1.38,4.21,-5.44],[4.7,1.3,2.7,-7.87]],sun,36,0.44);
    for(let toe=0;toe<4;toe++) {
      const off=toe-1.5;
      const tx=paw+off*1.035, tz=25.96-.22*off*off;
      g.loft(tx,tz,[[0,.49,1.83],[.28,.51,1.94],[.78,.515,1.97],
        [1.23,.51,1.86],[1.62,.483,1.67,-.06],[1.95,.46,1.46,-.14],
        [2.16,.41,1.19,-.32],[2.32,.31,.95,-.62],[2.39,.17,.61,-.85]],stone,24,.73);
      // 趾端的浅弧刻痕顺着圆弧收进石面。
      g.cord([[-.36,.56,1.71],[-.23,.87,1.898],[0,.98,1.944],
        [.23,.87,1.898],[.36,.56,1.71]].map(([u,h,d])=>[tx+u,h,tz+d]),.031,shade,12);
    }
    for(let i=0;i<5;i++) {
      for(let d=6.2-(i%2)*0.72;d<24.8;) {
        const length=1.1+rng()*1.24;
        g.box(.32,.382,length-.038,side*(6.35-i*.055+rng()*.045),i*.407,d+length/2,
          stone.clone().lerp(shade,rng()*.41));
        d+=length;
      }
    }
    // 肩和胸
    g.loft(side*3.48,4.7,[[1.3,2.71,5.48],[3.1,2.62,5.27],[4.8,2.57,4.85],
      [6.4,2.37,4.27],[7.55,1.87,3.49],[8.37,1.17,2.6],[8.68,0.46,1.9]],stone,28);
  }
  g.cord([[-6.51,1.34,-12],[-7.16,1.42,-18],[-6.41,1.4,-23],
    [-4.1,1.24,-26.2],[0,1.16,-26.92],[3.1,1.44,-26.55]],0.43,shade);
  // 颈部被风沙侵蚀，头巾向两耳张开，向后收成束。
  g.loft(0,5.55,[[5.3,4.8,4.48],[7.24,4.38,4.26],[8.3,3.72,3.68],
    [8.73,3.42,3.38],[9.3,3.37,3.17],[10.3,3.65,3.16],
    [11.15,4.05,3.24],[12.18,4.28,3.33],[13.42,4.47,3.4],
    [14.13,3.71,3.13,0.25],[14.78,2.7,2.86,0.47],[15.18,1.79,2.07,0.62]],stone,36,0.78);
  // 面部用同一张曲面雕出下颌、颧骨、眼窝与唇峰，正面朝 +Z。
  const ochre=col(0xd8b17e), patina=col(0xb48a60), cut=col(0x78523b);
  function profile(rows,h) {
    let i=1;
    while(i<rows.length-1 && h>rows[i][0]) i++;
    const a=rows[i-1], b=rows[i], t=clamp((h-a[0])/(b[0]-a[0]),0,1);
    return a.map((v,j)=>lerp(v,b[j],t));
  }
  const jaw=[[9.25,.55,9.22],[9.39,1.02,9.91],[9.58,1.34,10.21],
    [9.84,1.57,10.3],[10.18,1.76,10.18],[10.68,1.95,10.2],[11.32,2.14,10.13],
    [11.78,2.22,10.09],[12.35,2.17,10.14],[12.96,2.13,10.08],[13.55,2.07,9.95]];
  const bell=t=>Math.exp(-t*t);
  const lipLine=u=>10.55+.054*(u/.91)**2-.025*bell((u-.28)/.19);
  function face(x,h) {
    const [,w,front]=profile(jaw,h), u=Math.abs(x);
    const curve=Math.sqrt(Math.max(0,1-(x/w)**2));
    const socket=bell((u-.91)/.68)*bell((h-12.03)/.34);
    const cheek=bell((u-1.19)/.67)*bell((h-11.51)/.43);
    const brow=bell((u-.89)/.84)*bell((h-12.46-.09*bell((u-.9)/.52))/.19);
    const mouth=lipLine(u);
    const lips=bell((h-mouth-.105)/.115)*(.2+.06*bell((u-.26)/.14))+
      .26*bell((h-mouth+.11)/.13)-.07*bell((h-mouth)/.04);
    const depth=.19*cheek-.205*socket+.17*brow+.16*bell(u/.34)*bell((h-12.15)/.5)
      +lips*bell((u/.84)**2)+.07*bell(u/.78)*bell((h-10.75)/.47);
    return 8.12+(front-8.12+depth)*curve**.65;
  }
  let last;
  for(let j=0;j<=80;j++) {
    const h=9.25+j*4.3/80, [,w]=profile(jaw,h);
    const row=[];
    for(let i=0;i<=64;i++) {
      const x=w*Math.sin(Math.PI*(i/64-.5));
      row.push([x,h,face(x,h)]);
      if(last && i) {
        const u=Math.abs(x), shadow=bell((u-.92)/.78)*bell((h-12.04)/.39);
        const tint=sun.clone().lerp(shade,.58*shadow+.47*bell((h-10.55)/.23)*bell(u/.89));
        panel(g,last[i-1],last[i],row[i],row[i-1],tint);
      }
    }
    if(!last) for(let i=1;i<row.length;i++) g.tri([0,h,8],row[i-1],row[i],shade);
    last=row;
  }
  for(const s of [-1,1]) {
    // 头巾从太阳穴展开，顺肩膀收束；压褶与侧边共用截面。
    const folds=[[7.45,2.05,3.68,8.93],[8.23,2.01,3.94,9.44],[9.5,1.8,3.75,9.27],
      [10.7,1.99,3.87,8.96],[11.96,2.33,4.36,8.64],[13.18,2.02,4.59,8.66],
      [13.65,1.77,4.27,8.66],[14.28,1.26,3.42,8.54],[14.78,.74,2.61,8.31]];
    let prev;
    const foldShade=stone.clone().lerp(ochre,.52);
    for(let j=0;j<=60;j++) {
      const [h,a,b,z]=profile(folds,7.45+7.33*j/60), ridge=j%2*.028;
      const row=[];
      for(let i=0;i<=12;i++) {
        const t=i/12;
        row.push([s*lerp(a,b,t),h-.19*t+.08*Math.sin(t*Math.PI),
          z+.17*Math.sin(t*Math.PI)-.48*t*t+ridge+.055*Math.cos(t*12.57)]);
      }
      row.push([s*(b+.08),h-.18,z-1],[s*(b-.16),h,5.63],[s*(a-.5),h,4.6],[s*(a-.38),h,z-.79]);
      if(prev) for(let i=0;i<row.length;i++) {
        const k=(i+1)%row.length;
        panel(g,prev[i],prev[k],row[k],row[i],i<=12 && j%2 ? foldShade : stone);
      }
      if(j===0 || j===60) for(let i=1;i<row.length-1;i++) g.tri(row[0],row[i],row[i+1],stone);
      prev=row;
    }
    g.ball(.52,s*2.36,11.8,8.91,ochre,.85,1.54,.74,3);
    g.ball(.34,s*2.42,11.86,9.21,patina,.72,1.45,.29,2);
    g.cord([[s*2.27,11.28,9.22],[s*2.57,11.57,9.29],[s*2.71,12.1,9.18],
      [s*2.51,12.46,9.13],[s*2.25,12.39,9.21],[s*2.23,12.05,9.27]],.086,sun,18);
    g.cord([[s*2.31,11.62,9.3],[s*2.5,11.97,9.32],[s*2.37,12.13,9.32]],.06,stone);
    // 杏仁形眼睑、眼角和眉弓均贴合颧骨曲率。
    const upper=[],lower=[],arch=[],crease=[];
    let edge;
    for(let j=0;j<=24;j++) {
      const t=j/24, u=.31+1.26*t, x=s*u, wave=Math.sin(Math.PI*t);
      const mid=11.975+.105*t, top=mid+.186*wave, bottom=mid-.14*wave;
      const z=face(x,mid)+.055+.1*wave;
      upper.push([x,top,z]); lower.push([x,bottom,z]);
      crease.push([x,top+.097,z-.009]);
      const ax=s*(.18+1.65*t), ah=12.43+.18*wave-.08*t;
      arch.push([ax,ah,face(ax,ah)+.016]);
      const row=[upper[j],[x,mid,z+.075*wave],lower[j]];
      if(edge) for(let i=0;i<2;i++) panel(g,edge[i],row[i],row[i+1],edge[i+1],stone);
      edge=row;
    }
    g.cord(upper,.047,cut,24);
    g.cord(lower,.036,patina,24);
    g.cord(crease,.049,sun,24);
    g.cord(arch,.071,patina,24);
    g.cord([[s*1.53,12.09,face(1.53,12.09)+.04],[s*1.71,12.12,face(1.71,12.12)],
      [s*1.86,12.16,face(1.86,12.16)]],.035,fissure);
  }
  // 额带环绕额头，中央只保留受损的蛇饰基座。
  g.loft(0,6.76,[[13.36,3.32,3.22],[13.52,3.5,3.19],[13.89,3.24,2.98],
    [14.36,2.91,2.59],[14.82,2.45,2.05],[15.14,1.67,1.51]],stone,48,.82);
  for(let i=0;i<3;i++) {
    const line=[];
    for(let j=-24;j<=24;j++) {
      const t=j/24;
      line.push([4.28*t,13.35+i*.106-.31*t*t,10.05-1.79*t*t-.043*i]);
    }
    g.cord(line,i===1?.078:.046,i===0?patina:stone,48);
  }
  g.loft(0,9.94,[[13.29,.14,.15],[13.54,.23,.24],[13.82,.18,.16,-.18],
    [13.98,.11,.12,-.32,.045]],ochre,12);
  // 保留不对称的断鼻和磨损的唇线。
  g.loft(0,10.08,[[11.05,.26,.15],[11.16,.43,.22,0,-.045],[11.36,.38,.26,.035,.04],
    [11.58,.285,.2,.025,-.04],[11.91,.26,.28,.025],[12.32,.23,.22],[12.53,.19,.12]],ochre,13,.79);
  const seam=[];
  for(let i=-16;i<=16;i++) {
    const x=i*.055,h=lipLine(Math.abs(x));
    seam.push([x,h,face(x,h)+.078*bell(x/.88)]);
  }
  g.cord(seam,.029,cut,32);
  g.loft(0,12.25,[[0,1.17,0.28],[1.96,1.17,0.28],[2.5,0.93,0.28],[2.82,0.53,0.28],[2.94,0.08,0.28]],lip,18,0.32);
  // 梦碑上部的翼日与对称卧狮，下部为分栏浅刻纹。
  g.box(2.48,.17,.73,0,0,12.25,fissure);
  g.box(2.34,.09,.67,0,.17,12.25,shade);
  g.cord([[-1.04,.26,12.498],[-1.04,1.91,12.498],[-.82,2.42,12.503],
    [0,2.824,12.517],[.82,2.42,12.503],[1.04,1.91,12.498],[1.04,.26,12.498]],.042,ochre,42);
  g.ball(.139,0,2.51,12.535,ochre,1,1,.37,2);
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) g.cord([[s*.12,2.57-i*.063,12.537],[s*.37,2.6-i*.08,12.531],
      [s*(.76-i*.066),2.437-i*.062,12.514]],.026,stone,9);
    g.ball(.17,s*.56,1.948,12.532,ochre,1.88,.68,.22);
    g.ball(.135,s*.358,2.119,12.536,stone,.85,1.12,.28);
    g.box(.79,.058,.035,s*.498,1.79,12.538,shade);
    g.box(.13,.055,.04,s*.254,2.114,12.547,ochre);
  }
  for(let i=0;i<9;i++) {
    const h=.34+i*.156;
    g.box(1.974,.014,.024,0,h,12.536,fissure);
    for(let j=0;j<17;j++) {
      const u=(j-8)*.112, c=rng()<.35?shade:fissure;
      if(rng()<.12) continue;
      g.relief(u,h+.037,12.537,.021,.079,c);
      g.relief(u,h+(rng()<.5?.052:.098),12.538,.073,.015,c);
      if(rng()<.5) g.relief(u+.031,h+.044,12.539,.012,.046,c);
    }
  }
  const mesh=g.mesh(nubianMaterial(true));
  mesh.position.set(x,y,z);
  mesh.rotation.y=ry;
  mesh.name='吉萨 · 狮身人面像';
  mesh.scale.setScalar(SPHINX.scale);
  scene.add(mesh);
  // 简化碰撞体藏在雕像内，爪间可以步行。
  b.flight.at(x,y,z,ry,SPHINX.scale).box(10,15.2,11,0,0,5,stone);
  b.flight.box(13,7.6,33,0,0,-8.2,stone);
  b=b.collision.at(x,y,z,ry,SPHINX.scale);
  b.box(10.7,4,33,0,0,-8.2,stone);
  for(const side of [-1,1]) b.box(4.3,1.55,22,side*4.08,0,16,stone);
  b.box(2,1.7,0.4,0,0,12.25,lip);
}

function camel(b, x, y, z, ry) {
  const C = col(0xc9a06a), CD = col(0xa9814f);
  b.at(x, y, z, ry);
  b.box(1.5, 1.6, 4.2, 0, 2.6, 0, C);
  b.ball(1.0, 0, 4.4, -0.4, CD, 0.9, 1, 1, 0);
  b.box(0.7, 2.6, 0.8, 0, 3.4, 2.2, C);
  b.box(0.8, 0.8, 1.7, 0, 5.6, 2.9, C);
  for (const [lx, lz] of [[-0.5, 1.5], [0.5, 1.5], [-0.5, -1.5], [0.5, -1.5]]) b.box(0.4, 2.6, 0.4, lx, 0, lz, CD);
}

// 枣椰的叶轴沿抛物线展开，两列羽片分别向外下垂。
function datePalmGeometry() {
  const g=new GeoBuilder();
  for(let j=0;j<24;j++) {
    const r=.51-.005*j;
    g.cyl(r+.04,r-.06,.35,0,j/3,0,col([0x91623b,0x795135,0x946d45][j%3]),9);
  }
  for(let j=0;j<21;j++) {
    const a=j*2.4,level=j%3,L=5.4-.75*level;
    const point=(u,v=0,drop=0)=>{
      const r=L*u;
      return [Math.cos(a)*r-Math.sin(a)*v,7.86+u*(3.6+level*1.85)-5.48*u*u-drop,Math.sin(a)*r+Math.cos(a)*v];
    };
    const leaf=col([0x35643a,0x548035,0x82a344][level]);
    for(let k=0;k<12;k++) {
      const u=k/12, w=.17+.69*Math.sin(Math.PI*u);
      const root=point(u),next=point(u+1/12);
      for(const side of [-1,1]) {
        const edge=point(u+.105,side*w,.42*w);
        g.tri(root,next,edge,leaf);
        g.tri(next,point(u+.164,side*w*.83,.61*w),edge,leaf);
      }
    }
  }
  for(let j=0;j<5;j++) {
    const a=j*1.257,x=.82*Math.cos(a),z=.82*Math.sin(a);
    beam(g,[0,7.9,0],[x,7.42,z],.075,P.wood);
    for(let k=0;k<11;k++) g.ball(.13,x+.17*Math.sin(k*2.4),7.44-.069*k,z+.17*Math.cos(k*2.4),
      col(k%2?0xc66724:0xe6a038),1,1.45,1,0);
  }
  return g.geometry();
}

// 吉萨台地上的浅泉。水色、滩地、植被和涉水边界共用同一条岸线。
function buildGizaOasis(b,scene,ox,y,oz) {
  const rng=mulberry32(7189), n=144, tau=2*Math.PI;
  const radius=a=>21+3.2*Math.cos(2*a+.38)+2.7*Math.sin(3*a-.8)+1.2*Math.cos(5*a)+.63*Math.sin(9*a);
  const point=(a,dr=0)=>[(radius(a)+dr)*Math.cos(a),(radius(a)+dr)*Math.sin(a)];
  const wet=new GeoBuilder(), land=new GeoBuilder();
  const edge=Array.from({length:n},(_,i)=>{
    const a=i*tau/n, r=radius(a), spread=6+2*Math.sin(5*a)+rng()*2;
    const p=(dist,h)=>[dist*Math.cos(a),h,dist*Math.sin(a)];
    return [p(0,.16),p(.53*r,.16),p(r-2.8,.16),p(r,.16),p(r+.86,.19),
      p(r+spread*.53,.14),p(r+spread,.082),p(r+spread+2+rng()*2,-.04)];
  });
  const colors=[0x086079,0x087f87,0x27b7ae,0x9bdbba,0xa68f56,0x819947,0xb4ae5f,0xe4bf82].map(col);
  for(let i=0;i<n;i++) {
    const a=edge[i],c=edge[(i+1)%n];
    for(let j=0;j<7;j++) {
      const batch=j<3?wet:land;
      const vertex=(p,k)=>{
        const tint=j<3?1:.88+.2*rng();
        const color=colors[k];
        batch.p.push(...p);
        batch.c.push(color.r*tint,color.g*tint,color.b*tint);
      };
      if(j) {vertex(a[j],j);vertex(c[j],j);vertex(c[j+1],j+1);}
      vertex(a[j],j);vertex(c[j+1],j+1);vertex(a[j+1],j+1);
    }
  }
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:65,specular:0x95d3db});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.oasisTime=WIND.time;
    shader.vertexShader='varying vec2 springXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n springXZ=position.xz;');
    shader.fragmentShader='varying vec2 springXZ; uniform float oasisTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float t=oasisTime;
      vec2 p=springXZ;
      p.x+=.32*sin(p.y*1.7+t)+.25*sin(p.x*.75-t);
      p.y+=.34*sin(p.x*1.8+.56*t)+.23*cos(p.y*1.95-.43*t);
      float a=sin(dot(p,vec2(1.35,4.3))-1.6*t);
      float b=sin(dot(p,vec2(-2.1,6.2))+1.25*t+.7*sin(2.*p.x));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.048*a,0.,.055*b));
      diffuseColor.rgb*=1.+.065*(a+b);
      diffuseColor.rgb+=vec3(.11,.18,.17)*smoothstep(1.65,2.38,a+b+.52*sin(3.25*p.x+1.7*p.y+t));
    `);
  };
  for(const [batch,material,name] of [[wet,mat,'泉水'],[land,MAT,'浅滩']]) {
    const mesh=batch.mesh(material,false);
    mesh.position.set(ox,y,oz);
    mesh.name='吉萨绿洲 · '+name;
    scene.add(mesh);
  }
  b.ponds.push({x:ox,z:oz,r:32,radiusAt:radius});
  b.at(ox,y,oz);
  const d=b.detail();
  const rocks=[0xba895c,0xd2a16d,0x99704c,0xe4bc80].map(col);
  const grass=[], reeds=[];
  // 保留南岸入口和西侧取水处。
  for(const [center,count] of [[.13,5],[.89,3],[2.61,4],[3.56,6],[4.36,3],[5.71,5]]) {
    for(let i=0;i<count;i++) {
      const a=center+(i-count/2)*.139,[x,z]=point(a,3+rng()*3+5*(i%2));
      b.plant('datePalm',ox+x,y,oz+z,.83+rng()*.96,rng()*tau);
    }
  }
  for(let i=0;i<90;i++) {
    const a=i*tau/90;
    if(Math.sin(a)>.78 || Math.cos(a)<-.975) {
      for(let k=0;k<8;k++) {
        const [x,z]=point(a+rng()*.12,1+rng()*6);
        grass.push({x:ox+x,y:y+.07,z:oz+z,s:.35+rng()*.46,ry:rng()*tau,tint:.82+rng()*.3});
      }
      continue;
    }
    const density=.5+.5*Math.cos(8*a+.8);
    for(let k=0;k<8+15*density;k++) {
      const reed=k<5 && density>.56;
      const [x,z]=point(a+rng()*.11,reed?rng()*1.45-.92:1+rng()*(3+density*4));
      (reed?reeds:grass).push({x:ox+x,y:y+.1,z:oz+z,s:.58+rng()*.72,ry:rng()*tau,tint:.72+rng()*.49});
    }
    if(density<.45) {
      for(let j=0;j<6;j++) {
        const [x,z]=point(a+rng()*.1,rng()*3-.5);
        const r=.14+rng()**3*1.07;
        d.ball(r,x,.12,z,rocks[j%4],1.24,.4+rng()*.47,.87,0);
      }
    }
    if(density>.86) {
      const [x,z]=point(a,-1.3-rng()*2.7);
      for(let k=0;k<5;k++) {
        const u=x+rng()*2,v=z+rng()*2;
        d.cyl(.2+rng()*.29,.23,.044,u,.17,v,col(k%2?0x457f44:0x6d9c42),10);
        if(k) continue;
        d.cyl(.03,.04,.27,u,.18,v,P.leafL,6);
        for(let j=0;j<9;j++) {
          const t=j*tau/9;
          d.ball(.12,u+.16*Math.cos(t),.44+.05*(j%2),v+.16*Math.sin(t),col(j%2?0xe5dfff:0x9ca8fc),1,1.55,1,0);
        }
        d.ball(.105,u,.57,v,P.gold,1,1,1,0);
      }
    }
  }
  for(const stand of [grass,reeds]) {
    const g=new GeoBuilder(), tall=stand===reeds;
    for(let i=0;i<11;i++) {
      const a=i*2.4,h=(tall?1.34:.58)*(.56+rng()*.65),c=Math.cos(a),s=Math.sin(a);
      const leaf=col((tall?[0x557336,0x88a63b,0xb5bd54]:[0x7c982d,0xb3ac47,0x59792a])[i%3]);
      g.tri([.17*c-.09*s,0,.17*s+.09*c],[.17*c+.09*s,0,.17*s-.09*c],[.54*c,h,.54*s],leaf);
    }
    if(tall) {
      g.cyl(.029,.045,1.55,0,0,0,col(0x809239),5);
      g.cyl(.055,.068,.39,0,1.48,0,col(0x86522f),6);
    }
    const material=windBend(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),true);
    scatter(scene,g.geometry(),material,stand,[]);
  }
  // 北岸歇脚棚，屋顶独立于通行碰撞，四根立柱落地。
  b.at(ox+9,y,oz-25,-.32);
  const roof=b.overhead(),camp=b.detail();
  for(const x of [-5,5]) for(const z of [-3,3]) {
    b.cyl(.15,.19,5.87,x,0,z,P.wood,8);
    for(const h of [1,4.86,5.08]) camp.cyl(.19,.19,.12,x,h,z,P.woodL,8);
  }
  for(const z of [-3,3]) roof.box(10.7,.22,.22,0,5.22,z,P.wood);
  for(let j=0;j<17;j++) {
    const x=(j-8)*.66,cloth=col([0xb54626,0xf1cc87,0x963822,0x753221][j%4]);
    const p=(side,z)=>[x+side*.33,5.15+.065*z*z-.38*(1-(x/5.6)**2),z];
    for(let z=-4;z<4;z++) panel(roof,p(-1,z),p(1,z),p(1,z+1),p(-1,z+1),cloth);
    for(const z of [-4,4]) roof.tri(p(-1,z),p(1,z),[x,p(1,z)[1]-.64,z],cloth);
  }
  camp.box(7,.06,4,0,.01,0,col(0x9b3924));
  for(const x of [-3,-2.72,2.72,3]) camp.box(.12,.02,4,x,.072,0,col(0xf7c268));
  for(let i=0;i<5;i++) {
    const x=3.8+rng()*1.3,z=1.8-i*.85,r=.38+rng()*.18,clay=col(i%2?0xb35c31:0xd68648);
    camp.ball(r,x,r,z,clay,1,1.23,1);
    camp.cyl(r*.43,r*.64,r*.62,x,r*1.91,z,clay);
    camp.cyl(r*.6,r*.6,.12,x,r*2.5,z,P.woodL);
    camp.cyl(r*.42,r*.42,.02,x,r*2.5+.12,z,P.dark);
  }
}

function buildDesert(b,s,scene) {
  const rng=mulberry32(3141), y=s.h;
  const stone=col(0xdbb87c), ash=col(0xb68c5f);
  b.pyramids=GIZA;
  GIZA.forEach((p,i)=>pyramid(b,p,y,i,scene));
  sphinx(b,SPHINX.x,y,SPHINX.z,Math.PI/2,scene);
  // 狮身像围场与通向第二金字塔的石道。
  b.at(SPHINX.x,y,SPHINX.z,0,SPHINX.scale);
  for (const sign of [-1,1]) {
    for (let j=0;j<8;j++) {
      const h=.68+rng()*.8;
      if(sign===1 && (j===3 || j===4)) continue; // 南侧道路接入围场的开口
      b.box(7.9,h,2,-27+8*j,0,sign*15,stone);
    }
  }
  const a=GIZA[1], endX=SPHINX.x-31*SPHINX.scale, startX=a.x+a.base/2;
  const dx=endX-startX,dz=SPHINX.z-a.z;
  b.at(startX+dx/2,y,a.z+dz/2,Math.atan2(dx,dz));
  b.box(9,0.28,Math.hypot(dx,dz),0,0,0,stone);
  for (const side of [-1,1]) b.box(0.63,0.45,Math.hypot(dx,dz),side*4.4,0,0,ash);
  // 石砌墓群沿胡夫塔东面排列。
  for (let i=0;i<3;i++) for (let j=0;j<5;j++) {
    b.at(GIZA[0].x+GIZA[0].base/2+12+i*15,y,GIZA[0].z+12+j*23);
    b.add(frustumGeo(13,18,11,16,3+rng()*2),stone);
    b.box(2.4,2.6,0.55,0,0,8.87,ash);
  }
  buildGizaOasis(b,scene,s.x+110,y,s.z-190);
  for (const [cx,cz] of [[55,160],[67,156],[79,152],[91,148]]) camel(b,s.x+cx,y,s.z+cz,1.9);
  for (const [tx,tz,c] of [[130,103,0xd94f3d],[145,93,0x3f73bd],[153,110,0xf28c3e]]) {
    b.at(s.x+tx,y,s.z+tz);
    b.cone(6,5.4,0,0,0,col(c),8);
    b.box(2,2.6,0.4,0,0,5.2,P.dark);
  }
}

// ---------- 火山岛上的海岛村落：椰子树、小木屋、码头、礁石 ----------
function buildIsland(b) {
  const V = VOLCANO, rng = mulberry32(808);
  for (let i = 0; i < 24; i++) {                                       // 椰子树
    const a = rng() * 6.283, r = V.r + (12 + rng() * 80)*WORLD_SCALE;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > 2.5 && h < 14) palmTree(b, x, h - 0.3, z, rng() * 6.283, 7 + rng() * 3.5);
  }
  for (let i = 0; i < 6; i++) {                                        // 小木屋
    const a = 2.2 + i * 0.28, r = V.r + (50 + (i % 2) * 14)*WORLD_SCALE;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > 2.5) house(b, x, z, 7 + rng() * 2, 6.5 + rng() * 2, 4.2 + rng() * 1.2, 3 + rng() * 1.2, P.wallWood, [P.roofRed, P.roofTeal, P.roofBrown][i % 3], a + Math.PI);
  }
  // 码头：朝主岛方向伸进海里
  const d0 = Math.atan2(-V.x, -V.z), dx = Math.sin(d0), dz = Math.cos(d0);
  let t = V.r;
  while (getHeight(V.x + dx * t, V.z + dz * t) > 0.6 && t < V.isle + 80) t += 2;
  b.at(V.x + dx * t, 0, V.z + dz * t, d0);
  b.box(5, 0.5, 40, 0, 1.6, 14, P.wood);
  for (let k = 0; k < 4; k++) for (const sx of [-2.2, 2.2]) b.cyl(0.35, 0.35, 8, sx, -6, -2 + k * 11, P.woodD, 6);
  for (let i = 0; i < 14; i++) {                                       // 岸边礁石
    const a = rng() * 6.283, r = V.isle * 0.78 + rng() * 30;
    const x = V.x + Math.sin(a) * r, z = V.z + Math.cos(a) * r, h = getHeight(x, z);
    if (h > -1 && h < 4) { b.at(x, h - 0.5, z, 0); b.ball(2 + rng() * 2.5, 0, 0.8, 0, P.stoneD, 1.3, 0.8, 1.1, 0); }
  }
}

// ---------- 火山岛：熔岩湖 + 可喷发的熔岩弹与烟柱 ----------
function buildVolcano(b, scene) {
  const V = VOLCANO, cx = V.x, cz = V.z, cy = V.floor + 10;
  const rng = mulberry32(4242);
  b.at(0, 0, 0, 0);
  for (let i = 0; i < 18; i++) {                                       // 火山口沿的岩石
    const a = (i / 18) * 6.283 + rng() * 0.2, r = V.cr + 6 + rng() * 10, rr = 5 + rng() * 5;
    const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    b.ball(rr, x, getHeight(x, z) + rr * 0.2, z, i % 2 ? col(0x4a4244) : col(0x383236), 1.2, 0.9, 1.2, 0);
  }
  // 熔岩湖（自发光，喷发时会变大变亮）
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(38, 20).rotateX(-Math.PI / 2), poolMat);
  pool.position.set(cx, cy, cz);
  scene.add(pool);

  const NL = 90, NS = 70;
  const lava = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xff4a00, emissiveIntensity: 0.55, flatShading: true }), NL);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.88, depthWrite: false }), NS);
  lava.frustumCulled = smoke.frustumCulled = false;
  const d = new THREE.Object3D(), c = new THREE.Color();
  const LP = [], SP = [];
  for (let i = 0; i < NL; i++) {
    LP.push({ x: 0, y: -500, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size: 1 });
    lava.setColorAt(i, c.setHSL(0.02 + rng() * 0.08, 1, 0.48 + rng() * 0.2));
  }
  for (let i = 0; i < NS; i++) {
    SP.push({ x: 0, y: -500, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1 });
    smoke.setColorAt(i, c.setScalar(0.7));
  }
  scene.add(lava, smoke);

  let phase = 'idle', timer = 0, cool = 25, accL = 0, accS = 0, li = 0, si = 0;
  const DUR = 11;          // 一次喷发持续多久
  const INTERVAL = 45;     // 每隔多少秒自动喷发一次
  function spawnLava(k) {
    const p = LP[li]; li = (li + 1) % NL;
    const a = rng() * 6.283, r = rng() * 16, sp = (10 + rng() * 40) * k;
    p.x = cx + Math.sin(a) * r; p.z = cz + Math.cos(a) * r; p.y = cy + 1;
    p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; p.vy = (95 + rng() * 95) * (0.4 + 0.6 * k);
    p.life = 7; p.size = 2.2 + rng() * 3;
  }
  function spawnSmoke(k) {
    const p = SP[si], idx = si; si = (si + 1) % NS;
    const a = rng() * 6.283, r = rng() * (k ? 26 : 12), sp = k ? 8 + rng() * 16 : 2 + rng() * 3;
    p.x = cx + Math.sin(a) * r; p.z = cz + Math.cos(a) * r; p.y = cy + 3;
    p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; p.vy = k ? 42 + rng() * 34 : 13 + rng() * 8;
    p.max = p.life = k ? 7 + rng() * 3 : 6 + rng() * 3;
    p.size = k ? 13 + rng() * 12 : 5 + rng() * 5;
    smoke.setColorAt(idx, k ? c.setScalar(0.16 + rng() * 0.16) : c.setScalar(0.62 + rng() * 0.2));
    smoke.instanceColor.needsUpdate = true;
  }

  return {
    // 按键触发；返回给界面显示的提示
    trigger() {
      if (phase === 'erupt') return '火山正在喷发';
      phase = 'erupt'; timer = DUR; cool = INTERVAL;
      return '火山喷发了！';
    },
    // 每隔 INTERVAL 秒自动喷发一次；返回提示文字（没有则为空）
    update(t, dt) {
      let ev = '';
      if (phase === 'idle') {
        cool -= dt;
        if (cool <= 0) { phase = 'erupt'; timer = DUR; cool = INTERVAL; ev = '火山喷发了！'; }
      } else {
        timer -= dt;
        if (timer <= 0) { phase = 'idle'; ev = '火山渐渐平静下来'; }
      }
      const hot = phase === 'erupt';
      const k = hot ? clamp(Math.min((DUR - timer) / 1.5, timer / 1.5), 0, 1) : 0;
      accL += dt * 30 * k;
      while (accL >= 1) { accL -= 1; spawnLava(k); }
      accS += dt * (hot ? 3 + 8 * k : 1.5);
      while (accS >= 1) { accS -= 1; spawnSmoke(hot ? 1 : 0); }
      for (let i = 0; i < NL; i++) {
        const p = LP[i];
        if (p.life > 0) {
          p.life -= dt; p.vy -= 70 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.vy < 0 && p.y < getHeight(p.x, p.z)) p.life = 0;
        }
        d.position.set(p.x, p.y, p.z);
        d.scale.setScalar(p.life > 0 ? p.size : 0);
        d.updateMatrix();
        lava.setMatrixAt(i, d.matrix);
      }
      lava.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NS; i++) {
        const p = SP[i];
        let sc = 0;
        if (p.life > 0) {
          p.life -= dt;
          const age = 1 - p.life / p.max;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.vx *= 1 - dt * 0.25; p.vz *= 1 - dt * 0.25;
          sc = p.size * (0.35 + 0.95 * age) * (age > 0.72 ? (1 - age) / 0.28 : 1);
        }
        d.position.set(p.x, p.y, p.z);
        d.scale.setScalar(sc);
        d.updateMatrix();
        smoke.setMatrixAt(i, d.matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;
      pool.scale.setScalar(1 + 0.06 * Math.sin(t * 2.6) + 0.3 * k);
      poolMat.color.setHSL(0.05 + 0.03 * k, 1, 0.5 + 0.12 * k);
      return ev;
    },
  };
}

// ---------- 镜湖上的游船：绕湖巡航 ----------
function buildLakeBoat(scene) {
  const b = new GeoBuilder().at(0, 0, 0);
  const HULL = col(0xfdfbf6), TRIM = col(0xe0452c), CABIN = col(0xfff3d6), WIN = col(0x7fc8ee);
  b.box(7.4, 2.8, 24, 0, -0.9, 0, HULL);                                         // 船身
  b.add(new THREE.ConeGeometry(5.25, 7, 4).rotateY(Math.PI / 4), HULL, b.xf(0, 0.3, 15.5, 0, Math.PI / 2, 0, 1, 1, 0.5));   // 船头
  b.box(7.8, 0.5, 24.4, 0, 1.9, 0, TRIM);                                        // 船舷
  b.box(5.6, 3.6, 15, 0, 2.4, -1.5, CABIN);                                      // 客舱
  for (let k = -2; k <= 2; k++) for (const sx of [-1, 1]) b.box(0.3, 1.7, 2.1, sx * 2.85, 3.3, -1.5 + k * 2.8, WIN);
  b.box(4.6, 1.7, 0.3, 0, 3.3, 6.05, WIN);
  b.box(6.6, 0.5, 16.4, 0, 6.0, -1.5, P.roofTeal);                               // 舱顶
  b.cyl(1.0, 1.15, 3.8, 0, 6.5, -4, TRIM, 8);                                    // 烟囱
  b.cyl(1.2, 1.2, 0.6, 0, 9.7, -4, P.dark, 8);
  b.cyl(0.14, 0.14, 5, 0, 6.5, 3, P.dark, 6);                                    // 桅杆
  b.tri([0, 11.4, 3], [0, 9.4, 3], [3.2, 10.4, 3], col(0xffc93c));
  b.box(1.4, 0.9, 1.4, 0, 2.4, 11.5, P.woodL);
  const mesh = b.mesh(MAT);
  scene.add(mesh);
  const l = LAKES[0], R = 96;
  return {
    update(t) {
      const a = t * 0.075 + 1.2;
      mesh.position.set(l.x + Math.sin(a) * R, l.level + 0.35 + Math.sin(t * 1.3) * 0.22, l.z + Math.cos(a) * R);   // 漂在镜湖自己的湖面上
      mesh.rotation.set(Math.sin(t * 1.1) * 0.03, a + Math.PI / 2, Math.sin(t * 0.9) * 0.05, 'YXZ');
    },
  };
}
