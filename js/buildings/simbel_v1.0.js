/* 阿布辛贝大神庙。所有雕刻共用局部坐标系，正面朝 +Z，门道向 -Z。
   立面比例参考 Francisco Anzola, Abu Simbel Main Temple (2346939149)。 */
'use strict';

const NUBIA = {
  wall:col(0xc99b70), cliff:col(0xe2b583), pale:col(0xe6bc8e), figure:col(0xddae7d),
  cut:col(0x966945), accent:col(0xba8659), deep:col(0x693f28), shadow:col(0x482917)
};

// 水平截面给出高度、横向半径、进深半径、前后偏移和左右偏移。
// 允许非圆形轮廓，用于收细下颌、脚踝、鼻梁和双冠。
class RockCarver extends GeoBuilder {
  loft(x,z,sections,color,facets=20,exponent=1) {
    const shape=v=>Math.sign(v)*Math.abs(v)**exponent;
    let prev;
    for (const [y,w,d,front=0,shift=0] of sections) {
      const row=[];
      for (let i=0;i<facets;i++) {
        const a=i*2*Math.PI/facets;
        row.push([x+shift+w*shape(Math.sin(a)),y,z+front+d*shape(Math.cos(a))]);
      }
      for (let i=0;i<facets;i++) {
        const j=(i+1)%facets;
        if (prev) panel(this,prev[i],prev[j],row[j],row[i],color);
        else this.tri([x+shift,y,z+front],row[j],row[i],color);
      }
      prev=row;
    }
    const [h,,,dz=0,dx=0]=sections[sections.length-1];
    for (let i=0;i<facets;i++) this.tri([x+dx,h,z+dz],prev[i],prev[(i+1)%facets],color);
  }
  cord(points,r,color,segments=points.length*2) {
    const line=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    this.add(new THREE.TubeGeometry(line,segments,r,6,false),color);
  }
  relief(x,y,z,w,h,c) {
    panel(this,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c);
  }
}

// 程序砂岩。粗粒、横向沉积纹、崖面风化与雕像表面共享同一组空间坐标。
function nubianMaterial(limestone=false,grainScale=1) {
  const mat=new THREE.MeshStandardMaterial({roughness:.86,side:THREE.DoubleSide,vertexColors:true});
  mat.customProgramCacheKey=()=>limestone?'giza-limestone':'nubian-rock';
  if(THREE.TSL) mat.userData.nubia={limestone,grainScale};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grainScale={value:grainScale};
    shader.vertexShader='varying vec3 stonePoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nstonePoint=position;');
    shader.fragmentShader=`
      varying vec3 stonePoint;
      uniform float grainScale;
      float grains(vec2 p) {
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float mineral(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(grains(i),grains(i+vec2(1.,0.)),f.x),
                   mix(grains(i+vec2(0.,1.)),grains(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 p=stonePoint;
        vec2 uvStone=(p.xy+vec2(.47,.31)*p.z)*grainScale;
        float cliff=smoothstep(29.,39.,abs(p.x)) + smoothstep(39.,44.,p.y);
        cliff=min(1.,cliff);
        float vein=0.55*mineral(uvStone*.45)+0.30*mineral(uvStone*1.6)+0.15*mineral(uvStone*6.);
        float grain=mineral(uvStone*21.);
        vec2 bed=vec2(uvStone.x*.65,p.y*7.*grainScale+vein*1.9+0.12*p.z+sin(uvStone.x*.4));
        float layers=mineral(bed);
        float cracks=smoothstep(.74,.99,mineral(uvStone*vec2(3.1,.55)+vein*1.4));
        float relief=.41*vein+.12*grain+.25*layers-.12*cracks;
        float wear=(vein-.5)*.61+(layers-.5)*.27+(grain-.5)*.34-cracks*.25;
        float recess=smoothstep(-2.,6.,p.z);
        float back=smoothstep(25.,78.,-p.z);
        ${limestone ? "" : "cliff=max(cliff,back); diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,.91,.77)*(.87+.24*mineral(bed*.18)),back);"}
        float shade=mix(.64,1.0,recess)+cliff*.055+.19*back;
        shade*=1.-.52*(1.-smoothstep(-12.,0.,p.z))*(1.-smoothstep(3.,6.,abs(p.x)))*(1.-smoothstep(10.,14.,p.y));
        ${limestone ? "shade=.96;" : ""}
        shade*=.82+.18*smoothstep(.1,1.9,p.y);
        float macro=1.-smoothstep(.09,.46,length(fwidth(uvStone)));
        diffuseColor.rgb*=vec3(1.0,.91,.81)*shade*(1.+wear*(.42+macro*.58)*(.86+cliff*.55));
        normal=normalize(normal+vec3(-dFdx(relief),-dFdy(relief),0.)*(.61+cliff*.84)*macro);
      `);
  };
  return mat;
}

