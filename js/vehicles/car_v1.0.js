/* 云端漫游 v1.0 · 地面载具：汽车与摩托车（模型、碰撞网格、驾驶与夜间车灯） */
'use strict';

// 稀疏网格只负责查找附近图元。实际碰撞按圆到三角形投影的距离判断，
// 不扩张整格，也不把车宽重复加到行人和窄道上。
function touchesEdge(x,z,r2,ax,az,bx,bz) {
  const dx=bx-ax, dz=bz-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1),0,1);
  return (x-ax-dx*t)**2+(z-az-dz*t)**2<=r2;
}
function touchesTriangle(x,z,r,p,i) {
  const ax=p[i], az=p[i+2], bx=p[i+3], bz=p[i+5], cx=p[i+6], cz=p[i+8];
  if (x+r<Math.min(ax,bx,cx) || x-r>Math.max(ax,bx,cx) ||
      z+r<Math.min(az,bz,cz) || z-r>Math.max(az,bz,cz)) return false;
  const a=(bx-ax)*(z-az)-(bz-az)*(x-ax);
  const b=(cx-bx)*(z-bz)-(cz-bz)*(x-bx);
  const c=(ax-cx)*(z-cz)-(az-cz)*(x-cx);
  if ((a>=0 && b>=0 && c>=0) || (a<=0 && b<=0 && c<=0)) return true;
  return touchesEdge(x,z,r*r,ax,az,bx,bz) || touchesEdge(x,z,r*r,bx,bz,cx,cz) ||
         touchesEdge(x,z,r*r,cx,cz,ax,az);
}

function buildObstacleGrid(places, trees=[], extras=[]) {
  return finishStages(buildObstacleStages(places,trees,extras));
}

