/* 云端漫游 v1.0 · 山城城堡、城门和塔楼 */
'use strict';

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
