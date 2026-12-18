/* 云端漫游 v1.0 · 世界数据：噪声、地形高度、站点布局（纯计算，不依赖 THREE） */
'use strict';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const lin = (c) => Math.pow(c, 2.2); // sRGB → 线性空间

// ---------- 随机数与噪声 ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y, oct) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}

function ridged(x, y, oct) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) {
    let r = 1 - Math.abs(2 * vnoise(x * f, y * f) - 1);
    r *= r; s += a * r; n += a; a *= 0.5; f *= 2.1;
  }
  return s / n;
}

// ---------- 世界尺寸 ----------
// 规划坐标和地貌范围按水平比例换算，建筑、海拔和速度仍以米为单位。
const WORLD_SCALE = 2;
const planPoint = (x,z) => [x*WORLD_SCALE,z*WORLD_SCALE];
function scaleRegion(p) {
  for(const key of ["x","z","r","rx","rz","cr","isle"]) if(key in p) p[key]*=WORLD_SCALE;
  return p;
}
const WORLD = 10000*WORLD_SCALE;            // 地形网格边长
const SEG = 640*WORLD_SCALE;               // 网格分段数
const CELL = WORLD / SEG;      // 每格边长
const HALF = WORLD / 2;
const N1 = SEG + 1;
const SEA = 0;                 // 海平面高度
const LIMIT = HALF;            // 飞行边界半径
const DEG = Math.PI / 180;

// ---------- 山脉与湖泊 ----------
const FUJI = {x:1510,z:-1540,rx:530,rz:530,h:354,name:'白笠山'};
function summitGully(x,z) {
  const a=Math.atan2(z-FUJI.z,x-FUJI.x);
  return 0.55*Math.sin(a*17)+0.3*Math.cos(a*29+0.5)+0.15*Math.sin(a*48);
}
const MOUNTAINS = [
  FUJI,
  { x:-280, z:-1830, rx:860, rz:485, h:510, base:400, lift:136, line:196, name:'云霁雪山' },
  { x:-1430, z:-1350, rx:535, rz:480, h:446, base:265, lift:198, line:184, name:'白峰山' },
  { x:1730, z:-1260, rx:435, rz:650, h:158 },
  { x:-1900, z:240, rx:340, rz:750, h:134 },
];

// 高度、背风积雪与岩壁倾角共同决定雪线，着色和滑雪判定共享。
MOUNTAINS.forEach(scaleRegion);
const SNOW_PEAKS=MOUNTAINS.filter(m=>m.name);
function snowLine(m,x,z) {
  const base=m===FUJI?220+43*summitGully(x,z):m.line;
  const line=base+18*((z-m.z)/m.rz)+33*(vnoise(x/WORLD_SCALE*.017,z/WORLD_SCALE*.017)-.5);
  if(m!==FUJI) return line;
  // 参道尽头的林间台地留在雪线下，避免沟槽里的积雪延伸到神社。
  const end=INARI_PATH[INARI_PATH.length-1];
  return Math.max(line,end.h+27-65*smoothstep(35,95,Math.hypot(x-end.x,z-end.z)));
}
function snowCover(x,z,h=getHeight(x,z),slope) {
  if(z>-870*WORLD_SCALE || h<142) return 0;
  let depth=0;
  for(const m of SNOW_PEAKS) {
    const u=(x-m.x)/m.rx,v=(z-m.z)/m.rz,r=Math.hypot(u,v);
    if(r>1.04) continue;
    const line=snowLine(m,x,z);
    // 白笠山的岩雪过渡只在雪线下方，陡坡和火口内壁也连续覆雪。
    if(m===FUJI) return smoothstep(line-21,line,h);
    depth=Math.max(depth,smoothstep(line-21,line+16,h)*(1-smoothstep(.81,1.04,r)));
  }
  return depth*(1-0.94*smoothstep(1.32,2.42,slope??getSlope(x,z)));
}
// 每个湖都有自己的水面高度（level），都高于海平面：上游的湖高、下游的湖低，
// 湖水靠河流串起来，最后注入大海。depth 是湖心水深。
const LAKES = [
  { x: -370, z: -550, r: 444, name: '镜湖', level: 13, depth: 6 },
  { x: -180, z: 1070, r: 404, name: '翡翠湖', level: 9, depth: 4 },
];
LAKES.forEach(scaleRegion);
const LAKE_BANK = 0.25;   // 湖堤向自然地形过渡的宽度（以湖半径为单位）

// 到湖心的归一化距离（带一点噪声，岸线才不是正圆）；< 1 表示在湖里
function lakeDist(l, x, z) {
  if (Math.abs(x-l.x)>l.r*1.6+34 || Math.abs(z-l.z)>l.r*1.6+34) return 3;
  return (Math.hypot(x - l.x, z - l.z) + (fbm(x/WORLD_SCALE * 0.01 + 3, z/WORLD_SCALE * 0.01 + 9, 2) - 0.5) * 60*WORLD_SCALE) / l.r;
}
function lakeAt(x, z) {
  for (const l of LAKES) if (lakeDist(l, x, z) < 1) return l;
  return null;
}
// 湖面圆盘铺到 LAKE_HOLD 为止；河面水带从这之外才开始铺，两层水面才不会有重叠、不会互相闪烁。
// 湖堤也一直保持到 LAKE_HOLD（否则圆盘边缘会悬在比湖面低的天然地面上）。
const LAKE_HOLD = 1 + LAKE_BANK + 0.08;
const LAKE_END = LAKE_HOLD + LAKE_BANK;   // 堤之后过渡回自然地形
// 湖的势力范围：河道采样点落在这个范围里时，河面必须与湖面齐平
// （否则湖水会悬在河面上方，河面水带也会和湖面抢同一层高度）
function lakeZoneAt(x, z) {
  for (const l of LAKES) if (lakeDist(l, x, z) < LAKE_HOLD) return l;
  return null;
}
function lakeCoverAt(x, z) {
  return lakeZoneAt(x, z);
}
// 湖盆横剖面：湖心最深、越靠近岸边越浅，但一直到岸线（d = 1）都还留有 1.8 米水深，
// 轮船从河道进出湖时不会在湖口搁浅；岸线外是一圈堤（天然地面比水面低的地方要垫高，湖水才漫不出去），
// 堤一直保持到湖面圆盘外沿之外，再过渡到自然地形
const LAKE_EDGE_DEPTH = 1.8;
const LAKE_SHORE = 0.06;   // 岸坡宽度（以湖半径为单位）：从水下 1.8 米升到高出水面 1.35 米
function lakeShape(h, d, l) {
  const bed = l.level - l.depth, top = l.level + 1.35;
  if (d <= 1) return lerp(bed, l.level - LAKE_EDGE_DEPTH, d * d);
  if (d >= LAKE_END) return h;
  const bank = lerp(l.level - LAKE_EDGE_DEPTH, top, smoothstep(1, 1 + LAKE_SHORE, d));   // 岸坡：岸线处连续
  const t = smoothstep(LAKE_HOLD, LAKE_END, d);
  return Math.max(lerp(bank, h, t), lerp(l.level + 0.6, h, t));   // 堤：贴近湖岸的一圈始终高于水面
}

// ---------- 火山岛（东北方海面上的一座海岛，火山坐落在岛中央） ----------
const VOLCANO = scaleRegion({ x: 3040, z: -2470, r: 415, h: 315, cr: 62, depth: 38, isle: 1040.5 });
const VOLCANO_RIM = VOLCANO.h * Math.pow(1 - VOLCANO.cr / VOLCANO.r, 1.7);   // 火山口沿的原始高度

