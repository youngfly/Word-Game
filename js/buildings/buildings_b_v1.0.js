/* 云端漫游 v1.0 · 建筑群（下）：农场、风车、港口、沙滩、灯塔、机场、海上帆船 */
'use strict';

// 帆船：船身 + 桅杆 + 两面三角帆，船头朝局部 +Z
function sailboat(b, x, z, ry, hull, sail) {
  b.at(x, 0, z, ry);
  b.box(3.6, 2.0, 10, 0, -0.7, 0, hull);
  b.add(new THREE.ConeGeometry(2.55, 4, 4).rotateY(Math.PI / 4), hull, b.xf(0, 0.2, 7, 0, Math.PI / 2, 0, 1, 1, 0.5));
  b.box(3.0, 0.5, 9, 0, 1.3, 0, P.woodL);
  b.cyl(0.22, 0.22, 13, 0, 1.3, 0.8, P.woodD, 6);
  b.tri([0, 2.6, 0.4], [0, 13.6, 0.4], [0, 2.6, -5.2], sail);
  b.tri([0, 2.4, 1.4], [0, 11.5, 1.2], [0, 2.4, 5.6], P.wallWhite);
  b.tri([0, 14.3, 0.8], [0, 15.3, 0.8], [0, 14.8, -1.6], P.roofRed);
}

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
  house(b, s.x - 8, s.z + 14, 12, 10, 7.5, 5.5, P.wallWhite, P.roofRed, 0.4);   // 农舍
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

// ---------- 风车（返回需要旋转的叶片） ----------
function buildWindmills(b, s, scene) {
  const list = [];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4, x = s.x + Math.sin(a) * 30, z = s.z + Math.cos(a) * 30;
    b.at(x, s.h - 0.3, z, a);                                      // 正面朝外
    b.cyl(2.4, 4.2, 17, 0, 0, 0, P.wallWhite, 10);
    b.cyl(3.5, 3.5, 0.5, 0, 9, 0, P.woodD, 10);
    b.cone(3.3, 4.5, 0, 17, 0, P.roofBrown, 10);
    b.box(1.6, 3, 0.4, 0, 0, 4.1, P.woodD); b.glowBox(1.2, 1.4, 0.4, 0, 11, 2.9, P.glass);
    b.cyl(4.2,4.42,1.35,0,0,0,P.stoneD,10);
    b.cyl(3.24,3.24,0.46,0,16.6,0,P.woodD,10);
    for (let k = 0; k < 10; k++) {
      const f = b.detail(0,0,0,k*Math.PI/5);
      f.box(0.14,1.33,0.14,0,9.5,3.46,P.woodD);
      beam(f,[0,10.8,3.46],[2.03,10.8,2.8],0.14,P.woodD);
      if (k%2) casement(f,0,5.1,3.62,0.94,1.6,P.wood);
    }
    const blades = new GeoBuilder().at(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const r = k * Math.PI / 2, bx = -6.2 * Math.sin(r), by = 6.2 * Math.cos(r);
      blades.add(new THREE.BoxGeometry(1.85,8.4,0.09),P.wallCream,
        blades.xf(-7.4*Math.sin(r)+0.8*Math.cos(r),7.4*Math.cos(r)+0.8*Math.sin(r),0,0,0,r));
      for (let i = 3; i <= 11; i++) {
        blades.add(new THREE.BoxGeometry(2.23,0.12,0.22),P.woodD,
          blades.xf(-i*Math.sin(r)+0.8*Math.cos(r),i*Math.cos(r)+0.8*Math.sin(r),0,0,0,r));
      }
      blades.add(new THREE.BoxGeometry(0.3, 11, 0.3), P.wood, blades.xf(bx, by, 0.05, 0, 0, r));
    }
    blades.add(new THREE.CylinderGeometry(0.9, 0.9, 1.4, 8), P.woodD, blades.xf(0, 0, 0, 0, Math.PI / 2));
    const m = blades.mesh(MAT);
    m.position.set(x + Math.sin(a) * 4.4, s.h + 15.5, z + Math.cos(a) * 4.4);
    m.rotation.y = a;
    scene.add(m);
    list.push(m);
  }
  return list;
}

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
    for (let k = 0; k < 5; k++) for (const sx of [-3, 3]) b.cyl(0.45, 0.45, 9, px + sx, -6, 76 + k * 15, P.woodD, 6);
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