function* buildObstacleStages(places, trees=[], extras=[]) {
  const cells=new Map(), size=5, key=(ix,iz)=>ix+iz*8192;
  const tile=v=>Math.floor(v/size);
  const p=places.p, upper=places.roofPoints||[], discs=trees.concat(extras);
  const bottom=places.bottom||[];
  const pyramids=places.pyramids||[];
  const paving=new Map();
  function insert(x0,z0,x1,z1,id,index=cells) {
    for(let j=tile(z0);j<=tile(z1);j++) for(let i=tile(x0);i<=tile(x1);i++) {
      const k=key(i,j);
      if(!index.has(k)) index.set(k,[]);
      index.get(k).push(id);
    }
  }
  const batchSize=9*Math.max(1,Math.ceil(p.length/36));
  for(const points of [p,upper]) {
    if(points===upper) yield [86,'检查屋顶与飞行通道'];
    for(let i=0;i<points.length;i+=9) {
      if(points===p && i && i%batchSize===0)
        yield [82+i/batchSize,'检查道路与建筑边界（'+(1+i/batchSize)+'/4）'];
      const x=points[i],u=points[i+3],v=points[i+6];
      const z=points[i+2],a=points[i+5],b=points[i+8];
      const x0=Math.min(x,u,v), z0=Math.min(z,a,b), x1=Math.max(x,u,v), z1=Math.max(z,a,b);
      insert(x0,z0,x1,z1,points===p?i:i+p.length);
      // 只收录主体模型中朝上的水平铺面，跳过屋顶层、碰撞代理与零碎装饰。
      if(points===p && i<places.surfaceEnd && p[i+1]===p[i+4] && p[i+1]===p[i+7] &&
         (a-z)*(v-x)-(u-x)*(b-z)>=6) insert(x0,z0,x1,z1,i,paving);
    }
  }
  discs.forEach(({x,z,r},i)=>insert(x-r,z-r,x+r,z+r,-1-i));
  // 返回相交障碍物的最高世界坐标。地面检查只考虑角色高度带，飞行检查包含屋顶。
  function top(x,z,r=0,min=-Infinity,max=Infinity,ignoreTrees=false,checkCeiling=false) {
    let highest=-Infinity;
    if(places.airportFlights && Math.abs(x-SITE.northAirport.x)<250+r && Math.abs(z-SITE.northAirport.z)<750+r)
      highest=places.airportFlights.top(x,z,r,min,max);
    // 直接按方形石层求相交高度，避免把几百层实心底面逐层写入每个网格。
    for(const tower of pyramids) {
      const dx=Math.abs(x-tower.x),dz=Math.abs(z-tower.z),half=tower.base/2;
      if(dx>half+r || dz>half+r || SITE.desert.h>max) continue;
      if(Math.hypot(Math.max(0,dx-half),Math.max(0,dz-half))>r) continue;
      const f=1-Math.max(0,Math.max(dx,dz)-r)/half;
      const layers=Math.min(tower.rows,Math.floor(f*tower.rows)+1);
      const h=SITE.desert.h+layers*tower.height/tower.rows;
      if(h>=min) highest=Math.max(highest,h);
    }
    if(max===Infinity && places.launch) {
      const h=places.launch.top(x,z,r);
      if(h>=min) highest=Math.max(highest,h);
    }
    for(let j=tile(z-r);j<=tile(z+r);j++) for(let k=tile(x-r);k<=tile(x+r);k++) {
      const ids=cells.get(key(k,j));
      if(!ids) continue;
      for(const id of ids) {
        if(id<0) {
          if (ignoreTrees) continue;
          const d=discs[-1-id];
          if ((x-d.x)**2+(z-d.z)**2>(r+d.r)**2) continue;
          const h=d.top??getHeight(d.x,d.z)+12;
          if(h>=min) highest=Math.max(highest,h);
        } else {
          const overhead=id>=p.length;
          if (overhead && max!==Infinity && !checkCeiling) continue;
          const a=overhead?upper:p, i=overhead?id-p.length:id;
          const high=Math.max(a[i+1],a[i+4],a[i+7]);
          if(high<min || high<=highest) continue;
          // 同一封闭图元的顶面与底面共享下限。高架横梁可从下面通过，实心墙内禁止落脚。
          if(max!==Infinity && ((!overhead?bottom[i/9]:undefined)??Math.min(a[i+1],a[i+4],a[i+7]))>max) continue;
          if(touchesTriangle(x,z,r,a,i)) highest=high;
        }
        if(max!==Infinity && highest>=min) return highest;
      }
    }
    return highest;
  }

  // 只在城内高处检查屋面。中心与四角都要有同高支撑，周围须容得下铠甲。
  // 不并入 ground，街道上的行人、汽车和传送仍然使用地面高度。
  function onRoof(x,z,y) {
    const city=SITE.metro;
    if(y<city.h+15 || Math.abs(x-city.x)>CITY_EDGE || Math.abs(z-city.z)>CITY_EDGE) return false;
    const plaza=cityPlaza(x,z);
    if(plaza && plaza.id!=='burj') return false;
    if(Math.abs(top(x,z,1.05)-y)>.025 || Math.abs(top(x,z,0,-Infinity,Infinity,true)-y)>.025) return false;
    for(const dx of [-.74,.74]) for(const dz of [-.74,.74])
      if(Math.abs(top(x+dx,z+dz)-y)>.025) return false;
    return true;
  }

  // 水平移动先检查整段航迹，遇到立面停在最后一个安全点，避免直接弹到楼顶。
  function advanceAir(pos,dx,dz,r,clearance) {
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/2));
    for(let i=0;i<steps;i++) {
      const x=pos.x+dx/steps,z=pos.z+dz/steps;
      const ground=Math.max(getHeight(x,z),waterLevelAt(x,z));
      if(top(x,z,r,Math.max(ground+1.28,pos.y-clearance+.01))>-Infinity) return false;
      pos.x=x; pos.z=z;
    }
    return true;
  }

  // 桥、廊道和栈桥以模型坐标登记。桥下仍是水面，船只单独检查。
  const decks=places.decks||[], ponds=places.ponds||[];
  const stairs=decks.filter(d=>d.steps);
  // 局部 u 从梯脚向上。踏步前缘含石板外伸量，重叠处取上一级。
  function tread(d,u){
    const run=2*d.hw/d.steps;
    const level=clamp(Math.floor((u+d.hw+d.lip)/run)+1,1,d.steps);
    return d.y+d.slope*(level*run-d.hw);
  }
  function stairTop(x,z,r=0){
    let y=-Infinity;
    for(const d of stairs){
      const dx=x-d.x,dz=z-d.z;
      if(Math.abs(dx)>d.range+r || Math.abs(dz)>d.range+r) continue;
      const u=dx*d.c-dz*d.s,v=dx*d.s+dz*d.c;
      if(Math.abs(v)<=d.hl && Math.abs(u)<=d.hw+d.lip+r)
        y=Math.max(y,tread(d,u+r));
    }
    return y;
  }
  function deckAt(x,z,margin=0) {
    let y=-Infinity;
    for(const d of decks) {
      const dx=x-d.x, dz=z-d.z;
      if(Math.abs(dx)>d.range+margin || Math.abs(dz)>d.range+margin) continue;
      if(d.radius) {
        if(dx*dx+dz*dz<=(d.radius+margin)**2) y=Math.max(y,d.y);
        continue;
      }
      const u=dx*d.c-dz*d.s, v=dx*d.s+dz*d.c;
      if(Math.abs(u)<=d.hw+margin+(d.lip||0) && Math.abs(v)<=d.hl+margin){
        // 放大后的金字塔单级接近 0.8 米，移动和镜头仍沿连续坡面，脚部单独贴阶。
        const walkSteps=d.steps && 2*d.hw*d.slope/d.steps<=.5;
        y=Math.max(y,walkSteps?tread(d,u):d.y+d.slope*u);
      }
    }
    return y;
  }
  function baseGround(x,z) {
    // 跑道是可落地的实心路面，不作为架空桥面登记。
    const runway=SITE.runway;
    if(Math.abs(x-runway.x)<=13 && Math.abs(z-runway.z)<=105) return runway.h+.403;
    return Math.max(getHeight(x,z),deckAt(x,z));
  }
  function ground(x,z,base=baseGround(x,z)) {
    const ids=paving.get(key(tile(x),tile(z)));
    if(!ids) return base;
    let h=base;
    for(const i of ids) {
      const y=p[i+1];
      // 与碰撞检测共用可跨越高度，禁止从低台逐层叠加爬上墙顶。
      if(y>h && y<base+1.28 && touchesTriangle(x,z,0,p,i)) h=y;
    }
    return h;
  }
  function solid(x,z,r=0.5,height=3.45) {
    const y=baseGround(x,z);
    return top(x,z,r,y+1.28,ground(x,z,y)+height)>-Infinity;
  }
  function dry(x,z) {
    if(deckAt(x,z)>-Infinity) return true;
    for(const d of ponds) {
      const dx=x-d.x,dz=z-d.z,dist2=dx*dx+dz*dz;
      if(dist2>=d.r*d.r) continue;
      if(!d.radiusAt || dist2<d.radiusAt(Math.atan2(dz,dx))**2) return false;
    }
    return getHeight(x,z)>waterLevelAt(x,z)+0.045;
  }
  function slope(x,z,span=0.65) {
    // 只测脚下或轮距内的高差，远处的陡坡不应挡住平地。
    if(deckAt(x,z)>-Infinity) return 0;
    return Math.hypot(getHeight(x+span,z)-getHeight(x-span,z),
      getHeight(x,z+span)-getHeight(x,z-span))/(2*span);
  }
  function clearPad(x,z,r,grade) {
    if(Math.hypot(x,z)>LIMIT-60 || top(x,z,r,getHeight(x,z)+1.28)>-Infinity) return false;
    const h=getHeight(x,z);
    for(let i=-1;i<12;i++) {
      const a=i*Math.PI/6, u=i<0?x:x+r*Math.sin(a), v=i<0?z:z+r*Math.cos(a);
      if(!dry(u,v) || deckAt(u,v)>-Infinity || slope(u,v)>grade ||
         Math.abs(getHeight(u,v)-h)>grade*r) return false;
    }
    return true;
  }
  function buildingAt(x,z) {
    const y=baseGround(x,z);
    return top(x,z,0.5,y+1.28,ground(x,z,y)+3.45,true)>-Infinity;
  }
  return {solid,buildingAt,top,onRoof,advanceAir,ground,deckAt,stairTop,dry,slope,clearPad,cells:cells.size,triangles:p.length/9};
}