// ---------- 沙漠与热带雨林 ----------
const DESERT = { x: 1440, z: 430, r1: 337, r2: 412 };
// Petrie 测量值（英寸），见 Legon 1988 表 I、II。以胡夫塔为原点，向西为 -X，向南为 +Z。
// 旅行者站姿包围盒（含帽子），由场景测试与实际人物模型核对。
const PERSON_HEIGHT = 3.508;
const GIZA_SCALE = PERSON_HEIGHT*100/146.5;
// 以哈夫拉塔为锚点，给东北方向的胡夫塔和西南方向的孟卡拉塔留出完整台地。
const GIZA_CENTER = scaleRegion({x:1170,z:300});
const GIZA_SPACING = GIZA_SCALE*.72*WORLD_SCALE; // 仅将塔心间距缩短 28%，塔高和底边保持不变。
const GIZA = [
  ['胡夫',0,0,9068.8,146.5,0xe2bd7f],
  ['哈夫拉',13165.8,13931.6,8474.9,143.5,0xc99559],
  ['孟卡拉',22616,29102,4153.6,65,0xd0a372]
].map(([name,west,south,edge,h,tint])=>({
  name:name+'金字塔', x:GIZA_CENTER.x+(13165.8-west)*0.0254*GIZA_SPACING,
  z:GIZA_CENTER.z+(south-13931.6)*0.0254*GIZA_SPACING,
  base:edge*0.0254*GIZA_SCALE, height:h*GIZA_SCALE, rows:Math.round(h*GIZA_SCALE/1.8), tint
}));
// 按方形塔基外缘计算距离，仅在各塔附近整平地面，保留中间的道路与神庙。
// 区域边界按规划图计算，实际地基仍按建筑原尺寸整平。
function gizaMargin(x,z,scale=1) {
  let d=Infinity;
  for(const p of GIZA) {
    const dx=Math.abs(x-p.x)/scale-p.base/2,dz=Math.abs(z-p.z)/scale-p.base/2;
    if(dx>300 || dz>300) continue;
    d=Math.min(d,Math.hypot(Math.max(0,dx),Math.max(0,dz)));
  }
  return d;
}
const SPHINX = scaleRegion({id:'sphinx',name:'狮身人面像',x:1680,z:300,scale:2,r1:98,ang:1.04});
// 两座神庙以横穿狮身像大道的路口为中心向两端扩展。
const AVENUE={x:1720,z:866,scale:2};
// 西南近海的凝灰岩岛。弯曲脊线、海岬和两处侵蚀湾共同决定岸线。
const RAPA=scaleRegion({x:-2960,z:1260});
function rapaHeight(x,z) {
  const u=(x-RAPA.x)/(305*WORLD_SCALE), v=(z-RAPA.z)/(207*WORLD_SCALE);
  if(Math.abs(u)>1.42 || Math.abs(v)>1.55) return -24;
  const a=Math.atan2(v,u),r=Math.hypot(u,v+u*0.23);
  const coast=0.96+0.15*Math.sin(3*a+0.3)+0.092*Math.cos(5*a)+0.07*Math.sin(8*a)
    +0.19*(fbm(x/WORLD_SCALE*0.015,z/WORLD_SCALE*0.015,3)-0.5);
  const mound=Math.hypot(u+0.57,v-0.29);
  const hill=52*Math.exp(-12*mound*mound)-19*Math.exp(-130*mound*mound);
  const land=9+18*fbm(x/WORLD_SCALE*0.007,z/WORLD_SCALE*0.007,4)+hill+12*Math.sin(u*6+v*4)*r;
  return lerp(-24,land,smoothstep(-0.14,0.23,coast-r));
}
const JUNGLE = { x: -1660, z: 1080, r: 410 };
const STEPPE = { x: 710, z: -1430, rx: 730, rz: 480, name: '高地草原' };
const SAVANNA = { x: 1050, z: 1460, rx: 950, rz: 760, name: '稀树草原' };
const CANYON = { x: -930, z: 472, rx: 645, rz: 735, name: '赤岩峡谷' };
const FORESTS = [
  { x:-1810, z:-1050, rx:495, rz:560, name:'云杉林海' },
  { x:1880, z:-836, rx:490, rz:265, name:'常绿阔叶林' },
  { x:-1690, z:28, rx:380, rz:680, name:'山地松林' }
];
const REGIONS = [
  { name:'欧洲', x:-1340, z:-1930, color:'#365579' },
  { name:'亚洲', x:1390, z:-1970, color:'#963e34' },
  { name:'美洲', x:-1910, z:1510, color:'#704524' },
  { name:'非洲', x:1500, z:1850, color:'#88510e' }
];
[JUNGLE,STEPPE,SAVANNA,CANYON,...FORESTS,...REGIONS].forEach(scaleRegion);
function districtAt(x,z) {
  if(z<100*WORLD_SCALE && gizaMargin(x,z,WORLD_SCALE)<90) return REGIONS[3]; // 扩展到分区边界外的吉萨塔基仍属非洲。
  x/=WORLD_SCALE; z/=WORLD_SCALE;
  const south = z > 100*Math.sin(x/530);
  const east = x > (south ? 100 : 20) + 75*Math.sin(z/375);
  return REGIONS[(south ? 2 : 0) + (east ? 1 : 0)];
}
function zoneWeight(zone,x,z) {
  const dx = (x-zone.x)/zone.rx, dz = (z-zone.z)/zone.rz;
  const d = dx*dx+dz*dz;
  if (d > 1.6) return 0;
  const edge = vnoise(x/WORLD_SCALE*0.003+15,z/WORLD_SCALE*0.003+8)*0.34;
  return 1-smoothstep(0.32+edge,1.18+edge,d);
}
function desertMask(x,z) {
  return Math.max(duneMask(x,z),1-smoothstep(58,248,gizaMargin(x,z,WORLD_SCALE)));
}
function duneMask(x,z) {
  return Math.max(zoneWeight(DUNE_FIELD,x,z),zoneWeight(TEMPLE_SANDS,x,z));
}
const DUNE_FIELD = scaleRegion({x:DESERT.x,z:DESERT.z,rx:850,rz:680});
const TEMPLE_SANDS = scaleRegion({x:1520,z:853,rx:610,rz:420});
function jungleMask(x,z) {
  if (Math.abs(x-JUNGLE.x)>JUNGLE.r*1.4 || Math.abs(z-JUNGLE.z)>JUNGLE.r*1.4) return 0;
  const d = Math.hypot(x-JUNGLE.x,z-JUNGLE.z)+(fbm(x/WORLD_SCALE*0.006+31,z/WORLD_SCALE*0.006+17,2)-0.5)*185*WORLD_SCALE;
  return 1-smoothstep(JUNGLE.r*0.72,JUNGLE.r*1.14,d);
}
function forestMask(x,z) {
  let weight=0;
  for (const f of FORESTS) weight=Math.max(weight,zoneWeight(f,x,z));
  return weight;
}