// ---------- 沙滩 ----------
function beachShells(b,world,occupied) {
  const rng=mulberry32(70731), tau=2*Math.PI;
  const shells=[0xffb18d,0xf5dac1,0xe99787,0xe6b4b8,0xffedcb].map(col);
  const rocks=[0x908781,0xc39872,0xa9aca5,0x717979].map(col);
  const ivory=col(0xfff1d6), coral=col(0xe86539), amber=col(0xffae4b);
  const pick=list=>list[Math.floor(rng()*list.length)];
  function fan(g) {
    const c=pick(shells), rim=c.clone().lerp(ivory,.64);
    let prev;
    for(let j=0;j<=20;j++) {
      const a=(j-10)*.115, rib=j%2, ca=Math.cos(a), sa=Math.sin(a);
      const point=(r,y)=>[r*sa,y,r*ca-.22];
      const row=[point(.11,.036),point(.37,.11+rib*.033),point(.54+rib*.02,.056),point(.61+rib*.02,-.015)];
      if(j===0 || j===20) for(let k=0;k<3;k++) g.tri([0,-.01,-.22],row[k],row[k+1],c);
      if(prev) {
        g.tri([0,0,-.22],prev[0],row[0],rim);
        for(let k=0;k<3;k++) panel(g,prev[k],prev[k+1],row[k+1],row[k],k===2?rim:c);
      }
      prev=row;
    }
    g.ball(.105,0,.014,-.2,c,1.8,.47,.75,0);
  }
  function spiral(g) {
    const c=pick(shells);
    g.ball(.32,0,.018,0,c,1,.73,.88,1);
    const line=[];
    for(let i=0;i<=28;i++) {
      const t=i/28, a=t*tau*2.1, r=.305*(1-t);
      line.push(new THREE.Vector3(r*Math.cos(a),.086+.18*Math.sqrt(t),r*.88*Math.sin(a)));
    }
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),28,.032,4,false),ivory);
    g.ball(.14,.24,.068,-.06,ivory,1,.85,1.34,1);
    g.ball(.105,.26,.079,-.13,col(0x995a44),1,.91,1,0);
  }
  function star(g) {
    const c=rng()<.65?coral:amber;
    const p=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
    for(let i=0;i<5;i++) {
      const a=i*tau/5, l=.46+.1*rng();
      const left=p(a-tau/10,.18,.005), right=p(a+tau/10,.18,.005);
      const mid=p(a,.26,.091), tip=p(a+.06,l,.008), center=[0,.14,0];
      for(const edge of [left,right]) g.tri(edge,center,mid,c).tri(edge,mid,tip,c);
      g.ball(.028,...mid,ivory,1,1,1,0);
    }
  }
  // 从海面向陆地找潮线，再往沙滩内侧散布小簇。细节网格不参与碰撞。
  const points=[];
  for(let i=0;i<130;i++) {
    const u=rng()*296-148;
    let v=218;
    while(v>0 && getHeight(...world(u,v))<.65) v-=3;
    v-=rng()<.62?rng()*32:rng()*v;
    const count=2+Math.floor(rng()*5);
    for(let j=0;j<count;j++) {
      const a=rng()*tau, r=rng()*3.5;
      const lx=u+Math.cos(a)*r,lz=v+Math.sin(a)*r;
      if(lz<0 || (lz>127 && Math.abs(lx-30)<5)) continue;
      if(occupied.some(([x,z,,clearance])=>Math.hypot(x-lx,z-lz)<clearance)) continue;
      if(points.some(([x,z])=>(x-lx)**2+(z-lz)**2<1.1)) continue;
      const [x,z]=world(lx,lz), y=getHeight(x,z);
      if(y<waterLevelAt(x,z)+.45 || y>3.2 || getSlope(x,z)>.23) continue;
      points.push([lx,lz]);
      const g=b.at(x,y,z,rng()*tau,.57+rng()*.57).detail(), start=g.p.length;
      const kind=rng();
      if(kind<.43) fan(g);
      else if(kind<.61) spiral(g);
      else if(kind<.76) star(g);
      else g.ball(.16,0,.012,0,pick(rocks),1.52,.64,1,0);
      // 贴合潮间带的斜坡，避免壳边悬空或埋入沙地。
      for(let k=start;k<g.p.length;k+=3) g.p[k+1]+=getHeight(g.p[k],g.p[k+2])-y;
    }
  }
}

