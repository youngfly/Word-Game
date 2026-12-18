/* 云端漫游 v1.0 · 建筑群（上）：城堡、小镇、村庄、湖畔小屋、寺庙 */
'use strict';

function flag(b, x, y, z, color) {
  b.cyl(0.2, 0.2, 7, x, y, z, P.dark, 6);
  b.tri([x, y + 7, z], [x, y + 5.1, z], [x + 3.6, y + 6.05, z], color);
}

// 住宅按层高排窗。木屋与海滩小屋带前廊，城镇沿街住宅有腰线和窗板。
function house(b, x, z, w, d, h, rh, wall, roof, ry) {
  const rng = mulberry32(Math.floor(x*137) ^ Math.floor(z*7919));
  const timber = wall === P.wallWood, coastal = w <= 8.1;
  const floors = h >= 7.2 ? (h > 10.5 ? 3 : 2) : 1;
  const storey = Math.min(5.5, Math.max(4.35, h/floors));
  const top = 0.72+floors*storey, front = d/2;
  const plaster = wall.clone().lerp(col(0xd3c1a0), timber ? 0.05 : 0.32);
  const tiles = roof.clone().lerp(col(0x5a4037), coastal ? 0.08 : 0.35);
  const slate = tiles.clone().multiplyScalar(0.65);
  const trim = timber ? P.woodD : col(0xeee6d3);
  const paint = [col(0x305950), col(0x6b3932), col(0x30485c)][Math.floor(rng()*3)];
  b.at(x, getHeight(x,z)-0.45, z, ry);
  b.box(w+0.55, 1.55, d+0.55, 0,-0.7,0, P.stoneD);
  b.box(w, top-0.76, d, 0,0.76,0, plaster);
  for (let i = 1; i < floors; i++) b.box(w+0.24,0.2,d+0.24,0,0.72+i*storey,0,trim);
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    b.box(0.38,top-0.78,0.38,sx*(w/2-0.1),0.78,sz*(front-0.1),trim);
  }

  // 山墙与斜屋面分开，保留悬挑檐口。部分住宅使用四坡屋面。
  const hip = !timber && !coastal && rng() < 0.35;
  const peak = rh*0.81;
  if (hip) {
    b.add(frustumGeo(w+1.6,d+1.6,w*0.44,0.45,peak),tiles,b.xf(0,top,0));
    b.box(w*0.44+0.42,0.26,0.51,0,top+peak-0.09,0,slate);
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      beam(b,[sx*(w/2+0.8),top,sz*(front+0.8)],[sx*w*0.22,top+peak,sz*0.225],0.24,slate);
    }
  } else {
    b.gable(w,peak,d,0,top,0,plaster);
    const slope = Math.atan2(peak,w/2), reach = w/2+0.86;
    const drop = reach*Math.tan(slope);
    for (const sign of [-1,1]) {
      b.add(new THREE.BoxGeometry(reach/Math.cos(slope),0.34,d+1.65),tiles,
        b.xf(sign*reach/2,top+peak-drop/2,0,0,0,-sign*slope));
      b.box(0.26,0.3,d+1.75,sign*reach,top+peak-drop-0.2,0,slate);
      for (const sz of [-1,1]) {
        beam(b,[0,top+peak,sz*(front+0.84)],[sign*reach,top+peak-drop,sz*(front+0.84)],0.19,trim,0.44);
      }
    }
    b.box(0.48,0.32,d+1.9,0,top+peak-0.04,0,slate);
    casement(b.detail(),0,top+0.35,front,1.15,peak*0.34,trim,1,false);
  }
  b.box(w+0.65,0.28,d+0.6,0,top-0.25,0,trim);
  if (!coastal && rng() < 0.78) {
    const cx = w*0.23, cz = -d*0.21, chimney = top+peak+0.42;
    b.box(1.04,peak+0.42,1.18,cx,top,cz,col(0x95573f));
    b.box(1.36,0.27,1.48,cx,chimney,cz,P.stoneD);
    b.cyl(0.31,0.36,0.58,cx,chimney+0.25,cz,P.woodD,8);
  }

  const f = b.detail();
  f.box(2.07,3.36,0.22,0,0.72,front+0.08,trim);
  f.box(1.68,3.16,0.18,0,0.72,front+0.18,paint);
  f.box(1.2,0.86,0.08,0,2.6,front+0.28,col(0x476073));
  f.box(0.09,0.91,0.09,0,2.58,front+0.31,trim);
  f.ball(0.105,0.59,2.02,front+0.36,P.gold,1,1,1,0);
  b.box(2.8,0.36,1.52,0,0.21,front+0.76,P.stoneD);
  b.box(2.5,0.23,1.06,0,0.56,front+0.53,P.stoneL);
  const porch = timber || coastal;
  if (porch) {
    b.box(w*0.91,0.33,2.24,0,0.43,front+1.1,P.wood);
    for (const s of [-1,1]) b.box(0.23,3.56,0.23,s*w*0.4,0.76,front+1.93,trim);
  }
  const span = porch ? w*0.98 : 3.28;
  b.add(new THREE.BoxGeometry(span,0.21,porch ? 2.65 : 1.36),tiles,
    b.xf(0,4.36,front+(porch ? 1.2 : 0.62),0,0.23));

  const hasBalcony = floors > 1 && rng() < 0.6;
  for (let side = 0; side < 4; side++) {
    const face = b.detail(0,0,0,side*Math.PI/2);
    const width = side%2 ? d : w, depth = (side%2 ? w : d)/2;
    const count = width >= 10.5 || (!side && hasBalcony) ? 3 : 2;
    for (let i = 0; i < floors; i++) {
      const base = 0.72+i*storey;
      for (let k = 0; k < count; k++) {
        if (!i && !side && count === 3 && k === 1) continue;
        const u = (k/(count-1)-0.5)*width*0.62;
        const ww = Math.min(1.95, width*0.174), wh = storey*0.46;
        const balconyDoor = hasBalcony && !side && i === 1 && k === 1;
        casement(face,u,base+(balconyDoor ? 0.84 : 1.05),depth,ww,balconyDoor ? 2.95 : wh,trim,1,rng()<0.69);
        if (!side && width > 9) for (const s of [-1,1]) {
          face.box(0.47,wh+0.08,0.11,u+s*(ww/2+0.38),base+1.02,depth+0.1,paint);
        }
      }
    }
    if (timber) for (let i = 1; i < 9; i++) {
      face.box(width,0.043,0.045,0,0.8+i*(top-0.8)/9,depth,P.woodD);
    }
  }
  if (!porch && rng() < 0.54) {
    const face = b.detail();
    for (const sign of [-1,1]) {
      const u = sign*w*0.31;
      face.box(2.19,0.32,0.48,u,1.36,front+0.35,P.wood);
      face.box(2.04,0.24,0.47,u,1.66,front+0.36,P.pine);
      for (let i = -2; i <= 2; i++) {
        face.ball(0.21,u+i*0.39,1.95,front+0.38,i%2 ? P.wallWhite : P.roofRed,1,0.92,1,0);
      }
    }
  }
  if (hasBalcony) {
    const balcony = b.detail(), y = storey+1.26;
    for (const s of [-1,1]) beam(balcony,[s*1.68,y-0.94,front],[s*1.68,y,front+1.35],0.19,paint);
    balcony.box(4.5,0.3,1.66,0,y,front+0.78,P.stoneL);
    for (let i = -5; i <= 5; i++) balcony.box(0.07,1.25,0.07,i*0.42,y+0.3,front+1.52,paint);
    balcony.box(4.38,0.13,0.13,0,y+1.51,front+1.52,paint);
    for (const s of [-1,1]) balcony.box(0.1,0.13,1.56,s*2.1,y+1.51,front+0.76,paint);
  }
}