// 不含站点平整的原始地形高度
function baseHeight(x, z) {
  const u=x/WORLD_SCALE, v=z/WORLD_SCALE;
  const r = Math.hypot(u,v);
  // 海岸的长波曲折和小尺度岬角分别采样。按规划图采样以保留海岸线形状。
  const warp = (fbm(u*0.00065+11.3,v*0.00065+7.7,4)-0.5)*2;
  const coast = 2777 + warp*455 + (vnoise(u*0.004,v*0.004)-0.5)*95;
  const mask = 1-smoothstep(coast-615,coast,r);
  let h = -24 + mask*(29+fbm(u*0.0024,v*0.0024,5)*33);
  const steppe = zoneWeight(STEPPE,x,z);
  if (steppe) h += steppe*(91+17*Math.sin(u/142)+12*Math.cos(v/98));
  const dry = duneMask(x,z); // 平台外沿的覆沙只改变地表，避免沙丘把近海垫成陆地。
  if (dry) {
    const ripple = Math.sin(v*0.051+u*0.026+3.5*vnoise(u*0.004,v*0.003));
    h += dry*(7+14*Math.pow((ripple+1)*0.5,2.25));
  }
  const savanna = zoneWeight(SAVANNA,x,z);
  if (savanna) h += savanna*(8+16*vnoise(u*0.003,v*0.003));
  const gorge = zoneWeight(CANYON,x,z);
  if (gorge) h += gorge*(117+38*ridged(u*0.004,v*0.004,3));
  for (const m of MOUNTAINS) {
    const dx = (x - m.x) / m.rx, dz = (z - m.z) / m.rz;
    if (m===FUJI) {
      // 宽缓裙坡、陡峭上锥、环形火口与向外发散的沟壑。
      const r=Math.hypot(dx,dz);
      if (r<1) {
        const rim=Math.max(0,(r-0.083)/0.917);
        h+=m.h*Math.pow(1-rim,1.65)-46*(1-smoothstep(0.024,0.084,r))
          +summitGully(x,z)*(5+15*r)*smoothstep(0.02,0.12,r)*(1-r);
      }
      continue;
    }
    const g = Math.exp(-(dx * dx + dz * dz) * 1.6);
    if (g > 0.002) {
      const base=m.base??m.h;
      const ridges=ridged(u*0.0028+m.x/WORLD_SCALE,v*0.0028+m.z/WORLD_SCALE,4);
      h+=g*base*(0.3+0.7*ridges);
      if(m.lift) {
        const r=Math.hypot(dx,dz);
        // 保留原有山麓，抬升山脊并在高处形成宽缓的雪坡。
        const rise=1-smoothstep(.04,.95,r);
        h+=rise*(m.lift+12*(ridged(u*.015,v*.015,3)-.48));
        h+=rise*g*base*.32*(.61-ridges);
      }
    }
  }
  h = lerp(-24,h,smoothstep(0,0.5,mask));
  // 火山岛：先垫起一座海岛（四周是缓坡沙滩），再在岛中央堆火山锥，顶部削平成火山口并向下凹
  const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  if (dv < VOLCANO.isle) {
    const t = 1 - dv / VOLCANO.isle;
    const land = 7 + fbm(u * 0.006 + 2, v * 0.006 + 8, 3) * 12;
    h = Math.max(h, lerp(-24, land, smoothstep(0, 0.3, t)));
    const tv = 1 - dv / VOLCANO.r;
    if (tv > 0) {
      const n = 1 + (fbm(u * 0.012 + 5, v * 0.012 + 9, 2) - 0.5) * 0.5 * (1 - tv);   // 只让山腰起伏，火山口沿保持整齐
      let c = Math.min(VOLCANO.h * Math.pow(tv, 1.7) * n, VOLCANO_RIM);
      if (dv < VOLCANO.cr) c -= VOLCANO.depth * (1 - (dv / VOLCANO.cr) * (dv / VOLCANO.cr));
      h += c;
    }
  }
  h=Math.max(h,rapaHeight(x,z));
  // 海岸缓坡：让沙滩更宽（必须排在湖泊塑形之前 —— 湖面高度是绝对高度，
  // 湖盆和湖堤不能再被这段压缩改写，否则湖水会整片悬在岸边地形上方）
  if (h > 0 && h < 5) h *= 0.4; else if (h >= 5) h = 2 + (h - 5);
  for (const l of LAKES) {
    const d = lakeDist(l, x, z);
    if (d < LAKE_END) h = lakeShape(h, d, l);
  }
  return h;
}

// 沿某方向（atan2(x, z)）从岛心向外，找到海岸线半径
function coastRadius(ang) {
  const sx = Math.sin(ang), sz = Math.cos(ang);
  for (let r = 1700; r < HALF/WORLD_SCALE; r += 4) if (baseHeight(sx*r*WORLD_SCALE, sz*r*WORLD_SCALE) < 0.6) return r;
  return HALF/WORLD_SCALE;
}

// ---------- 站点（建筑群）布局 ----------
const BEACH_ANG = 47*DEG;
const LIGHT_ANG = 302*DEG;
const PORT_X = -660*WORLD_SCALE;
let rHarbor = 1740;
while (rHarbor < HALF/WORLD_SCALE && baseHeight(PORT_X,rHarbor*WORLD_SCALE)>0.6) rHarbor+=4;
const rBeach = coastRadius(BEACH_ANG);
const rLight = coastRadius(LIGHT_ANG);