// 岩面向两侧和山后连续折回。斜切面上端向内收，留下凿开的梯形立面。
function simbelRock(g) {
  const {cliff,cut,wall}=NUBIA;
  const rng=mulberry32(6911);
  const rows=[];
  const outline=[[0,0],[0.4,13],[5,16],[14,15],[29,11],[37,1],[42,-22],
    [30,-54],[11,-79],[-12,-98]];
  const crest=[39,39,39,38,37,35,30,22,10,0.4];
  for (const side of [-1,1]) {
    let prev;
    for (let j=0;j<=36;j++) {
      const t=j/36;
      const row=[];
      for (let k=0;k<outline.length-1;k++) {
        for (let i=0;i<6;i++) {
          const u=i/6, v=k+u;
          const y=lerp(-3,lerp(crest[k],crest[k+1],u),t);
          const off=lerp(outline[k][0],outline[k+1][0],u);
          const z=lerp(outline[k][1],outline[k+1][1],u);
          const strata=0.57*Math.sin(j*1.73+side+v*0.94)+0.35*Math.cos(j*2.82-v*1.7);
          const noise=(rng()-0.5)*(k===0 ? 0.25:0.86);
          const x=(35-0.262*y+off+noise+(v>1?1:0.18)*strata)*side;
          row.push([x,y+noise*0.48,z+noise+(v>1 ? strata:0)-t**3*3]);
        }
      }
      row.push([0,3.2*t-3,-98]);
      if (prev) for (let i=1;i<row.length;i++) {
        const shade=(0.92+0.12*rng())*(i<7?0.75:1)*(j%9===2?0.86:1);
        panel(g,prev[i-1],prev[i],row[i],row[i-1],cliff.clone().multiplyScalar(shade));
      }
      prev=row;
    }
    rows.push(prev);
    // 内侧岩壁按水平岩层分缝，碎石只出现在凿面以外。
    for (let i=0;i<76;i++) {
      const y=rng()*38, x=side*(40-0.24*y+rng()*22);
      const z=13.7-0.21*(Math.abs(x)-42)-0.07*y;
      g.ball(1,x,y,z,i%5?cliff:wall,1.4+rng()*4,0.28+rng()*0.95,1.1+rng()*1.37,1);
    }
    for (let i=0;i<26;i++) {
      const y=rng()*37;
      const x=(35-0.26*y)*side;
      g.cord([[x,y,12],[x+0.14*side,y+0.15,8],[x,y-0.23,3]],0.05,cut);
    }
  }
  const ridge=[];
  for (let i=0;i<36;i++) ridge.push([-25+50*i/35,39,-0.31]);
  const rim=[...rows[0].slice().reverse(),...ridge,...rows[1]];
  const crags=mulberry32(2054);
  let prev=rim;
  for (let j=1;j<=12;j++) {
    const t=j/12;
    const row=rim.map(([x,y,z])=>{
      const inner=1-smoothstep(22,52,Math.abs(x));
      // 背坡向沙地逐渐收平，山脊偏向立面，避免圆锥状突起。
      const rear=smoothstep(6,46,-z);
      const u=lerp(1-(1-t)**(1.48+inner*3.48),smoothstep(0,1,t),rear);
      const top=lerp(y,52,u)+2.7*Math.sin(t*Math.PI)*Math.sin(x*.13+z*.06);
      const erode=(rng()-0.5)*(1-t)*(1-.85*rear);
      const px=x*(1-t*t), pz=lerp(z,-21,t)+erode*2.2;
      // 立面后的山脊逐渐展宽，与下方沙丘在同一个坡向相接。
      const fade=smoothstep(22,83,-pz)*smoothstep(0,.42,t);
      const ledge=Math.sin(top*.94+px*.13)+.6*Math.sin(px*.55+pz*.28);
      const crown=52-33*smoothstep(23,84,-pz)-.0038*px*px+2.2*ledge*rear*(1-t);
      return [px,lerp(top,crown,fade)+erode*1.42-21*smoothstep(75,98,-pz)*fade,pz];
    });
    for (let i=1;i<row.length;i++)
      panel(g,prev[i-1],prev[i],row[i],row[i-1],cliff.clone().multiplyScalar(0.85+0.19*rng()));
    // 在背坡网格上直接取露头位置，石层沿山脊逐渐变薄。
    for(let i=0;i<row.length;i++) {
      const [x,y,z]=row[i];
      if(z>-29 || y<22 || y>49 || crags()>.26) continue;
      const w=2.6+crags()*6.7,h=.68+crags()*1.65;
      const tint=cliff.clone().lerp(NUBIA.cut,.08+.36*crags());
      g.loft(x,z,[[y-6,w,w*.68],[y,w,w*.64],[y+h,w*.79,w*.42,.52]],tint,7,.66);
    }
    prev=row;
  }
  // 崖顶节理在檐口上方断续延伸，避免一整片均匀的垂直切面。
  for (let i=0;i<58;i++) {
    const x=rng()*48-24, y=40+rng()*7;
    g.ball(1,x,y,-.7-(y-40)*.51,rng()<0.6?cliff:wall,
      1+rng()*3.28,0.22+rng()*0.67,1.6+rng()*1.11,0);
  }
}