function roundTree(b, x, y, z, s, leaf) {
  b.plant(leaf.r>leaf.g ? 'maple':'round',x,y-0.3,z,s,x+z);
}

// 路灯（夜里会亮）
function streetLamp(b, x, y, z) {
  b.at(x, y - 0.2, z, 0);
  b.cyl(0.24, 0.32, 0.5, 0, 0, 0, P.dark, 6);
  b.cyl(0.12, 0.14, 5.2, 0, 0.5, 0, P.dark, 6);
  b.box(0.95, 0.2, 0.95, 0, 5.7, 0, P.dark);
  b.glowBox(0.8, 0.9, 0.8, 0, 5.9, 0, P.lamp);
  b.cone(0.8, 0.5, 0, 6.8, 0, P.dark, 4, Math.PI / 4);
}

function bench(b, x, y, z, ry) {
  b.at(x, y - 0.1, z, ry);
  b.box(2.6, 0.2, 0.8, 0, 0.7, 0, P.woodL);
  b.box(2.6, 0.9, 0.15, 0, 0.9, -0.4, P.woodL);
  for (const sx of [-1, 1]) b.box(0.2, 0.7, 0.7, sx * 1.1, 0, 0, P.dark);
}

// ---------- 城堡（新天鹅堡风格：白色城墙、蓝色尖顶、高塔与陡坡屋顶） ----------
function buildCastle(b, s) {
  const y = s.h - 0.3, fy = y + 1.6;
  const WALL = col(0xf3eee3), WALL_D = col(0xd9d2c2), ROOF = col(0x3c5a86), ROOF_D = col(0x2f4a73);
  const BRICK = col(0xb9553f), WIN = col(0x34425a), ROCK = col(0x9b958c), ROCK_D = col(0x7f7a73), FLAG = col(0x5fa8e8);
  const rng = mulberry32(909);

  // 岩石基座：城堡坐落在山脊的岩台上
  b.at(s.x, y, s.z, 0);
  b.add(new THREE.CylinderGeometry(88, 94, 1.6, 12), ROCK, b.xf(0, 0.8, 0, 0, 0, 0, 0.62, 1, 1));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.3, rx = 58 + rng() * 26, rz = 84 + rng() * 22, r = 5 + rng() * 7;
    const rockX = Math.sin(a)*rx, rockZ = Math.cos(a)*rz;
    b.ball(r, rockZ > 0 && Math.abs(rockX) < 18 ? rockX+26 : rockX, r * 0.2, rockZ, i % 2 ? ROCK : ROCK_D, 1.2, 0.8 + rng() * 0.5, 1.2, 0);
  }

  // 红色门楼（阶梯形山墙）与两侧角楼
  b.at(s.x, fy, s.z + 62, 0);
  b.box(24, 17, 16, 0, 0, 0, BRICK);
  [26, 21, 16, 11, 6].forEach((w, i) => b.box(w, 3, 16.6, 0, 17 + i * 3, 0, BRICK));
  b.box(7.5, 10, 0.8, 0, 0, 8.2, P.dark);
  b.box(9.5, 1.2, 1.0, 0, 10, 8.2, WALL);
  for (const x of [-6, 6]) b.box(1.6, 3.2, 0.5, x, 11.5, 8.2, WIN);
  for (const sx of [-1, 1]) {
    b.cyl(2.6, 2.8, 26, sx * 12.5, 0, 7, WALL, 10);
    b.cone(3.5, 9, sx * 12.5, 26, 7, ROOF, 10);
  }

  const gate = b.detail();
  for (const s of [-1,1]) {
    for (let i = 0; i < 7; i++) {
      gate.box(i%2 ? 1.35 : 1.84,1.97,0.6,s*10.72,0.4+i*2.24,8.1,WALL_D);
    }
    archedWindow(gate,s*7.42,3.62,8.08,2.15,4.48,WALL_D,WIN);
    for (let k = 0; k < 3; k++) {
      gate.box(1.42,0.49,0.7,s*5,1.5+k*2.41,8.21,WALL_D);
    }
  }
  archedWindow(gate,0,0,8.66,7.5,11.6,WALL,P.woodD);
  for (let k = -3; k <= 3; k++) gate.box(0.13,8,0.16,k,0,8.89,P.black);
  for (const yy of [2,6]) gate.box(7.5,0.26,0.2,0,yy,8.95,P.black);
  for (let i = 0; i < 5; i++) {
    gate.box(26.5-i*5,0.31,17,0,19.83+i*3,0,WALL_D);
    if (i < 3) archedWindow(gate,0,17.3+i*3,8.36,1.42,2.35,WALL,WIN);
  }

  for (const s of [-1,1]) {
    const side = b.detail(0,0,0,s*Math.PI/2);
    for (const y of [5,12]) for (const x of [-3,1]) archedWindow(side,x,y,12.05,1.96,4.2,WALL,WIN);
  }
  // 最高的圆塔（门楼东侧）与贴身的楼梯小塔
  b.at(s.x + 26, fy, s.z + 40, 0);
  b.cyl(5.6, 6.6, 60, 0, 0, 0, WALL, 14);
  b.cyl(7.2, 6.0, 3.4, 0, 60, 0, WALL_D, 14);
  b.cyl(4.8, 4.8, 8, 0, 63.4, 0, WALL, 12);
  b.cone(6.4, 17, 0, 71.4, 0, ROOF, 12);
  flag(b, 0, 88, 0, FLAG);
  b.cyl(2.1, 2.1, 50, 6.4, 0, 1.5, WALL, 10);
  b.cone(2.8, 8, 6.4, 50, 1.5, ROOF_D, 10);
  for (let yy = 9; yy <= 51; yy += 9) {
    const r = lerp(6.6, 5.6, yy / 60) + 0.05;
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + yy * 0.07; b.box(1.3, 3.2, 0.6, Math.sin(a) * r, yy, Math.cos(a) * r, WIN, a); }
  }

  for (let k = 0; k < 12; k++) {
    const a = k*Math.PI/6;
    const face = b.detail(0,0,0,a);
    archedWindow(face,0,64.4,4.87,1.44,5.6,WALL_D,WIN);
    face.box(0.64,2.4,1.14,0,59,6.12,WALL_D);
  }
  for (const yy of [5,29,56]) {
    const radius = 6.93-yy/60;
    b.cyl(radius,radius,0.56,0,yy,0,WALL_D,14);
  }

  // 主楼（长条形大厅、陡坡屋顶、阶梯形山墙、两排拱窗）
  b.at(s.x + 2, fy, s.z - 16, 0);
  b.box(27, 2.4, 65, 0, 0, 0, WALL_D);
  b.box(26, 30, 64, 0, 0, 0, WALL);
  b.gable(27.6, 19, 65.4, 0, 30, 0, ROOF);
  for (let i = 0; i < 6; i++) for (const sz of [-1, 1]) b.box(27.6 - i * 4.4, 3.1, 1.4, 0, 30 + i * 3, sz * 32.4, WALL);
  for (const yy of [7.2,15,22.2,29.3]) b.box(26.9,0.42,64.9,0,yy,0,WALL_D);
  for (const s of [-1,1]) {
    const side = b.detail(0,0,0,s*Math.PI/2);
    for (let k = -4; k <= 4; k++) {
      for (const yy of [8.4,16,23]) archedWindow(side,k*6.6,yy,13.05,2.2,5.15,WALL_D,WIN);
      if (k%2 === 0) {
        side.box(3.6,4.8,3.8,k*6.6,30,10.8,WALL);
        side.gable(4.25,3.2,5,k*6.6,34.8,10.5,ROOF_D);
        archedWindow(side,k*6.6,31.4,12.76,1.5,2.65,WALL_D,WIN);
      }
    }
    const end = b.detail(0,0,0,s > 0 ? 0 : Math.PI);
    for (let k = -2; k <= 2; k++) {
      for (const yy of [8.4,16,23]) archedWindow(end,k*4.4,yy,32.05,2.1,5.2,WALL_D,WIN);
      archedWindow(end,k*3.2,31.6,33.14,1.7,3.8,WALL_D,WIN);
    }
    for (let i = 0; i < 6; i++) end.box(28-i*4.4,0.38,1.88,0,32.8+i*3,32.4,WALL_D);
  }
  b.box(3.4, 9, 6.4, 14.6, 16, -20, WALL);                            // 东侧凸窗
  b.cone(4.2, 6, 14.6, 25, -20, ROOF_D, 4, Math.PI / 4);
  for (const [tx, tz, th] of [[13, 32, 38], [13, -32, 42]]) {        // 东南、东北角的小尖塔
    b.cyl(2.4, 2.4, th, tx, 0, tz, WALL, 10);
    b.cyl(3.0, 2.4, 1.6, tx, th, tz, WALL_D, 10);
    b.cone(3.3, 10, tx, th + 1.6, tz, ROOF, 10);
  }
  b.box(21, 22, 24, 0, 0, 44, WALL);                                  // 南侧配楼（屋脊东西走向）
  b.gable(25.4, 12, 22.4, 0, 22, 44, ROOF, Math.PI / 2);
  for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) b.box(0.5, 4, 1.8, sx * 10.6, 9, 44 + k * 7, WIN);
  b.box(10, 15, 40, -18, 0, -2, WALL);                                // 西侧骑士院
  b.gable(11.2, 6.5, 41.2, -18, 15, -2, ROOF_D);
  for (let k = -2; k <= 2; k++) b.box(0.5, 3.4, 1.6, -23.1, 6, -2 + k * 7, WIN);

  const hall = b.detail(0,0,44);
  for (const x of [-6.5,-3.25,0,3.25,6.5]) {
    archedWindow(hall,x,13.74,12.08,1.86,5.84,WALL_D,WIN);
    if (x) archedWindow(hall,x,4.1,12.08,1.7,4.21,WALL_D,WIN);
  }
  hall.box(21.9,0.47,24.88,0,11.74,0,WALL_D);
  hall.box(22.4,0.48,25.28,0,21.63,0,WALL_D);
  // 西北角的方形主塔
  b.at(s.x - 17, fy, s.z - 54, 0);
  b.box(14, 44, 14, 0, 0, 0, WALL);
  b.box(16, 3, 16, 0, 44, 0, WALL_D);
  b.box(11, 6, 11, 0, 47, 0, WALL);
  b.cone(8.6, 18, 0, 53, 0, ROOF, 4, Math.PI / 4);
  flag(b, 0, 70.5, 0, FLAG);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.cyl(1.9, 1.9, 7, sx * 7, 47, sz * 7, WALL, 8);
    b.cone(2.6, 6.5, sx * 7, 54, sz * 7, ROOF_D, 8);
  }
  for (let yy = 8; yy <= 38; yy += 10) for (const [dx, dz, ry] of [[0, 7.1, 0], [7.1, 0, Math.PI / 2], [0, -7.1, Math.PI], [-7.1, 0, -Math.PI / 2]]) b.box(1.5, 3.4, 0.5, dx, yy, dz, WIN, ry);

  // 西南角带八角顶的方塔
  b.at(s.x - 19, fy, s.z + 24, 0);
  b.box(9, 32, 9, 0, 0, 0, WALL);
  b.cyl(5.2, 5.2, 7, 0, 32, 0, WALL, 8);
  b.cone(6, 12, 0, 39, 0, ROOF_D, 8);
  for (let yy = 8; yy <= 26; yy += 9) b.box(1.4, 3.2, 0.5, 0, yy, 4.6, WIN);

  for (let i = 0; i < 4; i++) {
    const side = b.detail(0,0,0,i*Math.PI/2);
    for (const x of [-2.55,2.55]) for (const y of [6,14,23]) archedWindow(side,x,y,4.56,1.44,4.61,WALL_D,WIN);
  }
  // 院墙与水井
  b.at(s.x, fy, s.z, 0);
  b.box(3, 12, 26, 20, 0, 30, WALL);
  b.box(3, 12, 13, 16, 0, 51, WALL, -0.675);
  b.box(3, 12, 27, -15, 0, 41, WALL);
  for (let k = 0; k < 5; k++) { b.box(3.6, 2.2, 2.6, 20, 12, 19 + k * 5.5, WALL_D); b.box(3.6, 2.2, 2.6, -15, 12, 29.5 + k * 5.5, WALL_D); }
  b.cyl(2.6, 2.8, 1.8, -4, 0, 47, WALL_D, 10);
  b.cyl(2.1, 2.1, 0.3, -4, 1.6, 47, P.water, 10);
}

