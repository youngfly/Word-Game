/* 云端漫游 v1.0 · 场景：几何拼装工具、地形、海洋、天空、灯光、树木、白云 */
'use strict';

const col = (hex) => new THREE.Color(hex);
const IslandPoints=THREE.TSL?window.islandGPU.Particles:THREE.Points;
function useSRGB(texture){
  if(THREE.TSL) texture.colorSpace=THREE.SRGBColorSpace;
  else texture.encoding=THREE.sRGBEncoding;
}
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion();
const _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// 暖色调色板
const P = {
  stone: col(0xd9d4c8), stoneD: col(0xb3ac9f), stoneL: col(0xeee9de), pave: col(0xd2c8b0),
  roofRed: col(0xdc4c3e), roofBlue: col(0x3f73bd), roofOrange: col(0xf28c3e), roofBrown: col(0x8c5b3d),
  roofGreen: col(0x4a9a6c), roofTeal: col(0x2e8088), roofGray: col(0x737a88),
  wallCream: col(0xfff3d6), wallYellow: col(0xffe08a), wallPeach: col(0xffc9a3), wallPink: col(0xffb5b5),
  wallWhite: col(0xfbfaf5), wallWood: col(0xbd8752), wallRed: col(0xcc4a3c), wallBlue: col(0x9cc9ee),
  wood: col(0x9c6b43), woodL: col(0xc89a66), woodD: col(0x6e4a2e), dark: col(0x3b302b),
  glass: col(0x8fd6f2), gold: col(0xf8cb4a), white: col(0xffffff), black: col(0x2a2a30),
  trunk: col(0x7a5234), pine: col(0x2f6b45), pineL: col(0x3f8555), leaf: col(0x5fae4a), leafL: col(0x7cc45a),
  palm: col(0x4fa65a), soil: col(0x8b6a45), hay: col(0xecc45c), water: col(0x4fb4e6),
  run: col(0x4a4d57), line: col(0xf4f4f0), lamp: col(0xffe9a0),
};
const BRIGHT = [col(0xff5a4d), col(0xffc93c), col(0x3fa7f5), col(0x35c2a0), col(0xff8fb1), col(0xff9a3c)];
const WALLS = [P.wallCream, P.wallYellow, P.wallPeach, P.wallPink, P.wallWhite];
const ROOFS = [P.roofRed, P.roofOrange, P.roofBrown, P.roofBlue, P.roofTeal];

// 人字形屋顶（屋脊沿 Z 轴）
function gableGeo(w, h, d) {
  const x = w / 2, z = d / 2;
  const A = [-x, 0, -z], B = [x, 0, -z], C = [0, h, -z], D = [-x, 0, z], E = [x, 0, z], F = [0, h, z];
  const tris = [A, C, B, D, E, F, A, D, F, A, F, C, B, C, F, B, F, E, A, B, E, A, E, D];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

// 把许多基础几何体拼成一个带顶点色的网格
class GeoBuilder {
  constructor() { this.p = []; this.c = []; this.ox = 0; this.oy = 0; this.oz = 0; this.ry = 0; }
  // 设置后续图元的原点、朝向和局部比例。每次切换原点时默认恢复原尺寸。
  unit = 1;
  at(x, y, z, ry = 0, unit = 1) { this.ox = x; this.oy = y; this.oz = z; this.ry = ry; this.unit=unit; return this; }
  xf(x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return _m2.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
  }
  base() {
    _m.makeRotationY(this.ry);
    if(this.unit!==1) _m.scale(_s.setScalar(this.unit));
    return _m.setPosition(this.ox, this.oy, this.oz);
  }
  add(geo, color, local) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    // 先做局部变换，再做整体变换（不能分两次应用，否则旋转/缩放会绕世界原点进行）
    g.applyMatrix4(local ? this.base().multiply(local) : this.base());
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.c.push(color.r, color.g, color.b); }
    return this;
  }
  // 与 box 同样以底面定位，细分盒外圈投影到圆角。
  bevel(w, h, d, x, y, z, color) {
    const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
    const p = g.attributes.position, radius = Math.min(w, h, d)*0.26;
    const hi = new THREE.Vector3(w, h, d).multiplyScalar(0.5).addScalar(-radius);
    const lo = hi.clone().negate(), core = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i);
      core.copy(_v).clamp(lo, hi);
      for (const axis of ['x', 'y', 'z']) {
        if (_v[axis] === core[axis]) _v[axis] = core[axis] = Math.sign(_v[axis]) * hi[axis];
      }
      _v.sub(core).setLength(radius).add(core);
      p.setXYZ(i, _v.x, _v.y, _v.z);
    }
    return this.add(g, color, this.xf(x, y + h / 2, z));
  }
  box(w, h, d, x, y, z, color, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, this.xf(x, y + h / 2, z, ry)); }
  // 窗户/灯具：本体正常着色，同时在夜间发光集合里登记一份略大的发光体
  glowBox(w, h, d, x, y, z, color, ry = 0) {
    this.box(w, h, d, x, y, z, color, ry);
    GLOW.at(this.ox, this.oy, this.oz, this.ry, this.unit).box(w + 0.16, h + 0.16, d + 0.16, x, y - 0.08, z, P.white, ry);
    return this;
  }
  cyl(rt, rb, h, x, y, z, color, seg = 10, ry = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, this.xf(x, y + h / 2, z, ry)); }
  cone(r, h, x, y, z, color, seg = 8, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg), color, this.xf(x, y + h / 2, z, ry)); }
  ball(r, x, y, z, color, sx = 1, sy = 1, sz = 1, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, this.xf(x, y, z, 0, 0, 0, sx, sy, sz)); }
  gable(w, h, d, x, y, z, color, ry = 0) { return this.add(gableGeo(w, h, d), color, this.xf(x, y, z, ry)); }
  // 三角形（双面渲染），坐标为局部坐标
  tri(a, b, c, color) {
    const m = this.base();
    for (const p of [a, b, c]) { _v.set(p[0], p[1], p[2]).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); this.c.push(color.r, color.g, color.b); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
  mesh(mat, cast = true) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  }
}

// 夜间发光集合：窗户、路灯等除了正常着色外，还在这里登记一份，天黑后会亮起来
const GLOW = new GeoBuilder();

// 小型运动部件保留球面、圆柱等原始法线。三角面和无自带法线的组件仍用几何法线。
class CurvedBuilder extends GeoBuilder {
  constructor(){super();this.normals=[];}
  add(geo,tint,matrix){
    const shape=geo.index?geo.toNonIndexed():geo;
    const offset=this.p.length;
    super.add(shape,tint,matrix);
    if(shape.attributes.normal){
      this.normals.length=offset;
      for(const n of shape.attributes.normal.array) this.normals.push(n);
    }
    return this;
  }
  geometry(){
    const g=super.geometry();
    const n=g.attributes.normal.array;
    this.normals.forEach((value,i)=>n[i]=value);
    return g;
  }
}

// 合批后没有统一 UV，用局部坐标投影，运动中的纹理跟随模型。
// 在顶点阶段识别共用调色板，避免为每个门窗、金属包边拆分绘制调用。
function islandFinish(kind){
  const paint=kind==='paint', cloth=kind==='cloth';
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
    roughness:paint ? .34 : cloth ? .94 : .83,metalness:paint ? .12 : 0});
  mat.name='island-'+kind;
  if(THREE.TSL) mat.userData.finishKind=kind;
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{finishNoise:SAND.noise,finishRain:WIND.rain,
      finishSky:poolTop,finishHorizon:poolHorizon,finishSun:waterLight,finishGlass:{value:P.glass},
      finishGold:{value:P.gold},finishWood:{value:P.wood},finishDarkWood:{value:P.woodD},
      finishLightWood:{value:P.woodL},finishWallWood:{value:P.wallWood}});
    const varying='varying vec3 finishPos, finishFlags;\n';
    shader.vertexShader=varying+`
      uniform vec3 finishGlass,finishGold,finishWood,finishDarkWood,finishLightWood,finishWallWood;
      float matchesTint(vec3 tint){vec3 d=color.rgb-tint;return 1.-step(.00001,dot(d,d));}
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      finishPos=position;
      finishFlags=vec3(matchesTint(finishGlass),matchesTint(finishGold),
        max(max(matchesTint(finishWood),matchesTint(finishDarkWood)),max(matchesTint(finishLightWood),matchesTint(finishWallWood))));`);
    shader.fragmentShader=varying+`
      uniform sampler2D finishNoise;
      uniform float finishRain;
      uniform vec3 finishSky,finishHorizon,finishSun;
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 fn=abs(cross(dFdx(finishPos),dFdy(finishPos)));
      vec2 st=fn.y>max(fn.x,fn.z)?finishPos.xz:vec2(fn.x>fn.z?finishPos.z:finishPos.x,finishPos.y);
      float glazing=finishFlags.x, gilding=finishFlags.y, timber=finishFlags.z;
      float porous=1.-max(glazing,gilding);
      vec3 grain=texture2D(finishNoise,st*${cloth?'4.0':paint?'1.5':'0.34'}).rgb-.5;
      vec3 strata=texture2D(finishNoise,st*mix(vec2(.047),vec2(.62,.055),timber)+grain.g*.027).rgb-.5;
      float nearDetail=1.-smoothstep(24.,180.,length(vViewPosition));
      float wetness=finishRain*(.35+.65*max(0.,inverseTransformDirection(normal,viewMatrix).y));
      float pores=grain.r*.065+grain.g*.13+strata.g*.32+timber*strata.b*.42;
      diffuseColor.rgb*=1.+porous*(pores*nearDetail*${paint?'.12':cloth?'.32':'1.'}-.14*wetness);
      normal=normalize(normal+vec3(grain.gb,strata.g)*porous*nearDetail*${paint?'.02':cloth?'.045':'.075'});
      roughnessFactor=mix(roughnessFactor,.22,gilding);
      roughnessFactor=mix(roughnessFactor,.15,glazing);
      metalnessFactor=mix(metalnessFactor,.65,gilding);
      ${paint?'roughnessFactor=mix(.79,roughnessFactor,smoothstep(.025,.12,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)));':''}
      roughnessFactor=clamp(roughnessFactor-.29*wetness+.08*grain.g*nearDetail,.14,1.);
    `).replace('#include <output_fragment>',`
      vec3 sight=normalize(vViewPosition);
      vec3 reflected=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
      vec3 skyColor=mix(finishHorizon,finishSky,smoothstep(.02,.83,reflected.y));
      skyColor*=mix(.16,1.,smoothstep(-.18,.08,reflected.y));
      float edge=1.-saturate(dot(normal,sight));
      float gloss=1.-roughnessFactor;
      float highlight=gloss*gloss*(.09+.5*edge*edge)+.26*glazing;
      outgoingLight=mix(outgoingLight,skyColor*mix(vec3(1.),diffuseColor.rgb,gilding),highlight);
      // 背光面保留天空的冷色，向光轮廓拾取地平线的暖光。
      float sunward=smoothstep(-.18,.68,dot(inverseTransformDirection(normal,viewMatrix),finishSun));
      float clearAir=1.-.74*finishRain;
      vec3 bounce=mix(vec3(.83,.93,1.12),vec3(1.08,1.015,.94),sunward);
      outgoingLight*=mix(vec3(1.),bounce,clearAir);
      outgoingLight+=finishHorizon*edge*edge*edge*clearAir*sunward*(.045+.15*gloss);
      #include <output_fragment>`);
  };
  return mat;
}
const MAT=islandFinish('masonry'), PAINT_MAT=islandFinish('paint'), SOFT_MAT=islandFinish('cloth');

// ---------- 地形 ----------
const DEEP_SEA_COLOR = [0.10, 0.33, 0.50];
function simbelSkirt(x,z) {
  const rear=(SITE.simbel.x-x)/SIMBEL_SCALE,across=(z-SITE.simbel.z)/SIMBEL_SCALE;
  if(rear<=0 || rear>=177 || Math.abs(across)>=140) return 0;
  return (1-smoothstep(.59,1,Math.hypot((rear-21)/145,across/137)))*smoothstep(0,27,rear);
}

function terrainColor(x, z, h, slope) {
  const n = fbm(x * 0.012, z * 0.012, 3);
  const n2 = fbm(x * 0.05 + 40, z * 0.05 + 17, 2);
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const SAND = [0.96, 0.88, 0.64], SAND_WET = [0.80, 0.72, 0.50];
  const GRASS_A = [0.54, 0.745, 0.255], GRASS_B = [0.335, 0.54, 0.21], FOREST = [0.25, 0.48, 0.235];
  const ROCK = [0.58, 0.55, 0.52], ROCK_D = [0.44, 0.42, 0.42], SNOW = [0.98, 0.99, 1.0];
  let c;
  // 相对当地水面的高度：湖里、河里按当地水面算，其余按海面算
  const wl = waterLevelAt(x, z), hr = h - wl;
  if (hr < 0.4) {
    c = mix(SAND_WET, DEEP_SEA_COLOR, smoothstep(0.4, -16, hr)); // 水下：湿沙过渡到深蓝
  } else {
    const sandTop = 3.4 + n * 1.6;
    const grass = mix(mix(GRASS_A, GRASS_B, n), FOREST, smoothstep(30, 80, h) * 0.8);
    c = mix(SAND, grass, smoothstep(sandTop, sandTop + 1.2, hr));
    const rock = mix(ROCK, ROCK_D, n2);
    c = mix(c, rock, smoothstep(0.75, 1.15, slope) * smoothstep(4, 9, h));   // 陡坡露岩
    c = mix(c, rock, smoothstep(95, 130, h + n * 20) * 0.85);               // 高山岩石带
  }
  if (hr > 0.4) {
    // 高地迎风草坡、干旱林地和峡谷沉积岩，按同一组地貌权重过渡。
    const prairie = zoneWeight(STEPPE,x,z), savanna = zoneWeight(SAVANNA,x,z);
    const gorge = zoneWeight(CANYON,x,z), forest = forestMask(x,z);
    if (prairie) {
      // 较高的坡肩草色偏黄，低洼处偏深绿。条带沿山势铺开，跨越多个地形格。
      const swale=vnoise((x+.36*z)*.0027+9,(z-.36*x+h*2.9)*.0075);
      const sunGrass=smoothstep(.13,.88,swale*.42+n*.34+smoothstep(70,148,h)*.24);
      const meadow = mix([.325,.50,.235],[.594,.708,.353],sunGrass);
      c = mix(c,mix(meadow,ROCK_D,smoothstep(0.45,0.83,slope)),prairie);
    }
    if (savanna) c = mix(c,mix([.455,.56,.21],[.825,.735,.355],.76*n+.24*n2),savanna);
    if (forest) c = mix(c,mix([0.13,0.37,0.22],[0.31,0.53,0.25],n2),forest*(1-smoothstep(86,129,h)));
    if (gorge) {
      const layer = Math.sin((h+4*n)*0.32)*0.5+0.5;
      const cliffs = mix([0.59,0.25,0.16],[0.92,0.58,0.34],layer);
      c = mix(c,mix([0.83,0.54,0.34],cliffs,0.33+0.67*smoothstep(0.18,0.65,slope)),gorge);
    }
    // 大片浅蜜色细沙间夹着铁锈色的沉积带，细颗粒和明暗交由材质处理。
    const dm = desertMask(x, z);
    if (dm > 0) {
      const ochre = fbm((.8*x+.6*z)*.006+9,(.8*z-.6*x)*.002+4,3);
      const tint = smoothstep(.22,.82,ochre*.84+n*.16);
      c = mix(c, mix([.995,.815,.575],[.917,.609,.354],tint),dm*smoothstep(.4,5,hr));
    }
    // 热带雨林：更浓更深的绿
    const jm = jungleMask(x, z)*smoothstep(2,8,hr);
    if (jm > 0) c = mix(c, mix([0.17, 0.42, 0.21], [0.27, 0.56, 0.27], n2), jm * 0.92);
    // 火山岛：玄武岩，火山口内是烧红的岩石
    const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
    if (dv < VOLCANO.isle) {
      const ash=fbm(x*.009,z*.009,4);
      const rock=mix([.14,.14,.17],[.45,.42,.4],n2);
      const scoria=mix(rock,[.49,.24,.15],smoothstep(.49,.79,ash)*.83);
      const cover=smoothstep(.12,.78,slope)+1-smoothstep(475,865,dv+170*(ash-.5));
      const grove=mix([.15,.34,.22],[.56,.64,.29],n);
      c=mix(c,mix(grove,scoria,Math.min(1,cover)),smoothstep(1,8,h));
      if(h<6) c=mix(c,rock,(1-smoothstep(2,6,h))*smoothstep(.42,.62,ash));
      if(dv<VOLCANO.cr) c=mix(c,[.64,.19,.08],1-smoothstep(52,VOLCANO.cr,dv));
    }
    const summit=Math.hypot(x-FUJI.x,z-FUJI.z)/FUJI.rx;
    if(summit<1) {
      const gully=summitGully(x,z);
      const lava=mix([0.2,0.23,0.3],[0.5,0.49,0.55],0.48+n2*0.32-gully*0.18);
      c=mix(c,lava,(1-smoothstep(0.66,0.96,summit))*smoothstep(85,152,h));
    }
    // 河岸：沙色
    const rd = riverDist(x, z);
    if (rd < RIVER_HW + RIVER_BANK) c = mix(c, [0.92, 0.84, 0.62], (1 - smoothstep(RIVER_HW * 0.7, RIVER_HW + RIVER_BANK, rd)) * 0.8);
  }
  const skirt=simbelSkirt(x,z);
  if(skirt) c=mix(c,mix([.49,.38,.29],[.85,.7,.54],n2),skirt);
  // 海湾范围用于定位，只有实际出水的岛体才使用岩壁配色。
  const bay=h>SEA && inKarstBay(x,z) && bayHeight(SEA,x,z)>SEA;
  const karst=bay?1:karstWeight(x,z);
  if(karst && h>(bay?SEA:KARST.level)) {
    const green=mix([.095,.29,.20],[.42,.61,.26],n);
    const limestone=mix([.23,.33,.32],[.79,.80,.71],n2);
    const flutes=fbm(x*.061,z*.058,3);
    const flank=smoothstep(.56,1.98,slope)*(.38+.62*smoothstep(.21,.62,flutes));
    const face=bay?mix([.22,.29,.29],mix(green,limestone,flank),smoothstep(2,14,h)):mix(green,limestone,flank);
    c=mix(c,face,karst*smoothstep(0,2.8,h-(bay?SEA:KARST.level)));
  }
  const ridge=siteDistance(SITE.machu,x,z+134);
  if(ridge<324 && h>50) {
    const green=mix([0.20,0.37,0.14],[0.54,0.70,0.28],n);
    const cliff=mix([0.18,0.26,0.18],[0.56,0.54,0.44],n2);
    c=mix(c,mix(green,cliff,smoothstep(0.38,1.6,slope)),1-smoothstep(219,324,ridge));
  }
  const trail=inariDistance(x,z);
  if(trail<54) c=mix(c,mix([0.12,0.24,0.14],[0.38,0.51,0.21],n2),1-smoothstep(12,54,trail));
  if(h>142) c=mix(c,SNOW,snowCover(x,z,h,slope));
  if(iceRegion(x,z)) {
    const face=smoothstep(.28,1.1,slope);
    const blue=mix([.88,.96,1],[.29,.69,.87],.48*smoothstep(4560,5420,-z)+.52*face);
    c=mix(c,blue,polarCover(x,z,h));
  }
  const fjord=fjordWeight(x,z);
  if(fjord>0) {
    const stone=mix([.19,.25,.30],[.59,.64,.68],n2);
    const tundra=mix([.22,.34,.29],[.46,.54,.34],n);
    const cliffs=mix(tundra,stone,Math.max(smoothstep(.18,.82,slope),smoothstep(32,87,h),1-smoothstep(3,15,h)));
    c=mix(c,mix(cliffs,SNOW,snowCover(x,z,h,slope)),fjord);
  }
  const terrace=terraceDistance(x,z);
  const pillars=wulingWeight(x,z);
  if(pillars>0) {
    const creek=wulingStream(z);
    // 与青溪一样让灌丛沿岩缝下探，陡直砂岩上保留更宽的裸岩面。
    const flutes=fbm(x*.061,z*.058,3);
    const wall=smoothstep(.52,1.92,slope)*(.48+.52*smoothstep(.2,.64,flutes));
    const patina=fbm(x*.024+h*.002,z*.024,3);
    const sun=smoothstep(20,150,h-creek.level);
    const quartz=mix([.36,.34,.32],[.82,.67,.51],.38*n+.42*patina+.2*sun);
    const pine=mix([.09,.24,.19],[.43,.57,.27],.68*n2+.32*sun);
    const bank=mix([.71,.68,.55],pine,smoothstep(.3,2.3,h-creek.level));
    c=mix(c,mix(bank,quartz,wall),pillars);
  }
  if(terrace<1.2) {
    const grain=fbm(.15*x,.15*z,3);
    const mineral=mix([.76,.46,.18],[1,.96,.79],clamp(.16+.5*n2+.62*grain-.27*slope,0,1));
    c=mix(c,mineral,1-smoothstep(.98,1.2,terrace));
  }
  const shade = 0.94 + n2 * 0.12;
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

// R 记录叶根到叶尖的明暗，G 记录同簇嫩叶色差，B 记录零星的浅色草穗。
let meadowBladeMap;
function meadowTexture() {
  if(meadowBladeMap) return meadowBladeMap;
  const n=512, pixels=new Uint8Array(n*n*4),rng=mulberry32(4571);
  for(let p=0;p<pixels.length;p+=4){
    pixels[p]=91; pixels[p+1]=128; pixels[p+3]=255;
  }
  for(let i=0;i<6500;i++) {
    const x=rng()*n,z=rng()*n,shade=rng();
    const lean=1.1*Math.sin((2*x+z)*2*Math.PI/n)+.7*Math.cos((3*z-x)*2*Math.PI/n)+rng()*1.3;
    const u0=Math.cos(lean),v0=Math.sin(lean),ear=rng()<.067;
    for(let blade=0;blade<9;blade++) {
      const a=lean+blade*2.4, u=Math.cos(a),v=Math.sin(a),len=7+rng()*8;
      const tip=148+shade*58+rng()*48;
      for(let j=0;j<len;j++) {
        const t=j/len, bend=6*t*t;
        const px=Math.floor(x+j*u+bend*u0) & (n-1);
        const pz=Math.floor(z+j*v+bend*v0) & (n-1);
        const k=4*(pz*n+px);
        pixels[k]=lerp(pixels[k],lerp(46,tip,t),.8);
        pixels[k+1]=60+shade*135;
        if(ear && blade<3 && t>.68) pixels[k+2]=245;
      }
    }
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  meadowBladeMap=map;
  return map;
}

const magmaTime={value:0},magmaHeat={value:0};
function volcanicMaterial(terrain){
  const material=terrain.clone();
  material.onBeforeCompile=shader=>{
    terrain.onBeforeCompile(shader);
    Object.assign(shader.uniforms,{magmaTime,magmaHeat,vent:{value:new THREE.Vector2(VOLCANO.x,VOLCANO.z)}});
    shader.fragmentShader='uniform float magmaTime,magmaHeat; uniform vec2 vent;\n'+
      shader.fragmentShader.replace('#include <output_fragment>',`
      vec2 flank=vRock.xz-vent;
      float radius=length(flank);
      if(radius<670. && radius>45.){
        vec2 faultUV=flank*.004;
        float warp=texture2D(sandMap,faultUV).g-.5;
        float fissure=abs(sin(atan(flank.y,flank.x)*5.+2.4*warp+.33*sin(radius*.041)));
        float band=1.-smoothstep(.01,.12,fissure);
        float flow=texture2D(sandMap,vec2(warp*.19,radius*.006-magmaTime*.031)).g;
        float heat=band*(1.-smoothstep(126.,260.+410.*magmaHeat,radius))*smoothstep(50.,105.,radius);
        outgoingLight+=heat*vec3(1.,.17,.012)*(.31+1.8*magmaHeat)*smoothstep(.23,.74,flow);
      }
      #include <output_fragment>`);
  };
  return material;
}

// 高差大的网格边按真实崖高递归对分。相邻面共用中点，以免崖壁开缝。
function refinePillarFaces(geo) {
  const src=geo.attributes.position.array,first=src.length/3;
  const ids=geo.index.array,edges=new Map(),parents=[],height=[],faces=[];
  const y=i=>i<first?src[i*3+1]:height[i-first];
  function split(a,b,c) {
    const ab=Math.abs(y(a)-y(b)),bc=Math.abs(y(b)-y(c)),ca=Math.abs(y(c)-y(a));
    const span=Math.max(ab,bc,ca);
    if(span<=9) {faces.push(a,b,c);return;}
    if(span===bc) [a,b,c]=[b,c,a];
    else if(span===ca) [a,b,c]=[c,a,b];
    const key=Math.min(a,b)*4294967296+Math.max(a,b);
    let mid=edges.get(key);
    if(mid===undefined) {
      mid=first+height.length;
      edges.set(key,mid);
      parents.push(a,b);
      height.push((y(a)+y(b))*.5);
    }
    split(a,mid,c);
    split(mid,b,c);
  }
  for(let i=0;i<ids.length;i+=3) split(ids[i],ids[i+1],ids[i+2]);
  for(const [name,attr] of Object.entries(geo.attributes)) {
    const size=attr.itemSize,values=new attr.array.constructor((first+height.length)*size);
    values.set(attr.array);
    for(let j=0;j<height.length;j++) {
      const a=parents[j*2]*size,b=parents[j*2+1]*size;
      for(let k=0;k<size;k++) values[(first+j)*size+k]=(values[a+k]+values[b+k])*.5;
    }
    geo.setAttribute(name,new THREE.BufferAttribute(values,size,attr.normalized));
  }
  geo.setIndex(faces);
  // 保持水平坐标不变，沿竖向刻出窄的岩层折面，避免改变山脚和溪岸轮廓。
  const pos=geo.attributes.position.array;
  for(let j=first*3;j<pos.length;j+=3) {
    const x=pos[j],h=pos[j+1],z=pos[j+2];
    const strata=h*.83+2.6*fbm(x*.085,z*.085,2);
    pos[j+1]+=.48*Math.sin(strata)+.55*(vnoise(x*.32+h*.15,z*.24)-.5);
  }
}

// 按实际渲染相机选择静态模型，图鉴相机和预热也使用自己的距离。
// 网格坐标和包围体都在世界空间，切换时保留原材质、实例和碰撞数据。
const islandLevels=new WeakMap();
function addIslandLevels(scene,mesh,bounds,levels) {
  if(!islandLevels.has(scene)){
    const entries=[],eye=new THREE.Vector3(),previous=scene.onBeforeRender;
    islandLevels.set(scene,entries);
    scene.onBeforeRender=function(renderer,world,camera,...rest){
      previous.call(this,renderer,world,camera,...rest);
      // WebGPU 的阴影相机也会触发场景回调。沿用当前视点已选好的模型。
      if(world.overrideMaterial?.isShadowPassMaterial) return;
      eye.setFromMatrixPosition(camera.matrixWorld);
      for(const entry of entries){
        const distance=entry.bounds.distanceToPoint(eye);
        // 回程保留一段缓冲距离，消除临界点来回切换。
        while(entry.lod<entry.levels.length && distance>entry.levels[entry.lod][0]*1.1) entry.lod++;
        while(entry.lod && distance<entry.levels[entry.lod-1][0]) entry.lod--;
        entry.mesh.geometry=entry.lod?entry.levels[entry.lod-1][1]:entry.full;
      }
    };
  }
  islandLevels.get(scene).push({mesh,full:mesh.geometry,bounds,levels,lod:0});
}

// 远山只换索引。边界格按原有顶点接缝，避免与相邻的精细网格之间漏光。
function distantSurface(source,cols,rows,stride){
  const g=new THREE.BufferGeometry();
  for(const [key,attr] of Object.entries(source.attributes)) g.setAttribute(key,attr);
  g.boundingSphere=source.boundingSphere;
  const nx=Math.floor((cols-1)/stride),nz=Math.floor((rows-1)/stride);
  const index=new Uint32Array(6*nx*nz+12*(cols+rows));
  let k=0;
  function tri(a,b,c){index[k++]=a;index[k++]=b;index[k++]=c;}
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){
    const x=i*stride,z=j*stride;
    const w=i===nx-1?cols-1-x:stride,h=j===nz-1?rows-1-z:stride;
    const a=z*cols+x,b=a+w,c=a+h*cols,d=c+w;
    if(i && j && i<nx-1 && j<nz-1){
      tri(a,c,b);tri(b,c,d);
      continue;
    }
    const m=a+(h>>1)*cols+(w>>1);
    const left=i?cols*h:cols,right=i===nx-1?cols:cols*h;
    const top=j?w:1,bottom=j===nz-1?1:w;
    for(let v=a;v<c;v+=left) tri(m,v,v+left);
    for(let v=c;v<d;v+=bottom) tri(m,v,v+bottom);
    for(let v=d;v>b;v-=right) tri(m,v,v-right);
    for(let v=b;v>a;v-=top) tri(m,v,v-top);
  }
  g.setIndex(new THREE.BufferAttribute(index.slice(0,k),1));
  return g;
}

// WebGPU 没有独立的 unorm8 和 unorm8x3 顶点格式。所有远近索引共用同一份对齐数据。
function packTerrainChannels(geo){
  if(!THREE.TSL) return;
  const {cover,sand,sandstone}=geo.attributes;
  const data=new Uint8Array(cover.count*4);
  for(let i=0;i<cover.count;i++){
    data[4*i]=cover.array[3*i];
    data[4*i+1]=cover.array[3*i+1];
    data[4*i+2]=cover.array[3*i+2];
    data[4*i+3]=sand.array[i];
  }
  geo.setAttribute('groundCover',new THREE.BufferAttribute(data,4,true));
  geo.setAttribute('rockMask',new THREE.BufferAttribute(Float32Array.from(sandstone.array,x=>x/255),1));
}
function buildPeakSurface(scene,patch,material,name,source) {
  const {cols,rows,step,heights,x0,z0}=patch;
  const count=cols*rows,xyz=new Float32Array(3*count),colors=new Float32Array(3*count);
  const cover=new Uint8Array(3*count),empty=new THREE.BufferAttribute(new Uint8Array(count),1,true);
  const sand=source && new Uint8Array(count),skirt=source && new Uint8Array(count);
  const indices=new Uint32Array((cols-1)*(rows-1)*6);
  let n=0;
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const a=j*cols+i,x=x0+step*i,z=z0+step*j,h=heights[a];
    xyz[3*a]=x;xyz[3*a+1]=h;xyz[3*a+2]=z;
    if(i!==cols-1 && j!==rows-1){
      const b=a+1,c0=a+cols,d=c0+1;
      indices[n++]=a;indices[n++]=c0;indices[n++]=b;
      indices[n++]=b;indices[n++]=c0;indices[n++]=d;
    }
    if(source){
      // 沙海细分后按原三角面插值，保留路肩、岩窟与草地过渡的遮罩。
      const tx=(x+HALF)/CELL,tz=(z+HALF)/CELL,fx=tx%1,fz=tz%1;
      const k=Math.floor(tz)*N1+Math.floor(tx);
      const upper=fx+fz<=1,base=upper?k:k+N1+1;
      const u=upper?fx:1-fz,v=upper?fz:1-fx;
      const sample=(array,m=1,c=0)=>array[m*base+c]*(1-u-v)+array[m*(k+1)+c]*u+array[m*(k+N1)+c]*v;
      sand[a]=sample(source.sand.array);
      skirt[a]=sample(source.sandstone.array);
      for(let c=0;c<3;c++){
        colors[3*a+c]=sample(source.color.array,3,c);
        cover[3*a+c]=sample(source.cover.array,3,c);
      }
      continue;
    }
    const slope=getSlope(x,z),c=terrainColor(x,z,h,slope);
    // 岩顶之下的岸坡也处在阴影里，随进深压暗，避免洞内露出日照亮斑。
    const shade=patch===peakLand ? smoothstep(-3,14,QINGXI_CAVE.z-z)*
      (1-smoothstep(48,57,QINGXI_CAVE.z-z))*
      (1-smoothstep(24,31,Math.abs(x-QINGXI_CAVE.x)))*
      (1-smoothstep(22,30,h-KARST.level)) :
      patch===wulingGrid ? wulingCaveShade(x,h,z) : 0;
    for(let k=0;k<3;k++) colors[3*a+k]=lin(c[k])*(1-.992*shade);
    const rock=Math.max(smoothstep(.55,1.35,slope),1-smoothstep(510,825,Math.hypot(x-VOLCANO.x,z-VOLCANO.z)));
    cover[3*a]=255*(1-rock);
    cover[3*a+1]=255*rock;
    if(patch===terraces) {
      const lime=1-smoothstep(.98,1.2,terraceDistance(x,z));
      cover[3*a]*=1-lime;
      cover[3*a+1]*=1-lime;
    }
    // 武陵细分网格的东北角也与白笠山雪线相交。
    if(patch===fjordGrid || (patch===wulingGrid && h>=142)) {
      const snow=snowCover(x,z,h,slope);
      cover[3*a]*=1-snow;
      cover[3*a+1]*=1-snow;
      cover[3*a+2]=255*snow;
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geo.setAttribute('cover',new THREE.BufferAttribute(cover,3,true));
  geo.setAttribute('sand',empty);geo.setAttribute('sandstone',empty);
  if(source){
    geo.setAttribute('sand',new THREE.BufferAttribute(sand,1,true));
    geo.setAttribute('sandstone',new THREE.BufferAttribute(skirt,1,true));
  }
  if(patch===wulingGrid) {
    const cliff=new Uint8Array(count);
    for(let i=0;i<count;i++) cliff[i]=cover[3*i+1]*wulingWeight(xyz[3*i],xyz[3*i+2]);
    geo.setAttribute('sandstone',new THREE.BufferAttribute(cliff,1,true));
  }
  geo.setIndex(new THREE.BufferAttribute(indices,1));
  if(patch===wulingGrid) refinePillarFaces(geo);
  packTerrainChannels(geo);
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);
  if(count>10000 && Math.min(cols,rows)>8){
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const distance=Math.max(580,step*245);
    const levels=[[distance,distantSurface(geo,cols,rows,2)]];
    // 陡峭的石柱和峰林远望也保留轮廓。
    if(patch!==wulingGrid && patch!==peakLand && patch!==peakBay)
      levels.push([distance*2.3,distantSurface(geo,cols,rows,4)]);
    addIslandLevels(scene,mesh,geo.boundingBox,levels);
  }
  mesh.name=name;
  mesh.receiveShadow=true;
  scene.add(mesh);
}

function buildTerrain(scene) {
  return finishStages(buildTerrainStages(scene));
}

// 只缓存吉萨周围的沙地。低角度日照来自东西两侧，略偏向 +Z。
// R/G 记录两侧最高遮挡坡度，B 是沙脊相对周围地面的高度，A 排除海滩等非沙丘地面。
function duneHorizons(sand){
  // 按四分之一地形格采样，包含已细分的次级沙脊。
  const size=1024,step=CELL/4,data=new Uint8Array(size*size*4),height=new Float32Array(size*size);
  const x0=(Math.round((DESERT.x+300)/CELL)-size/8)*CELL,z0=(Math.round(DESERT.z/CELL)-size/8)*CELL;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const x=x0+i*step,z=z0+j*step,k=j*size+i;
    const h=height[k]=getHeight(x,z);
    // 复用已计算的沙地覆盖率，不在每个光照采样点重算所有地域和建筑边界。
    const cover=sand[Math.round((z+HALF)/CELL)*N1+Math.round((x+HALF)/CELL)];
    if(h<5 || !cover) continue;
    const mask=cover/255*smoothstep(5,10,h);
    if(mask<=0) continue;
    data[4*k+3]=255*mask*smoothstep(56,80,Math.min(i,j,size-1-i,size-1-j));
  }
  // 抹平三角面交线给远景投影带来的锯齿，单独保留真实地形用于行走与碰撞。
  const row=new Float32Array(size);
  for(const stride of [1,size]) for(let j=0;j<size;j++){
    const start=stride===1?j*size:j;
    for(let i=0;i<size;i++) row[i]=height[start+i*stride];
    for(let i=1;i<size-1;i++) height[start+i*stride]=.25*(row[i-1]+2*row[i]+row[i+1]);
  }
  for(let j=12;j<size-14;j++) for(let i=56;i<size-56;i++){
    const k=j*size+i,p=4*k,h=height[k];
    if(!data[p+3]) continue;
    let east=0,west=0;
    for(let r=1;r<=52;r+=r<8?1:4){
      const a=k+Math.floor(r/4)*size, f=r*.25%1;
      const rise=1/(r*step);
      east=Math.max(east,(lerp(height[a+r],height[a+r+size],f)-h)*rise);
      west=Math.max(west,(lerp(height[a-r],height[a-r+size],f)-h)*rise);
    }
    const local=.25*(height[k-12]+height[k+12]+height[k-12*size]+height[k+12*size]);
    const lip=h-.25*(height[k-3]+height[k+3]+height[k-3*size]+height[k+3*size]);
    data[p]=255*Math.min(1,east);
    data[p+1]=255*Math.min(1,west);
    data[p+2]=255*clamp(.5+(h-local)/20+lip*.12,0,1);
  }
  const map=new THREE.DataTexture(data,size,size);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const area=new THREE.Vector3(x0-step*.5,z0-step*.5,1/(size*step));
  return {map,area};
}

