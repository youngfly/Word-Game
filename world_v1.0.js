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
const WORLD = 5000;            // 地形网格边长
const SEG = 320;               // 网格分段数
const CELL = WORLD / SEG;      // 每格边长
const HALF = WORLD / 2;
const N1 = SEG + 1;
const SEA = 0;                 // 海平面高度
const LIMIT = 2500;            // 飞行边界半径
const DEG = Math.PI / 180;

// ---------- 山脉与湖泊 ----------
const MOUNTAINS = [
  { x: 300, z: -750, rx: 700, rz: 430, h: 300 },   // 主雪山（东北）
  { x: -800, z: -520, rx: 380, rz: 330, h: 190 },  // 西侧雪山
  { x: 900, z: 300, rx: 300, rz: 300, h: 150 },    // 东侧山丘
];
// 每个湖都有自己的水面高度（level），都高于海平面：上游的湖高、下游的湖低，
// 湖水靠河流串起来，最后注入大海。depth 是湖心水深。
const LAKES = [
  { x: -450, z: 380, r: 250, name: '镜湖', level: 13, depth: 6 },
  { x: 560, z: 650, r: 150, name: '翡翠湖', level: 7, depth: 4 },
];
const LAKE_BANK = 0.25;   // 湖堤向自然地形过渡的宽度（以湖半径为单位）