// ---------- 车轮（轴沿 X，原点在轮心）：轮胎 + 胎侧 + 轮辋 + 五根辐条 + 轮毂盖 ----------
function wheelGeometry(r, w) {
  const wb = new CurvedBuilder().at(0, 0, 0, 0);
  wb.add(new THREE.CylinderGeometry(r, r, w, 18), P.black, wb.xf(0, 0, 0, 0, 0, Math.PI / 2));                        // 轮胎
  wb.add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, w + 0.04, 18), col(0x34343a), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 胎侧
  wb.add(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w + 0.08, 14), col(0xd9d4c8), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 轮辋
  wb.add(new THREE.CylinderGeometry(r * 0.52, r * 0.52, w + 0.12, 14), col(0x8f939c), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 轮辋内圈
  for (let k = 0; k < 5; k++) {                                                                                          // 五根辐条
    const a = (k / 5) * Math.PI * 2;
    wb.add(new THREE.BoxGeometry(w + 0.16, r * 0.5, r * 0.16), col(0xe8e2d4), wb.xf(0, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, 0, a, 0));
  }
  wb.add(new THREE.CylinderGeometry(r * 0.18, r * 0.18, w + 0.22, 10), col(0x6f737c), wb.xf(0, 0, 0, 0, 0, Math.PI / 2));   // 轮毂盖
  for (let i = 0; i < 24; i++) {
    const a = i*Math.PI/12;
    wb.add(new THREE.BoxGeometry(w*0.88, r*0.055, r*0.15), col(0x383944),
      wb.xf(0, Math.cos(a)*r*0.98, Math.sin(a)*r*0.98, 0, a));
  }
  return wb.geometry();
}