function buildBeach(b, s) {
  const rng = mulberry32(707);
  const occupied=[];
  const sin = Math.sin(s.ang), cos = Math.cos(s.ang);
  const W = (lx, lz) => [s.x + lx * cos + lz * sin, s.z - lx * sin + lz * cos];   // 局部坐标 → 世界坐标（局部 +Z 朝海）
  for (let i = 0; i < 18; i++) {                                    // 遮阳伞与躺椅
    const lx = (rng() * 2 - 1) * 115, lz = 10 + rng() * 120;
    if (Math.hypot(lx, lz) > 135) continue;
    const [x, z] = W(lx, lz), y = getHeight(x, z);
    if (y < 1.0) continue;
    occupied.push([lx,lz,8,4]);
    b.at(x, y, z, rng() * 6.283);
    b.cyl(0.13, 0.13, 3.6, 0, 0, 0, P.white, 6);
    b.cone(2.8, 1.2, 0, 3.3, 0, BRIGHT[i % BRIGHT.length], 8);
    b.box(1.2, 0.35, 3, 2.2, 0.1, 0, P.wallWhite);
  }
  for (let i = 0; i < 6; i++) {                                     // 彩色小屋
    const [x, z] = W(-100 + i * 40, -70 + (i % 2) * 14);
    occupied.push([-100+i*40,-70+(i%2)*14,12,6]);
    house(b, x, z, 8, 7, 5, 3.6, BRIGHT[(i * 2 + 1) % BRIGHT.length], P.wallWhite, s.ang + (rng() - 0.5) * 0.3);
  }
  // 小屋背后与两侧沙地形成椰林，保留中央看海视野和上栈桥的通路。
  let planted=0;
  for(let i=0;i<800 && planted<68;i++) {
    const lx=(rng()*2-1)*134, lz=rng()*228-124;
    if(Math.hypot(lx,lz)>138 || Math.abs(lx)<12 || (lz>0 && Math.abs(lx)<45)) continue;
    if(occupied.some(([u,v,r])=>(lx-u)**2+(lz-v)**2<r*r)) continue;
    const [x,z]=W(lx,lz), h=getHeight(x,z);
    if(h<waterLevelAt(x,z)+1.1 || getSlope(x,z)>.26 || nearRoad(x,z,12)) continue;
    palmTree(b,x,h-.3,z,rng()*Math.PI*2,6.8+rng()*4.7);
    occupied.push([lx,lz,10,1.4]);
    planted++;
  }
  beachShells(b,W,occupied);
  b.at(s.x, 0, s.z, s.ang);                                         // 伸向海里的栈桥
  b.deck(7,124,30,2.8,198);
  b.box(7, 0.6, 124, 30, 2.2, 198, P.wood);
  for (let k = 0; k < 9; k++) for (const sx of [-3, 3]) b.cyl(0.45, 0.45, 12, 30 + sx, -9, 144 + k * 14, P.woodD, 6);
}