// r1：完全平整的半径；r2：过渡到自然地形的半径；lift：相对原地形抬高；clear：建筑高度参考值，飞行净空按附近模型计算
const SIMBEL_SCALE=2;
// 以下坐标均为规划图坐标。站点半径控制建筑周边的整地范围，独立于区域大小。
// 园区平面以月洞门所在庭院为原点，内部布局直接按米布置。
const CHINA_COURT={name:"中式建筑群",x:1060*WORLD_SCALE,z:-475*WORLD_SCALE,h:25.2,west:-242,east:300,north:-130,south:254};
function courtSite(dx,dz,lift=0) {
  return {x:CHINA_COURT.x+dx,z:CHINA_COURT.z+dz,h:CHINA_COURT.h+lift,court:true};
}
function courtDistance(x,z) {
  const c=CHINA_COURT,u=x-c.x,v=z-c.z;
  return Math.max(c.west-u,u-c.east,c.north-v,v-c.south);
}
// 西岸三处崖龛，原点在主像脚下，局部 +Z 指向河道。
const GROTTOES=[
  ['mogao','莫高窟',-2005,447,1.9,46],
  ['longmen','龙门石窟',-2240,1050,1.7,68],
  ['yungang','云冈石窟',-1718,1630,1.65,50]
].map(([id,name,x,z,scale,span])=>({
  id,name,x:x/WORLD_SCALE,z:z/WORLD_SCALE,scale,span,grotto:true,
  h:16,ang:Math.PI/2,r1:66,r2:96,clear:46*scale,arrivalRadius:45
}));
const SITES = [
  // 欧洲：山城与风车村落向镜湖西岸延伸
  { id:'castle', name:'城堡', x:-1150,z:-1100, r1:108,r2:264, h:70,clear:100 },
  { id:'town', name:'小镇', x:-1250,z:-730, r1:154,r2:227,clear:44 },
  { id:'village', name:'村庄', x:-1700,z:-540, r1:103,r2:178,clear:22 },
  { id:'windmill', name:'风车', x:-1580,z:-824, r1:56,r2:116,lift:8,clear:32 },
  { id:'rome', name:'罗马古城', x:-1270,z:-271,r1:126,r2:205,clear:40 },
  { id:'lakeVillage', name:'湖畔小屋', x:-910,z:-565,r1:66,r2:110,clear:21 },
  // 亚洲：雪山东侧山麓与园林
  { id:'launch', name:'火箭发射塔', x:205,z:-548,r1:83,r2:106,clear:134,arrivalRadius:69 },
  { id:'pagoda', name:'山寺', ...courtSite(-150,-22,6),r1:48,r2:91,clear:52 },
  { id:'qiniandian', name:'祈年殿', ...courtSite(178,-24),r1:92,r2:136,clear:39,arrivalRadius:108 },
  { id:'garden', name:'中式园林', ...courtSite(0,0),r1:108,r2:180,clear:36 },
  { id:'haiyan', name:'西洋楼', ...courtSite(40,174),r1:90,r2:137,clear:36,ang:-Math.PI/2 },
  { id:'japan', name:'天守阁', x:89*CELL,z:-60*CELL,r1:162,r2:248,clear:79,arrivalRadius:74 },
  {id:'dashuifa',name:'大水法',...courtSite(-125,164),r1:77,r2:120,clear:44,arrivalRadius:60},
  {id:'machu',name:'马丘比丘',x:564,z:-1438,h:165,r1:119,r2:222,seg:31,clear:64,arrivalRadius:109},
  {id:'moai',name:'摩艾石像岛',x:RAPA.x/WORLD_SCALE,z:RAPA.z/WORLD_SCALE-52,h:13,r1:94,r2:125,clear:32,arrivalRadius:38},
  {id:'maya',name:'库库尔坎金字塔',x:-1780,z:1010,r1:94,r2:147,clear:56,arrivalRadius:79},
  // 美洲：峡谷聚落、农牧带、南湾交通枢纽
  { id:'mesa', name:'台地石城', x:-1290,z:481,r1:82,r2:162,clear:34 },
  { id:'farm', name:'农场', x:-1020,z:1520,r1:112,r2:200,clear:24 },
  { id:'runway', name:'机场', x:PORT_X/WORLD_SCALE,z:rHarbor-470,seg:100,r1:62,r2:128,clear:0 },
  { id:'harbor', name:'港口', x:PORT_X/WORLD_SCALE,z:rHarbor-62,r1:76,r2:157,h:3,clear:27,ang:0 },
  { id:'lighthouse', name:'灯塔', x:Math.sin(LIGHT_ANG)*(rLight-20),z:Math.cos(LIGHT_ANG)*(rLight-20),r1:31,r2:80,h:5,clear:48,ang:LIGHT_ANG },
  // 非洲：沙海绿洲、稀树草原与海岸
  { id:'desert', name:'吉萨金字塔群',...DESERT,h:32,clear:GIZA[0].height,ang:2.98 },
  // 先过渡岩窟后山的坡地，再铺平两座神庙，避免坡脚盖住卢克索西北角。
  { id:'simbel', name:'阿布辛贝神庙',x:1370,z:950,r1:108*SIMBEL_SCALE,r2:145*SIMBEL_SCALE,h:45,clear:63*SIMBEL_SCALE,ang:Math.PI/2 },
  { id:'karnak', name:'卡纳克神庙',x:AVENUE.x,z:AVENUE.z-142*AVENUE.scale,
    scale:AVENUE.scale,r1:190,r2:280,seg:114,h:32,clear:84,ang:0,arrivalRadius:184 },
  { id:'luxor', name:'卢克索神庙',x:AVENUE.x,z:AVENUE.z+149*AVENUE.scale,
    scale:AVENUE.scale,r1:164,r2:254,seg:136,h:32,clear:74,ang:Math.PI,arrivalRadius:178 },
  { id:'mosque', name:'穹顶大殿',x:320,z:1070,scale:2,r1:178,r2:280,h:16,clear:120,ang:0,arrivalRadius:142 },
  { id:'savanna', name:'草原村寨',x:1190,z:1330,r1:95,r2:158,clear:23 },
  { id:'beach', name:'沙滩',x:Math.sin(BEACH_ANG)*(rBeach-64),z:Math.cos(BEACH_ANG)*(rBeach-64),r1:144,r2:223,h:1.6,clear:18,ang:BEACH_ANG },
  ...GROTTOES,
];
[AVENUE,DESERT].forEach(scaleRegion);
const SITE = {};
for (const s of SITES) {
  if(!s.court) scaleRegion(s);
  if (s.id==='desert' || s.id==='moai') { s.r1*=WORLD_SCALE; s.r2*=WORLD_SCALE; }
  if (s.h === undefined) s.h = baseHeight(s.x, s.z) + (s.lift || 0);
  SITE[s.id] = s;
}

// 东侧栈桥的落脚点，快艇初始停在栈桥外侧。
const JET_DOCK={id:'jetDock',name:'快艇码头',x:SITE.harbor.x+50,z:SITE.harbor.z+132,
  h:2.8,r1:6,arrivalRadius:0,ang:-Math.PI/2};
const JET_BERTH={x:JET_DOCK.x+9,z:JET_DOCK.z-5,h:SEA,yaw:SITE.harbor.ang};

// 城郭内外岸对齐地形网格，水位、落脚判定、地图和水面共用这段河床。
const MOAT={inner:7*CELL,outer:10*CELL,level:SITE.japan.h-3.2};
function castleRadius(x,z) {
  return Math.max(Math.abs(x-SITE.japan.x),Math.abs(z-SITE.japan.z));
}

// 从北桥以外的林口上山。第三列是相对本丸的高差，折返段之间留有自然山脊。
const INARI_PATH=(()=>{
  const site=SITE.japan;
  const controls=[
    [-56,-158,0],[-56,-190,0],[-72,-211,6],[-153,-226,25],
    [-189,-240,33],[-193,-260,39],[-165,-275,47],[-74,-282,68],
    [-49,-299,74],[-54,-318,80],[-85,-329,88],[-179,-335,107],
    [-210,-352,114],[-207,-374,120],[-185,-387,126],[-140,-390,133],
    [-119,-402,137],[-119,-425,137]
  ].map(([x,z,h])=>new THREE.Vector3(site.x+x,site.h+h,site.z+z));
  const curve=new THREE.CatmullRomCurve3(controls);
  const points=curve.getSpacedPoints(Math.ceil(curve.getLength()/1.6));
  return points.map((p,i)=>{
    const a=points[Math.max(i-1,0)], b=points[Math.min(i+1,points.length-1)];
    return {x:p.x,z:p.z,h:p.y,angle:Math.atan2(a.x-b.x,a.z-b.z)};
  });
})();
const INARI={id:'inari',name:'千本鸟居',x:INARI_PATH[10].x,z:INARI_PATH[10].z,r1:10};
function inariDistance(x,z) {
  const dx=x-SITE.japan.x, dz=z-SITE.japan.z;
  if(dx<-268 || dx>10 || dz>-148 || dz<-482) return Infinity;
  let d=Infinity;
  for(const p of INARI_PATH) d=Math.min(d,(x-p.x)**2+(z-p.z)**2);
  return Math.sqrt(d);
}

function shapeCastleGround(h,x,z) {
  const r=castleRadius(x,z);
  if(r>510) return h;
  if(r>MOAT.inner && r<MOAT.outer) return SITE.japan.h-9;
  if(z>SITE.japan.z-165) return h;
  let best=50*50, nearest;
  for(const p of INARI_PATH) {
    const d=(p.x-x)**2+(p.z-z)**2;
    if(d<best) { best=d; nearest=p; }
  }
  if(!nearest) return h;
  const end=INARI_PATH[INARI_PATH.length-1];
  const terrace=1-smoothstep(19,45,Math.hypot(x-end.x,z-end.z));
  return lerp(lerp(nearest.h,h,smoothstep(20,49,Math.sqrt(best))),end.h,terrace);
}