// 到湖心的归一化距离（带一点噪声，岸线才不是正圆）；< 1 表示在湖里
function lakeDist(l, x, z) {
  return (Math.hypot(x - l.x, z - l.z) + (fbm(x * 0.01 + 3, z * 0.01 + 9, 2) - 0.5) * 60) / l.r;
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
const LAKE_SHORE = 0.06;   // 岸坡宽度（以湖半径为单位）：从水下 1.8 米升到高出水面 0.9 米
function lakeShape(h, d, l) {
  const bed = l.level - l.depth, top = l.level + 0.9;
  if (d <= 1) return lerp(bed, l.level - LAKE_EDGE_DEPTH, d * d);
  if (d >= LAKE_END) return h;
  const bank = lerp(l.level - LAKE_EDGE_DEPTH, top, smoothstep(1, 1 + LAKE_SHORE, d));   // 岸坡：岸线处连续
  const t = smoothstep(LAKE_HOLD, LAKE_END, d);
  return Math.max(lerp(bank, h, t), lerp(l.level + 0.6, h, t));   // 堤：贴近湖岸的一圈始终高于水面
}

// ---------- 火山岛（东北方海面上的一座海岛，火山坐落在岛中央） ----------
const VOLCANO = { x: 1500, z: -1300, r: 270, h: 250, cr: 62, depth: 38, isle: 520 };
const VOLCANO_RIM = VOLCANO.h * Math.pow(1 - VOLCANO.cr / VOLCANO.r, 1.7);   // 火山口沿的原始高度

// ---------- 沙漠与热带雨林 ----------
const DESERT = { x: -550, z: -880, r1: 175, r2: 300 };
const JUNGLE = { x: -600, z: 850, r: 250 };

function desertMask(x, z) {
  return 1 - smoothstep(DESERT.r1 + 30, DESERT.r2 + 40, Math.hypot(x - DESERT.x, z - DESERT.z));
}
function jungleMask(x, z) {
  const d = Math.hypot(x - JUNGLE.x, z - JUNGLE.z) + (fbm(x * 0.008 + 31, z * 0.008 + 17, 2) - 0.5) * 110;
  return 1 - smoothstep(JUNGLE.r * 0.8, JUNGLE.r * 1.12, d);
}

// 不含站点平整的原始地形高度
function baseHeight(x, z) {
  const r = Math.hypot(x, z);
  const warp = (fbm(x * 0.0013 + 11.3, z * 0.0013 + 7.7, 4) - 0.5) * 2;
  const coast = 1450 + warp * 220;
  const mask = 1 - smoothstep(coast - 520, coast, r);
  let h = -24 + mask * (25 + fbm(x * 0.0035, z * 0.0035, 5) * 38);
  for (const m of MOUNTAINS) {
    const dx = (x - m.x) / m.rx, dz = (z - m.z) / m.rz;
    const g = Math.exp(-(dx * dx + dz * dz) * 1.6);
    if (g > 0.002) h += g * m.h * (0.3 + 0.7 * ridged(x * 0.0028 + m.x, z * 0.0028 + m.z, 4));
  }
  // 火山岛：先垫起一座海岛（四周是缓坡沙滩），再在岛中央堆火山锥，顶部削平成火山口并向下凹
  const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  if (dv < VOLCANO.isle) {
    const t = 1 - dv / VOLCANO.isle;
    const land = 7 + fbm(x * 0.006 + 2, z * 0.006 + 8, 3) * 12;
    h = Math.max(h, lerp(-24, land, smoothstep(0, 0.3, t)));
    const tv = 1 - dv / VOLCANO.r;
    if (tv > 0) {
      const n = 1 + (fbm(x * 0.012 + 5, z * 0.012 + 9, 2) - 0.5) * 0.5 * (1 - tv);   // 只让山腰起伏，火山口沿保持整齐
      let c = Math.min(VOLCANO.h * Math.pow(tv, 1.7) * n, VOLCANO_RIM);
      if (dv < VOLCANO.cr) c -= VOLCANO.depth * (1 - (dv / VOLCANO.cr) * (dv / VOLCANO.cr));
      h += c;
    }
  }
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
  for (let r = 700; r < 2300; r += 4) if (baseHeight(sx * r, sz * r) < 0.6) return r;
  return 2300;
}

// ---------- 站点（建筑群）布局 ----------
const BEACH_ANG = 55 * DEG;    // 沙滩方位：东南
const LIGHT_ANG = 265 * DEG;   // 灯塔方位：正西偏南
const rHarbor = coastRadius(0);
const rBeach = coastRadius(BEACH_ANG);
const rLight = coastRadius(LIGHT_ANG);

// r1：完全平整的半径；r2：过渡到自然地形的半径；lift：相对原地形抬高；clear：上空最小飞行高度（相对站点地面）
const SITES = [
  { id: 'castle', name: '城堡', x: -150, z: -50, r1: 105, r2: 230, lift: 24, clear: 100 },
  { id: 'town', name: '小镇', x: -850, z: -50, r1: 150, r2: 260, clear: 30 },
  { id: 'village', name: '村庄', x: 480, z: 80, r1: 95, r2: 190, clear: 22 },
  { id: 'lakeVillage', name: '湖畔小屋', x: -650, z: 655, r1: 60, r2: 120, clear: 18 },
  { id: 'pagoda', name: '寺庙', x: 380, z: 480, r1: 40, r2: 120, lift: 16, clear: 42 },
  { id: 'farm', name: '农场', x: 200, z: 300, r1: 110, r2: 200, clear: 18 },
  { id: 'windmill', name: '风车', x: 700, z: -130, r1: 50, r2: 120, lift: 10, clear: 28 },
  { id: 'harbor', name: '港口', x: 0, z: rHarbor - 60, r1: 70, r2: 150, h: 3, clear: 20, ang: 0 },
  { id: 'beach', name: '沙滩', x: Math.sin(BEACH_ANG) * (rBeach - 60), z: Math.cos(BEACH_ANG) * (rBeach - 60), r1: 150, r2: 260, h: 1.6, clear: 0, ang: BEACH_ANG },
  { id: 'lighthouse', name: '灯塔', x: Math.sin(LIGHT_ANG) * (rLight - 12), z: Math.cos(LIGHT_ANG) * (rLight - 12), r1: 26, r2: 80, h: 5, clear: 48, ang: LIGHT_ANG },
  { id: 'runway', name: '机场', x: 0, z: rHarbor - 400, seg: 100, r1: 45, r2: 110, clear: 0 },
  { id: 'japan', name: '日本园林', x: 150, z: -200, r1: 120, r2: 220, clear: 72 },
  { id: 'desert', name: '沙漠', x: DESERT.x, z: DESERT.z, r1: DESERT.r1, r2: DESERT.r2, clear: 92 },
  { id: 'rome', name: '古罗马神庙', x: 1000, z: -500, r1: 110, r2: 200, clear: 40 },
  { id: 'garden', name: '中式园林', x: -900, z: 400, r1: 100, r2: 180, clear: 34 },
  { id: 'mosque', name: '清真寺', x: 300, z: 900, r1: 90, r2: 170, clear: 60 },
];
const SITE = {};
for (const s of SITES) {
  if (s.h === undefined) s.h = baseHeight(s.x, s.z) + (s.lift || 0);
  SITE[s.id] = s;
}

function distSeg(x, z, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(x - ax - vx * t, z - az - vz * t);
}

function siteDistance(s, x, z) {
  return s.seg ? distSeg(x, z, s.x, s.z + s.seg, s.x, s.z - s.seg) : Math.hypot(x - s.x, z - s.z);
}

function siteBlend(s, x, z) {
  const d = siteDistance(s, x, z);
  return d >= s.r2 ? 0 : 1 - smoothstep(s.r1, s.r2, d);
}

function applySites(h, x, z) {
  for (const s of SITES) {
    const w = siteBlend(s, x, z);
    if (w > 0) h = lerp(h, s.h, w);
  }
  return h;
}

// ---------- 河流：雪山源头 → 镜湖 → 翡翠湖 → 大海，水面一路从高到低 ----------
const RIVER_HW = 22;        // 河道半宽
const RIVER_DEPTH = 4.2;    // 河床比水面低多少（要低于海浪最低点，河口才不会被浪花露出河床）
const RIVER_BANK = 34;      // 河岸向自然地形过渡的宽度
const RIVER_MAX_DROP = 2.0; // 每 9 米最多降多少米（落差太陡时河床在高度网格上会被切得坑坑洼洼，轮船开不过去）
// 三段河道首尾相接：上游从雪山山谷流进镜湖，中游从镜湖流进翡翠湖，下游从翡翠湖注入大海。
// 每一段的起点都落在上游水体的岸边、终点落在下游水体的岸边，所以整条水系是连通的。
const RIVER_SEGS = [
  // 上游：雪山脚下的泉眼 → 镜湖北岸
  [[-412, -427], [-400, -400], [-430, -330], [-450, -250], [-470, -160], [-490, -60], [-500, 40], [-490, 120], [-475, 185]],
  // 中游：镜湖东岸 → 翡翠湖西岸（绕开机场、农场、寺庙）
  [[-205, 405], [-110, 445], [-10, 480], [110, 510], [230, 560], [330, 615], [420, 648]],
  // 下游：翡翠湖南岸 → 大海
  [[590, 740], [612, 830], [632, 920], [648, 1000], [662, 1080], [676, 1160]],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

// 沿河道采样。s 为水面高度：整条水系顺流单调不增，并且与两端的湖面、海面齐平，
// 所以河面、湖面、海面首尾相接、没有台阶，轮船可以从源头一路开到海里。
const RIVER_OUTLET = 10;  // 出湖后水面从湖面高度缓缓降下来的采样点数（约 90 米的缓坡）
const RIVER_INLET = 12;   // 入湖 / 入海前水面平滑降到下游水面的采样点数（约 108 米）
const RIVER = [];
(function () {
  for (let si = 0; si < RIVER_SEGS.length; si++) {
    const ctrl = RIVER_SEGS[si];
    const pts = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      const p0 = ctrl[Math.max(i - 1, 0)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(i + 2, ctrl.length - 1)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 9));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        pts.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
      }
    }
    pts.push(ctrl[ctrl.length - 1]);
    // 下游端的水位：注入下游的湖面或海面
    const down = si < RIVER_SEGS.length - 1 ? LAKES[si].level : SEA;
    // 河面水带最后一个采样点：水面到这里必须已经降到下游水面（否则水带末端会高出湖面圆盘，两层水面互相闪烁）。
    // 岸线带噪声、不是单调的，所以从河段末尾往回找「最后一个还在湖面范围之外」的采样点。
    // 注意只认下游那个湖，不能用 lakeZoneAt（河段起点的采样点在上游湖的岸带里）
    let zLast = pts.length - 1;
    if (si < RIVER_SEGS.length - 1) {
      for (let i = pts.length - 1; i >= 0; i--) if (lakeDist(LAKES[si], pts[i][0], pts[i][1]) >= LAKE_HOLD) { zLast = i; break; }
    }
    // 上游端的水位：接上一段的湖面；第一段没有上游，就取源头处的地面高度（泉眼）
    let s = si === 0 ? baseHeight(pts[0][0], pts[0][1]) : LAKES[si - 1].level;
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
      RIVER.push({ x: p[0], z: p[1], s, wet: !lakeCoverAt(p[0], p[1]), hw, head: si === 0 && i === 0, seg: si });
    }
  }
})();