function* buildTerrainStages(scene) {
  const seabedColor=DEEP_SEA_COLOR.map(lin);
  const pos = new Float32Array(N1 * N1 * 3), colr = new Float32Array(N1 * N1 * 3);
  const cover=new Uint8Array(N1*N1*3);
  const sandstone = new Uint8Array(N1 * N1), sand = new Uint8Array(N1 * N1);
  const batchSize=Math.ceil(N1/8);
  for (let iz = 0; iz < N1; iz++) {
    if(iz%batchSize===0) yield [25+iz/batchSize,`铺设地表材质（${1+iz/batchSize}/8）`];
    for (let ix = 0; ix < N1; ix++) {
      const i = iz * N1 + ix, x = -HALF + ix * CELL, z = -HALF + iz * CELL, h = H[i];
      pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
      if(h===-24) {
        colr.set(seabedColor,i*3);
        continue;
      }
      const hl = H[iz * N1 + Math.max(ix - 1, 0)], hr = H[iz * N1 + Math.min(ix + 1, SEG)];
      const hu = H[Math.max(iz - 1, 0) * N1 + ix], hd = H[Math.min(iz + 1, SEG) * N1 + ix];
      const slope = Math.hypot((hr - hl) / (2 * CELL), (hd - hu) / (2 * CELL));
      const c = terrainColor(x, z, h, slope);
      const skirt=simbelSkirt(x,z);
      sand[i] = 255*sandCover(x,z,h)*(1-skirt);
      const ice=snowCover(x,z,h,slope);
      const shore=smoothstep(0.1,3.2,h)*(1-smoothstep(4.2,6.3,h));
      sandstone[i] = 255*Math.max(skirt,zoneWeight(CANYON,x,z)*smoothstep(0.16,0.86,slope)*smoothstep(12,31,h));
      const rock=Math.max(smoothstep(.52,1.15,slope),
        smoothstep(96,152,h)*(1-zoneWeight(STEPPE,x,z)),sandstone[i]/255,
        1-smoothstep(VOLCANO.r*.72,VOLCANO.r,Math.hypot(x-VOLCANO.x,z-VOLCANO.z)));
      const dry=smoothstep(0,4,h)*(1-sand[i]/255)*(1-ice);
      cover[3*i]=255*dry*(1-rock);
      cover[3*i+1]=255*dry*rock;
      cover[3*i+2]=255*ice;
      sand[i]=Math.max(sand[i],255*shore*(1-rock));
      colr[i * 3] = lin(c[0]); colr[i * 3 + 1] = lin(c[1]); colr[i * 3 + 2] = lin(c[2]);
    }
  }
  yield [33,'构建地形网格'];
  const idx = new Uint32Array(SEG * SEG * 6);
  let k = 0;
  for (let iz = 0; iz < SEG; iz++) {
    for (let ix = 0; ix < SEG; ix++) {
      const a = iz * N1 + ix, b = a + 1, c = a + N1, d = c + 1;
      const patch=peakGrid(pos[3*a],pos[3*a+2]);
      if(patch) { ix+=(patch.x1-pos[3*a])/CELL-1; continue; }
      // 同一行完全平坦的深海床合并绘制，海岸和陆地保留完整网格。
      let right=b;
      if(H[a]===-24 && H[c]===-24 && H[b]===-24 && H[d]===-24) {
        while(ix+1<SEG && H[right+1]===-24 && H[right+1+N1]===-24 && !peakGrid(pos[3*right],pos[3*right+2])) { right++; ix++; }
      }
      idx[k++] = a; idx[k++] = c; idx[k++] = right;
      idx[k++] = right; idx[k++] = c; idx[k++] = right+N1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.setAttribute('sand',new THREE.BufferAttribute(sand,1,true));
  g.setAttribute('cover',new THREE.BufferAttribute(cover,3,true));
  g.setAttribute('sandstone', new THREE.BufferAttribute(sandstone,1,true));
  packTerrainChannels(g);
  g.setIndex(new THREE.BufferAttribute(idx.slice(0,k), 1));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.91 }));
  const grassMap=meadowTexture();
  const powderMap=powderTexture();
  mesh.material.addEventListener('dispose',()=>powderMap.dispose());
  const dunes=duneHorizons(sand);
  if(THREE.TSL) mesh.material.groundMaps={powderMap,dunes};
  mesh.material.addEventListener('dispose',()=>{dunes.map.dispose();grassMap.dispose();});
  // 在片元上按海拔生成连续岩层，避免陡壁上相邻顶点跨过数层岩石。
  mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 cover; varying vec3 vCover; attribute float sandstone; varying vec4 vRock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vRock = vec4(position, sandstone); vCover=cover;`);
    shader.uniforms.grassMap={value:grassMap};
    shader.uniforms.groundRain=WIND.rain;
    shader.uniforms.snowPrintMap=snowTracks.texture;
    shader.uniforms.powderMap={value:powderMap};
    shader.uniforms.snowPrintArea={value:snowTracks.area};
    shader.uniforms.duneMap={value:dunes.map};
    shader.uniforms.duneArea={value:dunes.area};
    shader.fragmentShader = 'uniform sampler2D powderMap, snowPrintMap; uniform vec3 snowPrintArea; uniform float groundRain; uniform sampler2D grassMap; uniform sampler2D duneMap; uniform vec3 duneArea; varying vec3 vCover; varying vec4 vRock;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        // 同一套多尺度噪声，按高度与材质分开采样。远处由 mipmap 消除细纹闪烁。
        // 在材质分支外求导，避免岩石遮罩边缘的相邻像素走不同分支而产生黑线。
        vec3 slopeN=cross(dFdx(vRock.xyz),dFdy(vRock.xyz));
        slopeN=abs(slopeN)/max(length(slopeN),1.e-9);
        vec2 field=vRock.xz+vRock.y*vec2(0.42,-0.27);
        vec2 driftUV=texture2D(sandMap,field*.00083).gb-.5;
        vec3 groundPatch=texture2D(sandMap,field*.013+driftUV*.28).rgb-.5;
        vec3 fleck=texture2D(sandMap,field*.112).rgb-.5;
        float nearTex=1.-smoothstep(.05,.64,length(fwidth(field)));
        vec3 grit=texture2D(sandMap,field*.371).rgb-.5;
        float relief=.002*grit.r+.006*fleck.g;
        float moisture=clamp(groundRain*(.76-groundPatch.g)+vSand*(1.-smoothstep(.4,2.6,vRock.y)),0.,1.)*(1.-vCover.z);
        // 海岸潮带保留湿润反光，沙纹随距离平滑淡出。
        relief+=sandRelief;
        // 钙华上的沉积带沿等高线生长，近看有多孔颗粒，远处淡出。
        if(abs(vRock.x-1280.)<345. && abs(vRock.z+2410.)<230.) {
          float lime=clamp(1.-dot(vCover,vec3(1.)),0.,1.);
          float layer=vRock.y*14.+groundPatch.g*6.+fleck.r*1.6;
          float rings=.5+.5*sin(layer+.44*sin(layer*2.2));
          float pores=smoothstep(.15,.38,grit.g+.34*fleck.b);
          relief+=lime*(.012*rings-.006*pores);
          diffuseColor.rgb*=1.+lime*(.19*groundPatch.r+nearTex*(.24*rings-.12-.28*pores+.17*grit.r));
        }
        float meadowCover=vCover.x*(1.-vSand)*(1.-vRock.w);
        if(meadowCover>.001) {
          vec2 tuftUV=field+groundPatch.gb*.77+driftUV*8.;
          vec3 blades=texture2D(grassMap,tuftUV/9.).rgb;
          vec2 crossSlope=vec2(field.x+.36*field.y,field.y-.36*field.x+vRock.y*1.7);
          vec3 clumps=texture2D(grassMap,crossSlope/vec2(83.,53.)+driftUV*.19).rgb;
          // 山坡上细碎的草穗沿浅沟聚集，远处只保留随地势起伏的柔和色带。
          float swath=texture2D(sandMap,crossSlope*vec2(.0012,.0044)+driftUV*.16).g-.5;
          float detail=blades.r-.46;
          float leaf=clumps.r-.46;
          float hue=swath*.66+groundPatch.b*.19+(clumps.g-.5)*.33+(blades.g-.5)*.17;
          float tone=groundPatch.g*.53+fleck.g*.43+grit.g*.13+detail*.57+leaf*.51+swath*.54;
          vec3 grass=diffuseColor.rgb*(1.+tone+hue*vec3(.68,.26,-.04));
          // 近处草根之间的遮蔽，和远处整体受光的草坡连续过渡。
          grass*=mix(vec3(.47,.63,.59),vec3(1.),smoothstep(3.,20.,length(vViewPosition)));
          float heads=smoothstep(.005,.32,swath+groundPatch.g+.16*fleck.g);
          grass+=vec3(.39,.365,.21)*heads*(.61*blades.b+.46*clumps.b+.1*max(0.,leaf));
          diffuseColor.rgb=mix(diffuseColor.rgb,grass,meadowCover);
          relief+=meadowCover*(.021*detail+.018*leaf+.012*fleck.g+.004*grit.g);
        }
        if(vCover.y>.001) {
          // 三向投影，避免岩壁与纹理方向平行时纹理被拉成长条。
          vec3 weights=slopeN;
          weights*=weights; weights*=weights;
          weights/=max(.001,dot(weights,vec3(1.)));
          vec3 rockPos=vRock.xyz*vec3(.033,.116,.033)+groundPatch.gbr*.07;
          vec3 fault=texture2D(sandMap,rockPos.zy).rgb*weights.x
                    +texture2D(sandMap,rockPos.xz).rgb*weights.y
                    +texture2D(sandMap,rockPos.xy).rgb*weights.z;
          float seam=1.-smoothstep(.0,.084,abs(fault.b-.47+fleck.g*.18));
          float ledge=sin((vRock.y+.21*vRock.x-.15*vRock.z)*2.9+9.*fault.g+groundPatch.g*11.);
          relief+=vCover.y*(.036*ledge+.08*fault.g-.049*seam+.009*grit.g);
          diffuseColor.rgb*=1.+vCover.y*(.86*groundPatch.g+.81*fleck.g+.53*grit.r+.14*ledge*nearTex-.39*seam);
        }
        ${snowSurfaceGLSL}
        if(vCover.z>.001) {
          if(vRock.z < -4120. && abs(vRock.x+560.)<2200.) {
            // 冰舌上游覆雪、下游露蓝冰，陡壁上沿高度显露压实的冰层。
            float north=smoothstep(4120.,5200.,-vRock.z);
            float cliff=1.-smoothstep(.52,.95,slopeN.y);
            float layer=vRock.y*.55+1.6*sin(vRock.x*.041)+sin(vRock.z*.066)+groundPatch.r*2.;
            float band=.5+.5*sin(layer);
            float fissure=abs(sin(vRock.z*.092+vRock.x*.021+groundPatch.b*2.9+sin(vRock.x*.035)));
            float split=1.-smoothstep(.01,.08+min(.2,fwidth(fissure)),fissure);
            float bare=clamp(north*(.43+groundPatch.g*.73+cliff*.72)+split*north*.54,0.,1.);
            vec3 blue=mix(vec3(.055,.37,.62),vec3(.52,.87,.98),.47+.21*band+groundPatch.r*.63-.25*cliff);
            blue*=1.+fleck.g*.22-.35*split+.12*sin(layer*3.)*cliff;
            diffuseColor.rgb=mix(diffuseColor.rgb,blue,bare*vCover.z);
            powder*=1.-bare;
          }
        }
        if (vRock.w > 0.01) {
          float bed = vRock.y + 2.7*sin(vRock.x*0.019+vRock.z*0.012) + 0.45*sin(vRock.z*0.1);
          float seams = smoothstep(0.62,0.98,sin(bed*0.51+sin(bed*0.17)));
          float tone = 0.11*sin(bed*0.26) - 0.21*seams + 0.05*sin(bed*1.6);
          diffuseColor.rgb *= 1.0 + vec3(0.78,1.2,1.4)*tone*vRock.w;
          if(vRock.z < -2200. && vRock.x>1600.) {
            // 纵向裂隙和横向薄层分开采样，潮湿的凹槽长青苔。
            vec2 joints=texture2D(sandMap,vRock.xz*.026+vRock.y*.00019+groundPatch.rg*.011).rg;
            float crack=1.-smoothstep(.01,.067,abs(joints.r-.48));
            float vein=bed*3.7+2.6*groundPatch.b+.57*fleck.r;
            float shale=smoothstep(.53,.98,sin(vein+.46*sin(vein*.5)))*nearTex;
            float wet=smoothstep(.46,.77,joints.g+.14*groundPatch.r+.14*crack)
                     *(1.-smoothstep(145.,305.,vRock.y));
            diffuseColor.rgb*=1.+vRock.w*(.29*(joints.g-.5)-.36*crack-.14*shale);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.109,.052),wet*.56*vRock.w);
          }
        }
        diffuseColor.rgb*=1.-moisture*vec3(.32,.27,.22);
        diffuseColor.rgb=max(diffuseColor.rgb,vec3(.002));`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        // 从世界尺度的微地形高度求视空间梯度，不要求地形网格提供 UV 或切线。
        vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
        vec3 tx=cross(dy,normal),ty=cross(normal,dx);
        float det=dot(dx,tx);
        vec3 grad=(tx*dFdx(relief)+ty*dFdy(relief))*sign(det)/max(abs(det),1.e-8);
        normal=normalize(normal-nearTex*grad*inversesqrt(1.+dot(grad,grad)*2.));
        if(powder>.001){
          vec3 snowSlope=mat3(viewMatrix)*vec3(powderGradient.x,0.,powderGradient.y);
          normal=normalize(normal-powder*(snowSlope-dot(snowSlope,normal)*normal));
        }
        roughnessFactor=clamp(.93-.12*vCover.y-.21*vCover.z+.1*fleck.g-.42*moisture,.32,1.);`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        #if NUM_DIR_LIGHTS > 0
        ${snowLightGLSL}
        if(meadowCover>.001){
          // 依据真实光向增强草坡明暗。逆光的草尖透出暖色，阴坡仍保留天光。
          vec3 grassSun=directionalLights[0].direction;
          float rise=dot(geometryNormal,grassSun)-inverseTransformDirection(grassSun,viewMatrix).y;
          float facing=smoothstep(-.22,.22,rise)-.5;
          float rim=pow(max(0.,dot(-normalize(vViewPosition),grassSun)),4.);
          vec3 lit=vec3(1.+.64*facing)+vec3(.44,.33,.11)*rim;
          reflectedLight.directDiffuse*=mix(vec3(1.),lit,meadowCover*(1.-groundRain*.65));
        }
        if(vSand>.001 && vRock.y>4.){
          vec4 horizon=texture2D(duneMap,(vRock.xz-duneArea.xy)*duneArea.z);
          vec3 sunRay=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
          float sunlight=smoothstep(.10,.65,directionalLights[0].color.r)*(1.-groundRain*.8);
          float ridge=horizon.b-.5;
          float skyline=mix(horizon.g,horizon.r,smoothstep(-.1,.1,sunRay.x))*abs(sunRay.x);
          float shadow=smoothstep(-.025,.065,skyline-sunRay.y);
          float lowSun=1.-smoothstep(.16,.70,sunRay.y);
          // 使用未叠加沙粒的坡面法线，避免远景投影随近处风纹闪动。
          float facing=dot(geometryNormal,directionalLights[0].direction)
                       +.46*(horizon.g-horizon.r)*sunRay.x;
          float sunlit=smoothstep(-.06,.43,facing)*(1.-shadow);
          float mask=horizon.a*vSand;
          vec3 bounce=mix(vec3(.75,.675,.91),vec3(1.),sunlit);
          bounce*=1.+ridge*.55+sunlight*(sunlit-.68)*(.4+.44*lowSun);
          // 让干沙的受光部分留在色调映射的高光拐点以下，避免正午抹平细沙阴影。
          float exposure=1.-.35*sunlight*(1.-lowSun);
          bounce*=exposure;
          reflectedLight.indirectDiffuse*=mix(vec3(1.),bounce,mask);
          vec3 direct=mix(vec3(1.,.997,.972),vec3(1.29,1.06,.84),lowSun*sunlight);
          // 脊线朝向太阳的一面形成窄亮边，避免给背光的山脊补光。
          float lip=smoothstep(.10,.48,ridge)*smoothstep(.02,.36,facing-sunRay.y);
          direct*=exposure*max(.12,1.+.44*ridge+sunlight*(.48*(facing-sunRay.y)+.32*lip));
          reflectedLight.directDiffuse*=mix(vec3(1.),direct*(1.-.95*shadow),mask);
          reflectedLight.directSpecular*=1.-mask*shadow;
        }
        #endif`);
    shadeSand(shader);
  };
  mesh.receiveShadow = true;
  scene.add(mesh);
  yield [34,'细化山脊与岩层'];
  buildPeakSurface(scene,peakLand,mesh.material,'青溪峰林 · 溶蚀山脊');
  buildPeakSurface(scene,sandGrid,mesh.material,'吉萨沙海 · 新月沙丘',g.attributes);
  yield [34.2,'塑造五彩池与瀑布河谷'];
  buildPeakSurface(scene,terraces,mesh.material,'五彩池 · 钙华滩');
  buildPeakSurface(scene,rainbowGrid,mesh.material,'五彩大瀑布 · 河谷');
  yield [34.4,'雕刻武陵砂岩石柱'];
  buildPeakSurface(scene,wulingGrid,mesh.material,'武陵峰林 · 砂岩石柱');
  yield [34.6,'塑造海蚀孤峰与冰蚀岩壁'];
  buildPeakSurface(scene,peakBay,mesh.material,'翠屿湾 · 海蚀孤峰');
  buildPeakSurface(scene,fjordGrid,mesh.material,'云霁峡湾 · 冰蚀岩壁');
  const basalt=volcanicMaterial(mesh.material);
  yield [34.8,'铺设火山玄武岩'];
  volcanicTiles.forEach((tile,i)=>buildPeakSurface(scene,tile,basalt,'火山岛 · 地形 '+i));
  yield [35,'铺设道路'];
  buildRoads(scene);
  return mesh;
}

// 依次用地形三角形的三条边裁切路面，转弯处共用斜接点。
// 只用于植被避让。按实际铺装三角形建空间索引，覆盖斜路、路口斜接角和无碰撞铺面。
const pavementByScene=new WeakMap();
function pavementIndex(scene){
  if(pavementByScene.has(scene)) return pavementByScene.get(scene);
  const tiles=new Map(),tile=v=>Math.floor(v/12),key=(x,z)=>x+4096*z;
  const clearance=1.35; // 草丛半径和迎风摆动余量
  const index={
    add(p,begin=0,end=p.length){
      for(let i=begin;i<end;i+=9){
        const x=p[i],z=p[i+2],u=p[i+3],v=p[i+5],a=p[i+6],b=p[i+8];
        if(Math.abs((u-x)*(b-z)-(v-z)*(a-x))<1e-7) continue;
        const x0=tile(Math.min(x,u,a)-clearance),x1=tile(Math.max(x,u,a)+clearance);
        const z0=tile(Math.min(z,v,b)-clearance),z1=tile(Math.max(z,v,b)+clearance);
        const triangle={p,i};
        for(let j=z0;j<=z1;j++) for(let k=x0;k<=x1;k++){
          const id=key(k,j);
          if(!tiles.has(id)) tiles.set(id,[]);
          tiles.get(id).push(triangle);
        }
      }
    },
    covers(x,z){
      const list=tiles.get(key(tile(x),tile(z)));
      if(!list) return false;
      for(const {p,i} of list) if(touchesTriangle(x,z,clearance,p,i)) return true;
      return false;
    }
  };
  pavementByScene.set(scene,index);
  return index;
}

// 共用道路积水量。噪声固定在世界坐标，水位变化时水洼沿同一条岸线涨落。
const roadWater={value:0};
const puddleShader=`
  uniform sampler2D roadNoise;
  uniform float waterLevelRoad;
  float puddleCover(vec2 worldXZ,float retention,float distanceToEye){
    vec2 uv=worldXZ*vec2(.034,.042);
    vec2 low=texture2D(roadNoise,uv).gb;
    float basin=dot(low,vec2(.55,.29))+.16*texture2D(roadNoise,uv.yx*4.7).g;
    float level=.17+.325*waterLevelRoad+retention;
    return (1.-smoothstep(level-.018,level+.018,basin))
      *smoothstep(.04,.35,waterLevelRoad)*(1.-smoothstep(60.,155.,distanceToEye));
  }
`;

