/* 云端漫游 v1.0 · 吉萨金字塔、狮身人面像、骆驼与绿洲 */
'use strict';

// ---------- 沙漠 ----------
function pyramid(b, p, ground, index, scene) {
  const {x,z,base,height,rows}=p;
  b.at(x,ground,z);
  const body=new GeoBuilder().at(x,ground,z);
  const color=col(p.tint), granite=col(0xa76c56);
  const step=height/rows;
  const courses=index===1 ? Math.floor(rows*0.8) : rows-2;
  const rng=mulberry32(112+index);
  const d=b.detail();
  for (let i=0;i<courses;i++) {
    const w=base*(1-i/rows);
    const block=index===2 && i<rows*0.25 ? granite : color;
    const tint=block.clone().multiplyScalar(0.86+0.16*rng());
    body.box(w,step,w,0,i*step,0,tint);
    // 各面交错的石块色差，避免一整圈石墙只有水平条纹。
    for (let face=0;face<4;face++) {
      const onFace=(u,y)=>[[u,y,w/2+0.035],[w/2+0.035,y,-u],[-u,y,-w/2-0.035],[-w/2-0.035,y,u]][face];
      for (let u=-w/2+rng()*4;u<w/2;u+=4+rng()*3) {
        const v=Math.min(w/2,u+2+rng()*1.8);
        panel(d,onFace(u,i*step),onFace(v,i*step),onFace(v,(i+1)*step),onFace(u,(i+1)*step),
          tint.clone().multiplyScalar(0.78+rng()*0.44));
      }
    }
  }
  // 哈夫拉塔保留浅色包石，其余两座补齐最上方两层，塔尖准确落在目标高度。
  const w=base*(1-courses/rows);
  body.add(frustumGeo(w,w,.6,.6,height-courses*step),index===1?col(0xffe5b5):color,body.xf(0,courses*step,0));
  const mesh=body.mesh(MAT);
  mesh.name=p.name;
  scene.add(mesh);
  if (!index) {
    const entry=b.detail(3,7,-base/2+4.8,Math.PI);
    entry.box(3.2,2.6,0.48,0,0,0,P.dark);
    for (const side of [-1,1]) for (const h of [2.48,3.6])
      beam(entry,[0,h+1.5,-0.34],[side*3,h,0],1.21,P.stoneL,0.87);
  }
}