// 各区道路的端点落在聚落入口，避免线路穿过水面或房屋。
const gatePoint = (site,x,z) => [site.x+x,site.z+z];
const courtPoint=(x,z)=>gatePoint(CHINA_COURT,x,z);
const BAMBOO_GROVE={name:"北门竹林",x:CHINA_COURT.x+80,z:CHINA_COURT.z-219,rx:122,rz:76};
function bambooRadius(x,z) {
  const g=BAMBOO_GROVE;
  const dx=(x-g.x)/g.rx, dz=(z-g.z)/g.rz;
  if(Math.abs(dx)>1.3 || Math.abs(dz)>1.3) return Infinity;
  return Math.hypot(dx,dz)+.23*(vnoise(x*.034,z*.034)-.5);
}
// 从北门向林中蜿蜒，观察点落在小径中段。
const bambooControls=[[105,-143],[105,-163],[96,-180],[80,-201],[80,-219],[89,-240],[85,-260],[67,-282],[62,-305]].map(([x,z])=>courtPoint(x,z));
const bambooPath=new THREE.SplineCurve(bambooControls.map(([x,z])=>new THREE.Vector2(x,z)))
  .getPoints(40).map(p=>p.toArray());
const ROADS = [
  [gatePoint(SITE.castle,0,105),planPoint(-1158,-963),planPoint(-1248,-895),planPoint(-1250,-850),gatePoint(SITE.town,0,-28)],
  [gatePoint(SITE.town,0,35),planPoint(-1250,-550),planPoint(-1320,-452),gatePoint(SITE.rome,0,-76)],
  [gatePoint(SITE.village,30,-81),planPoint(-1604,-695),planPoint(-1540,-730),gatePoint(SITE.town,-30,0)],
  [planPoint(-1540,-730),gatePoint(SITE.windmill,24,42)],
  [gatePoint(SITE.town,30,0),planPoint(-1080,-730),planPoint(-1025,-637),gatePoint(SITE.lakeVillage,-60,-32)],
  // 东西贯通的主路连接发射场与天守阁，南环路沿水景庭院外缘绕行。
  [gatePoint(SITE.launch,0,42),planPoint(205,-482),planPoint(236,-451),planPoint(347,-451),
    planPoint(518,-488),planPoint(694,-489),planPoint(862,-456),courtPoint(-291,92),courtPoint(-205,92),courtPoint(-150,92),courtPoint(-42,92),courtPoint(0,92),courtPoint(105,92),courtPoint(178,92),courtPoint(342,92),planPoint(1300,-475),planPoint(1362,-660),gatePoint(SITE.japan,0,159)],
  [gatePoint(SITE.pagoda,0,36),courtPoint(-150,92)],
  [gatePoint(SITE.garden,0,65),courtPoint(0,92),gatePoint(SITE.haiyan,-40,-52)],
  [gatePoint(SITE.qiniandian,0,51),courtPoint(178,92)],
  [gatePoint(SITE.garden,52,-55),courtPoint(105,-55),courtPoint(105,92)],
  [courtPoint(-205,92),courtPoint(-205,225),courtPoint(-125,225),courtPoint(-42,225),courtPoint(-42,92)],
  [courtPoint(-125,225),gatePoint(SITE.dashuifa,0,46)],
  [courtPoint(-42,225),courtPoint(-42,267)],
  [courtPoint(105,-143),courtPoint(105,-55)],
  bambooPath,
  [courtPoint(-42,174),gatePoint(SITE.haiyan,-50,0)],
  [gatePoint(SITE.mesa,-52,52),planPoint(-1420,623),planPoint(-1502,702),planPoint(-1510,834),planPoint(-1348,1130),planPoint(-1180,1332),gatePoint(SITE.farm,0,-84)],
  [gatePoint(SITE.farm,0,82),planPoint(-916,1708),planPoint(-813,1794),[PORT_X, SITE.runway.z-115]],
  [[PORT_X+55,SITE.runway.z-110],[PORT_X+55,SITE.runway.z+97],
    [PORT_X+77,SITE.runway.z+196],[PORT_X+25,SITE.harbor.z-102],[PORT_X+25,SITE.harbor.z+42]],
  [gatePoint(SITE.mosque,0,59*SITE.mosque.scale),planPoint(320,1160),planPoint(405,1160),planPoint(570,1010),planPoint(623,885),planPoint(680,794),planPoint(873,777),planPoint(1000,783),planPoint(1160,753),planPoint(1375,670),planPoint(1450,618),planPoint(1560,580),planPoint(1560,385),gatePoint(SPHINX,0,53),gatePoint(SPHINX,0,33)],
  [planPoint(1450,618),planPoint(1485,748),planPoint(1470,866),planPoint(1720,866)],
  [[SITE.simbel.x+40*SIMBEL_SCALE,SITE.simbel.z],[1470*WORLD_SCALE,SITE.simbel.z],planPoint(1470,866)],
  [[AVENUE.x,SITE.karnak.z+74*AVENUE.scale],[AVENUE.x,AVENUE.z],[AVENUE.x,SITE.luxor.z-67*AVENUE.scale]],
  [planPoint(1000,783),planPoint(1073,948),planPoint(1050,1158),planPoint(1150,1260),gatePoint(SITE.savanna,-24,-58)],
  [gatePoint(SITE.savanna,44,44),planPoint(1256,1385),planPoint(1415,1446),planPoint(1560,1475),[SITE.beach.x-106,SITE.beach.z-98]]
];
ROADS.push([[PORT_X,SITE.runway.z-115],[PORT_X+55,SITE.runway.z-110]]);
ROADS.push([[PORT_X+15,SITE.runway.z+6],[PORT_X+55,SITE.runway.z+6]]);
function nearRoad(x,z,margin=10) {
  for (const road of ROADS) for (let i=1;i<road.length;i++) {
    const a=road[i-1], p=road[i];
    if (x<Math.min(a[0],p[0])-margin || x>Math.max(a[0],p[0])+margin ||
        z<Math.min(a[1],p[1])-margin || z>Math.max(a[1],p[1])+margin) continue;
    if (distSeg(x,z,a[0],a[1],p[0],p[1])<margin) return true;
  }
  return false;
}

function distSeg(x, z, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(x - ax - vx * t, z - az - vz * t);
}

function siteDistance(s, x, z) {
  if(s.id==='japan') return castleRadius(x,z);
  return s.seg ? distSeg(x, z, s.x, s.z + s.seg, s.x, s.z - s.seg) : Math.hypot(x - s.x, z - s.z);
}

function siteBlend(s, x, z) {
  const d = siteDistance(s, x, z);
  return d >= s.r2 ? 0 : 1 - smoothstep(s.r1, s.r2, d);
}