// ---------- 夜间车灯：灯罩发光体、渐隐光锥、地上的光斑（强度由 setBeam 按夜色调节） ----------
function addHeadlights(group, lamps, poolW, poolD, poolZ) {
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2c4, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,244,200,1)'); grad.addColorStop(0.5, 'rgba(255,238,180,0.5)'); grad.addColorStop(1, 'rgba(255,238,180,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 64, 64);
  const poolTex = new THREE.CanvasTexture(cv); poolTex.encoding = THREE.sRGBEncoding;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const LEN = 34;
  const coneGeo = new THREE.ConeGeometry(5.6, LEN, 16, 1, true).translate(0, -LEN / 2, 0).rotateX(-Math.PI / 2);   // 顶点在原点、开口朝车头 +Z
  const cp = coneGeo.attributes.position, cc = new Float32Array(cp.count * 3);
  for (let i = 0; i < cp.count; i++) {                              // 从灯头到远端逐渐变暗，光束没有生硬的边缘
    const v = Math.pow(1 - clamp(cp.getZ(i) / LEN, 0, 1), 1.7);
    cc[i * 3] = cc[i * 3 + 1] = cc[i * 3 + 2] = v;
  }
  coneGeo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const cones = [];
  for (const [x, y, z, w, h] of lamps) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), lensMat);
    lens.position.set(x, y, z);
    const cone = new THREE.Mesh(coneGeo, beamMat);
    cone.position.set(x, y, z - 0.06);
    cone.rotation.x = 0.09;                                          // 光束略微朝下
    cone.renderOrder = 2;
    group.add(lens, cone);
    cones.push(cone);
  }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(poolW, poolD).rotateX(-Math.PI / 2), poolMat);
  pool.position.set(0, 0.25, poolZ);
  pool.renderOrder = 1;
  group.add(pool);
  return { lensMat, beamMat, poolMat, cones, pool };
}

