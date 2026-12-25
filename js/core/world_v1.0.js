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
// 云霁北坡的积冰盆地与三条入海冰舌。地形、水深、滑雪和地图共用高度网格。
const NORTH_ICE={id:'icefield',name:'云霁冰原',x:-560,z:-4550,arrivalRadius:0,ang:Math.PI,
  tongues:[
    {x:-1550,width:385,advance:184},
    {x:-485,width:534,advance:339},
    {x:540,width:335,advance:152}
  ]};
// 三处冰流共享连续的弧形海岸。相邻冰缘叠加成缓湾，避免独立条带的平头与直角。
function iceFront(x) {
  const u=(x-NORTH_ICE.x)/1870;
  let edge=4890-495*u*u+114*(fbm(x*.0032,11,3)-.5)+24*(vnoise(x*.019,35)-.5);
  for(const g of NORTH_ICE.tongues) edge+=g.advance*Math.exp(-(((x-g.x)/g.width)**2));
  return edge;
}
function iceRegion(x,z) {
  return z< -3760 && z> -6310 && x> -2740 && x<1640;
}
function polarCover(x,z,h) {
  if(!iceRegion(x,z) || h< -10) return 0;
  const u=(x-NORTH_ICE.x)/2030;
  const edge=3850+445*u*u+108*(vnoise(x*.004,z*.004)-.5);
  return smoothstep(edge,edge+210,-z)*(1-smoothstep(.85,1.04,Math.abs(u)))*
    smoothstep(-10,0,h);
}
const ICE_FLOES=(()=>{
  const rng=mulberry32(49417),blocks=[];
  for(let i=0;i<32;i++) {
    const x=-1930+rng()*2790,n=iceFront(x)+87+245*rng()**2;
    if(blocks.some(f=>Math.hypot(x-f.x,n-f.n)<112)) continue;
    blocks.push({x,n,r:19+rng()**2*36,h:3+13*rng()**2});
  }
  return blocks;
})();
function glacierHeight(h,x,z) {
  if(!iceRegion(x,z)) return h;
  const n=-z, u=(x-NORTH_ICE.x)/1870;
  const grain=fbm(x*.012,z*.012,3)-.5, swell=fbm(x*.0026,z*.0026,3)-.5;
  const edge=iceFront(x), inland=edge-n+10*grain;
  const weight=smoothstep(3840,4300,n)*(1-smoothstep(.62,1.03,Math.abs(u)));
  const t=clamp((n-4160)/Math.max(260,edge-4160),0,1);
  const fissure=1-smoothstep(.02,.22,Math.abs(Math.sin(inland*.073+x*.019+grain*4)));
  const flow=1.5*Math.sin(x*.045+grain*5+swell*8)+10*grain-4*fissure;
  const field=31+(1-t)*(116-64*u*u)+21*swell+flow*smoothstep(.25,.98,t);
  const apron=lerp(27,105,smoothstep(.36,.86,Math.abs(u)));
  let ice=lerp(-24,field,weight*smoothstep(-14,apron,inland));
  if(inland< -30) for(const f of ICE_FLOES) {
    if(Math.abs(x-f.x)>f.r*1.6 || Math.abs(n-f.n)>f.r*1.2) continue;
    const r=Math.hypot((x-f.x)*.83,n-f.n)/f.r+.23*grain;
    ice=Math.max(ice,lerp(f.h*(1+.38*grain),-24,smoothstep(.52,1.07,r)));
  }
  return Math.max(h,ice);
}

// 从冰原西端向北绕过冰岸，再向东北汇入外海。局部纵轴朝东北，横轴朝东南。
const FJORD={name:'云霁峡湾',x:-2040,z:-4620,grid:{x:-1440,z:-5020},
  landing:{x:-1950,z:-4420},path:[[0,0],[285,-124],[570,-86],[1130,122],[1470,164],[1910,65]]};
function fjordAxis(t) {
  const points=FJORD.path;
  for(let i=1;i<points.length;i++) {
    const [a,u]=points[i-1],[b,v]=points[i];
    if(t<=b) {
      const p=points[Math.max(0,i-2)],q=points[Math.min(points.length-1,i+1)];
      const f=clamp((t-a)/(b-a),0,1);
      return lerp(u,v,f*f*(3-2*f))+f*(1-f)*(b-a)*
        ((1-f)*(v-p[1])/(b-p[0])-f*(q[1]-u)/(q[0]-a));
    }
  }
  return points[points.length-1][1];
}
function fjordPoint(t,offset=0) {
  const d=fjordAxis(t)+offset;
  return {x:FJORD.x+.8*t+.6*d,z:FJORD.z-.6*t+.8*d};
}
function fjordZone(x,z) {
  return x> -2570 && x<60 && z> -6050 && z< -4080;
}
function fjordSection(x,z) {
  const u=x-FJORD.x,v=z-FJORD.z,t=.8*u-.6*v,d=.6*u+.8*v-fjordAxis(t);
  const r=Math.hypot(d,Math.min(0,t));
  const weight=(1-smoothstep(1500,1890,t))*(1-smoothstep(266,435,r));
  return {t,d,r,weight};
}
function fjordWeight(x,z) {
  return fjordZone(x,z)?fjordSection(x,z).weight:0;
}
function fjordHeight(h,x,z) {
  if(!fjordZone(x,z)) return h;
  const {t,d,r,weight}=fjordSection(x,z);
  if(!weight) return h;
  const grain=fbm(x*.016,z*.016,3)-.5,bend=fbm(x*.004,z*.004,3)-.5;
  const width=78+18*Math.sin(.008*t+.6)+65*smoothstep(340,1420,t)+18*bend;
  const shore=r-width-21*grain;
  const bed=-24+14*smoothstep(-56,0,shore);
  // 外侧山脊从主岛升起，在入口前收成圆岬。内岸直接衔接冰原。
  const outer=d<0,along=t+d*.21;
  const cape=smoothstep(-270,155,t)*(1-smoothstep(1050,1450,t+64*bend));
  const crest=127+36*Math.sin(along*.012)+24*Math.cos(along*.027)+79*bend;
  const foot=1-smoothstep(60+36*bend,(outer?266:214)+68*bend,shore);
  const ribs=ridged(x*.016,z*.008,3);
  const height=(outer?crest:86+32*bend)*(.77+.4*ribs)+24*grain;
  const ridge=lerp(-24,height,foot*smoothstep(-.12,.88,cape));
  // 内湾背后的缓坡将外侧岬角接回主岛，海口外保留真实海床深度。
  const saddle=lerp(-24,44+27*bend,1-smoothstep(75,306,Math.hypot(x+2190,z+4490)));
  const land=Math.max(h,ridge,saddle);
  const flank=smoothstep(-10,57+28*bend+16*ribs,shore);
  return lerp(h,lerp(Math.min(bed,land),land,flank),weight);
}

function snowLine(m,x,z) {
  const base=m===FUJI?220+43*summitGully(x,z):m.line;
  const line=base+18*((z-m.z)/m.rz)+33*(vnoise(x/WORLD_SCALE*.017,z/WORLD_SCALE*.017)-.5);
  if(m!==FUJI) return line;
  // 参道尽头的林间台地留在雪线下，避免沟槽里的积雪延伸到神社。
  const end=INARI_PATH[INARI_PATH.length-1];
  return Math.max(line,end.h+27-65*smoothstep(35,95,Math.hypot(x-end.x,z-end.z)));
}
function snowCover(x,z,h=getHeight(x,z),slope) {
  let ice=polarCover(x,z,h);
  const fjord=fjordWeight(x,z);
  if(fjord>0) {
    const cap=smoothstep(58,123,h+29*(vnoise(x*.027,z*.027)-.5));
    ice=lerp(ice,cap*(1-smoothstep(.76,2.5,slope??getSlope(x,z))),fjord);
  }
  if(z>-870*WORLD_SCALE || h<142 || ice===1) return ice;
  let depth=0;
  for(const m of SNOW_PEAKS) {
    const u=(x-m.x)/m.rx,v=(z-m.z)/m.rz,r=Math.hypot(u,v);
    if(r>1.04) continue;
    const line=snowLine(m,x,z);
    // 白笠山的岩雪过渡只在雪线下方，陡坡和火口内壁也连续覆雪。
    if(m===FUJI) return smoothstep(line-21,line,h);
    depth=Math.max(depth,smoothstep(line-21,line+16,h)*(1-smoothstep(.81,1.04,r)));
  }
  return Math.max(ice,depth*(1-0.94*smoothstep(1.32,2.42,slope??getSlope(x,z))));
}
// 每个湖都有自己的水面高度（level），都高于海平面：上游的湖高、下游的湖低，
// 湖水靠河流串起来，最后注入大海。depth 是湖心水深。
// 雪山谷地沿西北—东南方向展开，东南端接入原上游河槽。
const SOURCE_LAKE={x:-723,z:-1840,r:116,name:'云霁天池',level:203,depth:15};
const LAKES = [
  { x: -370, z: -550, r: 444, name: '镜湖', level: 13, depth: 6 },
  { x: -180, z: 1070, r: 404, name: '翡翠湖', level: 9, depth: 4 },
  SOURCE_LAKE,
];
LAKES.forEach(scaleRegion);
// 镜湖漩涡。方位角从 +Z 转向 +X，水面、观光船与可驾驶船共用半径和流速。
const WHIRL={x:LAKES[0].x,z:LAKES[0].z,r:220,core:36};
function whirlDrop(r) {
  if(r>=WHIRL.r) return 0;
  return 9*(1-smoothstep(85,WHIRL.r,r))/(1+(r/WHIRL.core)**2);
}
function whirlCurrent(r) {
  const strength=1-smoothstep(48,WHIRL.r,r);
  const scale=strength/Math.hypot(r,WHIRL.core);
  // 核心为有限角速度的旋转水团，径向速度平滑归零，船可自行驶出。
  return {spin:15*scale,pull:10*scale*r*smoothstep(8,42,r)};
}
const LAKE_BANK = 0.25;   // 湖堤向自然地形过渡的宽度（以湖半径为单位）

// 到湖心的归一化距离（带一点噪声，岸线才不是正圆）；< 1 表示在湖里
function lakeDist(l, x, z) {
  if(l===SOURCE_LAKE) {
    const dx=(x-l.x)/l.r,dz=(z-l.z)/l.r;
    if(Math.abs(dx)>2.6 || Math.abs(dz)>2.6) return 3;
    const u=.8*dx+.6*dz,v=(.8*dz-.6*dx)/.71;
    const r=Math.hypot(u,v);
    if(r>2.6) return 3;
    const a=Math.atan2(v,u);
    // 岬角只改变近岸水深，湖心和外围山坡保持平滑。
    const inlet=.09*Math.cos(3*a+.4)+.052*Math.sin(5*a-.8)+.034*Math.cos(8*a)
      +.16*(fbm(x*.013,z*.013,3)-.5);
    return r-inlet*smoothstep(.28,.94,r)*(1-smoothstep(1.1,1.85,r));
  }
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
  if(l===SOURCE_LAKE) {
    // 高处顺着岩坡切入，低处延长外坡，避免湖周出现等宽的水平堤。
    const shore=lerp(l.level-LAKE_EDGE_DEPTH,l.level+2.6,smoothstep(1,1.14,d));
    return lerp(shore,h,h>shore?smoothstep(1.04,1.9,d):smoothstep(1.34,2.55,d));
  }
  if (d >= LAKE_END) return h;
  const bank = lerp(l.level - LAKE_EDGE_DEPTH, top, smoothstep(1, 1 + LAKE_SHORE, d));   // 岸坡：岸线处连续
  const t = smoothstep(LAKE_HOLD, LAKE_END, d);
  return Math.max(lerp(bank, h, t), lerp(l.level + 0.6, h, t));   // 堤：贴近湖岸的一圈始终高于水面
}