function buildRoads(scene) {
  const b = new GeoBuilder();
  const gravel = col(0xbfa27b), edge = col(0x8b7458);
  function clip(poly, distance) {
    const out=[];
    for (let i=0; i<poly.length; i++) {
      const a=poly[i], p=poly[(i+1)%poly.length], start=distance(...a), end=distance(...p);
      if (start>=0) out.push(a);
      if ((start<0)!==(end<0)) {
        const t=start/(start-end);
        out.push([lerp(a[0],p[0],t),lerp(a[1],p[1],t)]);
      }
    }
    return out;
  }
  function pave(poly,color) {
    const xs=poly.map(p=>p[0]), zs=poly.map(p=>p[1]);
    const grid = v=>Math.floor(v/CELL)*CELL;
    const vertex = p=>{
      const h=getHeight(...p)+.06;
      const crossing=Math.abs(p[0]-CREEK_BRIDGE.x)<31 && Math.abs(p[1]-CREEK_BRIDGE.z)<102;
      return [p[0],crossing?Math.max(h,CREEK_BRIDGE.height):h,p[1]];
    };
    for (let x=grid(Math.min(...xs)); x<=Math.max(...xs); x+=CELL) {
      const strip=clip(clip(poly,u=>u-x),u=>x+CELL-u);
      if (strip.length<3) continue;
      for (let z=grid(Math.min(...zs)); z<=Math.max(...zs); z+=CELL) {
        const tile=clip(clip(strip,(_,v)=>v-z),(_,v)=>z+CELL-v);
        if (tile.length<3) continue;
        for (const s of [-1,1]) {
          const pts=clip(tile,(u,v)=>s*(u-x+v-z-CELL)).map(vertex);
          for (let i=2; i<pts.length; i++) {
            const [a,p,q]=[pts[0],pts[i-1],pts[i]];
            if(Math.abs((p[0]-a[0])*(q[2]-a[2])-(q[0]-a[0])*(p[2]-a[2]))>1e-6) b.tri(a,p,q,color);
          }
        }
      }
    }
  }
  // 连接村道与门前踏步，商铺门前留宽一些。
  const path=col(0xd2bb93),forecourt=col(0xc5bbaa);
  for(const {x,z,a,kind,depth,setback} of METRO_FRINGE.lots) {
    if(kind!=='house' && kind!=='shop') continue;
    const c=Math.cos(a),s=Math.sin(a),shop=kind==='shop',w=shop?3.5:1.32;
    const point=(u,v)=>[x+c*u+s*v,z+c*v-s*u];
    const start=depth/2,end=setback-5.4;
    pave([point(-w,start),point(w,start),point(w,end),point(-w,end)],shop?forecourt:path);
  }
  const endPaths=b.p.length;
  // 田垄和地头沿同一套地形三角形铺开。窄垄两侧补上斜面，低视角也有起伏。
  const crops=[0xb3b44b,0x779c3c,0xdab956,0x59914b].map(col);
  const soil=col(0x997447),furrow=col(0x7a583f);
  for(const [i,{x,z,w,depth,a}] of METRO_FRINGE.fields.entries()) {
    const c=Math.cos(a),s=Math.sin(a),rows=Math.floor(w/1.55);
    const point=(u,v)=>[x+u*c+v*s,z+v*c-u*s];
    const patch=(u,v,h,color)=>pave([point(u,-h),point(u,h),point(v,h),point(v,-h)],color);
    const end=depth/2-1,span=(w-2)/rows;
    for(const side of [-1,1]) {
      patch(side*w/2,side*(w/2-1),depth/2,soil);
      pave([point(1-w/2,side*end),point(w/2-1,side*end),point(w/2-1,side*(end+1)),point(1-w/2,side*(end+1))],soil);
    }
    const crop=crops[i%4],shade=crop.clone().multiplyScalar(.74);
    for(let j=0;j<rows;j++) {
      const u=1-w/2+j*span;
      patch(u,u+span,end,furrow);
      const ridge=v=>[.12,.5,.88].map((t,k)=>{
        const [px,pz]=point(u+span*t,v);
        return [px,getHeight(px,pz)+(k===1?.5+.13*Math.sin(j*7+v):.06),pz];
      });
      let last=ridge(-end);
      const steps=Math.ceil(end);
      for(let k=1;k<=steps;k++) {
        const next=ridge(lerp(-end,end,k/steps));
        for(let m=0;m<2;m++) panel(b,last[m],next[m],next[m+1],last[m+1],m?shade:crop);
        last=next;
      }
    }
  }
  const startRoads=b.p.length;
  // 石参道按地形三角形裁切，弯道和陡坡上也不会悬浮。
  const steps=INARI_PATH.map(({x,z,angle})=>[-3.5,-3,0,3,3.5].map(d=>
    [x+Math.cos(angle)*d,z-Math.sin(angle)*d]));
  const stone=[col(0x867d71),col(0xbbb0a2),col(0xcabbab),col(0xb2ab9b)];
  for(let j=1;j<steps.length;j++) for(let k=0;k<4;k++) {
    const a=steps[j-1],p=steps[j];
    pave([a[k],p[k],p[k+1],a[k+1]],stone[k===0||k===3 ? 0 : 1+(j+k)%3]);
  }
  // 路口先铺车道，再铺路边。把已覆盖部分从后续四边形中剪掉，避免共面争深度。
  const strips=[];
  for (const road of ROADS) {
    if(road===AIRPORT_ROAD) continue;
    const normal = (a,p)=>Math.atan2(p[1]-a[1],p[0]-a[0])+Math.PI/2;
    const rows=road.map(([x,z],i)=>{
      const prev=normal(road[Math.max(0,i-1)],road[Math.max(1,i)]);
      const next=normal(road[Math.min(i,road.length-2)],road[Math.min(i+1,road.length-1)]);
      const scale=1/(1+Math.cos(next-prev));
      const widths=road===bambooPath?[-3.25,-2.92,2.92,3.25]:[-5.4,-4.6,4.6,5.4];
      return widths.map(d=>[x+d*(Math.cos(prev)+Math.cos(next))*scale,z+d*(Math.sin(prev)+Math.sin(next))*scale]);
    });
    for (let j=1;j<rows.length;j++) {
      const a=rows[j-1], p=rows[j];
      for (let i=0;i<3;i++) {
        const poly=[a[i],p[i],p[i+1],a[i+1]];
        const xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);
        strips.push({poly,road,center:i===1,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
      }
    }
  }
  function subtract(poly,quad) {
    // 车道边界按逆时针排列。每次保留外侧，只有内侧还需与下一条边比较。
    const outside=[];
    for(let i=0;i<4 && poly.length>=3;i++) {
      const [x,z]=quad[i],[u,v]=quad[(i+1)%4];
      const side=(px,pz)=>(u-x)*(pz-z)-(v-z)*(px-x);
      if(poly.every(p=>side(...p)<=1e-8)) return [...outside,poly];
      if(poly.every(p=>side(...p)>=-1e-8)) continue;
      const part=clip(poly,(px,pz)=>-side(px,pz));
      if(part.length>=3) outside.push(part);
      poly=clip(poly,side);
    }
    return outside;
  }
  strips.sort((a,b)=>Number(b.center)-Number(a.center));
  // 公路按横断面拼接标线和沥青，整幅路面优先裁掉相交的土路。
  const [[ax,az],[bx,bz]]=AIRPORT_ROAD;
  const highway=[[ax-10,az],[ax+10,az],[bx+9,bz],[bx-9,bz]];
  const asphalt=col(0x424b57),white=col(0xf6f1dc);
  const crossSection=z=>{
    const x=airportRoadX(z),w=10-(z-az)/(bz-az);
    return [-w,1.5-w,1.8-w,-.15,.15,w-1.8,w-1.5,w].map(d=>[x+d,z]);
  };
  for(let z=az;z<bz;z+=5) {
    const end=Math.min(bz,z+5),a=crossSection(z),p=crossSection(end);
    const junction=nearSideRoad(z,end);
    for(let i=0;i<7;i++) {
      const mark=!junction && (i===1 || i===5 || (i===3 && (z-az)%10===0));
      pave([a[i],a[i+1],p[i+1],p[i]],mark?white:asphalt);
    }
  }
  function nearSideRoad(z,end) {
    return ROADS.some(road=>road!==AIRPORT_ROAD && road.some(([x,v])=>
      v>=z-7 && v<=end+7 && Math.abs(x-airportRoadX(v))<11));
  }
  const paving=col(0xcac5b5),border=col(0x656e6c),stoneRanges=[];
  for(const [i,s] of strips.entries()) {
    let pieces=s.z1>az && s.z0<bz && s.x1>ax-10 && s.x0<bx+9 ? subtract(s.poly,highway) : [s.poly];
    for(let j=0;j<i && pieces.length;j++) {
      const other=strips[j];
      if(s.road===other.road || s.x1<=other.x0 || s.x0>=other.x1 || s.z1<=other.z0 || s.z0>=other.z1) continue;
      pieces=pieces.flatMap(poly=>subtract(poly,other.poly));
    }
    const court=s.road===bambooPath || courtDistance((s.x0+s.x1)/2,(s.z0+s.z1)/2)<=0;
    const first=b.p.length/3;
    for(const piece of pieces) pave(piece,court?(s.center?paving:border):(s.center?gravel:edge));
    if(court) stoneRanges.push([first,b.p.length/3]);
  }
  const mat = courtStoneMaterial();
  const pavingShader=mat.onBeforeCompile;
  mat.onBeforeCompile=shader=>{
    pavingShader(shader);
    shader.uniforms.gravelMap=SAND.noise;
    shader.uniforms.roadRain=WIND.rain;
    Object.assign(shader.uniforms,{roadNoise:SAND.noise,waterLevelRoad:roadWater,roadSky:waterSky,
      cityHeights:metroEnvironment,cityOrigin:metroOrigin,roadNight:metroNight});
    shader.vertexShader='attribute float roadBed; varying vec2 roadInfo;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nroadInfo=vec2(roadBed,position.y);');
    shader.fragmentShader=metroReflection+puddleShader+
      'uniform sampler2D gravelMap; uniform float roadRain,roadNight; uniform vec3 roadSky; varying vec2 roadInfo;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 aggregate=texture2D(gravelMap,tilePos.xy*.107).rgb-.5;
        float stains=texture2D(gravelMap,tilePos.xy*.018).g-.5;
        float wear=aggregate.r*.34+aggregate.g*.42+stains*.57;
        diffuseColor.rgb*=1.+wear*mix(1.,.32,tilePos.z)-max(roadRain,waterLevelRoad)*(.22-.15*stains);`)
      .replace('#include <output_fragment>',`
        float pool=0.;
        if(waterLevelRoad>.04 && roadInfo.x>.5 && length(vViewPosition)<155.){
          vec3 upFace=inverseTransformDirection(normal,viewMatrix);
          float flatness=smoothstep(.98,.999,abs(upFace.y));
          pool=puddleCover(tilePos.xy,-.022,length(vViewPosition))*flatness;
          if(pool>.001){
            vec3 ray=reflect(inverseTransformDirection(-normalize(vViewPosition),viewMatrix),vec3(0.,1.,0.));
            vec3 local=vec3(tilePos.x,roadInfo.y,tilePos.y)-cityOrigin;
            vec3 env=roadSky;
            if(max(abs(local.x),abs(local.z))<820.) env=cityReflection(local,ray,roadSky,roadNight,0.);
            outgoingLight=mix(outgoingLight,outgoingLight*.34+env*.49,pool);
          }
        }
        #include <output_fragment>
        gl_FragColor.a=1.-.8*pool;`);
  };
  mat.polygonOffset=true; mat.polygonOffsetFactor=-1; mat.polygonOffsetUnits=-1;
  const roads=b.mesh(mat,false);
  const pavement=pavementIndex(scene),vertices=roads.geometry.attributes.position.array;
  pavement.add(vertices,0,endPaths);
  pavement.add(vertices,startRoads);
  const marks=new Float32Array(b.p.length/3);
  for(const [start,end] of stoneRanges) marks.fill(1,start,end);
  roads.geometry.setAttribute('stonePaving',new THREE.BufferAttribute(marks,1));
  // 田垄和作物与道路合批，不参与路面积水。
  const bed=new Float32Array(marks.length).fill(1);
  bed.fill(0,endPaths/3,startRoads/3);
  roads.geometry.setAttribute('roadBed',new THREE.BufferAttribute(bed,1));
  roads.name='道路与参道';
  scene.add(roads);
}

// ---------- 海洋与湖面 ----------
// 以世界坐标采样细波，远处平滑衰减，低视角可见更多天空反光。
const waterLight = {value:new THREE.Vector3(0.55,0.72,0.42).normalize()};
const waterSky = {value:col(0xabcde0)};
const poolTop={value:col(0x3d8ee0)},poolHorizon={value:col(0xfbeedd)};
// 将实际地形标高压入两通道，片元按当地水深区分深水、浅滩与拍岸泡沫。
let waterBed;
function bedTexture() {
  if (waterBed) return waterBed;
  const data=new Uint8Array(H.length*4);
  for (let i=0;i<H.length;i++) {
    const h=clamp(Math.round((H[i]+32)*128),0,65535);
    data[4*i]=h>>8;
    data[4*i+1]=h&255;
    data[4*i+3]=255;
  }
  waterBed=new THREE.DataTexture(data,N1,N1);
  waterBed.magFilter=waterBed.minFilter=THREE.LinearFilter;
  waterBed.needsUpdate=true;
  return waterBed;
}
// 共用无缝水纹贴图。RG 存细浪坡度，B 存焦散网，A 存浪花密度；远景用 mip 抑制闪烁。
let waveDetailMap;
function waveDetailTexture() {
  if(waveDetailMap) return waveDetailMap;
  const n=256, cells=16, rand=mulberry32(45309);
  const seeds=Array.from({length:cells*cells},()=>[.12+.76*rand(),.12+.76*rand()]);
  const data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const x=i*cells/n,y=j*cells/n;
    let first=9,second=9;
    for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++) for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++){
      const p=seeds[((v+cells)%cells)*cells+(u+cells)%cells];
      const d=(u+p[0]-x)**2+(v+p[1]-y)**2;
      if(d<first){ second=first; first=d; }
      else if(d<second) second=d;
    }
    const k=(j*n+i)*4,a=i*Math.PI*2/n,b=j*Math.PI*2/n;
    const warp=2*Math.sin(4*a+3*b)+Math.sin(3*a-6*b);
    const short=Math.cos(25*a+11*b+warp),cross=Math.sin(13*a-21*b-warp);
    data[k]=128+80*short+43*cross;
    data[k+1]=128+38*short-82*cross;
    data[k+2]=255*Math.exp(-11*(Math.sqrt(second)-Math.sqrt(first)));
    data[k+3]=255*Math.min(1,first*2.4);
  }
  const t=waveDetailMap=new THREE.DataTexture(data,n,n);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;
  t.magFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  return t;
}
function surfaceLight(shader, strength, river=false, localDepth=false) {
  Object.assign(shader.uniforms,{uWaveDetail:{value:waveDetailTexture()},uZenith:poolTop,uWaterHorizon:poolHorizon});
  shader.uniforms.uBed={value:bedTexture()};
  shader.uniforms.uBedScale={value:1/(N1*CELL)};
  Object.assign(shader.uniforms,{uWet:WIND.rain,uLight:waterLight,uSky:waterSky});
  shader.vertexShader='varying vec3 vWater;\n'+shader.vertexShader.replace(
    '#include <project_vertex>','vWater=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  shader.fragmentShader='uniform sampler2D uBed,uWaveDetail; uniform float uBedScale; varying vec3 vWater; uniform float uWet; uniform vec3 uLight,uSky,uZenith,uWaterHorizon;\n'+
    shader.fragmentShader.replace('#include <output_fragment>',`
      // Lambert 未绑定环境贴图时不依赖 cameraPosition 的上传。
      vec3 eye=-viewMatrix[3].xyz*mat3(viewMatrix)-vWater;
      float proximity=1.-smoothstep(110.,940.,length(eye));
      vec2 qWater=${river?'vec2(riverCoord.x*37.,riverCoord.y)':'vWater.xz-vec2(1.1,0.54)*uTime'};
      vec2 m=qWater+0.67*sin(qWater.yx*.59)+1.6*cos(qWater.xy*.21);
      vec2 rippleN=vec2(sin(dot(m,vec2(1.76,.88))),cos(dot(m,vec2(.64,2.37))));
      rippleN+=0.48*sin(m.yx*4.35+cos(m.xy*1.82));
      if(uWet>.02 && length(eye)<100.) {
        vec2 drop=vWater.xz*.89;
        float phaseDrop=fract(uTime*1.8+fract(sin(dot(floor(drop),vec2(37.7,68.9)))*113.));
        vec2 fromDrop=fract(drop)-.5;
        float ring=length(fromDrop)-.45*phaseDrop;
        rippleN+=uWet*fromDrop*8.*(1.-phaseDrop)*(1.-smoothstep(.0,.09,abs(ring)));
      }
      vec4 smallWave=texture2D(uWaveDetail,m*.063+rippleN*.005);
      vec4 fineWave=texture2D(uWaveDetail,m.yx*.102+smallWave.rg*.027+uTime*.015);
      rippleN=rippleN*.63+(smallWave.rg+fineWave.gr-1.)*(.78+uWet*.33);
      rippleN*=${strength}*proximity;
      vec3 waveN=normalize(vec3(rippleN.x,1.,rippleN.y));
      vec3 ray=normalize(eye);
      float fresnel=pow(1.-clamp(dot(waveN,ray),0.,1.),4.);
      vec3 mirrorDir=reflect(-ray,waveN);
      float shine=max(0.,dot(mirrorDir,uLight));
      float sunlit=smoothstep(-.03,.48,uLight.y)*(1.-uWet);
      ${localDepth?'float waterDepth=max(0.,vDepth);':`vec2 packedBed=texture2D(uBed,vec2(.5)+vWater.xz*uBedScale).rg;
      float bed=dot(packedBed,vec2(256.,1.))*(255./128.)-32.;
      float waterDepth=max(0.,vWater.y-bed);`}
      float shallow=1.-smoothstep(0.25,5.2,waterDepth);
      float surf=sin(4.*waterDepth+uTime*2.1+sin(m.x)+sin(m.y*.78));
      float bubbles=smallWave.a*.63+fineWave.a*.37;
      float foam=(1.-smoothstep(.05,1.35,waterDepth))*smoothstep(.29,.85,bubbles+.36*surf)*proximity;
      // 浅滩透青，深水逐渐吸收红绿光。近岸太阳焦散与波纹共用流向。
      float lattice=smallWave.b*.7+fineWave.b*.45;
      outgoingLight*=mix(vec3(1.),vec3(.52,.69,.86),smoothstep(4.,26.,waterDepth));
      outgoingLight*=mix(vec3(1.),vec3(1.85,1.67,1.12),shallow);
      outgoingLight*=1.+.68*lattice*shallow*sunlit*proximity;
      float altitude=max(0.,mirrorDir.y);
      vec3 skyReflection=mix(uWaterHorizon,uSky,smoothstep(.0,.31,altitude));
      skyReflection=mix(skyReflection,uZenith,smoothstep(.28,1.,altitude));
      outgoingLight=mix(outgoingLight,skyReflection,.055+.64*fresnel);
      outgoingLight+=vec3(1.,.93,.78)*(pow(shine,210.)*1.16+pow(shine,24.)*.12)*sunlit*proximity;
      outgoingLight=mix(outgoingLight,mix(uSky,uWaterHorizon,.6),.86*foam);
      #include <output_fragment>`);
}

const SEA_SPAN=WORLD+1000, SEA_SEGMENTS=420*WORLD_SCALE;
// 与海面顶点着色器使用同一海床深度、波相和三角网格。
function seaExposure(x,z) {
  return smoothstep(5,21,-getHeight(x,z));
}
function alignToSwell(group,p,yaw,t,r) {
  const strength=Math.hypot(p.x-WHIRL.x,p.z-WHIRL.z)<WHIRL.r ? 1 : WIND.gale.value*seaExposure(p.x,p.z);
  if(!strength) return;
  const dx=r*Math.sin(yaw),dz=r*Math.cos(yaw);
  const slope=(x,z)=>Math.atan2(waveSurface(p.x+x,p.z+z,t)-waveSurface(p.x-x,p.z-z,t),2*r);
  group.rotation.x-=strength*slope(dx,dz);
  group.rotation.z+=strength*slope(dz,-dx);
}
function waveSurface(x,z,t) {
  const level=waterLevelAt(x,z);
  if(level!==SEA) return level;
  // 在当前海面三角形内插值，避免艇身和尾迹在浪峰穿过水面。
  const cell=SEA_SPAN/SEA_SEGMENTS, i=Math.floor(x/cell), j=Math.floor(z/cell);
  const u=x/cell-i,v=z/cell-j;
  const a=waveVertex((i+1)*cell,j*cell,t),b=waveVertex(i*cell,(j+1)*cell,t);
  if(u+v<=1) return a*u+b*v+waveVertex(i*cell,j*cell,t)*(1-u-v);
  return a*(1-v)+b*(1-u)+waveVertex((i+1)*cell,(j+1)*cell,t)*(u+v-1);
}
function waveVertex(x,z,t) {
  const wave=Math.sin(x*.045+z*.013-t*1.25)*.34+Math.sin(z*.06-x*.02-t*1.05)*.24+
    Math.sin((x+z)*.028-t*.7)*.51;
  const storm=WIND.gale.value*seaExposure(x,z);
  return (wave+storm*(wave*.85+1.12*Math.sin(x*.034+z*.027-t*1.1)))*(.1+.9*smoothstep(60*WORLD_SCALE,170,riverDist(x,z)))*
    (1-smoothstep(HALF-400,HALF+480,Math.max(Math.abs(x),Math.abs(z))));
}

// 不规则断面：雪盖、斜切冰缘和伸到水下的蓝冰层。
function floeGeometry(rand) {
  const b=new GeoBuilder(), rim=[], n=7+Math.floor(rand()*5);
  for(let i=0;i<n;i++) {
    const a=(i+.45*rand())*Math.PI*2/n,r=.7+.3*rand();
    const x=Math.cos(a)*r,z=Math.sin(a)*r,h=.13+.08*rand();
    rim.push([[x*.84,h,z*.84],[x,h*.58,z],[x*.93,-.22,z*.93]]);
  }
  for(let i=0;i<n;i++) {
    const a=rim[i],c=rim[(i+1)%n];
    b.tri([.08,.23,-.1],c[0],a[0],col(0xeefaff));
    for(let j=0;j<2;j++) {
      const tint=col(j ? (rand()<.5?0x67bdd5:0x84d3e2) : 0xbce9f6);
      b.tri(a[j],c[j],a[j+1],tint).tri(a[j+1],c[j],c[j+1],tint);
    }
    b.tri([0,-.26,0],a[2],c[2],col(0x539abf));
  }
  return b.geometry();
}

function buildFloes(scene,source) {
  const rand=mulberry32(source?3691:5297), pieces=[];
  const peak=SNOW_PEAKS.find(m=>m.name==='云霁雪山');
  const origin=source?SOURCE_LAKE:FJORD;
  function place(x,z,r) {
    const margin=r+1.5;
    if(pieces.some(p=>Math.hypot(x-p.x,z-p.z)<margin+p.r+1.5)) return;
    // 覆盖整个冰块与漂移范围，避开浅滩、航道和雪线以下的河段。
    for(let i=0;i<=8;i++) {
      const a=i*Math.PI/4,u=x+(i?margin:0)*Math.cos(a),v=z+(i?margin:0)*Math.sin(a);
      const h=source?SOURCE_LAKE.level:SEA;
      if(source ? h<snowLine(peak,u,v) : Math.abs(fjordSection(u,v).d)<48) return;
      if(waterLevelAt(u,v)!==h || getHeight(u,v)>h-2) return;
    }
    pieces.push({x,z,r,aspect:.55+.43*rand(),phase:rand()*6.28,yaw:rand()*6.28});
  }
  if(source) {
    for(const p of RIVER) {
      if(p.seg!==0 || p.s<SOURCE_LAKE.level) break;
      if(lakeDist(SOURCE_LAKE,p.x,p.z)<.94) continue;
      const q=RIVER[p.index+1],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz);
      for(let i=0;i<18;i++) {
        const d=(i%2?1:-1)*(16+rand()*(p.hw-24))/len,t=rand();
        place(p.x+dx*t+dz*d,p.z+dz*t-dx*d,1.4+rand()*4.8);
      }
    }
  } else {
    for(const side of [-1,1]) for(let i=0;i<18;i++) {
      const t=45+90*i+rand()*50,d=side*(61+rand()*(26+55*smoothstep(340,1420,t)));
      for(let j=0;j<5;j++) {
        const p=fjordPoint(t+(j?rand()*64-32:0),d+(j?rand()*40-20:0));
        place(p.x,p.z,j?2+rand()*5:7+rand()*8);
      }
    }
  }
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:24});
  const dummy=new THREE.Object3D(),batches=[];
  for(let k=0;k<3;k++) {
    const group=pieces.filter((_,i)=>i%3===k);
    if(!group.length) continue;
    const mesh=new THREE.InstancedMesh(floeGeometry(rand),mat,group.length);
    mesh.name=source?'天池河源浮冰':'峡湾浮冰';
    mesh.position.set(origin.x,0,origin.z);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.receiveShadow=true;
    scene.add(mesh);
    batches.push({mesh,group});
  }
  function update(t) {
    for(const {mesh,group} of batches) {
      group.forEach((p,i)=>{
        const a=t*.29+p.phase,x=p.x+.58*Math.sin(a),z=p.z+.39*Math.cos(a);
        const y=source?SOURCE_LAKE.level+.045*Math.sin(2*a):waveSurface(x,z,t);
        dummy.position.set(x-origin.x,y,z-origin.z);
        dummy.rotation.set(.026*Math.sin(a),p.yaw+.07*Math.cos(a),.021*Math.cos(2*a));
        dummy.scale.set(p.r,.55+p.r*.6,p.r*p.aspect);
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  update(0);
  return update;
}

// 大片水面的中心可能比前景烟雾更近，默认透明排序会让远处水面盖住烟雾。
// 在天体（-9 至 -7）之后、粒子之前画水，保留深度写入以遮住水下物体。
function addWaterSurface(scene,mesh) {
  mesh.renderOrder=-5;
  scene.add(mesh);
}

function buildWater(scene) {
  const field = buildRiverField(riverStripPoints());
  const uniforms = { uTime: { value: 0 }, uRiver: { value: field.tex }, uRiverBox: { value: field.box } };
  const mat = new THREE.MeshLambertMaterial({ color: 0x197ca0, transparent: true, opacity: 0.84, flatShading: true });
  if(THREE.TSL) mat.seaField=uniforms;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uGale=WIND.gale;
    shader.uniforms.uRiver = uniforms.uRiver;
    shader.uniforms.uRiverBox = uniforms.uRiverBox;
    shader.vertexShader = 'uniform float uGale; uniform sampler2D uBed; uniform float uBedScale;\nuniform float uTime;\nuniform sampler2D uRiver;\nuniform vec4 uRiverBox;\nvarying float vWave;\nvarying vec2 vWPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = modelMatrix * vec4(position, 1.0);
      float wx = wp.x, wz = wp.z;
      float amp = 1.0 * (1.0 - smoothstep(${HALF-400}.0, ${HALF+480}.0, max(abs(wx), abs(wz))));
      float rd = texture2D(uRiver, (vec2(wx, wz) - uRiverBox.xy) * uRiverBox.zw).r * 255.0;
      amp *= mix(0.1, 1.0, smoothstep(${60*WORLD_SCALE}.0, 170.0, rd));     // 河道附近风平浪静
      float wv = sin(wx*.045+wz*.013-uTime*1.25)*.34 + sin(wz*.06-wx*.02-uTime*1.05)*.24 + sin((wx+wz)*.028-uTime*.7)*.51;
      vec2 seabed=texture2D(uBed,vec2(.5)+wp.xz*uBedScale).rg;
      float depth=32.-dot(seabed,vec2(256.,1.))*(255./128.);
      float gale=uGale*smoothstep(5.,21.,depth);
      wv+=gale*(wv*.85+1.12*sin(wx*.034+wz*.027-uTime*1.1));
      transformed.y += amp * wv;
      vWave = wv * min(amp, 1.0);
      vWPos = vec2(wx, wz);`);
    // 波谷更深、波峰更亮，浪尖泛起白色浪花，水面还有细碎的波纹在流动
    shader.fragmentShader = 'uniform float uTime;\nuniform sampler2D uRiver;\nuniform vec4 uRiverBox;\nvarying float vWave;\nvarying vec2 vWPos;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (texture2D(uRiver, (vWPos - uRiverBox.xy) * uRiverBox.zw).g > 0.5) discard;   // 河面水带盖住的地方不画海面
      float fade = 1.0 - smoothstep(${HALF-400}.0, ${HALF+480}.0, max(abs(vWPos.x), abs(vWPos.y)));
      float near = 1.0 - smoothstep(500.0, 2000.0, length(vViewPosition));   // 远处不画细纹，避免出现摩尔纹
      float detail = (sin(vWPos.x * 0.31 + uTime * 2.3) + sin(vWPos.y * 0.27 - uTime * 1.9)
                    + sin((vWPos.x * 0.7 + vWPos.y * 0.6) * 0.23 + uTime * 1.5) + sin((vWPos.x * 0.5 - vWPos.y * 0.8) * 0.19 - uTime * 1.2)) * 0.25 * fade * near;
      float bay=1.-smoothstep(480.,1010.,length(vWPos-vec2(${SEA_KARST.x}.,${SEA_KARST.z}.)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.325,.304),bay*.88);
      // 远景保留大尺度涌浪，淡去重复的波峰高光，避免高空出现规则亮斑。
      float crest = vWave * mix(.34,1.,near) + detail * 0.2;
      float breaker=smoothstep(1.12,2.15,crest);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.66,.73),breaker*near*(.65+.32*detail));
      vec2 swell=vWPos*vec2(.19,.32)-uTime*vec2(.81,.72);
      float glimmer=sin(swell.y+1.3*cos(swell.x*.67)+detail)*.5+.5;
      diffuseColor.rgb+=vec3(.055,.12,.14)*glimmer*near*smoothstep(.36,.78,crest);
      diffuseColor.rgb *= mix(0.74, 1.16, smoothstep(-1.3, 1.3, crest));
      diffuseColor.rgb += vec3(0.88, 0.95, 1.0) * smoothstep(0.72, 1.2, crest) * .31 * near;
      diffuseColor.rgb += vec3(0.05, 0.09, 0.11) * detail * 0.5;`);
    surfaceLight(shader,'0.135');
  };
  // 海面共享同一块网格，视锥外的海域无需逐顶点计算风浪。保持原网格间距和三角形方向。
  const tiles=7,span=SEA_SPAN/tiles,segments=SEA_SEGMENTS/tiles;
  const patch=new THREE.PlaneGeometry(span,span,segments,segments).rotateX(-Math.PI/2);
  patch.computeBoundingSphere();
  patch.boundingSphere.radius+=4;
  for(let i=0;i<tiles;i++) for(let j=0;j<tiles;j++) {
    const tile=new THREE.Mesh(patch,mat);
    tile.position.set((i+.5)*span-SEA_SPAN/2,0,(j+.5)*span-SEA_SPAN/2);
    addWaterSurface(scene,tile);
  }
  // 外圈：一直铺到地平线的平静海面
  const R = 20000, I = HALF+500, L = R - I;
  for (const [w, d, x, z] of [[R * 2, L, 0, -(I + L / 2)], [R * 2, L, 0, I + L / 2], [L, I * 2, -(I + L / 2), 0], [L, I * 2, I + L / 2, 0]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat);
    m.position.set(x, 0, z);
    addWaterSurface(scene,m);
  }
  // 深海海床：避免透过海水看到地形网格的边缘
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(lin(0.10), lin(0.33), lin(0.50)) }));
  floor.position.y = -24.5;
  scene.add(floor);
  const updateIce=buildFloes(scene,false);
  return { update(t) { uniforms.uTime.value = t; updateIce(t); } };
}

