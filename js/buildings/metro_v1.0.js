/* 镜湖新城。街坊以十字路口为原点，局部坐标和地图共用街距。 */
'use strict';
const metroNight={value:0};
// 同一张俯视高度图供窗玻璃和湿地面查询。两米一格，G 保存建筑的冷暖倾向。
const metroEnvironment={value:null};
const metroOrigin={value:new THREE.Vector3()};
function metroSkyline(s){
  metroOrigin.value.set(s.x,s.h,s.z);
  const size=1024, pixels=new Uint8Array(size*size*4);
  const map=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  metroEnvironment.value=map;
  function record(x,z,w,d,top,warm=.35,a=0){
    const c=Math.cos(a),sn=Math.sin(a),r=Math.hypot(w,d)*.5;
    const h=Math.min(255,Math.round(Math.sqrt(Math.max(0,top+32))*8));
    for(let j=Math.floor((z-r)/2);j<=(z+r)/2;j++)
      for(let i=Math.floor((x-r)/2);i<=(x+r)/2;i++){
        const u=i*2+1-x,v=j*2+1-z;
        if(Math.abs(c*u-sn*v)>w/2 || Math.abs(sn*u+c*v)>d/2) continue;
        const k=((j+512)*size+i+512)*4;
        if(pixels[k]>=h) continue;
        pixels[k]=h;
        pixels[k+1]=Math.round(warm*255);
      }
  }
  for(const t of CITY_TOWERS){
    record(t.x-s.x,t.z-s.z,34,34,t.clear*.29,.56);
    record(t.x-s.x,t.z-s.z,14,14,t.clear*.81,.56);
  }
  for(const lot of METRO_FRINGE.lots){
    if(lot.kind!=='house' && lot.kind!=='shop') continue;
    const height=lot.kind==='shop'?9+7*(lot.floors-1):lot.floors*6+2;
    record(lot.x-s.x,lot.z-s.z,lot.w,lot.depth,getHeight(lot.x,lot.z)-s.h+height,.73,lot.a);
  }
  return record;
}

const metroReflection=`
  uniform sampler2D cityHeights;
  uniform vec3 cityOrigin;
  // 以世界坐标追踪城市轮廓。使用连续的遮挡权重，飞行时避免硬切换采样点。
  vec3 cityReflection(vec3 pos,vec3 ray,vec3 sky,float night,float sunset){
    float hit=0.,warm=0.,range=0.;
    vec3 stepRay=ray/max(.16,length(ray.xz));
    for(int i=0;i<14;i++){
      float t=6.+float(i)*(5.+float(i)*.65);
      vec3 q=pos+stepRay*t;
      vec2 env=texture2D(cityHeights,q.xz/2048.+.5).rg;
      float h=env.r*31.875;
      float weight=smoothstep(-2.,3.+t*.045,h*h-32.-q.y)*smoothstep(.04,.19,env.r);
      float add=weight*(1.-hit);
      warm+=env.g*add;
      range+=t*add;
      hit+=add;
    }
    vec3 facade=mix(vec3(.047,.105,.185),vec3(.29,.20,.15),warm);
    facade+=sunset*vec3(.24,.072,.016)*(.32+warm);
    float floorY=(pos.y+range*stepRay.y)/7.5;
    float rows=1.-smoothstep(.22,.44,abs(fract(floorY)-.5));
    rows*=1.-smoothstep(65.,160.,range);
    vec2 reflectedWall=pos.xz+range*stepRay.xz;
    float bay=dot(reflectedWall,vec2(.29,.29));
    float opening=1.-smoothstep(.25,.48,abs(fract(bay)-.5));
    rows*=.32+.68*opening;
    facade*=.76+.24*rows;
    facade=mix(facade,vec3(.009,.019,.042)+vec3(.063,.036,.014)*rows,night);
    return mix(sky,facade,hit*(.9-.002*range));
  }
`;
function studioFrames(s,scene) {
  const batches=new Map(),ink=col(0x293c52),pearl=col(0xddd3bc),copper=col(0xc58c59);
  // 每 3×3 街区共享单位立方体；只保存窗框变换和颜色，分区视锥裁剪。
  function section(x,z,w,d,lo,hi) {
    const home=Math.max(Math.abs(x),Math.abs(z))>3*CITY_BLOCK;
    const base=home ? .38 : 9.36, pitch=home?7:7.5;
    const bottom=Math.max(base,lo)+.12, height=hi-bottom-.12;
    if(height<=0) return;
    const key=Math.floor(x/(3*CITY_BLOCK))+','+Math.floor(z/(3*CITY_BLOCK));
    if(!batches.has(key)) batches.set(key,[]);
    const items=batches.get(key);
    // 与幕墙着色器共用 3.3 米窗格。合并连续竖框，避免每扇窗单独提交。
    for(let side=0;side<4;side++){
      const span=side%2?d:w,face=(side%2?w:d)/2;
      const offset=[x,-z,-x,z][side];
      const a=side*Math.PI/2,c=Math.cos(a),sn=Math.sin(a);
      function bar(width,h,depth,u,y,v,color) {
        const m=new THREE.Matrix4().makeRotationY(a);
        m.scale(new THREE.Vector3(width,h,depth)).setPosition(x+u*c+v*sn,y+h/2,z+v*c-u*sn);
        items.push({m,color});
      }
      for(let k=Math.ceil((offset-span/2+.25)/3.3);k*3.3<offset+span/2-.25;k++){
        const u=k*3.3-offset;
        bar(.15,height,.27,u,bottom,face+.095,ink);
        if(k%3===0) bar(.105,height,.13,u,bottom,face+.26,home?pearl:copper);
      }
      for(let y=base+Math.ceil((bottom-base)/pitch)*pitch;y<hi-.12;y+=pitch) {
        bar(span+.24,.19,.44,0,y-.09,face+.14,ink);
        bar(span+.26,.10,.46,0,y+.10,face+.15,home?pearl:copper);
      }
    }
  }
  function finish() {
    const group=new THREE.Group(),material=new THREE.MeshLambertMaterial();
    group.name='镜湖 · 全城窗框';
    group.position.set(s.x,s.h,s.z);
    const unit=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
    for(const [key,items] of batches) {
      const geo=new THREE.BoxGeometry(),bounds=new THREE.Box3(),box=new THREE.Box3();
      const mesh=new THREE.InstancedMesh(geo,material,items.length);
      items.forEach(({m,color},i)=>{
        mesh.setMatrixAt(i,m);
        mesh.setColorAt(i,color);
        bounds.union(box.copy(unit).applyMatrix4(m));
      });
      geo.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
      mesh.frustumCulled=mesh.receiveShadow=true;
      mesh.name='窗框 '+key;
      group.add(mesh);
    }
    batches.clear();
    scene.add(group);
  }
  return {section,finish};
}

