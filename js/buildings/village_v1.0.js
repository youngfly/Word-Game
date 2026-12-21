/* 云端漫游 v1.0 · 村庄与湖畔小屋 */
'use strict';

// ---------- 村庄 ----------
function buildVillage(b, s) {
  const rng = mulberry32(402);
  let villa=0;
  const ring = (count, rad) => {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) / count) * Math.PI * 2 + (rng() - 0.5) * 0.12, r = rad + (rng() - 0.5) * 8;
      const w=10+rng()*3,depth=9+rng()*2;
      // 保留旧住宅高度、屋顶和两种配色的随机序列，维持村庄原有布局。
      for(let k=0;k<4;k++) rng();
      const angle=a+Math.PI+(rng()-.5)*.3;
      placeVilla(b,s.x+Math.sin(a)*r,s.z+Math.cos(a)*r,angle,w,depth,(villa++*3+1)%8);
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
  for (let k = 0; k < 4; k++) for (const sx of [-2, 2]) b.pile(.35,sx,2,-3+k*12,P.woodD);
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