function applySites(h, x, z) {
  if(z>SITE.karnak.z && z<SITE.luxor.z) h=lerp(32,h,smoothstep(55,130,Math.abs(x-AVENUE.x)));
  const edge=courtDistance(x,z);
  if(edge<95) h=lerp(CHINA_COURT.h,h,smoothstep(22,95,edge));
  const margin=gizaMargin(x,z);
  if(margin<160) h=lerp(h,SITE.desert.h,(1-smoothstep(56,160,margin))*smoothstep(0,4,h));
  for (const s of SITES) {
    // 院内平地共用园区标高，避免相邻院落的过渡坡重复压低山寺台基。
    if(s.grotto || (s.court && s!==SITE.pagoda)) continue;
    if (Math.abs(x-s.x) > s.r2 || Math.abs(z-s.z) > s.r2+(s.seg || 0)) continue;
    // 翡翠湖东岸只抬升干地，保留湖盆和原有水线。
    let w = siteBlend(s, x, z);
    if(s===SITE.mosque && w>0) w*=smoothstep(1+LAKE_SHORE,1.1,lakeDist(LAKES[1],x,z));
    if (w > 0) h = lerp(h, s.h, w);
  }
  // 邻近站点的缓坡不延伸到塔基下方，留出一个网格的插值余量。
  if(margin<46) h=lerp(SITE.desert.h,h,smoothstep(22,46,margin));
  // 岩窟的后山直接融入沙丘。保留前方石像、内殿和西侧道路的原始标高。
  const back=(SITE.simbel.x-x)/SIMBEL_SCALE,side=(z-SITE.simbel.z)/SIMBEL_SCALE;
  if(back>-16 && back<158 && Math.abs(side)<136) {
    const toe=1-smoothstep(0,1,Math.hypot((back-48)/109,side/131));
    const ridge=28*SIMBEL_SCALE*toe*smoothstep(-1,39,back+.4*Math.abs(side));
    const tunnel=smoothstep(38,62,back+.89*Math.max(0,Math.abs(side)-8));
    h+=ridge*tunnel*
      (1+.14*(fbm(x/WORLD_SCALE*.021,z/WORLD_SCALE*.023,3)-.5));
  }
  // 马丘比丘北端的双峰。南侧山鞍留给石城，陡壁一直延伸到山谷。
  const mx=x-SITE.machu.x,mz=z-SITE.machu.z;
  if(Math.abs(mx)<360 && mz<-128 && mz>-550) {
    const ridge=(cx,cz,rx,rz)=>Math.max(0,1-Math.hypot((mx-cx)/rx,(mz-cz)/rz));
    const crest=Math.max(1.0*ridge(35,-259,119,125),0.65*ridge(-63,-227,89,96),
      0.52*ridge(138,-293,105,126),0.71*ridge(-173,-359,145,171));
    const ribs=ridged(x/WORLD_SCALE*0.031,z/WORLD_SCALE*0.018,4);
    h+=smoothstep(0,0.94,crest)*(164+57*ribs);
  }
  // 港池向外海逐渐加深，保障三条栈桥外侧都有水。
  const port = SITE.harbor, dz = z-port.z;
  if (dz>45 && Math.abs(x-port.x)<195) {
    const channel = (1-smoothstep(101,191,Math.abs(x-port.x)))*smoothstep(45,95,dz);
    h = lerp(h,Math.min(h,-7),channel);
  }
  return h;
}

// ---------- 河流：雪山源头 → 镜湖 → 翡翠湖 → 大海，水面一路从高到低 ----------
const RIVER_HW = 34*WORLD_SCALE;        // 河道半宽
const RIVER_DEPTH = 4.2;    // 河床比水面低多少（要低于海浪最低点，河口才不会被浪花露出河床）
const RIVER_BANK = 34*WORLD_SCALE;      // 河岸向自然地形过渡的宽度
const RIVER_MAX_DROP = 2.0; // 每个采样间隔允许的最大落差（落差太陡时河床在高度网格上会被切得坑坑洼洼，轮船开不过去）
// 三段河道首尾相接：上游从雪山山谷流进镜湖，中游从镜湖流进翡翠湖，下游从翡翠湖注入大海。
// 每一段的起点都落在上游水体的岸边、终点落在下游水体的岸边，所以整条水系是连通的。
const RIVER_SEGS = [
  [[-745,-1835],[-647,-1744],[-478,-1714],[-315,-1680],[-264,-1520],[-412,-1360],[-340,-1230],[-432,-1040],[-395,-900]],
  [[-580,-252],[-665,-89],[-816,94],[-918,208],[-879,352],[-1022,484],
    [-1000,637],[-794,703],[-758,843],[-615,940],[-387,990]],
  [[-23,1270],[128,1414],[212,1546],[157,1745],[315,1943],[264,2189],[370,2496],[430,2740]],
].map(segment=>segment.map(([x,z])=>planPoint(x,z)));

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

// 沿河道采样。s 为水面高度：整条水系顺流单调不增，并且与两端的湖面、海面齐平，
// 所以河面、湖面、海面首尾相接、没有台阶，轮船可以从源头一路开到海里。
const RIVER_OUTLET = 10;  // 出湖后水面从湖面高度缓缓降下来的采样点数（约 180 米的缓坡）
const RIVER_INLET = 12;   // 入湖 / 入海前水面平滑降到下游水面的采样点数（约 216 米）
const RIVER = [];
(function () {
  for (let si = 0; si < RIVER_SEGS.length; si++) {
    const ctrl = RIVER_SEGS[si];
    const pts = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      const p0 = ctrl[Math.max(i - 1, 0)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(i + 2, ctrl.length - 1)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / (9*WORLD_SCALE)));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        pts.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
      }
    }
    pts.push(ctrl[ctrl.length - 1]);
    // 下游端的水位：注入下游的湖面或海面
    const down = si < RIVER_SEGS.length - 1 ? LAKES[si].level : SEA;
    const first=RIVER.length;
    // 河面水带最后一个采样点：水面到这里必须已经降到下游水面（否则水带末端会高出湖面圆盘，两层水面互相闪烁）。
    // 岸线带噪声、不是单调的，所以从河段末尾往回找「最后一个还在湖面范围之外」的采样点。
    // 注意只认下游那个湖，不能用 lakeZoneAt（河段起点的采样点在上游湖的岸带里）
    let zLast = pts.length - 1;
    if (si < RIVER_SEGS.length - 1) {
      for (let i = pts.length - 1; i >= 0; i--) if (lakeDist(LAKES[si], pts[i][0], pts[i][1]) >= LAKE_HOLD) { zLast = i; break; }
    }
    // 上游端的水位：接上一段的湖面；第一段没有上游，就取源头处的地面高度（泉眼）
    let s = si === 0 ? Math.min(baseHeight(pts[0][0], pts[0][1]),down+(zLast-1)*RIVER_MAX_DROP) : LAKES[si - 1].level;
    let prevS = s, out = 0, outLevel = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      // 源头（第一段的上游端）由窄变宽，像一眼泉水
      const hw = si === 0 ? RIVER_HW * clamp(0.75 + i * 0.12, 0.75, 1) : RIVER_HW;
      const lk = lakeZoneAt(p[0], p[1]);
      if (lk) {
        // 采样点落在湖的势力范围内：水面就是湖面（不能按湖床高度算，否则河面会在湖里提前下降，
        // 湖与河之间出现断崖，轮船就开不过去了；湖面圆盘也会悬在河面上方）
        s = lk.level;
        out = 0; outLevel = lk.level;
      } else {
        if (i > 0) {
          const hn = baseHeight(p[0], p[1]);
          // 顺流单调不增；每 9 米最多降 RIVER_MAX_DROP；不低于下游水面
          s = Math.max(down, Math.min(s, Math.max(hn, s - RIVER_MAX_DROP)));
        }
        // 入湖 / 入海前：水面平滑降到下游水面（没有台阶）
        const left = zLast - i;
        if (left < RIVER_INLET) {
          const w = 1 - Math.max(left, 0) / RIVER_INLET;
          s = Math.min(s, lerp(s, down, w * w));
        }
        // 刚出湖：水面从湖面高度缓缓降下来，不在湖口处直接掉下去
        if (outLevel > s) {
          out++;
          const w = Math.min(1, out / RIVER_OUTLET);
          s = lerp(outLevel, s, w * w);
        }
      }
      s = Math.min(prevS, s);   // 顺流单调不增
      prevS = s;
      RIVER.push({ index:RIVER.length, x: p[0], z: p[1], s, wet: !lakeCoverAt(p[0], p[1]), hw, head: si === 0 && i === 0, seg: si });
    }
    // 按河道弧长重新分配落差。湖岸和入海后的水位必须保持齐平。
    let start=first, end=RIVER.length-1;
    while(start<end && !RIVER[start].wet) start++;
    while(end>start && (!RIVER[end].wet || RIVER[end-1].s===down)) end--;
    const arc=[0];
    for(let i=start+1;i<=end;i++) {
      const p=RIVER[i], q=RIVER[i-1];
      arc.push(arc[i-start-1]+Math.hypot(p.x-q.x,p.z-q.z));
    }
    for(let i=start+1;i<end;i++) {
      const p=RIVER[i], grade=lerp(RIVER[start].s,down,arc[i-start]/arc[end-start]);
      const elevation=lerp(p.s,grade,si===0?0.96:0.91);
      p.s=clamp(elevation,RIVER[i-1].s-RIVER_MAX_DROP,down+(end-i)*RIVER_MAX_DROP);
    }
  }
})();