// 以窗格为单位计算边框覆盖率。边框、窗帘和室内灯先于整扇窗淡出。
const studioWash=`
  vec3 eye=inverseTransformDirection(normalize(cityEye),viewMatrix);
  vec3 wall=normalize(facadeNormal);
  vec3 ray=reflect(-eye,wall);
  float facing=max(.18,dot(eye,wall));
  float sunSide=smoothstep(-.22,.68,dot(wall,studioSun));
  float dusk=(1.-smoothstep(.05,.58,abs(studioSun.y)))*(1.-cityNight);
  float dist=length(cityEye);
  float pixel=max(footprint.x,footprint.y);
  float detail=(1.-smoothstep(.04,.19,pixel))*(1.-smoothstep(90.,270.,dist));
  vec2 aa=clamp(footprint*.65,vec2(.002),vec2(.18));
  vec2 halfPane=mix(vec2(.45,.385),vec2(.375,.325),max(masonry,float(residential)));
  vec2 cover=1.-smoothstep(halfPane-aa,halfPane+aa,pane);
  float mask=fittedPane?1.:cover.x*cover.y;
  vec2 edge=halfPane-pane;
  float bevel=fittedPane?1.:smoothstep(.0,.032+aa.x,min(edge.x,edge.y));
  vec2 st=fract(uv)-.5;
  vec2 bars=1.-smoothstep(vec2(.009)-aa,vec2(.013)+aa,abs(st-vec2(-.19,.23)));
  float frame=fittedPane?0.:max(bars.x,bars.y)*detail;
  // 宽色块表现朝阳与背光面，光线随昼夜变化。
  vec3 key=mix(vec3(.68,.81,1.08),vec3(1.12,1.01,.87),sunSide);
  key*=mix(vec3(1.),vec3(1.32,.83,.65),sunSide*dusk);
  vec3 paint=outgoingLight*key+vec3(.014,.019,.038)*(1.-sunSide);
  float band=1.-smoothstep(.39-aa.y,.42+aa.y,pane.y);
  paint*=mix(1.,.74+.26*band+.12*st.y,detail);
  // 楼板下缘的软阴影，远处随窗格一起淡出。
  paint*=1.-.26*detail*smoothstep(.28,.49,st.y);
  // 用立面坐标绘制错缝陶砖或预制墙板，按像素覆盖率淡出远端细缝。
  if(!fittedPane && mask<1. && detail>.01){
    vec2 panels=uv*mix(vec2(2.,4.),vec2(6.,27.),masonry);
    panels.x+=.5*masonry*mod(floor(panels.y),2.);
    vec2 seam=abs(fract(panels+.5)-.5);
    float width=max(footprint.x*6.,footprint.y*27.);
    float grout=1.-smoothstep(.009,.032+width*.32,min(seam.x,seam.y));
    float tileTint=fract(dot(floor(panels),vec2(.317,.785)));
    paint*=1.+detail*(1.-smoothstep(.13,.57,width))*(.105*(tileTint-.5)-.25*grout);
  }
  // 反射方向采样天空色及分层的城市剪影，避免为每栋楼渲染反射相机。
  float horizon=smoothstep(-.16,.08,ray.y);
  vec3 skyWash=mix(vec3(.23,.42,.56),studioSky,.55);
  skyWash=mix(skyWash,vec3(.98,.45,.21),dusk*(1.-smoothstep(.0,.65,abs(ray.y))));
  vec3 mirror=mix(vec3(.031,.076,.135),skyWash,horizon)*(.88+.12*ray.y);
  mirror*=1.-.87*cityNight;
  float glow=pow(max(0.,dot(ray,studioSun)),36.)*(1.-cityNight);
  mirror+=vec3(1.,.72,.43)*glow*.58;
  mirror+=vec3(.41,.14,.045)*dusk*horizon*sunSide*(1.-smoothstep(.0,.54,abs(ray.y)));
  if(mask>.01 && dist<420. && ray.y<.96) {
    vec3 hitPos=cameraPosition-cityOrigin-eye*dist;
    vec3 nearby=cityReflection(hitPos+wall*1.8,ray,mirror,cityNight,dusk);
    mirror=mix(mirror,nearby,1.-smoothstep(220.,420.,dist));
  }
  // 窗后第二平面随视角产生视差。窗帘留在玻璃内侧，后墙保持独立。
  vec2 shift=vec2(dot(eye.xz,axis.yx),eye.y)/facing;
  vec2 back=st-shift*vec2(.24,.13);
  float inner=(1.-smoothstep(.34,.42,abs(back.x)))*(1.-smoothstep(.26,.34,abs(back.y)));
  float curtain=smoothstep(.20+.14*room,.24+.14*room,abs(st.x-.04*shift.x))*step(.43,room);
  float blindY=.31-.53*fract(room*7.);
  float shadeCloth=step(.71,room)*smoothstep(blindY-aa.y,blindY+aa.y,st.y);
  float lightOn=step(.575,room);
  vec3 lamp=mix(vec3(1.,.55,.23),vec3(.59,.81,1.),smoothstep(.66,.87,seed));
  float shade=.72+.28*inner+.13*st.y-.26*curtain;
  vec3 roomColor=vec3(.026,.052,.086)+lamp*lightOn*cityNight;
  roomColor+=vec3(.09,.11,.13)*inner*detail*(1.-cityNight);
  // 靠窗的桌面、后墙隔断与顶灯分处不同深度。
  vec2 front=st-shift*vec2(.095,.05);
  float desk=(1.-smoothstep(-.17-aa.y,-.15+aa.y,front.y))*
    (1.-smoothstep(.21-aa.x,.23+aa.x,abs(front.x+.22-.44*room)));
  float divider=1.-smoothstep(.008,.024+aa.x,abs(back.x+.19-.38*seed));
  float fixture=(1.-smoothstep(.008,.023+aa.y,abs(back.y-.21)))*
    (1.-smoothstep(.12,.16+aa.x,abs(back.x)));
  roomColor*=1.-detail*max(.69*desk,.36*divider);
  roomColor+=lamp*lightOn*fixture*detail*(.38+.56*cityNight);
  roomColor*=1.-.34*detail*smoothstep(.19,.36,st.y);
  vec3 fabric=mix(vec3(.24,.32,.37),vec3(.67,.49,.29),seed);
  roomColor=mix(roomColor,fabric*(1.-cityNight*.88)+lamp*lightOn*cityNight*.44,
                detail*max(.48*curtain,.86*shadeCloth));
  mirror*=mix(1.,.72+.35*room,resolved);
  vec3 paneColor=mix(roomColor*mix(1.,shade,detail),mirror,
    clamp(.61+.32*(1.-facing)-.52*lightOn*cityNight-.18*shadeCloth*detail,.08,.95));
  // 自发光底色锁定在房间坐标上，避免视差遮挡将亮窗反复压成暗窗。
  paneColor=mix(paneColor,max(paneColor,lamp*.64),lightOn*cityNight*detail);
  paneColor*=mix(1.,.59+.41*bevel,detail);
  paneColor=mix(paneColor,vec3(.024,.046,.078),.8*frame);
  vec3 farPane=mix(vec3(.11,.21,.29),lamp*.31,cityNight);
  vec3 average=fittedPane?farPane:mix(paint,farPane,4.*halfPane.x*halfPane.y);
  outgoingLight=mix(average,mix(paint,paneColor,mask),clarity);
`;
// 入口统一朝南，图鉴落点设在门前的街道上。
const METRO_PLACES=[
  [-1,-2,'hospital','镜湖医院','🏥','蓝绿色住院楼，急诊雨棚前停着救护车，屋顶有直升机坪。'],
  [0,-2,'school','新城学校','🏫','红砖钟楼与教学楼围合出操场，前院设有篮球场。'],
  [-2,0,'fire','消防救援站','🚒','三座消防车库、训练塔和临街的红色消防车。'],
  [1,0,'police','新城警察局','🚓','深蓝色警务楼，楼顶有通信天线，门外停靠巡逻车。'],
  [-1,1,'library','市立图书馆','📚','沿柱廊走到采光穹顶下的图书馆正门。'],
  [0,1,'mall','星汇购物中心','🛍️','彩色竖向格栅、玻璃中庭和多层商业橱窗。'],
  [-2,1,'bank','镜湖银行','🏦','石灰色银行大楼，门前有巨柱与三角山花。'],
  [1,1,'cinema','星辰影院','🎬','紫色影厅外墙、灯泡雨棚与电影海报。']
].map(([i,j,id,name,icon,text])=>({i,j,id,name,icon,text,
  x:SITE.metro.x+(i+.5)*CITY_BLOCK,z:SITE.metro.z+(j+.5)*CITY_BLOCK,ang:0,arrivalRadius:32}));

// 已有实体窗的建筑只替换玻璃着色，保留原有墙面、窗套、屋瓦和栏杆。
// 纹理跟随建筑局部坐标，反射方向用世界法线，房间灯光按地块固定。
const metroPaneMaterials=new Map();
function metroPanes(kind) {
  if(metroPaneMaterials.has(kind)) return metroPaneMaterials.get(kind);
  const [first,second,width,height,base]={
    villa:[0x39647a,0x7fadc0,3.45,4,0],
    shop:[0x527686,0x527686,4,7,1],
    civic:[0x316680,0x73afbd,3.15,7.5,1.5],
    burj:[0x47829f,0x28536d,3.3,7.5,0],
    tower:[0x325369,0x577b8b,3.3,5,0]
  }[kind];
  const mat=islandFinish('masonry'),baseCompile=mat.onBeforeCompile;
  mat.name='镜湖窗面 · '+kind;
  mat.onBeforeCompile=shader=>{
    baseCompile(shader);
    Object.assign(shader.uniforms,{paneA:{value:col(first)},paneB:{value:col(second)},
      cityNight:metroNight,studioSun:waterLight,studioSky:waterSky});
    const vary='varying vec4 paneData;\n';
    shader.vertexShader=vary+'uniform vec3 paneA,paneB;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      float building=0.;
      #ifdef USE_INSTANCING
        building=dot(instanceMatrix[3].xz,vec2(.47,.83));
      #endif
      float along=abs(normal.x)>abs(normal.z)?position.z:position.x;
      paneData=vec4(along,position.y,floor(building+.5),max(matchesTint(paneA),matchesTint(paneB)));`);
    Object.assign(shader.uniforms,{cityHeights:metroEnvironment,cityOrigin:metroOrigin});
    shader.fragmentShader=metroReflection+vary+'uniform float cityNight; uniform vec3 studioSun,studioSky;\n'+
      shader.fragmentShader.replace('#include <output_fragment>',`
        if(paneData.w>.5) {
          vec3 cityEye=vViewPosition;
          // 使用玻璃几何法线，隔离墙面凹凸对反射的扰动。
          vec3 facadeNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
          const bool fittedPane=${kind==='villa'||kind==='shop'||kind==='civic'};
          vec2 axis=abs(facadeNormal.xz);
          vec2 uv=(paneData.xy-vec2(0.,${base.toFixed(2)}))/vec2(${width.toFixed(2)},${height.toFixed(2)});
          vec2 pane=abs(fract(uv)-.5);
          vec2 footprint=fwidth(uv);
          float resolved=1.-smoothstep(.25,1.,max(footprint.x,footprint.y));
          float clarity=resolved*(1.-smoothstep(460.,1550.,length(cityEye)));
          float seed=fract(sin(floor(paneData.z+.5)+.72)*316.16);
          float room=fract(sin(dot(floor(uv),vec2(17.4,82.93))+floor(paneData.z+.5))*1571.37);
          float masonry=0.;
          bool residential=false;
          ${studioWash}
        }
        #include <output_fragment>`);
  };
  metroPaneMaterials.set(kind,mat);
  return mat;
}

// 每个立面用世界坐标分格，在远处逐渐隐去窗框，避免为每扇窗生成网格。
function metroFacade() {
  const mat=new THREE.MeshStandardMaterial({roughness:.86,vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cityNight=metroNight;
    Object.assign(shader.uniforms,{
      studioSun:typeof waterLight==='undefined'?{value:new THREE.Vector3(0,1,0)}:waterLight,
      studioSky:typeof waterSky==='undefined'?{value:new THREE.Color(0xabcde0)}:waterSky});
    // 在顶点上量化墙面坐标，片元中恢复整数。避免插值误差被房间的随机函数放大。
    const varyings='varying vec3 facadePos,facadeNormal,cityEye; varying float wallKey;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      facadePos=position;facadeNormal=normal;cityEye=-mvPosition.xyz;
      wallKey=floor(dot(position.xz,abs(normal.xz))*64.+.5);`);
    Object.assign(shader.uniforms,{cityHeights:metroEnvironment,cityOrigin:metroOrigin});
    shader.fragmentShader=metroReflection+varyings+'uniform float cityNight; uniform vec3 studioSun,studioSky;\n'+shader.fragmentShader.replace(
      '#include <output_fragment>',`
      if(abs(facadeNormal.y)<.5) {
        vec2 axis=abs(facadeNormal.xz);
        float across=dot(facadePos.xz,axis.yx);
        float plane=floor(wallKey+.5)/64.;
        if(min(axis.x,axis.y)>.001) {
          vec2 offset=facadePos.xz-vec2(108.,-36.);
          across=atan(offset.x,offset.y)*84.8/6.2831853;
          // 弧幕金融楼连续绕角，整圈共用同一个灯光种子。
          plane=108.;
        }
        bool residential=max(abs(facadePos.x),abs(facadePos.z))>216.;
        float level=residential?(facadePos.y-.38)/7.:
          (facadePos.y<9.36?(facadePos.y-.36)/9.:1.+(facadePos.y-9.36)/7.5);
        vec2 uv=vec2(across/3.3,level);
        vec2 pane=abs(fract(uv)-.5);
        float seed=fract(sin(floor(plane)*21.23)*316.16);
        float masonry=step(.24,diffuseColor.r)*step(diffuseColor.b,diffuseColor.r);
        float clarity=1.-smoothstep(460.,1550.,length(cityEye));
        vec2 footprint=fwidth(uv);
        float resolved=1.-smoothstep(.25,1.,max(footprint.x,footprint.y));
        clarity*=resolved;
        float room=fract(sin(dot(floor(uv),vec2(17.4,82.93))+plane)*1571.37);
        const bool fittedPane=false;
        ${studioWash}
      }
      #include <output_fragment>`);
  };
  return mat;
}

// 商店、路牌和站牌共用一张图集。招牌按街面的朝向生成，近处仍能读清字。
function cityLettering(scene,s) {
  const labels=[
    ['MORNING  ·  咖啡','#17564c'],['花 屿   FLORIST','#874356'],['南街书屋   BOOKS','#233e59'],
    ['FOUR  ·  面包房','#9a4927'],['CITY  ·  便利店','#215f79'],['拾光照相馆','#37343e'],
    ['中央大道  CENTRAL AVE','#176448'],['镜湖路  LAKE ST','#176448'],['新城环线   CITY LOOP','#12596f'],
    ['急诊  ←     门诊  ↑','#08777c'],['消防通道   KEEP CLEAR','#9f3129'],['ATM   24 H','#284334']
  ];
  return streetLettering(scene,s,labels,'镜湖新城 · 商铺与路牌');
}

function streetLettering(scene,s,labels,name) {
  if(typeof document==='undefined') return {add(){},finish(){}};
  const cv=document.createElement('canvas');
  cv.width=1024; cv.height=1024;
  const ctx=cv.getContext('2d');
  labels.forEach(([text,color],i)=>{
    const x=i%2*512,y=Math.floor(i/2)*128;
    ctx.fillStyle=color;ctx.fillRect(x,y,512,128);
    ctx.strokeStyle='#f9e8bf';ctx.lineWidth=3;ctx.strokeRect(x+9,y+9,494,110);
    ctx.font='bold 54px "Microsoft YaHei",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff6e2';
    ctx.fillText(text,x+256,y+66,458);
  });
  const pos=[],uv=[];
  function add(id,x,y,z,w,h,a=0) {
    const c=Math.cos(a),d=Math.sin(a);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      pos.push(x+c*w*(u-.5),y+h*(v-.5),z-d*w*(u-.5));
      uv.push((id%2*512+3+506*u)/1024,1-(Math.floor(id/2)*128+125-122*v)/1024);
    }
  }
  function finish() {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const tex=new THREE.CanvasTexture(cv);
    tex.encoding=THREE.sRGBEncoding;
    const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex}));
    mesh.position.set(s.x,s.h,s.z);
    mesh.name=name;
    scene.add(mesh);
  }
  return {add,finish};
}

