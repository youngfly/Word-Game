/* 建筑构件。局部 +Z 为外立面，Y 为离地高度。 */
'use strict';

// 修剪方向交替的草坪。公园与球场共用草纤维，条带宽度按场地大小调整。
function lawnUniforms(shader){
  shader.uniforms.lawnBlades={value:meadowTexture()};
  shader.uniforms.lawnNoise=SAND.noise;
}
const lawnSurfaceGLSL=`
  uniform sampler2D lawnNoise,lawnBlades;
  vec3 cutLawn(vec2 p,float width,vec3 grass){
    vec2 soil=texture2D(lawnNoise,p*.022).gb-.5;
    float blade=texture2D(lawnBlades,p*vec2(.195,.124)).r-.5;
    float tuft=texture2D(lawnBlades,(p.yx+vec2(p.x,-p.y))*.029).r-.5;
    float lane=p.x/width+.032*soil.r+.012*blade;
    // 机位升高或贴地远望时，先柔化交界，再合并小于像素的条带。
    float footprint=fwidth(p.x)/width;
    float feather=.043+min(1.,footprint)*1.6;
    float cut=smoothstep(-feather,feather,sin(lane*3.141593))-.5;
    cut*=1.-smoothstep(.25,1.,footprint);
    vec3 base=grass*vec3(.74,.82,1.04)*(1.+vec3(.61,.40,.29)*cut);
    base*=1.+.77*blade+.37*tuft+.17*soil.x+.1*soil.y;
    return base*vec3(1.+.28*soil.r,1.,1.-.13*soil.r);
  }
`;