// ---------- 小镇 ----------
function church(b, x, z, ry) {
  b.at(x, getHeight(x, z) - 0.4, z, ry);
  b.box(10, 12, 16, 0, 0, 0, P.wallWhite);
  b.gable(11.2, 6, 17.2, 0, 12, 0, P.roofRed);
  b.box(5.5, 28, 5.5, 0, 0, 9.5, P.wallWhite);
  b.cone(4.6, 9, 0, 28, 9.5, P.roofGray, 4, Math.PI / 4);
  b.box(0.5, 4, 0.5, 0, 36.5, 9.5, P.gold); b.box(2.2, 0.5, 0.5, 0, 38.2, 9.5, P.gold);
  b.box(2.4, 4.5, 0.4, 0, 0, 12.35, P.woodD);
  for (const sx of [-1, 1]) for (const z of [-5, 0, 5]) b.glowBox(0.4, 5, 1.8, sx * 5.1, 3.5, z, P.glass);
  archedWindow(b.detail(),0,0.4,12.62,2.54,5.36,P.stoneD,P.woodD);
  for (const y of [6,15,22,27.5]) b.box(6.13,0.47,6.13,0,y,9.5,P.stoneD);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,9.5,i*Math.PI/2);
    archedWindow(f,0,16.3,2.8,2,4.37,P.stoneD,P.roofBlue);
    for (const x of [-1.06,1.06]) archedWindow(f,x,23,2.8,1.26,3.74,P.stoneD,P.dark);
  }
  for (const s of [-1,1]) {
    const f = b.detail(0,0,0,s*Math.PI/2);
    for (const x of [-5,0,5]) archedWindow(f,x,3.46,5.35,1.98,6.45,P.stoneD,col(0x456281));
    for (const x of [-7.5,-2.5,2.5,7.5]) {
      f.box(0.78,10,0.93,x,0,5.28,P.stone);
      f.box(1,0.34,1.1,x,9.8,5.28,P.stoneD);
    }
  }   // 钟楼正面的小窗
}