// ---------- 火山岛（东北方海面上的一座海岛，火山坐落在岛中央） ----------
const VOLCANO = scaleRegion({ x: 3040, z: -2470, r: 415, h: 315, cr: 62, depth: 38, isle: 1040.5 });
const VOLCANO_RIM = VOLCANO.h * Math.pow(1 - VOLCANO.cr / VOLCANO.r, 1.7);   // 火山口沿的原始高度

// 岛缘的海湾、侧火山与放射状沟壑共用一套高度函数，供全岛简网格和局部细网格采样。
function volcanicRelief(x,z,r) {
  const V=VOLCANO,dx=x-V.x,dz=z-V.z,a=Math.atan2(dz,dx);
  const grain=fbm(dx*.019,dz*.019,4)-.5;
  const coast=7+61*Math.sin(5*a+.7)+32*Math.sin(9*a)+22*Math.cos(17*a)+44*grain;
  const shore=r+coast*smoothstep(1300,1620,r)*(1-smoothstep(1810,2050,r));
  const land=7+fbm(x*.003+2,z*.003+8,3)*12;
  let h=lerp(-24,land,smoothstep(0,.3,1-shore/V.isle));
  // 海风侵蚀的台地与锥形寄生火山，避开北侧村落。
  h+=smoothstep(920,1230,r)*(1-smoothstep(1450,1660,r))*
    (46*ridged(dx*.003,dz*.003,4)+9*grain);
  for(const [u,v,size,rise] of [[-740,-500,197,68],[885,285,210,74],[-190,1090,152,48],[-1090,195,126,41]]){
    const d=Math.hypot(dx-u,dz-v)/size;
    if(d<1.15) h+=rise*(1-smoothstep(.19,1.15,d+.09*grain)-.24*(1-smoothstep(0,.25,d)));
  }
  if(r<V.r){
    const bend=a+.071*Math.sin(r*.013+3*a)+.042*grain;
    const gully=Math.pow(.5+.5*Math.cos(17*bend+1.8*Math.sin(6*a)),4);
    const folds=11*Math.sin(8*bend)+6*Math.sin(29*bend)+17*grain-27*gully;
    const flank=smoothstep(V.cr*.86,249,r)*(1-smoothstep(560,V.r,r));
    const rim=(14*Math.sin(5*a)+7*Math.cos(13*a)+24*grain)*
      smoothstep(68,V.cr,r)*(1-smoothstep(V.cr,201,r));
    const cone=Math.min(V.h*Math.pow(1-r/V.r,1.7),VOLCANO_RIM);
    h+=cone+folds*flank+rim-V.depth*(1-smoothstep(32,V.cr,r));
  }
  return h;
}