// 四段直道和四个四分之一圆共用一条环流坐标。南岸向西流，过弯后沿西岸向北。
const MOAT_SPEED=2.65;
function moatWater(scene,clock) {
  const core=MOAT.inner-9,turn=(MOAT.inner+MOAT.outer)/2-core;
  const length=8*core+2*Math.PI*turn;
  const path={value:new THREE.Vector3(core,turn,length)};
  moatPetals(scene,clock,path);
  return riverMaterial(clock,{moatPath:path});
}

// 在展开的水道上布置花瓣，顶点按与水纹相反的坐标变换卷回方环。
function moatPetals(scene,clock,path) {
  const g=new GeoBuilder(),rng=mulberry32(862),pink=col(0xffb6cc);
  for(let cluster=0;cluster<94;cluster++) {
    const start=rng()*path.value.z,lane=(rng()-.5)*27;
    for(let j=0;j<7;j++) {
      const u=start+8*rng(),v=lane+1.4*Math.sin(j)+rng(),a=rng()*Math.PI;
      const p=(x,z)=>[u+x*Math.cos(a)-z*Math.sin(a),.065,v+x*Math.sin(a)+z*Math.cos(a)];
      panel(g,p(-.19,0),p(.05,.12),p(.23,0),p(.05,-.12),rng()<.61?pink:P.white);
    }
  }
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  if(THREE.TSL) mat.moatPetals={path,clock};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uTime=clock;
    shader.uniforms.moatPath=path;
    shader.vertexShader='uniform float uTime; uniform vec3 moatPath;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      float quarter=moatPath.z*.25;
      float run=position.x+${MOAT_SPEED}*uTime;
      float section=mod(run,quarter);
      float core=moatPath.x;
      float r=moatPath.y+position.z+.47*sin(position.x*.48+uTime*1.1+position.z*.35);
      float angle=clamp((section-core)/moatPath.y,0.,1.57079633);
      vec2 p=vec2(min(quarter-section,core),min(section,core))+r*vec2(cos(angle),sin(angle));
      float a=floor(mod(run,moatPath.z)/quarter)*1.57079633;
      vec2 world=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
      vec3 transformed=vec3(world.x,position.y,world.y);
    `);
  };
  const petals=g.mesh(mat,false);
  petals.name='天守阁 · 护城河浮樱';
  petals.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),MOAT.outer*Math.SQRT2);
  petals.position.set(SITE.japan.x,MOAT.level,SITE.japan.z);
  scene.add(petals);
}

// ---------- 湖面：每个湖有自己的水面高度（都高于海平面），所以各自铺一张水面 ----------
// 湖岸线带噪声、不是正圆，所以沿每个方向向外找到水面与地形的交点，水面网格贴着真实岸线走，
// 多出来的一点边被湖岸挡住，不会悬在空中
// 筏首朝局部 +Z。每种篷色只构建一次，船体和撑篙分别合批。
function bambooRaft(canvas){
  const b=new GeoBuilder(),bamboo=col(0xc99846),rope=col(0x553922),trim=col(0x865522);
  const straw=col(0xe7bb65);
  const rod=(x,y,z,r,len,angle,color)=>b.add(new THREE.CylinderGeometry(r,r,len,8),color,b.xf(x,y,z,0,angle));
  for(let i=-5;i<=5;i++){
    const x=i*.315,wood=bamboo.clone().multiplyScalar(.81+.27*hash2(i,48));
    rod(x,0,-.45,.157,9.5,Math.PI/2,wood);
    for(let j=-4;j<=4;j++) rod(x,0,j+.05*hash2(i,j),.166,.046,Math.PI/2,trim);
    rod(x,.19,4.98,.154,1.46,1.30,wood);
    rod(x,.39,5.68,.114,.04,1.30,straw);
  }
  for(const z of [-4.46,-2.8,.72,3.9]){
    b.box(3.6,.125,.16,0,.142,z,trim);
    for(const x of [-1.52,-.65,.65,1.52]) b.box(.112,.43,.19,x,-.142,z,rope);
  }
  for(let j=0;j<13;j++) b.box(2.94,.104,.307,0,.25,-3.05+j*.32,j%2?bamboo:straw);
  for(const x of [-1.31,1.31]){
    for(const z of [-2.96,.63]) b.cyl(.064,.073,1.87,x,.24,z,trim,8);
    b.box(.12,.12,3.7,x,1.03,-1.16,trim);
    b.box(.46,.12,3.4,x*.8,.76,-1.16,trim);
    for(const z of [-2.45,.16]) b.box(.19,.42,.22,x*.8,.35,z,rope);
    b.ball(.21,x,1.61,.88,col(0xe74422),1,1.28,1,1);
    b.cyl(.105,.105,.11,x,1.89,.88,straw,8);
    b.cyl(.03,.064,.24,x,1.14,.88,col(0xf49a2a),7);
  }
  const arch=(i,z)=>[1.59*Math.sin(i*.24),1.91+.89*Math.cos(i*.24),z];
  for(let i=-5;i<5;i++){
    panel(b,arch(i,-3.36),arch(i,.99),arch(i+1,.99),arch(i+1,-3.36),i===-5||i===4?straw:canvas);
    for(const z of [-3.36,-1.18,.99]) beam(b,arch(i,z),arch(i+1,z),.087,trim);
  }
  b.cyl(.44,.32,.57,.62,.18,-4,straw,12);
  b.cyl(.37,.37,.025,.62,.745,-4,rope,12);
  for(const y of [.29,.48,.68]) b.cyl(.35+(y-.29)*.22,.35+(y-.29)*.22,.038,.62,y,-4,trim,12);
  const raft=b.mesh(MAT);
  const pole=new GeoBuilder();
  // 上握点以上仅留一截篙柄，收篙时避开筏工的脸和斗笠。
  pole.cyl(.046,.062,6.56,0,-6.2,0,bamboo,8);
  const oar=pole.mesh(MAT);
  oar.name='竹篙';
  raft.add(oar);
  return raft;
}

function qingxiRafts(scene,route,sample){
  const styles=[0x245c78,0xc98440,0x28766b].map(c=>bambooRaft(col(c)));
  const rafts=Array.from({length:9},(_,i)=>{
    const raft=styles[i%3].clone();
    raft.name='青溪竹筏 '+(i+1);
    scene.add(raft);
    return raft;
  });
  const fore=new THREE.Vector3(),aft=new THREE.Vector3();
  const span=qingxiPath.length+85;
  const strokes=rafts.map(buildBoatman);
  return t=>{
    rafts.forEach((raft,i)=>{
      const d=10+((i+.42)*span/rafts.length+t*1.38)%span;
      const lane=(i%2?1:-1)*(.61+.13*Math.sin(.014*d+i));
      sample(route,d,lane,raft.position);
      sample(route,d-5,lane,aft);
      sample(route,d+5,lane,fore);
      const phase=t*1.42+i*2.7;
      raft.position.y+=.035*Math.sin(phase)-.068;
      raft.rotation.set(.011*Math.sin(phase),Math.atan2(fore.x-aft.x,fore.z-aft.z),.021*Math.cos(phase),'YXZ');
      strokes[i](phase);
    });
  };
}

// 水面和河床共用中心线，沿程坐标在出峡位置归零并接入下游水带。
function buildQingxi(scene,clock) {
  const pool=KARST.water,exit=creekSection(QINGXI.start);
  const geo=new THREE.PlaneGeometry(pool.width,pool.length,146,208).rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  const flow=new Float32Array(pos.count),side=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=pool.x+pos.getX(i),z=pool.z+pos.getZ(i);
    const p=qingxiProjection(x,z);
    const turn=smoothstep(QINGXI.start-16,QINGXI.start,x);
    flow[i]=lerp(p.flow,x-QINGXI.start,turn);
    side[i]=lerp(p.side/52,(exit.z-z)/(exit.hw+9),turn);
  }
  geo.setAttribute('aFlow',new THREE.BufferAttribute(flow,1));
  geo.setAttribute('aSide',new THREE.BufferAttribute(side,1));
  const jade=riverMaterial(clock,{source:true});
  const creek=new THREE.Mesh(geo,jade);
  creek.name=KARST.name+' · 碧水';
  creek.position.set(pool.x,KARST.level,pool.z);
  creek.receiveShadow=true;
  addWaterSurface(scene,creek);

  // 漂沫从北端出发，沿同一条回弯穿桥出海。
  const route=(()=>{
    const points=qingxiPath.points.slice();
    for(let x=QINGXI.start+12;x<QINGXI.mouth;x+=12){
      const p=creekSection(x);
      points.push(new THREE.Vector3(x,p.s,p.z));
    }
    const path=new THREE.CatmullRomCurve3(points);
    path.arcLengthDivisions=points.length*4;
    const length=path.getLength(),samples=path.getSpacedPoints(Math.ceil(length/2));
    const widths=new Float64Array(samples.length-1);
    for(let i=0;i<widths.length;i++){
      const a=samples[i],b=samples[i+1];
      widths[i]=1/Math.hypot(b.x-a.x,b.z-a.z);
    }
    return {samples,length,widths};
  })();
  const rng=mulberry32(719),n=1400;
  const bubbles=Array.from({length:n},()=>{
    const offset=2*rng()-1;
    return {offset,phase:rng()*route.length,size:.44+2.6*rng()};
  });
  const foam=new THREE.BufferGeometry();
  const vertices=new THREE.BufferAttribute(new Float32Array(n*6),3).setUsage(THREE.DynamicDrawUsage);
  foam.setAttribute('position',vertices);
  const lines=new THREE.LineSegments(foam,new THREE.LineBasicMaterial({
    color:0xd9fff7,transparent:true,opacity:.62,depthWrite:false}));
  lines.name='青溪 · 顺流漂沫';
  lines.renderOrder=3;
  lines.frustumCulled=false;
  scene.add(lines);
  function sample({samples,length,widths},distance,offset,out){
    const u=distance/length*(samples.length-1),i=Math.floor(u),a=samples[i],b=samples[i+1];
    const dx=b.x-a.x,dz=b.z-a.z;
    const width=lerp(9,16,smoothstep(0,58,distance))+16*smoothstep(QINGXI.start,QINGXI.start+120,a.x);
    const lateral=(width*offset+.65*Math.sin(distance*.19+offset*9))*widths[i];
    out.lerpVectors(a,b,u-i);
    out.x+=lateral*dz;out.z-=lateral*dx;
    out.y=creekLevel(out.x)+.115;
  }
  const head=new THREE.Vector3(),tail=new THREE.Vector3();
  const driftRafts=qingxiRafts(scene,route,sample);
  driftRafts(0);
  return t=>{
    driftRafts(t);
    let count=0;
    for(const {offset,phase,size} of bubbles){
      const d=(phase+t*(5.2-1.6*offset*offset))%route.length;
      if(d+size>=route.length) continue;
      sample(route,d,offset,tail);
      sample(route,d+size,offset,head);
      if(head.y<.8 || tail.distanceToSquared(head)>20 ||
         getHeight(head.x,head.z)>head.y-.2 || getHeight(tail.x,tail.z)>tail.y-.2) continue;
      vertices.setXYZ(count++,tail.x,tail.y,tail.z);
      vertices.setXYZ(count++,head.x,head.y,head.z);
    }
    foam.setDrawRange(0,count);
    vertices.needsUpdate=true;
  };
}

// 彩池和溢流槽的水位、深度与地形查询共用三角剖分。
function buildTerraceWater(scene,clock) {
  const {x0,z0,step,cols,rows,ids,heights,pools,levels,flow}=terraces;
  const xyz=[],rgb=[],hydro=[],indices=[],vertex=new Int32Array(ids.length).fill(-1);
  function triangle(a,b,c) {
    if(!terraceTriangle(terraces,a,b,c)) return;
    if(heights[a]>=levels[a] && heights[b]>=levels[b] && heights[c]>=levels[c]) return;
    for(const k of [a,b,c]) {
      if(vertex[k]<0) {
        vertex[k]=xyz.length/3;
        const depth=levels[k]-heights[k],dir=flow[k];
        xyz.push(x0+k%cols*step,levels[k],z0+Math.floor(k/cols)*step);
        hydro.push(depth,Math.abs(dir)===2?dir/2:0,Math.abs(dir)===1?dir:0);
        rgb.push(...terraceTint(pools[ids[k]],depth).map(v=>lin(v/255)));
      }
      indices.push(vertex[k]);
    }
  }
  for(let j=0;j<rows-1;j++) for(let i=0;i<cols-1;i++) {
    const a=j*cols+i,b=a+1,c=a+cols;
    triangle(a,c,b);triangle(b,c,c+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setAttribute('hydro',new THREE.Float32BufferAttribute(hydro,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  // 将实际池岸高程拆成整数和小数，线性采样后可还原亚厘米级高差。
  const bedData=new Uint8Array(cols*rows*4);
  const base=Math.floor(heights.reduce((a,b)=>Math.min(a,b)));
  for(let i=0;i<heights.length;i++){
    const h=heights[i]-base;
    bedData[i*4]=Math.floor(h);
    bedData[i*4+1]=Math.round((h-Math.floor(h))*255);
  }
  const bed=new THREE.DataTexture(bedData,cols,rows);
  bed.minFilter=bed.magFilter=THREE.LinearFilter;
  bed.needsUpdate=true;
  const rect=new THREE.Vector4(x0-step*.5,z0-step*.5,1/(cols*step),1/(rows*step));
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.89,
    shininess:92,specular:0x78858c});
  if(THREE.TSL) mat.poolField={bed,base,rect,clock};
  mat.addEventListener('dispose',()=>bed.dispose());
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{poolTime:clock,poolRain:WIND.rain,poolSky:waterSky,
      poolTop,poolHorizon,poolBed:{value:bed},poolBase:{value:base},poolRect:{value:rect}});
    const common=`
      varying vec3 vPool, vHydro;
      uniform float poolTime, poolRain;
      vec2 poolPhase(vec2 p){
        return vec2(dot(p,vec2(.48,.28))-poolTime*1.54,
                    dot(p,vec2(-.22,.36))-poolTime*.93);
      }
    `;
    shader.vertexShader=common+'attribute vec3 hydro;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      vec2 waves=sin(poolPhase(position.xz));
      transformed.y+=smoothstep(.02,.65,hydro.x)*dot(waves,vec2(.065,.044))*(1.+.45*poolRain);
      vPool=transformed;
      vHydro=hydro;`);
    shader.fragmentShader=common+`
      uniform vec3 poolSky, poolTop, poolHorizon;
      uniform sampler2D poolBed;
      uniform float poolBase;
      uniform vec4 poolRect;
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 viewPool=cameraPosition-vPool;
      vec3 eyeDir=normalize(viewPool);
      float detail=1.-smoothstep(90.,420.,length(viewPool));
      float shallow=1.-smoothstep(.05,1.7,vHydro.x);
      vec2 stream=vHydro.yz;
      vec2 q=vPool.xz;
      vec2 waves=cos(poolPhase(q));
      vec2 slope=waves.x*vec2(.0312,.0182)+waves.y*vec2(-.00968,.01584);
      slope*=smoothstep(.02,.65,vHydro.x)*(1.+.45*poolRain);
      vec2 ripple=q+.32*sin(q.yx*.86+poolTime*.51)+.14*cos(q*2.3-poolTime*.63);
      vec2 fine=ripple*vec2(2.1,2.7)+poolTime*vec2(1.3,-1.1);
      float wave=sin(fine.x)+cos(fine.y);
      float run=dot(q,stream)*3.8-poolTime*6.3+wave;
      slope+=detail*((.043+.055*poolRain)*vec2(cos(fine.x),-sin(fine.y))+.11*stream*cos(run));
      vec3 poolNormal=normalize(inverseTransformDirection(normal,viewMatrix)-vec3(slope.x,0.,slope.y));
      normal=normalize(mat3(viewMatrix)*poolNormal);
      float filaments=abs(sin(ripple.x*3.3+wave)+cos(ripple.y*3.9-wave*.7));
      float caustic=1.-smoothstep(.02,.25,filaments);
      float foam=length(stream)*mix(.42,smoothstep(.03,.89,.38+.26*sin(run)+.48*caustic),detail);
      float rim=1.-smoothstep(.01,.22,vHydro.x);
      diffuseColor.rgb*=1.+.07*(waves.x+waves.y)+.04*detail*wave;
      diffuseColor.rgb+=detail*.16*shallow*caustic*(1.-.8*poolRain);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,1.,.96),min(.88,.72*foam+.42*rim));
      diffuseColor.a=min(1.,.91-.25*shallow+.18*foam);`)
    .replace('#include <output_fragment>',`
      vec3 ray=reflect(-eyeDir,poolNormal);
      vec3 skyTint=mix(poolHorizon,poolSky,smoothstep(0.,.24,ray.y));
      skyTint=mix(skyTint,poolTop,smoothstep(.18,.86,ray.y));
      // 仅在近景掠射角沿反射方向查找钙华岸壁，远景直接反射天空。
      float bank=0.;
      if(detail>0. && ray.y<.65){
        for(int i=1;i<=9;i++){
          float d=float(i);
          vec3 hit=vPool+ray*(d*(.68+.26*d));
          vec2 uv=(hit.xz-poolRect.xy)*poolRect.zw;
          float bedY=poolBase+dot(texture2D(poolBed,uv).rg,vec2(255.,1.));
          bank=max(bank,smoothstep(.015,.24,bedY-hit.y)*(1.-smoothstep(6.,10.,d)));
        }
      }
      vec3 reflectedColor=mix(skyTint,poolSky*vec3(.72,.55,.32),
        bank*detail*(1.-smoothstep(.4,.65,ray.y)));
      float fresnel=.09+.68*pow(1.-clamp(dot(poolNormal,eyeDir),0.,1.),4.);
      outgoingLight=mix(outgoingLight-reflectedLight.directSpecular,reflectedColor,fresnel)
                    +reflectedLight.directSpecular;
      diffuseColor.a=mix(diffuseColor.a,1.,fresnel);
      #include <output_fragment>`);
  };
  const water=new THREE.Mesh(g,mat);
  water.receiveShadow=true;
  water.name='五彩池 · 碧水梯田';
  addWaterSurface(scene,water);
  // 在干湿交界处沿等高线生成簇状钙华，避免在溢流槽中央堆石。
  const crust=new GeoBuilder(),rng=mulberry32(3924);
  const tones=[0xfff1cc,0xe8b768,0xefd39a,0xf7e2b2].map(col);
  for(let k=0;k<ids.length;k++) {
    if(!ids[k] || flow[k] || Math.abs(heights[k]-levels[k])>.21 || rng()>.11) continue;
    const x=x0+k%cols*step,z=z0+Math.floor(k/cols)*step;
    const a=Math.atan2(heights[k+1]-heights[k-1],heights[k-cols]-heights[k+cols]);
    const tint=tones[Math.floor(rng()*tones.length)];
    for(let j=-2;j<=2;j++) {
      const u=x+.38*j*Math.cos(a)+rng()*.19,v=z+.38*j*Math.sin(a)+rng()*.19;
      const r=.17+.36*rng();
      crust.at(u,getHeight(u,v)-.07,v,-a).ball(r,0,0,0,tint,1.23,.55,.77,0);
    }
  }
  const stone=crust.mesh(MAT,false);
  stone.name='五彩池 · 钙华结晶';
  scene.add(stone);
}

// 沿水线聚集的卵石和破碎砂岩，保留溪心航道和东侧步行带。
function buildWulingShore(scene) {
  const rock=new GeoBuilder(),rng=mulberry32(7864);
  const colors=[0x989281,0xafa28a,0x79776c,0x827865,0xb7ad94].map(col);
  for(let i=0;i<92;i++) {
    const z=WULING.north+31+rng()*438,side=rng()<.5?-1:1;
    const p=wulingStream(z),x=p.x+side*(p.width+rng()*3-1);
    const size=.32+rng()**2*1.13;
    for(let j=0;j<11;j++) {
      const u=x+(rng()-.5)*6,v=z+(rng()-.5)*7,h=getHeight(u,v);
      const local=wulingStream(v),edge=Math.abs(u-local.x)-local.width;
      const r=size*(j===0?1:.12+.48*rng());
      if(edge>4 || edge< -5 || h+r<local.level || getSlope(u,v)>.65) continue;
      const shade=colors[Math.floor(rng()*colors.length)].clone();
      shade.multiplyScalar(.59+.41*smoothstep(-.2,.54,h-local.level));
      rock.at(u,h-r*.18,v,rng()*6.28).ball(r,0,0,0,shade,1.28,.5+.35*rng(),.88,r>.73?1:0);
    }
  }
  const mesh=rock.mesh(MAT,false);
  mesh.name='武陵峰林 · 溪滩碎岩';
  scene.add(mesh);
}

function wulingCaveShade(x,h,z) {
  const depth=WULING.caveDepth-wulingEndDistance(z);
  if(depth< -5 || depth>45) return 0;
  const p=wulingStream(z);
  return smoothstep(-5,25,depth)*(1-smoothstep(35,45,depth))*
    (1-smoothstep(p.width,p.width+6,Math.abs(x-p.x)))*(1-smoothstep(7,13,h-p.level));
}

// 北侧出水、南侧落水。内壁沿弯曲河道延伸，外壁折回并埋入山坡。
function buildWulingCaves(scene) {
  const shell=new GeoBuilder(),rng=mulberry32(60712);
  const profile=[[39,0,10,.025],[30,1,12,.06],[20,1,13,.13],[10,2,14,.26],
    [3,2,15,.42],[0,3,16,.59],[-2,5,18,.85],[0,9,22,1],
    [6,13,26,1],[16,17,29,1],[28,19,31,1],[41,20,28,1],[56,22,6,1]];
  for(const dir of [-1,1]){
    const mouth=dir<0?WULING.north+WULING.caveDepth:WULING.south-WULING.caveDepth;
    let prev;
    for(const [j,[depth,extra,high,light]] of profile.entries()){
      const row=[];
      for(let i=0;i<=48;i++){
        const a=Math.PI*i/48,s=Math.sin(a),c=Math.cos(a);
        const seam=Math.sin(11*a+dir)+.45*Math.cos(23*a);
        const z=mouth+dir*(depth+1.2*Math.sin(5*a)+.55*seam+.55*rng());
        const p=wulingStream(z);
        const x=p.x+c*(p.width+extra+seam)+1.6*s*dir;
        const y=p.level-4+s*(high+1.5*seam+.7*rng());
        const v=[x,y,z];
        row.push(v);
        if(!prev || !i) continue;
        const tint=col(0x38413b).lerp(col(0x967656),smoothstep(2,7,j))
          .lerp(col(0x486330),smoothstep(6,10,j)*(.55+.32*seam))
          .multiplyScalar(light*(.84+.24*rng()));
        shell.tri(prev[i-1],prev[i],v,tint);
        shell.tri(prev[i-1],v,row[i-1],tint);
      }
      if(!prev){
        const z=mouth+dir*43,p=wulingStream(z);
        for(let i=1;i<row.length;i++) shell.tri(row[i-1],row[i],[p.x,p.level-5,z],col(0x071310));
      }
      prev=row;
    }
  }
  const slope=scene.getObjectByName('武陵峰林 · 砂岩石柱');
  const mat=slope?slope.material.clone():new THREE.MeshLambertMaterial({vertexColors:true});
  mat.side=THREE.DoubleSide;
  const cave=shell.mesh(mat),g=cave.geometry;
  if(slope){
    mat.onBeforeCompile=slope.material.onBeforeCompile;
    const n=g.attributes.position.count,cover=new Uint8Array(n*3);
    for(let i=0;i<n;i++) cover[i*3+1]=255;
    g.setAttribute('cover',new THREE.BufferAttribute(cover,3,true));
    g.setAttribute('sand',new THREE.BufferAttribute(new Uint8Array(n),1,true));
    g.setAttribute('sandstone',new THREE.BufferAttribute(new Uint8Array(n).fill(255),1,true));
  }
  cave.name='石柱溪 · 暗河岩洞';
  scene.add(cave);
}

// 与青溪使用相同的碧水材质，按弯道弧长排布水纹和漂沫。
function buildWulingStream(scene,clock) {
  buildWulingCaves(scene);
  const count=WULING.south-WULING.north,across=40;
  const g=new THREE.PlaneGeometry(1,1,across,count).rotateX(-Math.PI/2);
  const pos=g.attributes.position,flow=new Float32Array(pos.count),side=new Float32Array(pos.count);
  // 河床在局部精细地形中开挖，全图高度纹理会把河心误判为浅滩。
  const depth=new Float32Array(pos.count),sections=[];
  let length=0;
  for(let j=0;j<=count;j++) {
    const z=WULING.north+j,p=wulingStream(z);
    if(j) length+=Math.hypot(1,p.x-sections[j-1].x);
    sections.push({...p,length});
    for(let i=0;i<=across;i++) {
      const k=j*(across+1)+i,u=2*i/across-1;
      pos.setXYZ(k,p.x+u*(p.width+6),p.level,z);
      flow[k]=length;
      side[k]=u*(p.width+6)/52;
      depth[k]=p.level-getHeight(pos.getX(k),z);
    }
  }
  for(let k=0;k<flow.length;k++) flow[k]-=length;
  g.setAttribute('aFlow',new THREE.BufferAttribute(flow,1));
  g.setAttribute('aSide',new THREE.BufferAttribute(side,1));
  g.setAttribute('aDepth',new THREE.BufferAttribute(depth,1));
  g.computeVertexNormals();
  const stream=new THREE.Mesh(g,riverMaterial(clock,{streamLength:length}));
  stream.name='武陵峰林 · 石柱溪';
  stream.receiveShadow=true;
  addWaterSurface(scene,stream);
  const rng=mulberry32(937),wisps=Array.from({length:206},()=>[rng(),rng()*1.42-.71,.32+rng()*1.42]);
  const foam=new THREE.BufferGeometry();
  const points=new THREE.BufferAttribute(new Float32Array(wisps.length*6),3).setUsage(THREE.DynamicDrawUsage);
  foam.setAttribute('position',points);
  const brightness=new THREE.BufferAttribute(new Float32Array(points.count*3),3).setUsage(THREE.DynamicDrawUsage);
  foam.setAttribute('color',brightness);
  function sample(k,d,u) {
    let i=0,end=count;
    while(end-i>1) {
      const m=(i+end)>>1;
      if(sections[m].length>d) end=m; else i=m;
    }
    const a=sections[i],b=sections[end],t=(d-a.length)/(b.length-a.length);
    const light=smoothstep(22,59,Math.min(d,length-d));
    brightness.setXYZ(k,light,light,light);
    points.setXYZ(k,lerp(a.x,b.x,t)+u*lerp(a.width,b.width,t)+.31*Math.sin(d*.17+u*7),
      lerp(a.level,b.level,t)+.098,WULING.north+i+t);
  }
  const lines=new THREE.LineSegments(foam,new THREE.LineBasicMaterial({
    color:0xd9fff7,vertexColors:true,transparent:true,opacity:.56,depthWrite:false}));
  lines.name='石柱溪 · 顺流漂沫';
  lines.renderOrder=3;
  foam.boundingSphere=new THREE.Sphere(new THREE.Vector3(WULING.x,108,WULING.z),310);
  scene.add(lines);
  return t=>{
    let k=0;
    for(const [offset,u,size] of wisps) {
      const d=19+(offset*(length-40)+t*3.6)%(length-40);
      sample(k++,d,u);sample(k++,d+size,u);
    }
    points.needsUpdate=true;
    brightness.needsUpdate=true;
  };
}