// 面部按颏、嘴唇、颧骨、眼窝、前额多段放样。另刻双眼与眼睑，头巾从耳后垂落。
function royalFace(g,x,z,temple=false) {
  const {figure,pale,accent,cut,deep}=NUBIA;
  g.at(x,0,z);
  g.loft(0,0,[
    [23.35,0.58,0.77,1.23],[23.57,1.09,1.41,0.91],[24.05,1.54,1.84,0.61],
    [24.54,1.94,2.08,0.42],[25.15,2.21,2.22,0.26],[25.84,2.39,2.26,0.16],
    [26.44,2.44,2.23,0.08],[26.92,2.41,2.16,0.04],[27.36,2.46,2.29,0],
    [27.89,2.5,2.28,-0.05],[28.55,2.46,2.16,-0.13],[29.42,1.78,1.67,-0.1]
  ],figure,36,0.86);
  // 眉弓、内外眼角、长耳垂与细密的头巾刻线。
  for (const side of [-1,1]) {
    const p=(u,y,v)=>[side*u,y,v];
    g.ball(1,...p(2.46,25.94,0.3),figure,0.54,1.15,0.54,2);
    g.ball(1,...p(2.58,26,0.75),cut,0.27,0.71,0.12);
    g.cord([p(2.52,25.53,0.86),p(2.77,26.45,0.83),p(2.47,26.77,0.74)],0.11,pale);
    g.cord([p(0.23,27.18,2.3),p(0.98,27.39,2.22),p(1.62,27.29,1.92),p(2.29,26.96,1.02)],0.156,accent);
    g.cord([p(0.29,27.29,2.31),p(1.03,27.51,2.24),p(1.63,27.44,1.95),p(2.15,27.1,1.27)],0.105,pale);
    const eyelid=(u,lift)=>p(0.46+1.36*u,26.57+0.14*u+Math.sin(Math.PI*u)*lift,2.27-0.24*u-0.36*u*u);
    for (let i=0;i<12;i++) {
      const a=i/12,b=(i+1)/12;
      panel(g,eyelid(a,0.22),eyelid(a,-0.16),eyelid(b,-0.16),eyelid(b,0.22),accent);
    }
    const arc=h=>Array.from({length:7},(_,i)=>eyelid(i/6,h));
    g.cord(arc(0.23),0.088,deep);
    g.cord(arc(-0.19),0.072,pale);
    g.cord(arc(0.36),0.079,figure);
    if(temple) {
      // 卢克索保留完整的眼线与耳轮，头巾另按狮身像的轮廓制作。
      g.cord([eyelid(1,0),p(2.04,26.74,1.43),p(2.23,26.85,1.12)],.067,deep);
      g.ball(.179,...p(1.09,26.65,2.115),cut,1,.96,.43,2);
      g.cord([p(2.48,25.08,.63),p(2.73,25.37,.79),p(2.91,26.34,.57),p(2.72,26.91,.57),p(2.33,26.79,.61)],.097,figure);
      continue;
    }
    g.loft(0,0,[[20.66,0.6,0.68,1.22,side*2.62],[21.5,0.94,1.15,1.01,side*2.63],
      [23.8,1.12,1.41,0.22,side*2.85],[26.3,0.97,1.61,-0.84,side*3.06],
      [28.52,0.79,1.68,-0.63,side*2.67],[29.32,0.45,1.2,-0.35,side*2.23]],accent,14,0.65);
    for (let j=0;j<13;j++) {
      const y=21.25+0.52*j;
      const f=y<23.8?2.18-(y-21.25)*0.22:1.61-(y-23.8)*0.275;
      g.cord([p(2.14,y,f-0.31),p(2.75,y-0.1,f+0.03),p(3.4,y+0.035,f-0.46)],0.042,cut,4);
    }
  }
  g.loft(0,2.27,[[25.11,0.41,0.39,0.19],[25.32,0.61,0.61,0.35],[25.64,0.42,0.56,0.34],
    [26.48,0.28,0.42,0.08],[27.26,0.39,0.24,-0.07]],figure,18);
  for (const sign of [-1,1]) {
    g.ball(1,sign*0.46,25.35,2.62,figure,0.28,0.23,0.32);
    g.ball(1,sign*0.42,25.21,2.78,deep,0.135,0.071,0.135);
  }
  for (const [y,r,c] of [[24.39,0.164,figure],[24.64,0.132,accent],[24.52,0.052,deep]]) {
    const v=c===deep?2.77:2.63;
    g.cord([[-0.84,24.58,2.36],[-0.49,y,2.57],[0,y-0.035,v],[0.49,y,2.57],[0.84,24.58,2.36]],r,c);
  }
}