// ---------- 沙漠与热带雨林 ----------
// 按面积收拢沙漠。规划坐标、世界坐标分别换算，建筑本身仍用原尺寸。
const DESERT_FACTOR=Math.sqrt(.75);
const DESERT_ORIGIN={x:1440,z:430};
const DESERT_EAST=170; // 规划坐标，地标、道路与沙丘统一东移
const DESERT = { x:DESERT_ORIGIN.x+DESERT_EAST,z:DESERT_ORIGIN.z, r1:337*DESERT_FACTOR, r2:412*DESERT_FACTOR };
function desertSite(x,z){
  return {x:DESERT_EAST+lerp(DESERT_ORIGIN.x,x,DESERT_FACTOR),z:lerp(DESERT_ORIGIN.z,z,DESERT_FACTOR)};
}
function desertPoint(x,z){
  const p=desertSite(x,z);
  return planPoint(p.x,p.z);
}
// Petrie 测量值（英寸），见 Legon 1988 表 I、II。以胡夫塔为原点，向西为 -X，向南为 +Z。
// 旅行者站姿包围盒（含帽子），由场景测试与实际人物模型核对。
const PERSON_HEIGHT = 3.508;
const GIZA_SCALE = PERSON_HEIGHT*100/146.5 * (2/3);
// 以哈夫拉塔为锚点，给东北方向的胡夫塔和西南方向的孟卡拉塔留出完整台地。
const GIZA_CENTER = scaleRegion(desertSite(1170,300));
const GIZA_SPACING = GIZA_SCALE*.60*WORLD_SCALE*DESERT_FACTOR;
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
const SPHINX = scaleRegion({id:'sphinx',name:'狮身人面像',...desertSite(1680,300),scale:2,r1:98,ang:1.04});
// 两座神庙以横穿狮身像大道的路口为中心向两端扩展。
const AVENUE={...desertSite(1720,866),scale:2};
const YARDANG={id:'yardang',name:'雅丹魔鬼城',x:3880+DESERT_EAST*WORLD_SCALE,z:805,ang:-.19,arrivalRadius:0};
function yardangPoint(u,v){
  const {x,z,ang}=YARDANG,c=Math.cos(ang),s=Math.sin(ang);
  return [x+c*u+s*v,z-s*u+c*v];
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
[JUNGLE,STEPPE,SAVANNA,CANYON,...FORESTS].forEach(scaleRegion);
function zoneWeight(zone,x,z) {
  const dx = (x-zone.x)/zone.rx, dz = (z-zone.z)/zone.rz;
  const d = dx*dx+dz*dz;
  if (d > 1.6) return 0;
  const edge = vnoise(x/WORLD_SCALE*0.003+15,z/WORLD_SCALE*0.003+8)*0.34;
  return 1-smoothstep(0.32+edge,1.18+edge,d);
}
function desertMask(x,z) {
  // 东侧低沙地只改变地表覆盖，沿海不额外堆高沙丘。
  return Math.max(duneMask(x,z),zoneWeight(COAST_SANDS,x,z),
    1-smoothstep(58,248,gizaMargin(x,z,WORLD_SCALE*DESERT_FACTOR)));
}
function duneMask(x,z) {
  // 反向采样原沙丘和边界噪声，保留两片沙地的轮廓与重叠比例。
  const u=DUNE_FIELD.x+(x-DUNE_FIELD.x-DESERT_EAST*WORLD_SCALE)/DESERT_FACTOR;
  const v=DUNE_FIELD.z+(z-DUNE_FIELD.z)/DESERT_FACTOR;
  return Math.max(zoneWeight(DUNE_FIELD,u,v),zoneWeight(TEMPLE_SANDS,u,v));
}
const DUNE_FIELD = scaleRegion({...DESERT_ORIGIN,rx:850,rz:680});
const TEMPLE_SANDS = scaleRegion({x:1520,z:853,rx:610,rz:420});
const COAST_SANDS = scaleRegion({x:DESERT.x+650,z:488,rx:506,rz:518});

// 风向坐标中的新月丘。相邻沙脊错开，迎风坡舒展，脊线两翼沿风向伸出。
// 坐标归一到每一层的丘间距，只需要检查最近的九个中心。
function barchans(u,v) {
  const i=Math.floor(u),j=Math.floor(v);
  let height=0;
  for(let b=j-1;b<=j+1;b++) for(let a=i-1;a<=i+1;a++){
    const cross=v-b-.5+.49*(hash2(a,b)-.5);
    const span=.51+.35*hash2(a+17,b);
    if(Math.abs(cross)>=span) continue;
    const t=cross/span;
    const peak=a+.5+.45*(hash2(a,b+12)-.5)+t*(.31*t+.28*(hash2(a-8,b)-.5));
    const size=.52+.48*hash2(a,b-29);
    const d=(u-peak)/(u<peak ? .68 : .28)/(.6+.4*size);
    if(Math.abs(d)>=1) continue;
    const flank=1-d*d;
    const section=d<0?flank*flank:(1-d)*(1-d*d);
    const taper=1-t*t;
    // 取外包面，避免两条脊线交会时高度叠加成尖峰。
    height=Math.max(height,size*taper*taper*section);
  }
  return height;
}

function duneRelief(x,z){
  const u=.8*x+.6*z,v=.8*z-.6*x;
  const drift=u+67*(vnoise(u*.0027,v*.0039)-.5);
  const bend=v+64*(vnoise(v*.0031,u*.0021)-.5);
  const main=barchans(drift/222,bend/260);
  const secondary=barchans((drift+.21*bend)/113+43,(bend-.21*drift)/153);
  return 29*main+9*secondary*(1-main);
}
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
  if (dry) h+=dry*smoothstep(0,10,h)*(7+duneRelief(x,z));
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
  // 火山岛和海床取较高的表面。
  const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  if (dv < VOLCANO.isle) {
    h=Math.max(h,volcanicRelief(x,z,dv));
  }
  // 海岸缓坡：让沙滩更宽（必须排在湖泊塑形之前 —— 湖面高度是绝对高度，
  // 湖盆和湖堤不能再被这段压缩改写，否则湖水会整片悬在岸边地形上方）
  if (h > 0 && h < 5) h *= 0.4; else if (h >= 5) h = 2 + (h - 5);
  for (const l of LAKES) {
    const d = lakeDist(l, x, z);
    if (d < (l===SOURCE_LAKE?2.55:LAKE_END)) h = lakeShape(h, d, l);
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
  // 山城与风车村落向镜湖西岸延伸
  { id:'castle', name:'城堡', x:-1150,z:-1100, r1:108,r2:264, h:70,clear:100 },
  { id:'town', name:'小镇', x:-1250,z:-730, r1:154,r2:227,clear:44 },
  { id:'village', name:'村庄', x:-1700,z:-540, r1:103,r2:178,clear:22 },
  { id:'windmill', name:'风车', x:-1580,z:-824, r1:56,r2:116,lift:8,clear:32 },
  { id:'rome', name:'罗马古城', x:-1270,z:-271,r1:126,r2:205,clear:40 },
  { id:'lakeVillage', name:'湖畔小屋', x:-910,z:-565,r1:66,r2:110,clear:21 },
  // 雪山东侧山麓与园林
  { id:'launch', name:'火箭发射塔', x:205,z:-548,r1:83,r2:106,clear:134,arrivalRadius:69 },
  { id:'research', name:'航天研究中心', x:320,z:-548,r1:96,r2:130,clear:49,arrivalRadius:52,ang:-Math.PI/2 },
  { id:'metro', name:'镜湖新城', x:518,z:-180,h:24,r1:476,r2:564,clear:828,ang:0,arrivalRadius:0 },
  { id:'sports', name:'镜湖综合体育中心', x:400,z:319,h:11,r1:225,r2:255,clear:65,ang:Math.PI,arrivalRadius:151 },
  { id:'northAirport', name:'镜湖北机场', x:550,z:-700,h:28,r1:220,r2:284,seg:128,clear:210,ang:Math.PI/2,arrivalRadius:124 },
  { id:'nuclear', name:'星环核电站', x:840,z:165,h:19,r1:148,r2:202,clear:144,ang:Math.PI,arrivalRadius:82 },
  { id:'starlight', name:'星梦影城乐园', x:225,z:142,h:12,r1:156,r2:192,scale:1.65,clear:108,ang:Math.PI,arrivalRadius:62*1.65 },
  { id:'pagoda', name:'山寺', ...courtSite(-150,-22,6),r1:48,r2:91,clear:52 },
  { id:'qiniandian', name:'祈年殿', ...courtSite(178,-24),r1:92,r2:136,clear:39,arrivalRadius:108 },
  { id:'garden', name:'中式园林', ...courtSite(0,0),r1:108,r2:180,clear:36 },
  { id:'haiyan', name:'西洋楼', ...courtSite(40,174),r1:90,r2:137,clear:36,ang:-Math.PI/2 },
  { id:'japan', name:'天守阁', x:89*CELL,z:-60*CELL,r1:162,r2:248,clear:79,arrivalRadius:74 },
  {id:'dashuifa',name:'大水法',...courtSite(-125,164),r1:77,r2:120,clear:44,arrivalRadius:60},
  {id:'machu',name:'马丘比丘',x:564,z:-1438,h:165,r1:119,r2:222,seg:31,clear:64,arrivalRadius:109},
  {id:'moai',name:'摩艾石像群',x:(VOLCANO.x-140)/WORLD_SCALE,z:(VOLCANO.z-1640)/WORLD_SCALE,
    h:13,r1:86,r2:135,clear:32,arrivalRadius:38,ang:0},
  {id:'maya',name:'库库尔坎金字塔',x:-1780,z:1010,scale:2,r1:188,r2:294,clear:132,arrivalRadius:158},
  // 峡谷聚落、农牧带、南湾交通枢纽
  { id:'mesa', name:'台地石城', x:-1290,z:481,r1:82,r2:162,clear:34 },
  { id:'farm', name:'农场', x:-1020,z:1520,r1:112,r2:200,clear:24 },
  { id:'runway', name:'机场', x:PORT_X/WORLD_SCALE,z:rHarbor-470,seg:100,r1:62,r2:128,clear:0 },
  { id:'harbor', name:'港口', x:PORT_X/WORLD_SCALE,z:rHarbor-62,r1:76,r2:157,h:3,clear:27,ang:0 },
  { id:'lighthouse', name:'灯塔', x:Math.sin(LIGHT_ANG)*(rLight-20),z:Math.cos(LIGHT_ANG)*(rLight-20),r1:31,r2:80,h:5,clear:48,ang:LIGHT_ANG },
  // 沙海绿洲、稀树草原与海岸
  { id:'desert', name:'吉萨金字塔群',...DESERT,h:32,clear:GIZA[0].height,ang:2.98 },
  // 先过渡岩窟后山的坡地，再铺平两座神庙，避免坡脚盖住卢克索西北角。
  { id:'simbel', name:'阿布辛贝神庙',...desertSite(1370,950),r1:108*SIMBEL_SCALE,r2:145*SIMBEL_SCALE,h:45,clear:63*SIMBEL_SCALE,ang:Math.PI/2 },
  { id:'karnak', name:'卡纳克神庙',x:AVENUE.x,z:AVENUE.z-142*AVENUE.scale*DESERT_FACTOR,
    scale:AVENUE.scale,r1:190,r2:280,seg:114,h:32,clear:84,ang:0,arrivalRadius:184 },
  { id:'luxor', name:'卢克索神庙',x:AVENUE.x,z:AVENUE.z+149*AVENUE.scale*DESERT_FACTOR,
    scale:AVENUE.scale,r1:164,r2:254,seg:136,h:32,clear:74,ang:Math.PI,arrivalRadius:178 },
  { id:'mosque', name:'湖上清真寺',x:LAKES[1].x/WORLD_SCALE,z:LAKES[1].z/WORLD_SCALE,
    scale:2,r1:160,r2:180,h:LAKES[1].level+1.8,clear:120,ang:0,arrivalRadius:142 },
  { id:'savanna', name:'草原村寨',x:1190,z:1330,r1:95,r2:158,clear:23 },
  { id:'beach', name:'沙滩',x:Math.sin(BEACH_ANG)*(rBeach-64),z:Math.cos(BEACH_ANG)*(rBeach-64),r1:144,r2:223,h:1.6,clear:18,ang:BEACH_ANG },
  ...GROTTOES,
];
[AVENUE,DESERT].forEach(scaleRegion);
const SITE = {};
for (const s of SITES) {
  if(!s.court) scaleRegion(s);
  if (s.id==='desert') { s.r1*=WORLD_SCALE; s.r2*=WORLD_SCALE; }
  if (s.h === undefined) s.h = baseHeight(s.x, s.z) + (s.lift || 0);
  SITE[s.id] = s;
}

const WIND_FARM=[];
for(let row=0;row<2;row++) for(let i=0;i<5-row;i++){
  const dx=(i-2+row*.5)*184;
  WIND_FARM.push({x:SITE.nuclear.x+dx,z:SITE.nuclear.z+258+row*266-dx*.12});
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

// 城下町沿南、东、西三面环河展开，北岸留给鸟居参道。
function castleTownDistance(x,z) {
  const u=Math.abs(x-SITE.japan.x),v=z-SITE.japan.z;
  return Math.min(Math.max(u-219,Math.abs(v-200)-36),
    Math.max(Math.abs(u-190)-29,Math.abs(v-34)-190));
}
function shapeCastleGround(h,x,z) {
  const r=castleRadius(x,z);
  if(r>510) return h;
  if(r>MOAT.inner && r<MOAT.outer) return SITE.japan.h-9;
  if(r>=MOAT.outer) h=lerp(SITE.japan.h,h,smoothstep(0,76,castleTownDistance(x,z)));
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
// 围墙外的竹带与北门原有林地分开计算，避免改变青溪河谷的地形权重。
function courtBambooRadius(x,z) {
  const c=CHINA_COURT,u=x-c.x,v=z-c.z;
  const dx=Math.max(c.west-u,0,u-c.east),dz=Math.max(c.north-v,0,v-c.south);
  if(Math.max(dx,dz)>68 || Math.max(dx,dz)<9) return Infinity;
  if(v>c.south && Math.abs(u+42)<8) return Infinity;
  return Math.hypot(dx,dz)/(43+21*vnoise(x*.023,z*.023));
}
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
  [gatePoint(SITE.launch,0,80),gatePoint(SITE.launch,82,80),
    gatePoint(SITE.research,-106,36),gatePoint(SITE.research,-92,8),gatePoint(SITE.research,-74,0),gatePoint(SITE.research,-48,0)],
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
  [planPoint(320,1160),planPoint(405,1160),planPoint(570,1010),planPoint(623,885),planPoint(680,794),planPoint(873,777),desertPoint(1000,783),desertPoint(1160,753),desertPoint(1375,670),desertPoint(1450,618),desertPoint(1560,580),desertPoint(1560,385),gatePoint(SPHINX,0,53),gatePoint(SPHINX,0,33)],
  [desertPoint(1450,618),desertPoint(1485,748),desertPoint(1470,866),[AVENUE.x,AVENUE.z]],
  [[SITE.simbel.x+40*SIMBEL_SCALE,SITE.simbel.z],desertPoint(1470,950),desertPoint(1470,866)],
  [[AVENUE.x,SITE.karnak.z+74*AVENUE.scale],[AVENUE.x,AVENUE.z],[AVENUE.x,SITE.luxor.z-67*AVENUE.scale]],
  [desertPoint(1000,783),desertPoint(1073,948),planPoint(1050,1158),planPoint(1150,1260),gatePoint(SITE.savanna,-24,-58)],
  [gatePoint(SITE.savanna,44,44),planPoint(1256,1385),planPoint(1415,1446),planPoint(1560,1475),[SITE.beach.x-106,SITE.beach.z-98]]
];
ROADS.push([[PORT_X,SITE.runway.z-115],[PORT_X+55,SITE.runway.z-110]]);
ROADS.push([[PORT_X+15,SITE.runway.z+6],[PORT_X+55,SITE.runway.z+6]]);
const CITY_BLOCK=72, CITY_HALF=6, CITY_EDGE=CITY_HALF*CITY_BLOCK+18;
const CITY_TOWERS=[
  ['eiffel','埃菲尔铁塔',-5,-3,330,'🗼','穿过四座弧形拱门，仰望古铜色格构梁和层叠观景台。'],
  ['tokyoTower','东京塔',5,-4,333,'🗼','朱红与白色相间的钢塔，塔身设有两层玻璃展望台。'],
  ['burj','哈利法塔',4,5,828,'🏙️','三翼玻璃塔逐级螺旋收分，塔尖高出广场 828 米。'],
  ['liberty','自由女神像',-5,5,93,'🗽','在新城西南的星形堡垒前仰望七芒冠、金色火炬和刻有独立日期的法版。'],
  ['orientalPearl','东方明珠塔',5,1,468,'🗼','新城东侧的广播电视塔。三根斜撑托起玫红色球体，沿塔身向上飞，可近看 263 米观光层、351 米太空舱和红白天线。']
].map(([id,name,i,j,clear,icon,text])=>({id,name,clear,icon,text,ang:0,arrivalRadius:58,
  x:SITE.metro.x+i*CITY_BLOCK,z:SITE.metro.z+j*CITY_BLOCK,h:SITE.metro.h}));
function cityPlaza(x,z) {
  return CITY_TOWERS.find(t=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<CITY_BLOCK-9);
}
ROADS.push([planPoint(518,-488),gatePoint(SITE.metro,0,-CITY_EDGE)],
  [gatePoint(SITE.metro,0,CITY_EDGE),planPoint(518,330),planPoint(660,600),planPoint(873,777)]);
// 航站楼落客道南端直通新城北侧第三条纵街。
const AIRPORT_ROAD=[[SITE.northAirport.x+124,SITE.northAirport.z+208],
  [SITE.metro.x+3*CITY_BLOCK,SITE.metro.z-CITY_EDGE]];
ROADS.push(AIRPORT_ROAD);
function airportRoadX(z) {
  const [[x0,z0],[x1,z1]]=AIRPORT_ROAD;
  return lerp(x0,x1,(z-z0)/(z1-z0));
}
function nearRoad(x,z,clearance=10) {
  for (const road of ROADS) for (let i=1;i<road.length;i++) {
    const margin=clearance+(road===AIRPORT_ROAD?4.6:0);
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

const NORTH_STRIP={x:-160,north:-640,south:320,width:68};
function siteDistance(s, x, z) {
  if(s.id==='northAirport'){
    const strip=NORTH_STRIP;
    // 北端下滑道穿过山坡，沿纵向延长削坡过渡，保持两侧原有地貌。
    const approach=strip.north-60-(z-s.z);
    return Math.min(Math.max(Math.abs(x-s.x),Math.abs(z-s.z)-s.seg),
      s.r1+Math.max(Math.abs(x-s.x-strip.x)-strip.width/2-24,approach>0?approach/4:approach,z-s.z-strip.south-18));
  }
  if(s.id==='nuclear') return Math.max(Math.abs(x-s.x),Math.abs(z-s.z)*1.16);
  if(s.id==='metro') return Math.max(Math.abs(x-s.x),Math.abs(z-s.z));
  if(s.id==='sports') return Math.max(Math.abs(x-s.x),Math.abs(z-s.z));
  if(s.id==='japan') return castleRadius(x,z);
  return s.seg ? distSeg(x, z, s.x, s.z + s.seg, s.x, s.z - s.seg) : Math.hypot(x - s.x, z - s.z);
}

function siteBlend(s, x, z) {
  const d = siteDistance(s, x, z);
  return d >= s.r2 ? 0 : 1 - smoothstep(s.r1, s.r2, d);
}

// 山寺北面的峰林。以寺为原点，u 向东，v 向北。
const KARST={name:'青溪峰林',x:SITE.pagoda.x,z:SITE.pagoda.z,level:8.5,
  water:{x:SITE.pagoda.x+20,z:SITE.pagoda.z-610,width:580,length:830},
  peaks:[
    // 横向位置、纵深、椭圆半径、相对峰高、山顶偏移
    [-189,245,87,92,86,14],[-248,303,79,76,123,-12],[105,309,57,69,85,8],
    [-393,346,107,111,132,22],[-303,459,85,116,158,15],[-209,404,62,75,103,-8],
    [73,476,86,101,155,-16],[155,521,75,113,113,8],[269,534,85,83,133,24],
    [-505,582,111,124,176,-25],[-352,619,94,81,118,9],[-257,612,77,97,141,18],
    [-160,683,77,81,108,-11],[141,691,78,95,167,19],[239,726,91,111,126,-7],
    [-438,871,129,126,116,21],[-280,819,97,108,181,18],[-208,887,57,83,124,4],
    [44,887,81,104,143,18],[148,941,103,114,177,-20],[342,883,95,109,91,9],
    [-138,1055,103,99,142,-20],[-54,1097,74,94,96,5],[-372,1050,118,106,122,22]
  ]};
function karstChannel(v) {
  return -54+71*Math.sin((v-487)*.012)+19*Math.sin(v*.024);
}
// 青溪自峰林东侧的峡口出山。水位按东西坐标连续下降，末段与海面齐平。
const QINGXI={start:KARST.water.x+KARST.water.width/2, mouth:4720,
  bends:[[2230,-1565],[2280,-1565],[2560,-1480],[2890,-1480],
    [3250,-1320],[3670,-1470],[4110,-1240],[4520,-1380],[4790,-1380]]};
function creekLevel(x) {
  return KARST.level*(1-smoothstep(QINGXI.start,4600,x));
}
function creekSection(x) {
  const path=QINGXI.bends;
  let i=1;
  while(i<path.length-1 && x>path[i][0]) i++;
  const [a,u]=path[i-1],[b,v]=path[i];
  const z=lerp(u,v,smoothstep(a,b,x));
  const s=creekLevel(x);
  const hw=43+6*Math.sin(x*.014)+42*smoothstep(4250,4700,x);
  return {x,z,s,hw};
}
// 洞轴向南，暗河在洞口以北 30 米起流。
const QINGXI_CAVE={x:KARST.x+karstChannel(902),z:KARST.z-916,depth:30};
// 从北端沿旧河谷向南，在山寺前折返，绕过主峰东坡后出峡。
const qingxiPath=(()=>{
  const controls=[[QINGXI_CAVE.x-KARST.x,KARST.z-QINGXI_CAVE.z+QINGXI_CAVE.depth],
    [QINGXI_CAVE.x-KARST.x,924]];
  for(let v=902;v>316;v-=20) controls.push([karstChannel(v),v]);
  controls.push([karstChannel(316),316],[-63,266],[4,265],[52,315],[103,367],
    [169,402],[208,480],[226,551],[263,588],[290,593],[310,593]);
  const curve=new THREE.CatmullRomCurve3(controls.map(([u,v])=>new THREE.Vector3(KARST.x+u,KARST.level,KARST.z-v)));
  curve.arcLengthDivisions=1024;
  const points=curve.getSpacedPoints(Math.ceil(curve.getLength()/7));
  let length=0;
  const segments=points.slice(1).map((b,i)=>{
    const a=points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    const segment={x:a.x,z:a.z,tx:dx/len,tz:dz/len,len,run:length};
    length+=len;
    return segment;
  });
  return {points,segments,length};
})();
function qingxiProjection(x,z){
  let best=Infinity,flow=0,side=0;
  for(const s of qingxiPath.segments){
    const dx=x-s.x,dz=z-s.z;
    const along=clamp(dx*s.tx+dz*s.tz,0,s.len);
    const d2=(dx-along*s.tx)**2+(dz-along*s.tz)**2;
    if(d2<best){
      best=d2;
      flow=s.run+along-qingxiPath.length;
      side=dx*s.tz-dz*s.tx;
    }
  }
  return {distance:Math.sqrt(best),flow,side};
}
const CREEK_BRIDGE=(()=>{
  const [x,z]=planPoint(1362,-660), [u,v]=gatePoint(SITE.japan,0,159);
  const dz=-1480-z;
  return {z:z+dz,x:x+dz*(u-x)/(v-z),angle:Math.atan((u-x)/(v-z)),height:26};
})();
function creekBed(h,x,z) {
  if(x<QINGXI.start-22 || x>4800 || z< -1780 || z> -1040) return h;
  const p=creekSection(x), d=Math.abs(z-p.z);
  if(d>145) return h;
  const bridge=CREEK_BRIDGE;
  const ramp=(1-smoothstep(30,76,Math.abs(x-bridge.x)))*(1-smoothstep(115,145,d));
  const bank=riverShape(h,d,p.s,p.hw);
  const carved=x>4400?Math.min(h,bank):lerp(bank,bridge.height-.06,ramp*smoothstep(52,79,d));
  // 与原水湾连通，保留两侧的峰壁。
  return lerp(h,x<QINGXI.start?Math.min(h,bank):carved,smoothstep(QINGXI.start-22,QINGXI.start,x)*(1-smoothstep(4760,4800,x)));
}

// 入海后在主航道两侧形成孤峰、相连的双峰与礁石。
const SEA_KARST={name:'翠屿湾',x:5880,z:-1380,
  peaks:[
  [-402,-187,82,64,81],[-318,-213,55,64,53],[-207,-342,101,109,142],
  [-168,-236,61,64,69],[-371,-492,70,109,96],[-106,-567,117,86,119],
  [16,-154,67,57,82],[105,-245,74,90,123],[186,-291,59,67,55],
  [309,-482,124,114,159],[420,-421,71,99,87],[512,-175,85,71,106],
  [-341,248,83,102,107],[-236,284,73,64,67],[-317,494,102,89,129],
  [-149,149,61,51,60],[42,366,122,111,153],[134,326,65,65,76],
  [218,162,69,59,94],[251,579,116,88,117],[469,339,95,114,129],
  [540,244,68,73,78],[615,484,64,63,61],[720,45,85,101,103]
]};
SEA_KARST.landing={x:SEA_KARST.x-375,z:SEA_KARST.z-115};
function inKarstBay(x,z) {
  const u=x-SEA_KARST.x;
  return u> -540 && u<860 && Math.abs(z-SEA_KARST.z)<740;
}
function bayHeight(h,x,z) {
  if(!inKarstBay(x,z)) return h;
  const u=x-SEA_KARST.x,v=z-SEA_KARST.z;
  // 河口北侧第一座石岛的背风小滩，作为图鉴落脚点。
  const beach=Math.hypot((x-SEA_KARST.landing.x)/67,(z-SEA_KARST.landing.z)/45);
  if(beach<1.5) h=Math.max(h,lerp(3.6,-25,smoothstep(.54,1.48,beach)));
  for(const [cx,cz,rx,rz,top] of SEA_KARST.peaks) {
    const dx=(u-cx)/rx,dz=(v-cz)/rz;
    if(Math.abs(dx)>1.36 || Math.abs(dz)>1.36) continue;
    const a=Math.atan2(dz,dx),n=fbm(x*.038,z*.038,3);
    const tilt=1-smoothstep(.2,1,Math.hypot(dx,dz));
    const r=Math.hypot(dx+.21*tilt*Math.sin(cx),dz+.17*tilt*Math.cos(cz))*
      (1+.09*Math.sin(5*a+cx)+.06*Math.sin(9*a+cz)+.24*(n-.5));
    const crown=1-smoothstep(.08,.64,r), wall=1-smoothstep(.41+.12*Math.sin(cx),.87,r);
    const shelf=lerp(4,-25,smoothstep(.82,1.12,r));
    h=Math.max(h,shelf+top*(.32*crown+.68*wall)*(.85+.28*n));
  }
  return h;
}
function karstWeight(x,z) {
  const u=x-KARST.x,v=KARST.z-z;
  if(u< -675 || u>485 || v<150 || v>1220) return 0;
  return smoothstep(150,230,v)*(1-smoothstep(1100,1220,v))*
    smoothstep(-675,-565,u)*(1-smoothstep(370,485,u))*
    smoothstep(1.12,1.65,bambooRadius(x,z));
}
function karstHeight(h,x,z) {
  const weight=karstWeight(x,z);
  if(!weight) return h;
  const u=x-KARST.x,v=KARST.z-z;
  const n=fbm(x*.013,z*.013,3);
  const valley=KARST.level+4+7*n;
  const base=lerp(valley,h,smoothstep(880,1210,v));
  const source=smoothstep(855,928,v);
  const width=lerp(54+6*Math.sin(v*.029)+10*n,30+3*n,source);
  const bank=u< -230 || u>325 || v>1010?2:qingxiProjection(x,z).distance/width;
  const bed=lerp(KARST.level-4.6,base,smoothstep(.42,1.45,bank));
  let relief=0;
  for(const [cx,cz,rx,rz,height,lean] of KARST.peaks) {
    if(Math.abs(u-cx)>rx*1.5 || Math.abs(v-cz)>rz*1.3) continue;
    const dz=(v-cz)/rz,dx=(u-cx)/rx;
    const t=1-smoothstep(.14,.94,Math.hypot(dx,dz));
    const a=Math.atan2(dz,dx);
    const r=Math.hypot(dx-t*lean/rx,dz+.12*Math.sin(cx)*t)
      *(1+.105*Math.sin(a*5+cx)+.063*Math.cos(a*9+cz)+.32*(n-.5));
    // 低缓的裙坡接近直立的溶蚀崖，顶部收圆并保留偏斜的峰肩。
    const shoulder=.33+.105*Math.sin(cx*1.7);
    const shape=.19*(1-smoothstep(.38,1.24,r))+.61*(1-smoothstep(shoulder,.72,r))
      +.2*(1-smoothstep(.025,shoulder+.14,r));
    relief=Math.max(relief,height*shape*(.91+.17*n));
  }
  // 洞口两侧抬起石灰岩裙坡，后部顺接原有峰肩，中心保留水槽。
  if(source>0) {
    const r=Math.hypot((x-QINGXI_CAVE.x)/103,(z-QINGXI_CAVE.z+62)/104);
    const spur=(76+15*n)*(1-smoothstep(.12,1.04,r));
    relief=Math.max(relief,spur)+.22*Math.min(relief,spur);
  }
  return lerp(h,bed+relief*smoothstep(.52,1.11,bank),weight);
}

// 吉萨台地内也保留低矮沙脊，避开塔基、墓群、狮身像石道、绿洲与营地。
function plateauClearance(x,z,margin){
  const dx=x-DESERT.x,dz=z-DESERT.z;
  let clearance=Math.min(margin-66,
    Math.hypot(dx-110*DESERT_FACTOR,dz+190*DESERT_FACTOR)-64,
    Math.hypot(dx-104*DESERT_FACTOR,dz-128*DESERT_FACTOR)-82,
    distSeg(x,z,GIZA[1].x,GIZA[1].z,SPHINX.x,SPHINX.z)-92);
  if(clearance<=0) return 0;
  for(const road of ROADS) for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i];
    if(x<Math.min(a[0],b[0])-120 || x>Math.max(a[0],b[0])+120 ||
       z<Math.min(a[1],b[1])-120 || z>Math.max(a[1],b[1])+120) continue;
    clearance=Math.min(clearance,distSeg(x,z,a[0],a[1],b[0],b[1])-24);
  }
  return smoothstep(0,95,clearance);
}

function applySites(h, x, z) {
  h=karstHeight(h,x,z);
  if(z>SITE.karnak.z && z<SITE.luxor.z) h=lerp(32,h,smoothstep(55,130,Math.abs(x-AVENUE.x)));
  const edge=courtDistance(x,z);
  if(edge<95) h=lerp(CHINA_COURT.h,h,smoothstep(22,95,edge));
  const margin=gizaMargin(x,z);
  if(margin<160) h=lerp(h,SITE.desert.h,(1-smoothstep(56,160,margin))*smoothstep(0,4,h));
  for (const s of SITES) {
    // 院内平地共用园区标高，避免相邻院落的过渡坡重复压低山寺台基。
    if(s===SITE.mosque || s.grotto || (s.court && s!==SITE.pagoda)) continue;
    if (Math.abs(x-s.x) > s.r2 || (s!==SITE.northAirport && Math.abs(z-s.z) > s.r2+(s.seg || 0))) continue;
    // 山寺东坡在园林西侧长廊之前收平，避免山坡穿过长廊台基。
    const w = siteBlend(s, x, z)*(s===SITE.pagoda ? 1-smoothstep(48,65,x-s.x) : 1);
    if (w > 0) h = lerp(h, s===SITE.desert?s.h+.46*plateauClearance(x,z,margin)*duneRelief(x,z):s.h, w);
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
    let s = si === 0 ? SOURCE_LAKE.level : LAKES[si - 1].level;
    let prevS = s, out = 0, outLevel = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const hw = si===0 ? RIVER_HW*(1+.4*(1-smoothstep(130,370,Math.hypot(p[0]-SOURCE_LAKE.x,p[1]-SOURCE_LAKE.z)))) : RIVER_HW;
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
    // 湖口弯道的内侧岸线比河心晚出湖，两段横截面都离开湖面后再降坡。
    if(si===0) {
      start+=2;
      for(let i=first;i<=start;i++) RIVER[i].s=SOURCE_LAKE.level;
    }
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
  if(x>=-460 && x<=1037 && z>=-2490 && z<=-1640){
    const p=rainbowFlow(x);
    if(Math.abs(z-p.z)<p.width) return p.level;
  }
  if(z>=WULING.north && z<=WULING.south && Math.abs(x-WULING.x)<140) {
    const creek=wulingStream(z);
    if(Math.abs(x-creek.x)<creek.width+6) return creek.level;
  }
  const basin=terracePoolAt(x,z);
  if(basin) return basin.level;
  if(x>=QINGXI.start && x<QINGXI.mouth && z< -1090 && z> -1700) {
    const p=creekSection(x);
    if(Math.abs(z-p.z)<p.hw+8) return p.s;
  }
  const pool=KARST.water;
  if(Math.abs(x-pool.x)<pool.width/2 && Math.abs(z-pool.z)<pool.length/2) return KARST.level;
  const radius=castleRadius(x,z);
  if(radius>MOAT.inner && radius<MOAT.outer) return MOAT.level;
  const l = lakeZoneAt(x, z);
  if (l) return l===LAKES[0] ? l.level-whirlDrop(Math.hypot(x-l.x,z-l.z)) : l.level;
  const r = riverAt(x, z);
  if (r && r.d < r.p.hw + 6) return r.p.s;
  return SEA;
}

// 站点平整可能把湖堤挖穿（站点地面比湖面低，湖水就会漫过去、湖面圆盘悬在半空）。
// 这里补一道下限：岸线到堤外沿之间始终高于水面。只会垫高、不会压低站点地面。
function lakeGuard(h, x, z) {
  for (const l of LAKES) {
    if(l===SOURCE_LAKE) continue; // 雪山无建筑整平，保留已塑形的天然岸坡。
    const d = lakeDist(l, x, z);
    if (d > 1 && d < LAKE_END) h = Math.max(h, lakeShape(h, d, l));
  }
  return h;
}

// ---------- 高度网格 ----------
const H = new Float32Array(N1 * N1);
const RD = new Float32Array(N1 * N1).fill(1e9);    // 每个网格点到最近河道的距离（只在河道附近有效）
const RS = new Float32Array(N1 * N1).fill(-1e9);   // 河道附近的水面高度
function buildHeightRow(iz) {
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
    // 加深旋涡下方湖床，给船身和湖底网格插值留足吃水空间。
    if(Math.abs(x-WHIRL.x)<WHIRL.r && Math.abs(z-WHIRL.z)<WHIRL.r)
      h-=13*(1-smoothstep(18,WHIRL.r,Math.hypot(x-WHIRL.x,z-WHIRL.z)));
    H[i] = fjordHeight(glacierHeight(bayHeight(creekBed(shapeCastleGround(h,x,z),x,z),x,z),x,z),x,z);
  }
}

// 山路附近做局部整坡；保护聚落平地、岸坡和河床。
function gradeRoads() {
  const cells = [];
  for (let iz=3; iz<SEG-2; iz++) for (let ix=3; ix<SEG-2; ix++) {
    const x=ix*CELL-HALF, z=iz*CELL-HALF, i=iz*N1+ix;
    if(Math.abs(x-CREEK_BRIDGE.x)<65 && Math.abs(z-CREEK_BRIDGE.z)<146) continue;
    if (H[i]<10 || RD[i]<90 || !nearRoad(x,z,50) || lakeZoneAt(x,z)) continue;
    // 园区围墙和大道石座位于各站点半径之外。保留外围一格，防止平滑后插值掏空墙脚。
    if(courtDistance(x,z)<CELL+4 ||
       (Math.abs(x-AVENUE.x)<16*AVENUE.scale+CELL && z>SITE.karnak.z && z<SITE.luxor.z)) continue;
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

// 峰林单独加密。边界顶点沿原三角网插值，山脚以外保留道路、水道和滩地标高。
function peakErosion(x,z,h) {
  const ridge=ridged(x*.048+h*.003,z*.048,3);
  return 7*(ridge-.3)+3.5*(fbm(x*.12,z*.12,3)-.5);
}
function refineKarst(region,halfWidth,halfDepth,division) {
  const x0=Math.floor((region.x-halfWidth)/CELL)*CELL;
  const z0=Math.floor((region.z-halfDepth)/CELL)*CELL;
  const x1=Math.ceil((region.x+halfWidth)/CELL)*CELL;
  const z1=Math.ceil((region.z+halfDepth)/CELL)*CELL;
  const step=CELL/division,cols=Math.round((x1-x0)/step)+1,rows=Math.round((z1-z0)/step)+1;
  const heights=new Float32Array(cols*rows);
  const sea=region===SEA_KARST;
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const x=x0+i*step,z=z0+j*step,base=coarseHeight(x,z);
    if(region===FJORD.grid) {
      const weight=fjordWeight(x,z)*smoothstep(0,38,Math.min(x-x0,x1-x,z-z0,z1-z));
      if(weight===0) {heights[j*cols+i]=base;continue;}
      const raw=fjordHeight(glacierHeight(baseHeight(x,z),x,z),x,z);
      const seams=ridged(x*.038+raw*.001,z*.031,3);
      heights[j*cols+i]=lerp(base,raw+(seams-.48)*12*smoothstep(1,49,raw),weight);
      continue;
    }
    // 狭窄暗河也使用细网格，避免粗网格把两侧陡壁插值进水道。
    const spring=sea?0:1-smoothstep(80,125,Math.max(Math.abs(x-QINGXI_CAVE.x),Math.abs(z-QINGXI_CAVE.z)));
    const blend=smoothstep(0,32,Math.min(x-x0,x1-x,z-z0,z1-z))*
      (sea?smoothstep(5,23,base):karstWeight(x,z)*Math.max(spring,smoothstep(14,24,base)));
    let h=base;
    if(blend>0){
      const raw=sea?bayHeight(-24,x,z):creekBed(karstHeight(baseHeight(x,z),x,z),x,z);
      // 海湾细网格也覆盖大陆。仅在岛体出水处细化，避免海底基准值切掉河口岸线。
      const islandWeight=sea?smoothstep(SEA,SEA+5,raw):1;
      // 风化岩脊和凹槽沿崖面延伸，峰顶保留较缓的植被平台。
      const erosion=peakErosion(x,z,raw);
      h=lerp(base,raw+erosion*smoothstep(22,62,raw),blend*islandWeight);
    }
    heights[j*cols+i]=h;
  }
  return {x0,z0,x1,z1,cols,rows,step,heights};
}
// 岛体分块，中心锥加密四倍，外围加密两倍。块边界回到同一条粗网格边线上。
function buildVolcanicTiles(){
  const cx=Math.round(VOLCANO.x/CELL)*CELL,cz=Math.round(VOLCANO.z/CELL)*CELL;
  const cuts=[-122,-56,56,122].map(v=>v*CELL);
  const tiles=[];
  for(let j=0;j<3;j++) for(let i=0;i<3;i++){
    const x0=cx+cuts[i],x1=cx+cuts[i+1],z0=cz+cuts[j],z1=cz+cuts[j+1];
    const step=CELL/(i===1 && j===1?4:2),cols=1+(x1-x0)/step,rows=1+(z1-z0)/step;
    const heights=new Float32Array(cols*rows);
    for(let v=0;v<rows;v++) for(let u=0;u<cols;u++){
      const x=x0+u*step,z=z0+v*step,r=Math.hypot(x-VOLCANO.x,z-VOLCANO.z);
      const weight=smoothstep(0,CELL,Math.min(x-x0,x1-x,z-z0,z1-z))*(1-smoothstep(1810,1880,r));
      const base=coarseHeight(x,z);
      let h=base;
      if(weight>0){
        const raw=volcanicRelief(x,z,r);
        const surface=raw<=0?raw:raw<5?raw*.4:raw-3;
        // 火山细网格会重算坡面，石台与前庭沿用场地标高。
        const terrace=lerp(surface,SITE.moai.h,siteBlend(SITE.moai,x,z));
        h=lerp(base,terrace,weight);
      }
      heights[v*cols+u]=h;
    }
    tiles.push({x0,x1,z0,z1,step,cols,rows,heights});
  }
  return tiles;
}
// 五彩池沿山脚浅谷分布。最近两个池心的距离差决定共用钙华堤的位置。
const TRAVERTINE={name:'五彩池',x:1280,z:-2410};
// 从五彩池西缘的金色池向西南入湖。河床、可见水面、地图和浮力共用横断面。
const RAINBOW_FALL={name:'五彩大瀑布',x:417,z:-2210};
function rainbowFlow(x){
  const t=clamp((825-x)/1285,0,1);
  const z=-2385+610*t+32*Math.sin(t*5*Math.PI)*Math.sin(Math.PI*t);
  const drop=clamp((431-x)/27,0,1);
  const plunge=Math.exp(-(((x-365)/61)**2));
  const width=9+26*(1-smoothstep(947,1037,x))+18*Math.exp(-(((x-440)/85)**2))
    +38*plunge+18*(1-smoothstep(-380,-140,x))+5*Math.sin(t*31);
  const level=99.1-7*smoothstep(0,585,1037-x)-71*drop*drop
    -8.1*smoothstep(0,720,375-x);
  return {z,width,level,drop,plunge};
}

function buildRainbowValley(){
  const x0=-34*CELL,x1=terraces.x0,z0=-163*CELL,z1=-104*CELL,step=CELL/4;
  const cols=1+(x1-x0)/step,rows=1+(z1-z0)/step,heights=new Float32Array(cols*rows);
  function bed(x,z,h){
    const p=rainbowFlow(x),d=Math.abs(z-p.z),u=d/p.width;
    if(d>p.width+86) return h;
    const grain=fbm(x*.053,z*.046,3)-.5;
    // 崖壁退到水帘后面，潭底加深，河口逐渐并回湖床。
    const lip=rainbowFlow(x-6).level;
    const floor=lip-(3+6*p.plunge)*(1-smoothstep(.54,1,u))+grain*.7;
    const cliff=1-smoothstep(40,125,Math.abs(x-420));
    const rim=p.level+3+grain*3+cliff*(18+grain*15);
    const bank=lerp(rim,h,smoothstep(7,82,d-p.width));
    const shaped=lerp(floor,bank,smoothstep(.94,1.16,u));
    return lerp(h,shaped,smoothstep(-460,-338,x)*(1-smoothstep(1022,1037,x)));
  }
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const x=x0+i*step,z=z0+j*step;
    heights[j*cols+i]=bed(x,z,coarseHeight(x,z));
  }
  // 两块网格分辨率不同，交界处按共同的粗网格顶点插值。
  const seam=z=>{
    const a=Math.floor(z/CELL)*CELL;
    return lerp(bed(x1,a,coarseHeight(x1,a)),bed(x1,a+CELL,coarseHeight(x1,a+CELL)),(z-a)/CELL);
  };
  for(let j=0;j<rows;j++) heights[j*cols+cols-1]=seam(z0+j*step);
  for(let j=0;j<terraces.rows;j++){
    const z=terraces.z0+j*terraces.step;
    for(let i=0;i<=64;i++){
      const k=j*terraces.cols+i;
      terraces.heights[k]=i?bed(x1+i*terraces.step,z,terraces.heights[k]):seam(z);
    }
  }
  return {x0,x1,z0,z1,cols,rows,step,heights};
}
function terraceDistance(x,z) {
  const u=x-TRAVERTINE.x,v=z-TRAVERTINE.z;
  if(Math.abs(u)>340 || Math.abs(v)>230) return 3;
  const bend=v+.19*u+18*Math.sin(u*.021)-11*Math.sin(u*.038);
  return Math.hypot(u/266,bend/(133+18*Math.sin(u*.032)))+.21*(fbm(x*.018,z*.018,3)-.5);
}
function buildTerraces(){
  const x0=60*CELL,x1=104*CELL,z0=-169*CELL,z1=-141*CELL,step=CELL/10;
  const cols=1+(x1-x0)/step,rows=1+(z1-z0)/step;
  const heights=new Float32Array(cols*rows),ids=new Uint16Array(cols*rows);
  const rng=mulberry32(731),pools=[null];
  const palette=[0x16c6b3,0x21b5d4,0x3d89d7,0x83d98a,0x98e4c1,0x41d8df,0xe9c95e,0x699ee9,0x43c890];
  for(let j=-4;j<=4;j++) for(let i=-6;i<=6;i++) {
    const u=(i+.76*(rng()-.5))*48,v=(j+.86*(rng()-.5))*39;
    const x=TRAVERTINE.x+u,z=TRAVERTINE.z+v;
    if(terraceDistance(x,z)>1.03) continue;
    const level=106+1.15*Math.round((u*.022-v*.041)/1.15);
    pools.push({x,z,level,depth:.95+1.7*rng(),color:palette[Math.floor(rng()*palette.length)]});
  }
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const k=j*cols+i,x=x0+i*step,z=z0+j*step,base=coarseHeight(x,z);
    heights[k]=base;
    const d=terraceDistance(x,z);
    if(d>1.3) continue;
    const u=x+7*Math.sin(z*.084)+13*(fbm(x*.057,z*.057,2)-.5);
    const v=z+6*Math.sin(x*.068)+12*(fbm(z*.054,x*.054,2)-.5);
    let first=Infinity,second=Infinity,id=0,other=0;
    for(let n=1;n<pools.length;n++){
      const p=pools[n],dist=(u-p.x)**2+(v-p.z)**2;
      if(dist<first){second=first;other=id;first=dist;id=n;}
      else if(dist<second){second=dist;other=n;}
    }
    const p=pools[id],gap=Math.min((Math.sqrt(second)-Math.sqrt(first))*.5,(1-d)*128);
      const grain=fbm(x*.23,z*.23,3),ledge=fbm(x*.069,z*.069,3);
      const rim=Math.max(p.level,pools[other].level)+.29+.37*grain;
      // 浅滩和池心之间保留一层水下钙华台阶。
      const width=gap/(.72+.54*ledge);
      const shelf=lerp(rim,p.level-.39,smoothstep(.65,4.6,width));
      const basin=lerp(shelf,p.level-p.depth+.48*(grain-.5)+.72*(ledge-.5),smoothstep(5.1,11,width));
    // 离开池堤后逐渐消去分池高差，避免石脊延伸成草坡上的直坎。
    const apron=106.6+(x-TRAVERTINE.x)*.022-(z-TRAVERTINE.z)*.041;
    const floor=lerp(basin,apron,smoothstep(.99,1.12,d));
    const edge=Math.min(x-x0,x1-x,z-z0,z1-z);
    const weight=(1-smoothstep(1,1.3,d))*smoothstep(0,35,edge);
    heights[k]=lerp(base,floor,weight);
    if(d<1 && edge>=35) ids[k]=id;
  }
  // 抬高分界两侧的网格点，防止高池的水面跨过低池堤岸。
  for(let j=1;j<rows-1;j++) for(let i=1;i<cols-1;i++){
    const k=j*cols+i,id=ids[k];
    if(!id) continue;
    for(const n of [k-1,k+1,k-cols,k+cols,k-cols+1,k+cols-1]){
      if(ids[n]!==id) heights[k]=Math.max(heights[k],pools[id].level+.33);
    }
  }
  // 在相邻高低池之间寻找两端有水、两侧有堤的位置，沿网格开凿浅溢流槽。
  const levels=new Float32Array(ids.length),flow=new Int8Array(ids.length),falls=[];
  for(let k=0;k<ids.length;k++) if(ids[k]) levels[k]=pools[ids[k]].level;
  for(let j=9;j<rows-9;j++) for(let i=9;i<cols-9;i++) {
    const k=j*cols+i;
    if(!ids[k] || falls.some(f=>(i-f.i)**2+(j-f.j)**2<24**2)) continue;
    for(const dir of [cols,-1,1,-cols]) {
      const a=ids[k],b=ids[k+dir],side=Math.abs(dir)===1?cols:1;
      if(!b || levels[k]-levels[k+dir]<1 || levels[k]-levels[k+dir]>3.5) continue;
      let clear=true;
      for(let v=-3;v<=3 && clear;v++) for(let u=-5;u<=6;u++) {
        const n=k+u*dir+v*side;
        if((ids[n]!==a && ids[n]!==b) || (u<=-4 && ids[n]!==a) || (u>=5 && ids[n]!==b)
          || (Math.abs(v)<=1 && (u===-5 || u===6) && heights[n]>levels[n]-.25)) {clear=false;break;}
      }
      if(!clear) continue;
      const high=pools[a].level,low=pools[b].level;
      for(let v=-2;v<=2;v++) for(let u=-4;u<=5;u++) {
        const n=k+u*dir+v*side;
        const y=lerp(high,low,smoothstep(-1,3,u));
        levels[n]=y;
        flow[n]=dir===cols?1:dir===-cols?-1:dir===1?2:-2;
        if(Math.abs(v)<2) heights[n]=Math.min(heights[n],y-.32+.11*Math.abs(v));
        else heights[n]=Math.max(heights[n],y+.19);
      }
      falls.push({i,j,dir});
      break;
    }
  }
  return {x0,x1,z0,z1,cols,rows,step,heights,ids,pools,levels,flow,falls};
}
function terraceTriangle(t,a,b,c) {
  return t.ids[a] && t.ids[b] && t.ids[c] &&
    ((t.ids[a]===t.ids[b] && t.ids[b]===t.ids[c]) || t.flow[a] || t.flow[b] || t.flow[c]);
}
function terraceTint(pool,depth) {
  const c=pool.color,t=.73*(1-smoothstep(-.3,pool.depth,depth));
  return [lerp(c>>16,244,t),lerp((c>>8)&255,249,t),lerp(c&255,208,t)];
}
function terracePoolAt(x,z) {
  const t=terraces;
  if(x<t.x0 || x>=t.x1 || z<t.z0 || z>=t.z1) return null;
  const u=(x-t.x0)/t.step,v=(z-t.z0)/t.step,i=Math.floor(u),j=Math.floor(v);
  const a=j*t.cols+i,b=a+1,c=a+t.cols,d=c+1,dx=u-i,dz=v-j;
  const first=dx+dz<=1,k=first?a:d;
  if(!terraceTriangle(t,k,b,c)) return null;
  const pool=t.pools[t.ids[k]];
  if(!(t.flow[k] || t.flow[b] || t.flow[c])) return pool;
  const y=t.levels;
  const level=first?y[a]+(y[b]-y[a])*dx+(y[c]-y[a])*dz:
    y[d]+(y[c]-y[d])*(1-dx)+(y[b]-y[d])*(1-dz);
  return {...pool,level};
}
// 青溪北侧的砂岩峰林。沿纵向节理侵蚀成石墙、方柱和较矮的伴峰。
const WULING={name:'武陵峰林',x:2000,z:-2530,north:-2780,south:-2280,caveDepth:46};
function wulingEndDistance(z) {
  return Math.min(z-WULING.north,WULING.south-z);
}
function wulingStream(z) {
  const v=z-WULING.z;
  return {x:WULING.x+43*Math.sin(v*.019)+14*Math.sin(.037*v+.6),
    level:108-.036*v,width:14+4*Math.sin(.046*v)+17*Math.exp(-((v-122)**2)/1600)+11*Math.exp(-((v+155)**2)/980)};
}
function wulingWeight(x,z) {
  const u=(x-WULING.x)/365,v=(z-WULING.z)/326;
  if(Math.abs(u)>=1 || Math.abs(v)>=1) return 0;
  return 1-smoothstep(.74,1,Math.hypot(u,v));
}
function buildWulingGrid(){
  const x0=104*CELL,x1=152*CELL,z0=-184*CELL,z1=-141*CELL,step=CELL/10;
  const cols=Math.round((x1-x0)/step)+1,rows=Math.round((z1-z0)/step)+1;
  const heights=new Float32Array(cols*rows),peaks=[];
  const rng=mulberry32(48721);
  // 峰群从溪谷向两侧展开，留出贯通南北的观景通道。
  for(const side of [-1,1]) for(let row=0;row<3;row++) {
    for(let i=-4;i<=4;i++) {
      const z=WULING.z+i*61+(rng()-.5)*36;
      const x=wulingStream(z).x+side*(85+row*82+rng()*28);
      if(wulingWeight(x,z)<.52) continue;
      const h=78+rng()*105+row*14;
      peaks.push([x,z,19+rng()*19,16+rng()*15,h,rng()*3]);
      if(rng()<.7) peaks.push([x+side*27,z+22,14+rng()*9,16,h*(.43+.32*rng()),rng()*3]);
    }
  }
  // 各石柱保留原位置，用独立的节理方向、偏心峰冠和断层塑造剪影。
  const profiles=peaks.map(([x,z,rx,rz,h,angle],i)=>({
    x,z,rx,rz,h,c:Math.cos(angle),s:Math.sin(angle),extent:2.25*Math.max(rx,rz),
    lean:rng()*.38-.19,shoulder:.4+.29*rng(),split:i%3===0?.31:.07,
    notch:rng()*.62-.31,roundness:rng()*.75,phase:rng()*6.28
  }));
  for(let j=0;j<rows;j++) {
    const z=z0+j*step,creek=wulingStream(z);
    const nearby=profiles.filter(p=>Math.abs(z-p.z)<p.extent);
    for(let i=0;i<cols;i++) {
      const x=x0+i*step,k=j*cols+i,base=coarseHeight(x,z),weight=wulingWeight(x,z);
      heights[k]=base;
      if(!weight) continue;
      const n=fbm(x*.037,z*.037,3),grain=ridged(x*.097,z*.097,3);
      const d=Math.abs(x-creek.x)-creek.width+5*(n-.5);
      let rise=0;
      for(const p of nearby) {
        const dx=x-p.x,dz=z-p.z;
        if(Math.abs(dx)>p.extent) continue;
        const u=(dx*p.c+dz*p.s)/p.rx,v=(dz*p.c-dx*p.s)/p.rz;
        const r2=u*u+v*v;
        if(r2>5) continue;
        const seam=u-p.notch+.12*v+.14*(n-.5);
        const groove=1-smoothstep(.018,.16,Math.abs(seam));
        const flute=.043*Math.sin(u*12+p.phase)+.035*Math.sin(v*16+u*3);
        const r=lerp(Math.sqrt(Math.sqrt(u**4+v**4)),Math.sqrt(r2),p.roundness)
          +.18*(n-.5)+.075*(grain-.5)+flute;
        const foot=1-smoothstep(.78,1.94,r);
        const wall=1-smoothstep(.59,1.03,r+.075*groove);
        const crown=1-smoothstep(p.shoulder-.14,.81,r+p.lean*v);
        const cut=groove*p.split*smoothstep(-.55,.34,v);
        const top=clamp(.98+p.lean*u+.07*(n-.5)-cut,.46,1.06);
        rise=Math.max(rise,p.h*(.18*foot+.62*wall+.2*crown)*top);
      }
      // 差异风化留下薄岩台，山脚向溪流渐变成碎石滩。
      const strata=rise*.42+n*1.5;
      rise+=smoothstep(12,54,rise)*(.85*Math.sin(strata)+.26*Math.sin(2*strata));
      const bed=creek.level-3.6+4.4*smoothstep(-8,2,d)+.26*(grain-.45);
      const slope=creek.level+2+13*n+5*grain+Math.max(0,base-creek.level)*.48;
      // 东岸的河阶给步行留出平缓石滩。
      const shelf=x>creek.x ? 14+3*n : 3;
      const ground=lerp(bed,slope+rise+2*grain,smoothstep(shelf,48,d));
      const end=wulingEndDistance(z);
      // 洞内保留河床至暗处，抬岸接住岩拱的两翼。
      const bank=smoothstep(-2,10,d)*(1-smoothstep(12,35,d))*
        (1-smoothstep(WULING.caveDepth-8,WULING.caveDepth+14,end));
      const valley=lerp(slope+rise,ground+bank*(5+6*n),smoothstep(1,13,end));
      // 与青溪共用两级风化噪声，近水的步道和河床不参与侵蚀。
      const wear=smoothstep(12,41,valley-creek.level)*smoothstep(shelf+4,48,d);
      heights[k]=lerp(base,valley+wear*peakErosion(x,z,valley),weight);
    }
  }
  return {x0,x1,z0,z1,step,cols,rows,heights,peaks};
}
// 主沙海的网格间距约 5.2 米。站点、路边和边界沿用原三角面，其余地形平滑过渡。
function refineDunes(){
  const x0=136*CELL,x1=292*CELL,z0=-26*CELL,z1=138*CELL;
  const width=(x1-x0)/CELL,depth=(z1-z0)/CELL,stride=width+2;
  const step=CELL/3,cols=1+width*3,rows=1+depth*3;
  const heights=new Float32Array(cols*rows),blend=new Float32Array(stride*(depth+2));
  function weight(x,z){
    if(nearRoad(x,z,30) || gizaMargin(x,z)<76 || simbelDistance(x,z)<1) return 0;
    for(const s of SITES) if(s!==SITE.desert && siteDistance(s,x,z)<s.r1+50) return 0;
    const clear=siteBlend(SITE.desert,x,z)>0?plateauClearance(x,z,gizaMargin(x,z)):1;
    return clear*smoothstep(.28,.93,duneMask(x,z))*smoothstep(6,18,coarseHeight(x,z))
      *smoothstep(0,50,Math.min(x-x0,x1-x,z-z0,z1-z));
  }
  function simbelDistance(x,z){
    return Math.hypot((x-SITE.simbel.x)/380,(z-SITE.simbel.z)/315);
  }
  for(let j=0;j<=depth;j++) for(let i=0;i<=width;i++)
    blend[j*stride+i]=weight(x0+i*CELL,z0+j*CELL);
  function along(k,t){return catmull(H[k-1],H[k],H[k+1],H[k+2],t);}
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const x=x0+i*step,z=z0+j*step,h=coarseHeight(x,z);
    const a=(z0+HALF)/CELL+Math.floor(j/3),b=(x0+HALF)/CELL+Math.floor(i/3);
    const k=a*N1+b,u=i%3/3,v=j%3/3;
    const m=Math.floor(j/3)*stride+Math.floor(i/3);
    const w=lerp(lerp(blend[m],blend[m+1],u),lerp(blend[m+stride],blend[m+stride+1],u),v);
    heights[j*cols+i]=h;
    if(!w) continue;
    const crest=catmull(along(k-N1,u),along(k,u),along(k+N1,u),along(k+2*N1,u),v);
    const s=.8*x+.6*z,t=.8*z-.6*x;
    const ripple=barchans(s/52+.37*vnoise(x*.02,z*.014),t/71+.18*vnoise(x*.011,z*.018));
    const secondary=3.1*ripple*smoothstep(.18,.58,vnoise(s*.008,t*.009));
    heights[j*cols+i]=lerp(h,crest+secondary,w);
  }
  return {x0,x1,z0,z1,cols,rows,step,heights};
}