// 卧狮面朝正东。以纵向截面塑形，背脊在肩胛和后胯之间略微下沉。
function sphinx(b, x, y, z, ry, scene) {
  const g=new RockCarver(), rng=mulberry32(713);
  const stone=col(0xe7c995), sun=col(0xedcf9b), shade=col(0xc49c6c);
  const fissure=col(0x956d4e), lip=col(0xb68761);
  const sections=[
    [-26.8,2.1,2.6],[-26,4.5,4.6],[-23.2,6.3,6.3],[-19,6.7,7.1],
    [-16.5,6.3,6.85],[-13,5.4,6.2],[-10,5.0,5.9],[-7,4.9,5.98],
    [-4,5.1,6.21],[-1,5.5,6.85],[1.8,5.84,7.61],[4.5,5.61,8.34],
    [6.8,5.1,7.72],[8.9,4.65,6.46],[10.1,3.7,4.17],[10.7,2,2.1]
  ];
  const layer=[0,0.12,0.24,0.3,0.34,0.45,0.54,0.57,0.63,0.76,0.84,0.92,0.98,1];
  const taper=[1,1,0.98,0.91,0.97,0.99,0.94,0.90,0.97,0.91,0.83,0.68,0.48,0];
  for (const side of [-1,1]) {
    let prev;
    for (const [d,w,h] of sections) {
      const row=layer.map((v,i)=>[side*taper[i]*(w+0.22*Math.sin(d+i)),v*h,d]);
      if(prev) for(let i=0;i<layer.length-1;i++)
        panel(g,prev[i],prev[i+1],row[i+1],row[i],i===3||i===7?shade:stone);
      prev=row;
    }
    for(const [d,w,h] of [sections[0],sections.at(-1)]) {
      for(let i=1;i<layer.length;i++) panel(g,[0,h*layer[i-1],d],[side*w*taper[i-1],h*layer[i-1],d],
        [side*w*taper[i],h*layer[i],d],[0,h*layer[i],d],shade);
    }
    // 蜷起的后腿和不规则的水平补砌石层
    g.loft(side*4.46,-17,[[0,2.68,9.9],[1.12,2.73,9.8],[2.18,2.64,8.47,-0.3],
      [3.31,2.43,7.38,-0.92],[4.91,2.3,6.12,-1.2],[6.29,1.64,4.3,-1.6],
      [6.98,0.72,2.4,-1.81]],stone,28,0.85);
    const paw=side*4.08;
    g.loft(paw,14.6,[[0,2.34,12.43],[0.75,2.31,12.48],[1.6,2.22,12.23],
      [2.22,2.14,11.47,-0.31],[2.58,1.92,10.2,-1.21],[2.92,1.63,7.31,-3.14],
      [3.42,1.38,4.21,-5.44],[4.7,1.3,2.7,-7.87]],sun,36,0.44);
    for(let toe=0;toe<4;toe++) {
      const off=toe-1.5;
      const tx=paw+off*1.035, tz=25.96-.22*off*off;
      g.loft(tx,tz,[[0,.49,1.83],[.28,.51,1.94],[.78,.515,1.97],
        [1.23,.51,1.86],[1.62,.483,1.67,-.06],[1.95,.46,1.46,-.14],
        [2.16,.41,1.19,-.32],[2.32,.31,.95,-.62],[2.39,.17,.61,-.85]],stone,24,.73);
      // 趾端的浅弧刻痕顺着圆弧收进石面。
      g.cord([[-.36,.56,1.71],[-.23,.87,1.898],[0,.98,1.944],
        [.23,.87,1.898],[.36,.56,1.71]].map(([u,h,d])=>[tx+u,h,tz+d]),.031,shade,12);
    }
    for(let i=0;i<5;i++) {
      for(let d=6.2-(i%2)*0.72;d<24.8;) {
        const length=1.1+rng()*1.24;
        g.box(.32,.382,length-.038,side*(6.35-i*.055+rng()*.045),i*.407,d+length/2,
          stone.clone().lerp(shade,rng()*.41));
        d+=length;
      }
    }
    // 肩和胸
    g.loft(side*3.48,4.7,[[1.3,2.71,5.48],[3.1,2.62,5.27],[4.8,2.57,4.85],
      [6.4,2.37,4.27],[7.55,1.87,3.49],[8.37,1.17,2.6],[8.68,0.46,1.9]],stone,28);
  }
  g.cord([[-6.51,1.34,-12],[-7.16,1.42,-18],[-6.41,1.4,-23],
    [-4.1,1.24,-26.2],[0,1.16,-26.92],[3.1,1.44,-26.55]],0.43,shade);
  // 颈部被风沙侵蚀，头巾向两耳张开，向后收成束。
  g.loft(0,5.55,[[5.3,4.8,4.48],[7.24,4.38,4.26],[8.3,3.72,3.68],
    [8.73,3.42,3.38],[9.3,3.37,3.17],[10.3,3.65,3.16],
    [11.15,4.05,3.24],[12.18,4.28,3.33],[13.42,4.47,3.4],
    [14.13,3.71,3.13,0.25],[14.78,2.7,2.86,0.47],[15.18,1.79,2.07,0.62]],stone,36,0.78);
  // 面部用同一张曲面雕出下颌、颧骨、眼窝与唇峰，正面朝 +Z。
  const ochre=col(0xd8b17e), patina=col(0xb48a60), cut=col(0x78523b);
  function profile(rows,h) {
    let i=1;
    while(i<rows.length-1 && h>rows[i][0]) i++;
    const a=rows[i-1], b=rows[i], t=clamp((h-a[0])/(b[0]-a[0]),0,1);
    return a.map((v,j)=>lerp(v,b[j],t));
  }
  const jaw=[[9.25,.55,9.22],[9.39,1.02,9.91],[9.58,1.34,10.21],
    [9.84,1.57,10.3],[10.18,1.76,10.18],[10.68,1.95,10.2],[11.32,2.14,10.13],
    [11.78,2.22,10.09],[12.35,2.17,10.14],[12.96,2.13,10.08],[13.55,2.07,9.95]];
  const bell=t=>Math.exp(-t*t);
  const lipLine=u=>10.55+.054*(u/.91)**2-.025*bell((u-.28)/.19);
  function face(x,h) {
    const [,w,front]=profile(jaw,h), u=Math.abs(x);
    const curve=Math.sqrt(Math.max(0,1-(x/w)**2));
    const socket=bell((u-.91)/.68)*bell((h-12.03)/.34);
    const cheek=bell((u-1.19)/.67)*bell((h-11.51)/.43);
    const brow=bell((u-.89)/.84)*bell((h-12.46-.09*bell((u-.9)/.52))/.19);
    const mouth=lipLine(u);
    const lips=bell((h-mouth-.105)/.115)*(.2+.06*bell((u-.26)/.14))+
      .26*bell((h-mouth+.11)/.13)-.07*bell((h-mouth)/.04);
    const depth=.19*cheek-.205*socket+.17*brow+.16*bell(u/.34)*bell((h-12.15)/.5)
      +lips*bell((u/.84)**2)+.07*bell(u/.78)*bell((h-10.75)/.47);
    return 8.12+(front-8.12+depth)*curve**.65;
  }
  let last;
  for(let j=0;j<=80;j++) {
    const h=9.25+j*4.3/80, [,w]=profile(jaw,h);
    const row=[];
    for(let i=0;i<=64;i++) {
      const x=w*Math.sin(Math.PI*(i/64-.5));
      row.push([x,h,face(x,h)]);
      if(last && i) {
        const u=Math.abs(x), shadow=bell((u-.92)/.78)*bell((h-12.04)/.39);
        const tint=sun.clone().lerp(shade,.58*shadow+.47*bell((h-10.55)/.23)*bell(u/.89));
        panel(g,last[i-1],last[i],row[i],row[i-1],tint);
      }
    }
    if(!last) for(let i=1;i<row.length;i++) g.tri([0,h,8],row[i-1],row[i],shade);
    last=row;
  }
  for(const s of [-1,1]) {
    // 头巾从太阳穴展开，顺肩膀收束；压褶与侧边共用截面。
    const folds=[[7.45,2.05,3.68,8.93],[8.23,2.01,3.94,9.44],[9.5,1.8,3.75,9.27],
      [10.7,1.99,3.87,8.96],[11.96,2.33,4.36,8.64],[13.18,2.02,4.59,8.66],
      [13.65,1.77,4.27,8.66],[14.28,1.26,3.42,8.54],[14.78,.74,2.61,8.31]];
    let prev;
    const foldShade=stone.clone().lerp(ochre,.52);
    for(let j=0;j<=60;j++) {
      const [h,a,b,z]=profile(folds,7.45+7.33*j/60), ridge=j%2*.028;
      const row=[];
      for(let i=0;i<=12;i++) {
        const t=i/12;
        row.push([s*lerp(a,b,t),h-.19*t+.08*Math.sin(t*Math.PI),
          z+.17*Math.sin(t*Math.PI)-.48*t*t+ridge+.055*Math.cos(t*12.57)]);
      }
      row.push([s*(b+.08),h-.18,z-1],[s*(b-.16),h,5.63],[s*(a-.5),h,4.6],[s*(a-.38),h,z-.79]);
      if(prev) for(let i=0;i<row.length;i++) {
        const k=(i+1)%row.length;
        panel(g,prev[i],prev[k],row[k],row[i],i<=12 && j%2 ? foldShade : stone);
      }
      if(j===0 || j===60) for(let i=1;i<row.length-1;i++) g.tri(row[0],row[i],row[i+1],stone);
      prev=row;
    }
    g.ball(.52,s*2.36,11.8,8.91,ochre,.85,1.54,.74,3);
    g.ball(.34,s*2.42,11.86,9.21,patina,.72,1.45,.29,2);
    g.cord([[s*2.27,11.28,9.22],[s*2.57,11.57,9.29],[s*2.71,12.1,9.18],
      [s*2.51,12.46,9.13],[s*2.25,12.39,9.21],[s*2.23,12.05,9.27]],.086,sun,18);
    g.cord([[s*2.31,11.62,9.3],[s*2.5,11.97,9.32],[s*2.37,12.13,9.32]],.06,stone);
    // 杏仁形眼睑、眼角和眉弓均贴合颧骨曲率。
    const upper=[],lower=[],arch=[],crease=[];
    let edge;
    for(let j=0;j<=24;j++) {
      const t=j/24, u=.31+1.26*t, x=s*u, wave=Math.sin(Math.PI*t);
      const mid=11.975+.105*t, top=mid+.186*wave, bottom=mid-.14*wave;
      const z=face(x,mid)+.055+.1*wave;
      upper.push([x,top,z]); lower.push([x,bottom,z]);
      crease.push([x,top+.097,z-.009]);
      const ax=s*(.18+1.65*t), ah=12.43+.18*wave-.08*t;
      arch.push([ax,ah,face(ax,ah)+.016]);
      const row=[upper[j],[x,mid,z+.075*wave],lower[j]];
      if(edge) for(let i=0;i<2;i++) panel(g,edge[i],row[i],row[i+1],edge[i+1],stone);
      edge=row;
    }
    g.cord(upper,.047,cut,24);
    g.cord(lower,.036,patina,24);
    g.cord(crease,.049,sun,24);
    g.cord(arch,.071,patina,24);
    g.cord([[s*1.53,12.09,face(1.53,12.09)+.04],[s*1.71,12.12,face(1.71,12.12)],
      [s*1.86,12.16,face(1.86,12.16)]],.035,fissure);
  }
  // 额带环绕额头，中央只保留受损的蛇饰基座。
  g.loft(0,6.76,[[13.36,3.32,3.22],[13.52,3.5,3.19],[13.89,3.24,2.98],
    [14.36,2.91,2.59],[14.82,2.45,2.05],[15.14,1.67,1.51]],stone,48,.82);
  for(let i=0;i<3;i++) {
    const line=[];
    for(let j=-24;j<=24;j++) {
      const t=j/24;
      line.push([4.28*t,13.35+i*.106-.31*t*t,10.05-1.79*t*t-.043*i]);
    }
    g.cord(line,i===1?.078:.046,i===0?patina:stone,48);
  }
  g.loft(0,9.94,[[13.29,.14,.15],[13.54,.23,.24],[13.82,.18,.16,-.18],
    [13.98,.11,.12,-.32,.045]],ochre,12);
  // 保留不对称的断鼻和磨损的唇线。
  g.loft(0,10.08,[[11.05,.26,.15],[11.16,.43,.22,0,-.045],[11.36,.38,.26,.035,.04],
    [11.58,.285,.2,.025,-.04],[11.91,.26,.28,.025],[12.32,.23,.22],[12.53,.19,.12]],ochre,13,.79);
  const seam=[];
  for(let i=-16;i<=16;i++) {
    const x=i*.055,h=lipLine(Math.abs(x));
    seam.push([x,h,face(x,h)+.078*bell(x/.88)]);
  }
  g.cord(seam,.029,cut,32);
  g.loft(0,12.25,[[0,1.17,0.28],[1.96,1.17,0.28],[2.5,0.93,0.28],[2.82,0.53,0.28],[2.94,0.08,0.28]],lip,18,0.32);
  // 梦碑上部的翼日与对称卧狮，下部为分栏浅刻纹。
  g.box(2.48,.17,.73,0,0,12.25,fissure);
  g.box(2.34,.09,.67,0,.17,12.25,shade);
  g.cord([[-1.04,.26,12.498],[-1.04,1.91,12.498],[-.82,2.42,12.503],
    [0,2.824,12.517],[.82,2.42,12.503],[1.04,1.91,12.498],[1.04,.26,12.498]],.042,ochre,42);
  g.ball(.139,0,2.51,12.535,ochre,1,1,.37,2);
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) g.cord([[s*.12,2.57-i*.063,12.537],[s*.37,2.6-i*.08,12.531],
      [s*(.76-i*.066),2.437-i*.062,12.514]],.026,stone,9);
    g.ball(.17,s*.56,1.948,12.532,ochre,1.88,.68,.22);
    g.ball(.135,s*.358,2.119,12.536,stone,.85,1.12,.28);
    g.box(.79,.058,.035,s*.498,1.79,12.538,shade);
    g.box(.13,.055,.04,s*.254,2.114,12.547,ochre);
  }
  for(let i=0;i<9;i++) {
    const h=.34+i*.156;
    g.box(1.974,.014,.024,0,h,12.536,fissure);
    for(let j=0;j<17;j++) {
      const u=(j-8)*.112, c=rng()<.35?shade:fissure;
      if(rng()<.12) continue;
      g.relief(u,h+.037,12.537,.021,.079,c);
      g.relief(u,h+(rng()<.5?.052:.098),12.538,.073,.015,c);
      if(rng()<.5) g.relief(u+.031,h+.044,12.539,.012,.046,c);
    }
  }
  const mesh=g.mesh(nubianMaterial(true));
  mesh.position.set(x,y,z);
  mesh.rotation.y=ry;
  mesh.name='吉萨 · 狮身人面像';
  mesh.scale.setScalar(SPHINX.scale);
  scene.add(mesh);
  // 简化碰撞体藏在雕像内，爪间可以步行。
  b.flight.at(x,y,z,ry,SPHINX.scale).box(10,15.2,11,0,0,5,stone);
  b.flight.box(13,7.6,33,0,0,-8.2,stone);
  b=b.collision.at(x,y,z,ry,SPHINX.scale);
  b.box(10.7,4,33,0,0,-8.2,stone);
  for(const side of [-1,1]) b.box(4.3,1.55,22,side*4.08,0,16,stone);
  b.box(2,1.7,0.4,0,0,12.25,lip);
}