function royalHead(g,x,z,crown,beard) {
  const {figure,pale,accent,cut}=NUBIA;
  royalFace(g,x,z);
  if (beard) {
    g.loft(0,2,[[19.85,0.83,0.72,0.54],[20.12,0.99,0.8,0.5],[23.6,0.86,0.81,0],[24,0.65,0.56,0]],accent,16,0.48);
    for (let j=0;j<10;j++) g.box(1.6,0.064,0.1,0,20.19+0.33*j,3.31-j*0.047,cut);
  }
  g.loft(0,-0.53,[[28.17,2.48,2.66],[28.51,2.94,2.86],[29.1,3.06,2.72],
    [31.61,2.88,2.64],[32.34,2.58,2.45],[32.55,2.44,2.22]],figure,24);
  if (crown) g.loft(0,-0.46,[[32.17,1.85,1.8],[33,1.63,1.7],[35.05,1.29,1.43],
    [35.67,1.07,1.21],[35.92,0.64,0.88]],pale);
  g.loft(0,2.32,[[27.71,0.23,0.25],[28.5,0.53,0.4],[29.24,0.46,0.38],[29.98,0.27,0.26]],accent,12);
  g.at(0,0,0);
}

// 小型王族像，脚踝之间与宝座两侧均有分布。
function companion(g,x,z,y,k) {
  const {figure,accent,pale}=NUBIA;
  g.at(x,y,z);
  g.loft(0,0,[[0,0.46,0.4],[2.1,0.61,0.42],[3,0.42,0.38],[3.94,0.69,0.44],[4.22,0.35,0.3]]
    .map(row=>row.map(n=>n*k)),figure,10);
  g.ball(k,0,4.83*k,0,accent,0.63,0.87,0.65);
  g.ball(k,0,4.72*k,0.42*k,pale,0.41,0.54,0.33);
  for (const sign of [-1,1]) {
    g.cord([[0.55*sign*k,4*k,0],[0.71*sign*k,3.5*k,0],[0.64*sign*k,2.25*k,0.2*k]],0.15*k,figure,4);
    g.ball(k,sign*0.29*k,0.17*k,0.15*k,accent,0.24,0.15,0.61,0);
  }
  g.at(0,0,0);
}