function peakGrid(x,z){
  if(x>=sandGrid.x0 && x<sandGrid.x1 && z>=sandGrid.z0 && z<sandGrid.z1) return sandGrid;
  if(x>=rainbowGrid.x0 && x<rainbowGrid.x1 && z>=rainbowGrid.z0 && z<rainbowGrid.z1) return rainbowGrid;
  if(x>=wulingGrid.x0 && x<wulingGrid.x1 && z>=wulingGrid.z0 && z<wulingGrid.z1) return wulingGrid;
  if(x>=terraces.x0 && x<terraces.x1 && z>=terraces.z0 && z<terraces.z1) return terraces;
  if(x>=fjordGrid.x0 && x<fjordGrid.x1 && z>=fjordGrid.z0 && z<fjordGrid.z1) return fjordGrid;
  if(z<volcanicTiles[8].z1 && z>=volcanicTiles[0].z0 && x>=volcanicTiles[0].x0 && x<volcanicTiles[8].x1){
    const center=volcanicTiles[4];
    return volcanicTiles[(z<center.z0?0:z<center.z1?3:6)+(x<center.x0?0:x<center.x1?1:2)];
  }
  const p=x<4000?peakLand:peakBay;
  return x>=p.x0 && x<p.x1 && z>=p.z0 && z<p.z1?p:null;
}