// 武陵峰林局部云带。不同高度的雾片共用世界坐标噪声，石柱通过深度测试遮挡后方云层。
function buildWulingMist(scene,clock) {
  const rng=mulberry32(72136),centers=[],shapes=[];
  function puff(x,y,z,r,h,density) {
    centers.push(x-WULING.x,y-180,z-WULING.z);
    shapes.push(r,h,density,rng()*Math.PI*2);
  }
  // 溪面留出净空，薄雾停在两岸树梢之间。
  for(let z=WULING.north+55;z<WULING.south-38;z+=33){
    const creek=wulingStream(z);
    puff(creek.x+44*(rng()-.5),creek.level+13+8*rng(),z,56+26*rng(),9+7*rng(),.24);
  }
  // 两侧山腰错开，较高的云丝只依附在高峰附近，露出峰顶。
  for(const side of [-1,1]) for(let i=0;i<15;i++){
    const z=WULING.z-232+i*33+10*rng(),p=wulingStream(z);
    const x=p.x+side*(62+128*rng());
    const y=p.level+61+17*Math.sin(i*.53+side)+22*rng();
    puff(x,y,z,107+48*rng(),18+20*rng(),.43);
    puff(x-side*36,y+14,z+12,86+32*rng(),7+9*rng(),.26);
  }
  for(const [x,z,rx,rz,h] of wulingGrid.peaks) {
    if(h>131) puff(x,wulingStream(z).level+h*.77,z,rx*2.9,10+10*rng(),.31);
  }

  // 周期噪声贴图只生成一次。逐级增加细节，远处用缩小过滤避免闪烁。
  const size=256,data=new Uint8Array(size*size*4);
  for(let cells=4;cells<=128;cells*=2){
    const values=Float32Array.from({length:cells*cells},()=>rng());
    const at=(i,j)=>values[(j%cells)*cells+i%cells];
    const weight=108*Math.pow(4/cells,.77);
    for(let j=0;j<size;j++) for(let i=0;i<size;i++){
      const u=i*cells/size,v=j*cells/size,x=Math.floor(u),z=Math.floor(v);
      const a=smoothstep(0,1,u-x),b=smoothstep(0,1,v-z);
      const n=lerp(lerp(at(x,z),at(x+1,z),a),lerp(at(x,z+1),at(x+1,z+1),a),b);
      data[4*(j*size+i)]+=Math.round(n*weight);
    }
  }
  const noise=new THREE.DataTexture(data,size,size);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.magFilter=THREE.LinearFilter;
  noise.minFilter=THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;
  noise.needsUpdate=true;
  const quad=new THREE.PlaneGeometry(2,2);
  const geo=new THREE.InstancedBufferGeometry();
  geo.setIndex(quad.index);
  geo.setAttribute('position',quad.attributes.position);
  geo.setAttribute('anchor',new THREE.InstancedBufferAttribute(new Float32Array(centers),3));
  geo.setAttribute('shape',new THREE.InstancedBufferAttribute(new Float32Array(shapes),4));
  geo.instanceCount=centers.length/3;
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),590);
  const drift=new THREE.Vector2();
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{mistNoise:{value:noise},drift:{value:drift},t:clock,rain:WIND.rain,
      horizon:poolHorizon,sky:waterSky,sun:waterLight},
    vertexShader:`
      attribute vec3 anchor;
      attribute vec4 shape;
      uniform float t;
      varying vec2 coord;
      varying vec3 local;
      varying float opacity;
      void main(){
        vec3 center=anchor;
        center.y+=shape.y*.19*sin(t*.16+shape.w);
        center.x+=shape.x*.12*sin(t*.069+shape.w);
        vec4 eye=modelViewMatrix*vec4(center,1.);
        float distanceToMist=length(eye.xyz);
        float above=abs((cameraPosition.y-modelMatrix[3].y-center.y)/max(1.,distanceToMist));
        float height=mix(shape.y,shape.x*.74,above*above);
        coord=position.xy;
        vec2 shift=coord*vec2(shape.x,height);
        local=center+vec3(shift,0.)*mat3(viewMatrix);
        opacity=shape.z*smoothstep(18.,shape.x*.96,distanceToMist)
          *(1.-smoothstep(900.,1850.,distanceToMist))*(1.-.4*above);
        eye.xy+=shift;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform sampler2D mistNoise;
      uniform vec2 drift;
      uniform vec3 horizon,sky,sun;
      uniform float rain,t;
      varying vec2 coord;
      varying vec3 local;
      varying float opacity;
      void main(){
        vec2 uv=local.xz+local.y*vec2(.44,1.55);
        float billow=texture2D(mistNoise,(uv-drift)/245.).r;
        float veil=texture2D(mistNoise,(uv.yx-drift.yx*.68)/108.+billow*.31+t*.004).r;
        float edge=dot(coord,coord);
        float cloud=smoothstep(.23,.67,billow*.64+veil*.36+.06*rain-.22*edge);
        float alpha=opacity*(.21+cloud)*(1.-smoothstep(.04,1.,edge))*(1.+.37*rain);
        vec3 tint=mix(horizon,sky,.32);
        float glow=.87+.23*veil+.19*max(0.,dot(coord,vec2(sun.x,sun.y)));
        gl_FragColor=vec4(tint*glow*vec3(1.,1.06,1.09),alpha);
        #include <encodings_fragment>
      }`
  });
  mat.addEventListener('dispose',()=>noise.dispose());
  const mist=new THREE.Mesh(geo,mat);
  mist.name='武陵峰林 · 流云谷雾';
  mist.position.set(WULING.x,180,WULING.z);
  mist.renderOrder=-1;
  scene.add(mist);
  let last=0;
  return t=>{
    drift.addScaledVector(WIND.vector.value,.74*clamp(t-last,0,.25));
    last=t;
  };
}

function buildRainbowFalls(scene,clock){
  const pos=[],flow=[],indices=[],across=36;
  let row=0;
  for(let x=1037;x>=-460;x-=x<=446 && x>=394?1:3){
    const p=rainbowFlow(x);
    for(let j=0;j<=across;j++){
      const u=(j/across-.5)*2.26,z=p.z+u*p.width;
      const edge=smoothstep(.94,1.13,Math.abs(u));
      const curtain=Math.sin(Math.PI*p.drop);
      // 水帘分股向外抛，纵向各股保留相同的落水方向。
      const spray=curtain*(1.2+.72*Math.sin(u*38)+.39*Math.sin(u*83));
      const y=p.level+.035-.17*(1-smoothstep(-410,-330,x))-edge*(5+30*curtain);
      pos.push(x-spray,y,z);
      flow.push(u,x,p.drop);
      if(row && j){
        const a=pos.length/3-1,b=a-across-1;
        indices.push(b-1,b,a,a,a-1,b-1);
      }
    }
    row++;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('aFlow',new THREE.Float32BufferAttribute(flow,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,transparent:true,opacity:.92});
  if(THREE.TSL) mat.cascadeTime=clock;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uTime=clock;
    shader.vertexShader='attribute vec3 aFlow; varying vec3 vFlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vFlow=aFlow;');
    shader.fragmentShader='uniform float uTime; varying vec3 vFlow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      float u=vFlow.x,x=vFlow.y,f=vFlow.z;
      float q=x+uTime*6.5;
      float ripple=sin(q*.55+sin(32.*u))+sin(q*.29+57.*u)+sin(q*1.12-29.*u);
      float wall=smoothstep(0.,.09,f)*(1.-smoothstep(.96,1.,f));
      float travel=22.*f-uTime*9.;
      float threads=sin(131.*u+sin(38.*u)+.4*sin(travel))+sin(277.*u+travel*.22)+sin(52.*u);
      float foam=smoothstep(.8,1.1,abs(u)+.055*ripple);
      foam+=smoothstep(338.,401.,x+4.*ripple)*(1.-smoothstep(404.,411.,x))*(.7+.1*ripple);
      foam+=wall*(.62+.13*threads+.09*sin(travel+14.*u));
      foam+=.38*smoothstep(401.,431.,x)*(1.-smoothstep(431.,452.,x))*(1.+.2*ripple);
      vec3 pool=mix(vec3(.017,.29,.37),vec3(.07,.62,.61),abs(u)*.7+.075*ripple);
      pool=mix(pool,vec3(.031,.324,.43),1.-smoothstep(-354.,-205.,x));
      diffuseColor.rgb=mix(pool,vec3(.87,.985,1.),clamp(foam,0.,1.));
      diffuseColor.a=min(1.,.89+.13*foam);
    `);
  };
  const sheet=new THREE.Mesh(geo,mat);
  sheet.name=RAINBOW_FALL.name;
  addWaterSurface(scene,sheet);

  // 撞击区的水珠作抛体运动，细雾随上升扩散、淡出。
  const rng=mulberry32(611),seeds=[],origin=rainbowFlow(404);
  for(let i=0;i<680;i++) seeds.push(rng(),rng(),rng());
  const cloud=new THREE.BufferGeometry();
  cloud.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
  cloud.boundingSphere=new THREE.Sphere(new THREE.Vector3(),105);
  const spray=new IslandPoints(cloud,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{uTime:clock},
    vertexShader:`
      uniform float uTime;
      varying float opacity;
      void main(){
        float mist=step(.62,position.z);
        float t=fract(position.x+uTime*(.85-.58*mist));
        float lift=mix(42.*t*(1.-t),t*26.,mist);
        vec3 p=vec3(-t*(9.+position.z*26.),lift,(position.y-.5)*122.+sin(position.x*60.)*t*9.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((750.+mist*9200.*(.35+t))/max(1.,-eye.z),1.,200.);
        opacity=(1.-t)*mix(.87,.095,mist);
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        float a=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.87,.97,1.,a*opacity);
        #include <encodings_fragment>
      }`
  }));
  spray.position.set(404,origin.level,origin.z);
  spray.renderOrder=-4;
  scene.add(spray);
}


function buildLakes(scene) {
  const uniforms = { uTime: { value: 0 } };
  buildRainbowFalls(scene,uniforms.uTime);
  buildTerraceWater(scene,uniforms.uTime);
  const mat = new THREE.MeshLambertMaterial({ color: 0x319baf, transparent: true, opacity: 0.88 });
  if(THREE.TSL) mat.lakeTime=uniforms.uTime;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWhirl={value:new THREE.Vector3(WHIRL.x,WHIRL.z,WHIRL.r)};
    shader.vertexShader = 'uniform float uTime;\nvarying vec2 vWPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWPos = vec2(wp.x, wp.z);`);
    // 湖面只有细碎的波光，没有海浪。波光先做一次域扭曲，否则几组正弦叠出来是规则的点阵（远看像马赛克）
    shader.fragmentShader = 'uniform float uTime;\nvarying vec2 vWPos;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float near = 1.0 - smoothstep(300.0, 1400.0, length(vViewPosition));
      vec2 drain=vWPos.y<260.?vec2(-.43,.9):vec2(.81,.58);
      vec2 q = (vWPos-drain*1.7*uTime)*.05;
      q += 0.7 * vec2(sin(q.y * 1.9 + uTime * 0.31), cos(q.x * 1.6 - uTime * 0.27));
      float detail = (sin(q.x * 3.1 + uTime * .23) + sin(q.y * 2.7 - uTime * .15)
                    + sin((q.x + q.y) * 2.3 + uTime * 1.1) + sin((q.x - q.y) * 1.9 - uTime * 0.9)) * 0.25 * near;
      diffuseColor.rgb *= 0.97 + detail * 0.14;
      diffuseColor.rgb += vec3(0.88, 0.95, 1.0) * smoothstep(0.5, 0.95, detail) * 0.07;
      vec2 delta=vWPos-uWhirl.xy;
      float radius=length(delta);
      if(radius<uWhirl.z) {
        float edge=1.-smoothstep(.46,1.,radius/uWhirl.z);
        float theta=atan(delta.x,delta.y+.0001);
        float winding=log(1.+radius*.043);
        float phase=theta-3.9*winding-.32*uTime;
        float chop=sin(7.*theta-36.*winding-2.9*uTime)+.6*sin(radius*.56+theta*4.+uTime*2.);
        float arms=cos(5.*phase+.49*chop+.7*detail);
        float streak=cos(13.*phase-7.*winding+.85*chop-1.1*uTime);
        float lace=smoothstep(.56,.99,arms+.19*streak)*(.56+.35*chop+.36*detail)
                  +.32*smoothstep(.78,1.,streak);
        float throat=smoothstep(4.,39.,radius+.9*chop);
        vec3 pool=mix(vec3(.003,.025,.065),vec3(.012,.24,.32),throat);
        pool+=vec3(.012,.082,.09)*(arms+.4*streak)*throat;
        diffuseColor.rgb=mix(diffuseColor.rgb,pool,.92*edge);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.98,1.),edge*throat*clamp(lace,0.,.94));
        diffuseColor.a=mix(diffuseColor.a,.98,edge);
      }`);
    shader.fragmentShader='uniform vec3 uWhirl;\n'+shader.fragmentShader;
    surfaceLight(shader,'0.076');
  };
  const current=buildQingxi(scene,uniforms.uTime);
  const wulingCurrent=buildWulingStream(scene,uniforms.uTime);
  const mist=buildWulingMist(scene,uniforms.uTime);
  buildWulingShore(scene);
  for (const l of LAKES) {
    const N = 384, pos = [l.x, l.level, l.z], idx = [];
    // 只在镜湖中心加密，湖面与船体浮力使用同一漏斗剖面。
    const rings=l===LAKES[0] ? 36 : 0;
    if(rings) pos[1]-=whirlDrop(0);
    for(let j=1;j<=rings;j++) {
      const r=WHIRL.r*j/rings;
      for(let i=0;i<N;i++) {
        const a=i*2*Math.PI/N;
        pos.push(l.x+r*Math.sin(a),l.level-whirlDrop(r),l.z+r*Math.cos(a));
      }
    }
    const EDGE = LAKE_HOLD;      // 湖面铺到这里为止，正好与河面水带的起点重合
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2*Math.PI, sx = Math.sin(a), sz = Math.cos(a);
      // 从湖心向外找岸线：地面高于水面就停；出了湖面范围也停（河道那一段由河面水带接手）
      let r = 4;
      // 天池出口绕过石岬，射线会先穿岸再入水，让地形裁掉岬角下的湖面。
      while (lakeDist(l, l.x + sx * r, l.z + sz * r) < EDGE &&
        (l===SOURCE_LAKE || getHeight(l.x + sx * r, l.z + sz * r) < l.level + 0.3)) r += 1;
      pos.push(l.x + sx * r, l.level, l.z + sz * r);
      idx.push(0, 1 + i, 1 + ((i + 1) % N));   // 逆时针（从上方看），法线朝上
      for(let j=0;j<rings;j++) {
        const u=1+j*N+i,v=1+j*N+(i+1)%N;
        idx.push(u,u+N,v+N,u,v+N,v);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    addWaterSurface(scene,m);
  }
  // 方环覆盖实际开挖的河道，陆地自然裁出两岸。
  const canal=new GeoBuilder().at(SITE.japan.x,MOAT.level,SITE.japan.z);
  for(let side=0;side<4;side++) {
    canal.ry=side*Math.PI/2;
    const a=MOAT.inner-3, b=MOAT.outer;
    panel(canal,[-a,0,a],[-b,0,b],[b,0,b],[a,0,a],P.water);
  }
  const moat=canal.mesh(moatWater(scene,uniforms.uTime),false);
  moat.name='天守阁 · 护城河';
  addWaterSurface(scene,moat);
  return { update(t) { uniforms.uTime.value = t; current(t); wulingCurrent(t); mist(t); } };
}

// ---------- 河流水面：沿河道铺一条略宽于河床的水带 ----------
// 河面水带只铺在河道上：采样点落进湖里的那一段不铺（湖面自己铺，两层水面同高会互相闪烁），
// 所以水带按「湖 → 河 → 湖 → 河 → 海」断成几条。每条水带两端各补几个点伸进湖面/海面，
// 上游延续湖面标高，下游隐入水下。
function riverStripPoints() {
  const runs = [];
  let cur = null;
  // 河道已有水但岸堤会挡住湖面扇形。水带伸进真实湖岸以内才交给湖面。
  const visible=p=>p && !LAKES.some(l=>lakeDist(l,p.x,p.z)<.94);
  for (let i = 0; i < RIVER.length; i++) {
    const p = RIVER[i], a = RIVER[i - 1], b = RIVER[i + 1];
    if (!visible(p)) { cur = null; continue; }                       // 湖里的采样点：河面水带在这里断开
    const starts = !visible(a) || a.seg !== p.seg;            // 刚从湖里流出来（或新河段）
    const ends = !visible(b) || b.seg !== p.seg;              // 马上流进湖里（或河段结束）
    if (starts) {
      cur = [];
      runs.push(cur);
      if (a) {
        // 从湖面进入河道，延伸覆盖岸线，保持湖面标高
        const dx = p.x - a.x, dz = p.z - a.z, len = Math.hypot(dx, dz) || 1;
        for (let k = 5; k >= 1; k--) cur.push({ x: p.x - (dx / len) * k * 7, z: p.z - (dz / len) * k * 7, s: p.s, hw: p.hw + 6 });
      }
    }
    cur.push({ x: p.x, z: p.z, s: p.s, hw: p.hw + 6 });
    if (ends) {
      // 从河道流入湖面/海面：向下游补几个点，让水面沉到水下（河段末尾没有下一个采样点时沿用上游方向）
      const q = b || p, o = b ? p : (a || p);
      const dx = q.x - o.x, dz = q.z - o.z, len = Math.hypot(dx, dz) || 1;
      for (let k = 1; k <= 6; k++) cur.push({ x: p.x + (dx / len) * k * 8, z: p.z + (dz / len) * k * 8, s: lerp(p.s, p.s - 4.2, k / 6.5), hw: p.hw + 6 });
    }
  }
  // 青溪按东西坐标取横截面，首段与原水湾边界齐平，入海后下沉。
  const creek=[];
  for(let x=QINGXI.start;x<=QINGXI.mouth;x+=8) {
    const p=creekSection(x);
    creek.push({...p,hw:p.hw+9,s:p.s-3*smoothstep(4600,QINGXI.mouth,x)});
  }
  runs.push(creek);
  // 每条水带内部算切线（跨水带的邻居不算，否则断点处的河面会扭一下）
  const pts = [];
  runs.forEach((r, run) => {
    for (let i = 0; i < r.length; i++) {
      const a = r[Math.max(i - 1, 0)], b = r[Math.min(i + 1, r.length - 1)];
      const tx = b.x - a.x, tz = b.z - a.z, len = Math.hypot(tx, tz) || 1;
      pts.push({ x: r[i].x, z: r[i].z, s: r[i].s, hw: r[i].hw, run, qingxi:r===creek, tx: r===creek?1:tx/len, tz:r===creek?0:tz/len });
    }
  });
  return pts;
}

// 河道距离场贴图：R 通道是到河面的距离（255 = 很远），G 通道是到河面水带边缘的带符号距离（0.5 正好落在水带边缘上）。
// 河面水带盖住的地方海面不画（否则两层水面互相闪烁、海浪还会从河面里冒出来），河道附近的海浪也压低（否则浪花会漫过河岸）
function buildRiverField(pts) {
  const C = 4, MARGIN = 200;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x - p.hw); x1 = Math.max(x1, p.x + p.hw); z0 = Math.min(z0, p.z - p.hw); z1 = Math.max(z1, p.z + p.hw); }
  x0 -= MARGIN; x1 += MARGIN; z0 -= MARGIN; z1 += MARGIN;
  const W = Math.ceil((x1 - x0) / C), Hh = Math.ceil((z1 - z0) / C);
  const data = new Uint8Array(W * Hh * 4);
  // 从采样点向外写入局部距离，避免扩大后的整张贴图逐像素遍历全部河段。
  for (let i=0; i<data.length; i+=4) data[i]=255;
  for (const p of pts) {
    const cx = (p.x-x0)/C-0.5, cz = (p.z-z0)/C-0.5, radius = 180/C;
    for (let iz=Math.ceil(cz-radius); iz<=cz+radius; iz++) {
      const dz = (iz-cz)*C;
      for (let ix=Math.ceil(cx-radius); ix<=cx+radius; ix++) {
        const dx = (ix-cx)*C, i = (iz*W+ix)*4;
        const d2 = dx*dx+dz*dz;
        if (d2<data[i]*data[i]) data[i]=Math.round(Math.sqrt(d2));
      }
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (a.run !== b.run) continue;                        // 不同水带之间不相连
    if (a.s < 0.9 || b.s < 0.9) continue;              // 贴近海平面的那几段由海面接手，不挖掉海面（否则河口会留一条硬边）
    const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1, len = Math.sqrt(len2);
    const ix0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - 60*WORLD_SCALE - x0) / C)), ix1 = Math.min(W - 1, Math.ceil((Math.max(a.x, b.x) + 60*WORLD_SCALE - x0) / C));
    const iz0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - 60*WORLD_SCALE - z0) / C)), iz1 = Math.min(Hh - 1, Math.ceil((Math.max(a.z, b.z) + 60*WORLD_SCALE - z0) / C));
    for (let iz = iz0; iz <= iz1; iz++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const i = (iz * W + ix) * 4;
        if (data[i] > 50) continue;
        const wx = x0 + (ix + 0.5) * C, wz = z0 + (iz + 0.5) * C;
        const u = ((wx - a.x) * dx + (wz - a.z) * dz) / len2, lat = Math.abs((wx - a.x) * dz - (wz - a.z) * dx) / len;
        // 到这一段水带的带符号距离：段内看横向距离，段外看端头的直边（河口的边缘才是一条直线，而不是圆头）
        const sd = u >= 0 && u <= 1 ? lat - lerp(a.hw, b.hw, u) : Math.hypot((u < 0 ? -u : u - 1) * len, Math.max(0, lat - (u < 0 ? a.hw : b.hw)));
        const g = Math.round(clamp((16 - sd) / 32, 0, 1) * 255);
        if (g > data[i + 1]) data[i + 1] = g;
      }
    }
  }
  const tex = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, box: new THREE.Vector4(x0, z0, 1 / (W * C), 1 / (Hh * C)) };
}

// 两个湖的进、出水口由湖心流线连接。给表层泡沫统一的行程时间，过湖减速，陡坡加速。
function buildCurrent(scene) {
  const route=[];
  for(const p of RIVER) {
    const prev=route.at(-1);
    if(prev && prev.seg!==p.seg) {
      const l=LAKES[prev.seg];
      route.push({x:l.x,z:l.z,s:l.level,seg:p.seg,hw:l.r*.25});
    }
    route.push(p);
  }
  let duration=0;
  const times=[0];
  const inverseLength=new Float64Array(route.length);
  for(let i=1;i<route.length;i++) {
    const a=route[i-1],p=route[i],len=Math.hypot(a.x-p.x,a.z-p.z);
    inverseLength[i]=1/len;
    duration+=len/(1.74+11*Math.sqrt(Math.max(0,a.s-p.s)/len));
    times.push(duration);
  }
  const n=1460,geo=new THREE.BufferGeometry(),rng=mulberry32(320);
  const pos=new THREE.BufferAttribute(new Float32Array(n*6),3);
  const offsets=Array.from({length:n},()=>[rng()*duration,(rng()-.5)*1.37,.21+rng()*.71]);
  geo.setAttribute('position',pos);
  const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({
    color:0xc3f9ff,transparent:true,opacity:.47,depthWrite:false}));
  lines.name='河湖相连 · 漂沫';lines.frustumCulled=false;lines.renderOrder=3;
  scene.add(lines);
  const tip=new THREE.Vector3(),tail=new THREE.Vector3();
  function at(sec,lateral,out) {
    let i=1,last=times.length-1;
    while(i<last) {
      const m=(i+last)>>1;
      if(times[m]<sec) i=m+1; else last=m;
    }
    const p=route[i-1],q=route[i],f=(sec-times[i-1])/(times[i]-times[i-1]);
    const dx=q.x-p.x,dz=q.z-p.z;
    const w=(lateral*lerp(p.hw,q.hw,f)+.62*Math.sin(.87*sec+17*lateral))*inverseLength[i];
    const x=lerp(p.x,q.x,f)+w*dz,z=lerp(p.z,q.z,f)-w*dx;
    const r2=(x-WHIRL.x)**2+(z-WHIRL.z)**2;
    const drop=r2<WHIRL.r*WHIRL.r?whirlDrop(Math.sqrt(r2)):0;
    return out.set(x,lerp(p.s,q.s,f)+.089-drop,z);
  }
  return t=>{
    let count=0;
    for(const [phase,offset,len] of offsets) {
      const u=(t+phase)%duration;
      if(u+len>=duration) continue;
      const a=at(u,offset,tip),p=at(u+len,offset,tail);
      if(a.y<.68 || a.distanceToSquared(p)>36) continue;
      pos.setXYZ(count++,a.x,a.y,a.z);pos.setXYZ(count++,p.x,p.y,p.z);
    }
    geo.setDrawRange(0,count);pos.needsUpdate=true;
  };
}

function buildRiver(scene) {
  const updateCurrent=buildCurrent(scene);
  const pts = riverStripPoints();
  const pos = [], flow = [], side = [], idx = [];
  const ACROSS = 5;                       // 横截面上的顶点数（用来区分河心与岸边）
  let prev = -1, dist = 0, prevRun = -1;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const tx = p.tx, tz = p.tz;
    if (p.run !== prevRun) { prev = -1; dist = 0; prevRun = p.run; }   // 换水带：水带断开，水纹相位重新开始
    else {
      const q=pts[i-1], length=Math.hypot(p.x-q.x,p.z-q.z);
      // 累加每段的通过时间，陡坡流速更快；用全程一致的时间差避免水纹在弯道断开。
      const speed=1.9+9*Math.sqrt(Math.max(0,q.s-p.s)/Math.max(0.01,length));
      dist+=p.qingxi?(p.x-q.x):3.6*length/speed;
    }
    const base = pos.length / 3;
    for (let k = 0; k < ACROSS; k++) {
      const t = -1 + (2 * k) / (ACROSS - 1);
      pos.push(p.x + tz * p.hw * t, p.s, p.z - tx * p.hw * t);
      flow.push(dist); side.push(t);
    }
    if (prev >= 0) {
      for (let k = 0; k < ACROSS - 1; k++) idx.push(prev + k, prev + k + 1, base + k, prev + k + 1, base + k + 1, base + k);
    }
    prev = base;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const uniforms = { uTime: { value: 0 } };
  const mat=riverMaterial(uniforms.uTime);
  mat.polygonOffset=true; mat.polygonOffsetUnits=2; mat.polygonOffsetFactor=1;
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  addWaterSurface(scene,mesh);
  const updateIce=buildFloes(scene,true);
  return {mesh,update(t) {uniforms.uTime.value=t;updateCurrent(t);updateIce(t);} };
}

// 所有河面共用青溪的底色、流线、泡沫与反射，仅按河道选择坐标和洞口遮光。
function riverMaterial(clock,{source=false,streamLength=0,moatPath=null}={}) {
  const mat=new THREE.MeshLambertMaterial({color:0x259689,transparent:true,opacity:.9,side:THREE.DoubleSide});
  if(THREE.TSL) mat.riverField={clock,source,streamLength,moatPath};
  mat.customProgramCacheKey=()=>moatPath?'moat':streamLength?'wuling'+streamLength:source?'qingxi':'river';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uTime=clock;
    let coords='vec2 riverCoord=vec2(vSide,vFlow-uTime*3.6);';
    if(moatPath){
      shader.uniforms.moatOrigin={value:new THREE.Vector2(SITE.japan.x,SITE.japan.z)};
      shader.uniforms.moatPath=moatPath;
      shader.fragmentShader='uniform vec2 moatOrigin; uniform vec3 moatPath;\n'+shader.fragmentShader;
      coords=`
      vec2 localWater=vWater.xz-moatOrigin;
      vec2 quadrant=abs(localWater);
      float core=moatPath.x;
      vec2 bend=max(quadrant-core,vec2(0.));
      float arc=atan(bend.y,max(.00001,bend.x));
      float run=min(quadrant.y,core)+arc*moatPath.y+core-min(quadrant.x,core);
      if(localWater.x<0.) run=.5*moatPath.z-run;
      if(localWater.y<0.) run=moatPath.z-run;
      float across=length(bend)-moatPath.y;
      vec2 moatWaves=vec2(across/52.,run-${MOAT_SPEED}*uTime);
      vec2 riverCoord=moatWaves;`;
    }else{
      const fields='varying float vFlow,vSide;\n';
      shader.fragmentShader=fields+shader.fragmentShader;
      shader.vertexShader=fields+'uniform float uTime; attribute float aFlow,aSide;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          vFlow=aFlow; vSide=aSide;
          float phase=aFlow-3.6*uTime;
          transformed.y+=(.043*sin(phase*.83+aSide*7.)+.023*sin(phase*1.47-aSide*17.))
            *smoothstep(0.,16.,abs(aFlow))${source?'':'*smoothstep(0.,3.2,position.y)'};`);
    }
    if(streamLength){
      shader.vertexShader='attribute float aDepth; varying float vDepth;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDepth=aDepth;');
      shader.fragmentShader='varying float vDepth;\n'+shader.fragmentShader;
    }
    // 顺流而下的水纹、细碎波光与岸边浪花；靠近海平面时颜色与透明度向海面靠拢，河口才没有硬边
    shader.fragmentShader = `
      float flowHash(vec2 p) {
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float waterNoise(vec2 p) {
        vec2 a=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(flowHash(a),flowHash(a+vec2(1.,0.)),t.x),
                   mix(flowHash(a+vec2(0.,1.)),flowHash(a+1.),t.x),t.y);
      }
    `+'uniform float uTime;\n'+
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        ${coords}
        float vWy=vWater.y;
        float travel=riverCoord.y;
        vec2 current=vec2(riverCoord.x*40.,travel);
        float eddy=waterNoise(current*vec2(.16,.034));
        current.x+=2.6*eddy+.61*sin(current.y*.25+riverCoord.x*9.);
        float froth=waterNoise(current*vec2(1.65,.18))*.68
                   +waterNoise(current*vec2(3.81,.46))*.32;
        float streak=smoothstep(.71,.97,froth)*smoothstep(.18,.69,eddy);
        float ripple=waterNoise(current*vec2(.51,.65));
        float bank = smoothstep(0.6, 0.95, abs(riverCoord.x));
        float thread=waterNoise(current*vec2(.54,.085));
        streak+=.52*smoothstep(.56,.88,thread)*smoothstep(.35,.85,eddy);
        diffuseColor.rgb*=.81+.34*thread;
        bank*=.45;
        float seaMix = 1.0 - smoothstep(0.0, 3.2, vWy);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.97, 1.0), (streak * 0.55 + bank * (0.15+0.21*ripple)) * (1.0 - seaMix));
        diffuseColor.rgb *= 0.82 + ripple * 0.28 * (1.0 - seaMix);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.010, 0.202, 0.352), seaMix);   // 海面的线性色
        diffuseColor.a *= smoothstep(0.0, 0.89, vWy);   // 贴近海平面时整条淡出，河口完全交给海面`);
    surfaceLight(shader,'0.158',true,!!streamLength);
    if(source || streamLength) shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
      outgoingLight *= mix(vec3(.018,.053,.065),vec3(1.),
        ${streamLength?`smoothstep(22.,59.,min(-vFlow,vFlow+${streamLength.toFixed(3)}))`:
          `smoothstep(6.,51.,vFlow+${qingxiPath.length.toFixed(3)})`});
      #include <output_fragment>`);
  };
  return mat;
}