function parkLawnMaterial(){
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91});
  mat.name='园区 · 修剪草坪';
  mat.onBeforeCompile=shader=>{
    lawnUniforms(shader);
    const vary='varying vec4 vLawn;\n';
    shader.vertexShader=vary+'attribute vec4 lawnPatch;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvLawn=lawnPatch;');
    shader.fragmentShader=vary+lawnSurfaceGLSL+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 local=vLawn.xy;
      float margin=min(vLawn.z-abs(local.x),vLawn.w-abs(local.y));
      vec3 clipped=cutLawn(local,clamp(vLawn.z*.25,2.25,5.),diffuseColor.rgb);
      diffuseColor.rgb=mix(diffuseColor.rgb*.68,clipped,smoothstep(.02,.36,margin));`);
  };
  return mat;
}

// 细部按街区合批，避免窗棂、瓦垄和高架拱顶扩大地面碰撞范围。
class SolidGeometry extends GeoBuilder {
  constructor() { super(); this.bottom=[]; }
  add(geo,color,local) {
    const start=this.p.length;
    super.add(geo,color,local);
    let low=Infinity;
    for(let i=start+1;i<this.p.length;i+=3) low=Math.min(low,this.p[i]);
    for(let i=start;i<this.p.length;i+=9) this.bottom[i/9]=low;
    return this;
  }
}
// 原始三角形顺序供碰撞和屋顶高度索引使用。渲染按区域分组，
// 让相机和太阳的视锥各自剔除整片看不到的建筑。
function addBuildingRegions(scene,builder){
  const geometry=builder.geometry(),p=geometry.attributes.position.array;
  const cells=new Map(),side=1280;
  for(let i=0;i<p.length;i+=9){
    const x=Math.floor((p[i]+p[i+3]+p[i+6])/(3*side));
    const z=Math.floor((p[i+2]+p[i+5]+p[i+8])/(3*side));
    const key=x+256*z;
    let cell=cells.get(key);
    if(!cell) cells.set(key,cell={indices:[],bounds:new THREE.Box3()});
    const a=i/3;
    cell.indices.push(a,a+1,a+2);
    for(let j=i;j<i+9;j+=3){
      cell.bounds.expandByPoint(_v.fromArray(p,j));
    }
  }
  for(const {indices,bounds} of cells.values()){
    const tile=new THREE.BufferGeometry();
    for(const [key,attr] of Object.entries(geometry.attributes)) tile.setAttribute(key,attr);
    tile.setIndex(indices);
    // Three.js 默认对整个共享顶点缓冲求包围球，此处只包住该区实际引用的顶点。
    tile.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
    const mesh=new THREE.Mesh(tile,MAT);
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
}

class BuildingBuilder extends SolidGeometry {
  constructor() {
    super();
    this.blocks = new Map();
    this.decks=[]; this.ponds=[];
    this.upper = new GeoBuilder();
    this.flight = new GeoBuilder();
    this.collision = new SolidGeometry();
    this.lawnFloor=new SolidGeometry();
    this.lawnFloor.patches=[];
    this.plants = new Map();
    this.plantSamples = {};
  }
  // 每块绿地沿用原盒体。局部坐标以长边为横轴，使条带对齐边界。
  lawn(w,h,d,x,y,z,color){
    const floor=this.localBuilder(this.lawnFloor,x,y,z,0);
    const start=floor.p.length,c=Math.cos(floor.ry),s=Math.sin(floor.ry);
    floor.box(w,h,d,0,0,0,color);
    for(let i=start;i<floor.p.length;i+=3){
      const dx=floor.p[i]-floor.ox,dz=floor.p[i+2]-floor.oz;
      const u=(dx*c-dz*s)/floor.unit,v=(dx*s+dz*c)/floor.unit;
      if(w>=d) floor.patches.push(u,v,w*.5,d*.5);
      else floor.patches.push(v,u,d*.5,w*.5);
    }
  }
  // 参数相对当前建筑原点，y 为可通行顶面，slope 为沿局部 X 的坡度。
  deck(w,l,x,y,z,angle=0,slope=0,steps=0,lip=0) {
    const c=Math.cos(this.ry), s=Math.sin(this.ry);
    this.decks.push({x:this.ox+c*x+s*z,z:this.oz+c*z-s*x,y:this.oy+y,
      hw:w/2,hl:l/2,range:(w+l)/2+lip,c:Math.cos(this.ry+angle),s:Math.sin(this.ry+angle),slope,steps,lip});
  }
  // 桩顶按桥面定位，桩底按旋转后的柱脚外缘取最低地面，伸入河床半米。
  pile(radius,x,top,z,color,segments=6) {
    const c=Math.cos(this.ry),s=Math.sin(this.ry);
    const wx=this.ox+(c*x+s*z)*this.unit,wz=this.oz+(c*z-s*x)*this.unit;
    let bed=getHeight(wx,wz);
    for(let i=0;i<segments;i++) {
      const a=this.ry+i*2*Math.PI/segments;
      bed=Math.min(bed,getHeight(wx+radius*this.unit*Math.sin(a),wz+radius*this.unit*Math.cos(a)));
    }
    const bottom=Math.min(top-.5,(bed-.5-this.oy)/this.unit);
    this.cyl(radius,radius,top-bottom,x,bottom,z,color,segments);
  }
  pond(r) { this.ponds.push({x:this.ox,z:this.oz,r}); }
  plant(species,x,y,z,s,ry=0) {
    if(!this.plants.has(species)) this.plants.set(species,[]);
    const stem={x,y,z,s,ry,tint:0.94+0.08*Math.cos(x+z)};
    this.plants.get(species).push(stem);
    const r=(species==='bamboo'?0.18:0.51)*s;
    this.collision.at(x,y,z).cyl(r,r,3*s,0,0,0,P.trunk,6);
    this.flight.at(x,y,z).cyl(r,r,(species==='bamboo'?10.6:10)*s,0,0,0,P.trunk,6);
    return stem;
  }
  addPlants(scene) {
    for(const [name,items] of this.plants) {
      this.plantSamples[name==='willow'?'garden':name]??=items[0];
      if(sakuraKinds.has(name)){plantSakura(scene,name,items);continue;}
      if(name==='bamboo') this.bambooLeaves=fallingBambooLeaves(scene,items);
      plantForest(scene,name==='willow'?'garden':name,items);
    }
    this.plants.clear();
  }
  // 通道上方的结构保留全距离显示，不投影到二维障碍网格。
  localBuilder(builder,x,y,z,angle) {
    const c = Math.cos(this.ry), s = Math.sin(this.ry);
    return builder.at(this.ox+(c*x+s*z)*this.unit, this.oy+y*this.unit,
      this.oz+(c*z-s*x)*this.unit, this.ry+angle, this.unit);
  }
  overhead(x = 0, y = 0, z = 0, angle = 0) {
    return this.localBuilder(this.upper,x,y,z,angle);
  }
  detail(x = 0, y = 0, z = 0, angle = 0) {
    const key = Math.round(this.ox / 320) + ',' + Math.round(this.oz / 320);
    if (!this.blocks.has(key)) this.blocks.set(key, new GeoBuilder());
    return this.localBuilder(this.blocks.get(key),x,y,z,angle);
  }
  addDetails(scene) {
    this.cityKit?.finish();
    if (this.upper.p.length) addBuildingRegions(scene,this.upper);
    this.roofPoints=this.upper.p;
    for(const n of this.flight.p) this.roofPoints.push(n);
    this.flight=null;
    this.upper = null;
    const meshes = [];
    for (const block of this.blocks.values()) {
      const mesh = block.mesh(MAT, false);
      mesh.geometry.computeBoundingSphere();
      scene.add(mesh);
      meshes.push(mesh);
    }
    this.blocks.clear();
    return meshes;
  }
}

function panel(b, a, p, q, r, color) {
  b.tri(a, p, q, color).tri(a, q, r, color);
}

// 斜梁、屋脊、栏杆共用。方梁沿局部 Z 轴延伸。
function beam(b, a, end, width, color, height = width) {
  const [x, y, z] = a, dx = end[0]-x, dy = end[1]-y, dz = end[2]-z;
  b.add(new THREE.BoxGeometry(width, height, Math.hypot(dx, dy, dz)), color,
    b.xf(x+dx/2, y+dy/2, z+dz/2, Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))));
}

// 拱腹、拱肩与分块券石。拱脚位于 y，rise 为拱高。
function arcade(b, x, y, z, radius, rise, depth, stone, trim, pointed = false) {
  const n = 12, band = Math.min(radius*0.22, 0.48), top = y+rise+band;
  const point = (i, offset, face) => {
    const t = (i/n - 0.5)*Math.PI;
    const u = Math.sin(t);
    const v = pointed ? Math.sqrt(Math.max(0, 1-(u*u+Math.abs(u))/2)) : Math.cos(t);
    return [x+(radius+offset)*u, y+(rise+offset)*v, face];
  };
  for (let i = 0; i < n; i++) {
    const front = z+depth/2, back = z-depth/2;
    panel(b, point(i,0,back), point(i+1,0,back), point(i+1,0,front), point(i,0,front), trim);
    for (const sign of [-1, 1]) {
      const face = z+sign*depth/2;
      const a = point(i,0,face), p = point(i+1,0,face);
      panel(b, a, p, [p[0],top,face], [a[0],top,face], stone);
      const f = face+sign*0.035;
      panel(b, point(i,0,f), point(i+1,0,f), point(i+1,band,f), point(i,band,f),
        i%2 ? trim : trim.clone().multiplyScalar(0.86));
    }
  }
}

// 窗洞阴影、分格玻璃与突出墙面的石窗台。只让玻璃在夜间发光。
function casement(b, x, y, z, w, h, frame, bars = 1, lit = true) {
  const rect = (g, cx, cy, cz, width, height, color) => {
    const l = cx-width/2, r = cx+width/2;
    panel(g, [l,cy,cz], [r,cy,cz], [r,cy+height,cz], [l,cy+height,cz], color);
  };
  rect(b, x, y-0.12, z+0.025, w+0.38, h+0.32, col(0x352f2a));
  rect(b, x, y, z+0.05, w, h, col(0x416173));
  rect(b, x, y+h*0.62, z+0.06, w, h*0.38, col(0x7797a5));
  if (lit) rect(GLOW.at(b.ox,b.oy,b.oz,b.ry), x,y,z+0.075,w,h,P.white);
  for (let i = 0; i <= bars+1; i++) rect(b, x-w/2+i*w/(bars+1), y-0.05, z+0.11, 0.1, h+0.12, frame);
  rect(b, x, y+h*0.62, z+0.12, w+0.15, 0.1, frame);
  b.box(w+0.56, 0.16, 0.43, x, y-0.19, z+0.14, frame);
}

function archedWindow(b, x, y, z, w, h, trim, glass) {
  const r = w/2, spring = y+h-r;
  b.box(w, h-r, 0.24, x, y, z, glass);
  for (let i = 0; i < 8; i++) {
    const at = a => [x+r*Math.cos(a), spring+r*Math.sin(a), z+0.12];
    b.tri([x,spring,z+0.12], at(i*Math.PI/8), at((i+1)*Math.PI/8), glass);
  }
  b.add(new THREE.TorusGeometry(r+0.06, 0.13, 4, 10, Math.PI), trim, b.xf(x, spring, z+0.15));
  for (const dx of [-r, 0, r]) b.box(dx ? 0.18 : 0.09, h-r, 0.2, x+dx, y, z+0.16, trim);
  b.box(w+0.55, 0.19, 0.46, x, y-0.18, z+0.1, trim);
  b.box(w, 0.12, 0.16, x, spring-0.08, z+0.17, trim);
}

// 以四条檐线向屋脊插值。坡面上段陡、下段缓，角部逐渐起翘。
// 细部跟随原屋坡的四段折线。筒瓦两侧明暗分开，檐口压一层弧形封边。
function roofCourses(g,point,count,color,ridge){
  const lip=color.clone().multiplyScalar(1.36),shade=ridge.clone().multiplyScalar(.8);
  const raised=(u,t,h)=>{
    const p=point(u,t);
    p[1]+=h;
    return p;
  };
  for(let i=0;i<count;i++){
    const a=2*i/count-1,b=2*(i+1)/count-1;
    for(let j=0;j<4;j++){
      const t=j/4,v=t+.25;
      for(const u of [a+(b-a)*.25,a+(b-a)*.75]){
        const l=u-.078*(b-a),r=u+.078*(b-a);
        const p=raised(u,t,.107),q=raised(u,v,.107);
        panel(g,raised(l,t,.023),p,q,raised(l,v,.023),lip);
        panel(g,p,raised(r,t,.023),raised(r,v,.023),q,color);
      }
      // 瓦片搭接线限制在原屋面分段内。
      const at=(u,k)=>{
        const p=point(u,t),q=point(u,v);
        return [lerp(p[0],q[0],k),lerp(p[1],q[1],k)+.041,lerp(p[2],q[2],k)];
      };
      panel(g,at(a,.48),at(b,.48),at(b,.54),at(a,.54),shade);
    }
    panel(g,raised(a,-.006,.015),raised(b,-.006,.015),raised(b,-.006,-.08),raised(a,-.006,-.08),lip);
  }
}

function tiledRoof(b, y, w, d, topW, topD, h, color, ridge, lift = 1.1, courses=false) {
  const detail = b.detail();
  const dark = color.clone().multiplyScalar(0.78);
  for (let side = 0; side < 4; side++) {
    const across = side%2 === 0, sign = side < 2 ? 1 : -1;
    const point = (u, t) => {
      const x = lerp(w,topW,t)/2, z = lerp(d,topD,t)/2;
      const py = y+h*t*(0.48+0.52*t)+lift*Math.pow(u,4)*(1-t)**2;
      return [sign*x*(across ? u : 1), py, sign*z*(across ? 1 : -u)];
    };
    const count = Math.max(8, Math.round((across ? w : d)/1.15));
    if(courses) roofCourses(detail,point,count,color,ridge);
    for (let i = 0; i < count; i++) {
      const u = 2*i/count-1, next = 2*(i+1)/count-1;
      const a = point(u,0), p = point(next,0);
      panel(b, a,p,[p[0],p[1]-0.34,p[2]],[a[0],a[1]-0.34,a[2]],ridge);
      for (let j = 0; j < 4; j++) {
        const t = j/4, t1 = (j+1)/4;
        const start = point(u,t), end = point(u,t1);
        panel(b, start,point(next,t),point(next,t1),end,i%3 === 1 ? dark : color);
        if (!i) beam(b,start,end,0.39,ridge);
        else if (i%2 === 0) beam(detail,start,end,0.105,ridge);
      }
    }
  }
  b.box(topW,0.42,topD,0,y+h-0.42,0,color);
  b.box(w*0.89,0.42,d*0.89,0,y-0.48,0,ridge);
  // 封住出檐底面
  for (const s of [-1,1]) {
    for (let i = -8; i < 8; i++) {
      const edge = u => [u*w/2,y-0.34+lift*u**4,s*d/2];
      const end = u => [s*w/2,y-0.34+lift*u**4,u*d/2];
      b.tri([0,y-0.32,0],edge(i/8),edge((i+1)/8),dark);
      b.tri([0,y-0.32,0],end(i/8),end((i+1)/8),dark);
    }
  }
}

// 台地聚落以广场为中心，阶梯退台屋顶沿等高线展开。
function buildMesaTown(b,s) {
  const earth=col(0xb66642), sand=col(0xd49664), cream=col(0xf0c493), wood=col(0x573721);
  b.at(s.x,s.h,s.z);
  b.cyl(41,41,0.3,0,-0.21,0,col(0xc47e54),24);
  const homes=[[-42,-12,1.16,2],[-27,-35,0.54,3],[0,-38,0,4],[29,-32,-0.7,3],
    [44,-8,-1.38,2],[38,21,-2.04,2],[8,37,Math.PI,1],[-21,32,2.56,2]];
  for (const [x,z,angle,floors] of homes) {
    b.at(s.x+x,s.h-0.33,s.z+z,angle);
    for (let j=0;j<floors;j++) {
      const w=22-j*3.6, d=18-j*3.4, y=j*5.26, cz=-j*1.55, front=cz+d/2;
      b.box(w,5.3,d,0,y,cz,j%2 ? sand : earth);
      b.box(w+0.35,0.31,d+0.38,0,y+5.12,cz,cream);
      const f=b.detail();
      for (let k=-1;k<=1;k++) {
        const u=k*w*0.316;
        f.box(2.04,k ? 1.88 : 3.54,0.23,u,y+(k ? 1.98 : 0.23),front+0.03,wood);
        f.box(2.48,0.19,0.46,u,y+3.79,front+0.1,cream);
      }
      for (let k=-4;k<=4;k++) f.box(0.21,0.22,1.33,k*w/10,y+4.65,front,wood);
      for (const sign of [-1,1]) {
        f.box(0.38,0.56,d,sign*(w/2-0.16),y+5.39,cz,sand);
        for (let k=-1;k<=1;k++) f.box(0.24,1.74,1.61,sign*w/2,y+2,cz+k*d/3,wood);
      }
      if (j>0) {
        const ladder = b.detail();
        for (const dx of [-0.65,0.65]) beam(ladder,[dx+3,y-5.1,front+1.66],[dx+3,y+1.44,front+0.1],0.15,wood);
        for (let k=0;k<10;k++) ladder.box(1.52,0.13,0.21,3,y-4.64+k*0.56,front+1.53-k*0.133,wood);
      }
    }
  }
  b.at(s.x,s.h,s.z);
  for (let i=0;i<3;i++) b.cyl(10-i*1.3,10.5-i*1.3,0.55,0,i*0.55,0,i%2 ? cream : earth,18);
  b.cyl(5,5,0.24,0,1.65,0,wood,18);
}

// 稀树草原院落，围绕中央树荫留出通向牧场的缺口。
function buildGrassVillage(b,s,scene) {
  const ochre=col(0xbd6339), lime=col(0xf4d8b0), reed=col(0xb9863e);
  const rng=mulberry32(510);
  b.at(s.x,s.h,s.z);
  const yard=new GeoBuilder().at(s.x,s.h,s.z);
  yard.cyl(61,62,.36,0,-.28,0,col(0xbd955c),48);
  relicMesh(scene,yard,'村寨 · 夯土地坪',0);
  b.cyl(0.74,1.32,9,0,0,0,P.woodD,8);
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3, x=Math.sin(a)*5,z=Math.cos(a)*5;
    beam(b,[0,6,0],[x,10,z],0.7,P.woodD);
    b.ball(7.28,x,10+rng()*2,z,i%2 ? col(0x75973a) : col(0x567636),1,0.4,1,1);
  }
  for (let i=0;i<16;i++) {
    if (i===2 || i===9) continue;
    const a=i*Math.PI/8, r=39+16*(i%2), w=5.2+rng()*2.2;
    b.at(s.x+Math.sin(a)*r,s.h-0.2,s.z+Math.cos(a)*r,a+Math.PI);
    // 篱笆夯土墙和向心木门，墙裙用三角带、菱形和彩泥交替围合。
    const earth=[ochre,col(0xc78249),col(0xb85f37),col(0xd7995d)][i%4];
    const ink=col(0x513026),fiber=col(0xd8ad60), straw=col(0xa67537);
    const ht=4.94+rng()*1.3,peak=w*(.88+rng()*.41);
    const d=b.detail();
    b.cyl(w,w+.32,ht,0,0,0,earth,32);
    b.cyl(w+.38,w+.54,.67,0,0,0,ink,32);
    for(const y of [.69,1.04,ht-1.57,ht-.42]) d.cyl(w+.39-y*.054,w+.4-y*.054,.15,0,y,0,lime,32);
    for(let j=0;j<36;j++) {
      d.at(b.ox,b.oy,b.oz,b.ry);
      const a=j*Math.PI/18;
      const vert=(t,y)=>[Math.sin(a+t)*(w+.41-y*.052),y,Math.cos(a+t)*(w+.41-y*.052)];
      d.tri(vert(-.086,ht-1.43),vert(0,ht-.49),vert(.086,ht-1.43),j%2?ink:lime);
      if(j%3===0 && j!==0) {
        const p=vert(0,.3),q=vert(0,ht+.04);
        beam(d,p,q,.177,P.woodD);
        beam(d,q,vert(0,ht-1.24).map((v,k)=>k===1?v:v*1.16),.122,P.wood);
      }
      if(j===9||j===27||j===18) {
        const face=b.detail(0,0,0,a);
        face.box(1.74,1.49,.14,0,1.92,w+.23,ink);
        for(let k=-2;k<=2;k++) face.box(.093,1.51,.15,k*.32,1.92,w+.35,P.woodL);
        face.box(2.04,.23,.6,0,1.82,w+.31,P.woodD);
      }
    }
    b.at(s.x+Math.sin(a)*r,s.h-.2,s.z+Math.cos(a)*r,a+Math.PI);
    const face=b.detail();
    face.box(2.82,3.82,.38,0,.2,w+.39,ink);
    for(let k=-3;k<=3;k++) face.box(.334,3.49,.22,k*.341,.23,w+.54,k%2?P.wood:P.woodD);
    for(const y of [.7,2.84,3.74]) face.box(2.8,.18,.3,0,y,w+.59,P.woodL);
    for(const sign of [-1,1]) {
      b.cyl(.111,.164,3.9,sign*1.83,.12,w+2.65,P.woodD,8);
      beam(face,[sign*1.83,3.96,w+2.65],[sign*1.83,4.56,w],.19,P.woodD);
    }
    for(let n=-15;n<=15;n++) beam(face,[n*.15,4.57,w-.25],[n*.15,3.77,w+3.18+rng()*.28],.18,n%3?straw:fiber,.28);
    b.cyl(.23,w+1.82,peak,0,ht-.24,0,reed,34);
    for(let j=0;j<144;j++) {
      const angle=j*Math.PI/72;
      const tip=(a,t,h)=>[Math.sin(a)*t,h,Math.cos(a)*t];
      const radius=w+1.86+rng()*.47;
      const bottom=ht-.52+rng()*.42;
      d.at(b.ox,b.oy,b.oz,b.ry);
      d.tri(tip(angle-.029,radius,bottom),tip(angle+.029,radius,bottom+.07),
        tip(angle,.28,ht+peak-.09),[straw,fiber,reed,P.hay][Math.floor(rng()*4)]);
      if(!(j%3)) beam(d,tip(angle,radius,bottom-.18),tip(angle,radius*.51,ht+peak*.48),.064,straw);
    }
    for(let j=1;j<=3;j++) {
      const t=j/4;
      d.cyl((w+2.3)*(1-t)+.08,(w+2.3)*(1-t)+.18,.145,0,ht-.31+t*peak,0,P.woodD,40);
    }
    b.cyl(.18,.45,1.16,0,ht+peak-.49,0,P.woodD,10);
    d.cyl(.52,.28,.59,0,ht+peak+.44,0,fiber,14);
    // 门旁陶罐与藤编盛粮筐。
    for(let j=0;j<3;j++) {
      const u=2.88+j*.71,z=w+.76-j*.49;
      d.ball(.46,u,.75,z,j%2?fiber:ochre,1,1.28,1,1);
      d.cyl(.31,.22,.21,u,1.23,z,ink,12);
      d.cyl(.34,.31,.1,u,1.41,z,lime,12);
    }
  }
  for(let i=0;i<5;i++) {
    const a=.35+i*1.29;
    b.at(s.x+Math.sin(a)*23,s.h,s.z+Math.cos(a)*23,a);
    for(const x of [-1.28,1.28]) for(const z of [-1.28,1.28]) b.cyl(.18,.24,1.84,x,0,z,P.woodD,7);
    b.cyl(2.33,1.97,3.47,0,1.28,0,reed,24);
    for(let j=0;j<11;j++) b.detail().cyl(2.05+j*.035,2.065+j*.035,.073,0,1.43+j*.313,0,P.woodD,24);
    b.cone(3.01,2.22,0,4.73,0,P.hay,20);
    b.box(1.11,1.34,.19,0,2.24,2.29,P.woodD);
  }
}

// 游戏和建筑预览共用同一批模型及摆放坐标。
function buildCreekBridge(b) {
  const {x,z,height,angle}=CREEK_BRIDGE;
  const stone=col(0xaba696),cap=col(0xddd2b7),trim=col(0x874c35);
  b.at(x,height,z,angle);
  b.deck(12,196,0,0,0);
  b.box(12,1.25,196,0,-1.28,0,stone);
  for(const side of [-1,1]) {
    // 桥脚在两岸的高处，跨中为船桅留出净空。
    b.box(12,13,7,0,-14,side*72,stone);
    b.box(12.6,1.1,9,0,-2.35,side*72,cap);
    const rail=side*5.74;
    b.box(.45,.34,196,rail,-.03,0,cap);
    b.box(.26,.22,196,rail,1.12,0,trim);
    for(let j=-16;j<=16;j++) {
      b.box(.46,1.44,.46,rail,0,j*6,stone);
      b.box(.61,.2,.61,rail,1.44,j*6,cap);
    }
    for(let j=-16;j<16;j++) {
      const depth=1+8*Math.pow((j+.5)/16,4);
      b.box(.56,depth,4.5,side*5.6,-depth-1.2,(j+.5)*4.5,cap);
    }
  }
}

// 青溪源头的悬挑岩顶不能用单层高度场表示。洞腹、崖面和峰肩共用断面，
// 外圈向下插入两岸，水道下方继续使用原河床碰撞。
function buildQingxiCave(b,scene) {
  const {x,z,depth}=QINGXI_CAVE, y=KARST.level;
  const rng=mulberry32(81624);
  b.at(x,y,z);
  const rock=b.overhead();
  const shell=new GeoBuilder().at(x,y,z);
  const limestone=col(0x858977), wet=col(0x414d49), moss=col(0x597344);
  const steps=44;
  // 每层依次为横向半径、拱高、进深、岩色亮度。
  const profile=[
    [17,23,depth+17,.07],[18,24,depth,.13],[19,23,19,.23],
    [20,24,10,.34],[21,24,3,.5],[22,25,0,.73],
    [26,28,-2,.9],[30,30,-1,1],[34,33,2,.97],
    [39,37,7,1],[43,41,14,1],[47,46,23,1],
    [49,50,34,1],[51,54,45,1],[52,56,56,1],[52,48,70,1]
  ];
  let prev;
  for(const [j,[rx,ry,back,shade]] of profile.entries()) {
    const row=[];
    for(let i=0;i<=steps;i++) {
      const a=Math.PI*i/steps,c=Math.cos(a),s=Math.sin(a);
      const fold=1+.055*Math.sin(7*a+.4)+.04*Math.sin(13*a)+.021*Math.cos(23*a);
      const u=c*rx*fold+2.7*s+.76*(rng()-.5);
      const h=s*ry*fold-4+1.4*(rng()-.5);
      const d=back+2.2*Math.sin(5*a)+1.25*Math.cos(17*a)+1.5*(rng()-.5);
      const p=[u,h,-d];
      row.push(p);
      if(!i || !prev) continue;
      const color=wet.clone().lerp(col(0x879783),smoothstep(3,7,j));
      if(j>=8) color.lerp(moss,.67*smoothstep(9,14,j)*(.45+.55*Math.sin(a*19)));
      color.multiplyScalar(shade*(.86+rng()*.24));
      panel(shell,prev[i-1],prev[i],p,row[i-1],color);
    }
    if(!prev) for(let i=1;i<=steps;i++)
      shell.tri(row[i-1],row[i],[0,-5,-depth-17],col(0x101c1b));
    prev=row;
  }
  const slope=scene.getObjectByName('青溪峰林 · 溶蚀山脊');
  if(slope) {
    const mat=slope.material.clone();
    mat.onBeforeCompile=slope.material.onBeforeCompile;
    mat.side=THREE.DoubleSide;
    const cliff=shell.mesh(mat),geo=cliff.geometry,n=geo.attributes.position.count;
    const cover=new Uint8Array(n*3),empty=new THREE.BufferAttribute(new Uint8Array(n),1,true);
    for(let i=0;i<n;i++) cover[i*3+1]=255;
    geo.setAttribute('cover',new THREE.BufferAttribute(cover,3,true));
    geo.setAttribute('sand',empty);
    geo.setAttribute('sandstone',empty);
    cliff.name='青溪 · 溶洞';
    scene.add(cliff);
    for(const v of shell.p) b.flight.p.push(v);
  } else {
    for(const v of shell.p) rock.p.push(v);
    for(const v of shell.c) rock.c.push(v);
  }
  // 洞檐的短钟乳石、蔓生灌丛和岸边冲刷出的碎岩。
  for(let i=0;i<36;i++) {
    const a=.44+rng()*2.24,len=.5+rng()**2*3.3;
    const u=19*Math.cos(a)+2.7*Math.sin(a),h=24*Math.sin(a)-4;
    rock.cyl(.52+rng()*.61,.06,len+2.5,u,h-len,-6-rng()*5,wet,6);
  }
  for(let i=0;i<44;i++) {
    const a=.5+rng()*2.14;
    const fold=1+.055*Math.sin(7*a+.4)+.04*Math.sin(13*a)+.021*Math.cos(23*a);
    const u=34*Math.cos(a)*fold+2.7*Math.sin(a);
    const h=33*Math.sin(a)*fold-4,d=2+2.2*Math.sin(5*a)+1.25*Math.cos(17*a);
    if(Math.sin(a*12)<-.2) continue;
    rock.ball(1+rng()*1.8,u,h,-d,moss,1.34,.75,1,1);
    for(let k=0;k<3;k++) {
      const l=1+rng()*4;
      rock.cyl(.26,.045,l,u+k*.39,h-l,-d+1.3,P.pine,5);
    }
  }
  for(const side of [-1,1]) for(let i=0;i<145;i++) {
    const u=side*(18+rng()*44),v=rng()*73-12;
    const h=getHeight(x+u,z+v)-y;
    if(h< -1.4 || h>23) continue;
    const r=(.35+3.35*rng()**2)*(1-.58*smoothstep(0,66,v));
    b.ball(r,u,h-.23*r,v,h<1?wet:limestone,1.24,.72+rng()*.52,1,1);
    if(h>1 && rng()<.4) rock.ball(r*.78,u,h+.46*r,v,moss,1.25,.84,1,1);
  }
}

function buildLandmarks(scene) {
  return finishStages(buildLandmarkStages(scene));
}

function* buildLandmarkStages(scene) {
  const places = new BuildingBuilder();
  buildQingxiCave(places,scene);
  // 岩顶只参与三维碰撞，保留洞口下方的通道。
  const caves=scene.getObjectByName('石柱溪 · 暗河岩洞');
  if(caves) for(const v of caves.geometry.attributes.position.array) places.flight.p.push(v);
  buildCreekBridge(places);
  yield [57,'建造城堡与湖畔村庄'];
  buildCastle(places, SITE.castle);
  buildTown(places, SITE.town);
  buildVillage(places, SITE.village);
  buildLakeVillage(places, SITE.lakeVillage);
  yield [58,'组装发射台与观测站'];
  places.launch=buildLaunchPad(places,SITE.launch,scene);
  buildSpaceResearch(places,SITE.research,scene);
  yield [59,'铺设镜湖新城街区'];
  yield* buildMetroStages(places,SITE.metro,scene);
  yield [60,'铺设体育场与球馆'];
  buildSportsCenter(places,SITE.sports,scene);
  yield [61,'修建镜湖城郊住宅'];
  buildMetroFringe(places,scene);
  yield [62,'搭建发电站'];
  buildNuclearStation(places,SITE.nuclear,scene);
  yield [63,'组装星梦影城游乐设施'];
  places.starlight=buildStarlight(places,SITE.starlight,scene);
  yield [64,'修建农庄与港口'];
  buildPagoda(places, SITE.pagoda);
  buildFarm(places,SITE.farm,scene);
  buildHarbor(places, SITE.harbor);
  buildBeach(places, SITE.beach);
  buildLighthouse(places, SITE.lighthouse);
  yield [65,'铺设跑道与航站楼'];
  buildRunway(places, SITE.runway);
  places.airportFlights=buildNorthAirport(places,SITE.northAirport,scene);
  yield [66,'搭建日式庭园与天守阁'];
  buildJapan(places, SITE.japan, scene);
  buildCastleTown(places, SITE.japan, scene);
  yield [67,'雕刻金字塔与沙漠神庙'];
  buildDesert(places, SITE.desert, scene);
  buildKarnak(places, SITE.karnak,scene);
  buildLuxor(places, SITE.luxor, scene);
  buildSimbel(places, SITE.simbel, scene);
  yield [68,'雕刻石窟与古城'];
  for(const site of GROTTOES) buildGrotto(places,site,scene);
  buildRome(places, SITE.rome);
  yield [69,'铺设中式园林与竹径'];
  buildChinaCourt(places,scene);
  buildCourtBamboo(places);
  buildChinaGarden(places, SITE.garden, scene);
  yield [70,'搭建祈年殿与水景'];
  const qiniandian=buildQiniandian(places,SITE.qiniandian,scene);
  const waterClock = buildHaiyan(places, SITE.haiyan, scene);
  const waterworks=buildDashuifa(places,SITE.dashuifa,scene);
  plantCourtGroves(places);
  yield [71,'修建高原与草原村落'];
  const fountain=buildMosque(places, SITE.mosque, scene);
  buildMesaTown(places, SITE.mesa);
  buildGrassVillage(places,SITE.savanna,scene);
  yield [72,'雕刻石像与山城'];
  buildRapaNui(places,scene,SITE.moai);
  buildKukulkan(places,scene,SITE.maya);
  buildMachuPicchu(places,scene,SITE.machu);
  yield [73,'塑造山岩与火山岛'];
  buildAlpineRocks(places,scene);
  buildIsland(places);
  const volcano = buildVolcano(places, scene);
  const mills = buildWindmills(places, SITE.windmill, scene);
  yield [74,'合并建筑模型'];
  addBuildingRegions(scene,places);
  const lawn=places.lawnFloor.mesh(parkLawnMaterial(),false);
  lawn.geometry.setAttribute('lawnPatch',new THREE.Float32BufferAttribute(places.lawnFloor.patches,4));
  lawn.name='园区 · 修剪草坪';
  scene.add(lawn);
  yield [75,'布置住宅与庭院绿植'];
  addVillas(places,scene);
  places.addPlants(scene);
  // 球场、城市道路和人工草坪单独渲染，仅在此并入地面碰撞和铺装索引。
  yield [76,'整理铺装与建筑轮廓'];
  for(const key of ['sportsFloor','metroFloor','lawnFloor']){
    const floor=places[key],floorStart=places.p.length/9;
    floor.bottom.forEach((y,i)=>places.bottom[floorStart+i]=y);
    for(const v of floor.p) places.p.push(v);
    places[key]=null;
  }
  // 渲染网格完成后才并入碰撞代理，避免简化外壳穿出雕塑。
  places.surfaceEnd=places.p.length;
  const first=places.p.length/9;
  places.collision.bottom.forEach((y,i)=>places.bottom[first+i]=y);
  for(const n of places.collision.p) places.p.push(n);
  places.collision=null;
  yield [77,'装配建筑细部'];
  const buildingDetails = places.addDetails(scene);
  return { places, launch:places.launch, volcano, mills, buildingDetails, waterClock, waterworks, fountain, qiniandian };
}