// 到最近河道的距离（取最近的网格点，够用）
function riverDist(x, z) {
  const ix = clamp(Math.round((x + HALF) / CELL), 0, SEG), iz = clamp(Math.round((z + HALF) / CELL), 0, SEG);
  const d=RD[iz * N1 + ix];
  if(x>=QINGXI.start && x<=QINGXI.mouth && z< -1000 && z> -1800)
    return Math.min(d,Math.abs(z-creekSection(x).z));
  return d;
}

// 河面高度（不在河道附近时返回 -1e9）
function riverSurface(x, z) {
  const ix = clamp(Math.round((x + HALF) / CELL), 0, SEG), iz = clamp(Math.round((z + HALF) / CELL), 0, SEG);
  return RS[iz * N1 + ix];
}

function coarseHeight(x, z) {
  const fx = clamp((x + HALF) / CELL, 0, SEG - 1e-6), fz = clamp((z + HALF) / CELL, 0, SEG - 1e-6);
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const i = iz * N1 + ix;
  const a = H[i], b = H[i + 1], c = H[i + N1], d = H[i + N1 + 1];
  // 地面、道路与碰撞共用渲染网格的对角线，陡壁处也不会悬空。
  return tx+tz<=1 ? a+(b-a)*tx+(c-a)*tz : d+(c-d)*(1-tx)+(b-d)*(1-tz);
}