function buildTown(b, s) {
  const rng = mulberry32(301);
  const step = 22, n = Math.floor((s.r1 - 10) / step);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  for (let iz = -n; iz <= n; iz++) {
    for (let ix = -n; ix <= n; ix++) {
      const lx = ix * step, lz = iz * step;
      if (Math.hypot(lx, lz) > s.r1 - 12) continue;      // 圆形边界
      if (Math.hypot(lx, lz) < 32) continue;              // 中心广场
      if (ix % 4 === 0 || iz % 4 === 0) continue;          // 街道
      if (ix === -2 && iz === -2) { church(b, s.x + lx, s.z + lz, 0); continue; }
      house(b, s.x + lx + (rng() - 0.5) * 3, s.z + lz + (rng() - 0.5) * 3,
        11 + rng() * 4, 10 + rng() * 3, 7 + rng() * 5, 5 + rng() * 2, pick(WALLS), pick(ROOFS),
        Math.floor(rng() * 4) * Math.PI / 2 + (rng() - 0.5) * 0.16);
    }
  }
  // 中心广场：喷泉、钟楼、集市摊位
  b.at(s.x, s.h, s.z, 0);
  b.cyl(30, 30, 0.5, 0, -0.2, 0, P.pave, 24);
  b.cyl(7, 7.4, 1.4, 0, 0.3, 0, P.stone, 14); b.cyl(6.2, 6.2, 0.3, 0, 1.5, 0, P.water, 14);
  b.cyl(1, 1.3, 4.5, 0, 0.3, 0, P.stoneL, 8); b.cyl(3, 1.2, 1, 0, 4.8, 0, P.stoneL, 10); b.ball(0.9, 0, 6.6, 0, P.gold);
  b.at(s.x + 20, s.h - 0.3, s.z - 20, 0);
  b.box(7, 26, 7, 0, 0, 0, P.wallCream); b.box(8.2, 2.5, 8.2, 0, 26, 0, P.stoneD);
  b.cone(6.2, 9, 0, 28.5, 0, P.roofRed, 4, Math.PI / 4);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    b.add(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 16), P.white, b.xf(Math.sin(a) * 3.6, 20, Math.cos(a) * 3.6, a, Math.PI / 2));
    b.box(0.35, 1.7, 0.35, Math.sin(a) * 3.85, 20, Math.cos(a) * 3.85, P.dark);
  }
  for (const h of [1.6,8.4,16,24.6]) b.box(7.56,0.4,7.56,0,h,0,P.stoneD);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,0,i*Math.PI/2);
    for (const h of [3,10]) archedWindow(f,0,h,3.56,2.2,4.5,P.stoneD,P.woodD);
    f.add(new THREE.TorusGeometry(2.29,0.18,6,24),P.woodD,f.xf(0,20,3.82));
    beam(f,[0,20,3.98],[1.32,20.68,3.98],0.22,P.dark);
    for (let k = 0; k < 12; k++) {
      const a = k*Math.PI/6;
      f.box(0.18,0.2,0.1,1.9*Math.sin(a),19.9+1.9*Math.cos(a),3.9,P.dark);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    b.at(s.x + Math.sin(a) * 25, s.h, s.z + Math.cos(a) * 25, a + Math.PI);
    b.box(3.6, 1.8, 2.4, 0, 0, 0, P.woodL);
    b.box(4.4, 0.4, 3.4, 0, 3, 0, BRIGHT[i % BRIGHT.length]);
    for (const [px, pz] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) b.box(0.25, 3, 0.25, px, 0, pz, P.woodD);
  }
  // 街道两侧：路灯、行道树、长椅、花坛
  const street = [-4, 0, 4].map((k) => k * step);
  for (const c of street) {
    for (let u = -132; u <= 132; u += 44) {
      if (street.includes(u)) continue;                    // 路口不放
      for (const [lx, lz] of [[u, c], [c, u]]) {
        const dd = Math.hypot(lx, lz);
        if (dd > s.r1 - 16 || dd < 40) continue;
        const wx = s.x + lx, wz = s.z + lz, h = getHeight(wx, wz);
        streetLamp(b, wx + 8.5, h, wz + 8.5);
        if (Math.abs(u) % 88 === 0) bench(b, wx - 8.5, h, wz - 8.5, Math.PI / 4);
        else roundTree(b, wx - 9, h, wz - 9, 0.85 + rng() * 0.35, P.leaf, P.leafL);
      }
    }
  }
  // 广场上的雕像与花坛
  b.at(s.x - 21, s.h - 0.3, s.z + 19, 0.6);
  b.box(4, 3, 4, 0, 0, 0, P.stoneD); b.box(3, 0.5, 3, 0, 3, 0, P.stoneL);
  b.box(1.4, 3.4, 1.0, 0, 3.5, 0, P.stoneL); b.ball(0.75, 0, 7.6, 0, P.stoneL); b.box(2.6, 0.5, 0.8, 0, 5.6, 0, P.stoneL);
  for (const [fx, fz] of [[-14, -14], [14, 14], [-14, 14], [14, -14]]) {
    b.at(s.x + fx, s.h - 0.2, s.z + fz, 0);
    b.box(7, 0.5, 3, 0, 0, 0, P.soil);
    for (let k = -2; k <= 2; k++) b.ball(0.55, k * 1.3, 0.75, 0, BRIGHT[(k + 2) % BRIGHT.length], 1, 1, 1, 0);
  }
}

