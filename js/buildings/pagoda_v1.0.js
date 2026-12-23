/* 云端漫游 v1.0 · 山寺与多层宝塔 */
'use strict';

// ---------- 寺庙（多层宝塔） ----------
function buildPagoda(b, s) {
  const y = s.h - 0.5;
  b.at(s.x, y, s.z, 0);
  b.cyl(19, 21, 2, 0, 0, 0, P.stoneL, 12);
  b.cyl(17, 17, 0.5, 0, 2, 0, P.pave, 12);
  b.box(3, 4.5, 0.5, 0, 2.5, 7.6, P.dark);
  let size = 15;
  for (let i = 0; i < 4; i++) {
    // 下三层的出檐在层间收分，屋面顶端接住上一层回廊。
    const yy=2.5+i*COURT_FLOOR,rise=i===3?0:1.65,wall=COURT_FLOOR-rise;
    b.box(size,wall,size,0,yy,0,col(0x96372a));
    const ledge = size+2.4;
    b.box(ledge,0.44,ledge,0,yy,0,P.woodD);
    for (let j = 0; j < 4; j++) {
      const face = b.detail(0,yy,0,j*Math.PI/2);
      for (const u of [-0.45,-0.15,0.15,0.45]) {
        face.cyl(0.21,0.26,wall-.44,u*size,0.44,size/2+0.4,P.wallRed,8);
        face.box(1.18,0.48,1.36,u*size,wall-.75,size/2+0.44,P.woodD);
      }
      for (const u of [-0.3,0,0.3]) {
        if (!i && !j && !u) continue;
        casement(face,u*size,1.7,size/2,size*0.19,i===3?3.6:2.8,P.woodL,3);
      }
      if (i) {
        face.box(ledge,0.14,0.14,0,1.74,ledge/2,P.wallRed);
        for (let k = 0; k < 10; k++) face.box(0.14,1.35,0.14,ledge*(k/10-0.5),0.42,ledge/2,P.wallRed);
      }
    }
    tiledRoof(b,yy+wall,size+6,size+6,i===3 ? 0.6 : size*0.86,i===3 ? 0.6 : size*0.86,
      i===3 ? 6.5 : rise,col(0x315654),col(0x1c3737),i===3?1.32:.81,true);
    size *= 0.81;
  }
  const yy=2.5+4*COURT_FLOOR+6.5;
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

  // 山门
  b.at(s.x, y, s.z + 26, 0);
  b.cyl(0.6, 0.7, 9, -6, 0, 0, P.wallRed, 8); b.cyl(0.6, 0.7, 9, 6, 0, 0, P.wallRed, 8);
  b.box(17, 0.9, 1.2, 0, 8.2, 0, P.wallRed); b.box(14, 0.7, 1, 0, 6.6, 0, P.wallRed); b.box(18, 0.5, 1.6, 0, 9.1, 0, P.dark);
  // 石灯
  tiledRoof(b,9.55,19,5.4,14,0.5,2.4,P.roofTeal,P.woodD,0.72,true);
  for (const sx of [-10, 10]) {
    b.box(1.2, 0.5, 1.2, sx, 0, -8, P.stoneD); b.box(0.6, 2.2, 0.6, sx, 0.5, -8, P.stoneD);
    b.box(1.4, 1.2, 1.4, sx, 2.7, -8, P.lamp); b.cone(1.2, 0.9, sx, 3.9, -8, P.stoneD, 4, Math.PI / 4);
  }
}