// 河段只登记到影响范围内的格子。地图、地形和实时水位查询共用索引。
const RIVER_TILE = 128, RIVER_COLS = Math.ceil(WORLD/RIVER_TILE);
const riverCells = new Array(RIVER_COLS*RIVER_COLS);
const riverTile = v => Math.floor((v+HALF)/RIVER_TILE);
for (const p of RIVER) {
  const range = (p.seg===1 ? 260 : p.seg===0 ? 185 : 85)*WORLD_SCALE;
  for (let j=riverTile(p.z-range); j<=riverTile(p.z+range); j++) {
    for (let i=riverTile(p.x-range); i<=riverTile(p.x+range); i++) {
      (riverCells[i+j*RIVER_COLS] ??= []).push(p);
    }
  }
}
function riverAt(x,z,range=85*WORLD_SCALE) {
  const points = riverCells[riverTile(x)+riverTile(z)*RIVER_COLS];
  if (!points) return null;
  let closest, best = range*range;
  for (const p of points) {
    const dx = x-p.x, dz = z-p.z, d = dx*dx+dz*dz;
    if (d<best) { best=d; closest=p; }
  }
  if(!closest) return null;
  // 河道内按折线投影插值，船底与河床不再每隔一个采样点跳一次高度。
  if(best>(90*WORLD_SCALE)**2) return {d:Math.sqrt(best),p:closest};
  let point=closest;
  for(const i of [closest.index-1,closest.index+1]) {
    const q=RIVER[i];
    if(!q || q.seg!==closest.seg) continue;
    const dx=q.x-closest.x,dz=q.z-closest.z;
    const f=clamp(((x-closest.x)*dx+(z-closest.z)*dz)/(dx*dx+dz*dz),0,1);
    const d=(x-closest.x-dx*f)**2+(z-closest.z-dz*f)**2;
    if(d<best) {
      best=d;
      point={...closest,x:closest.x+dx*f,z:closest.z+dz*f,
        s:lerp(closest.s,q.s,f),hw:lerp(closest.hw,q.hw,f)};
    }
  }
  return {d:Math.sqrt(best),p:point};
}

// 河流切入红砂岩高台。河床外先留滩地，两级陡崖之间形成较缓的岩台。
function carveGorge(h,x,z,r) {
  const weight = zoneWeight(CANYON,x,z);
  if (!weight || r.p.seg!==1) return h;
  const d = r.d/WORLD_SCALE+(fbm(x/WORLD_SCALE*0.012,z/WORLD_SCALE*0.012,2)-0.5)*43;
  const profile = 0.11*smoothstep(50,80,d)+0.49*smoothstep(80,107,d)
    +0.08*smoothstep(107,148,d)+0.32*smoothstep(148,178,d);
  return lerp(h,lerp(r.p.s+1.2,h,profile),weight);
}

// 河道横剖面：中间是河床，两岸略高于水面，再过渡到自然地形。
// 入海段水面与海面齐平，河岸也跟着一路沉到海面以下（否则河口两侧会在海里露出一道沙埂）
function riverShape(h, d, s, hw) {
  if (d >= hw + RIVER_BANK) return h;
  const lip = smoothstep(-0.6, 2.4, s);            // 离海平面越高，河岸高出水面越多
  const bed = s - RIVER_DEPTH, top = s + 0.9 * lip;
  if (d <= hw) return lerp(bed, top, smoothstep(hw * 0.5, hw, d));
  const t = smoothstep(hw, hw + RIVER_BANK, d);
  return Math.max(lerp(top, h, t), lerp(s + 0.6 * lip, h, t));   // 堤：贴近河岸的一圈始终高于水面
}

// 当地水面高度：湖里是湖面，河里是河面，其余是海面。整片水域共用这一个查询，
// 轮船搁浅判定、镜头防穿水、飞机最低飞行高度都靠它。
// 湖的判定用整个湖面范围（lakeZoneAt）而不是湖盆（lakeAt）：岸坡脚下地面还低于湖面，
// 那里看得见水，船要是被当成干地就会撞上隐形墙。
function waterLevelAt(x, z) {
  const radius=castleRadius(x,z);
  if(radius>MOAT.inner && radius<MOAT.outer) return MOAT.level;
  const l = lakeZoneAt(x, z);
  if (l) return l.level;
  const r = riverAt(x, z);
  if (r && r.d < r.p.hw + 6) return r.p.s;
  return SEA;
}

// 站点平整可能把湖堤挖穿（站点地面比湖面低，湖水就会漫过去、湖面圆盘悬在半空）。
// 这里补一道下限：岸线到堤外沿之间始终高于水面。只会垫高、不会压低站点地面。
function lakeGuard(h, x, z) {
  for (const l of LAKES) {
    const d = lakeDist(l, x, z);
    if (d > 1 && d < LAKE_END) h = Math.max(h, lakeShape(h, d, l));
  }
  return h;
}

// ---------- 高度网格 ----------
const H = new Float32Array(N1 * N1);
const RD = new Float32Array(N1 * N1).fill(1e9);    // 每个网格点到最近河道的距离（只在河道附近有效）
const RS = new Float32Array(N1 * N1).fill(-1e9);   // 河道附近的水面高度
for (let iz = 0; iz < N1; iz++) {
  for (let ix = 0; ix < N1; ix++) {
    const i = iz * N1 + ix, x = -HALF + ix * CELL, z = -HALF + iz * CELL;
    let h = lakeGuard(applySites(baseHeight(x, z), x, z), x, z);
    const r = riverAt(x,z,(z<-1100*WORLD_SCALE?185:zoneWeight(CANYON,x,z)>0 ? 260 : 85)*WORLD_SCALE);
    if (r) {
      if(r.p.seg===0 && r.d>RIVER_HW) {
        const valley=r.p.s+(r.d-RIVER_HW)*.6/WORLD_SCALE;
        h=lerp(Math.min(h,valley),h,smoothstep(65,174,r.d/WORLD_SCALE));
      }
      h = carveGorge(h,x,z,r);
      RD[i] = r.d; RS[i] = r.p.s;
      const sh = riverShape(h, r.d, r.p.s, r.p.hw);
      // 入湖、入海只疏通浅处。河床不能抬高原有深水区，也不向海中延伸河堤。
      h = lakeAt(x,z) || (r.p.s<=SEA && h<=SEA) ? Math.min(h,sh) : sh;
    }
    // 在峡谷切坡之后开凿，背壁藏入山体，前坪在河滩前收口。
    if(r && r.p.seg===1 && r.d>RIVER_HW+12 && x< -1500) {
      for(const s of GROTTOES) {
        const u=Math.abs(z-s.z),v=x-s.x;
        if(u>s.span+44 || v< -66 || v>92) continue;
        const w=(1-smoothstep(s.span+9,s.span+44,u))*smoothstep(-66,-23,v)*
          (1-smoothstep(58,92,v))*smoothstep(RIVER_HW+12,RIVER_HW+31,r.d);
        h=lerp(h,s.h,w);
      }
    }
    H[i] = shapeCastleGround(h,x,z);
  }
}