function camel(b, x, y, z, ry) {
  const C = col(0xc9a06a), CD = col(0xa9814f);
  b.at(x, y, z, ry);
  b.box(1.5, 1.6, 4.2, 0, 2.6, 0, C);
  b.ball(1.0, 0, 4.4, -0.4, CD, 0.9, 1, 1, 0);
  b.box(0.7, 2.6, 0.8, 0, 3.4, 2.2, C);
  b.box(0.8, 0.8, 1.7, 0, 5.6, 2.9, C);
  for (const [lx, lz] of [[-0.5, 1.5], [0.5, 1.5], [-0.5, -1.5], [0.5, -1.5]]) b.box(0.4, 2.6, 0.4, lx, 0, lz, CD);
}

// 枣椰的叶轴沿抛物线展开，两列羽片分别向外下垂。
function datePalmGeometry() {
  const g=new GeoBuilder();
  for(let j=0;j<24;j++) {
    const r=.51-.005*j;
    g.cyl(r+.04,r-.06,.35,0,j/3,0,col([0x91623b,0x795135,0x946d45][j%3]),9);
  }
  for(let j=0;j<21;j++) {
    const a=j*2.4,level=j%3,L=5.4-.75*level;
    const point=(u,v=0,drop=0)=>{
      const r=L*u;
      return [Math.cos(a)*r-Math.sin(a)*v,7.86+u*(3.6+level*1.85)-5.48*u*u-drop,Math.sin(a)*r+Math.cos(a)*v];
    };
    const leaf=col([0x35643a,0x548035,0x82a344][level]);
    for(let k=0;k<12;k++) {
      const u=k/12, w=.17+.69*Math.sin(Math.PI*u);
      const root=point(u),next=point(u+1/12);
      for(const side of [-1,1]) {
        const edge=point(u+.105,side*w,.42*w);
        g.tri(root,next,edge,leaf);
        g.tri(next,point(u+.164,side*w*.83,.61*w),edge,leaf);
      }
    }
  }
  for(let j=0;j<5;j++) {
    const a=j*1.257,x=.82*Math.cos(a),z=.82*Math.sin(a);
    beam(g,[0,7.9,0],[x,7.42,z],.075,P.wood);
    for(let k=0;k<11;k++) g.ball(.13,x+.17*Math.sin(k*2.4),7.44-.069*k,z+.17*Math.cos(k*2.4),
      col(k%2?0xc66724:0xe6a038),1,1.45,1,0);
  }
  return g.geometry();
}