// ---------- 天空、昼夜、星空与灯光 ----------
const HORIZON = col(0xfbeedd);
const SUN_DIR = new THREE.Vector3(0.55, 0.72, 0.42).normalize();
const DAY_SECONDS = 600;   // 游戏里的 24 小时 = 现实 10 分钟
const SKY_DAY = { top: col(0x3d8ee0), mid: col(0x9fd2f6), hor: col(0xfbeedd) };
const SKY_DUSK = { top: col(0x2b3f7a), mid: col(0xe8825a), hor: col(0xffc27a) };
const SKY_NIGHT = { top: col(0x040818), mid: col(0x0b1638), hor: col(0x18264d) };
const HEMI_DAY = { sky: col(0xe2f2ff), gnd: col(0xbfa67e) }, HEMI_NIGHT = { sky: col(0x6f86c8), gnd: col(0x2a3048) };
const SUN_HIGH = col(0xfff0d2), SUN_LOW = col(0xff9a5a), MOON_LIGHT = col(0xa9c4ff);

function buildSky(scene) {
  const rng = mulberry32(777);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: col(0x3d8ee0) }, mid: { value: col(0x9fd2f6) }, horizon: { value: HORIZON },
      cirrusMap:SAND.noise, cirrusTime:WIND.time, cirrusLight:{value:1},
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color(0, 0, 0) },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D cirrusMap; uniform float cirrusTime,cirrusLight;
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 glow; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        c = mix(c, top, smoothstep(0.16, 0.85, h));
        // 高空薄云，低角度渐隐以保持天际线与远雾连续。
        vec2 uv=d.xz/max(.06,h+.09)*vec2(.058,.135)-cirrusTime*vec2(.0016,.0007);
        vec3 veil=texture2D(cirrusMap,uv).rgb;
        float wisps=texture2D(cirrusMap,uv*3.42+veil.gb*.16).g;
        float density=smoothstep(.45,.76,veil.g*.57+veil.b*.19+wisps*.24);
        c=mix(c,horizon*.8+mid*.23,density*smoothstep(.035,.21,h)*cirrusLight*.64);
        c += glow * pow(max(dot(d, sunDir), 0.0), 6.0) * (1.0 - h * 0.7);   // 日出日落时太阳周围的暖色光晕
        gl_FragColor = vec4(c, 1.0);
        #include <encodings_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  // 太阳光晕
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,252,235,1)'); grad.addColorStop(0.18, 'rgba(255,244,200,0.95)');
  grad.addColorStop(0.45, 'rgba(255,226,160,0.35)'); grad.addColorStop(1, 'rgba(255,220,150,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv); useSRGB(tex);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false }));
  sun.scale.setScalar(4200); sun.renderOrder = -9;
  scene.add(sun);

  // 月亮（带环形山与淡淡的光晕）
  const mc = document.createElement('canvas'); mc.width = mc.height = 128;
  const mg = mc.getContext('2d'), mglow = mg.createRadialGradient(64, 64, 28, 64, 64, 64);
  mglow.addColorStop(0, 'rgba(210,225,255,0.5)'); mglow.addColorStop(1, 'rgba(210,225,255,0)');
  mg.fillStyle = mglow; mg.fillRect(0, 0, 128, 128);
  mg.fillStyle = '#f4f6ff'; mg.beginPath(); mg.arc(64, 64, 29, 0, 6.283); mg.fill();
  mg.fillStyle = 'rgba(188,198,224,0.75)';
  for (const [cx, cy, r] of [[54, 56, 7], [72, 70, 9], [66, 50, 4], [52, 74, 5], [78, 56, 4]]) { mg.beginPath(); mg.arc(cx, cy, r, 0, 6.283); mg.fill(); }
  const mtex = new THREE.CanvasTexture(mc); useSRGB(mtex);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mtex, fog: false, depthWrite: false }));
  moon.scale.setScalar(2600); moon.renderOrder = -9;
  scene.add(moon);

  // 星空、银河与流星（只在夜里显现，随时间缓缓转动）
  const night = new THREE.Group(), spin = new THREE.Group();
  night.rotation.z = 0.42; night.add(spin); scene.add(night);
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `attribute float aSize; attribute float aPhase; attribute vec3 aColor; uniform float uTime; uniform float uOpacity;
      varying vec3 vColor; varying float vA;
      void main(){
        vColor = aColor;
        vA = uOpacity * (0.62 + 0.38 * sin(uTime * 2.2 + aPhase));          // 闪烁
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (1.0 + 0.28 * sin(uTime * 3.3 + aPhase * 1.7));
      }`,
    fragmentShader: `varying vec3 vColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, d) * vA);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  function starCloud(count, place, s0, s1, tint) {
    const pos = new Float32Array(count * 3), sz = new Float32Array(count), ph = new Float32Array(count), cl = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const p = place(), R = 15000;
      pos[i * 3] = p.x * R; pos[i * 3 + 1] = p.y * R; pos[i * 3 + 2] = p.z * R;
      sz[i] = s0 + rng() * (s1 - s0);
      ph[i] = rng() * 6.283;
      const c = tint();
      cl[i * 3] = c[0]; cl[i * 3 + 1] = c[1]; cl[i * 3 + 2] = c[2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(cl, 3));
    const pts = new IslandPoints(g, starMat);
    pts.frustumCulled = false; pts.renderOrder = -8;
    spin.add(pts);
  }
  const _v = new THREE.Vector3();
  starCloud(2400, () => {                                    // 满天星
    const u = rng() * 2 - 1, a = rng() * 6.283, s = Math.sqrt(1 - u * u);
    return _v.set(s * Math.cos(a), u, s * Math.sin(a));
  }, 1.6, 4.2, () => { const k = 0.55 + rng() * 0.45; return [k, k * (0.92 + rng() * 0.08), k * (0.85 + rng() * 0.25)]; });
  // 银河：沿着一条倾斜的大圆密集分布的暗星 + 淡淡的星云团
  const mwN = new THREE.Vector3(0.35, 0.45, 0.82).normalize();
  const mwU = new THREE.Vector3(1, 0, 0).cross(mwN).normalize(), mwV = new THREE.Vector3().crossVectors(mwN, mwU);
  starCloud(7000, () => {
    const a = rng() * 6.283, off = (rng() + rng() + rng() - 1.5) * 0.17;
    return _v.copy(mwU).multiplyScalar(Math.cos(a)).addScaledVector(mwV, Math.sin(a)).addScaledVector(mwN, off).normalize();
  }, 1.0, 2.8, () => { const k = 0.24 + rng() * 0.34; return [k * (0.85 + rng() * 0.3), k * 0.9, k * (1.0 + rng() * 0.4)]; });
  starCloud(110, () => {
    const a = rng() * 6.283, off = (rng() + rng() - 1) * 0.16;
    return _v.copy(mwU).multiplyScalar(Math.cos(a)).addScaledVector(mwV, Math.sin(a)).addScaledVector(mwN, off).normalize();
  }, 90, 230, () => { const k = 0.03 + rng() * 0.045, t = rng(); return t < 0.4 ? [k * 0.7, k * 0.8, k * 1.5] : t < 0.75 ? [k * 1.4, k * 0.8, k * 1.5] : [k * 0.8, k * 1.3, k * 1.2]; });

  // 流星：头部亮、尾部渐隐的光条
  const meteors = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.BoxGeometry(1, 1, 1), cols = [], p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getZ(k) > 0 ? 1 : 0; cols.push(t, t, t); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = -7;
    scene.add(m);
    meteors.push({ mesh: m, life: 0, max: 1, head: new THREE.Vector3(), dir: new THREE.Vector3(), len: 600, w: 8, speed: 9000 });
  }
  let meteorTimer = 3;

  const hemi = new THREE.HemisphereLight(0xe2f2ff, 0xbfa67e, 0.52);
  const light = new THREE.DirectionalLight(0xfff0d2, 0.62);
  const shadowRight=new THREE.Vector3(),shadowUp=new THREE.Vector3();
  const shadowDelta=new THREE.Vector3();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  const sc = light.shadow.camera;
  sc.left = -320; sc.right = 320; sc.top = 320; sc.bottom = -320; sc.near = 10; sc.far = 1700;
  light.shadow.bias = -0.00018; light.shadow.normalBias = 0.29;
  scene.add(hemi, light, light.target);

  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), tmp = new THREE.Color(), tmp2 = new THREE.Color();
  const api = {
    night: 0,          // 0 白天 → 1 深夜
    phase: '白天',
    update(camera, focus, clockH, dt = 0.016, t = 0) {
      const th = ((clockH - 6) / 24) * Math.PI * 2;                 // 6 点日出、12 点正午、18 点日落
      sunDir.set(Math.cos(th), Math.sin(th) * 0.92, Math.sin(th) * 0.38 + 0.14).normalize();
      moonDir.copy(sunDir).negate();
      const sh = sunDir.y;
      const day = smoothstep(-0.14, 0.22, sh), dusk = 1 - smoothstep(0.0, 0.3, Math.abs(sh));
      api.night = 1 - day;
      api.phase = day > 0.85 ? '白天' : day < 0.15 ? '夜晚' : (clockH < 12 ? '日出' : '日落');
      // 天色：白天 → 夜晚，再叠加日出日落的暖色
      const u = skyMat.uniforms;
      u.top.value.copy(SKY_NIGHT.top).lerp(SKY_DAY.top, day).lerp(SKY_DUSK.top, dusk * 0.7);
      u.mid.value.copy(SKY_NIGHT.mid).lerp(SKY_DAY.mid, day).lerp(SKY_DUSK.mid, dusk * 0.8);
      u.horizon.value.copy(SKY_NIGHT.hor).lerp(SKY_DAY.hor, day).lerp(SKY_DUSK.hor, dusk * 0.85);
      u.sunDir.value.copy(sh > -0.2 ? sunDir : moonDir);
      waterLight.value.copy(u.sunDir.value);
      u.glow.value.setRGB(1.0, 0.45, 0.18).multiplyScalar(dusk * 0.55);
      const wet=WIND.rain.value;
      const gray=tmp.setRGB(0.31,0.39,0.46).multiplyScalar(0.1+day*0.9);
      gray.multiplyScalar(1-.58*WIND.sea);
      u.mid.value.lerp(gray,wet*0.94);
      u.top.value.lerp(gray,wet*0.86);
      u.horizon.value.lerp(gray,wet);
      const altitude=smoothstep(100,850,camera.position.y);
      scene.fog.near=lerp(140+560*altitude,75,wet);
      scene.fog.far=lerp(5100+1400*altitude-900*dusk,1250,wet)-610*WIND.sea;
      scene.fog.color.copy(u.horizon.value);
      applySandFog(scene.fog,day);
      const haze=SAND.haze;
      u.horizon.value.copy(scene.fog.color);
      u.mid.value.lerp(SAND.color,haze*0.98);
      u.top.value.lerp(SAND.color,haze*0.82);
      u.glow.value.multiplyScalar(1-haze);
      waterSky.value.copy(u.mid.value);
      poolTop.value.copy(u.top.value);
      poolHorizon.value.copy(u.horizon.value);
      scene.background.copy(u.horizon.value);
      sky.position.copy(camera.position);

      // 太阳与月亮
      sun.position.copy(camera.position).addScaledVector(sunDir, 16000);
      sun.material.opacity = smoothstep(-0.14, 0.02, sh);
      sun.material.color.copy(SUN_LOW).lerp(tmp.setRGB(1, 1, 1), smoothstep(0.0, 0.4, sh));
      moon.position.copy(camera.position).addScaledVector(moonDir, 16000);
      moon.material.opacity = smoothstep(-0.14, 0.02, -sh);

      const clarity=(1-wet)*(1-haze);
      u.cirrusLight.value=clarity*(.12+.88*day);
      sun.material.opacity*=clarity; moon.material.opacity*=clarity;
      // 星空
      starMat.uniforms.uTime.value = t;
      starMat.uniforms.uOpacity.value = clarity*smoothstep(0.55, 1.0, api.night);   // 天色够暗才看得见星星
      night.position.copy(camera.position);
      spin.rotation.y = -th;
      night.visible = api.night > 0.01;

      // 流星：夜里每隔几秒划过一颗
      meteorTimer -= dt;
      if (api.night > 0.5 && meteorTimer <= 0) {
        meteorTimer = 2.5 + rng() * 5;
        const m = meteors.find((x) => x.life <= 0);
        if (m) {
          const az = rng() * 6.283, el = 0.3 + rng() * 0.75, a2 = rng() * 6.283;
          m.head.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(11000).add(camera.position);
          const out = m.head.clone().sub(camera.position).normalize();          // 从镜头指向流星起点
          m.dir.set(Math.sin(a2), 0, Math.cos(a2)).addScaledVector(out, -0.75).normalize();   // 斜着划向地面
          m.max = m.life = 0.8 + rng() * 0.7;
          m.len = 500 + rng() * 700; m.w = 7 + rng() * 6; m.speed = 7000 + rng() * 5000;
        }
      }
      for (const m of meteors) {
        if (m.life <= 0) { m.mesh.visible = false; continue; }
        m.life -= dt;
        m.head.addScaledVector(m.dir, m.speed * dt);
        const k = m.life / m.max;
        m.mesh.visible = true;
        m.mesh.position.copy(m.head).addScaledVector(m.dir, -m.len / 2);
        m.mesh.lookAt(m.head);
        m.mesh.scale.set(m.w, m.w, m.len);
        m.mesh.material.opacity = Math.min(1, k * 2.5) * api.night;
      }

      // 主光：白天跟着太阳，夜里跟着月亮
      // 上一帧已对齐的光照中心作为局部原点，避免太阳转动时栅格绕全岛原点扫过地面。
      shadowDelta.subVectors(focus,light.target.position);
      light.target.position.copy(focus);
      if (sh > -0.06) {
        light.position.copy(focus).addScaledVector(sunDir, 850);
        light.color.copy(SUN_LOW).lerp(SUN_HIGH, smoothstep(0.0, 0.4, sh));
        light.intensity = 0.86 * smoothstep(-0.06, 0.16, sh);
      } else {
        light.position.copy(focus).addScaledVector(moonDir, 850);
        light.color.copy(MOON_LIGHT);
        light.intensity = 0.2 * smoothstep(0.0, 0.3, -sh);
      }
      light.intensity*=(1-wet*0.77)*(1-haze*0.53);
      // 在平行光的投影平面按阴影纹素对齐，减轻飞行时边缘游移。
      const dir=sh>-.06?sunDir:moonDir;
      shadowRight.crossVectors(sc.up,dir).normalize();
      shadowUp.crossVectors(dir,shadowRight).normalize();
      const texel=(sc.right-sc.left)/light.shadow.mapSize.x;
      for(const axis of [shadowRight,shadowUp]){
        const offset=shadowDelta.dot(axis);
        const shift=Math.round(offset/texel)*texel-offset;
        light.position.addScaledVector(axis,shift);
        light.target.position.addScaledVector(axis,shift);
      }
      hemi.intensity = lerp(0.2, 0.46+wet*.11, day);
      // 旧版光源在光照模型内乘 π，新版按物理单位提供辐照度。
      if(THREE.TSL){light.intensity*=Math.PI;hemi.intensity*=Math.PI;}
      hemi.color.copy(HEMI_NIGHT.sky).lerp(HEMI_DAY.sky, day);
      hemi.groundColor.copy(HEMI_NIGHT.gnd).lerp(HEMI_DAY.gnd, day);
      hemi.color.lerp(u.mid.value,.24*day);
      hemi.groundColor.lerp(u.horizon.value,.17*dusk+.12*wet);
    },
  };
  return api;
}

// ---------- 雪山上的自动降雪 ----------
function buildSnow(scene) {
  const rng = mulberry32(555);
  const px = [], pz = [], gy = [], sp = [], top = [], puffs = [];
  for (const m of MOUNTAINS) {
    if (m.h < 180) continue;                                  // 雪峰按高度生成降雪
    const cy = Math.max(m.h+94,500);                                      // 雪云云底高度（高于山顶）
    const n = (m.h > 250 ? 4600 : 2600)*WORLD_SCALE**2;
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.283, d = Math.sqrt(rng());         // 落点都在雪云的覆盖范围内
      const x = m.x + Math.cos(a) * d * m.rx * 0.8, z = m.z + Math.sin(a) * d * m.rz * 0.8;
      const h = getHeight(x, z);
      if (snowCover(x,z,h)<.05) continue;                                  // 只落在雪线附近及以上
      px.push(x); pz.push(z); gy.push(h); sp.push(7 + rng() * 12); top.push(Math.max(cy,h+20));
    }
    // 雪云：罩在雪山上空的一团云，雪从云底落下
    const np = Math.round((m.rx * m.rz) / 2000);
    for (let i = 0; i < np; i++) {
      const a = rng() * 6.283, d = Math.sqrt(rng()), r = 34 + rng() * 30;
      puffs.push({ x: m.x + Math.cos(a) * d * m.rx * 0.82, y: cy + 14 + rng() * 26 + (1 - d) * 16, z: m.z + Math.sin(a) * d * m.rz * 0.82, r, ph: rng() * 6.283 });
    }
  }
  const n = px.length;
  const pos = new Float32Array(n * 3);
  // 预存各雪花的相位，用和角公式避免每帧逐粒调用 sin/cos。
  const phase=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    phase[4*i]=Math.cos(i);phase[4*i+1]=Math.sin(i);
    phase[4*i+2]=Math.cos(i*1.3);phase[4*i+3]=Math.sin(i*1.3);
  }
  for (let i = 0; i < n; i++) { pos[i * 3] = px[i]; pos[i * 3 + 1] = lerp(gy[i], top[i] - 4, rng()); pos[i * 3 + 2] = pz[i]; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // 雪花用圆形柔边贴图，避免出现方块
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.55, 'rgba(255,255,255,0.85)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = grad; g2.fillRect(0, 0, 32, 32);
  const dot = new THREE.CanvasTexture(cv); useSRGB(dot);
  const pts = new IslandPoints(geo, new THREE.PointsMaterial({ color: 0xffffff, map: dot, size: 4.2, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  // 雪云
  const glowDay = col(0xa9b1bb), glowNight = col(0x2a3040);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xf4f6fa, flatShading: true, emissive: 0xa9b1bb });
  const cloud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cloudMat, puffs.length);
  cloud.frustumCulled = false;
  scene.add(cloud);
  const d = new THREE.Object3D();
  return {
    count: n,
    clouds: puffs.length,
    update(dt, t, night = 0) {
      pts.material.opacity = lerp(0.95, 0.55, night);          // 夜里雪花暗一些
      const sx=5*Math.sin(t*.7),cx=5*Math.cos(t*.7),sz=5*Math.sin(t*.5),cz=5*Math.cos(t*.5);
      const wind=WIND.vector.value;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        pos[k + 1] -= sp[i] * dt;
        pos[k] += (sx*phase[4*i]+cx*phase[4*i+1]+wind.x)*dt;
        pos[k + 2] += (cz*phase[4*i+2]-sz*phase[4*i+3]+wind.y)*dt;
        if (pos[k + 1] < gy[i]) { pos[k] = px[i]; pos[k + 1] = top[i] - rng() * 10; pos[k + 2] = pz[i]; }   // 落到地面后回到云底重新飘落
      }
      geo.attributes.position.needsUpdate = true;
      let j = 0;
      for (const p of puffs) {
        const br = 1 + Math.sin(t * 0.6 + p.ph) * 0.07;
        d.position.set(p.x + Math.sin(t * 0.3 + p.ph) * 4, p.y, p.z);
        d.scale.set(p.r * 1.35 * br, p.r * 0.72 * (2 - br), p.r * 1.25 * br);
        d.updateMatrix();
        cloud.setMatrixAt(j++, d.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
      cloudMat.emissive.copy(glowDay).lerp(glowNight, night);
    },
  };
}

// 同一风场驱动树冠、地表草叶、雨丝和滑翔。天气由模拟时间推进，暂停不计时。
const WIND = {
  gale:{value:0}, sea:0,
  vector:{value:new THREE.Vector2(2,0.8)}, time:{value:0}, rain:{value:0}
};

function buildWeather(scene, random=Math.random) {
  const count=2150, xyz=new Float32Array(count*6);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(xyz,3).setUsage(THREE.DynamicDrawUsage));
  const drops=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({
    color:0xcce4f4,transparent:true,depthWrite:false
  }));
  drops.frustumCulled=false;
  scene.add(drops);
  const rng=mulberry32(98712);
  for(let i=0;i<xyz.length;i+=6) {
    xyz[i]=rng()*84-42; xyz[i+1]=rng()*60-30; xyz[i+2]=rng()*84-42;
  }
  let remaining=0, target=0, backgroundRain=0;
  const last=new THREE.Vector3();
  const wrap=(n,w)=>n-w*Math.floor(n/w+0.5);
  return {
    update(dt,t,camera,climateDt=dt,climateTime=t,marine=null) {
      // 加速时一帧可能跨过多段天气，逐段推进降雨强度，雨滴仍按渲染帧移动。
      let wet=backgroundRain;
      while(climateDt>0) {
        if(remaining<=0) {
          target=random()<0.36 ? 0.62+random()*0.38 : 0;
          remaining=38+random()*50;
        }
        const span=Math.min(climateDt,remaining);
        wet=lerp(wet,target,1-Math.exp(-span*0.43));
        const rain=Math.max(wet,marine?.rain||0);
        const level=Math.min(1,rain*1.19);
        const rate=level>roadWater.value ? .32 : .055;
        roadWater.value=lerp(roadWater.value,level,1-Math.exp(-span*rate));
        remaining-=span;
        climateDt-=span;
      }
      backgroundRain=wet;
      WIND.sea=marine?.intensity||0;
      wet=Math.max(wet,marine?.rain||0);
      WIND.rain.value=wet;
      const angle=0.56+0.74*Math.sin(climateTime*0.062)+0.18*Math.sin(t*0.39);
      const speed=(2.6+wet*4.8)*(1+0.24*Math.sin(t*1.2)+0.16*Math.sin(t*0.54))
        +sandGust(climateTime,camera.position,wet);
      const wind=WIND.vector.value.set(Math.cos(angle)*speed,Math.sin(angle)*speed);
      if(marine) wind.add(marine.wind);
      WIND.time.value=t;
      drops.visible=wet>0.01;
      if(!drops.visible) return;
      drops.material.opacity=(0.44+0.31*WIND.sea)*wet;
      const p=camera.position;
      drops.position.copy(p);
      for(let i=0;i<xyz.length;i+=6) {
        const fall=24+i%13;
        xyz[i]=wrap(xyz[i]+wind.x*dt+last.x-p.x,84);
        xyz[i+1]=wrap(xyz[i+1]-fall*dt+last.y-p.y,60);
        xyz[i+2]=wrap(xyz[i+2]+wind.y*dt+last.z-p.z,84);
        xyz[i+3]=xyz[i]-wind.x*0.052;
        xyz[i+4]=xyz[i+1]+fall*0.052;
        xyz[i+5]=xyz[i+2]-wind.y*0.052;
      }
      last.copy(p);
      geometry.attributes.position.needsUpdate=true;
    }
  };
}

// 竹秆随阵风弯曲，叶片从叶柄到叶尖逐渐增大摆幅。阴影使用同一套变形。
// R 通道存放重叠叶片及中脉，G 通道存放纵向树皮。树冠摇动时纹理随局部坐标移动。
let leafBarkMap;
function shadePlants(shader,grass) {
  if(grass==='meadow'){
    // 局部 UV 横向从 -1 到 1，纵向沿叶身。只有近看才显现叶缘和中脉。
    const varying='varying vec2 meadowUV;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nmeadowUV=uv;');
    if(!shader.fragmentShader) return;
    shader.uniforms.meadowRain=WIND.rain;
    shader.fragmentShader=varying+'uniform float meadowRain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float leafT=meadowUV.y;
        float sunTip=smoothstep(.15,.97,leafT);
        float closeLeaf=1.-smoothstep(3.,14.,length(vViewPosition));
        float crossLeaf=abs(meadowUV.x);
        float vein=(1.-smoothstep(.025,.18,crossLeaf))*(1.-smoothstep(.74,.98,leafT));
        float rim=smoothstep(.74,.99,crossLeaf);
        diffuseColor.rgb*=mix(vec3(.22,.36,.31),vec3(1.16,1.14,.96),sunTip);
        diffuseColor.rgb*=1.+closeLeaf*(.21*vein+.25*rim+.095*meadowUV.x);
        diffuseColor.rgb*=1.-.11*meadowRain;`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        // 薄叶两面均有透光，越远越接近整片草坪的受光方向，压低闪烁。
        vec3 leafUp=viewMatrix[1].xyz;
        normal=normalize(leafUp+normal*(.35+.37*closeLeaf));`)
      .replace('#include <output_fragment>',`
        // 高光取自直射光，树影下、夜间都随光照衰减。
        #if NUM_DIR_LIGHTS > 0
          vec3 halfDir=normalize(vViewPosition)+directionalLights[0].direction;
          halfDir*=inversesqrt(max(.001,dot(halfDir,halfDir)));
          float glint=pow(max(0.,dot(normal,halfDir)),12.);
          outgoingLight+=reflectedLight.directDiffuse.g*vec3(.94,1.,.81)*closeLeaf*
            (.045*vein+.12*rim+(.16+.32*meadowRain)*glint)*sunTip;
        #endif
        #include <output_fragment>`);
    return;
  }
  if(!grass) shader.uniforms.leafBark={value:plantGrainTexture()};
  const varying='varying vec3 vPlantLocal;\n';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vPlantLocal=position;`);
  shader.fragmentShader=varying+(grass?'':'uniform sampler2D leafBark;\n')+
    shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      ${grass?`
      float bladeTip=smoothstep(.05,.82,vPlantLocal.y);
      diffuseColor.rgb*=mix(vec3(.72,.83,.74),vec3(1.16,1.09,.96),bladeTip);`:`
      vec3 pLeaf=vPlantLocal;
      float barkMask=step(diffuseColor.g*1.13,diffuseColor.r)*step(diffuseColor.b,diffuseColor.g*.79);
      vec2 crownUV=vec2(pLeaf.x+.52*pLeaf.z,pLeaf.y-.68*pLeaf.z)*.27;
      vec2 trunkUV=vec2((pLeaf.x+pLeaf.z*.8)*.62,pLeaf.y*.16);
      vec2 grain=texture2D(leafBark,mix(crownUV,trunkUV,barkMask)).rg;
      float fleck=mix(grain.x,grain.y,barkMask)-.5;
      diffuseColor.rgb*=1.+fleck*vec3(.94,.81,.67);`}
    `);
}