// 路面分块、补缝和沥青颗粒直接在片元中生成，沿街区边缘保留排水沟。
// 每米一格，按建模坐标烘焙墙脚遮蔽、路灯和沿街商铺的漫反射范围。
function metroIrradiance() {
  const size=1024, data=new Uint8Array(size*size*4);
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  function stamp(x,z,w,d,r,channel) {
    x+=size/2; z+=size/2;
    for(let j=Math.max(0,Math.floor(z-d/2-r));j<Math.min(size,z+d/2+r);j++){
      const dz=Math.max(0,Math.abs(j+.5-z)-d/2);
      for(let i=Math.max(0,Math.floor(x-w/2-r));i<Math.min(size,x+w/2+r);i++){
        const dx=Math.max(0,Math.abs(i+.5-x)-w/2);
        const t=Math.max(0,1-(dx*dx+dz*dz)/(r*r)), k=4*(j*size+i)+channel;
        data[k]=Math.max(data[k],Math.round(255*t*t*t));
      }
    }
  }
  return {texture,
    building(x,z,w,d,shop=false){
      stamp(x,z,w,d,5,0);
      if(shop) stamp(x,z,w,d,9,2);
    },
    lamp(x,z){stamp(x,z,0,0,15,1);stamp(x,z,0,0,1.7,3);},
    tree(x,z){stamp(x,z,0,0,3.6,3);}
  };
}

function metroPavement(scene,s,bake) {
  const mat=new THREE.MeshLambertMaterial();
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{streetBake:{value:bake.texture},streetNight:metroNight,
      streetRain:WIND.rain,streetSky:waterSky});
    shader.vertexShader='uniform vec3 cityOrigin; varying vec3 street; varying vec3 roadView; varying float curbSide;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nstreet=position-cityOrigin;roadView=mvPosition.xyz;curbSide=1.-abs(normal.y);');
    Object.assign(shader.uniforms,{cityHeights:metroEnvironment,cityOrigin:metroOrigin});
    Object.assign(shader.uniforms,{roadNoise:SAND.noise,waterLevelRoad:roadWater});
    shader.fragmentShader=metroReflection+puddleShader+`uniform sampler2D streetBake;
      uniform float streetNight,streetRain;
      uniform vec3 streetSky;
      varying vec3 street,roadView;
      varying float curbSide;
      // 保持远处标线的像素覆盖率，不随视距把细线加粗成亮带。
      float stripeCoverage(float offset,float radius,float pixelWidth){
        float w=max(.012,pixelWidth);
        return clamp((radius+.5*w-abs(offset))/w,0.,min(1.,2.*radius/w));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=street.xz;
      vec2 lane=abs(mod(p+36.,72.)-36.);
      float curb=min(lane.x,lane.y);
      float dist=length(roadView);
      float grain=fract(52.982*fract(dot(floor(p*18.),vec2(.0671,.00584))))-.5;
      float nearMix=1.-smoothstep(22.,94.,dist);
      grain*=.12;
      vec2 footprint=fwidth(p);
      float across=lane.x<lane.y?footprint.x:footprint.y;
      float forward=lane.x<lane.y?footprint.y:footprint.x;
      if(curbSide>.5) {
        diffuseColor.rgb=vec3(.32,.34,.36);
      } else if(street.y>.2) {
        vec2 tile=p/1.8;
        vec2 seam=abs(fract(tile+.5)-.5);
        float slab=fract(sin(dot(floor(tile),vec2(5.48,71.4)))*813.);
        vec3 paving=vec3(.456,.466,.465)*(.94+.12*slab+.12*grain*nearMix);
        float joints=1.-smoothstep(.001,.019+min(.07,length(fwidth(tile))*.45),min(seam.x,seam.y));
        paving*=1.-.39*joints*(1.-smoothstep(32.,128.,dist));
        if(curb<9.38) paving*=.77;
        paving=mix(paving,vec3(.77,.48,.11)*(.88+.12*sin(49.*(p.x+p.y))*nearMix),
          stripeCoverage(curb-10.35,.21,across));
        diffuseColor.rgb=paving;
      } else {
        float wear=.91+.08*cos(curb*3.)+.27*grain*nearMix;
        diffuseColor.rgb=vec3(.063,.077,.094)*wear;
        if(curb>8.36) diffuseColor.rgb*=.63;
        // 沿最近的街道轴线绘制，路口两侧单独保留过街区。
        float along=max(lane.x,lane.y);
        float roadMark=stripeCoverage(curb-7.4,.08,across);
        float dash=stripeCoverage(curb-3.91,.07,across);
        roadMark=max(roadMark,dash*stripeCoverage(mod(along+3.,6.)-3.,1.5,forward));
        vec3 stripe=vec3(.94,.91,.79);
        float bars=stripeCoverage(mod(curb+.64,1.28)-.64,.37,across);
        float crosswalk=mix(bars,.58,smoothstep(.48,1.28,across))
          *stripeCoverage(along-11.3,1.48,forward)*stripeCoverage(curb,6.84,across);
        float yellow=stripeCoverage(curb-.22,.08,across);
        float visible=1.-smoothstep(125.,580.,dist);
        if(along>14.) {
          diffuseColor.rgb=mix(diffuseColor.rgb,stripe,roadMark*visible);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.54,.11),yellow*visible);
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,stripe,crosswalk*(.48+.52*visible));
      }
      diffuseColor.rgb*=vec3(.83,.92,1.08)*(.86+.14*smoothstep(8.,16.,curb));`)
    .replace('#include <output_fragment>',`
      vec4 baked=texture2D(streetBake,p/1024.+.5);
      outgoingLight*=1.-.49*max(baked.r,baked.a);
      vec3 spill=baked.g*vec3(.98,.62,.26)+baked.b*vec3(.66,.31,.12);
      outgoingLight+=spill*streetNight*(.055+.62*diffuseColor.rgb);
      float pool=0.;
      float wet=max(streetRain,waterLevelRoad);
      if(wet>.001 && curbSide<.5) {
        vec3 viewDir=inverseTransformDirection(normalize(roadView),viewMatrix);
        float grazing=pow(1.-abs(viewDir.y),3.);
        // 路拱排水，路缘和排水沟附近更容易蓄水。
        float retention=street.y>.2 ? -.075 : .115*smoothstep(3.,8.6,curb)-.05;
        pool=puddleCover(p+cityOrigin.xz,retention,dist);
        vec3 reflectedSky=cityReflection(street,vec3(viewDir.x,-viewDir.y,viewDir.z),streetSky,streetNight,0.);
        vec3 sheen=reflectedSky*.32*(1.-baked.r)+spill*streetNight*.38;
        outgoingLight=outgoingLight*(1.-.25*wet)+sheen*wet*grazing*.62;
        outgoingLight=mix(outgoingLight,outgoingLight*.44+reflectedSky*.53+spill*streetNight*.16,pool);
      }
      #include <output_fragment>
      gl_FragColor.a=1.-.8*pool;`);
  };
  // 路基顶面直接绘制标线和积水，避免与相差 1 毫米的覆层争夺深度。
  const geo=new SolidGeometry().at(s.x,s.h,s.z);
  geo.box(CITY_EDGE*2,.32,CITY_EDGE*2,0,-.19,0,P.white);
  for(let i=-CITY_HALF;i<CITY_HALF;i++) for(let j=-CITY_HALF;j<CITY_HALF;j++) {
    const x=(i+.5)*CITY_BLOCK,z=(j+.5)*CITY_BLOCK;
    if(!cityPlaza(s.x+x,s.z+z)) geo.box(54,.25,54,x,.13,z,P.white);
  }
  const mesh=geo.mesh(mat,false);
  mesh.name='镜湖新城 · 道路与步道';
  scene.add(mesh);
  return geo;
}


// 东侧金融楼。三个椭圆形退台由同一条参数曲线放样，幕墙与钢肋共用分段。
function metroArcTower(b,s,x,z,glass,trim) {
  const metal=col(0xc5dbe1), edge=col(0x233f54), blue=col(0x246987);
  const foot=b.collision.at(s.x+x,s.h,s.z+z);
  const N=32;
  for(const [y,h,rx,rz] of [[24.36,120,19,16],[144.36,112.5,16.7,14.3],[256.86,90,14.3,12.5]]) {
    const pt=(i,v,k=1)=>[rx*k*Math.sin(i*2*Math.PI/N),v,rz*k*Math.cos(i*2*Math.PI/N)];
    for(let i=0;i<N;i++) {
      panel(glass,pt(i,y),pt(i+1,y),pt(i+1,y+h),pt(i,y+h),blue);
      trim.tri([0,y+h,0],pt(i,y+h),pt(i+1,y+h),edge);
      beam(trim,pt(i,y,1.003),pt(i,y+h,1.003),i%4?.19:.46,metal);
      for(let level=0;level<h-.01;level+=15) {
        const t=level+y;
        panel(trim,pt(i,t,1.012),pt(i+1,t,1.012),pt(i+1,t+.39,1.012),pt(i,t+.39,1.012),edge);
      }
      beam(trim,pt(i,y+h,1.025),pt(i+1,y+h,1.025),.78,metal);
      if(y>250) {
        const crown=j=>pt(j,y+h+7+6*Math.cos(j*2*Math.PI/N),.98);
        beam(trim,pt(i,y+h),crown(i),.39,metal);
        beam(trim,crown(i),crown(i+1),.55,metal);
        panel(glass,pt(i,y+h),pt(i+1,y+h),crown(i+1),crown(i),blue);
      }
    }
    foot.add(new THREE.CylinderGeometry(rx,rx,h,32),edge,foot.xf(0,y+h/2,0,0,0,0,1,1,rz/rx));
  }
  const fl=b.flight.at(s.x+x,s.h,s.z+z);
  // 弧形冠墙中间是空的，保留内侧屋面。
  for(let i=0;i<N;i++) {
    const a=(i+.5)*2*Math.PI/N;
    fl.box(3.1,8+6*Math.cos(a),1.2,14.1*Math.sin(a),346.86,12.4*Math.cos(a),metal,a);
  }
  trim.cyl(.22,.7,23,0,346.86,0,metal,10);
  fl.cyl(.6,.6,23,0,346.86,0,metal,8);
  GLOW.at(s.x+x,s.h,s.z+z).ball(.55,0,369.85,0,P.white);
  for(const u of [-1,1]) {
    trim.box(5.2,5.1,.51,0,.38,u*17.2,edge);
    for(const v of [-1,1]) trim.box(2.27,4.5,.22,v*1.2,.42,u*17.53,blue);
  }
}