// ---------- 灯塔 ----------
function buildLighthouse(b, s) {
  b.at(s.x, s.h - 0.5, s.z, s.ang);
  b.cyl(8, 9, 2, 0, 0, 0, P.stoneD, 12);
  const bands = 5, th = 6.5;
  let y = 2;
  for (let i = 0; i < bands; i++) {                                 // 红白相间的塔身
    b.cyl(lerp(5.6, 3.8, (i + 1) / bands), lerp(5.6, 3.8, i / bands), th, 0, y, 0, i % 2 ? P.roofRed : P.white, 12);
    y += th;
  }
  b.cyl(5.0, 5.0, 0.8, 0, y, 0, P.dark, 12);                        // 瞭望台
  b.cyl(2.8, 2.8, 4.2, 0, y + 0.8, 0, P.lamp, 10);                  // 灯室
  GLOW.at(s.x, s.h - 0.5, s.z, 0).cyl(3.0, 3.0, 4.4, 0, y + 0.7, 0, P.white, 10);   // 夜里灯室发亮
  for (let i = 0; i < 16; i++) {
    const a = i*Math.PI/8;
    b.cyl(0.09, 0.09, 1.35, 4.7*Math.sin(a), y+0.8, 4.7*Math.cos(a), P.dark, 5);
    if (i%2 === 0) b.cyl(0.14, 0.14, 4.2, 3.08*Math.sin(a), y+0.8, 3.08*Math.cos(a), P.dark, 6);
  }
  b.add(new THREE.TorusGeometry(4.7, 0.11, 5, 16), P.dark, b.xf(0, y+2.15, 0, 0, Math.PI/2));
  b.cone(3.8, 4, 0, y + 5, 0, P.roofRed, 10);
  b.ball(0.6, 0, y + 9.2, 0, P.gold);
  for (let i = 0; i < 5; i++) {
    const face = b.detail(0,0,0,i*1.57);
    archedWindow(face,0,3.35+i*6.5,5.52-i*0.36,1.31,2.9,P.stoneD,P.run);
  }
  const hx = s.x + Math.cos(s.ang) * 15, hz = s.z - Math.sin(s.ang) * 15;   // 守塔人小屋
  b.at(hx, getHeight(hx, hz) - 0.4, hz, s.ang + 0.3);
  b.box(9, 6, 7, 0, 0, 0, P.wallWhite); b.gable(10.2, 4, 8.2, 0, 6, 0, P.roofRed);
  for (const s of [-1,1]) casement(b.detail(0,0,0,s*Math.PI/2),0,2.08,4.5,2.4,2.26,P.roofTeal);
  b.box(0.94,5,1.12,2.2,5.4,-1.44,P.stoneD);
  b.box(1.5, 2.6, 0.3, -2, 0, 3.6, P.woodD); b.box(1.4, 1.4, 0.3, 2, 2.6, 3.6, P.glass);
}