// ---------- 汽车模型：车头朝 +Z，原点在四个车轮的接地面 ----------
function buildCarModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const BODY = col(0xf26a4b), BODY_D = col(0xd9502f), BODY_L = col(0xf98a6b), ROOF = col(0xfff3d6), GLASS = col(0x8fd6f2), GLASS_D = col(0x5fb4d8);
  const BUMPER = col(0x4a4d57), TAIL = col(0xd9482b), GRILLE = col(0x2a2c32), CHROME = col(0xd9d4c8), DARK = col(0x3a3a40);
  const b = new CurvedBuilder().at(0, 0, 0, 0);
  b.bevel(4.2, 1.5, 8.2, 0, 1.0, 0, BODY);                              // 车身
  b.bevel(4.4, 0.5, 8.4, 0, 0.8, 0, BODY_D);                            // 裙边
  b.box(4.26, 0.25, 8.3, 0, 1.9, 0, BODY_L);                          // 腰线
  b.box(3.8, 0.15, 2.4, 0, 2.5, 2.85, BODY_L);                        // 引擎盖
  b.box(1.7, 0.22, 1.7, 0, 2.62, 2.85, BODY);                         // 引擎盖隆起
  b.box(3.8, 0.15, 1.5, 0, 2.5, -3.4, BODY_L);                        // 后备箱盖
  b.bevel(3.7, 1.5, 4.2, 0, 2.5, -0.5, ROOF);                           // 座舱
  b.box(3.76, 1.05, 0.2, 0, 2.6, 1.65, GLASS);                        // 前挡风
  b.box(3.76, 1.05, 0.2, 0, 2.6, -2.65, GLASS);                       // 后窗
  b.box(3.4, 0.1, 0.3, 0, 2.55, 1.85, DARK);                          // 雨刮器
  b.bevel(4.6, 0.5, 0.6, 0, 0.9, 4.2, BUMPER);                          // 前保险杠
  b.bevel(4.6, 0.5, 0.6, 0, 0.9, -4.2, BUMPER);                         // 后保险杠
  b.box(4.2, 0.18, 0.3, 0, 0.95, 4.38, CHROME);                       // 保险杠饰条
  b.box(2.4, 0.55, 0.16, 0, 1.25, 4.12, GRILLE);                      // 中网
  for (let i = -2; i <= 2; i++) b.box(0.08, 0.5, 0.2, i * 0.45, 1.25, 4.13, CHROME);   // 中网饰条
  b.box(1.4, 0.4, 0.1, 0, 1.2, 4.19, col(0xf5f5f0));                  // 前牌照
  b.box(1.4, 0.4, 0.1, 0, 1.2, -4.19, col(0xf5f5f0));                 // 后牌照
  for (const sx of [-1, 1]) {
    b.box(0.2, 1.05, 1.5, sx * 1.9, 2.6, 0.35, GLASS);                // 前侧窗
    b.box(0.2, 1.05, 1.4, sx * 1.9, 2.6, -1.35, GLASS);               // 后侧窗
    b.box(0.24, 1.15, 0.26, sx * 1.9, 2.55, -0.5, ROOF);              // B 柱
    b.box(0.24, 1.15, 0.22, sx * 1.9, 2.55, 1.6, ROOF);               // A 柱
    b.box(0.24, 1.15, 0.22, sx * 1.9, 2.55, -2.6, ROOF);              // C 柱
    b.box(0.36, 0.26, 0.26, sx * 2.22, 2.35, 1.35, BODY_D);           // 后视镜
    b.box(0.1, 0.2, 0.06, sx * 2.38, 2.38, 1.35, GLASS_D);            // 镜片
    b.box(0.07, 0.12, 0.5, sx * 2.13, 1.75, 0.2, CHROME);             // 前门把手
    b.box(0.07, 0.12, 0.5, sx * 2.13, 1.75, -1.3, CHROME);            // 后门把手
    b.box(0.05, 0.95, 0.06, sx * 2.12, 1.0, 0.95, DARK);              // 车门缝
    b.box(0.05, 0.95, 0.06, sx * 2.12, 1.0, -0.55, DARK);
    b.box(0.1, 0.75, 2.4, sx * 2.12, 0.5, 2.6, DARK);                 // 前轮拱
    b.box(0.1, 0.75, 2.4, sx * 2.12, 0.5, -2.6, DARK);                // 后轮拱
    b.box(0.95, 0.6, 0.2, sx * 1.4, 1.6, 4.12, P.lamp);               // 车灯灯罩
    b.box(0.6, 0.34, 0.22, sx * 1.4, 1.72, 4.14, col(0xfff6d8));      // 灯芯
    b.box(0.45, 0.28, 0.2, sx * 1.4, 0.95, 4.22, col(0xffe9a8));      // 雾灯
    b.box(0.85, 0.45, 0.2, sx * 1.4, 1.6, -4.12, TAIL);               // 尾灯
    b.box(0.5, 0.22, 0.22, sx * 1.4, 1.7, -4.14, col(0xff8a6b));      // 尾灯亮条
    b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 8), CHROME, b.xf(sx * 1.2, 0.6, -4.3, Math.PI / 2, 0, 0));   // 排气管
    b.box(0.1, 0.12, 3.3, sx * 1.5, 4.0, -0.5, DARK);                 // 行李架
  }
  // 旅行车顶箱和捆带
  for (const z of [-1.55, 0.55]) b.box(3.24, 0.11, 0.16, 0, 4.1, z, DARK);
  b.bevel(2.35, 0.52, 2.75, 0, 4.2, -0.5, P.roofTeal);
  b.bevel(2.39, 0.1, 2.79, 0, 4.49, -0.5, CHROME);
  for (const x of [-0.74, 0.74]) b.box(0.13, 0.56, 2.82, x, 4.18, -0.5, P.woodD);
  b.cyl(0.03, 0.03, 0.9, 0, 4.0, -2.2, DARK, 5);                      // 天线
  b.ball(0.08, 0, 4.95, -2.2, DARK, 1, 1, 1, 0);
  group.add(b.mesh(PAINT_MAT));
  const lights = addHeadlights(group, [[-1.4, 1.9, 4.26, 0.95, 0.65], [1.4, 1.9, 4.26, 0.95, 0.65]], 22, 34, 19);
  const wheelGeo = wheelGeometry(1.0, 0.9);
  const wheels = [];
  for (const [wx, wz] of [[-2.1, 2.6], [2.1, 2.6], [-2.1, -2.6], [2.1, -2.6]]) {
    const w = new THREE.Mesh(wheelGeo, PAINT_MAT);
    w.castShadow = true;
    w.position.set(wx, 1.0, wz);
    w.rotation.order = 'YXZ';
    group.add(w);
    wheels.push(w);
  }
  group.scale.setScalar(0.85);
  scene.add(group);
  return { group, wheels, ...lights };
}