// 公园的四面钟与学校钟楼共用一组实例，每个游戏分钟只刷新一次。
function metroClocks(scene,s) {
  const faces=[];
  const hand=new THREE.Object3D();
  hand.rotation.order='YXZ';
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,.075).translate(0,.41,0),
    new THREE.MeshLambertMaterial({color:0x162735}),10);
  mesh.name='镜湖新城 · 时钟指针';
  mesh.position.set(s.x,s.h,s.z);
  scene.add(mesh);
  let last=-1;
  return {
    face(x,y,z,yaw,r) { faces.push({x,y,z,yaw,r}); },
    update(hours) {
      const minutes=Math.floor(hours*60);
      if(minutes===last) return;
      last=minutes;
      let n=0;
      for(const {x,y,z,yaw,r} of faces) for(const minute of [false,true]) {
        const d=minute?.18:.08;
        hand.position.set(x+d*Math.sin(yaw),y,z+d*Math.cos(yaw));
        hand.rotation.set(0,yaw,-2*Math.PI*minutes/(minute?60:720),'YXZ');
        hand.scale.set(r*(minute?.059:.088),r*(minute?.91:.65),1);
        hand.updateMatrix();
        mesh.setMatrixAt(n++,hand.matrix);
      }
      mesh.count=n;
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
}

function metroParkArt(g,scene,s,x,z,i,j,clocks) {
  const bronze=col(0xb57c38),gold=col(0xf2c269),ink=col(0x223d45),green=col(0x348277);
  const ring=(r,w,y,a,c)=>g.add(new THREE.TorusGeometry(r,w,8,48),c,g.xf(0,y,0,0,a));
  if(i===-1 && j===-1) {
    // 三层铜盘喷泉，粒子沿抛物线回落到下一级水面。
    for(const [y,r] of [[1.14,2.74],[2.58,1.75],[3.81,.94]]) {
      g.cyl(r,r*.54,.41,0,y-.41,0,green,32);
      ring(r,.114,y,Math.PI/2,gold);
      g.cyl(r-.07,r-.07,.054,0,y-.028,0,col(0x3ba6bb),40);
      if(y<3) g.cyl(.36,.59,1.26,0,y,0,bronze,16);
    }
    const seeds=[];
    for(let t=0;t<3;t++) for(let n=0;n<12;n++) for(let p=0;p<34;p++)
      seeds.push((n+t*.5)*Math.PI/6,(p+.37*n)/34,t);
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
    geom.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,3,0),5);
    const mat=new THREE.ShaderMaterial({
      uniforms:{clock:WIND.time,night:metroNight},transparent:true,depthWrite:false,
      vertexShader:`
        uniform float clock;
        varying float alpha;
        void main() {
          float t=position.z;
          float u=fract(position.y+clock*(t>1.5?.83:1.45));
          float a=position.x+.023*sin(position.y*271.);
          float from=t<.5?1.71:t<1.5?.91:.09;
          float to=t<.5?2.54:t<1.5?1.56:.77;
          float start=t<.5?2.6:t<1.5?3.83:3.88;
          float end=t<.5?1.16:t<1.5?2.61:3.84;
          float r=mix(from,to,u);
          float y=mix(start,end,u)+u*(1.-u)*(t>1.5?8.8:1.9);
          vec4 eye=modelViewMatrix*vec4(r*sin(a),y,r*cos(a),1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(69./max(1.,-eye.z),1.,7.);
          alpha=1.-smoothstep(65.,175.,-eye.z);
        }`,
      fragmentShader:`
        uniform float night;
        varying float alpha;
        void main() {
          float falloff=1.-smoothstep(.17,.5,length(gl_PointCoord-.5));
          gl_FragColor=vec4(mix(vec3(.8,.97,1.),vec3(.26,.81,1.),night),falloff*alpha*.84);
        }`
    });
    const water=new THREE.Points(geom,mat);
    water.position.set(s.x+x,s.h,s.z+z);
    water.name='镜湖新城 · 铜盘喷泉';
    scene.add(water);
  } else if(i===0 && j===-1) {
    g.cyl(.48,.76,5.58,0,1.12,0,ink,12);
    for(let n=0;n<4;n++) {
      const a=n*Math.PI/2;
      g.at(x,0,z,a);
      g.box(3.46,3.52,.22,0,5.31,1.62,ink);
      g.add(new THREE.CylinderGeometry(1.52,1.52,.13,32),P.white,g.xf(0,7,1.81,0,Math.PI/2));
      g.add(new THREE.TorusGeometry(1.53,.1,6,36),gold,g.xf(0,7,1.89));
      for(let m=0;m<12;m++) g.ball(.085,1.29*Math.sin(m*Math.PI/6),7+1.29*Math.cos(m*Math.PI/6),1.9,ink);
      clocks.face(x+1.89*Math.sin(a),7,z+1.89*Math.cos(a),a,1.52);
      g.ball(.15,0,7,2.12,gold);
    }
    g.at(x,0,z);
    g.cone(2.84,1.85,0,8.83,0,green,4,Math.PI/4);
    g.ball(.29,0,10.7,0,bronze);
  } else if(i===-1) {
    g.cyl(.23,.56,2.1,0,1.09,0,bronze,16);
    g.ball(1.24,0,4.14,0,green,1,1,1,3);
    for(let n=0;n<4;n++) {
      g.add(new THREE.TorusGeometry(1.77+n*.33,.104,6,56),n%2?bronze:gold,g.xf(0,4.14,0,n*.81,n*.5));
      g.ball(.29,(1.77+n*.33)*Math.cos(n*.81),4.14,-(1.77+n*.33)*Math.sin(n*.81),n%2?green:gold);
    }
  } else {
    for(let n=0;n<8;n++) {
      const a=n*Math.PI/4;
      g.cyl(.14,.22,3.89,2.33*Math.sin(a),1.12,2.33*Math.cos(a),ink,8);
      g.at(x,0,z,a);
      beam(g,[0,5,2.91],[0,6.94,0],.14,gold);
    }
    g.at(x,0,z);
    g.cone(3.05,1.91,0,5,0,green,8);
    g.cyl(3.06,2.94,.22,0,4.85,0,bronze,8);
    g.ball(.26,0,7,0,gold);
  }
}


// 只占用公园两侧铺装带，留出靠车道的连续通道。
function metroCafe(b,s,x,z,signs) {
  const g=b.detail(x,0,z),steel=col(0x263a40),oak=col(0xa26038),cream=col(0xffedc4);
  const canvas=col(x>0?0x1e7975:0xb84232),brass=col(0xcd954c);
  function parasol(u,v,r,y) {
    g.cyl(.056,.082,y-.38,u,.38,v,steel,8);
    g.ball(.12,u,y+.04,v,brass);
    const rim=(i,t,h)=>[u+t*r*Math.sin(i*Math.PI/6),y+h,v+t*r*Math.cos(i*Math.PI/6)];
    for(let i=0;i<12;i++) {
      const c=i%2?cream:canvas;
      g.tri([u,y,v],rim(i,.46,-.19),rim(i+1,.46,-.19),c);
      panel(g,rim(i,.46,-.19),rim(i,1,-.69),rim(i+1,1,-.69),rim(i+1,.46,-.19),c);
      panel(g,rim(i,1,-.69),rim(i,1,-.94),rim(i+1,1,-.94),rim(i+1,1,-.69),c);
      beam(g,rim(i,0,-.48),rim(i,1,-.73),.04,steel);
    }
  }
  for(const v of [-5,0,5]) {
    const u=23.64;
    parasol(u,v,2.04,3.92);
    g.cyl(.91,.91,.115,u,1.32,v,oak,20);
    g.cyl(.28,.42,.87,u,.46,v,steel,10);
    b.collision.at(s.x+x+u,s.h,s.z+z+v).cyl(.83,.83,3.1,0,.38,0,steel,10);
    for(const sign of [-1,1]) {
      const p=v+sign*1.47;
      g.cyl(.41,.4,.1,u,.91,p,oak,12);
      for(const a of [-1,1]) {
        g.box(.069,1.21,.065,u+a*.31,.39,p+sign*.26,steel);
        g.box(.069,.58,.065,u+a*.31,.39,p-sign*.23,steel);
      }
      g.box(.79,.31,.09,u,1.37,p+sign*.27,oak);
      g.cyl(.17,.17,.037,u+.23,1.435,v+sign*.48,cream,10);
      g.cyl(.112,.08,.2,u+.23,1.46,v+sign*.48,cream,10);
      g.cyl(.093,.093,.018,u+.23,1.659,v+sign*.48,P.woodD,10);
    }
  }
  const u=-23.8;
  parasol(u,0,2.33,4.16);
  b.box(1.65,1.16,3.64,x+u,.91,z,canvas);
  g.box(1.87,.15,3.88,u,2.07,0,cream);
  for(const side of [-1,1]) {
    for(const v of [-1.22,1.22]) {
      g.add(new THREE.CylinderGeometry(.49,.49,.14,18),steel,g.xf(u+side*.83,.9,v,0,0,Math.PI/2));
      g.ball(.23,u+side*.93,.9,v,brass,.36,1,1);
    }
    signs.add(3,x+u+side*.84,1.61,z,3.05,.79,side*Math.PI/2);
    for(let n=0;n<3;n++) {
      g.ball(.23,u+.28*side,2.34,-1.33+n*.42,brass,1.1,.81,.82,1);
      g.cyl(.112,.14,.56,u+.29*side,2.15,.61+n*.41,n%2?canvas:cream,9);
    }
  }
}