function getHeight(x,z) {
  const patch=peakGrid(x,z);
  if(!patch) return coarseHeight(x,z);
  const {step,cols,rows,heights}=patch;
  const u=(x-patch.x0)/step,v=(z-patch.z0)/step;
  const i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v));
  const k=j*cols+i,dx=u-i,dz=v-j;
  const a=heights[k],b=heights[k+1],c=heights[k+cols],d=heights[k+cols+1];
  return dx+dz<=1?a+(b-a)*dx+(c-a)*dz:d+(c-d)*(1-dx)+(b-d)*(1-dz);
}

function getSlope(x, z) {
  const e = peakGrid(x,z)?.step || CELL;
  return Math.hypot((getHeight(x + e, z) - getHeight(x - e, z)) / (2 * e), (getHeight(x, z + e) - getHeight(x, z - e)) / (2 * e));
}

function forestDensity(x,z) {
  const patches = fbm(x/WORLD_SCALE*0.004+50,z/WORLD_SCALE*0.004+80,3);
  return clamp(0.7*patches + 0.52*forestMask(x,z) - 0.35*zoneWeight(STEPPE,x,z),0,1);
}

// 环城步道以外，沿街口向田野伸出的村路在原地形上铺设，不参与城区整平。
function planMetroFringe() {
  const s=SITE.metro,lanes=[],lots=[],fields=[],rng=mulberry32(29213);
  function lane(side,points) {
    const road=points.map(([u,v])=>[s.x+[u,v,-u,-v][side],s.z+[v,-u,-v,u][side]]);
    lanes.push(road);
    ROADS.push(road);
    return road;
  }
  // 支路正对城市街口，沿街商铺与田间村道构成环线，南北两侧接回原有干道。
  for(let side=0;side<4;side++) {
    let junction;
    for(const sign of [-1,1]) {
      const offset=sign*3*CITY_BLOCK;
      const bend=sign*(18+rng()*27);
      junction=[offset+bend,566];
      const far=[offset+sign*116,620+rng()*30],end=[offset+sign*173,609+rng()*54];
      lane(side,[[offset,CITY_EDGE],[offset,490],[offset+bend*.32,526],
        junction,[offset+bend*1.32,600],far,end]);
      const left=sign*(58+45*rng()),right=sign*(359+66*rng());
      lane(side,[[0,486],[left,477],[offset-sign*62,470+rng()*8],[offset,480],
        [offset+sign*83,475+rng()*13],[right,494+rng()*18],[sign*425,554],end]);
    }
    if(side===1 || side===3) lane(side,[[0,CITY_EDGE],[0,496],[-26,560],[-21,613],[26,660],
      [124,642],junction]);
  }
  // 西郊环路南行至乐园正门。
  const park=SITE.starlight;
  const sports=SITE.sports;
  ROADS.push([[s.x,sports.z-213],[sports.x+38,sports.z-213],[sports.x,sports.z-193],[sports.x,sports.z-173]]);
  ROADS.push([[s.x-554,s.z+425],[park.x,park.z-81*park.scale-32],[park.x,park.z-81*park.scale]]);
  const plant=SITE.nuclear;
  const airport=SITE.northAirport;
  const northRoad=lanes.find(path=>path[0][0]===s.x+3*CITY_BLOCK && path[0][1]===s.z-CITY_EDGE);
  // 原村道只保留向东的支路，接回新公路，移除与公路并行的弯道。
  const junctionZ=northRoad[3][1];
  northRoad.splice(0,4,[airportRoadX(junctionZ),junctionZ]);
  ROADS.push([[s.x+554,s.z+425],[plant.x-51,plant.z-192],
    [plant.x,plant.z-151],[plant.x,plant.z-101]]);
  // 沿道路按里程排院落。相邻支路共用地块清单，避免转角重叠。
  function reserve(lot) {
    const {x,z,r}=lot;
    if(siteDistance(park,x,z)<park.r1+r) return;
    if(siteDistance(airport,x,z)<airport.r1+r) return;
    if(siteDistance(s,x,z)<CITY_EDGE+r+1 || nearRoad(x,z,r+6)) return;
    if(lots.some(p=>(x-p.x)**2+(z-p.z)**2<(r+p.r+1.4)**2)) return;
    if(getHeight(x,z)<waterLevelAt(x,z)+3 || getSlope(x,z)>.28) return;
    lots.push(lot);
    if(lot.kind==='field') fields.push(lot);
  }
  function subdivide(road) {
    let next=14;
    for(let j=1;j<road.length;j++) {
      const [x,z]=road[j-1],[u,v]=road[j],length=Math.hypot(u-x,v-z);
      const dx=(u-x)/length,dz=(v-z)/length;
      for(;next<length;) {
        const cx=x+next*dx,cz=z+next*dz,d=siteDistance(s,cx,cz)-CITY_EDGE;
        const inner=d<53,outer=d>125;
        for(const side of [-1,1]) {
          if(rng()<(inner ? .08 : outer ? .22 : .13)) continue;
          const p=rng(),kind=inner && p<.64?'shop':outer && p<.38?'field':
            p>(inner?.91:.79)?'orchard':'house';
          const farm=kind==='field'||kind==='orchard';
          const w=farm?24+rng()*7:kind==='shop'?15+rng()*3:9+rng()*4;
          const depth=farm?20+rng()*6:9+rng()*3,r=Math.hypot(w,depth)/2+1;
          const setback=r+7+rng()*(inner?2:7),shift=(rng()-.5)*4;
          const a=Math.atan2(-side*dz,side*dx)+(rng()-.5)*(inner ? .06 : .25);
          reserve({x:cx+dz*side*setback+shift*dx,z:cz-dx*side*setback+shift*dz,
            a,w,depth,r,kind,setback,floors:kind==='shop'?3+Math.floor(rng()*2):inner?2:outer?1:1+Math.floor(rng()*2)});
        }
        next+=inner?25:outer?36:27;
      }
      next-=length;
    }
  }
  for(const road of lanes) subdivide(road);
  // 利用现有南北干道布置两处村落。
  for(const sign of [-1,1]) subdivide([[s.x,s.z+sign*CITY_EDGE],[s.x,s.z+sign*(sign>0?704:600)]]);
  // 在村后留出成片耕地，田块成组分布，保留田埂间隙。
  for(let side=0;side<4;side++) for(const sign of [-1,1]) {
    const angle=side*Math.PI/2,base=sign*(109+rng()*56);
    for(let i=-1;i<=1;i++) for(let j=0;j<2;j++) {
      const u=base+i*50,v=550+j*48+rng()*4;
      reserve({x:s.x+u*Math.cos(angle)+v*Math.sin(angle),z:s.z+v*Math.cos(angle)-u*Math.sin(angle),
        a:angle+.08*sign,w:34,depth:28,r:22.1,kind:i===1&&j?'orchard':'field'});
    }
  }
  // 先完成原地块排布，再分配户型，避免住宅升级移动邻近道路和果园。
  let villa=0;
  for(const lot of lots) if(lot.kind==='house') {
    lot.style=(villa++*5)%8;
    lot.floors=2;
  }
  // 在原址扩建，沿用地块规划的道路退距和相邻院落间距。
  for(const lot of lots) if(lot.kind==='house'||lot.kind==='shop') {
    const {x,z,w,depth}=lot;
    for(const scale of [1.24,1.16,1.08]) {
      const r=Math.hypot(w,depth)*scale/2+1;
      if(siteDistance(s,x,z)<CITY_EDGE+r+1 || siteDistance(park,x,z)<park.r1+r ||
         nearRoad(x,z,r+6) || lots.some(p=>p!==lot && Math.hypot(x-p.x,z-p.z)<r+p.r+1.4)) continue;
      Object.assign(lot,{w:w*scale,depth:depth*scale,r});
      break;
    }
  }
  return {lanes,lots,fields};
}
let peakLand,peakBay,fjordGrid,volcanicTiles,terraces,rainbowGrid,wulingGrid,sandGrid,METRO_FRINGE;
function* generateTerrainStages(){
  // 按原顺序填充网格，整坡和局部加密都依赖完整的高度与河床数据。
  const batches=16;
  let row=0;
  for(let batch=0;batch<batches;batch++){
    yield [2+batch,`计算地势与河床（${batch+1}/${batches}）`];
    const end=Math.floor((batch+1)*N1/batches);
    while(row<end) buildHeightRow(row++);
  }
  yield [18,'平整道路与坡面'];
  gradeRoads();
  yield [19,'塑造青溪峰林与海湾'];
  peakLand=refineKarst({x:KARST.x-95,z:KARST.z-685},580,535,5);
  peakBay=refineKarst(SEA_KARST,760,720,3);
  yield [20,'细化冰川与峡湾'];
  fjordGrid=refineKarst(FJORD.grid,1030,680,3);
  yield [21,'生成火山岛'];
  volcanicTiles=buildVolcanicTiles();
  yield [22,'构建五彩池'];
  terraces=buildTerraces();
  rainbowGrid=buildRainbowValley();
  yield [23,'细化武陵峰林'];
  wulingGrid=buildWulingGrid();
  sandGrid=refineDunes();
  // 局部网格全部就绪后才可使用 getHeight。
  VOLCANO.floor=getHeight(VOLCANO.x,VOLCANO.z);
  VOLCANO.rim=0;
  for(let a=0;a<6.283;a+=.2){
    VOLCANO.rim=Math.max(VOLCANO.rim,getHeight(VOLCANO.x+Math.sin(a)*VOLCANO.cr,VOLCANO.z+Math.cos(a)*VOLCANO.cr));
  }
  yield [24,'规划城郊与道路'];
  METRO_FRINGE=planMetroFringe();
}
// 首页由 boot 逐步驱动，独立预览和命令行工具仍同步取得完整世界。
function finishStages(steps){
  let step=steps.next();
  while(!step.done) step=steps.next();
  return step.value;
}
const terrainSteps=generateTerrainStages();
if(globalThis.document?.currentScript?.dataset?.staged!=='true'){
  finishStages(terrainSteps);
}

