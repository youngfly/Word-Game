/* 云端漫游 v1.0 · 住宅、旗帜、行道树、路灯、长椅与通用四棱台 */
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