// 外围采用独立随机序列，中心城区原有店铺、楼高和树木位置保持不变。
function cityOuterBlocks(b,s,glass,trim,frames,bake) {
  const random=mulberry32(7309);
  const colors=[0xba6748,0xe6ceb0,0x6796ad,0x48677e,0x76a3a4,0xe2dad0].map(col);
  const rim=col(0xe7ddcd),slate=col(0x354752),grass=col(0x86b83e);
  function apartment(x,z,w,d,levels,c) {
    const h=.38+7*Math.max(3,Math.round(levels));
    w=Math.min(w*1.09,w<20?20.4:42);
    d=Math.min(42,d*1.1);
    bake.building(x,z,w,d);
    bake.roof(x,z,w,d,h,c.r>c.b?.82:.15);
    glass.at(x,0,z);
    trim.at(x,0,z);
    const hit=b.collision.at(s.x+x,s.h,s.z+z);
    glass.box(w,h-.38,d,0,.38,0,c);
    frames.section(x,z,w,d,.38,h);
    hit.box(w,h-.38,d,0,.38,0,c);
    trim.box(w+.6,.66,d+.6,0,7.16,0,rim);
    trim.box(w+.8,.91,d+.8,0,h,0,slate);
    if(h>77) {
      glass.box(w*.74,13.6,d*.78,0,h+.91,0,c);
      frames.section(x,z,w*.74,d*.78,h+.91,h+14.51);
      hit.box(w*.74,13.6,d*.78,0,h+.91,0,c);
      trim.box(w*.74+.51,.64,d*.78+.51,0,h+14,0,rim);
    }
    const top=h+(h>77?14.64:.91);
    trim.box(w*.37,2.7,d*.32,0,top,0,slate);
    const air=b.flight.at(s.x+x,s.h,s.z+z);
    air.box(w+.8,.91,d+.8,0,h,0,slate);
    if(h>77) air.box(w*.74+.51,.64,d*.78+.51,0,h+14,0,rim);
    air.box(w*.37,2.7,d*.32,0,top,0,slate);
    const facade=b.cityKit.facade;
    const roof=facade(s.x+x,s.h+top,s.z+z);
    roof.service(w*.37,2.7,d*.32);
    roof.rooftop(h>77?w*.74:w,h>77?d*.78:d,b.flight.at(s.x+x,s.h+top,s.z+z));
    air.at(s.x+x,s.h,s.z+z);
    const style=Math.abs(Math.round(x*7+z*11+h))%6;
    for(const u of [-1,1]) {
      const face=facade(s.x+x,s.h,s.z+z+u*d/2,u>0?0:Math.PI);
      face.entry(w,style);
      // 栏板和花槽收在挑台碰撞范围内，屋顶中间留给铠甲降落。
      const count=w>28?2:1;
      for(let j=0;j<count;j++){
        const q=count===1?0:(j-.5)*w*.52;
        const width=Math.min(w*.43,9.65);
        for(let floor=1;floor*7+4<h;floor++){
          const y=.38+floor*7;
          if((floor+style)%4===0) continue;
          face.box(width,.33,2.13,q,y,.99,rim);
          face.box(width,.18,.2,q,y+1.93,1.96,slate);
          face.box(width,.59,.16,q,y+.33,1.96,c);
          for(let k=-3;k<=3;k++) face.box(.1,1.16,.13,q+k*(width-.22)/6,y+.86,1.96,slate);
          for(const v of [-1,1]) face.box(.16,1.62,1.86,q+v*(width/2-.09),y+.33,1.04,rim);
          if((style+floor+j)%3===0){
            face.box(2.5,.54,.75,q+1.7,y+.34,1.33,col(0xae6445));
            face.box(2.34,.56,.64,q+1.7,y+.86,1.33,col(0x527341));
          }
          air.box(width,2.12,2.13,u*q,y,u*(d/2+.99),slate);
        }
      }
      trim.box(5.5,5.1,.51,0,.39,u*d/2,slate);
      trim.box(7.6,.36,2.38,0,5.4,u*(d/2+1),c);
      for(const v of [-1,1]) {
        trim.box(2.25,4.5,.36,v*1.26,.39,u*(d/2+.27),colors[2]);
        trim.box(.61,h,.65,v*(w/2-.45),.38,u*d/2,rim);
      }
    }
  }
  for(let i=-CITY_HALF;i<CITY_HALF;i++) for(let j=-CITY_HALF;j<CITY_HALF;j++) {
    const x=(i+.5)*CITY_BLOCK,z=(j+.5)*CITY_BLOCK;
    if(Math.max(Math.abs(x),Math.abs(z))<216 || cityPlaza(s.x+x,s.z+z)) continue;
    const type=Math.floor(random()*colors.length),stories=Math.floor(random()*12);
    const levels=Math.max(Math.abs(i+.5),Math.abs(j+.5))===CITY_HALF-.5
      ? 4+Math.floor(stories*.52) : 5+stories;
    if((i*3+j*7)%9===0) {
      b.lawn(40,.1,40,x,.38,z,grass);
      for(const a of [-13,0,13]) for(const d of [-13,13])
        b.plant('round',s.x+x+a,s.h+.46,s.z+z+d,1.24,random()*6);
    } else if((i+j)%2===0) {
      apartment(x-11,z,18,35,levels,colors[type]);
      apartment(x+11,z,19,31,levels*.69,colors[(type+1)%6]);
    } else apartment(x,z,32+random()*8,31+random()*9,levels*1.26,colors[type]);
    for(const u of [-1,1]) {
      b.plant('round',s.x+x+u*23,s.h+.38,s.z+z+u*15,.92,random()*6);
      bake.tree(x+u*23,z+u*15);
      b.cyl(.12,.21,6,x+u*24,.38,z-u*23,slate,7);
      bake.lamp(x+u*24,z-u*23);
      trim.at(x,0,z).box(.66,.5,.66,u*24,6.38,-u*23,rim);
      GLOW.at(s.x+x,s.h,s.z+z).box(.71,.55,.71,u*24,6.36,-u*23,P.white);
    }
  }
  // 外圈九米宽林荫步道，南北干道各留一个入口。
  for(let a=0;a<4;a++) {
    b.at(s.x,s.h,s.z,a*Math.PI/2);
    for(const u of [-1,1]) b.box(432,.25,9,u*225,.13,445.5,rim);
    for(let k=-13;k<=13;k++) if(k!==0) {
      const x=a%2?445.5:k*32,z=a%2?k*32:445.5;
      b.plant('round',s.x+x*(a===3?-1:1),s.h+.38,s.z+z*(a===2?-1:1),1.08,random()*6);
    }
  }
  b.at(s.x,s.h,s.z);
}

function buildMetro(b,s,scene) {
  return finishStages(buildMetroStages(b,s,scene));
}