function plantGrainTexture(){
  if(!leafBarkMap) {
    const n=256, pixels=new Uint8Array(n*n*4).fill(128), rng=mulberry32(78156);
    for(let i=0;i<1800;i++) {
      const a=rng()*6.28, u=Math.sin(a),v=Math.cos(a),x=rng()*n,y=rng()*n;
      const len=4+6*rng(), shade=65+112*rng();
      for(let j=-len;j<len;j++) {
        const w=3.7*(1-(j/len)**2);
        for(let k=-Math.floor(w);k<=w;k++) {
          const px=Math.floor(x+j*u-k*v)&255,py=Math.floor(y+j*v+k*u)&255;
          pixels[4*(py*n+px)]=shade+(k===0?26:k>0?16:-22)+15*j/len;
        }
      }
    }
    for(let i=0;i<420;i++) {
      const x=rng()*n,y=rng()*n,len=14+32*rng(),shade=rng()*124;
      for(let j=0;j<len;j++) {
        const px=Math.floor(x+1.5*Math.sin(.1*j))&255,py=Math.floor(y+j)&255;
        pixels[4*(py*n+px)+1]=shade;
        pixels[4*(py*n+((px+1)&255))+1]=176;
      }
    }
    const tex=new THREE.DataTexture(pixels,n,n);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.generateMipmaps=true;
    tex.magFilter=THREE.LinearFilter;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.needsUpdate=true;
    leafBarkMap=tex;
  }
  return leafBarkMap;
}

function bambooWind(material) {
  material.userData.bambooWind=true;
  material.customProgramCacheKey=()=>'bamboo-wind';
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=WIND.time;
    shader.uniforms.windSpeed=WIND.vector;
    shader.vertexShader=`
      attribute vec2 leafFlex;
      uniform float windTime;
      uniform vec2 windSpeed;
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 root=instanceMatrix[3].xz;
      vec2 axis=normalize(instanceMatrix[0].xz);
      vec2 wind=vec2(dot(axis,windSpeed),dot(vec2(-axis.y,axis.x),windSpeed));
      float speed=length(wind);
      vec2 direction=wind/max(speed,0.001);
      float phase=dot(root,vec2(.087,.051))-windTime*1.68;
      float gust=.54+.29*sin(phase)+.17*sin(phase*1.61+axis.x*2.0);
      float h=clamp(position.y/10.6,0.,1.);
      float bend=h*h*(.34+.95*gust)*speed/(speed+3.9);
      transformed.xz+=direction*bend*1.38;
      transformed.y-=bend*bend*.14;
      float ripple=phase+leafFlex.y+windTime*7.6;
      float flutter=${material.isMeshDepthMaterial?'0.':'leafFlex.x*(.28+.72*gust)*min(speed*.33,1.6)'};
      transformed.y+=flutter*(.15*sin(ripple)+.052*sin(ripple*2.35));
      transformed.xz+=flutter*(direction*.12+vec2(-direction.y,direction.x)*.105*cos(ripple));
    `);
    if(!material.isMeshDepthMaterial) shadePlants(shader,false);
  };
  return material;
}

function windBend(material,grass=false) {
  material.userData.grassWind=grass;
  material.customProgramCacheKey=()=>grass==='meadow'?'meadow-wind':grass?'grass-wind':'tree-wind';
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=WIND.time;
    shader.uniforms.windSpeed=WIND.vector;
    if(grass==='meadow'){
      shader.vertexShader='uniform vec2 windSpeed; uniform float windTime;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          vec2 root=modelMatrix[3].xz+instanceMatrix[3].xz;
          vec2 axis=normalize(instanceMatrix[0].xz);
          vec2 localWind=vec2(dot(axis,windSpeed),dot(vec2(-axis.y,axis.x),windSpeed));
          float speed=length(localWind);
          float phase=dot(root,vec2(.31,.17))-windTime*1.87;
          float wave=.52+.24*sin(phase)+.17*sin(phase*1.68+.48*root.y)
            +.07*sin(position.x*5.+position.z*3.+axis.y*6.-windTime*4.3);
          float tip=uv.y*uv.y*position.y;
          float flex=.56*wave/(speed+4.);
          transformed.xz+=localWind*flex*tip;
          transformed.y-=.5*tip*speed*speed*flex*flex;`);
      if(!material.isMeshDepthMaterial) shadePlants(shader,grass);
      return;
    }
    const bend=grass?'0.21*h*h':'0.005*h*h+0.012*h';
    shader.vertexShader='uniform vec2 windSpeed; uniform float windTime;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vec2 root=modelMatrix[3].xz+instanceMatrix[3].xz;
        float h=max(position.y,0.0);
        float phase=dot(root,vec2(0.072,0.039))-windTime*2.06;
        float gust=0.48+0.25*sin(phase)+0.18*sin(phase*1.76+root.x*0.28)
                   ${material.isMeshDepthMaterial?'':'+0.09*sin(position.x*2.3+position.z+windTime*4.1)'};
        vec2 axis=normalize(instanceMatrix[0].xz);
        vec2 localWind=vec2(dot(axis,windSpeed),dot(vec2(-axis.y,axis.x),windSpeed));
        transformed.xz+=localWind*(${bend})*gust*0.34;`);
    if(!material.isMeshDepthMaterial) shadePlants(shader,grass);
  };
  return material;
}

// 热带雨林局地雷暴，伴随闪电和雷声。
function buildStorm(scene) {
  const rng = mulberry32(3141);
  const R = 95;                                   // 云团半径
  let ground = 0;                                 // 云底高度：取雨林范围内的最高地面再抬高一截
  for (let a = 0; a < 6.283; a += 0.4) {
    for (const k of [0, 0.5, 1]) ground = Math.max(ground, getHeight(JUNGLE.x + Math.sin(a) * JUNGLE.r * k, JUNGLE.z + Math.cos(a) * JUNGLE.r * k));
  }
  const pos = new THREE.Vector3(JUNGLE.x, ground + 105, JUNGLE.z);
  const target = new THREE.Vector3();
  let retarget = 0;
  function pickTarget() {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * JUNGLE.r * 0.7;
    target.set(JUNGLE.x + Math.sin(a) * d, pos.y, JUNGLE.z + Math.cos(a) * d);
    retarget = 25 + rng() * 30;
  }
  pickTarget();

  // 乌云
  const puffs = [];
  for (let i = 0; i < 48; i++) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * R, r = 24 + rng() * 22;
    puffs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d * 0.85, y: 12 + rng() * 30 + (1 - d / R) * 24, r, ph: rng() * 6.283 });
  }
  const cloudDark = col(0x1c2130), cloudFlash = col(0xbfd0ff);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x1c2130 });
  const cloud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cloudMat, puffs.length);
  cloud.frustumCulled = false;
  const d = new THREE.Object3D(), c = new THREE.Color();
  puffs.forEach((p, i) => cloud.setColorAt(i, c.setScalar(0.16 + rng() * 0.12)));   // 深浅不一的乌云
  cloud.instanceColor.needsUpdate = true;
  scene.add(cloud);

  // 雨：云底到地面之间的雨丝
  const NR = 1500;
  const rp = new Float32Array(NR * 6);
  const drops = [];
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xd4e8ff, transparent: true, opacity: 0.55, depthWrite: false }));
  rain.frustumCulled = false;
  scene.add(rain);
  function spawnDrop(p) {
    const a = rng() * 6.283, r = Math.sqrt(rng()) * R * 0.95;
    p.x = pos.x + Math.cos(a) * r; p.z = pos.z + Math.sin(a) * r * 0.85;
    p.gy = getHeight(p.x, p.z);
    p.y = pos.y - 2 - rng() * 30;
  }
  for (let i = 0; i < NR; i++) {
    const p = { x: 0, y: 0, z: 0, gy: 0, sp: 85 + rng() * 45 };
    spawnDrop(p);
    p.y = lerp(p.gy, pos.y - 2, rng());
    drops.push(p);
  }

  // 闪电：锯齿状的光柱 + 分叉
  const flashLight = new THREE.PointLight(0xcfe0ff, 0, 320, 1.0);   // 只照亮落雷点附近的一小片
  scene.add(flashLight);
  let bolt = null, boltAge = 0, boltFrames = 0, flash = 0, boltTimer = 3 + rng() * 3;
  function removeBolt() {
    if (!bolt) return;
    scene.remove(bolt); bolt.geometry.dispose(); bolt.material.dispose(); bolt = null;
  }
  const up = new THREE.Vector3(0, 1, 0), dirV = new THREE.Vector3(), toStorm = new THREE.Vector3(), viewDir = new THREE.Vector3();
  function seg(b, p0, p1, w) {
    dirV.subVectors(p1, p0);
    const len = dirV.length() || 1;
    const m = new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(up, dirV.normalize()), new THREE.Vector3(w, len, w));
    b.add(new THREE.BoxGeometry(1, 1, 1), P.white, m);
  }
  function strike() {
    const a = rng() * 6.283, r = Math.sqrt(rng()) * R * 0.7;
    const gx = pos.x + Math.cos(a) * r, gz = pos.z + Math.sin(a) * r * 0.85;
    const start = new THREE.Vector3(pos.x + (rng() - 0.5) * 30, pos.y - 4, pos.z + (rng() - 0.5) * 30);
    const end = new THREE.Vector3(gx, getHeight(gx, gz), gz);
    let pts = [start, end];
    for (let it = 0; it < 3; it++) {                          // 每次在中点加随机偏移，变成锯齿状
      const np = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const mid = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5), off = pts[i].distanceTo(pts[i + 1]) * 0.2;
        mid.x += (rng() - 0.5) * off * 2; mid.z += (rng() - 0.5) * off * 2; mid.y += (rng() - 0.5) * off;
        np.push(mid, pts[i + 1]);
      }
      pts = np;
    }
    const b = new GeoBuilder().at(0, 0, 0, 0);
    for (let i = 0; i < pts.length - 1; i++) seg(b, pts[i], pts[i + 1], 3.2);
    for (let k = 0; k < 2; k++) {                             // 两根分叉
      const p0 = pts[1 + Math.floor(rng() * (pts.length - 2))];
      seg(b, p0, p0.clone().add(new THREE.Vector3((rng() - 0.5) * 70, -25 - rng() * 45, (rng() - 0.5) * 70)), 1.8);
    }
    removeBolt();
    bolt = new THREE.Mesh(b.geometry(), new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    bolt.frustumCulled = false;
    scene.add(bolt);
    flashLight.position.set(gx, end.y + 45, gz);
    boltAge = 0; boltFrames = 0;
    return end;
  }

  // 雷声：用滤波噪声合成一声闷雷（浏览器要求先有用户操作才能出声）
  let actx = null, noise = null;
  function ensureAudio() {
    if (actx || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const len = Math.floor(actx.sampleRate * 2.6), buf = actx.createBuffer(1, len, actx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      noise = buf;
    } catch (e) { actx = null; }
  }
  function thunder(delay, gain) {
    if (!actx || !noise || actx.state !== 'running') return;
    const t0 = actx.currentTime + delay;
    const src = actx.createBufferSource(); src.buffer = noise;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, t0); lp.frequency.exponentialRampToValueAtTime(70, t0 + 2.2);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.001), t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.5);
    src.connect(lp); lp.connect(g); g.connect(actx.destination);
    src.start(t0); src.stop(t0 + 2.6);
  }

  return {
    pos, radius: R, drops: NR, thunder,
    unlock() { ensureAudio(); if (actx && actx.state === 'suspended') actx.resume(); },   // 第一次按键/点击时调用
    update(dt, t, camera, night = 0) {
      // 在雨林里自由游走：朝随机目标点慢慢飘，到了就换一个
      const dx = target.x - pos.x, dz = target.z - pos.z, dist = Math.hypot(dx, dz);
      retarget -= dt;
      if (dist < 12 || retarget <= 0) pickTarget();
      else { pos.x += (dx / dist) * 7 * dt; pos.z += (dz / dist) * 7 * dt; }

      // 乌云
      let i = 0;
      for (const p of puffs) {
        const br = 1 + Math.sin(t * 0.8 + p.ph) * 0.08;
        d.position.set(pos.x + p.x, pos.y + p.y + Math.sin(t * 0.5 + p.ph) * 2, pos.z + p.z);
        d.scale.set(p.r * 1.25 * br, p.r * 0.8 * (2 - br), p.r * 1.15 * br);
        d.updateMatrix();
        cloud.setMatrixAt(i++, d.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;

      // 雨
      for (let k = 0; k < NR; k++) {
        const p = drops[k];
        p.y -= p.sp * dt;
        if (p.y < p.gy || Math.abs(p.x - pos.x) > R * 1.2 || Math.abs(p.z - pos.z) > R * 1.2) spawnDrop(p);
        const j = k * 6;
        rp[j] = p.x; rp[j + 1] = p.y; rp[j + 2] = p.z;
        rp[j + 3] = p.x - 1.5; rp[j + 4] = p.y + 10; rp[j + 5] = p.z - 0.8;
      }
      rainGeo.attributes.position.needsUpdate = true;
      rain.material.opacity = lerp(0.55, 0.35, night);

      // 闪电与雷声：只有视角朝向雷暴云时才劈（看不到也听不到），光照也只落在雷暴云附近
      let facing = false;
      if (camera) {
        toStorm.subVectors(pos, camera.position);
        const far = toStorm.length();
        facing = far < 1600 && camera.getWorldDirection(viewDir).dot(toStorm) / (far || 1) > 0.55;
      }
      boltTimer -= dt;
      if (boltTimer <= 0) {
        boltTimer = 2.5 + rng() * 5;
        if (facing) {
          const hit = strike();
          const far = camera.position.distanceTo(hit);
          thunder(clamp(far / 500, 0, 3), clamp(1 - far / 1500, 0.05, 1) * 0.6);   // 越远雷声来得越晚、越轻
        }
      }
      if (facing && bolt) {
        boltAge += dt; boltFrames++;                             // 至少闪 3 帧，帧率低时也看得见
        if (boltAge > 0.34 && boltFrames >= 3) { flash = 0; removeBolt(); }
        else flash = boltFrames === 1 ? 1 : (boltFrames % 2 ? 0.25 : 0.85);   // 闪两三下
      } else { flash = 0; removeBolt(); }
      if (bolt) bolt.material.opacity = flash;
      flashLight.intensity = flash * 18;
      cloudMat.emissive.copy(cloudDark).lerp(cloudFlash, flash * 0.8);
    },
  };
}

// ---------- 树木 ----------
function nearSite(x, z, margin) {
  if(Math.abs(x-SITE.nuclear.x)<420 && Math.abs(z-SITE.nuclear.z-390)<230 &&
    WIND_FARM.some(p=>(p.x-x)**2+(p.z-z)**2<(6+margin)**2)) return true;
  if(wulingWeight(x,z)>.4 && Math.abs(x-wulingStream(z).x)<52) return true;
  if(terraceDistance(x,z)<1.08) return true;
  // 过山车西侧延伸区只清理树木，保留原有地形。
  const park=SITE.starlight;
  if(x>park.x-207*park.scale-margin && x<park.x-68*park.scale+margin &&
     z>park.z-14*park.scale-margin && z<park.z+76*park.scale+margin) return true;
  if(iceRegion(x,z) && polarCover(x,z,1)>.08) return true;
  if(nearMetroLot(x,z,6)) return true;
  if(castleTownDistance(x,z)<margin) return true;
  if (courtDistance(x,z)<margin || bambooRadius(x,z)<1.04 || courtBambooRadius(x,z)<1.04 || nearRoad(x,z) || inariDistance(x,z)<16) return true;
  for (const s of SITES) if (siteDistance(s, x, z) < s.r1 + margin) return true;
  return false;
}

// 同一叶簇的共享顶点按方向扰动，保留闭合轮廓。树冠向阳端偏暖，枝下偏暗。
class CrownBuilder extends CurvedBuilder {
  ball(r,x,y,z,color,sx=1,sy=1,sz=1,detail=1) {
    const start=this.p.length;
    super.ball(r,x,y,z,color,sx,sy,sz,detail);
    if(r<.5) return this;
    for(let i=start;i<this.p.length;i+=3) {
      const u=(this.p[i]-x)/(r*sx),v=(this.p[i+1]-y)/(r*sy),w=(this.p[i+2]-z)/(r*sz);
      const ripple=Math.sin(u*11+v*4+x)*Math.cos(w*8+z+y);
      const d=1+.13*ripple,shade=.9+.34*v+.13*ripple;
      this.p[i]=x+r*sx*u*d;
      this.p[i+1]=y+r*sy*v*d;
      this.p[i+2]=z+r*sz*w*d;
      this.c[i]*=shade+.065*v;
      this.c[i+1]*=shade;
      this.c[i+2]*=shade-.075*v;
      // 远近两侧的相邻三角面共用椭球法线，低面数叶簇也不会出现硬折面。
      const length=Math.hypot(u/sx,v/sy,w/sz)||1;
      this.normals[i]=u/sx/length;
      this.normals[i+1]=v/sy/length;
      this.normals[i+2]=w/sz/length;
    }
    return this;
  }
}

function palmTree(b, x, y, z, ry, h, distant=false) {
  if(b.plant) return b.plant('palm',x,y,z,h/8,ry);
  b.at(x, y, z, ry);
  b.cyl(0.32, 0.5, h, 0, 0, 0, P.wood, 6);
  for (let j = 1; !distant && j < 6; j++) {
    const radius = 0.54 - j * 0.03;
    b.cyl(radius, radius, 0.13, 0, j * h / 6, 0, P.woodL, 6);
  }
  // 三圈叶冠交错展开，叶脊两侧向下折，外层老叶比新叶更长、更低。
  const steps=distant?2:7;
  for(const [count,angle,length,drop,width,color] of [
    [9,0,5.1,-1.92,1.04,0x34834d],[8,.36,4.56,-.16,1.07,0x54a447],[6,.71,3.15,1.48,.87,0x87bf48]
  ]) {
    const n=distant?count-2:count;
    for(let i=0;i<n;i++) {
      const a=angle+i*2*Math.PI/n+.061*Math.sin(i*7), sin=Math.sin(a),cos=Math.cos(a);
      const reach=length+.29*Math.cos(i*4+angle), tip=drop+.29*Math.sin(i*5);
      const green=col(color).multiplyScalar(.94+.1*Math.sin(i*2));
      const dark=green.clone().multiplyScalar(.81);
      let prev;
      for(let j=0;j<=steps;j++) {
        const t=j/steps, r=reach*t, arch=4*t*(1-t);
        const level=h+tip*t+arch*1.36;
        const w=width*Math.sqrt(arch)*(j%2?1:.91);
        const point=side=>[r*sin+side*w*cos,level-Math.abs(side)*w*.46,r*cos-side*w*sin];
        const row=[point(-1),point(0),point(1)];
        if(prev) for(let k=0;k<2;k++) {
          const c=k?green:dark;
          if(j>1) b.tri(prev[k],row[k],prev[k+1],c);
          if(j<steps) b.tri(prev[k+1],row[k],row[k+1],c);
        }
        prev=row;
      }
    }
  }
  if(!distant) for(let i=0;i<5;i++) {
    const a=i*2*Math.PI/5;
    b.ball(.36,.51*Math.sin(a),h-.26-.19*(i%2),.51*Math.cos(a),P.woodD,1,1.18,1,0);
  }
}

// 小于阴影纹素的花瓣和竹叶合并成簇投影。可见模型切换精度时不替换这层轮廓。
function canopyShadow(scene,shape,matrices,bamboo=false){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',shape.attributes.position);
  if(THREE.TSL) {
    if(shape.attributes.normal) geometry.setAttribute('normal',shape.attributes.normal);
    else geometry.computeVertexNormals();
  }
  if(bamboo) geometry.setAttribute('leafFlex',shape.attributes.leafFlex);
  const material=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
  const caster=new THREE.InstancedMesh(geometry,material,matrices.length);
  const bounds=new THREE.Box3(),root=new THREE.Vector3();
  let scale=0;
  matrices.forEach((matrix,i)=>{
    caster.setMatrixAt(i,matrix);
    bounds.expandByPoint(root.setFromMatrixPosition(matrix));
    scale=Math.max(scale,matrix.getMaxScaleOnAxis());
  });
  geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
  geometry.boundingSphere.radius+=scale*14;
  caster.name=bamboo?'竹林 · 投影':'樱树 · 投影';
  caster.frustumCulled=caster.castShadow=true;
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  caster.customDepthMaterial=bamboo?bambooWind(depth):windBend(depth);
  // r149 只在主画面调用此回调。r182 阴影通道也会调用，须保留投影实例。
  caster.onBeforeRender=(_renderer,world)=>{
    if(!world.overrideMaterial?.isShadowPassMaterial) caster.count=0;
  };
  caster.onAfterRender=()=>{caster.count=caster.instanceMatrix.count;};
  scene.add(caster);
}

// 把实例按地块分组，便于视锥剔除。
function scatter(scene, geo, mat, items, lod, distant = null, chunk = 680) {
  const shadow=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  const bamboo=mat.userData.bambooWind && distant;
  const depth=bamboo?null:windBend(shadow,mat.userData.grassWind);
  // 竹叶的实心投影适当内收，保留林间光斑，不缩细竹秆。
  const bambooHull=bamboo?distant.clone():null;
  if(bambooHull){
    const p=bambooHull.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      if(x*x+z*z>.04) p.setXYZ(i,x*.83,p.getY(i),z*.83);
    }
  }
  const groups = new Map();
  for (const it of items) {
    const key = Math.floor((it.x + HALF) / chunk) + ',' + Math.floor((it.z + HALF) / chunk);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (const list of groups.values()) {
    const g = treeBuffer(geo);
    const mesh = new THREE.InstancedMesh(g, mat, list.length);
    const box = new THREE.Box3();
    let maxS = 0;
    list.forEach((it, i) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry, 0); d.scale.setScalar(it.s); d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, c.setScalar(it.tint));
      box.expandByPoint(d.position); maxS = Math.max(maxS, it.s);
    });
    const sph = new THREE.Sphere();
    box.getBoundingSphere(sph); sph.radius += 20 * maxS;
    g.boundingSphere = sph;
    mesh.receiveShadow = true;
    if(bambooHull){
      const matrices=list.map((_,i)=>{
        const matrix=new THREE.Matrix4();
        mesh.getMatrixAt(i,matrix);
        return matrix;
      });
      canopyShadow(scene,bambooHull,matrices,true);
    }else{
      mesh.castShadow=true;
      mesh.customDepthMaterial=depth;
    }
    mesh.frustumCulled = true;
    scene.add(mesh);
    // 实例坐标已在世界空间，远近模型复用相同矩阵和颜色。
    const far = distant ? treeBuffer(distant) : null;
    if (far) far.boundingSphere = sph;
    lod.push({mesh,near:g,far,sph,stems:list});
  }
}