// ---------- 机场 ----------
function buildRunway(b, s) {
  b.at(s.x, s.h, s.z, 0);
  b.box(26, 0.5, 210, 0, -0.1, 0, P.run);                           // 跑道
  for (let z = -90; z <= 90; z += 20) b.box(1.6, 0.56, 9, 0, -0.1, z, P.line);
  for (const x of [-9, -5, 5, 9]) for (const z of [-98, 98]) b.box(2, 0.56, 8, x, -0.1, z, P.line);
  // 停机坪与跑道边灯
  b.cyl(10, 10, 0.26, 40, -0.16, 60, P.run, 48);
  b.add(new THREE.RingGeometry(8, 8.55, 48), P.gold, b.xf(40, 0.13, 60, 0, -Math.PI/2));
  b.box(5, 0.04, 1.15, 40, 0.1, 60, P.line);
  for (const sign of [-1, 1]) {
    b.box(1.15, 0.04, 8, 40+sign*2.8, 0.1, 60, P.line);
    b.box(0.32, 0.05, 206, sign*11.85, 0.4, 0, P.line);
    for (let z = -100; z <= 100; z += 10) {
      b.cyl(0.29, 0.46, 0.35, sign*13.6, -0.05, z, P.run, 8);
      b.glowBox(0.44, 0.23, 0.44, sign*13.6, 0.3, z, Math.abs(z) === 100 ? P.roofRed : P.glass);
    }
  }
  b.at(s.x - 34, s.h - 0.3, s.z + 40, Math.PI / 2);                 // 机库（门朝跑道）
  // 低矢高拱形钢屋架，两端封板沿拱线裁切。
  const steel = col(0x354960), clad = col(0xbcc7cd), glass = col(0x345871);
  b.box(26,10,20,0,0,0,clad);
  const vault = (i,z) => [13.35*Math.cos(i*Math.PI/20),10+5.4*Math.sin(i*Math.PI/20),z];
  for (let i = 0; i < 20; i++) {
    panel(b,vault(i,-10.55),vault(i,10.55),vault(i+1,10.55),vault(i+1,-10.55),
      i%4 ? steel : col(0x43576b));
    for (const s of [-1,1]) b.tri([0,10,s*10],vault(i,s*10),vault(i+1,s*10),clad);
    for (const z of [-10.55,-5,0,5,10.55]) beam(b.detail(),vault(i,z),vault(i+1,z),0.22,steel,0.27);
  }
  for (const s of [-1,1]) {
    const side = b.detail(0,0,0,s*Math.PI/2);
    side.box(20.3,1.55,0.36,0,0,13,steel);
    for (let i = -2; i <= 2; i++) {
      side.box(0.23,10,0.4,i*4.95,0,13,steel);
      if (i < 2) casement(side,i*4.95+2.45,5.28,13,4.2,2.3,steel,3);
    }
    const face = b.detail(0,0,0,s>0 ? 0 : Math.PI);
    for (let i = -2; i <= 2; i++) casement(face,i*3.55,10.45,10,3.01,1.71,steel,2);
    for (const x of [-12.72,-8.47,8.47,12.72]) face.box(0.32,10,0.44,x,0,10,steel);
  }
  b.box(2,3.66,0.25,-10.45,0,10.14,steel);
  b.glowBox(1.45,1.14,0.23,-10.45,2,10.27,glass);
  b.box(1.44,1.44,0.19,10.56,5.16,10.12,steel);
  b.box(0.27,1.02,0.17,10.56,5.36,10.24,P.white);
  b.box(16, 8, 0.4, 0, 0, 10.1, P.dark);
  for (let i = -3; i <= 3; i++) {
    b.box(2.19, 7.7, 0.18, i*2.26, 0.15, 10.36, P.roofGray);
    b.glowBox(1.84, 1.38, 0.18, i*2.26, 5.25, 10.5, P.glass);
  }
  b.box(26.3, 0.45, 20.5, 0, 8.32, 0, P.roofOrange);
  b.box(18.5, 0.28, 1.6, 0, 8.01, 10.65, P.run);
  b.at(s.x-34,s.h-0.3,s.z-20);
  b.box(8,16,8,0,0,0,P.wallWhite);
  b.add(frustumGeo(8.2,8.2,12,12,2.25),steel,b.xf(0,13.64,0));
  b.box(12.5,0.52,12.5,0,15.68,0,steel);
  b.add(frustumGeo(9,9,11,11,4.3),glass,b.xf(0,16.2,0));
  b.box(12.2,0.72,12.2,0,20.5,0,P.roofRed);
  b.box(7.6,1.4,7.6,0,21.2,0,clad);
  b.cyl(0.22,0.4,3,0,22.56,0,steel,8);
  b.box(4.4,0.8,0.9,0,25.56,0,P.wallWhite);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,0,i*Math.PI/2);
    for (let k = -3; k <= 3; k++) {
      beam(f,[k*1.5,16.19,4.55],[k*1.84,20.52,5.55],0.16,steel);
      f.box(0.1,1.23,0.1,k*2,16.19,6,steel);
    }
    f.box(12.17,0.12,0.13,0,17.39,6,steel);
    f.box(1.84,3.65,0.21,0,0,4.14,steel);
    for (let level = 0; level < 3; level++) casement(f,0,4.87+level*4,4,1.82,1.49,steel);
  }
  for (let i = 0; i < 3; i++) {
    b.box(8.15, 0.28, 8.15, 0, 4+i*4, 0, P.roofRed);
  }
  b.cyl(0.085,0.14,6,2,22.6,2,steel,6); b.ball(0.29,2,28.66,2,P.roofRed);
  b.at(s.x + 22, s.h - 0.3, s.z + 60, 0);                           // 风向袋
  b.cyl(0.2, 0.2, 8, 0, 0, 0, P.white, 6);
  b.add(new THREE.ConeGeometry(0.9, 4, 8), P.roofOrange, b.xf(0, 7.6, 2, 0, Math.PI / 2));
}

// ---------- 海上巡游的帆船 ----------
function buildBoats(scene) {
  const hulls = [P.wallWhite, P.roofRed, P.wallYellow, P.wallBlue];
  const boats = [];
  for (let i = 0; i < 4; i++) {
    const b = new GeoBuilder();
    sailboat(b, 0, 0, 0, hulls[i], BRIGHT[(i * 2) % BRIGHT.length]);
    const mesh = b.mesh(MAT);
    scene.add(mesh);
    boats.push({ mesh, r: 2840 + i * 55, a: i * 1.7 + 0.4, w: 0.007 - i * 0.0008, phase: i * 2.1 });
  }
  return {
    update(t) {
      for (const o of boats) {
        const a = o.a + t * o.w;
        o.mesh.position.set(Math.sin(a) * o.r, Math.sin(t * 1.3 + o.phase) * 0.3, Math.cos(a) * o.r);
        o.mesh.rotation.set(Math.sin(t * 1.1 + o.phase) * 0.04, a + Math.PI / 2, Math.sin(t * 0.9 + o.phase) * 0.06, 'YXZ');
      }
    },
  };
}