// ---------- 摩托车模型：车头朝 +Z，原点在车轮接地面，带一个小骑手 ----------
function buildMotoModel(scene) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const BODY = col(0x3fa7d6), BODY_D = col(0x2a7fb0), SEAT = col(0x4a3b32), METAL = col(0xd9d4c8), METAL_D = col(0x9c968a);
  const DARK = col(0x3a3a40), TAIL = col(0xd9482b), CHROME = col(0xe8e2d4);
  const b = new CurvedBuilder().at(0, 0, 0, 0);
  b.box(0.45, 0.75, 1.7, 0, 0.5, 0, DARK);                            // 发动机
  for (let i = 0; i < 4; i++) b.box(0.56, 0.07, 1.5, 0, 0.62 + i * 0.16, 0, METAL_D);   // 散热片
  b.box(0.52, 0.32, 0.55, 0, 0.42, 0.72, METAL_D);                    // 曲轴箱
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 10), METAL, b.xf(0, 0.78, 0.5, 0, 0, Math.PI / 2));   // 离合器盖
  b.ball(0.5, 0, 1.45, 0.35, BODY, 0.9, 0.75, 1.4, 1);                // 油箱
  b.ball(0.32, 0, 1.62, 0.35, BODY_D, 0.8, 0.6, 1.2, 1);              // 油箱顶部
  b.cyl(0.12, 0.12, 0.1, 0, 1.78, 0.35, CHROME, 8);                   // 油箱盖
  b.bevel(0.6, 0.3, 1.1, 0, 1.2, -0.75, SEAT);                          // 座椅
  b.box(0.5, 0.2, 0.5, 0, 1.38, -1.2, SEAT);                          // 座椅后部隆起
  b.bevel(0.55, 0.25, 0.9, 0, 1.05, -1.5, BODY);                        // 后挡泥板
  b.box(0.45, 0.2, 0.5, 0, 1.3, -1.75, BODY_D);                       // 尾翼
  for (const s of [-1, 1]) {
    b.bevel(0.38, 0.58, 0.88, s*0.54, 0.78, -1.48, BODY_D);
    b.bevel(0.42, 0.16, 0.92, s*0.54, 1.26, -1.48, DARK);
    b.box(0.28, 0.1, 0.04, s*0.54, 1.09, -1.93, P.gold);
  }
  b.box(0.4, 0.2, 0.1, 0, 1.2, -1.98, TAIL);                          // 尾灯
  b.box(0.3, 0.1, 0.12, 0, 1.25, -2.0, col(0xff8a6b));                // 尾灯亮条
  b.bevel(0.5, 0.2, 0.8, 0, 1.3, 1.5, BODY);                            // 前挡泥板
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), METAL, b.xf(sx * 0.22, 1.3, 1.25, 0, -0.3, 0));   // 前叉
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), CHROME, b.xf(0, 1.25, 1.28, 0, -0.3, 0));   // 前叉中轴
  b.box(1.5, 0.12, 0.12, 0, 1.98, 0.95, DARK);                        // 车把
  b.box(0.3, 0.2, 0.25, 0, 2.0, 1.05, DARK);                          // 仪表
  for (const sx of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 6), SEAT, b.xf(sx * 0.68, 2.04, 0.95, 0, 0, Math.PI / 2));   // 握把
    b.cyl(0.03, 0.03, 0.4, sx * 0.55, 2.1, 0.95, DARK, 5);            // 后视镜杆
    b.ball(0.13, sx * 0.55, 2.55, 0.95, DARK, 1, 1, 0.4, 0);          // 后视镜
  }
  b.ball(0.3, 0, 1.55, 1.42, BODY, 1, 1, 0.9, 1);                     // 车灯罩
  b.ball(0.22, 0, 1.55, 1.62, P.lamp, 1, 1, 0.5, 1);                  // 灯芯
  b.add(new THREE.CylinderGeometry(0.13, 0.16, 1.5, 8), METAL, b.xf(0.4, 0.75, -0.9, 0, Math.PI / 2, 0));   // 排气管
  b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 8), CHROME, b.xf(0.4, 0.75, -1.75, 0, Math.PI / 2, 0));    // 消音器
  b.add(new THREE.CylinderGeometry(0.15,0.15,0.04,16),0x161925,b.xf(0.4,0.75,-2.09,0,Math.PI/2));
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), METAL, b.xf(0.3, 1.0, -1.35, 0.25, 0, 0));           // 后避震
  b.box(0.5, 0.15, 0.9, 0, 0.75, -0.3, METAL_D);                      // 链罩
  group.add(b.mesh(PAINT_MAT));
  const rider = buildRider(group, 'moto');
  const lights = addHeadlights(group, [[0, 1.6, 1.6, 0.42, 0.42]], 16, 28, 15);
  const wheelGeo = wheelGeometry(0.62, 0.34);
  const wheels = [];
  for (const wz of [1.45, -1.35]) {                                   // 前轮、后轮
    const w = new THREE.Mesh(wheelGeo, PAINT_MAT);
    w.castShadow = true;
    w.position.set(0, 0.62, wz);
    w.rotation.order = 'YXZ';
    group.add(w);
    wheels.push(w);
  }
  scene.add(group);
  return { group, wheels, rider, ...lights };
}