// 草叶由深色叶根过渡到浅色叶尖。远处用同一丛草的简化叶片。
function meadowTuft(simple,fill=false) {
  const rng=mulberry32(fill?1493:872),pos=[],uv=[],colors=[],normals=[],indices=[];
  const across=new THREE.Vector3(),tangent=new THREE.Vector3(),normal=new THREE.Vector3();
  // 矮草层混排弯叶和新芽，在相近的三角面预算下填满长叶之间的空隙。
  for(let i=0;i<(fill?36:simple?7:14);i++){
    const shoot=fill && i>=16;
    const a=i*2.4+.52*rng(),r=.32*Math.sqrt(rng()),x=r*Math.sin(a),z=r*Math.cos(a);
    const tilt=a+(fill?4.1:1.5)*(rng()-.5),u=Math.sin(tilt),v=Math.cos(tilt);
    const h=(.56+.47*rng())*(shoot?.72:1),lean=(.1+.23*rng())*(shoot?.63:1),twist=1.12*(rng()-.5);
    const w=(.018+.013*rng())*(simple?1.88:fill?.69:1);
    const k=.81+.32*rng(),lime=rng();
    const start=pos.length/3;
    // 叶身渐弯，叶尖沿叶轴扭转；两侧法线向外倾斜，形成纵向折脊。
    function row(t,width){
      const angle=tilt+t*twist;
      across.set(Math.cos(angle),0,-Math.sin(angle));
      tangent.set(2*u*lean*t,h*(1.17-.34*t),2*v*lean*t);
      for(let side=width?-1:0;side<=1;side+=2){
        const d=w*side*width;
        const offset=lean*t*(fill?.42+.58*t:t);
        pos.push(x+u*offset+across.x*d,h*t*(1.17-.17*t),z+v*offset+across.z*d);
        normal.crossVectors(across,tangent).normalize().addScaledVector(across,.29*side).normalize();
        normals.push(normal.x,normal.y,normal.z);
        colors.push(k*(.78+.37*lime),k,k*(1.03-.33*lime));
        uv.push(side,t);
      }
    }
    row(0,.86);
    let j=start;
    if(!simple && !shoot){
      row(fill?.52:.37,fill?.85:1);
      if(!fill) row(.73,.61);
      for(;j<pos.length/3-2;j+=2) indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
    row(1,0);
    indices.push(j,j+1,j+2);
  }
  const geo=new THREE.BufferGeometry();
  for(const [key,data,size] of [['position',pos,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  geo.setIndex(indices);
  return geo;
}

// 略微倾斜的花盘，花瓣、花蕊和叶片与花茎共用风场。
function meadowBloom() {
  const b=new GeoBuilder(), green=col(0x68bf36), white=col(0xfffdf5), gold=col(0xffbc27);
  b.cyl(.012,.018,.76,0,0,0,green,4);
  for(const side of [-1,1]) {
    const h=.36+side*.09;
    b.tri([0,h,0],[side*.11,h+.06,-.045],[side*.22,h+.17,0],green)
     .tri([0,h,0],[side*.22,h+.17,0],[side*.11,h+.06,.045],green);
  }
  const point=(a,r,rise)=>[Math.sin(a)*r,.76+rise+Math.cos(a)*r*.46,Math.cos(a)*r];
  for(let i=0;i<7;i++) {
    const a=2*Math.PI*i/7,mid=point(a,.025,0),tip=point(a,.15,.046+.016*Math.sin(i*7));
    const left=point(a-.39,.106,.032),right=point(a+.39,.106,.032),fold=point(a,.1,.014);
    b.tri(mid,left,fold,white).tri(left,tip,fold,white)
      .tri(mid,fold,right,white).tri(fold,tip,right,white);
    b.tri([0,.8,0],point(a,.053,0),point(a+2*Math.PI/7,.053,0),gold);
  }
  return b.geometry();
}

function buildMeadow(scene,terrain,material) {
  const pavement=pavementIndex(scene);
  const near=meadowTuft(false),far=meadowTuft(true),fill=meadowTuft(false,true),bloom=meadowBloom();
  const blockSize=32,fineSize=8,rows=23,chunks=new Map();
  // 每个新区块只检查穿过附近的路段，脚边的小块同样复用这份索引。
  const roadCells=new Map(),roadCell=v=>Math.floor(v/blockSize);
  for(const road of ROADS) for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],[u,v]=road[i],segment=[x,z,u,v];
    for(let a=roadCell(Math.min(x,u)-7);a<=roadCell(Math.max(x,u)+7);a++){
      for(let b=roadCell(Math.min(z,v)-7);b<=roadCell(Math.max(z,v)+7);b++){
        if(distSeg((a+.5)*blockSize,(b+.5)*blockSize,x,z,u,v)>30) continue;
        const key=a+2048*b;
        if(!roadCells.has(key)) roadCells.set(key,[]);
        roadCells.get(key).push(segment);
      }
    }
  }
  const fadeEnd=13;
  const leafMaterial=windBend(material.clone(),'meadow');
  // 脚边的矮草固定在世界坐标上。按每株草根到镜头的距离收回地面，避免整块跳变。
  const fillMaterial=windBend(material.clone(),'meadow');
  const bend=fillMaterial.onBeforeCompile;
  fillMaterial.customProgramCacheKey=()=>'meadow-fill';
  fillMaterial.onBeforeCompile=shader=>{
    bend(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      float rootDistance=length((modelViewMatrix*instanceMatrix[3]).xyz);
      transformed*=1.-smoothstep(5.,${fadeEnd.toFixed(1)},rootDistance);
      #include <project_vertex>`);
  };
  const dummy=new THREE.Object3D(),tint=new THREE.Color();
  const green=col(0x418f30),lime=col(0xaac856),shade=col(0x34754a);
  const olive=col(0x859637), straw=col(0xf3bd60);
  const petals=[0xfffbee,0xffcf44,0xff86a1,0xb5a0ff,0xfffbeb].map(c=>col(c));
  const cover=terrain.geometry.attributes.cover.array;
  for(const geo of [near,far,bloom]) geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),44);
  fill.boundingSphere=new THREE.Sphere(new THREE.Vector3(),11);

  // 直接采样地表材质的草地权重。与地形网格使用同一条三角形对角线。
  function pasture(x,z) {
    const u=(x+HALF)/CELL, v=(z+HALF)/CELL;
    const i=Math.floor(u),j=Math.floor(v),a=(j*N1+i)*3;
    const dx=u-i,dz=v-j,b=a+3,c=a+3*N1,d=c+3;
    return (dx+dz<=1 ? cover[a]*(1-dx-dz)+cover[b]*dx+cover[c]*dz :
      cover[d]*(dx+dz-1)+cover[c]*(1-dx)+cover[b]*(1-dz))/255;
  }

  // 非碰撞装饰也有硬质铺地。其余地面依实际建筑轮廓留白，不清空整个景区。
  function paved(grid,x,y,z,fields,entrances) {
    if(pavement.covers(x,z)) return true;
    if(fields.length && nearMetroLot(x,z,0,fields)) return true;
    if(entrances.length){
      const d=siteDistance(SITE.metro,x,z);
      if(d>CITY_EDGE && d<790) for(const p of entrances){
        const u=x-p.x,v=z-p.z;
        if(Math.abs(u)>p.setback || Math.abs(v)>p.setback) continue;
        const c=Math.cos(p.a),s=Math.sin(p.a),along=u*s+v*c;
        if(along>=0 && along<p.setback && Math.abs(u*c-v*s)<(p.kind==='shop'?3.7:1.55)) return true;
      }
    }
    if(courtDistance(x,z)<=0) {
      const u=x-CHINA_COURT.x,v=z-CHINA_COURT.z;
      if(!grid.dry(x,z) || siteDistance(SITE.pagoda,x,z)<36.8 ||
         (Math.abs(u-178)<13 && v>212 && v<226) ||
         (Math.abs(u-178)<5 && v>=97 && v<=213)) return true;
    }
    return siteDistance(SITE.qiniandian,x,z)<55.8 ||
      grid.top(x,z,1.35,y-.04,y+1.25,true)>-Infinity;
  }
  function create(ix,iz,close=false) {
    const size=close?fineSize:blockSize,count=close?rows*rows:2304;
    const cx=(ix+.5)*size,cz=(iz+.5)*size,cy=getHeight(cx,cz);
    // 完全在城市铺装内的块不需要逐株生成草地再对建筑和道路逐一排除。
    if(Math.max(Math.abs(cx-SITE.metro.x),Math.abs(cz-SITE.metro.z))+size/2<=CITY_EDGE) return null;
    if(cy<-25 || snowCover(cx,cz,cy)>.97 && cy>250) return null;
    const rng=mulberry32(Math.imul(ix,73856093)^Math.imul(iz,19349663)^(close?317:713));
    const dry=zoneWeight(SAVANNA,cx,cz), alpine=zoneWeight(STEPPE,cx,cz);
    const forest=Math.max(forestMask(cx,cz),jungleMask(cx,cz));
    const trails=inariDistance(cx,cz)<30;
    const roads=roadCells.get(roadCell(cx)+2048*roadCell(cz)) || [];
    let fields=[],entrances=[];
    if(siteDistance(SITE.metro,cx,cz)<790+size){
      const overlaps=(p,r)=>Math.abs(cx-p.x)<=r+size/2 && Math.abs(cz-p.z)<=r+size/2;
      fields=METRO_FRINGE.fields.filter(p=>overlaps(p,p.r));
      entrances=METRO_FRINGE.lots.filter(p=>p.setback && p.kind!=='field' &&
        p.kind!=='orchard' && overlaps(p,p.setback));
    }
    const grassName=dry>.18?'稀树草原 · 风动草丛':'海岛 · 风动草丛';
    function batch(geo,n,name) {
      const mesh=new THREE.InstancedMesh(geo,geo===bloom?material:close?fillMaterial:leafMaterial,n);
      if(THREE.TSL) mesh.boundingSphere=geo.boundingSphere;
      mesh.position.set(cx,cy,cz);
      mesh.name=name;
      mesh.receiveShadow=mesh.frustumCulled=true;
      scene.add(mesh);
      return mesh;
    }
    // 从固定随机序列逐段补种，初次抵达时远景无需生成近景的全部实例。
    let grass,flowers,used=0,tufts=0,buds=0;
    const levels=[];
    function grow(grid,level) {
      const end=count>>level;
      while(used<end) {
        const stop=close?count:used?used*2:count>>5;
        for(;used<stop;used++) {
          const x=ix*size+(close?(used%rows+rng())/rows:rng())*size;
          const z=iz*size+(close?(Math.floor(used/rows)+rng())/rows:rng())*size;
          const weight=pasture(x,z);
          if(terraceDistance(x,z)<1.08) continue;
          if(weight<.36 || desertMask(x,z)>.38 || zoneWeight(CANYON,x,z)>.36) continue;
          const y=getHeight(x,z);
          if(y<4.6 || y-waterLevelAt(x,z)<4.4 || snowCover(x,z,y)>.1) continue;
          const slope=getSlope(x,z);
          if(slope>.69) continue;
          if(roads.some(([a,b,u,v])=>distSeg(x,z,a,b,u,v)<6.15) || (trails && inariDistance(x,z)<4.4)) continue;
          if(paved(grid,x,y,z,fields,entrances)) continue;
          const patch=vnoise(x*.14,z*.14);
          if(rng()>weight*(close?.81+.52*patch:.54+patch)) continue;
          const meadow=vnoise(x*.036,z*.036);
          const scale=.68+patch*.45+rng()*.38;
          const trim=.64+.36*smoothstep(615,735,siteDistance(SITE.metro,x,z));
          const tall=lerp(.53+.11*alpine,.98,dry)*trim;
          dummy.position.set(x-cx,y-.09-cy,z-cz);
          dummy.rotation.y=rng()*Math.PI*2;
          const spread=scale*(1-.6*slope);
          dummy.scale.set(spread,scale*tall*(close?.78:1),spread);
          dummy.updateMatrix();
          if(!grass) grass=batch(close?fill:near,count,grassName);
          grass.setMatrixAt(tufts,dummy.matrix);
          tint.copy(green).lerp(lime,meadow*.57+rng()*.22).lerp(shade,forest*.77)
            .lerp(olive,dry).lerp(straw,dry*smoothstep(.22,.95,meadow+rng()*.22));
          grass.setColorAt(tufts++,tint.multiplyScalar(.73+rng()*.42));

          // 花色按花斑分布，林荫下和干旱处开花稀疏，高地草甸更繁密。
          if(close) continue;
          const patchiness=vnoise(x*.096+73,z*.096-21);
          const chance=(.014+.19*smoothstep(.52,.82,patchiness))*(1+.52*alpine-.48*forest-.65*dry);
          if(rng()<chance*trim && buds<count/4) {
            if(!flowers) flowers=batch(bloom,count/4,'海岛 · 野花');
            dummy.scale.setScalar(scale*trim*(.79+rng()*.32+.32*dry));
            dummy.updateMatrix();
            flowers.setMatrixAt(buds,dummy.matrix);
            const color=vnoise(x*.082+8,z*.082+44)+rng()*.12;
            flowers.setColorAt(buds++,petals[Math.min(4,Math.floor(color*(4.6+3.6*alpine)))]);
          }
        }
        levels[Math.log2(count/stop)]=[tufts,buds];
        for(const mesh of [grass,flowers]) if(mesh) {
          mesh.instanceMatrix.needsUpdate=true;
          mesh.instanceColor.needsUpdate=true;
        }
      }
      return levels[level];
    }
    return {
      update(grid,d) {
        // 同一地块逐渐抽稀，往返时始终使用同一批植株。
        const density=close?0:clamp((d-33)/16,0,5.99),level=Math.floor(density);
        const [n,f]=grow(grid,level);
        const t=density-level;
        if(grass) {
          if(!close) grass.geometry=d<36?near:far;
          grass.count=Math.round(lerp(n,levels[level+1]?.[0]??0,t));
          grass.visible=grass.count>0;
        }
        if(flowers) {
          flowers.count=Math.round(lerp(f,levels[level+1]?.[1]??0,t)*(1-smoothstep(60,85,d)));
          flowers.visible=flowers.count>0;
        }
      },
      dispose() {
        for(const mesh of [grass,flowers]) if(mesh) {scene.remove(mesh);mesh.dispose();}
      }
    };
  }
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity;
  return ({x,z,y},grid)=>{
    const altitude=y-getHeight(x,z);
    const active=altitude<160 && Math.abs(x)<3500*WORLD_SCALE && Math.abs(z)<3400*WORLD_SCALE;
    if(active && Math.hypot(x-lastX,y-lastY,z-lastZ)<1.5) return;
    if(!active && !chunks.size) return;
    lastX=active?x:Infinity;lastY=y;lastZ=z;
    const wanted=new Set();
    function visit(size,radius,height,close) {
      const ix=Math.floor(x/size),iz=Math.floor(z/size),span=Math.ceil(radius/size);
      for(let i=ix-span;i<=ix+span;i++) for(let j=iz-span;j<=iz+span;j++) {
        const distance=Math.hypot(x-(i+.5)*size,z-(j+.5)*size,height);
        if(distance>radius) continue;
        const key=(close?'fine':'')+i+','+j;
        wanted.add(key);
        if(!chunks.has(key)) chunks.set(key,create(i,j,close));
        chunks.get(key)?.update(grid,distance);
      }
    }
    if(active) {
      visit(blockSize,122,Math.max(0,altitude-15)*.84,false);
      // 叶片淡出距离 + 分块半对角线 + 相机更新间隔。
      if(altitude<fadeEnd+6) visit(fineSize,fadeEnd+fineSize*Math.SQRT1_2+1.5,0,true);
    }
    for(const [key,piece] of chunks) if(!wanted.has(key)) {
      piece?.dispose();
      chunks.delete(key);
    }
  };
}

// 崖松的主干向谷外弯折，侧枝上形成分层、扁平的针叶冠。
function wulingPine(simple) {
  const g=new GeoBuilder(),bark=col(0x553d2b);
  const crown=[0x164637,0x23583c,0x356c44,0x4b8050].map(col);
  const trunk=[[0,-.55,0],[.24,2.6,0],[1.35,4.55,.1],[1.04,6.9,.28],[1.75,9,0]];
  for(let j=1;j<trunk.length;j++) beam(g,trunk[j-1],trunk[j],.64-.11*j,bark);
  for(let j=0;j<8;j++) {
    const a=j*2.4,r=3.48-.24*j,base=trunk[1+Math.floor(j/3)];
    const x=1+r*Math.cos(a),z=r*Math.sin(a),y=4+.67*j;
    if(simple && j%2) continue;
    if(!simple) {
      const elbow=[.54*x+.46*base[0],y-.92,z*.63];
      beam(g,base,elbow,.19,bark);
      beam(g,elbow,[x,y,z],.13,bark);
      g.ball(1,x+.61,y+.34,z-.41,crown[2+j%2],1.61,.66,1.14,0);
    }
    g.ball(1,x,y,z,crown[j%3],2.18,.86,1.57,0);
  }
  g.ball(1,1.78,9.56,0,crown[2],2.25,1.12,1.78,0);
  return g.geometry();
}

function buildTrees(scene,terrain) {
  return finishStages(buildTreeStages(scene,terrain));
}

function* buildTreeStages(scene,terrain) {
  const rng = mulberry32(20261208);
  const pines = [], rounds = [], palms = [], jungles = [], bushes = [];
  let tries = 0;
  const forestBatch=Math.ceil(11600*WORLD_SCALE**2/5);
  while (pines.length + rounds.length < 11600*WORLD_SCALE**2 && tries++ < 320000*WORLD_SCALE**2) {
    const x = (rng() * 2 - 1) * 2790*WORLD_SCALE, z = (rng() * 2 - 1) * 2790*WORLD_SCALE;
    const h = getHeight(x, z);
    if (h < 4 || h > 100 || getSlope(x, z) > 0.7 || nearSite(x, z, 18)) continue;
    if (h < waterLevelAt(x, z) + 1.5) continue;                            // 湖里、河里不长树
    if (zoneWeight(SAVANNA,x,z)>0.22 || zoneWeight(CANYON,x,z)>0.24 || desertMask(x, z) > 0.1 || jungleMask(x, z) > 0.25) continue;          // 沙漠与雨林另有安排
    if (riverDist(x, z) < RIVER_HW + 16) continue;                              // 河道里不长树
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r) continue;
    if (rng() > smoothstep(0.33,0.74,forestDensity(x,z))*0.94 + 0.018) continue;
    const item = { x, y: h - 0.3, z, s: 0.75 + rng() * 0.65, ry: rng() * 6.283, tint: 0.82 + rng() * 0.25 };
    (h>46 || (x<0 && z<420*WORLD_SCALE && rng()<0.86) ? pines : rounds).push(item);
    const count=pines.length+rounds.length;
    if(count%forestBatch===0 && count<5*forestBatch)
      yield [42+count/forestBatch,'种植山林与阔叶林（'+(1+count/forestBatch)+'/5）'];
  }
  tries = 0;
  yield [47,'种植海岸棕榈'];
  while (palms.length < 380*WORLD_SCALE**2 && tries++ < 110000*WORLD_SCALE**2) {
    const x = (rng() * 2 - 1) * 2790*WORLD_SCALE, z = (rng() * 2 - 1) * 2790*WORLD_SCALE;
    const h = getHeight(x, z);
    if (z < 0 || h < 1.4 || h > 5 || getSlope(x, z) > 0.3 || nearSite(x, z, 10)) continue;
    if (h < waterLevelAt(x, z) + 1.0) continue;                            // 水里不长棕榈
    palms.push({ x, y: h - 0.3, z, s: 0.8 + rng() * 0.5, ry: rng() * 6.283, tint: 0.9 + rng() * 0.15 });
  }
  // 东南沙岸沿原有椰树形成小片林带，独立随机序列不改变其他植被。
  function palmCoast(x,z) {
    const u=x/WORLD_SCALE,v=z/WORLD_SCALE;
    return (v>100*Math.sin(u/530) && u>100+75*Math.sin(v/375)) ||
      (v<100 && gizaMargin(x,z,WORLD_SCALE)<90);
  }
  const coastRng=mulberry32(73108);
  for(const tree of palms.slice()) {
    if(!palmCoast(tree.x,tree.z) || tree.y>3.5) continue;
    for(let i=0;i<3;i++) {
      const a=coastRng()*Math.PI*2, r=8+coastRng()*18;
      const x=tree.x+r*Math.sin(a), z=tree.z+r*Math.cos(a), h=getHeight(x,z);
      if(h<1.35 || h>3.2 || h<waterLevelAt(x,z)+1 || getSlope(x,z)>.26 ||
        !palmCoast(x,z) || nearSite(x,z,10)) continue;
      if(palms.some(p=>(p.x-x)**2+(p.z-z)**2<64)) continue;
      palms.push({x,y:h-.3,z,s:.8+coastRng()*.57,ry:coastRng()*Math.PI*2,tint:.88+coastRng()*.2});
    }
  }
  // 沿沙漠东岸寻找干沙等高线，在潮线内侧错落种植，保留滨水通道。
  const strandRng=mulberry32(72456);
  const strand=palms.filter(p=>p.x>COAST_SANDS.x-COAST_SANDS.rx*.55);
  for(let cz=COAST_SANDS.z-COAST_SANDS.rz*.88;cz<COAST_SANDS.z+COAST_SANDS.rz*.9;cz+=29+strandRng()*34){
    let lo=COAST_SANDS.x-COAST_SANDS.rx*.45, hi=COAST_SANDS.x+COAST_SANDS.rx*.65;
    for(let k=0;k<10;k++){
      const mid=(lo+hi)/2;
      if(getHeight(mid,cz)>1.6) lo=mid;
      else hi=mid;
    }
    const cx=lo-5-strandRng()*23;
    for(let j=0;j<10;j++){
      const x=cx+(strandRng()-.5)*52,z=cz+(strandRng()-.5)*46,h=getHeight(x,z);
      if(h<1.5 || h>4.8 || h<waterLevelAt(x,z)+1.35 || getSlope(x,z)>.25 ||
        nearSite(x,z,10) || desertMask(x,z)<.5) continue;
      if(strand.some(p=>(p.x-x)**2+(p.z-z)**2<100)) continue;
      const tree={x,y:h-.3,z,s:.8+strandRng()*.57,ry:strandRng()*Math.PI*2,tint:.88+strandRng()*.2};
      palms.push(tree);
      strand.push(tree);
    }
  }
  // 热带雨林：高大乔木 + 灌木，密度远高于普通森林
  tries = 0;
  yield [48,'布置热带雨林'];
  while (jungles.length < 1900*WORLD_SCALE**2 && tries++ < 88000*WORLD_SCALE**2) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * JUNGLE.r * 1.15;
    const x = JUNGLE.x + Math.sin(a) * d, z = JUNGLE.z + Math.cos(a) * d;
    const h = getHeight(x, z);
    if (h < 3.2 || getSlope(x, z) > 0.6 || nearSite(x, z, 12) || riverDist(x, z) < RIVER_HW + 14) continue;
    if (h < waterLevelAt(x, z) + 1.5) continue;                            // 湖里、河里不长树
    if (jungleMask(x, z) < 0.22) continue;
    jungles.push({ x, y: h - 0.4, z, s: 0.8 + rng() * 0.7, ry: rng() * 6.283, tint: 0.8 + rng() * 0.3 });
    if (rng() < 0.55) {
      const bx = x + (rng() - 0.5) * 16, bz = z + (rng() - 0.5) * 16, bh = getHeight(bx, bz);
      if (bh > 3 && riverDist(bx, bz) > RIVER_HW + 8) bushes.push({ x: bx, y: bh - 0.3, z: bz, s: 0.9 + rng() * 1.1, ry: rng() * 6.283, tint: 0.85 + rng() * 0.25 });
    }
  }
  yield [49,'种植草原金合欢'];
  const acacias=[];
  for (let i=0;i<1350*WORLD_SCALE**2;i++) {
    const x=SAVANNA.x+(rng()*2-1)*SAVANNA.rx, z=SAVANNA.z+(rng()*2-1)*SAVANNA.rz;
    const h=getHeight(x,z);
    if (h<6 || getSlope(x,z)>0.46 || nearSite(x,z,14) || desertMask(x,z)>0.18 ||
        h<waterLevelAt(x,z)+2 || zoneWeight(SAVANNA,x,z)<0.38 || rng()>0.51) continue;
    acacias.push({x,y:h-0.28,z,ry:rng()*6.28,s:0.86+rng()*0.8,tint:0.77+rng()*0.32});
  }
  const geos = treeGeos();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  windBend(mat);
  const lod=[];
  plantForest(scene,'acacia',acacias);
  yield [50,'划分林带与树种'];
  // 保留原来的碰撞点和随机序列，依水系、区域及海拔分群。
  const stands={birch:[],cherry:[],willow:[],cypress:[],pine:[],round:[]};
  for(const list of [pines,rounds]) for(const it of list) {
    const {x,z,ry}=it;
    let type=list===pines?'pine':'round';
    if (x>700 && z<0 && (siteDistance(SITE.japan,x,z)<510 || siteDistance(SITE.garden,x,z)<300) && ry<4.4) type='cherry';
    else if (ry<4.3 && (LAKES.some(l=>lakeDist(l,x,z)<1.15) || riverDist(x,z)<RIVER_HW+58)) type='willow';
    else if (x<0 && z<100 && z>-820 && ry<2.4) type='cypress';
    else if (z<-650 && ry<1.92) type='birch';
    stands[type].push(it);
  }
  // 崖顶树丛和溪岸垂柳避开峭壁，使用独立种子保持其余地区的树种分布。
  const grove=mulberry32(51937), shrubs=[];
  for(let i=0;i<3900;i++) {
    const x=KARST.x-610+grove()*1050,z=KARST.z-190-grove()*960;
    if(Math.abs(x-QINGXI_CAVE.x)<29 && Math.abs(z-QINGXI_CAVE.z+22)<30) continue;
    if(karstWeight(x,z)<.8) continue;
    const h=getHeight(x,z),shore=h-KARST.level;
    if(shore<1.2 || nearSite(x,z,12)) continue;
    const slope=getSlope(x,z);
    if(slope>.68) {
      // 陡坡上的矮灌丛沿岩隙成团，贴着坡面生长，不放悬空的树干。
      if(h>26 && fbm(x*.061,z*.058,3)<.57) {
        for(let j=0;j<5;j++) {
          const u=x+grove()*14-7,v=z+grove()*14-7;
          shrubs.push({x:u,z:v,y:getHeight(u,v),s:.5+grove()*.95,ry:grove()*6.28,tint:.75+grove()*.48});
        }
      }
      continue;
    }
    if(h<30 && shore>5 && grove()>.23) continue;
    const bank=shore<5;
    const tree={x,z,y:h-.45,s:(bank ? .86 : .55)+grove()*.38,ry:grove()*6.283,tint:.73+grove()*.28};
    (bank?stands.willow:stands.round).push(tree);
    rounds.push(tree);
  }
  yield [51,'点缀岩壁与山谷植被'];
  // 海蚀崖脚留出裸岩，灌木沿岩缝向上聚集，峰顶覆盖较密。
  for(const [cx,cz,rx,rz,top] of SEA_KARST.peaks) {
    for(let i=0;i<220;i++) {
      const x=SEA_KARST.x+cx+rx*(grove()*2-1),z=SEA_KARST.z+cz+rz*(grove()*2-1);
      const h=getHeight(x,z);
      if(h<11 || (h<top*.72 && fbm(x*.045,z*.045,3)>.42)) continue;
      shrubs.push({x,y:h,z,s:.8+grove()*1.4,ry:grove()*6.28,tint:.78+grove()*.46});
    }
  }
  // 峰顶松树扎根在平缓石台，陡壁只长贴岩灌木。
  const cliffRng=mulberry32(9741),cliffPines=[];
  // 西岸点缀垂柳与阔叶树，东岸留足石滩步道。
  const bankRng=mulberry32(2973);
  for(let j=0;j<120;j++) {
    const z=WULING.north+46+bankRng()*408,p=wulingStream(z);
    const west=j%3!==0,x=p.x+(west?-1:1)*(p.width+(west?3:17)+bankRng()*10);
    const y=getHeight(x,z);
    if(y<p.level+.36 || getSlope(x,z)>.54) continue;
    if(j%3===1 && west) {
      const tree={x,z,y:y-.38,s:.69+bankRng()*.46,ry:bankRng()*6.28,tint:.78+bankRng()*.26};
      (y<p.level+2?stands.willow:stands.round).push(tree);
      rounds.push(tree);
    } else {
      shrubs.push({x,z,y:y-.41,s:.27+bankRng()*.42,ry:bankRng()*6.28,tint:.71+.44*bankRng()});
    }
  }
  for(const [cx,cz,rx,rz] of wulingGrid.peaks) {
    for(let i=0;i<48;i++) {
      const x=cx+rx*(cliffRng()*2-1),z=cz+rz*(cliffRng()*2-1);
      const h=getHeight(x,z),slope=getSlope(x,z);
      if(h<wulingStream(z).level+38 || wulingWeight(x,z)<.6) continue;
      if(slope<.74 && cliffRng()<.53) {
        const heading=(x<wulingStream(z).x?0:Math.PI)+(cliffRng()-.5)*2.8;
        const tree={x,z,y:h-.48,s:.54+cliffRng()*.68,ry:heading,tint:.76+.36*cliffRng()};
        cliffPines.push(tree);
        pines.push(tree);
      } else if(slope<2.8 || cliffRng()<.055) {
        const dx=getHeight(x+1,z)-getHeight(x-1,z),dz=getHeight(x,z+1)-getHeight(x,z-1);
        const tangent=Math.atan2(dx,-dz);
        for(let j=-1;j<=1;j++) {
          const u=x+j*2.2*Math.cos(tangent),v=z+j*2.2*Math.sin(tangent),y=getHeight(u,v);
          if(Math.abs(y-h)>3.5) continue;
          shrubs.push({x:u,z:v,y:y-.38,s:.27+cliffRng()*.48,ry:cliffRng()*6.28,tint:.54+.53*cliffRng()});
        }
      }
    }
  }
  plantForest(scene,'cliff',cliffPines);
  const scrub=new GeoBuilder().ball(4.6,0,0,0,col(0x336c35),1,.83,1,0).geometry();
  scatter(scene,scrub,mat,shrubs,lod,scrub);
  yield [52,'生成远近树冠'];
  for(const [species,items] of Object.entries(stands)) {
    if(species==='cherry'){plantSakura(scene,species,items);continue;}
    plantForest(scene,species,items);
  }
  plantForest(scene,'jungle',jungles);
  plantForest(scene,'bush',bushes);
  plantForest(scene,'palm',palms);

  const grassMat=windBend(mat.clone(),true);
  grassMat.side=THREE.DoubleSide;
  yield [53,'铺设草地与野花'];
  const updateGrass=buildMeadow(scene,terrain,grassMat);
  yield [54,'记录植物观察点'];
  // 只保留每类的一个观察点，优先选择便于步行接近的平缓地面。
  const lastTreeView=new THREE.Vector3();
  const plantSamples={};
  for(const [kind,items] of Object.entries({...stands,cliff:cliffPines,palm:palms,jungle:jungles,bush:bushes,acacia:acacias})) {
    plantSamples[kind]=items.find(p=>getSlope(p.x,p.z)<.12) || items[0];
  }
  return {
    plantSamples,
    // 等建筑、植被和载具碰撞都就绪后，再选能落脚的峰顶。
    selectCliffPine(walker) {
      const pine=cliffPines.find(p=>{
        const spot=drySpot(walker,p.x,p.z,5,0,11);
        return spot && Math.abs(getHeight(spot.x,spot.z)-p.y)<3;
      });
      if(pine) plantSamples.cliff=pine;
    },
    geos,
    // 图鉴远程取景只切换树冠细节，不生成玩家脚下的草地。
    previewTrees(position) {
      updateSakura(scene,position);
      updateForest(scene,position,true);
      const changed=[];
      for (const {mesh,near,far,sph} of lod) {
        const d=position.distanceTo(sph.center)-sph.radius;
        if(d>=(far?3550:195)) continue;
        changed.push([mesh,mesh.visible,mesh.geometry]);
        mesh.visible=true;
        mesh.geometry=far && d>430?far:near;
      }
      return ()=>{updateSakura(scene,lastTreeView);updateForest(scene,lastTreeView,true);for(const [mesh,visible,geometry] of changed) Object.assign(mesh,{visible,geometry});};
    },
    update(position,grid) {
      lastTreeView.copy(position);
      updateSakura(scene,position);
      updateForest(scene,position);
      updateGrass(position,grid);
      for (const {mesh,near,far,sph} of lod) {
        const d = position.distanceTo(sph.center)-sph.radius;
        mesh.visible = d<(far ? 3550 : 195);
        mesh.geometry = far && d>430 ? far : near;
        mesh.castShadow = d<(mesh.castShadow?335:315);
      }
    },
    species:Object.fromEntries(Object.entries(stands).map(([id,items])=>[id,items.length])),
    acacias:acacias.length, pines: pines.length, rounds: rounds.length, palms: palms.length, jungles: jungles.length, bushes: bushes.length,
    obstacles: [[pines,0.56,11],[rounds,0.64,10],[jungles,1.07,16],[palms,0.46,10],[acacias,0.65,9]]
      .flatMap(([list,r,h])=>list.map(o=>({x:o.x,z:o.z,r:r*o.s,top:o.y+h*o.s}))),
  };
}

// ---------- 白云：成团随风飘动，飘到世界边缘时渐渐缩小，再从另一侧重新出现 ----------
const CLOUD_GLOW_DAY = col(0x7f8a96), CLOUD_GLOW_NIGHT = col(0x1f2638);
function buildClouds(scene) {
  const rng = mulberry32(77);
  const clouds = [];
  let total = 0;
  for (let i = 0; i < 142; i++) {
    const cx = (rng() * 2 - 1) * HALF, cz = (rng() * 2 - 1) * HALF;
    let cy = 230 + rng() * 150;
    const ground = getHeight(cx, cz);
    if (cy < ground + 90) cy = ground + 90 + rng() * 40;
    const n = 5 + Math.floor(rng() * 5), rx = 28 + rng() * 34, rz = 18 + rng() * 22;
    const puffs = [];
    for (let k = 0; k < n; k++) {
      const a = rng() * 6.283, d = Math.sqrt(rng()), r = 11 + rng() * 13;
      puffs.push({
        x: Math.cos(a) * d * rx, y: (rng() - 0.5) * 10 + r * 0.3, z: Math.sin(a) * d * rz,
        sx: r * (1.1 + rng() * 0.5), sy: r * (0.7 + rng() * 0.25), sz: r * (1 + rng() * 0.4), ph: rng() * 6.283,
      });
    }
    clouds.push({ x: cx, y: cy, z: cz, puffs, vx: 14 + rng() * 12, vz: 4 + rng() * 8, ph: rng() * 6.283 });
    total += n;
  }
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x7f8a96 });
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, total);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const d = new THREE.Object3D();
  const SPAN = HALF+850;                      // 云飘出这个范围就从对面绕回来
  function place(t) {
    let i = 0;
    for (const c of clouds) {
      const edge = 1 - smoothstep(SPAN * 0.82, SPAN, Math.max(Math.abs(c.x), Math.abs(c.z)));   // 靠近边界时缩小，不会凭空出现
      const bob = Math.sin(t * 0.35 + c.ph) * 3;
      for (const p of c.puffs) {
        const br = 1 + Math.sin(t * 0.6 + p.ph) * 0.07;                                        // 云团缓慢鼓动
        d.position.set(c.x + p.x * edge, c.y + p.y + bob, c.z + p.z * edge);
        d.scale.set(p.sx * br * edge, p.sy * (2 - br) * edge, p.sz * br * edge);
        d.updateMatrix();
        mesh.setMatrixAt(i++, d.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  place(0);
  return {
    count: total,
    update(dt, t, night = 0) {
      for (const c of clouds) {
        c.x += c.vx * dt; c.z += c.vz * dt;
        if (c.x > SPAN) c.x -= SPAN * 2; else if (c.x < -SPAN) c.x += SPAN * 2;
        if (c.z > SPAN) c.z -= SPAN * 2; else if (c.z < -SPAN) c.z += SPAN * 2;
      }
      place(t);
      mat.emissive.copy(CLOUD_GLOW_DAY).lerp(CLOUD_GLOW_NIGHT, night);   // 夜里云层变暗
    },
  };
}