function rockKing(g,x,index) {
  const {figure,pale,accent,cut,wall}=NUBIA;
  const broken=index===1;
  g.box(11.92,5.35,14,x,0,6.85,wall);
  g.box(12,0.36,14.22,x,5.19,6.96,figure);
  g.bevel(9.85,9.74,7,x,5.38,3,accent);
  g.box(8.17,8.68,4.44,x,5.42,6.23,wall);
  g.bevel(9.31,2.4,8,x,14.62,5.36,figure);
  for (const side of [-1,1]) {
    const u=x+side*2.37;
    g.loft(u,8.84,[[5.55,1.39,1.54],[6.68,1.44,1.55],[8.17,1.28,1.46],
      [10.78,1.71,1.81,-0.12],[12.58,1.96,2.02,-0.18],[14.94,1.93,2,0.2],
      [15.71,2.05,2.13,0.26],[16.78,2.06,2.05,0.08],[17.65,1.7,1.85,-0.12]],
      figure,22,0.91);
    g.ball(1,u,15.95,6.15,figure,2.19,1.99,4.71,2);
    g.loft(u,10.11,[[5.5,1.74,2.81],[6.07,1.69,2.76],[6.55,1.52,2.45,-0.16],[7.44,1.28,1.53,-1.21]],figure,20,0.74);
    for (let i=0;i<5;i++) {
      const toe=u+side*(i*0.64-1.23);
      g.ball(1,toe,5.91,12.63-i*0.09,figure,0.39-i*0.024,0.51-i*0.046,0.65);
      g.ball(1,toe,6.16-i*0.034,13.04-i*0.09,pale,0.21,0.11,0.16,0);
    }
    if (!broken) {
      const p=(u,v,f)=>[x+side*u,v,f];
      g.ball(1,...p(4.29,22.48,3.42),figure,1.52,1.69,1.89,2);
      g.cord([p(4.28,22.4,3.6),p(4.52,20.09,4.07),p(4.58,18.32,4.71)],1.17,figure,9);
      g.cord([p(4.58,18.32,4.71),p(4.12,18.11,6.85),p(3,17.76,8.78)],0.88,figure,9);
      g.ball(1,...p(2.66,17.72,8.87),pale,1.19,0.7,1.51,2);
      for (let j=0;j<4;j++) {
        const offset=1.68+0.48*j;
        g.cord([p(offset,17.9,9.22),p(offset,17.67,10.21),p(offset,17.27,10.68)],0.218,figure,5);
      }
      g.ball(1,...p(1.94,21.73,4.75),figure,2.34,1.54,0.76,2);
    }
    companion(g,x+side*4.8,8.48,5.49,0.95);
  }
  companion(g,x,10.68,5.49,0.8);
  if (broken) {
    // 残躯向右后方斜断，断面露出较浅的砂岩。
    const profile=[[-5.4,17.2,8],[-3.5,18.5,6],[-2.71,20.56,4.28],[-1.2,21.7,3.3],
      [-0.15,24.6,3.62],[1.4,25.85,2.4],[2.9,26.02,2.3],[4.85,27.18,1.06]];
    for (let j=1;j<profile.length;j++) {
      const [u,y,z]=profile[j-1], [v,h,w]=profile[j];
      panel(g,[x+u,16,8],[x+v,16,8],[x+v,h,w],[x+u,y,z],wall);
      panel(g,[x+u,y,z],[x+v,h,w],[x+v,h,-1],[x+u,y,-1],pale);
    }
    g.ball(1,x+1.3,29.02,0.35,accent,3.4,0.85,1.1,0);
    g.ball(1,x-1.4,20.46,3.11,wall,2.78,2.41,1.76,0);
    g.ball(1,x+2.61,24.35,1.65,wall,2.31,1.92,1.35,0);
    g.tri([x+4.85,27.18,1.06],[x+4.85,16,8],[x+4.85,16,-1],accent);
    return;
  }
  g.loft(x,2.6,[[16.2,3.87,2.6],[17.3,3.53,2.51],[19.1,3.39,2.42],[20.8,3.99,2.7],
    [22.54,4.98,2.72],[23.37,4.81,2.38],[24.36,2.48,2.14],[25.32,2.17,1.8]],figure,26);
  g.box(8.28,0.56,1.2,x,17.04,5,accent);
  for (let j=0;j<5;j++) {
    const y=22.8+j*0.19;
    g.cord([[x-3.74,y+0.86,4.6],[x-2.1,y-0.95,5.49],[x,y-1.5,5.51],[x+2.1,y-0.95,5.49],[x+3.74,y+0.86,4.6]],0.071,cut);
  }
  royalHead(g,x,3.15,index===0,index!==3);
}

