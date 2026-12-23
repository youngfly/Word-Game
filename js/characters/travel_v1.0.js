'use strict';

// 优先选正门方向，留出转身、迈步和追尾相机所需的空地。
function drySpot(walker, x, z, radius = 0, angle = 0, limit = radius + 180) {
  for (let r = radius; r <= limit; r += r < 60 ? 3 : r < 200 ? 8 : 30) {
    const steps = r ? Math.min(96, Math.ceil(2*Math.PI*r/3)) : 1;
    for (let i = 0; i < steps; i++) {
      const a = angle + Math.ceil(i/2)*(i%2 ? 1 : -1)*2*Math.PI/steps;
      const dx = Math.sin(a), dz = Math.cos(a), u = x+r*dx, v = z+r*dz;
      if (!walker.canStand(u,v) || !walker.canStand(u-2*dx,v-2*dz)) continue;
      if (radius && (!walker.canStand(u+5*dx,v+5*dz) || !walker.canStand(u+9*dx,v+9*dz))) continue;
      return {x:u, z:v, yaw:a+Math.PI};
    }
  }
  return null;
}

function buildParachute(parent) {
  const b = new GeoBuilder().at(0,0,0);
  const red=col(0xed4f27), cream=col(0xffedc2), teal=col(0x177b87);
  // 双层冲压翼伞，横向拱起，每个气室前缘鼓起、后缘收窄。
  function skin(i,j,top) {
    const u=i/12-1, v=j/6;
    const cell=Math.sin((i%2)*Math.PI/2);
    return [6.8*u, 10.4-2.8*u*u+Math.sin(v*Math.PI)*0.53+
      (top ? (0.24+0.66*v+cell*0.23) : -cell*0.12), (v-0.5)*(4.9-0.8*u*u)];
  }
  for (let i=0;i<24;i++) {
    const color=[teal,red,red,cream,teal,teal,teal,teal,cream,red,red,teal][i>>1];
    for (let j=0;j<6;j++) {
      for (const top of [true,false]) panel(b,skin(i,j,top),skin(i+1,j,top),skin(i+1,j+1,top),skin(i,j+1,top),color);
      if (!(i%2)) panel(b,skin(i,j,true),skin(i,j+1,true),skin(i,j+1,false),skin(i,j,false),cream);
    }
    panel(b,skin(i,0,true),skin(i+1,0,true),skin(i+1,0,false),skin(i,0,false),color);
  }
  for (let j=0;j<6;j++) panel(b,skin(24,j,true),skin(24,j+1,true),skin(24,j+1,false),skin(24,j,false),teal);
  for (const side of [-1,1]) {
    const hand=[side*0.62,2.8,0.32];
    beam(b,[side*0.33,1.55,0.36],hand,0.09,P.dark);
    for (let k=2;k<=12;k+=2) for (const j of [1,5])
      beam(b,hand,skin(12+side*k,j,false),0.026,cream);
  }
  const mesh=b.mesh(SOFT_MAT);
  // 以双手之间为展开和侧倾的中心，避免开伞时吊带从脚下升起。
  mesh.geometry.translate(0,-2.8,-.32);
  mesh.position.set(0,2.8,.32);
  mesh.visible=false;
  parent.add(mesh);
  return mesh;
}
