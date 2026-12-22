/* 云端漫游 v1.0 · 海上帆船与镜湖游船 */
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
  const l=LAKES[0];
  let a=1.2,r=172,last;
  return {
    mesh,
    update(t) {
      const dt=last===undefined?0:clamp(t-last,0,.1);
      last=t;
      // 观光船循航线靠近，再以自身动力脱离；入旋时向内偏航、顺流加速。
      const flow=whirlCurrent(r),target=170+64*Math.sin(t*.105);
      const radial=clamp((target-r)*.28,-10,14)-flow.pull;
      const tangent=8+r*flow.spin;
      a+=dt*tangent/r;
      r+=dt*radial;
      const x=l.x+Math.sin(a)*r,z=l.z+Math.cos(a)*r;
      mesh.position.set(x,l.level-whirlDrop(r)+.35+Math.sin(t*1.3)*.22,z);
      mesh.rotation.set(Math.sin(t*1.1)*.03,a+Math.atan2(tangent,radial),Math.sin(t*.9)*.05-flow.spin*.34,'YXZ');
    },
  };
}