// 小型仿刻纹。笔画表现刻槽与受光边，不作为铭文释读。
function stoneInscription(g,x,y,z,n,size,seed) {
  const {cut,pale}=NUBIA;
  const rng=mulberry32(seed);
  for (let j=0;j<n;j++) {
    const cx=x+(j+0.5)*size;
    const path=(...points)=>{
      for (let i=1;i<points.length;i++) {
        const [a,h]=points[i-1],[b,k]=points[i], dx=b-a,dy=k-h;
        const length=Math.hypot(dx,dy);
        const pt=(u,v,t)=>[cx+size*(u+dy*t/length),y+size*(v-dx*t/length),z];
        panel(g,pt(a,h,-0.046),pt(b,k,-0.046),pt(b,k,0.026),pt(a,h,0.026),cut);
        panel(g,pt(a,h,0.026),pt(b,k,0.026),pt(b,k,0.067),pt(a,h,0.067),pale);
      }
    };
    const type=Math.floor(rng()*5);
    if (type===0) {
      path([0,0.13],[0,0.61],[-0.17,0.79],[0,0.98],[0.17,0.79],[0,0.61]);
      path([-0.28,0.56],[0.28,0.56]);
    } else if (type===1) {
      path([-0.35,0.62],[0.33,0.62],[0.17,0.34],[-0.16,0.34],[-0.35,0.62]);
      path([-0.4,0.18],[0.4,0.18]);
    } else if (type===2) {
      path([-0.36,0.71],[-0.12,0.86],[0,0.54],[0.34,0.24],[-0.11,0.35],[-0.21,0.69]);
      path([-0.06,0.31],[-0.18,0.12],[-0.36,0.12]);
    } else if (type===3) {
      path([-0.29,0.11],[-0.29,0.76],[0,0.94],[0.29,0.76],[0.29,0.11],[-0.29,0.11]);
      path([-0.16,0.55],[0.16,0.55]);
    } else {
      for (let k=0;k<3;k++) {
        const h=0.23+k*0.24;
        path([-0.41,h],[-0.21,h+0.1],[0,h],[0.2,h+0.1],[0.41,h]);
      }
    }
  }
}

function simbelFacade(g,d) {
  const {cliff,figure,wall,pale,accent,cut,deep,shadow}=NUBIA;
  for (const side of [-1,1]) {
    panel(g,[side*3.72,0,0],[side*35.7,0,0],[side*25.4,39,-0.46],[side*3.72,39,-0.46],wall);
    g.box(2.11,12.6,2.46,side*4.68,0,-0.48,accent);
    g.box(0.37,12.6,0.46,side*3.81,0,0.67,figure);
    // 内廊逐步加深颜色。
    g.box(1,13,5,side*4.1,0,-3.1,cut);
    g.box(2,12,28,side*5.46,0,-19,shadow);
    for (let i=0;i<5;i++) g.box(1.51,12,2.45,side*4.45,0,-7-i*5,deep);
    for (let i=0;i<9;i++) stoneInscription(d,side*4.76-0.55,0.68+1.21*i,0.78,1,1.16,i);
    g.box(0.54,38.4,0.76,side*24.8,0,0.09,accent);
    for (let j=0;j<8;j++) {
      const x=side*(6.2+j*3.23);
      companion(d,x,14.84,0.24,0.69);
      d.box(1.25,0.28,1.4,x,0.2,14.84,pale);
    }
  }
  g.box(7.52,26.6,0.65,0,12.4,-0.69,wall);
  g.box(10,12.5,3,0,0,-33,shadow);
  g.box(9.7,1.08,33.6,0,11.97,-16,deep);
  g.box(10.12,0.14,31.6,0,0,-16.7,shadow);
  g.box(11.48,1.05,2.36,0,12,-0.36,figure);
  g.box(11.63,0.28,2.45,0,12.83,-0.33,accent);
  stoneInscription(d,-5.1,12.04,0.84,12,0.85,6);
  // 门上深龛，日盘与立像。
  g.box(4.09,12.28,0.33,0,17,-0.05,deep);
  g.box(3.46,11.87,0.22,0,17.25,0.07,shadow);
  g.box(3.98,0.62,2,0,16.93,0.36,accent);
  companion(g,0,0.49,17.44,1.65);
  for (const side of [-1,1]) {
    g.ball(1,side*0.48,25.61,1.61,cut,0.21,0.14,0.11);
    g.ball(1,side*0.48,25.62,1.68,figure,0.11,0.088,0.08);
    g.box(0.33,3.28,0.31,side*0.61,17.59,1.11,accent);
    g.cord([[side*0.91,24.14,0.81],[side*0.65,23.82,1.24],[0,23.62,1.39]],0.1,cut);
  }
  g.loft(0,1.73,[[24.69,0.11,0.12,0.34],[25.24,0.32,0.46,0.05],[25.54,0.14,0.18]],figure,12);
  g.box(1.66,0.3,0.45,0,22.18,1.05,accent);
  g.ball(1.29,0,27.44,0.94,figure,1,1,0.51,2);
  for (const sign of [-1,1]) {
    const x=4.37*sign;
    d.cord([[x,18,0],[x+0.38*sign,20.6,0],[x,23.5,0],[x,25.32,0]],0.16,accent);
    d.ball(0.78,x,25.26,0,accent,0.82,1,0.43);
    for (const f of [-1,1]) d.cord([[x,23.58,0],[x+1.15*f,22.86,0],[x+1.38*f,24.66,0]],0.12,cut);
    stoneInscription(d,x-1.48,26.78,0,3,1,10);
  }
  // 断续的檐石与顶部狒狒像列。
  for (const [y,h,z,c] of [[35,0.22,0.2,accent],[37.16,0.44,0.58,pale],[37.6,1.25,0.21,figure],[38.85,0.32,0.54,accent]]) {
    g.box(50.2,h,1.32,0,y,z,c);
  }
  stoneInscription(d,-24.3,35.26,0.02,27,1.8,64);
  stoneInscription(d,-24.2,37.68,0.91,44,1.1,26);
  for (let i=0;i<23;i++) {
    const x=(i-11)*2.08;
    d.box(2,0.37,2.45,x,39.15,0,accent);
    if ([0,11,12,13,16,22].includes(i)) continue;
    d.ball(1,x,40.08,0,accent,0.76,0.85,0.76);
    d.ball(0.49,x,40.94,0.21,figure,1,1,1);
    d.ball(0.28,x,40.84,0.62,accent);
    for (const side of [-1,1]) d.cord([[x+side*0.19,39.6,0.64],[x+side*0.5,40.39,0.77],
      [x+side*0.58,40.98,0.77]],0.134,figure,5);
  }
  for (const x of [-24,-12,12,24]) {
    d.box(11.8,0.21,0.25,x,0.78,13.88,figure);
    for (let j=0;j<3;j++) stoneInscription(d,x-5.35,1.22+j*1.21,13.89,9,1.19,x+j+53);
    for (let j=0;j<4;j++) {
      d.relief(x-4.7+3.12*j,1,13.92,0.093,3.87,cut);
      d.relief(x-4.59+3.12*j,1,13.92,0.061,3.87,pale);
    }
  }
  // 前庭铺地和两列边石，中间通道保持平坦。
  g.box(91,0.31,45,0,-0.17,20,wall);
  g.box(8.84,0.18,44,0,0,20,figure);
  for (let j=0;j<15;j++) d.box(8.79,0.017,0.045,0,0.185,1+2.9*j,accent);
  for (const side of [-1,1]) {
    g.box(0.31,0.28,41,side*4.32,0,21,accent);
    for (let j=0;j<6;j++) {
      g.box(4.6,0.84,2.43,side*(8.2+4.72*j),0,17,figure);
      g.box(4.48,0.38,1.93,side*(8.2+4.72*j),0,19,accent);
    }
  }
}