function* buildMetroStages(b,s,scene) {
  const kit=b.cityKit=cityCraft(scene);
  const frames=studioFrames(s,scene);
  b.metroClocks=metroClocks(scene,s);
  const signs=cityLettering(scene,s);
  const bake=metroIrradiance();
  bake.roof=metroSkyline(s);
  b.metroFloor=metroPavement(scene,s,bake);
  const rng=mulberry32(8116), step=CITY_BLOCK;
  const glass=new GeoBuilder(),trim=new GeoBuilder();
  const chalk=col(0xf6f1dc),steel=col(0x354052),brass=col(0xdca357),stone=col(0xd4ccb9);
  const palette=[0x40849b,0x5b7289,0xe6cfaa,0x64989f,0x974f38,0xc5d8de,0x305677].map(col);
  const lawn=col(0x8cbe42),walk=col(0xb2b3b0);
  b.at(s.x,s.h,s.z);
  const tree=(x,z,k)=>{
    bake.tree(x,z);
    b.plant('round',s.x+x,s.h+.37,s.z+z,k,rng()*6);
  };
  function tower(x,z,w,d,floors,type,spire) {
    const height=9.36+(floors-1)*7.5;
    const curved=x===108 && z===-36;
    if(!curved) {
      w=w<20?20.3:Math.min(43,w*1.1);
      d=Math.min(43,d*1.1);
    }
    const tint=palette[type],frame=type===2?stone:type===4?col(0xac6c53):steel;
    glass.at(x,0,z);
    trim.at(x,0,z);
    // 裙楼和塔身同步登记实心轮廓，顶部逐级退台。
    const volume=(width,depth,y,h,c)=>{
      frames.section(x,z,width,depth,y,y+h);
      glass.box(width,h,depth,0,y,0,c);
      b.collision.at(s.x+x,s.h,s.z+z).box(width,h,depth,0,y,0,c);
      trim.box(width+.56,.54,depth+.56,0,y+h-.5,0,frame);
    };
    volume(w,d,.36,24,tint);
    bake.building(x,z,w,d,true);
    bake.roof(x,z,w,d,height,tint.r>tint.b?.84:.16);
    const roof=kit.facade(s.x+x,s.h+height,s.z+z);
    if(!curved && !spire){
      if(type!==4) roof.service((w-3)*.41,4.7,(d-3)*.42);
      roof.rooftop(w-3,d-3,b.flight.at(s.x+x,s.h+height,s.z+z));
      b.flight.at(s.x+x,s.h,s.z+z);
    }
    const tw=w-3,td=d-3;
    if(!curved) volume(tw,td,24.36,height-24.36,tint);
    const fine=b.detail(x,0,z);
    const shop=Math.abs(Math.round(x*3+z*7+height))%6;
    const awning=[0x21594e,0x914758,0x294465,0xaf5735,0x307b8c,0x473e47][shop];
    for(const side of [-1,1]){
      const face=kit.facade(s.x+x+side*w/2,s.h,s.z+z,side*Math.PI/2);
      const id=(shop+(side>0?2:4))%6;
      face.logo(0,6.02,.51,Math.min(11,d*.39),1.64,id);
      for(const k of [-2,-1,1,2]){
        face.boutique(k*d*.19,.92,.61,d*.158,3.9,id);
        face.box(d*.18,.34,.16,k*d*.19,5.3,1.74,col(awning));
      }
      if(curved) continue;
      // 幕墙竖向遮阳翼与层间检修带，沿侧面交替布置。
      for(let k=-2;k<=2;k++){
        const v=k*(d-3)*.161;
        face.box(.24,height-24.5,.83,v,24.42,-.99,type===2?brass:steel);
        face.box(.12,height-24.5,.12,v,24.42,-.53,type===4?brass:walk);
      }
      for(let y=31.86;y<height-1;y+=30){
        face.box(d-2.8,.65,.76,0,y,-1.05,steel);
        face.box(d-2.7,.11,.96,0,y+.64,-1.05,brass);
      }
    }
    for(const face of [-1,1]) {
      const f=d/2;
      const r=b.detail(x,0,z,face>0?0:Math.PI);
      const half=w/2-1.1;
      // 玻璃门、铜拉手和左右橱窗。展示架内侧用深色衬板压出层次。
      for(const side of [-1,1]) {
        const bay=half-2.32,m=side*(2.32+bay/2);
        r.box(bay,5.06,.49,m,.39,f+.23,steel);
        r.box(bay-.32,4.5,.16,m,.67,f+.5,col(0x315465));
        r.box(.075,1.16,.16,side*.27,1.41,f+.49,brass);
        r.box(bay,.29,.79,m,.44,f+.34,stone);
        r.box(bay,.12,.36,m,2.72,f+.65,brass);
        const n=Math.ceil(bay/2.6);
        for(let k=0;k<n;k++) {
          const u=m+bay*((k+.5)/n-.5);
          r.box(.14,4.56,.31,u-bay/n/2,.7,f+.66,steel);
          r.box(1.21,.12,.35,u,1.18,f+.68,P.wood);
          for(let t=-1;t<=1;t++) {
            const item=u+t*.34;
            if(shop===1) {
              r.cyl(.16,.11,.37,item,1.24,f+.75,P.wood,7);
              r.ball(.23,item,1.77+.1*t,f+.74,t?col(0xce525c):chalk,1,1.13,.9,0);
            } else if(shop===3||shop===0) {
              r.ball(.19,item,1.43,f+.75,t?brass:stone,1,.81,1,1);
            } else {
              r.box(.24,.4+.24*Math.cos(k+t+side+shop),.28,item,1.24,f+.74,
                [chalk,brass,col(0xb95639),col(0x659a82)][(t+1+k+shop)%4]);
            }
          }
          r.box(1.43,.09,.16,u,4.92,f+.68,chalk);
        }
      }
      r.box(w-1.15,.25,2.12,0,5.92,f+1.02,col(awning));
      for(let n=0;n<17;n++) r.box((w-1.2)/17,.33,.16,(n-8)*(w-1.2)/17,5.66,f+2,n%2?chalk:col(awning));
      r.box(8.48,1.61,.51,0,6.2,f+.3,steel);
      signs.add(shop,x,7,z+face*(f+.58),8.26,1.49,face<0?Math.PI:0);
    }
    if(curved) {
      metroArcTower(b,s,x,z,glass,trim);
      return;
    }
    if(!spire) {
      for(const dir of [-1,1]) {
        fine.box(tw+.42,.76,.24,0,height,dir*td/2,frame);
        fine.box(.24,.76,td,dir*tw/2,height,0,frame);
        fine.cyl(1.47,1.47,.17,dir*tw*.29,height+2.59,0,steel,16);
        for(let n=-2;n<=2;n++) fine.box(2.12,.07,.08,dir*tw*.29,height+2.76,n*.36,walk);
        for(let n=0;n<5;n++) fine.box(3.3,.11,.12,dir*tw*.29,height+.48+n*.41,2,steel);
      }
      const air=b.flight.at(s.x+x,s.h,s.z+z);
      for(const u of [-1,1]) {
        air.box(tw+.42,.76,.24,0,height,u*td/2,frame);
        air.box(.24,.76,td,u*tw/2,height,0,frame);
        air.box(3.7,2.84,4.2,u*tw*.29,height,0,steel);
      }
      if(type===4) air.cyl(3.3,3.3,8.86,0,height,0,steel,16);
      else {
        air.box(tw*.41,4.7,td*.42,0,height,0,steel);
        if(height>90) air.box(1,16,1,0,height,0,steel);
      }
    }
    if(type===4) {
      for(let i=0;i<5;i++) fine.cyl(2.68,2.68,.12,0,height+2.3+i*1.06,0,steel,14);
      for(let i=0;i<14;i++) {
        const a=i*Math.PI/7;
        fine.cyl(.05,.05,1.27,3.1*Math.sin(a),height+1.92,3.1*Math.cos(a),steel,5);
      }
      fine.cyl(3.28,3.28,.14,0,height+1.87,0,frame,20);
      fine.add(new THREE.TorusGeometry(3.1,.074,5,28),steel,fine.xf(0,height+3.2,0,0,Math.PI/2));
      for(const v of [-.42,.42]) fine.box(.08,8.46,.12,v,height,2.84,steel);
      for(let n=0;n<15;n++) fine.box(.93,.08,.12,0,height+.36+n*.55,2.84,steel);
    } else if(!spire) {
      // 不同楼型交替采用外挑阳台和横向设备层。
      for(let y=31.86;y<height-2;y+=type===2?22.5:30) {
        if(type===2||type===3) for(const face of [-1,1]) {
          const u=face*(td/2+1.05);
          b.flight.box(tw*.62,1.7,2.3,0,y,u,stone);
          fine.box(tw*.62,.26,2.3,0,y,u,stone);
          fine.box(tw*.62,.13,.14,0,y+1.56,u+face,steel);
          for(let i=-5;i<=5;i++) fine.box(.09,1.4,.09,i*tw*.061,y+.22,u+face,steel);
        } else {
          fine.box(tw+.68,.66,td+.68,0,y,0,steel);
          fine.box(tw+.83,.14,td+.83,0,y+.67,0,walk);
        }
      }
    }

    for(const side of [-1,1]) {
      for(const sign of [-1,1]) trim.box(.86,height-24,.86,side*tw/2,24,sign*td/2,frame);
      for(let i=-2;i<=2;i++) {
        if(type===2 || spire) {
          trim.box(.62,height-24,.53,i*tw/5,24,side*td/2,stone);
          trim.box(.53,height-24,.62,side*tw/2,24,i*td/5,stone);
        }
        trim.box(.4,6.5,.55,i*w/5,.4,side*d/2,frame);
      }
      trim.box(4.3,5.1,.27,0,.43,side*(d/2+.14),steel);
      for(const u of [-1,1]) trim.box(1.8,4.5,.14,u,.45,side*(d/2+.32),col(0x558192));
      if(!spire) trim.box(3.7,2.6,4,side*tw*.29,height,0,walk);
      // 街角店面与遮阳蓬。
      trim.box(.38,6.6,d-.8,side*w/2,.4,0,steel);
      for(let n=-2;n<=2;n++) {
        const cz=n*d*.19;
        trim.box(.16,4.5,d*.167,side*(w/2+.23),.76,cz,col(0x316680));
        const display=b.detail(x,0,z);
        display.box(.52,.32,d*.178,side*(w/2+.36),.44,cz,stone);
        display.box(.14,.11,d*.17,side*(w/2+.36),4.35,cz,brass);
        for(const u of [-1,1]) {
          display.box(.17,4.5,.11,side*(w/2+.36),.76,cz+u*d*.042,steel);
          display.box(.13,1.05,.15,side*(w/2+.46),1.89,cz+u*d*.042,brass);
        }
        GLOW.at(s.x+x,s.h,s.z+z).box(.19,.08,d*.15,side*(w/2+1.52),5.46,cz,P.white);
        trim.box(1.85,.29,d*.18,side*(w/2+.84),5.54,n*d*.19,n%2?stone:brass);
      }
      if(type===4) for(let h=24.36;h<height-4;h+=15) {
        const dz=side*(td/2+1.07);
        b.flight.box(7.4,1.44,2.33,0,h,dz,steel);
        trim.box(7.4,.23,2.33,0,h,dz,steel);
        trim.box(7.4,.11,.13,0,h+1.32,dz+side,steel);
        for(let n=-3;n<=3;n++) trim.box(.1,1.2,.11,n,h+.17,dz+side,steel);
        if(h+15<height-4) for(const u of [-.45,.45])
          beam(trim,[-2+u,h,dz],[2+u,h+15,dz],.13,steel);
      }
    }
    trim.box(w+.48,.58,d+.48,0,8.78,0,frame);
    if(spire) {
      for(let i=0;i<4;i++) {
        const a=tw*(.84-i*.185),c=td*(.84-i*.185),h=height+8*i;
        volume(a,c,h,8,tint);
        for(const side of [-1,1]) for(let n=-2;n<=2;n++) {
          trim.box(.73,9,.84,n*a*.21,h,side*c/2,brass);
          trim.box(.84,9,.73,side*a/2,h,n*c*.21,brass);
        }
      }
      trim.cyl(.65,3,12,0,height+32,0,brass,8);
      trim.cyl(.15,.68,16,0,height+44,0,steel,8);
      GLOW.at(s.x+x,s.h,s.z+z).ball(.68,0,height+60,0,chalk);
      b.flight.at(s.x+x,s.h,s.z+z).cyl(.7,3,12,0,height+32,0,brass,12);
      b.flight.box(1.4,16.7,1.4,0,height+44,0,steel);
    } else if(type===4) {
      trim.cyl(2.6,2.6,5,0,height+2,0,P.wood,12);
      trim.cone(3,1.86,0,height+7,0,steel,12);
      for(const u of [-1,1]) trim.box(.46,2.5,4,u*1.6,height,0,steel);
    } else {
      trim.box(tw*.41,4.7,td*.42,0,height,0,steel);
      if(height>90) trim.cyl(.12,.32,12,0,height+4,0,stone,6);
    }
  }
  yield [59.2,'搭建镜湖中心街区'];
  for(let i=-3;i<3;i++) for(let j=-3;j<3;j++) {
    const x=(i+.5)*step,z=(j+.5)*step;
    const park=Math.abs(x)<step && Math.abs(z)<step;
    b.box(54,.25,54,x,.13,z,walk);
    trim.at(x,0,z);
    for(const u of [-1,1]) {
      tree(x+u*23,z+u*13,.95);
      const a=x+u*24,c=z-u*24;
      bake.lamp(a,z-u*27);
      b.cyl(.16,.28,7,a,.38,c,steel,8);
      trim.box(.35,.32,3.7,u*24,7.18,-u*25.8,steel);
      trim.box(.85,.34,1.56,u*24,6.9,-u*27,chalk);
      GLOW.at(s.x+x,s.h,s.z+z).box(.87,.36,1.58,u*24,6.89,-u*27,chalk);
      trim.box(.4,1.72,.59,u*24,4.26,-u*24,steel);
      for(let n=0;n<3;n++) trim.ball(.156,u*24,4.59+n*.49,-u*24.31,col([0x1ab879,0xe3a431,0xef4335][n]));
    }
    const street=b.detail(x,0,z);
    // 转角街牌、消防栓、带格栅的雨水口。
    for(const u of [-1,1]) {
      street.box(4.7,1.08,.23,22*u,5.81,-24*u,steel);
      signs.add(i===0||i===-1?6:7,x+22*u,6.35,z-24*u+.13,4.56,1);
      const hx=u*18,hz=-u*25.4;
      street.cyl(.36,.42,1.18,hx,.39,hz,col(0xb53422),10);
      street.cyl(.45,.45,.15,hx,1.48,hz,steel,12);
      street.ball(.4,hx,1.6,hz,col(0xc63520),1,.75,1,1);
      street.box(1.17,.31,.32,hx,1,hz,brass);
      street.box(2.35,.019,.75,14*u,.14,u*27.55,steel);
      for(let m=-4;m<=4;m++) street.box(.082,.025,.67,14*u+.24*m,.16,u*27.55,walk);
    }
    if(park || (i===-3&&j===-1) || (i===2&&j===0)) {
      // 站亭放在人行道内侧，长椅背板有独立碰撞，保留整条机动车道。
      const dx=park?0:-8;
      street.box(10.2,.31,3.78,dx,4.22,24.55,steel);
      street.box(10,.18,3.48,dx,4.53,24.55,col(0x468c91));
      for(const side of [-1,1]) {
        b.box(.21,3.88,.24,x+dx+side*4.63,.38,z+23.37,steel);
        street.box(.22,3.03,2.13,dx+side*4.63,.67,24.44,col(0x659298));
      }
      b.box(9.2,2.76,.22,x+dx,.62,z+23.37,col(0x487681));
      street.box(7,.23,1.13,dx,.94,24.4,P.wood);
      for(let n=-1;n<=1;n++) street.box(.16,.59,.94,dx+n*2.9,.38,24.4,steel);
      signs.add(8,x+dx,3.98,z+26.47,6.6,1.07);
      street.box(6.8,1.14,.19,dx,3.4,26.34,steel);
      street.box(2,2.1,.16,dx+3.22,1.28,23.62,chalk);
      for(let n=0;n<5;n++) street.box(1.7,.08,.11,dx+3.22,1.51+n*.35,23.73,n%2?steel:col(0xb74024));
    }
    if(park) {
      metroCafe(b,s,x,z,signs);
      street.at(s.x+x,s.h,s.z+z);
      for(const u of [-1,1]) for(const v of [-1,1]) {
        b.lawn(18,.12,18,x+u*12.4,.38,z+v*12.4,lawn);
        for(let n=0;n<4;n++) tree(x+u*(7+n%2*9),z+v*(7+Math.floor(n/2)*9),.95+rng()*.42);
        for(let m=-2;m<=2;m++) street.box(4,.11,.17,u*11,.94,v*2.6+.2*m,P.wood);
        for(let m=0;m<3;m++) street.box(4,.16,.14,u*11,1.12+m*.22,v*3,P.woodD);
        for(const f of [-1,1]) street.box(.18,.61,.92,u*11+f*1.54,.38,v*2.6,steel);
        for(let n=0;n<15;n++) {
          const tx=u*(5+n*1.08),tz=v*(20+.35*Math.sin(n*8));
          street.ball(.76,tx,.78,tz,col(n%2?0x40763f:0x517f3e),1,.81,1,0);
          for(let m=-1;m<=1;m++) street.ball(.18,tx+.34*m,1.27+.16*Math.sin(m+n),tz+.22*m,
            col([0xe8929c,0xf7cb54,0xffede5][(n+m+1)%3]),1,.83,1,0);
        }
      }
      b.cyl(2.7,3,.75,x,.38,z,stone,20);
      metroParkArt(trim,scene,s,x,z,i,j,b.metroClocks);
      b.collision.at(s.x+x,s.h,s.z+z).cyl(2.7,2.7,i===0&&j===-1?10:6,0,1,0,stone,10);
      continue;
    }
    const place=METRO_PLACES.find(p=>p.i===i && p.j===j);
    if(place) {
      metroPublicBuilding(b,trim,scene,place,s.h,signs,bake);
      b.at(s.x,s.h,s.z);
      continue;
    }
    const landmark=(i===-2&&j===-1)||(i===1&&j===-2);
    if(i===1 && j===-1) tower(x,z,40,34,46,0,false);
    else if(landmark) tower(x,z,39,41,i<0?53:41,2,true);
    else if(Math.max(Math.abs(x),Math.abs(z))>150 && rng()<.76) {
      for(const u of [-1,1]) tower(x+u*10.8,z,19,32+4*rng(),7+Math.floor(rng()*8),u<0?4:2,false);
    } else tower(x,z,30+10*rng(),29+10*rng(),17+Math.floor(rng()*25),[0,1,3,5,6][Math.floor(rng()*5)],false);
  }
  yield [59.5,'安装住宅与商铺立面'];
  cityOuterBlocks(b,s,glass,trim,frames,bake);
  frames.finish();
  yield [59.8,'建造镜湖地标高楼'];
  for(const t of CITY_TOWERS) buildCityLandmark(b,scene,t);
  b.at(s.x,s.h,s.z);
  b.metroClocks.update(9);
  signs.finish();
  for(const [geo,mat,name] of [[glass,metroFacade(),'幕墙'],[trim,metroPanes('civic'),'建筑细部与街道']]) {
    const mesh=geo.mesh(mat);
    mesh.position.set(s.x,s.h,s.z);
    mesh.name=s.name+' · '+name;
    scene.add(mesh);
  }
}