// 吉萨台地上的浅泉。水色、滩地、植被和涉水边界共用同一条岸线。
function buildGizaOasis(b,scene,ox,y,oz) {
  const rng=mulberry32(7189), n=144, tau=2*Math.PI;
  const radius=a=>21+3.2*Math.cos(2*a+.38)+2.7*Math.sin(3*a-.8)+1.2*Math.cos(5*a)+.63*Math.sin(9*a);
  const point=(a,dr=0)=>[(radius(a)+dr)*Math.cos(a),(radius(a)+dr)*Math.sin(a)];
  const wet=new GeoBuilder(), land=new GeoBuilder();
  const edge=Array.from({length:n},(_,i)=>{
    const a=i*tau/n, r=radius(a), spread=6+2*Math.sin(5*a)+rng()*2;
    const p=(dist,h)=>[dist*Math.cos(a),h,dist*Math.sin(a)];
    return [p(0,.16),p(.53*r,.16),p(r-2.8,.16),p(r,.16),p(r+.86,.19),
      p(r+spread*.53,.14),p(r+spread,.082),p(r+spread+2+rng()*2,-.04)];
  });
  const colors=[0x086079,0x087f87,0x27b7ae,0x9bdbba,0xa68f56,0x819947,0xb4ae5f,0xe4bf82].map(col);
  for(let i=0;i<n;i++) {
    const a=edge[i],c=edge[(i+1)%n];
    for(let j=0;j<7;j++) {
      const batch=j<3?wet:land;
      const vertex=(p,k)=>{
        const tint=j<3?1:.88+.2*rng();
        const color=colors[k];
        batch.p.push(...p);
        batch.c.push(color.r*tint,color.g*tint,color.b*tint);
      };
      if(j) {vertex(a[j],j);vertex(c[j],j);vertex(c[j+1],j+1);}
      vertex(a[j],j);vertex(c[j+1],j+1);vertex(a[j+1],j+1);
    }
  }
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:65,specular:0x95d3db});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.oasisTime=WIND.time;
    shader.vertexShader='varying vec2 springXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n springXZ=position.xz;');
    shader.fragmentShader='varying vec2 springXZ; uniform float oasisTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float t=oasisTime;
      vec2 p=springXZ;
      p.x+=.32*sin(p.y*1.7+t)+.25*sin(p.x*.75-t);
      p.y+=.34*sin(p.x*1.8+.56*t)+.23*cos(p.y*1.95-.43*t);
      float a=sin(dot(p,vec2(1.35,4.3))-1.6*t);
      float b=sin(dot(p,vec2(-2.1,6.2))+1.25*t+.7*sin(2.*p.x));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.048*a,0.,.055*b));
      diffuseColor.rgb*=1.+.065*(a+b);
      diffuseColor.rgb+=vec3(.11,.18,.17)*smoothstep(1.65,2.38,a+b+.52*sin(3.25*p.x+1.7*p.y+t));
    `);
  };
  for(const [batch,material,name] of [[wet,mat,'泉水'],[land,MAT,'浅滩']]) {
    const mesh=batch.mesh(material,false);
    mesh.position.set(ox,y,oz);
    mesh.name='吉萨绿洲 · '+name;
    scene.add(mesh);
  }
  b.ponds.push({x:ox,z:oz,r:32,radiusAt:radius});
  b.at(ox,y,oz);
  const d=b.detail();
  const rocks=[0xba895c,0xd2a16d,0x99704c,0xe4bc80].map(col);
  const grass=[], reeds=[];
  // 保留南岸入口和西侧取水处。
  for(const [center,count] of [[.13,5],[.89,3],[2.61,4],[3.56,6],[4.36,3],[5.71,5]]) {
    for(let i=0;i<count;i++) {
      const a=center+(i-count/2)*.139,[x,z]=point(a,3+rng()*3+5*(i%2));
      b.plant('datePalm',ox+x,y,oz+z,.83+rng()*.96,rng()*tau);
    }
  }
  for(let i=0;i<90;i++) {
    const a=i*tau/90;
    if(Math.sin(a)>.78 || Math.cos(a)<-.975) {
      for(let k=0;k<8;k++) {
        const [x,z]=point(a+rng()*.12,1+rng()*6);
        grass.push({x:ox+x,y:y+.07,z:oz+z,s:.35+rng()*.46,ry:rng()*tau,tint:.82+rng()*.3});
      }
      continue;
    }
    const density=.5+.5*Math.cos(8*a+.8);
    for(let k=0;k<8+15*density;k++) {
      const reed=k<5 && density>.56;
      const [x,z]=point(a+rng()*.11,reed?rng()*1.45-.92:1+rng()*(3+density*4));
      (reed?reeds:grass).push({x:ox+x,y:y+.1,z:oz+z,s:.58+rng()*.72,ry:rng()*tau,tint:.72+rng()*.49});
    }
    if(density<.45) {
      for(let j=0;j<6;j++) {
        const [x,z]=point(a+rng()*.1,rng()*3-.5);
        const r=.14+rng()**3*1.07;
        d.ball(r,x,.12,z,rocks[j%4],1.24,.4+rng()*.47,.87,0);
      }
    }
    if(density>.86) {
      const [x,z]=point(a,-1.3-rng()*2.7);
      for(let k=0;k<5;k++) {
        const u=x+rng()*2,v=z+rng()*2;
        d.cyl(.2+rng()*.29,.23,.044,u,.17,v,col(k%2?0x457f44:0x6d9c42),10);
        if(k) continue;
        d.cyl(.03,.04,.27,u,.18,v,P.leafL,6);
        for(let j=0;j<9;j++) {
          const t=j*tau/9;
          d.ball(.12,u+.16*Math.cos(t),.44+.05*(j%2),v+.16*Math.sin(t),col(j%2?0xe5dfff:0x9ca8fc),1,1.55,1,0);
        }
        d.ball(.105,u,.57,v,P.gold,1,1,1,0);
      }
    }
  }
  for(const stand of [grass,reeds]) {
    const g=new GeoBuilder(), tall=stand===reeds;
    for(let i=0;i<11;i++) {
      const a=i*2.4,h=(tall?1.34:.58)*(.56+rng()*.65),c=Math.cos(a),s=Math.sin(a);
      const leaf=col((tall?[0x557336,0x88a63b,0xb5bd54]:[0x7c982d,0xb3ac47,0x59792a])[i%3]);
      g.tri([.17*c-.09*s,0,.17*s+.09*c],[.17*c+.09*s,0,.17*s-.09*c],[.54*c,h,.54*s],leaf);
    }
    if(tall) {
      g.cyl(.029,.045,1.55,0,0,0,col(0x809239),5);
      g.cyl(.055,.068,.39,0,1.48,0,col(0x86522f),6);
    }
    const material=windBend(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),true);
    scatter(scene,g.geometry(),material,stand,[]);
  }
  // 北岸歇脚棚，屋顶独立于通行碰撞，四根立柱落地。
  b.at(ox+9,y,oz-25,-.32);
  const roof=b.overhead(),camp=b.detail();
  for(const x of [-5,5]) for(const z of [-3,3]) {
    b.cyl(.15,.19,5.87,x,0,z,P.wood,8);
    for(const h of [1,4.86,5.08]) camp.cyl(.19,.19,.12,x,h,z,P.woodL,8);
  }
  for(const z of [-3,3]) roof.box(10.7,.22,.22,0,5.22,z,P.wood);
  for(let j=0;j<17;j++) {
    const x=(j-8)*.66,cloth=col([0xb54626,0xf1cc87,0x963822,0x753221][j%4]);
    const p=(side,z)=>[x+side*.33,5.15+.065*z*z-.38*(1-(x/5.6)**2),z];
    for(let z=-4;z<4;z++) panel(roof,p(-1,z),p(1,z),p(1,z+1),p(-1,z+1),cloth);
    for(const z of [-4,4]) roof.tri(p(-1,z),p(1,z),[x,p(1,z)[1]-.64,z],cloth);
  }
  camp.box(7,.06,4,0,.01,0,col(0x9b3924));
  for(const x of [-3,-2.72,2.72,3]) camp.box(.12,.02,4,x,.072,0,col(0xf7c268));
  for(let i=0;i<5;i++) {
    const x=3.8+rng()*1.3,z=1.8-i*.85,r=.38+rng()*.18,clay=col(i%2?0xb35c31:0xd68648);
    camp.ball(r,x,r,z,clay,1,1.23,1);
    camp.cyl(r*.43,r*.64,r*.62,x,r*1.91,z,clay);
    camp.cyl(r*.6,r*.6,.12,x,r*2.5,z,P.woodL);
    camp.cyl(r*.42,r*.42,.02,x,r*2.5+.12,z,P.dark);
  }
}

// 平行风蚀垄之间留出谷道。轮廓沿风向收窄，硬岩盖层伸出下方的软岩。
function buildYardangs(b,scene){
  const rng=mulberry32(78031),g=new GeoBuilder(),solid=b.collision.at(0,0,0);
  const layers=[[-.1,1.15,0xd7a169],[.13,.91,0xbf7649],[.26,.74,0x965032],
    [.32,.81,0xe0a361],[.39,.78,0xb66841],[.63,.69,0xc88250],
    [.73,.57,0x88462e],[.82,.55,0xa85d38],[.85,.68,0xe6ae70],
    [.96,.65,0xc18451],[1,.57,0xeac38b]];
  function ridge(u,v,width,length,height,tower){
    const [x,z]=yardangPoint(u,v),ground=getHeight(x,z);
    const yaw=YARDANG.ang+.14*(rng()-.5),c=Math.cos(yaw),s=Math.sin(yaw);
    const n=tower?13:24,phase=rng()*6.28,tint=.83+rng()*.29;
    const outline=Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n,shape=t=>Math.sign(t)*Math.pow(Math.abs(t),.73);
      const along=shape(Math.cos(a));
      const edge=.92+.09*Math.cos(5*a+phase)+.06*Math.sin(9*a)+.13*rng();
      return {across:shape(Math.sin(a))*edge*(tower?1:1-.31*along),
        along,wear:.035*Math.sin(3*a+phase)+.025*rng()};
    });
    let prev;
    for(const [level,radius,color] of layers){
      const ring=outline.map(({across,along,wear})=>{
        const dx=width*across*(radius+wear*level);
        const dz=length*(along*(.32+.68*radius)-(tower?.04:.28)*level);
        const px=x+c*dx+s*dz,pz=z-s*dx+c*dz;
        const top=ground+height*(level*(tower?1:1-.25*(along+1))+wear);
        const py=level<0?getHeight(px,pz)-2:lerp(getHeight(px,pz)+height*level,top,smoothstep(0,.56,level));
        return [px,py,pz];
      });
      if(prev) for(let i=0;i<n;i++){
        const j=(i+1)%n;
        panel(g,prev[i],prev[j],ring[j],ring[i],col(color).multiplyScalar(tint*(.92+.14*rng())));
      }
      // 地面碰撞只使用崖脚轮廓，飞行净空按各段真实崖面计算。
      if(level===.13) for(let i=0;i<n;i++){
        const a=ring[i],d=ring[(i+1)%n];
        const bottom=solid.p.length/9;
        solid.tri([x,ground+height,z],a,d,P.stoneD);
        solid.bottom[bottom]=ground-24;
      }
      prev=ring;
    }
    const peak=[x-s*length*(tower?.04:.28),ground+height*(tower?1:.76),z-c*length*(tower?.04:.28)];
    for(let i=0;i<n;i++) g.tri(peak,prev[i],prev[(i+1)%n],col(0xe6b679).multiplyScalar(tint));
  }
  for(const sign of [-1,1]) for(let row=0;row<3;row++){
    let v=-411+48*rng();
    while(v<365){
      const tower=rng()<.35,len=tower?13+13*rng():38+42*rng();
      const u=sign*(55+row*73+18*(rng()-.5));
      const h=22+43*rng(),w=tower?11+8*rng():17+8*rng();
      ridge(u,v+len,w,len,h,tower);
      if(!tower) ridge(u+sign*w*.84,v+len*.61,w*.52,len*.34,h*1.09,true);
      for(let j=0;j<9;j++){
        const [x,z]=yardangPoint(u+(j%2?1:-1)*w*(1+(.52*rng())),v+2*len*rng());
        const r=.37+rng()*1.27;
        g.ball(r,x,getHeight(x,z)-r*.19,z,col(j%2?0xab7045:0xcf905a),1.12,.72,1.38,0);
      }
      v+=2*len+18+rng()*44;
    }
  }
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.strata=SAND.noise;
    shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncliff=position;');
    shader.fragmentShader='uniform sampler2D strata; varying vec3 cliff;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      float weather=texture2D(strata,cliff.xz*.013).g;
      float bed=cliff.y+.85*sin(cliff.z*.055)+.48*sin(cliff.x*.14)+weather*.47;
      float grain=texture2D(strata,vec2(cliff.x+.67*cliff.z,bed)*vec2(.023,.19)).g;
      float bands=sin(bed*2.56+grain*1.8);
      diffuseColor.rgb*=.72+.38*weather+.31*(grain-.5)+.11*bands;
      `);
  };
  const mesh=g.mesh(mat);
  mesh.name=YARDANG.name;
  scene.add(mesh);
  const flight=b.flight.at(0,0,0);
  for(const n of g.p) flight.p.push(n);
}