// 山路附近做局部整坡；保护聚落平地、岸坡和河床。
function gradeRoads() {
  const cells = [];
  for (let iz=3; iz<SEG-2; iz++) for (let ix=3; ix<SEG-2; ix++) {
    const x=ix*CELL-HALF, z=iz*CELL-HALF, i=iz*N1+ix;
    if (H[i]<10 || RD[i]<90 || !nearRoad(x,z,50) || lakeZoneAt(x,z)) continue;
    if (SITES.some(s=>siteDistance(s,x,z)<s.r1+12)) continue;
    cells.push([i,nearRoad(x,z,23) ? 0.86 : 0.32]);
  }
  const before = H.slice();
  for (let pass=0; pass<5; pass++) {
    before.set(H);
    for (const [i,w] of cells) {
      let sum=0;
      for (let j=-2; j<=2; j++) for (let k=-2; k<=2; k++) sum+=before[i+j*N1+k];
      H[i]=lerp(before[i],sum/25,w);
    }
  }
}
gradeRoads();

// 到最近河道的距离（取最近的网格点，够用）
function riverDist(x, z) {
  const ix = clamp(Math.round((x + HALF) / CELL), 0, SEG), iz = clamp(Math.round((z + HALF) / CELL), 0, SEG);
  return RD[iz * N1 + ix];
}

// 河面高度（不在河道附近时返回 -1e9）
function riverSurface(x, z) {
  const ix = clamp(Math.round((x + HALF) / CELL), 0, SEG), iz = clamp(Math.round((z + HALF) / CELL), 0, SEG);
  return RS[iz * N1 + ix];
}

// 火山口底部与口沿的实际高度（网格插值后）
VOLCANO.floor = getHeight(VOLCANO.x, VOLCANO.z);
VOLCANO.rim = 0;
for (let a = 0; a < 6.283; a += 0.2) {
  VOLCANO.rim = Math.max(VOLCANO.rim, getHeight(VOLCANO.x + Math.sin(a) * VOLCANO.cr, VOLCANO.z + Math.cos(a) * VOLCANO.cr));
}

function getHeight(x, z) {
  const fx = clamp((x + HALF) / CELL, 0, SEG - 1e-6), fz = clamp((z + HALF) / CELL, 0, SEG - 1e-6);
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const i = iz * N1 + ix;
  const a = H[i], b = H[i + 1], c = H[i + N1], d = H[i + N1 + 1];
  // 地面、道路与碰撞共用渲染网格的对角线，陡壁处也不会悬空。
  return tx+tz<=1 ? a+(b-a)*tx+(c-a)*tz : d+(c-d)*(1-tx)+(b-d)*(1-tz);
}

function getSlope(x, z) {
  const e = CELL;
  return Math.hypot((getHeight(x + e, z) - getHeight(x - e, z)) / (2 * e), (getHeight(x, z + e) - getHeight(x, z - e)) / (2 * e));
}

function forestDensity(x,z) {
  const patches = fbm(x/WORLD_SCALE*0.004+50,z/WORLD_SCALE*0.004+80,3);
  return clamp(0.7*patches + 0.52*forestMask(x,z) - 0.35*zoneWeight(STEPPE,x,z),0,1);
}

// 当前所在区域名称
function landformAt(x,z) {
  if(bambooRadius(x,z)<1) return BAMBOO_GROVE.name;
  if(Math.abs(x-JET_DOCK.x)<5 && Math.abs(z-JET_DOCK.z)<10) return JET_DOCK.name;
  for (const p of GIZA) if (Math.max(Math.abs(x-p.x),Math.abs(z-p.z))<p.base/2+27) return p.name;
  if (Math.hypot(x-SPHINX.x,z-SPHINX.z)<41*SPHINX.scale) return SPHINX.name;
  if (Math.abs(x-AVENUE.x)<24*AVENUE.scale && z>SITE.karnak.z+75*AVENUE.scale && z<SITE.luxor.z-78*AVENUE.scale) return '狮身像大道';
  if (siteDistance(SITE.karnak,x,z)<SITE.karnak.r1) return SITE.karnak.name;
  if (rapaHeight(x,z)>0 && getHeight(x,z)>0) return '摩艾石像岛';
  if (inariDistance(x,z)<17) return '千本鸟居 · 稻荷参道';
  if(courtDistance(x,z)<=0) {
    let nearest, best=Infinity;
    for(const site of SITES) if(site.court) {
      const d=siteDistance(site,x,z);
      if(d<best && d<=Math.max(site.r1,site.arrivalRadius||0)+1) { best=d; nearest=site; }
    }
    if(nearest) return nearest.id==="haiyan"?"西洋楼 · 海晏堂":nearest.name;
    return CHINA_COURT.name;
  }
  for (const s of SITES) if (!s.court && siteDistance(s,x,z)<s.r1+24) return s.name;
  if (Math.hypot(x-FUJI.x,z-FUJI.z)<FUJI.rx*0.87) return FUJI.name;
  const lake = lakeAt(x,z);
  if (lake) return lake.name;
  if (Math.hypot(x-VOLCANO.x,z-VOLCANO.z)<VOLCANO.isle*0.83) return '火山岛';
  if (zoneWeight(CANYON,x,z)>0.47) return CANYON.name;
  if (riverDist(x,z)<RIVER_HW+8) return '河谷';
  const h = getHeight(x,z);
  if (h<0) return '海洋';
  if (h<3.2) return '沙滩';
  if(snowCover(x,z,h)>.2) return SNOW_PEAKS.find(m=>Math.hypot((x-m.x)/m.rx,(z-m.z)/m.rz)<1.04)?.name||'雪山';
  if (desertMask(x,z)>0.35) return '沙丘';
  if (jungleMask(x,z)>0.4) return '热带雨林';
  if (zoneWeight(STEPPE,x,z)>0.43) return STEPPE.name;
  if (zoneWeight(SAVANNA,x,z)>0.43) return SAVANNA.name;
  if (h>123) return '高地';
  for (const f of FORESTS) if (zoneWeight(f,x,z)>0.43) return f.name;
  return forestDensity(x,z)>0.45 ? '森林' : '草原';
}
function regionAt(x,z) {
  const label = landformAt(x,z);
  if(courtDistance(x,z)<=0) return label===CHINA_COURT.name?'亚洲 · '+label:CHINA_COURT.name+' · '+label;
  return label==='海洋' ? label : districtAt(x,z).name + ' · ' + label;
}