// 最近的河道采样点（超出 70 的范围直接忽略）
function riverAt(x, z) {
  let best = 4900, bi = -1;
  for (let i = 0; i < RIVER.length; i++) {
    const p = RIVER[i], dx = x - p.x, dz = z - p.z;
    if (dx > 70 || dx < -70 || dz > 70 || dz < -70) continue;
    const d2 = dx * dx + dz * dz;
    if (d2 < best) { best = d2; bi = i; }
  }
  return bi < 0 ? null : { d: Math.sqrt(best), p: RIVER[bi] };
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
    const r = riverAt(x, z);
    if (r) {
      RD[i] = r.d; RS[i] = r.p.s;
      const sh = riverShape(h, r.d, r.p.s, r.p.hw);
      // 湖里已经有湖盆了，只把河床往下挖通、不筑堤（否则会在湖面上堆出一道横堤，把湖切成两半）；
      // 湖外照常筑堤，河水才漫不出去
      h = lakeAt(x, z) ? Math.min(h, sh) : sh;
    }
    H[i] = h;
  }
}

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
  return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
}

function getSlope(x, z) {
  const e = CELL;
  return Math.hypot((getHeight(x + e, z) - getHeight(x - e, z)) / (2 * e), (getHeight(x, z + e) - getHeight(x, z - e)) / (2 * e));
}

