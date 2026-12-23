/* 镜湖新城南郊 · 综合体育中心 */
'use strict';

const BADMINTON_COURTS=[115,152].map((x,i)=>({
  id:'badminton'+i,name:'羽毛球场 '+(i+1)+' 号场',x:SITE.sports.x+x,z:SITE.sports.z+6,
  h:SITE.sports.h+.27,arrivalRadius:8,ang:0
}));
const TENNIS_COURTS=[67,132].map((x,i)=>({
  id:'tennis'+i,name:'网球场 '+(i+1)+' 号场',x:SITE.sports.x+x,z:SITE.sports.z-81,
  h:SITE.sports.h+.27,arrivalRadius:18,ang:0
}));
function racketCourtAt(p) {
  return TENNIS_COURTS.find(c=>Math.abs(p.x-c.x)<=10.8 && Math.abs(p.z-c.z)<=23.5 && Math.abs(p.y-c.h)<1.5) ||
    BADMINTON_COURTS.find(c=>Math.abs(p.x-c.x)<=6.1 && Math.abs(p.z-c.z)<=13.4 && Math.abs(p.y-c.h)<1.5);
}

// 共用可缩小过滤的颗粒贴图，远景保留色块与修剪方向，近景才显出纤维和砂粒。
function sportsFloorMaterial(s) {
  const rng=mulberry32(87213),data=new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++) data[i]=Math.floor(rng()*256);
  const grain=new THREE.DataTexture(data,256,256);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.magFilter=THREE.LinearFilter;
  grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps=grain.needsUpdate=true;
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x282828});
  mat.addEventListener('dispose',()=>grain.dispose());
  mat.onBeforeCompile=shader=>{
    shader.uniforms.sportGrain={value:grain};
    shader.uniforms.sportOrigin={value:new THREE.Vector2(s.x,s.z)};
    const vary='varying vec2 vGround; varying float vFinish;\n';
    shader.vertexShader=vary+'attribute float finish; uniform vec2 sportOrigin;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vGround=position.xz-sportOrigin;
        vFinish=finish;`);
    shader.fragmentShader=vary+'uniform sampler2D sportGrain;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=vGround;
        vec4 grit=texture2D(sportGrain,p*.097)-.5;
        float mottling=texture2D(sportGrain,p*.0031).r-.5;
        if(vFinish<.5){
          // 广场错缝石板
          vec2 uv=p/vec2(3.,1.5);
          uv.x+=.5*mod(floor(uv.y),2.);
          vec2 edge=(.5-abs(fract(uv)-.5))*vec2(3.,1.5);
          float joint=1.-smoothstep(.012,.035,min(edge.x,edge.y));
          float tile=texture2D(sportGrain,(floor(uv)+.5)/256.).g-.5;
          float nearView=1.-smoothstep(30.,120.,length(vViewPosition));
          diffuseColor.rgb*=1.+.12*grit.r+nearView*(.12*tile-.28*joint);
        }else if(vFinish<1.5){
          // 橡胶跑道的颗粒和沿跑道方向的磨痕
          float radius=length(vec2(p.x+78.,max(abs(p.y)-58.,0.)));
          float lane=fract((radius-68.)/2.46);
          diffuseColor.rgb*=1.+.34*grit.r+.16*mottling-.095*smoothstep(.12,.48,min(lane,1.-lane));
        }else if(vFinish<2.5){
          vec2 field=p+vec2(78.,0.);
          float cut=clamp(7.*sin(field.y*.28082),-1.,1.)*.105+clamp(6.*cos(field.x*.3366),-1.,1.)*.045;
          float fibre=texture2D(sportGrain,field*vec2(.13,.038)).b-.5;
          diffuseColor.rgb*=1.+cut+.31*fibre+.14*mottling+.15*grit.r;
          float goal=length(vec2(field.x,abs(field.y)-88.)/vec2(11.,5.));
          float worn=1.-smoothstep(.12,1.1,goal+.25*mottling+.18*fibre);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.245,.095),.52*worn);
        }else{
          // 防滑硬地，篮球罚球区和中圈另铺深色面层
          vec2 court=p-vec2(68.,6.);
          if(vFinish>3.5 && ((abs(court.x)<4.9 && abs(court.y)>16.4) || length(court)<3.5))
            diffuseColor.rgb=vec3(.054,.172,.275);
          diffuseColor.rgb*=1.+.19*grit.g+.085*mottling;
        }`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float relief=vFinish<.5?.028:(vFinish<2.5?.115:.055);
        normal=normalize(normal+mat3(viewMatrix)*vec3(grit.b,0.,grit.a)*relief);`);
  };
  return mat;
}

function buildSportsCenter(b,s,scene) {
  b.at(s.x,s.h,s.z);
  const d=b.detail(),roof=b.overhead(),pi=Math.PI;
  const [white,ink,teal,blue,sky,clay,orange,concrete,grass,light,gold,glass]=
    [0xfff9e6,0x152f48,0x16897d,0x2564ad,0x53c8da,0xc75243,0xf08845,0xbecdd1,0x429953,0x52aa63,0xffc64c,0x356783].map(col);
  const signs=streetLettering(scene,s,[
    ['镜湖综合体育中心','#123658'],['足球场   01','#167359'],['网球场   02','#184986'],
    ['篮球场   03','#9f482c'],['羽毛球场   04','#147b74'],['射击馆   05','#253d56'],
    ['主队    0 : 0    客队','#102337'],['← 足球场      球馆 →','#176460'],
    ['票务 · 游客服务','#125071'],['运动装备','#b4462e'],['运动员公寓','#165663'],
    ['体能训练馆','#2362a4'],['运动康复中心','#168573'],['镜湖游泳馆','#135b93'],
    ['运动餐厅','#ae492e'],['林下咖啡','#745034']
  ],'镜湖综合体育中心 · 场馆标识');
  const floor=b.sportsFloor=new SolidGeometry().at(s.x,s.h,s.z);
  const finishes=[];
  function coat(c) {
    const kind=c===concrete?0:c===clay?1:c===grass?2:c===orange?4:3;
    while(finishes.length<floor.p.length/3) finishes.push(kind);
  }
  function slab(x,z,w,l,y,c) {
    floor.box(w,y+.12,l,x,-.12,z,c);
    coat(c);
  }
  function stripe(x,z,w,l,y=.245,c=white) { d.box(w,.022,l,x,y,z,c); }
  function ring(x,z,r,y,width=.22,start=0,arc=2*pi,c=white) {
    d.add(new THREE.RingGeometry(r-width,r,64,1,start,arc),c,d.xf(x,y,z,0,-pi/2));
  }
  function border(x,z,w,l,y=.245) {
    for(const a of [-1,1]) {
      stripe(x+a*w/2,z,.22,l,y);
      stripe(x,z+a*l/2,w,.22,y);
    }
  }
  // 所有硬地共用植被避让索引，保留场外草坪。
  // 外环沿看台和球场外缘布置，东北角接北门广场。
  slab(-187,0,9,316,.094,concrete);
  slab(179,0,13,316,.094,concrete);
  slab(-3,150,366,15,.098,concrete);
  slab(-4,-153,389,21,.099,concrete);
  slab(-108,-176,119,12,.095,concrete);
  slab(117,-176,98,12,.095,concrete);
  slab(29,190,12,68,.09,concrete);
  slab(-7,160,350,8,.092,concrete);
  slab(0,-153,344,45,.105,concrete);
  slab(29,0,19,303,.11,concrete);
  slab(3,0,70,14,.12,concrete);
  slab(103,-35,143,13,.115,concrete);
  slab(103,53,143,15,.115,concrete);
  slab(104,98,128,76,.145,concrete);
  slab(100,-84,15,97,.12,concrete);
  const mid=-78;
  // 跑道直段与两个半圆分别铺装。
  for(const [r,y,c] of [[83,.14,clay],[68,.17,grass]]) {
    slab(mid,0,2*r,116,y,c);
    for(const a of [-1,1]) floor.add(new THREE.CylinderGeometry(r,r,y+.12,128,1,false,
      -a*pi/2,pi),c,floor.xf(mid,(y-.12)/2,a*58));
    coat(c);
  }
  for(const {x:worldX} of TENNIS_COURTS) {
    const x=worldX-s.x;
    slab(x,-81,51,73,.16,teal);
    slab(x,-81,21.6,47,.205,blue);
  }
  slab(68,6,46,69,.16,blue);
  slab(68,6,30,56,.205,orange);
  const jade=col(0x21835a);
  for(const c of BADMINTON_COURTS) {
    slab(c.x-s.x,c.z-s.z,31,59,.16,teal);
    slab(c.x-s.x,c.z-s.z,12.2,26.8,.2,jade);
  }
  pavementIndex(scene).add(floor.p);
  const surface=floor.mesh(sportsFloorMaterial(s),false);
  surface.geometry.setAttribute('finish',new THREE.Float32BufferAttribute(finishes,1));
  surface.name='镜湖综合体育中心 · 运动铺面';
  scene.add(surface);

  // 场地边线、六条分道和球门。
  for(let i=0;i<=6;i++) {
    const r=68+i*2.46;
    for(const a of [-1,1]) {
      stripe(mid+a*r,0,.16,116,.21);
      ring(mid,58*a,r,.22,.16,a<0?0:pi,pi);
    }
  }
  stripe(mid-75.5,43,15,.56);
  // 终点前的分道号。用短线段拼字，与跑道白线合批。
  const digits=['12','01346','01236','1256','02356','023456'];
  const bars=[[0,-1],[.49,-.5],[.49,.5],[0,1],[-.49,.5],[-.49,-.5],[0,0]];
  for(let lane=0;lane<6;lane++){
    const x=mid-68-(lane+.5)*2.46;
    for(const k of digits[lane]){
      const [u,v]=bars[k];
      stripe(x+u,46.2+v,u ? .19 : 1.16,u ? 1 : .19,.19);
    }
    stripe(x,39-lane*2.46*pi,1.85,.28,.19,gold);
  }
  border(mid,0,112,179);
  stripe(mid,0,112,.26);
  ring(mid,0,15.5,.26);
  for(const z of [-70,0,70]) d.cyl(.55,.55,.06,mid,.22,z,white,16);
  for(const a of [-1,1]) {
    for(const [w,l] of [[66,27],[31,9]]) {
      stripe(mid,a*(89.5-l),w,.23);
      for(const side of [-1,1]) stripe(mid+side*w/2,a*(89.5-l/2),.22,l);
    }
    for(const side of [-1,1]) {
      b.cyl(.2,.2,4.36,mid+side*6.25,.2,a*89.5,white);
      beam(d,[mid+side*6.25,4.53,a*89.5],[mid+side*6.25,.22,a*94],.16,white);
      b.cyl(.08,.1,3.1,mid+side*56,.2,a*89.5,white);
      d.box(1.4,.87,.08,mid+side*56+.7,2.43,a*89.5,gold);
    }
    roof.box(12.85,.34,.34,mid,4.32,a*89.5,white);
    for(let k=-10;k<=10;k++) beam(d,[mid+k*.61,4.4,a*89.5],[mid+k*.61,.25,a*94],.05,white);
    for(let i=0;i<8;i++) d.box(12.5,.05,.05,mid,.25+i*.52,a*(94-i*.56),white);
    // 两侧看台中央留通道，每片遮阳篷由斜撑承托。
    for(const end of [-1,1]) {
      const z=end*39;
      for(let i=0;i<10;i++) {
        const x=mid+a*(84.7+i*1.85);
        b.box(1.86,1+i*1.13,60,x,0,z,concrete);
        for(let j=-2;j<=2;j++) {
          const c=(i+j+12)%5===0?white:i<5?blue:teal;
          d.box(1.31,.48,10.4,x,1+i*1.13,z+j*12,c);
          d.box(.22,.94,10.4,x+a*.57,1.44+i*1.13,z+j*12,c);
        }
      }
      for(let j=-2;j<=2;j++) {
        const v=z+12*j,x=mid+a*104;
        b.cyl(.54,.74,19,x,0,v,ink);
        beam(roof,[x,14,v],[x-a*14,20,v],.48,ink);
        beam(roof,[x+a,18.6,v],[x-a*22,21,v],11.92,white,.54);
        roof.box(.6,1.3,12,x-a*22,20,v,teal);
      }
      const x=mid+a*76,v=end*97;
      b.cyl(.54,1.28,38,x,0,v,ink);
      b.box(11,5,.8,x,37,v,ink);
      for(let k=-2;k<=2;k++) for(let j=0;j<2;j++)
        d.glowBox(1.8,1.86,.55,x+k*2,37.42+j*2.22,v-end*.48,white);
    }
    b.box(25,11,1.4,mid,6,a*115,ink);
    for(const side of [-1,1]) b.box(.8,7,.8,mid+side*9,0,a*115,ink);
    signs.add(6,mid,12,a*114.26,24,8,a>0?pi:0);
  }
  // 四片网球、羽毛球场。网带高度与场线按同一人物比例换算。
  function netCourt(x,z,tennis) {
    const w=tennis?21.6:12.2,l=tennis?47:26.8,h=tennis?2.1:3.1;
    border(x,z,w,l);
    for(const a of [-1,1]) {
      const service=tennis?12.6:3.96;
      stripe(x+a*(w/2-(tennis?2.7:.92)),z,.18,l);
      stripe(x,z+a*service,tennis?16.2:w,.18);
      if(!tennis) stripe(x,z+a*11.88,w,.18);
      b.cyl(.12,.14,h+.16,x+a*(w/2+.6),.2,z,ink);
      if(!tennis) stripe(x,z+a*8.68,.15,9.44);
    }
    if(tennis) stripe(x,z,.18,25.2);
    b.box(w+1.2,.13,.14,x,h+.16,z,white);
    for(let i=0;i<=5;i++) d.box(w+1.2,.048,.055,x,h+.1-i*.28,z,ink);
    for(let i=-w/2;i<=w/2;i+=.52) d.box(.045,1.42,.045,x+i,h-1.3,z,ink);
  }
  for(const c of TENNIS_COURTS) netCourt(c.x-s.x,c.z-s.z,true);
  for(const c of BADMINTON_COURTS) netCourt(c.x-s.x,c.z-s.z,false);
  for(const z of [-115,-47]) for(const x of [67,132]) {
    for(let i=-3;i<=3;i++) b.cyl(.12,.15,6.6,x+i*7,.15,z,ink);
    for(let j=0;j<=8;j++) d.box(42,.055,.06,x,.4+.76*j,z,glass);
    for(let i=-20;i<=20;i++) d.box(.05,6.35,.06,x+i,.22,z,glass);
  }
  border(68,6,30,56);
  stripe(68,6,30,.21);
  ring(68,6,3.6,.26);
  for(const a of [-1,1]) {
    stripe(68,6+a*22.2,9.8,11.6,.23,clay);
    border(68,6+a*22.2,9.8,11.6,.265);
    ring(68,6+a*16.4,3.6,.28);
    ring(68,6+a*25,13.5,.275,.21,a>0?0:pi,pi);
    b.box(.6,7,.6,68,.2,6+a*30,ink);
    roof.box(.44,.5,4,68,6.54,6+a*28,ink);
    roof.box(3.7,2.2,.21,68,5.98,6+a*26,white);
    d.box(1.5,.88,.24,68,6.34,6+a*26,orange);
    d.add(new THREE.TorusGeometry(.54,.09,6,24),clay,d.xf(68,6.29,6+a*25.34,0,pi/2));
    for(let i=0;i<10;i++) {
      const t=i*pi/5;
      d.cyl(.032,.022,.78,68+.46*Math.sin(t),5.5,6+a*25.34+.46*Math.cos(t),white,5);
    }
  }

  // 射击馆北侧开放，中央通道通往观赛区。
  b.box(114,17,1,110,0,132,ink);
  for(const side of [-1,1]) {
    b.box(1,17,70,110+side*56.5,0,97,glass);
    for(let j=0;j<11;j++) b.box(.9,17,.58,110+side*57,0,64+j*6.5,white);
    b.box(42,12,.8,110+side*35,0,63,glass);
    for(let j=0;j<8;j++) b.box(.5,12,.7,110+side*(15+j*5.7),0,62.4,sky);
  }
  roof.box(116,1.4,75,110,16,97,white);
  for(let i=-5;i<=5;i++) roof.box(7,.43,62,110+i*10,17.42,97,blue);
  roof.box(116,4,2,110,12,62,ink);
  roof.box(118,.62,9,110,11.75,60,sky);
  signs.add(5,110,14,60.94,26,3.7,pi);
  for(let i=-4;i<=4;i++) {
    const x=110+11*i;
    stripe(x,110,10.4,38,.175,i%2?glass:blue);
    stripe(x,91,10.4,.38,.22,gold);
    d.box(8,8,.35,x,1.46,131,white);
    for(let k=0;k<5;k++) d.add(new THREE.CylinderGeometry(3.58-k*.69,3.58-k*.69,.1,32),
      [ink,sky,blue,clay,gold][k],d.xf(x,5.5,130.7-k*.11,0,pi/2));
    b.box(8,1.76,1.32,x,.15,88,ink);
    d.box(8.5,.16,1.58,x,1.91,88,white);
    roof.glowBox(6,.18,1,x,15.6,110,white);
    roof.glowBox(6,.18,1,x,15.6,73,white);
  }
  // 主入口、方向牌与广场绿化。
  for(const side of [-1,1]) {
    b.box(3,12,5,side*17,0,-167,teal);
    b.box(2,14,4,side*20,0,-167,white);
    for(let i=0;i<7;i++) {
      const x=side*(37+20*i);
      b.cyl(4.4,4.68,.78,x,0,-163,white,16);
      d.cyl(4.18,4.18,.22,x,.78,-163,grass,16);
      b.cyl(.32,.62,6,x,0,-163,P.trunk);
      for(let k=0;k<3;k++) d.ball(3.25-.48*k,x,6.4+2*k,-163,k%2?light:grass,1,1.12,1,1);
      b.box(5.2,.83,1.26,x,0,-157,P.wood);
      b.box(5.2,1,.28,x,.81,-157.58,P.wood);
    }
  }
  roof.box(44,5.7,3,0,8.7,-167,ink);
  roof.box(47,.65,6,0,14.4,-167,sky);
  signs.add(0,0,11.52,-168.55,39,5.4,pi);
  signs.add(7,0,11.52,-165.45,32,5.3);
  for(const [id,x,z] of [[1,-37,-148],[2,100,-128],[3,68,-29],[4,133,-29]]) {
    for(const side of [-1,1]) b.cyl(.13,.17,5.1,x+side*6,.1,z,ink);
    roof.box(13,2.25,.5,x,4.4,z,ink);
    for(const side of [-1,1]) signs.add(id,x,5.53,z+side*.28,12.8,2.15,side<0?pi:0);
  }
  buildSportsCampus(b,s,signs);
  signs.finish();
}

// 场景与地图共用北向布局。
const SPORTS_BUILDINGS=(()=>{
  const [wood,blue,sea,rust]=[0xaf7143,0x176eab,0x158677,0xcc603d].map(col);
  const half=Math.PI/2;
  // 标牌、中心、朝向、面宽、进深、层数、饰带色
  return [
    [8,-108,-192,0,90,22,2,sea],[9,117,-192,0,82,22,1,rust],
    [10,-206,-61,half,83,26,5,sea],[10,-206,48,half,74,26,4,blue],
    [11,203,-65,-half,108,32,3,blue],[12,203,65,-half,82,32,2,sea],
    [13,-102,189,Math.PI,133,48,3,blue],[14,104,184,Math.PI,101,38,2,rust],
    [15,-206,129,half,46,25,1,wood]
  ];
})();

// 立面朝向环道。主体、挑檐与近景装饰分别登记，檐下可通行。
function buildSportsCampus(b,s,signs) {
  const [stone,ivory,frame,glass,sky,wood,leaf]=
    [0xc7c6b9,0xfff6df,0x203949,0x30617a,0x689eb1,0xaf7143,0x448744].map(col);
  for(const [id,x,z,a,w,depth,levels,accent] of SPORTS_BUILDINGS) {
    b.at(s.x+x,s.h,s.z+z,a);
    const d=b.detail(),roof=b.overhead(),r=depth/2,h=levels*7+3;
    const hall=id===11 || id===13,hotel=id===10;
    const bays=Math.round(w/8),span=w/bays;
    b.box(w+.6,1.32,depth+.6,0,-.94,0,stone);
    b.box(w,h-.38,depth,0,.38,0,glass);
    // 横向楼板、角柱和立面遮阳片，侧墙延续玻璃带。
    for(let j=0;j<=levels;j++){
      const y=j?j*7+2:.4;
      b.box(w+.9,j===levels?1.35:.82,depth+.9,0,y,0,j===levels?accent:ivory);
    }
    for(const side of [-1,1]) {
      for(let k=0;k<=bays;k++){
        const u=-w/2+k*span;
        if(Math.abs(u)>3) d.box(.55,h-1,1.08,u,.44,side*r,hotel?stone:ivory);
        if(k===bays) continue;
        for(let j=0;j<levels;j++){
          const v=u+span/2,y=j*7+1.35;
          if(!j && Math.abs(v)<7 && side>0) continue;
          d.box(span-.65,5.6,.14,v,y,side*(r+.1),(k+j)%4?glass:sky);
          d.box(.16,5.6,.29,v,y,side*(r+.21),frame);
          d.box(span-.53,.15,.52,v,y+3.85,side*(r+.27),frame);
          for(const k of [-1,1])
            d.box(.092,5.6,.24,v+k*span*.22,y,side*(r+.21),frame);
          for(let k=0;k<3;k++)
            d.box(span-.44,.11,.96,v,y+4.57+.38*k,side*(r+.56),k===2?accent:ivory);
          if(!j && side>0 && !hotel){
            d.box(span-.54,.52,.92,v,.51,r+.45,stone);
            d.box(span-.76,.69,.74,v,1.03,r+.5,leaf);
          }
          if(hotel && j){
            d.box(span-.48,.36,2.3,v,y-.44,side*(r+1),ivory);
            d.box(span-.66,1.8,.16,v,y-.1,side*(r+2),sky);
            d.box(span-.48,.16,.24,v,y+1.7,side*(r+2),frame);
          }
        }
      }
      for(let v=-r+2;v<r;v+=3.2)
        d.box(.9,h-1,.47,side*w/2,.55,v,hotel?wood:stone);
      b.box(3,h+.55,depth+1,side*(w/2-2),0,0,ivory);
      d.box(1.5,h,.45,side*(w/2-2),.4,r+.61,accent);
    }
    // 玻璃门、深窗框、雨棚与檐下灯带。
    d.box(12,7.8,.76,0,.22,r+.28,frame);
    for(const u of [-4.35,-1.45,1.45,4.35]){
      d.box(2.7,6.6,.23,u,.36,r+.73,sky);
      d.box(.11,1.6,.25,u-Math.sign(u)*1.1,2.25,r+.95,ivory);
    }
    roof.box(w*.69,.55,5.3,0,7.56,r+2.28,ivory);
    roof.box(w*.69,.92,.38,0,7.62,r+4.84,accent);
    d.glowBox(w*.58,.1,.32,0,7.44,r+4,ivory);
    roof.box(25,4.6,.5,0,5.55,r+5.04,frame);
    signs.add(id,x+Math.sin(a)*(r+5.32),7.85,z+Math.cos(a)*(r+5.32),24,4.18,a);
    if(hall){
      // 两座大馆使用连续弧形金属屋面，端部封山墙，屋脊留采光带。
      const rise=id===13?10:7;
      const section=i=>[0,h+rise*Math.sin(Math.PI*i/20),(i/20-.5)*(depth+4)];
      for(let i=0;i<20;i++){
        const p=section(i),q=section(i+1);
        beam(roof,p,q,w+5,i===9 || i===10?sky:ivory,.64);
        for(const side of [-1,1]){
          const u=side*w/2;
          panel(roof,[u,h-.4,p[2]],[u,p[1],p[2]],[u,q[1],q[2]],[u,h-.4,q[2]],sky);
          beam(d,[u,p[1],p[2]],[u,q[1],q[2]],1,accent,1);
        }
        for(let u=-w/2;u<=w/2;u+=span)
          beam(d,[u,p[1]+.39,p[2]],[u,q[1]+.39,q[2]],.32,stone,.26);
      }
    }else{
      roof.box(w+2,.55,depth+2,0,h+.35,0,ivory);
      roof.box(w-2,.21,depth-2,0,h+.91,0,stone);
      roof.box(11,3.4,7,w*.29,h+1,0,frame);
      for(let k=0;k<3;k++){
        d.box(4,1.18,4,-w*.25+k*5,h+1,0,ivory);
        d.cyl(1.4,1.4,.14,-w*.25+k*5,h+2.18,0,frame,12);
      }
    }
  }
  b.at(s.x,s.h,s.z);
  const d=b.detail();
  // 林荫休息区填入楼间空隙，主入口、球场通道和南侧步道不设障碍。
  function planter(x,z,k) {
    b.box(7.4,1.05,7.4,x,-.24,z,stone);
    d.box(7,.22,7,x,.81,z,leaf);
    b.plant('round',s.x+x,s.h+.86,s.z+z,1.35+.18*Math.cos(k),k);
    for(const side of [-1,1]) {
      b.box(7.6,.44,1.15,x,.65,z+side*3.78,wood);
      for(const u of [-3,3]) d.box(.34,.7,.95,x+u,0,z+side*3.78,frame);
    }
  }
  for(const [x,z] of [[-205,-132],[-205,-5],[-205,96],[203,-142],[203,5],[203,135],
    [-176,177],[-18,177],[9,177],[43,177],[171,177],[-39,-191],[50,-191]])
    planter(x,z,x+z);
  for(let k=0;k<12;k++){
    const x=-172+k*32;
    b.plant('round',s.x+x,s.h,s.z+217,1.13+.23*Math.sin(k),k);
  }
  for(const side of [-1,1]) for(let k=0;k<6;k++){
    const x=side<0?-191:185,z=-133+54*k;
    b.cyl(.17,.32,9.6,x,0,z,frame,8);
    d.box(3,.26,.82,x-side*1.25,9.5,z,frame);
    d.glowBox(2.45,.18,.66,x-side*1.42,9.31,z,ivory);
  }
}
