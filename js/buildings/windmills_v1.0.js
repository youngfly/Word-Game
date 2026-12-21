/* 云端漫游 v1.0 · 风车与旋转叶片 */
'use strict';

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