// ---------- 村庄 ----------
function buildVillage(b, s) {
  const rng = mulberry32(402);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const ring = (count, rad) => {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) / count) * Math.PI * 2 + (rng() - 0.5) * 0.12, r = rad + (rng() - 0.5) * 8;
      house(b, s.x + Math.sin(a) * r, s.z + Math.cos(a) * r,
        10 + rng() * 3, 9 + rng() * 2, 6.5 + rng() * 2.5, 4.5 + rng() * 1.5, pick(WALLS), pick(ROOFS), a + Math.PI + (rng() - 0.5) * 0.3);
    }
  };
  ring(7, 34);
  ring(13, 70);
  b.at(s.x, s.h, s.z, 0);   // 中心水井
  b.cyl(2.6, 2.8, 1.8, 0, 0, 0, P.stoneD, 10); b.cyl(2.1, 2.1, 0.3, 0, 1.6, 0, P.water, 10);
  b.box(0.4, 4.5, 0.4, -2.4, 0, 0, P.woodD); b.box(0.4, 4.5, 0.4, 2.4, 0, 0, P.woodD);
  b.gable(6, 1.8, 3, 0, 4.5, 0, P.roofBrown);
  // 菜园（带篱笆）、谷堆、树木、长椅
  for (const [gx, gz, ry] of [[-20, 16, 0.3], [21, -15, -0.4], [-6, -24, 1.2]]) {
    const wx = s.x + gx, wz = s.z + gz;
    b.at(wx, getHeight(wx, wz) - 0.2, wz, ry);
    b.box(12, 0.3, 8, 0, 0, 0, P.soil);
    for (let i = -2; i <= 2; i++) b.box(11, 0.5, 0.9, 0, 0.3, i * 1.5, i % 2 ? col(0x5fae4a) : col(0x7cc45a));
    for (const sx of [-1, 1]) b.box(0.3, 1.2, 9, sx * 6.4, 0, 0, P.woodL);
    for (const sz of [-1, 1]) b.box(13, 1.2, 0.3, 0, 0, sz * 4.4, P.woodL);
  }
  for (const [hx, hz] of [[8, 22], [12, 26], [-30, -8], [36, 8], [-34, 30], [28, -40]]) {
    const wx = s.x + hx, wz = s.z + hz;
    b.at(wx, getHeight(wx, wz) - 0.3, wz, 0);
    b.ball(2.6, 0, 1.9, 0, P.hay, 1, 0.8, 1, 0); b.cone(1.8, 1.6, 0, 3.2, 0, P.hay, 8);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35, rr = i % 2 ? 52 : 86;
    const wx = s.x + Math.sin(a) * rr, wz = s.z + Math.cos(a) * rr;
    if (getHeight(wx, wz) > 3) roundTree(b, wx, getHeight(wx, wz), wz, 0.9 + rng() * 0.5, i % 3 ? P.leaf : col(0xf07a3c), i % 3 ? P.leafL : col(0xffb347));
  }
  for (const [bx, bz, br] of [[-6, 6, 0.8], [6, 6, -0.8]]) bench(b, s.x + bx, s.h, s.z + bz, br);
  // 小礼拜堂
  const cx = s.x + 62, cz = s.z + 68, ch = getHeight(cx, cz);
  if (ch > 3) {
    b.at(cx, ch - 0.3, cz, -0.7);
    b.box(8, 6, 12, 0, 0, 0, P.wallWhite);
    b.gable(9.2, 4, 13.2, 0, 6, 0, P.roofBrown);
    b.box(3, 11, 3, 0, 0, 7, P.wallWhite);
    b.cone(2.7, 4.5, 0, 11, 7, P.roofBrown, 4, Math.PI / 4);
    b.box(1.6, 3, 0.3, 0, 0, 8.55, P.woodD);
    b.glowBox(1.2, 1.6, 0.3, 0, 4.2, 8.55, P.glass);
    for (const sx of [-1, 1]) b.glowBox(0.3, 2.2, 1.4, sx * 4.05, 2.4, -2, P.glass);
  }
}