function fallenSculpture(g) {
  const {wall,figure,accent,cut}=NUBIA;
  // 侧倒的头冠、耳廓与断面，左侧留出石像基座前的碎石堆。
  g.at(-14,0,20.7,-0.18);
  g.add(frustumGeo(6.3,6.9,5.67,5.98,6.68),wall,g.xf(-0.55,3.25,0,0,0,Math.PI*0.53));
  g.bevel(1.33,5.93,6,-6.54,0,0,accent);
  g.ball(1,1.2,3.26,0,figure,3.35,3.62,3.16,2);
  g.ball(1,1.28,2.82,3.02,accent,1.56,0.83,0.4,2);
  g.cord([[-0.24,2.82,3.26],[0.46,3.38,3.48],[1.84,3.27,3.46],[2.21,2.68,3.37],[1.38,2.46,3.45]],0.19,figure);
  g.ball(1,3.45,2.24,0.29,accent,1.85,2.08,2.22,1);
  for (let i=0;i<4;i++) g.box(0.18,4.71,0.23,-4.83+i*0.61,0.52,3.23,cut);
  g.at(0,0,0);
  const rng=mulberry32(902);
  for (let i=0;i<28;i++) g.ball(0.45+rng()*1.42,-8-rng()*13,0.71,15+rng()*7,
    i%3?accent:wall,1.56,0.94,1.33,0);
}