// 站点上空需要额外保持的飞行高度（向外逐渐过渡到 0，避免飞机被突然顶起）
function obstacleClearance(x, z) {
  let m = 0;
  for (const s of SITES) {
    if (!s.clear) continue;
    const d = siteDistance(s, x, z), rc = s.r1 + 20;
    const w = 1 - smoothstep(rc, rc + 220, d);
    if (w > 0) m = Math.max(m, s.clear * w);
  }
  return m;
}

function forestDensity(x, z) { return fbm(x * 0.006 + 50, z * 0.006 + 80, 3); }

// 当前所在区域名称
function regionAt(x, z) {
  for (const s of SITES) if (siteDistance(s, x, z) < Math.max(s.r1 + 40, 90)) return s.name;
  if (lakeAt(x, z)) return LAKES.find((l) => lakeDist(l, x, z) < 1).name;
  if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r * 0.85) return '火山岛';
  if (riverDist(x, z) < RIVER_HW + 8) return '河流';
  if (desertMask(x, z) > 0.5) return '沙漠';
  if (jungleMask(x, z) > 0.4) return '热带雨林';
  const h = getHeight(x, z);
  if (h < -3) return '海洋';
  if (h > 105) return '雪山';
  if (h < 3.2) return '沙滩';
  return forestDensity(x, z) > 0.52 ? '森林' : '草原';
}