// ---------- 载具：状态、驾驶与碰撞（汽车与摩托共用，尺寸与手感由 dims 决定） ----------
// 停放的汽车、摩托、马和船按实际朝向占地，避免用车长充当车宽。
function parkedOverlap(blockers,x,z,r) {
  for(const b of blockers) {
    if (b.active === false) continue;
    const dx=x-b.x, dz=z-b.z;
    if(!b.dims) {
      if(dx*dx+dz*dz<(b.r+r)**2) return true;
      continue;
    }
    const s=Math.sin(b.body.yaw), c=Math.cos(b.body.yaw);
    const u=Math.max(0,Math.abs(dx*c-dz*s)-b.dims.HW);
    const v=Math.max(0,Math.abs(dx*s+dz*c)-b.dims.HL);
    if(u*u+v*v<r*r) return true;
  }
  return false;
}

const CAR_DIMS = vehicleDynamics({ height:4.1, HW: 1.9, HL: 3.4, wheelR: 0.85, steerWheels: [0, 1], maxF: 30, maxR: 7.5, maxBoost: 46, acc: 4.8, brake: 7.8, reverse: 4, drag: .45, resistance: .00065, radius: 6, turn: 2.05, lean: 0, camDist: 17, camH: 7.5, lampZ: 3.8, lampY: 2.4 });
const MOTO_DIMS = vehicleDynamics({ height:3.9, HW: 0.7, HL: 1.9, wheelR: 0.62, steerWheels: [0], maxF: 36, maxR: 3.6, maxBoost: 58, acc: 6.6, brake: 8.2, reverse: 2.9, drag: .55, resistance: .0007, radius: 3.6, turn: 2.55, lean: 0.42, camDist: 12, camH: 5.2, lampZ: 1.7, lampY: 1.7 });