function nearMetroLot(x,z,margin,plots=METRO_FRINGE.lots) {
  const d=siteDistance(SITE.metro,x,z);
  return d>CITY_EDGE-margin && d<790+margin &&
    plots.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+margin)**2);
}

// 当前所在区域名称
function landformAt(x,z) {
  if(Math.abs(x-417)<115 && Math.abs(z-RAINBOW_FALL.z)<130) return RAINBOW_FALL.name;
  if(wulingWeight(x,z)>.35) return WULING.name;
  if(terraceDistance(x,z)<1.13) return TRAVERTINE.name;
  const dxY=x-YARDANG.x,dzY=z-YARDANG.z;
  if(Math.abs(dxY)<330 && Math.abs(dzY)<510){
    const c=Math.cos(YARDANG.ang),s=Math.sin(YARDANG.ang);
    if(Math.abs(c*dxY-s*dzY)<250 && Math.abs(s*dxY+c*dzY)<455) return YARDANG.name;
  }
  if(fjordWeight(x,z)>.38) return FJORD.name;
  if(iceRegion(x,z) && getHeight(x,z)>0 && polarCover(x,z,1)>.55)
    return z< -4800?'云霁冰川':NORTH_ICE.name;
  if(castleTownDistance(x,z)<=0) return '天守阁城下町';
  const plaza=cityPlaza(x,z);
  if(plaza) return plaza.name;
  if(nearMetroLot(x,z,13)) return '镜湖新城 · 城郊村镇';
  if(inKarstBay(x,z)) return SEA_KARST.name;
  if(x>=QINGXI.start && x<QINGXI.mouth && Math.abs(z-creekSection(x).z)<92) return '青溪';
  if(karstWeight(x,z)>.52) return KARST.name;
  if(bambooRadius(x,z)<1) return BAMBOO_GROVE.name;
  if(courtBambooRadius(x,z)<1) return '环院竹林';
  if(Math.abs(x-JET_DOCK.x)<5 && Math.abs(z-JET_DOCK.z)<10) return JET_DOCK.name;
  for (const p of GIZA) if (Math.max(Math.abs(x-p.x),Math.abs(z-p.z))<p.base/2+27) return p.name;
  if (Math.hypot(x-SPHINX.x,z-SPHINX.z)<41*SPHINX.scale) return SPHINX.name;
  if (Math.abs(x-AVENUE.x)<24*AVENUE.scale && z>SITE.karnak.z+75*AVENUE.scale && z<SITE.luxor.z-78*AVENUE.scale) return '狮身像大道';
  if (siteDistance(SITE.karnak,x,z)<SITE.karnak.r1) return SITE.karnak.name;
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
  if(courtDistance(x,z)<=0 && label!==CHINA_COURT.name) return CHINA_COURT.name+' · '+label;
  return label;
}