function metroPublicBuilding(b,g,scene,p,h,signs,bake) {
  b.at(p.x,h,p.z);
  g.at(p.x-SITE.metro.x,0,p.z-SITE.metro.z);
  const white=col(0xeeeade),steel=col(0x273746),glass=col(0x316680),sky=col(0x73afbd);
  const red=col(0xb42f29),brick=col(0xad5840),blue=col(0x174478),jade=col(0x087d83);
  const gold=col(0xe6aa45),cream=col(0xd7c2a0),purple=col(0x563558);
  const box=(...a)=>g.box(...a);
  // 招牌独立贴图，避免在远处堆叠文字精灵。无 DOM 的碰撞测试只构造实体。
  function sign(text,x,y,z,w,height,bg='#164268',fg='#ffffff') {
    box(w+.2,height+.2,.28,x,y-height/2-.1,z-.14,steel);
    if(typeof document==='undefined') return;
    const cv=document.createElement('canvas');
    cv.width=768;cv.height=128;
    const ctx=cv.getContext('2d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,768,128);
    ctx.font='bold 92px "Microsoft YaHei",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;
    ctx.fillText(text,384,69,728);
    const tex=new THREE.CanvasTexture(cv);
    tex.encoding=THREE.sRGBEncoding;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,height),new THREE.MeshBasicMaterial({map:tex}));
    mesh.position.set(p.x+x,h+y,p.z+z+.025);
    mesh.name=p.name+' · 门牌';
    scene.add(mesh);
  }
  const fine=b.detail();
  const accent=({hospital:jade,school:brick,police:blue,fire:red,cinema:purple,bank:cream,library:jade,mall:gold})[p.id];
  // 外墙凸窗、压顶线脚与竖向分格。楼面通风设备置于女儿墙之后。
  function wing(x,z,w,d,n,color,band) {
    bake.building(p.x-SITE.metro.x+x,p.z-SITE.metro.z+z,w,d);
    const top=9.38+7.5*(n-1);
    for(const side of [-1,1]){
      const face=b.cityKit.facade(p.x+x,h,p.z+z+side*d/2,side>0?0:Math.PI);
      for(let j=1;j<n;j++){
        const level=9.38+(j-1)*7.5;
        face.box(w-.7,.21,.94,0,level+5.08,.43,band);
        face.box(w-.7,.12,.18,0,level+5.3,.88,white);
        for(let u=-w/2+2;u<w/2-1;u+=3.15)
          face.box(.13,3.42,.42,u,level+1.56,.36,steel);
      }
    }
    bake.roof(p.x-SITE.metro.x+x,p.z-SITE.metro.z+z,w,d,top,.54);
    const air=b.flight.at(p.x,h,p.z);
    air.box(w+.7,.55,d+.7,x,top,z,band);
    b.box(w,top-.38,d,x,.38,z,color);
    box(w+.7,.55,d+.7,x,top,z,band);
    for(const side of [-1,1]) {
      fine.box(w,.66,.23,x,top+.55,z+side*(d/2-.16),white);
      fine.box(.23,.66,d,x+side*(w/2-.16),top+.55,z,white);
      const tx=x+side*(w/2-3.14),tz=z-d/2+3.3;
      if(w>14) {
        air.box(4.1,2.09,3.55,tx,top+.55,tz,steel);
        fine.box(4.1,1.84,3.35,tx,top+.56,tz,steel);
        for(let j=0;j<6;j++) fine.box(3.8,.12,.19,tx,top+.74+j*.25,tz+1.66,white);
        fine.cyl(1.37,1.37,.22,tx,top+2.42,tz,walkGrey,16);
      }
    }
    for(let i=0;i<n;i++) {
      const floor=i?9.38+(i-1)*7.5:.38,y=floor+(i?1.55:2.15);
      for(const side of [-1,1]) {
        const f=z+side*d/2;
        fine.box(w-.68,.15,.66,x,y-.13,f,band);
        fine.box(w-.68,.087,.29,x,y+3.15,f+side*.09,white);
        for(let j=1;j<w-1;j+=6.3) {
          fine.box(.48,i?7.5:9,.55,x+j-w/2,floor,f,band);
          fine.box(2.72,.46,.15,x+j+1.61-w/2,y+3.25,f+side*.16,sky);
        }
        box(w-1.6,4.32,.18,x,y,f,glass);
        box(.16,4.32,d-1.6,x+side*w/2,y,z,glass);
        for(let u=2;u<w-1;u+=3.15) box(.22,4.45,.32,x-w/2+u,y,f,white);
        for(let u=2;u<d-1;u+=3.15) box(.32,4.45,.22,x+side*w/2,y,z-d/2+u,white);
      }
      box(w+.45,.32,d+.45,x,y+4.48,z,band);
    }
    return top;
  }
  function lobby(x,z,c) {
    for(const side of [-1,1]) {
      fine.box(.1,1.38,.13,x+side*.59,1.46,z+.49,gold);
      fine.box(.88,.17,4.71,x+side*6.5,6.02,z+2.27,steel);
      fine.box(3,.65,1.37,x+side*8.51,.38,z+2.19,cream);
      for(let j=-1;j<=1;j++) fine.ball(.73,x+side*8.51+j*.93,1.18,z+2.19,col(0x457144),1,.86,.94,1);
    }
    for(let j=-3;j<=3;j++) fine.box(.13,.2,4.72,x+2*j,5.4,z+2.26,steel);
    fine.box(11,.05,2.71,x,.39,z+2.5,accent);
    box(10,5.3,.66,x,.38,z,steel);
    for(let j=-2;j<=2;j++) box(1.65,4.5,.14,x+j*1.86,.47,z+.36,sky);
    box(15,.51,5,x,5.51,z+2.24,c);
    for(const u of [-6.6,6.6]) b.cyl(.24,.28,5.15,x+u,.38,z+4,c,10);
  }
  function vehicle(x,z,kind) {
    const fire=kind==='fire',police=kind==='police',c=fire?red:white;
    const w=fire?8:police?5.8:6.6;
    fine.box(.16,.47,2.41,x-w/2,.99,z,steel);
    fine.box(.17,.38,1.43,x-w/2,1.51,z,steel);
    for(const side of [-1,1]) {
      fine.box(.24,.28,.49,x-w/2,1.54,z+side*.93,gold);
      fine.box(.43,.35,.3,x-w/2+.43,2.29,z+side*1.39,steel);
      fine.box(.11,.54,.33,x+w/2,1.26,z+side*.99,red);
      fine.box(.36,.091,.09,x-w/2+1.85,1.91,z+side*1.35,steel);
    }
    b.box(w,1.17,2.56,x,.95,z,c);
    box(w-2.1,police?.94:1.92,2.48,x+.91,2.1,z,c);
    box(1.84,1,2.47,x-w/2+1.13,2,z,col(0x30667f));
    box(2.12,.19,2.63,x-w/2+1.2,3,z,c);
    for(const side of [-1,1]) {
      const f=z+side*1.25;
      box(w,.32,.14,x,1.74,f,police?blue:fire?gold:red);
      for(const u of [-1,1]) {
        g.ball(.68,x+u*w*.32,1.04,f,steel,1,1,.47);
        g.ball(.33,x+u*w*.32,1.04,f+side*.24,white,1,1,.4);
      }
      if(fire) for(let j=0;j<3;j++) box(1.49,1.6,.16,x-.9+1.72*j,2.2,f,walkGrey);
      if(!police&&!fire) cross(x+1.2,3.05,f+side*.07,.35);
      if(police) box(3.23,.66,.17,x+.54,2.21,f,col(0x30667f));
      box(.68,.3,.6,x-w/2+1.33,3.18,z+side*.35,side>0?red:blue);
    }
    if(fire) {
      for(const v of [-.52,.52]) box(7,.2,.17,x,4.08,z+v,white);
      for(let j=-5;j<=5;j++) box(.14,.15,1.07,x+j*.61,4.11,z,white);
    }
  }
  function cross(x,y,z,k) {
    box(k,3*k,.18,x,y-1.5*k,z,red);
    box(3*k,k,.21,x,y-.5*k,z,red);
  }
  const walkGrey=col(0x99a5ae);
  if(p.id==='hospital') {
    const roof=wing(0,-9,34,20,9,white,jade);
    wing(0,5,42,11,3,white,jade);
    lobby(0,10.5,jade);
    box(8,45,1,0,24.9,1.49,white);
    cross(0,61,2.08,1.91);
    sign(p.name,0,9.15,10.98,16,3,'#00676f');
    sign('急 诊  EMERGENCY',0,5.98,15.39,14,1.48,'#ab2528');
    b.cyl(9.2,9.2,.53,0,roof+.52,-9,jade,48);
    g.add(new THREE.TorusGeometry(7,.19,6,48),white,g.xf(0,roof+1.07,-9,0,Math.PI/2));
    for(const u of [-2,2]) box(.82,.08,7,u,roof+1.07,-9,white);
    box(4,.08,.82,0,roof+1.07,-9,white);
    vehicle(-10,19,'ambulance');
    signs.add(9,g.ox+14,3.02,g.oz+18.18,7.8,1.69);
    b.box(8,1.8,.3,14,2.14,18,steel);
    for(const side of [-1,1]) b.box(.19,2,.21,14+side*3.6,.38,18,steel);
    for(let j=0;j<5;j++) fine.box(.43,.04,4.9,-14+j*2,.4,19,white);
    for(let j=0;j<12;j++) {
      const a=j*Math.PI/6;
      fine.cyl(.13,.21,.42,8.23*Math.sin(a),roof+1.06,-9+8.23*Math.cos(a),gold,8);
    }
  } else if(p.id==='school') {
    wing(0,-12,42,14,4,brick,cream);
    b.box(8,40,7,-10,.38,-3,brick);
    box(9,.67,8,-10,39.8,-3,cream);
    g.cone(6.37,6,-10,40.45,-3,steel,4,Math.PI/4);
    g.add(new THREE.CylinderGeometry(2.71,2.71,.39,32),white,g.xf(-10,36.3,.6,0,Math.PI/2));
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      g.ball(.14,-10+2.33*Math.sin(a),36.3+2.33*Math.cos(a),.84,steel);
    }
    b.metroClocks.face(g.ox-10,36.3,g.oz+.84,0,2.71);
    g.ball(.21,-10,36.3,1.08,gold);
    lobby(6,-5,cream);
    sign(p.name,6,8,-4.43,15,3,'#7b3324','#ffe3a2');
    for(const side of [-1,1]) {
      fine.box(.63,38.8,.51,-10+side*3.47,.38,.52,cream);
      for(let j=0;j<3;j++) {
        fine.box(1.8,5,.29,-10+side*1.68,2.2+j*8.4,.62,glass);
        fine.box(2.2,.25,.75,-10+side*1.68,2+j*8.4,.63,cream);
      }
    }
    for(const y of [1.1,32.32,39.05]) fine.box(8.55,.37,7.6,-10,y,-3,cream);
    box(31,.05,17,0,.39,12,jade);
    box(.14,.03,17,0,.45,12,white);
    g.add(new THREE.TorusGeometry(2.68,.082,5,32),white,g.xf(0,.49,12,0,Math.PI/2));
    for(const u of [-1,1]) {
      box(4.6,.04,6,u*13.14,.45,12,brick);
      box(31,.03,.13,0,.46,12+u*8.35,white);
      b.cyl(.13,.17,4.3,u*16,.38,12,steel,8);
      box(.18,1.75,3,u*15.13,3.37,12,white);
      g.add(new THREE.TorusGeometry(.58,.074,5,16),red,g.xf(u*14.5,3.59,12,0,Math.PI/2));
      for(let j=0;j<10;j++) {
        const a=j*Math.PI/5;
        beam(fine,[u*14.5+.56*Math.sin(a),3.59,12+.56*Math.cos(a)],
          [u*14.5+.34*Math.sin(a+.36),2.87,12+.34*Math.cos(a+.36)],.032,white);
      }
      for(let j=0;j<26;j++) {
        const q=t=>[u*(15.4-6.7*Math.sin(t*Math.PI/26)),.48,12+6.7*Math.cos(t*Math.PI/26)];
        beam(fine,q(j),q(j+1),.11,white,.025);
      }
    }
  } else if(p.id==='fire') {
    wing(-7,-10,27,16,4,brick,white);
    wing(14,-9,10,15,7,red,cream);
    b.box(38,9,10,0,.38,3,red);
    for(const u of [-12,0,12]) {
      box(10,6.37,.35,u,.39,8,steel);
      for(let j=0;j<10;j++) box(9.35,.51,.2,u,.56+j*.59,8.25,j===5?glass:white);
    }
    sign(p.name,0,8.1,8.54,17,2.18,'#a52119');
    vehicle(8,16,'fire');
    for(let i=0;i<4;i++) {
      const x=-17.9+i*12;
      fine.box(.46,.045,12.4,x,.39,14.5,white);
      for(let j=0;j<8;j++) fine.box(.91,.42,.36,x,.42+j*.42,8.13,j%2?steel:gold);
    }
    signs.add(10,g.ox-12,3.09,g.oz+8.52,7.8,1.26);
    for(let j=0;j<32;j++) fine.box(2.36,.1,.38,14,4+j*1.55,-1.13,steel);
    for(const u of [-1,1]) fine.box(.17,49,.38,14+u*1.18,3.95,-1.13,steel);
  } else if(p.id==='police') {
    wing(0,-6,36,23,5,white,blue);
    b.box(12,41,4,0,.38,7,blue);
    lobby(0,9,white);
    sign(p.name,0,8,9.32,11.82,2.4);
    sign('POLICE',0,16,9.34,10,2.4);
    g.cyl(.14,.39,10,0,41,7,steel,8);
    b.flight.at(p.x,h,p.z).box(1,10,1,0,41,7,steel);
    for(let j=0;j<4;j++) box(4-j*.64,.14,.36,0,45+j*1.53,7,steel);
    vehicle(11,18,'police');
    for(const u of [-1,1]) {
      fine.box(.47,40,.7,u*5.42,.39,9,white);
      fine.box(3.5,.08,9,u*14,.39,16,steel);
      for(let n=0;n<4;n++) fine.box(3.5,.03,.1,u*14,.47,12+n*2.75,white);
    }
    g.add(new THREE.CylinderGeometry(1.68,1.68,.45,8),gold,g.xf(0,12,9.32,0,Math.PI/2));
    g.add(new THREE.CylinderGeometry(1.22,1.22,.47,8),blue,g.xf(0,12,9.39,0,Math.PI/2));
  } else if(p.id==='bank'||p.id==='library') {
    const bank=p.id==='bank',c=bank?cream:white;
    wing(0,-7,40,23,4,c,walkGrey);
    lobby(0,4.5,steel);
    for(let u=-17.5;u<=18;u+=5) {
      b.cyl(.69,.92,12,u,.38,11,c,16);
      for(const y of [1.04,1.34,11.13,11.48]) fine.cyl(1.04,1.04,.21,u,y,11,c,16);
      for(let j=0;j<10;j++) {
        const a=j*Math.PI/5;
        fine.cyl(.074,.1,9.64,u+.78*Math.sin(a),1.52,11+.78*Math.cos(a),white,6);
      }
      for(const y of [.38,11.83]) box(2.3,.66,2.3,u,y,11,white);
    }
    box(40,3.8,9,0,12.42,8.7,c);
    sign(p.name,0,14.3,13.35,19,2.96,bank?'#41392e':'#254852','#ffdc91');
    if(bank) {
      g.gable(41,7,10,0,16.22,8.7,cream);
      for(const u of [-1,1]) {
        beam(fine,[u*20.5,16.2,13.75],[0,23.2,13.75],.67,white);
        fine.box(3.66,3.22,1.22,u*10,.38,5.31,steel);
        fine.box(2.69,1.04,.2,u*10,1.64,6,sky);
        signs.add(11,g.ox+u*10,3.14,g.oz+5.94,3.48,.72);
      }
      g.add(new THREE.TorusGeometry(1.54,.21,8,32),gold,g.xf(0,19,13.93));
    }
    else {
      g.ball(10,0,31.88,-5,jade,1,.76,1,3);
      for(let j=0;j<8;j++) g.add(new THREE.TorusGeometry(10,.13,5,32),gold,g.xf(0,31.88,-5,j*Math.PI/8,0,0,1,.76,1));
      g.cyl(.78,1.1,1.9,0,38.88,-5,gold);
      b.flight.at(p.x,h,p.z).box(16,9,16,0,31.88,-5,steel);
    }
  } else {
    const mall=p.id==='mall',color=mall?jade:purple;
    wing(0,-8,43,23,mall?6:4,white,color);
    b.box(42,14,10,0,.38,7,color);
    for(const side of [-1,1]) for(let i=0;i<3;i++) {
      const u=side*(9+4.65*i);
      box(4.2,11,.35,u,1.1,12,glass);
      if(mall) for(let j=-1;j<=1;j++) box(.55,13,.74,u+j*1.39,.74,12.4,[gold,sky,white][j+1]);
      else {
        box(3.79,8,.2,u,2,12.29,[brick,blue,jade][i]);
        g.ball(1.32,u,7.65,12.42,gold,1,1,.11);
        g.tri([u-1.86,2.3,12.54],[u+1.86,2.3,12.54],[u+.55,6.93,12.54],white);
      }
    }
    lobby(0,12,gold);
    sign(p.name,0,14,12.81,23,3.7,mall?'#065563':'#52264d');
    if(!mall) for(let j=-10;j<=10;j++) {
      g.ball(.158,j*.69,5.78,17.01,white);
      GLOW.at(p.x,h,p.z).box(.29,.29,.31,j*.69,5.61,16.99,gold);
    }
    else for(let j=-4;j<=4;j++) box(1.71,7.1,.51,j*1.83,5,12.3,sky);
  }
}