function buildDesert(b,s,scene) {
  buildYardangs(b,scene);
  const rng=mulberry32(3141), y=s.h;
  const stone=col(0xdbb87c), ash=col(0xb68c5f);
  b.pyramids=GIZA;
  GIZA.forEach((p,i)=>pyramid(b,p,y,i,scene));
  sphinx(b,SPHINX.x,y,SPHINX.z,Math.PI/2,scene);
  // 狮身像围场与通向第二金字塔的石道。
  b.at(SPHINX.x,y,SPHINX.z,0,SPHINX.scale);
  for (const sign of [-1,1]) {
    for (let j=0;j<8;j++) {
      const h=.68+rng()*.8;
      if(sign===1 && (j===3 || j===4)) continue; // 南侧道路接入围场的开口
      b.box(7.9,h,2,-27+8*j,0,sign*15,stone);
    }
  }
  const a=GIZA[1], endX=SPHINX.x-31*SPHINX.scale, startX=a.x+a.base/2;
  const dx=endX-startX,dz=SPHINX.z-a.z;
  b.at(startX+dx/2,y,a.z+dz/2,Math.atan2(dx,dz));
  b.box(9,0.28,Math.hypot(dx,dz),0,0,0,stone);
  for (const side of [-1,1]) b.box(0.63,0.45,Math.hypot(dx,dz),side*4.4,0,0,ash);
  // 石砌墓群沿胡夫塔东面排列。
  for (let i=0;i<3;i++) for (let j=0;j<5;j++) {
    b.at(GIZA[0].x+GIZA[0].base/2+12+i*15,y,GIZA[0].z+12+j*23);
    b.add(frustumGeo(13,18,11,16,3+rng()*2),stone);
    b.box(2.4,2.6,0.55,0,0,8.87,ash);
  }
  buildGizaOasis(b,scene,s.x+110*DESERT_FACTOR,y,s.z-190*DESERT_FACTOR);
  for (const [cx,cz] of [[55,160],[67,156],[79,152],[91,148]]) camel(b,s.x+cx*DESERT_FACTOR,y,s.z+cz*DESERT_FACTOR,1.9);
  for (const [tx,tz,c] of [[130,103,0xd94f3d],[145,93,0x3f73bd],[153,110,0xf28c3e]]) {
    b.at(s.x+tx*DESERT_FACTOR,y,s.z+tz*DESERT_FACTOR);
    b.cone(6,5.4,0,0,0,col(c),8);
    b.box(2,2.6,0.4,0,0,5.2,P.dark);
  }
}