// ---------- 湖畔小屋 ----------
function buildLakeVillage(b, s) {
  const rng = mulberry32(503);
  const l = LAKES[0];
  const ang = Math.atan2(l.x - s.x, l.z - s.z);          // 朝向湖心的方向
  const dx = Math.sin(ang), dz = Math.cos(ang);
  for (let i = 0; i < 9; i++) {                           // 木屋分布在背湖一侧
    const a = ang + Math.PI + (i - 4) * 0.3 + (rng() - 0.5) * 0.06, r = 34 + (i % 2) * 16 + rng() * 4;
    house(b, s.x + Math.sin(a) * r, s.z + Math.cos(a) * r, 9 + rng() * 2, 8 + rng() * 2, 5.5 + rng() * 1.5, 4.5 + rng() * 1.5,
      P.wallWood, [P.roofGreen, P.roofBrown, P.roofRed][i % 3], a + Math.PI);
  }
  let t = 20;                                            // 找到岸边（湖面有自己的高度，不再是海平面）
  while (getHeight(s.x + dx * t, s.z + dz * t) > l.level + 0.85 && t < 200*WORLD_SCALE) t += 2;
  const px = s.x + dx * t, pz = s.z + dz * t;
  b.at(px, l.level, pz, ang);                           // 栈桥：架在湖面上
  b.deck(4.5,52,0,2.1,12);
  b.box(4.5, 0.5, 52, 0, 1.6, 12, P.wood);
  for (let k = 0; k < 4; k++) for (const sx of [-2, 2]) b.cyl(0.35, 0.35, 8, sx, -6, -3 + k * 12, P.woodD, 6);
  for (const [bx, bz, br] of [[4.6, 30, 0.2], [-4.6, 20, -0.15]]) {   // 小船
    b.at(px + Math.cos(ang) * bx + dx * bz, l.level, pz - Math.sin(ang) * bx + dz * bz, ang + br);
    b.box(2, 0.9, 5.2, 0, -0.25, 0, P.woodL); b.box(1.4, 0.3, 3.6, 0, 0.5, 0, P.woodD);
  }
  // 瞭望塔
  const tx = s.x + dx * 8 + dz * 32, tz = s.z + dz * 8 - dx * 32, th = getHeight(tx, tz);
  b.at(tx, th - 0.3, tz, 0.4);
  for (const [qx, qz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.cyl(0.3, 0.36, 9, qx, 0, qz, P.woodD, 6);
  b.box(6, 0.4, 6, 0, 9, 0, P.woodL);
  for (const sz of [-1, 1]) b.box(6, 1.1, 0.2, 0, 9.4, sz * 2.9, P.woodL);
  for (const sx of [-1, 1]) b.box(0.2, 1.1, 6, sx * 2.9, 9.4, 0, P.woodL);
  for (const [qx, qz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.cyl(0.2, 0.2, 2.8, qx, 9.4, qz, P.woodD, 5);
  b.gable(7.6, 2.4, 7.6, 0, 12.2, 0, P.roofRed);
  // 篝火（夜里会亮）
  const fx = s.x + dx * 6 - dz * 12, fz = s.z + dz * 6 + dx * 12, fh = getHeight(fx, fz);
  b.at(fx, fh - 0.1, fz, 0);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; b.ball(0.8, Math.sin(a) * 2.6, 0.5, Math.cos(a) * 2.6, P.stoneD, 1, 0.8, 1, 0); }
  b.box(2.6, 0.4, 0.5, 0, 0.1, 0, P.woodD, 0.6).box(2.6, 0.4, 0.5, 0, 0.1, 0, P.woodD, -0.6);
  b.cone(0.9, 2.2, 0, 0.4, 0, col(0xff8a1e), 6);
  GLOW.at(fx, fh - 0.1, fz, 0).cone(1.05, 2.5, 0, 0.35, 0, P.white, 6);
  // 晾晒架与木桶
  for (const [rx, rz, ry] of [[-dz * 20 + dx * 4, dx * 20 + dz * 4, 0.5], [dz * 22 + dx * 2, -dx * 22 + dz * 2, -0.3]]) {
    b.at(s.x + rx, getHeight(s.x + rx, s.z + rz) - 0.2, s.z + rz, ry);
    for (const sx of [-1, 1]) b.box(0.25, 2.4, 0.25, sx * 2.6, 0, 0, P.woodD);
    b.box(5.6, 0.15, 0.15, 0, 2.3, 0, P.woodD);
    b.box(4.2, 1.5, 0.1, 0, 0.7, 0, col(0x9adcf5));
    b.cyl(0.7, 0.7, 1.3, 3.6, 0, 0.6, P.woodL, 8);
  }
}

// ---------- 寺庙（多层宝塔） ----------
function buildPagoda(b, s) {
  const y = s.h - 0.5;
  b.at(s.x, y, s.z, 0);
  b.cyl(19, 21, 2, 0, 0, 0, P.stoneL, 12);
  b.cyl(17, 17, 0.5, 0, 2, 0, P.pave, 12);
  b.box(3, 4.5, 0.5, 0, 2.5, 7.6, P.dark);
  let yy = 2.5, size = 15;
  for (let i = 0; i < 4; i++) {
    b.box(size,6.5,size,0,yy,0,col(0x96372a));
    const ledge = size+2.4;
    b.box(ledge,0.44,ledge,0,yy,0,P.woodD);
    for (let j = 0; j < 4; j++) {
      const face = b.detail(0,yy,0,j*Math.PI/2);
      for (const u of [-0.45,-0.15,0.15,0.45]) {
        face.cyl(0.21,0.26,5.8,u*size,0.44,size/2+0.4,P.wallRed,8);
        face.box(1.18,0.48,1.36,u*size,5.45,size/2+0.44,P.woodD);
      }
      for (const u of [-0.3,0,0.3]) {
        if (!i && !j && !u) continue;
        casement(face,u*size,1.7,size/2,size*0.19,2.8,P.woodL,3);
      }
      if (i) {
        face.box(ledge,0.14,0.14,0,1.74,ledge/2,P.wallRed);
        for (let k = 0; k < 10; k++) face.box(0.14,1.35,0.14,ledge*(k/10-0.5),0.42,ledge/2,P.wallRed);
      }
    }
    tiledRoof(b,yy+6.5,size+6,size+6,i===3 ? 0.6 : size*0.86,i===3 ? 0.6 : size*0.86,
      i===3 ? 6.5 : 2.95,col(0x315654),col(0x1c3737),1.32);
    yy += i===3 ? 13 : 9.45;
    size *= 0.81;
  }
  b.cyl(0.17,0.32,5.5,0,yy,0,P.gold,8);
  for (let j = 0; j < 7; j++) b.cyl(1-j*0.1,1.1-j*0.1,0.23,0,yy+0.41+j*0.6,0,P.gold,12);
  b.ball(0.43,0,yy+5.47,0,P.gold);
  // 从园区石路穿过山门，踏步延伸到塔前台基。
  b.decks.push({x:s.x,z:s.z,y:y+2.5,radius:17.2,range:17.2});
  for(let i=0;i<8;i++) {
    const z=23.7-i*.86,top=.5+(i+1)*.25;
    b.box(6.8,top,0.87,0,0,z,P.stoneL);
    b.deck(6.8,.87,0,top,z);
  }
  for(let i=0;i<12;i++) b.box(8,.56,.982,0,0,24.65+i*.99,i%2?P.pave:P.stoneL);
  // 山门
  b.at(s.x, y, s.z + 26, 0);
  b.cyl(0.6, 0.7, 9, -6, 0, 0, P.wallRed, 8); b.cyl(0.6, 0.7, 9, 6, 0, 0, P.wallRed, 8);
  b.box(17, 0.9, 1.2, 0, 8.2, 0, P.wallRed); b.box(14, 0.7, 1, 0, 6.6, 0, P.wallRed); b.box(18, 0.5, 1.6, 0, 9.1, 0, P.dark);
  // 石灯
  tiledRoof(b,9.55,19,5.4,14,0.5,2.4,P.roofTeal,P.woodD,0.72);
  for (const sx of [-10, 10]) {
    b.box(1.2, 0.5, 1.2, sx, 0, -8, P.stoneD); b.box(0.6, 2.2, 0.6, sx, 0.5, -8, P.stoneD);
    b.box(1.4, 1.2, 1.4, sx, 2.7, -8, P.lamp); b.cone(1.2, 0.9, sx, 3.9, -8, P.stoneD, 4, Math.PI / 4);
  }
}