function createVehicle(scene, grid, start, model, dims, blockers) {
  const { group, wheels, lensMat, beamMat, poolMat, cones, pool } = model;
  // 车灯是可选的（马没有车灯）；挂在场景上，切回飞机时不会触发着色器重编译
  const spot = lensMat ? new THREE.SpotLight(0xfff0c8, 0, 75, 0.6, 0.7, 1.0) : null;
  if (spot) scene.add(spot, spot.target);
  const lensDay = col(0xcfc7a8), lensNight = col(0xfffbe6);
  const { HW, HL } = dims;                                            // 车身半宽 / 半长（碰撞体积）
  const v = { group, wheels, rider: model.rider || null, camDist: dims.camDist, camH: dims.camH, pos: new THREE.Vector3(start.x, 0, start.z), yaw: start.yaw || 0, speed: 0, steer: 0, pitch: 0, roll: 0, lean: 0, blocked: false };
  v.pos.y = grid.ground(v.pos.x, v.pos.z);

  // 沿纵轴用相交的圆覆盖车身。车轮或马蹄分别验证地表支撑，桥下的水不影响桥面。
  const clearance = dims.height;
  const count = Math.ceil(2*(HL-HW)/HW);
  function canStand(x,z,yaw=v.yaw) {
    if(Math.hypot(x,z)>LIMIT-60 || !grid.dry(x,z) || grid.slope(x,z,HW)>0.85) return false;
    const fx=Math.sin(yaw), fz=Math.cos(yaw), h=grid.ground(x,z);
    for(let i=0;i<=count;i++) {
      const d=(2*i/count-1)*(HL-HW), u=x+fx*d, w=z+fz*d;
      if(grid.solid(u,w,HW,clearance) || parkedOverlap(blockers,u,w,HW)) return false;
    }
    for(const f of [-HL,0,HL]) for(const side of [-HW,HW]) {
      const u=x+fx*f+fz*side, w=z+fz*f-fx*side;
      if (!grid.dry(u,w) || Math.abs(grid.ground(u,w)-h)>Math.max(1.3,0.85*Math.hypot(f,side))) return false;
    }
    return true;
  }

  v.canStand = canStand;

  v.step = function (dt, keys) {
    // 油门：↑ 前进，↓ 刹车/倒车，Shift 加速；松开后慢慢滑行停下
    const dx=Math.sin(v.yaw)*HL,dz=Math.cos(v.yaw)*HL;
    const grade=(grid.ground(v.pos.x+dx,v.pos.z+dz)-grid.ground(v.pos.x-dx,v.pos.z-dz))/(2*HL);
    const initial=v.speed;
    v.speed=driveSpeed(initial,keys,dims,dt,grade);

    // 转向：速度越快转得越慢，倒车时方向相反
    const steerIn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    v.steer = lerp(v.steer, steerIn, 1 - Math.exp(-dt * 13));
    const nextYaw = v.yaw + v.steer * turnRate(v.speed,dims) * dt;
    if(nextYaw!==v.yaw && canStand(v.pos.x,v.pos.z,nextYaw)) v.yaw=nextYaw;

    // 前进：拆成小步走，高速时也不会穿过薄的墙；撞上后沿着墙滑，正面受阻时停下
    const dist = (initial+v.speed)*.5*dt / Math.hypot(1,grade), steps = Math.max(1, Math.ceil(Math.abs(dist) / 0.65));
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    let hit = false, stuck = true;
    for (let i = 0; i < steps; i++) {
      const sx = (fx * dist) / steps, sz = (fz * dist) / steps;
      if (canStand(v.pos.x + sx, v.pos.z + sz, v.yaw)) { v.pos.x += sx; v.pos.z += sz; stuck = false; }
      else if (Math.abs(sx)>1e-7 && canStand(v.pos.x + sx, v.pos.z, v.yaw)) { v.pos.x += sx; hit = true; stuck = false; }
      else if (Math.abs(sz)>1e-7 && canStand(v.pos.x, v.pos.z + sz, v.yaw)) { v.pos.z += sz; hit = true; stuck = false; }
      else { hit=true; break; }
    }
    if (stuck) { v.speed=0; hit=true; }
    else if (hit) v.speed *= Math.exp(-dt * 6);
    v.blocked = hit;

    // 贴着地形走，车身随坡度俯仰和侧倾
    const rx = fz, rz = -fx;
    const hF = grid.ground(v.pos.x + fx * HL, v.pos.z + fz * HL), hB = grid.ground(v.pos.x - fx * HL, v.pos.z - fz * HL);
    const hR = grid.ground(v.pos.x + rx * HW, v.pos.z + rz * HW), hL = grid.ground(v.pos.x - rx * HW, v.pos.z - rz * HW);
    v.pos.y = grid.ground(v.pos.x, v.pos.z);
    const k = 1 - Math.exp(-dt * 10);
    v.pitch = lerp(v.pitch, Math.atan2(hF - hB, HL * 2), k);
    v.roll = lerp(v.roll, Math.atan2(hR - hL, HW * 2), k);
  };

  const hub=new THREE.Vector3();
  v.sync = function (dt) {
    group.position.copy(v.pos);
    v.lean = lerp(v.lean, v.steer * clamp(v.speed / dims.maxF, 0, 1) * dims.lean, 1 - Math.exp(-dt * 8));   // 摩托过弯时压弯
    group.rotation.set(-v.pitch, v.yaw, v.roll + v.lean);
    // 前后轮跨越石板边沿时，按实际轮心校正俯仰滞后造成的下陷。
    for(const wheel of wheels) {
      hub.copy(wheel.position).multiply(group.scale).applyQuaternion(group.quaternion);
      const floor=grid.ground(v.pos.x+hub.x,v.pos.z+hub.z);
      group.position.y=Math.max(group.position.y,floor+dims.wheelR-hub.y);
    }
    const spin = (v.speed * dt) / dims.wheelR;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].rotation.x += spin;
      if (dims.steerWheels.includes(i)) wheels[i].rotation.y = v.steer * 0.45;   // 前轮转向
    }
    if (model.animate) model.animate(dt, v);                               // 马腿摆动之类的自定义动画
    if (!spot) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    spot.position.set(v.pos.x + fx * dims.lampZ, v.pos.y + dims.lampY, v.pos.z + fz * dims.lampZ);
    spot.target.position.set(v.pos.x + fx * 32, v.pos.y - 1, v.pos.z + fz * 32);
    spot.target.updateMatrixWorld();
  };

  // 夜间车灯：k = 0 白天（熄灭）→ 1 深夜（全亮）
  v.setBeam = function (k) {
    if (!spot) return;
    spot.intensity = k * 16;
    lensMat.color.copy(lensDay).lerp(lensNight, k);
    beamMat.opacity = k * 0.22;
    poolMat.opacity = k * 0.5;
    for (const c of cones) c.visible = k > 0.02;
    pool.visible = k > 0.02;
  };
  v.setBeam(0);
  return v;
}

function createCar(scene, grid, start, blockers) { return createVehicle(scene, grid, start, buildCarModel(scene), CAR_DIMS, blockers || []); }
function createMoto(scene, grid, start, blockers) {
  const moto=createVehicle(scene, grid, start, buildMotoModel(scene), MOTO_DIMS, blockers || []);
  return moto;
}