// 山脚露出的层状砂岩。底层埋入实际坡面，上层沿节理错开、收窄。
function simbelOutcrops(g,s) {
  const rng=mulberry32(7114);
  const ground=(x,z)=>(getHeight(s.x+z*SIMBEL_SCALE,s.z-x*SIMBEL_SCALE)-s.h)/SIMBEL_SCALE;
  // 每个露头由走向相近、宽窄不同的石板叠成，局部留下冲刷沟。
  for(const [cx,cz,span] of [[-66,-46,22],[-44,-63,23],[-16,-75,19],[14,-68,27],[52,-51,21],[74,-26,12],[-26,-104,12],[46,-94,9]]) {
    for(let j=0;j<14;j++) {
      const x=cx+(rng()-.5)*span*1.75,z=cz+(rng()-.5)*span*1.5;
      const w=span*(.21+.62*rng()),depth=w*(.48+.47*rng());
      const h=ground(x,z), top=h+(.13+.31*rng())*w;
      const base=Math.min(h,ground(x+w,z),ground(x-w,z),ground(x,z+depth),ground(x,z-depth))-1;
      const tone=NUBIA.cliff.clone().lerp(NUBIA.cut,.2+.47*rng());
      const split=top-w*(.07+.12*rng());
      g.loft(x,z,[
        [base,w,depth],[split,w*.94,depth*.92],[split+.04,w*.86,depth*.81],
        [split+.17,w*.91,depth*.86],[top,w*.65,depth*.62,.06*w,(rng()-.5)*w*.5]
      ],tone,7,.75);
    }
  }
}

// 只取岩壳和背坡岩块的三角面，按原模型的旋转与比例投影成实心障碍。
// 内廊上方的山体从拱顶起算，入口到尽头的地面仍可通行。
function simbelRockCollision(b,s,g) {
  const target=b.collision.at(s.x,s.h,s.z,s.ang,SIMBEL_SCALE);
  for(let i=0;i<g.p.length;i+=9) {
    const a=g.p.slice(i,i+3),p=g.p.slice(i+3,i+6),q=g.p.slice(i+6,i+9);
    if(Math.max(a[1],p[1],q[1])<=0) continue;
    const passage=Math.max(a[2],p[2],q[2])>-33 &&
      Math.min(a[0],p[0],q[0])<5 && Math.max(a[0],p[0],q[0])>-5;
    target.bottom[target.p.length/9]=s.h+(passage?12*SIMBEL_SCALE:0);
    target.tri(a,p,q,NUBIA.cliff);
  }
}

function buildSimbel(b,s,scene) {
  const g=new RockCarver(), d=new RockCarver();
  simbelRock(g);
  simbelOutcrops(g,s);
  simbelRockCollision(b,s,g);
  simbelFacade(g,d);
  [-24,-12,12,24].forEach((x,i)=>rockKing(g,x,i));
  fallenSculpture(g);
  const material=nubianMaterial();
  const shell=g.mesh(material), details=d.mesh(material);
  shell.name='阿布辛贝大神庙';
  details.name='岩窟近景石刻';
  const scale=SIMBEL_SCALE;
  shell.scale.setScalar(scale);
  details.scale.setScalar(scale);
  const carvings=new THREE.LOD();
  carvings.addLevel(details,0);
  carvings.addLevel(new THREE.Group(),320*scale);
  for (const mesh of [shell,carvings]) {
    mesh.position.set(s.x,s.h,s.z);
    mesh.rotation.y=s.ang;
    scene.add(mesh);
  }
  // 以入口地面为缩放原点，碰撞体的尺寸和局部偏移与雕刻同步。
  function box(builder,w,h,d,x,y,z) {
    builder.box(w*scale,h*scale,d*scale,x*scale,y*scale,z*scale,NUBIA.shadow);
  }
  shell.geometry.computeBoundingBox();
  box(b.flight.at(s.x,s.h,s.z,s.ang),110,Math.ceil(shell.geometry.boundingBox.max.y),62,0,0,-17);
  // 高处的檐石、头冠和文字不参与平面碰撞。地面用岩体、基座和廊柱的内芯。
  templeOrigin(b,s);
  for (const side of [-1,1]) {
    box(b,23.5,4.92,13.26,side*18,0,6.93);
    box(b,1.48,11,4,side*4.99,0,-1.22);
    box(b,1.43,10,29,side*5.43,0,-18.2);
    box(b,50,16,36,side*31,0,-19);
    box(b,21,9,17,side*47,0,2);
  }
  box(b,73,10,17,0,0,-41);
  box(b,7.6,2.47,2.66,-14.96,0,20.34);
  box(b,10,9,1,0,0,-33);
  return {shell,details};
}
