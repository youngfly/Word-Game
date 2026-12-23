/* 云端漫游 v1.0 · 天守阁城下町 */
'use strict';

// 合批绘制背光窗纸、提灯和门前投光，不给每户单独添加场景光源。
function townWindowLights(scene,s) {
  const pos=[],uv=[],params=[],rng=mulberry32(93257);
  function home(x,z,angle,i,shop,w,two,upper) {
    const sn=Math.sin(angle),cs=Math.cos(angle);
    const power=shop ? .91+.09*rng() : i%5===1 ? .12 : .54+.34*rng();
    const start=(shop ? .02 : .12)+rng()*.36,warm=rng();
    function vertex(u,y,v,a,b,kind,gain) {
      pos.push(x+cs*u+sn*v,y,z+cs*v-sn*u);
      uv.push(a,b);
      params.push(kind,gain,start,warm);
    }
    function pane(u,y,v,width,height,gain,kind=0) {
      for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]])
        vertex(u+a*width/2,y+b*height,v,a,b,kind,gain);
    }
    for(const side of [-1,1]){
      const span=w/2-1.68;
      // 窗纸前、格栅后，保留木框及阳台的遮挡。
      pane(side*(1.49+span/2),1.24,5.727,span-.28,3.6,power);
      pane(side*.65,1.22,5.727,1.18,3.64,power*.82);
      if(two) pane(side*w*.24,upper+1.28,5.726,w*.4-.25,3.57,rng()<.32?0:.42+.42*rng());
      const lamp=shop?1:.42+power*.44;
      pane(side*1.93,3.02,7.26,2.76,2.76,lamp,2);
      const bulb=new GeoBuilder();
      bulb.ball(.365,side*1.93,4.4,6.88,P.white,1,1.43,1,1);
      for(let j=0;j<bulb.p.length;j+=3)
        vertex(bulb.p[j],bulb.p[j+1],bulb.p[j+2],0,(bulb.p[j+1]-3.87)/1.06,3,lamp);
    }
    // 光斑分段贴合木台、门前空地、砂石路和石板街的不同高度。
    const street=i<20?Math.abs(z-200):i<26?z-200:Math.abs(x)-180;
    function patch(from,to,y) {
      for(const [a,v] of [[-1,from],[1,from],[1,to],[-1,from],[1,to],[-1,to]])
        vertex(a*(w*.51+(v-5.7)*.32),y,v,a,(v-5.7)/15,1,.12+power*.88);
    }
    patch(5.7,7.07,.458);
    patch(7.07,street-10.5,.024);
    patch(street-10.5,street-5.5,.078);
    patch(street-5.5,20.7,.148);
  }
  function finish(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('lightData',new THREE.Float32BufferAttribute(params,4));
    const mat=new THREE.ShaderMaterial({
      uniforms:{night:metroNight,wet:WIND.rain},
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      vertexShader:`
        attribute vec4 lightData;
        uniform float night;
        varying vec2 coord;
        varying vec3 lamp;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          float fade=1.-smoothstep(240.,690.,length(eye.xyz));
          float on=smoothstep(lightData.z,lightData.z+.51,night);
          coord=uv;
          lamp=vec3(lightData.x,lightData.y*on*fade,lightData.w);
          gl_Position=on*fade>0. ? projectionMatrix*eye : vec4(2.,2.,2.,1.);
        }`,
      fragmentShader:`
        uniform float wet;
        varying vec2 coord;
        varying vec3 lamp;
        void main(){
          float x=coord.x,y=coord.y;
          vec3 tint=mix(vec3(1.,.36,.075),vec3(1.,.72,.31),lamp.z);
          float light=lamp.y;
          if(lamp.x<.5){
            light*=.96-.27*x*x-.36*(y-.5)*(y-.5);
          }else if(lamp.x<1.5){
            float lattice=smoothstep(.48,.98,cos(43.*x));
            float glow=(1.-smoothstep(.42,1.,abs(x)))*(1.-smoothstep(.03,1.,y));
            float shine=exp(-90.*pow(abs(abs(x)-.28),2.));
            light*=glow*(.39-.16*lattice*(1.-y)+wet*.22*shine);
          }else if(lamp.x<2.5){
            light*=.42*pow(max(0.,1.-length(vec2(x,2.*y-1.))),2.);
          }else{
            tint=vec3(1.,.29,.038);
            light*=.94-.1*cos(y*50.);
          }
          gl_FragColor=vec4(tint,light);
          #include <encodings_fragment>
        }`
    });
    mat.forceSinglePass=true;
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(s.x,s.h,s.z);
    mesh.name='城下町 · 町屋窗灯与街面投光';
    scene.add(mesh);
  }
  return {home,finish};
}

function buildCastleTown(b,s,scene) {
  const lights=townWindowLights(scene,s);
  const timber=col(0x513329), cedar=col(0x874c32), plaster=col(0xfff3da);
  const tiles=[0x404959,0x515d69,0x3d5158,0x53505a].map(col);
  const curtains=[0x294d73,0xa83f36,0x437569,0x784866,0xbc793c].map(col);
  const gravel=col(0xd9c5a4), curb=col(0xa69d8c);
  const shops=[
    ['松 风 茶 屋','#34513b'],['三 色 团 子','#963f53'],['手 打 荞 麦','#253b56'],
    ['花 见 旅 笼','#63362b'],['樱 川 钱 汤','#235965'],['青 叶 药 铺','#306154'],
    ['锦 织 吴 服','#753456'],['山 田 陶 房','#8b482e'],['杉 玉 酒 藏','#383c4e'],
    ['竹 林 书 店','#473435'],['夕 照 鱼 铺','#204861'],['城 下 番 所','#252c3b']
  ];
  const signs=streetLettering(scene,s,shops,'城下町 · 木匾');
  const noren=new GeoBuilder();
  const folds=[];
  function curtain(x,z,angle,side,cloth,i) {
    // 以挂杆为轴，褶皱和染色纹样共用网格，摆动时家纹不会脱离布面。
    noren.at(s.x+x,s.h,s.z+z,angle);
    const phase=i*2.13+side;
    const point=(u,t)=>[side*.69+u,5.32-t*1.13,
      6.52+(.041+.022*t)*Math.sin(14*u+phase)+.025*t*Math.cos(7*u)];
    for(let j=0;j<12;j++) for(let k=0;k<5;k++){
      const u=(j/12-.5)*1.3,v=u+1.3/12,t=k/5;
      panel(noren,point(u,t),point(v,t),point(v,t+.2),point(u,t+.2),cloth);
      folds.push(u,t,angle,phase,v,t,angle,phase,v,t+.2,angle,phase,
        u,t,angle,phase,v,t+.2,angle,phase,u,t+.2,angle,phase);
    }
  }
  const iron=col(0x32363a),brass=col(0xc79b55),paper=col(0xe6ce9f);
  // 顺着两种切妻的坡面铺筒瓦，脊端收口，檐底露出椽头。
  function pitchedTiles(g,front,w,h,rise,roof,wood){
    const extent=front?w/2+1:6.58,half=front?6.7:w/2+1;
    const low=h-(front?rise/(w/2):.39),high=h+rise;
    const count=Math.ceil(half/.65);
    for(const sign of [-1,1]){
      const point=(u,t)=>{
        const along=half*u,out=sign*extent*(1-t),y=lerp(low,high,t)+.18;
        return front?[out,y,along]:[along,y,out];
      };
      roofCourses(g,point,count,roof,P.roofGray);
      for(let j=0;j<count;j++){
        const u=(2*j+1)/count-1;
        const p=point(u,0),q=point(u,.19);
        p[1]-=.51;q[1]-=.46;
        beam(g,p,q,.16,wood,.2);
      }
      const cap=front?[0,high+.22,sign*(half+.12)]:[sign*(half+.13),high+.26,0];
      g.ball(.32,...cap,P.roofGray,1,1.32,1,0);
      for(const side of [-1,1]){
        const p=point(side,0),q=point(side,1);
        p[1]-=.12;q[1]-=.12;
        beam(g,p,q,.24,wood,.37);
        p[1]+=.24;q[1]+=.24;
        beam(g,p,q,.28,roof,.13);
      }
    }
  }
  // 用窄面片拼护墙板和石脚，避免每块木板都生成六面实体。
  function siding(g,w,z,wood,seed){
    const count=Math.ceil(w/.48);
    const tones=[.68,.81,.93,1.08].map(k=>wood.clone().multiplyScalar(k));
    for(let n=0;n<count;n++){
      const l=w*(n/count-.5),r=l+w/count-.018;
      panel(g,[l,.55,z],[r,.55,z],[r,1.76,z],[l,1.76,z],tones[(seed+n*3+(n%3))%4]);
    }
    g.box(w,.12,.19,0,1.76,z,wood);
    const blocks=Math.ceil(w/1.35);
    for(let n=0;n<blocks;n++){
      const l=w*(n/blocks-.5),r=l+w/blocks-.045;
      panel(g,[l,0,z+.17],[r,0,z+.17],[r,.37,z+.17],[l,.37,z+.17],n%3?P.stone:P.stoneD);
    }
  }
  // 朝街的小破风穿入主坡，木格气窗收在两条白色博风板之间。
  function crossGable(g,x,base,span,wood,tile){
    const rise=span*.72;
    g.gable(2*span,rise,5.6,x,base,3.94,P.wallCream);
    g.box(2*span+.28,.66,1.4,x,base-.53,6.12,wood);
    for(const a of [-1,1]){
      const e=x+a*(span+.36);
      beam(g,[x,base+rise+.22,4.26],[e,base-.06,4.26],6.06,tile,.26);
      for(let j=0;j<12;j++){
        const v=1.38+j*.52;
        beam(g,[x,base+rise+.38,v],[e,base+.1,v],.105,P.roofGray,.09);
      }
      beam(g,[x,base+rise+.18,7.32],[e,base-.13,7.32],.22,wood,.32);
      beam(g,[x,base+rise+.21,7.46],[e,base-.1,7.46],.08,P.wallCream,.09);
      g.box(.22,.61,.9,x+a*span*.8,base-.38,6.76,wood);
    }
    g.box(.35,.24,6.32,x,base+rise+.28,4.24,tile);
    g.box(span,.84,.13,x,base+.26,6.8,P.dark);
    for(let k=-4;k<=4;k++) g.box(.09,.88,.15,x+k*span/9,base+.25,6.92,P.woodD);
    g.ball(.23,x,base+rise+.24,7.44,iron,1,1,.5,1);
  }

  // 京町屋的虫笼窗、出格子与犬矢来。木条用折面合批，侧面也能看见厚度。
  function lattice(g,x,y,z,w,h,count,wood,tilt=0){
    const dark=wood.clone().multiplyScalar(.47),r=Math.min(.071,w/count*.21);
    for(let k=0;k<count;k++){
      const u=x+w*((k+.5)/count-.5);
      const a=[u-r,y,z+tilt],p=[u+r,y,z+tilt],q=[u+r,y+h,z],b=[u-r,y+h,z];
      panel(g,a,p,q,b,k%4?wood:P.woodD);
      panel(g,p,[u+r,y,z+tilt-.12],[u+r,y+h,z-.12],q,dark);
      panel(g,a,[u-r,y,z+tilt-.12],[u-r,y+h,z-.12],b,dark);
    }
    for(const t of [0,1]) g.box(w+.14,.12,.19,x,y+t*h-.06,z+(1-t)*tilt-.06,wood);
  }
  // 每组五栋从南桥向外排列，河街按由北到南的顺序布置。
  const lots=[
    2,8,null,7,null, 0,1,6,null,3,
    11,null,10,null,null, 5,9,null,2,null,
    null,null,0,1,4,null,
    null,9,null, 4,null,null, 6,null,7, null,3,null,
    null,11,null, null,5,null, 8,null,10, null,0,null
  ];
  // 町屋以临街一面为正 Z。墙体参与碰撞，瓦檐允许行人从下面通过。
  function machiya(x,z,angle,i) {
    const kind=lots[i], shop=kind!=null;
    const two=shop?[3,5,6,9].includes(kind):i%3!==0;
    const w=[13,14,11,15,12][i%5], half=w/2;
    const upper=.42+JPN.floorHeight;
    lights.home(x,z,angle,i,shop,w,two,upper);
    const h=upper+(two?JPN.floorHeight:0);
    const hip=shop?[0,3,11].includes(kind):i%4===0;
    const front=shop?[4,7,8].includes(kind):i%4===1;
    const roof=kind===0?col(0x656344):kind===7?col(0x874b3a):tiles[i%4];
    const cloth=shop?col(parseInt(shops[kind][1].slice(1),16)):curtains[(i+Math.floor(i/5))%5];
    const wood=[timber,P.woodD,cedar,JPN.wood][i%4], wall=kind===8?P.wallWhite:kind===3||kind===7?P.woodL:[plaster,P.wallWhite,col(0xdeb488),col(0xcac6ac)][i%4];
    const gallery=kind===3 || kind===0 || (!shop && i%3===1);
    const louver=two && !gallery && (i%2===0 || kind===6);
    b.at(s.x+x,s.h,s.z+z,angle);
    const top=b.overhead();
    b.box(w+.5,.6,11.4,0,-.18,0,curb);
    b.box(w,h-.42,11,0,.42,0,wall);
    b.box(w,.44,1.65,0,0,6.25,P.wood);
    b.box(3,.22,.7,0,0,7.4,P.stone);
    for(const y of [.44,5.4,h-.25]) b.box(w+.16,.25,11.16,0,y,0,wood);
    if(two) b.box(w+.16,.3,11.16,0,upper-.3,0,wood);
    for(const a of [-1,1]) {
      for(const side of [-1,1]) b.box(.26,h,.26,a*(half-.1),0,side*5.48,wood);
      const flank=b.detail(0,0,0,a*Math.PI/2);
      for(let j=0;j<(two?2:1);j++)
        japanBay(flank,0,.65+j*JPN.floorHeight,half+.015,10.76,6.47,wall);
      if(two) japanCanopy(flank,0,6.48,half-.04,11.32,1.31,.49,roof);
      siding(flank,11,half+.09,wood,i);
      for(const u of [-5.25,-1.76,1.76,5.25])
        flank.box(.21,h-.45,.23,u,.45,half+.08,wood);
      for(let j=0;j<(two?2:1);j++){
        const y=j*JPN.floorHeight;
        const u=((i+j)%3-1)*3.5;
        gardenScreen(flank,u,2.52+y,half,2.41,2.32,wood,paper,4);
        flank.box(10.7,.18,.23,0,5.86+y,half+.08,wood);
        if(j || shop) gardenScreen(flank,u===0?3.5:-u,2.52+y,half,2.41,2.32,wood,paper,4);
      }
    }
    const back=b.detail(0,0,0,Math.PI);
    for(let j=0;j<(two?2:1);j++)
      japanBay(back,0,.62+j*JPN.floorHeight,5.514,w-.26,6.49,wall);
    japanCanopy(back,0,6.12,5.48,w+.64,1.66,.47,roof);
    siding(back,w,5.59,wood,i);
    for(const a of [-1,1]){
      for(let j=0;j<(two?2:1);j++)
        gardenScreen(back,a*w*.26,2.49+j*JPN.floorHeight,5.5,w*.27,2.63,wood,paper,6);
      back.box(.21,h-.5,.24,a*1.25,.5,5.57,wood);
    }
    back.box(2.32,4.55,.18,0,.44,5.55,wood);
    for(let k=-3;k<=3;k++) back.box(.25,4.39,.12,k*.31,.52,5.67,k%2?cedar:wood);
    back.box(.15,.57,.16,.79,2.24,5.77,iron);
    const d=b.detail();
    // 山墙、切妻瓦顶、脊瓦与逐列瓦垄
    if(hip) {
      tiledRoof(b,h,w+2.2,13.4,w*.52,.52,kind===3?3.4:2.8,roof,P.roofGray,.48,true);
    } else if(front) {
      const rise=kind===8?3.8:3.05;
      top.gable(w,rise,11,0,h,0,wall);
      top.box(.44,.4,13.9,0,h+rise,0,roof);
      for(const a of [-1,1]) {
        const end=a*(half+1);
        // 梁沿斜坡放置，宽度沿屋脊展开。
        beam(top,[0,h+rise,0],[end,h-rise/half,0],13.4,roof,.32);
        beam(top,[0,h+rise,6.73],[end,h-rise/half,6.73],.24,wood,.4);
        for(let j=1;j<=3;j++) d.box(.16,rise*(1-j/4),.16,a*j*half/4,h,5.54,wood);
      }
      top.box(.24,rise,.22,0,h,5.54,wood);
      pitchedTiles(d,true,w,h,rise,roof,wood);
    } else {
    top.gable(11,2.2,w,0,h,0,wall,Math.PI/2);
    top.box(w+2.45,.36,.48,0,h+2.31,0,roof);
    for(const a of [-1,1]) {
      beam(top,[0,h+2.24,0],[0,h-.39,a*6.58],w+2,roof,.32);
      top.box(w+2.12,.23,.21,0,h-.59,a*6.54,wood);
      d.box(.2,2.1,.18,a*half,h,0,wood);
    }
    pitchedTiles(d,false,w,h,2.24,roof,wood);
    }
    if(!front && (two || kind===0 || kind===11))
      crossGable(d,(i%3-1)*w*.13,h+.04,Math.min(3.8,w*.27),wood,roof);
    japanBay(d,0,5.61,5.515,w-.3,h-5.92,wall);
    japanCanopy(d,0,6.34,5.42,w+.74,2.16,.62,roof);
    // 瓦雨庇、出挑木托、铜皮雨槽与檐角落水管。
    for(let u=-half;u<=half;u+=.66)
      beam(d,[u,6.03,5.51],[u,5.39,7.55],.14,wood,.17);
    for(const u of [-half+.35,-2.65,2.65,half-.35]){
      beam(d,[u,4.98,5.9],[u,5.45,7.39],.17,wood,.22);
      d.box(.27,.23,.32,u,5.21,7.37,cedar);
    }
    const pipe=(i%2?1:-1)*(half+.17);
    d.box(w+.5,.16,.21,0,5.42,7.65,iron);
    d.cyl(.115,.115,4.75,pipe,.2,5.96,iron,7);
    beam(d,[pipe,4.89,5.96],[pipe,5.48,7.65],.19,iron);
    for(const y of [.8,3.95]) d.box(.3,.12,.51,pipe,y,5.81,brass);
    for(let k=0;k<5;k++) d.box(w-.1,.035,.29,0,.44,5.68+k*.31,k%2?wood:cedar);
    // 通长格子窗、二层出格子和小阳台
    for(const side of [-1,1]) {
      const span=half-1.68, u=side*(1.49+span/2);
      d.box(span,4.84,.18,u,.5,5.55,wood);
      if(gallery) d.box(span-.28,3.6,.1,u,1.24,5.67,P.glass);
      else japanBay(d,u,1.24,5.711,span-.28,3.6,shop?paper:P.wallCream,.38);
      lattice(d,u,.7,5.86,span-.12,3.53,Math.ceil(span/(gallery ? .93 : shop ? .48 : .28)),wood);
      lattice(d,u,4.34,5.87,span-.12,.81,Math.ceil(span/.23),wood);
      for(const y of [1.1,3]) d.box(span,.1,.14,u,y,5.89,wood);
      if(!shop && !gallery){
        lattice(d,u,.09,7.05,span-.15,1.02,Math.ceil(span/.3),P.woodD,.61);
        for(const k of [-1,1]) beam(d,[u+k*(span/2-.12),.1,7.64],[u+k*(span/2-.12),1.1,7.04],.15,wood);
      }
      d.box(.21,4.96,.21,side*1.42,.44,5.68,wood);
      if(two) {
        const cx=side*w*.24;
        d.box(.19,JPN.floorHeight,.21,side*(half-.42),upper,5.54,wood);
        d.box(w*.4,3.82,.18,cx,upper+1.15,5.55,wood);
        if(gallery) d.box(w*.4-.25,3.57,.1,cx,upper+1.28,5.67,P.glass);
        else japanBay(d,cx,upper+1.28,5.711,w*.4-.25,3.57,louver?P.woodD:P.wallCream);
        lattice(d,cx,upper+1.24,5.94,w*.4-.18,3.67,louver?15:gallery?4:8,louver?wall:wood);
        if(!louver) d.box(w*.4,.11,.22,cx,upper+3,5.89,wood);
        if(gallery || louver){
          d.box(w*.4+.39,.22,1.13,cx,upper+.99,6.04,wood);
          for(const k of [-1,1]) d.box(.16,3.87,.65,cx+k*w*.2,upper+1.15,5.82,wood);
        }
      }
    }
    if(two && !louver && (gallery || (shop?kind!==5:i%2))) {
      d.box(w-.34,.16,.78,0,upper-.16,5.87,wood);
      d.box(w-.34,.12,.14,0,upper+1.84,6.2,cedar);
      for(let k=-half+.3;k<half-.2;k+=.37) d.box(.085,1.84,.085,k,upper,6.2,wood);
    }
    // 门前暖帘、家纹、提灯
    d.box(2.8,4.96,.15,0,.44,5.54,timber);
    for(let k=-1;k<=1;k+=2) {
      d.box(1.18,3.64,.12,k*.65,1.22,5.66,P.woodL);
      for(let j=-2;j<=2;j++) d.box(.07,3.62,.1,k*.65+j*.22,1.23,5.76,wood);
      curtain(x,z,angle,k,cloth,i);
      d.cyl(.12,.12,1.68,k*1.93,4.02,6.88,wood,8);
      d.ball(.35,k*1.93,4.4,6.88,i%2?P.roofRed:P.lamp,1,1.43,1,1);
      for(const y of [3.86,4.84]) d.cyl(.21,.21,.11,k*1.93,y,6.88,iron,8);
      d.cyl(.045,.087,.26,k*1.93,3.62,6.88,brass,6);
      d.box(.1,.54,.11,k*.17,2.42,5.86,brass);
    }
    d.box(3.1,.09,.09,0,5.32,6.49,P.woodL);
    if(shop) {
      top.box(4.98,1.28,.22,0,5.43,7.67,timber);
      signs.add(kind,x+Math.sin(angle)*7.8,6.07,z+Math.cos(angle)*7.8,4.76,1.12,angle);
      shopFront(kind,d,top,half,h,cloth);
      return;
    }
    if(gallery){
      // 缘侧架在束石上，靠门处留出台阶；檐柱后是两扇叠放的木雨户。
      for(const side of [-1,1]){
        const u=side*(half-.4);
        d.box(.24,5.08,.24,u,.45,7.1,P.woodD);
        for(let j=0;j<3;j++) d.box(half-1.46,.11,.27,side*(half/2+.73),.35,7.2+j*.29,j===1?cedar:P.woodD);
        for(const k of [1.86,half-.46]) d.box(.42,.36,.41,side*k,.01,7.43,P.stoneD);
        for(let k=0;k<2;k++){
          d.box(.53,4.46,.11,u-side*k*.48,.57,5.99+.13*k,k?P.wood:wood);
          for(const y of [.72,2.7,4.84]) d.box(.57,.095,.16,u-side*k*.48,y,6.08+.13*k,timber);
        }
      }
      return;
    }
    for(const side of [-1,1]) {
      d.box(2.6,.48,.84,side*(half-1.35),.02,7.63,cedar);
      for(let k=-1;k<=1;k++) d.ball(.61,side*(half-1.35)+k*.79,.7,7.63,k?P.pineL:P.leaf,1,.88,.83,1);
    }
  }

  function shopFront(kind,d,top,half,h,cloth) {
    const red=col(0xb63829), indigo=col(0x263e61), clay=col(0xaa5a39);
    const u=(half+1.5)/2;
    function barrel(x,z,y,r) {
      d.cyl(r,r*.93,r*1.65,x,y,z,P.woodL,12);
      for(const f of [.25,1.32]) d.cyl(r+.03,r+.03,.09,x,y+r*f,z,timber,12);
    }
    for(const a of [-1,1]) {
      const x=a*u;
      if(kind===11) {
        // 番所的交叉长枪、黑漆枪架和火警钟。
        d.box(2,.23,.65,x,.46,6.57,timber);
        for(const k of [-1,1]) {
          beam(d,[x+k*.64,.6,6.58],[x-k*.65,2.61,6.58],.085,cedar);
          d.cone(.13,.37,x-k*.65,2.61,6.58,P.stone,6);
        }
        continue;
      }
      if(kind===3 || kind===4) {
        for(let k=-1;k<=1;k++) {
          const p=x+k*1.06;
          d.box(.06,.38,.06,p,2.75,7.22,timber);
          d.ball(.42,p,2.42,7.22,kind===3?red:P.lamp,1,1.34,1,1);
          d.cyl(.23,.23,.1,p,1.87,7.22,timber,8);
        }
        if(kind===4) {
          barrel(x,6.46,.45,.65);
          d.cyl(.6,.6,.04,x,1.53,6.46,P.water,16);
        } else {
          d.box(.27,2.64,.27,x,.44,6.92,cedar);
          d.box(1.74,.55,.8,x,.45,6.36,timber);
        }
        continue;
      }
      if(kind===8) {
        for(const k of [-1,1]) barrel(x+k*.78,6.45,.44,.75);
        barrel(x,6.45,1.68,.63);
        continue;
      }
      if(kind===6) {
        d.box(3,.09,.1,x,2.88,6.9,timber);
        for(let j=-1;j<=1;j++) {
          const p=x+j*.94;
          d.box(.88,2.13,.08,p,.73,6.89,curtains[(j+2+a*2+5)%5]);
          for(let k=0;k<3;k++) d.ball(.145,p+.17*(k%2?1:-1),1+k*.63,6.95,P.wallCream,1,1,.18,1);
          d.cyl(.13,.13,.18,p,.65,6.91,P.gold,8);
        }
        continue;
      }
      d.box(3,.66,1.08,x,.45,6.45,cedar);
      d.box(3.14,.1,1.19,x,1.11,6.45,P.woodL);
      if(kind===5 || kind===9) {
        for(let j=0;j<3;j++) {
          const y=1.21+j*.56;
          d.box(3,.07,.57,x,y,6.36,timber);
          for(let k=0;k<10;k++) {
            const p=x-1.3+k*.29;
            if(kind===5) {
              d.cyl(.116,.14,.31,p,y+.07,6.36,k%2?plaster:clay,8);
              d.cyl(.09,.09,.08,p,y+.38,6.36,timber,8);
            } else d.box(.24,.32+.07*((k+j)%3),.46,p,y+.07,6.36,curtains[(k+j)%5]);
          }
        }
      } else if(kind===7) {
        for(let k=-1;k<=1;k++) {
          const p=x+k*.91,r=k===0?.47:.33,c=k===0?indigo:clay;
          d.ball(r,p,1.21+r,6.4,c,1,1.12,1,1);
          d.cyl(.52*r,.44*r,.28,p,1.21+1.8*r,6.4,c,12);
          d.cyl(.41*r,.41*r,.03,p,1.49+1.8*r,6.4,timber,12);
        }
      } else if(kind===10) {
        for(let k=-2;k<=2;k++) {
          const p=x+k*.54;
          d.ball(.21,p,1.35,6.48,P.glass,1,.71,2.2,1);
          d.ball(.054,p+.08,1.42,6.86,P.black);
          d.box(.32,.09,.21,p,1.34,6.01,indigo);
        }
      } else if(kind===1) {
        for(let k=-3;k<=3;k++) {
          const p=x+k*.4;
          d.cyl(.027,.027,.99,p,1.21,6.41,timber,6);
          [P.leaf,plaster,P.wallPink].forEach((c,j)=>d.ball(.16,p,1.43+j*.3,6.41,c));
        }
      } else {
        for(let k=-1;k<=1;k++) {
          const p=x+k*.9,r=kind===2?.38:.23;
          d.cyl(r,.16,.34,p,1.21,6.44,kind===2?indigo:plaster,12);
          d.cyl(r*.88,r*.88,.025,p,1.55,6.44,kind===2?P.hay:P.pine,12);
          if(kind===2) for(const offset of [0,.08])
            beam(d,[p+offset,1.55,6.44],[p+.33+offset,2.13,6.44],.04,P.woodL);
        }
      }
      if([0,1,2,10].includes(kind))
        for(let k=-1;k<=1;k++) d.box(.94,.6,.06,x+k,2.47,7.17,cloth);
    }
    if(kind===4 || kind===7) {
      const height=h+(kind===4?6.6:4.05);
      top.cyl(.52,.91,height,half-1,0,-3,kind===4?P.stoneD:clay,12);
      for(let k=0;k<3;k++) top.cyl(.64,.64,.18,half-1,height-.35-k*.73,-3,timber,12);
    } else if(kind===11) {
      for(const k of [-1,1]) top.box(.19,2.4,.19,k*.74,h+2.6,0,timber);
      top.box(2.4,.22,2.2,0,h+2.76,0,cedar);
      top.cyl(.35,.54,.83,0,h+3.86,0,P.gold,10);
      top.cone(1.91,1.06,0,h+4.85,0,tiles[0],4,Math.PI/4);
    } else if(kind===8) {
      top.ball(.78,0,h+.94,6.43,P.pine,1,1,1,2);
      top.box(.07,1.32,.07,0,h+1.49,6.43,timber);
    }
  }

  // 用嵌石广场衔接斜穿的御道与东西两段街面。
  b.at(s.x-6,s.h,s.z+200);
  b.box(28,.23,21,0,-.1,0,P.pave);
  const square=b.detail();
  square.cyl(4.5,4.5,.045,0,.12,0,curb,32);
  square.cyl(4.2,4.2,.05,0,.13,0,P.stone,32);
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*2/5;
    square.cyl(1.16,1.16,.04,2.17*Math.sin(a),.16,2.17*Math.cos(a),gravel,12);
  }
  square.cyl(.84,.84,.04,0,.16,0,gravel,16);
  function street(x,z,length,angle) {
    b.at(s.x+x,s.h,s.z+z,angle);
    b.box(length,.22,21,0,-.16,0,gravel);
    b.box(length,.21,11,0,-.08,0,P.pave);
    const d=b.detail();
    for(const sign of [-1,1]) {
      d.box(length,.12,.38,0,.04,sign*5.62,curb);
      for(let j=1;j<length;j+=2) d.box(1.97,.08,1.15,j-length/2,.09,sign*6.39,j%3?P.stone:P.stoneD);
    }
  }
  for(const side of [-1,1]) {
    const start=-6+side*14, corner=side*170;
    street((start+corner)/2,200,Math.abs(corner-start),0);
    street(side*180,22,336,Math.PI/2);
    b.at(s.x+side*180,s.h,s.z+200);
    b.box(20,.24,20,0,-.1,0,P.pave);
    machiya(side*150,219,Math.PI,side>0?22:23);
    machiya(side*201,218,Math.PI,side>0?24:25);
    // 滨河町屋每三户一组，组间留出庭树和石灯笼的空间。
    for(let group=0;group<4;group++) {
      const mid=-104+group*84;
      for(let j=-1;j<=1;j++) {
        const i=26+(side>0?12:0)+group*3+j+1;
        machiya(side*(199+i%3),mid+j*24,-side*Math.PI/2,i);
      }
      b.at(s.x+side*211,s.h,s.z+mid);
      b.box(.52,1.58,67,0,-.1,0,plaster);
      b.box(.82,.2,67.3,0,1.48,0,tiles[1]);
      for(let j=-5;j<=5;j++) b.box(.68,1.54,.24,0,0,j*6.6,timber);
      for(const dz of [-36,-12,12,36]) {
        b.plant(dz>0?'pine':'round',s.x+side*201,s.h-.2,s.z+mid+dz,.78,group);
        b.at(s.x+side*195,s.h,s.z+mid+dz);
        for(let k=-2;k<=2;k++) b.ball(.96,k*1.35,.62,0,k%2?P.pineL:P.leaf,1,.92,.85,1);
      }
      stoneLantern(b,s.x+side*189,s.h,s.z+mid-36);
    }
    for(const row of [-1,1]) {
      const offset=(side>0?5:0)+(row>0?10:0);
      [29,48,67,95,115].forEach((u,j)=>{
        const i=offset+j;
        machiya(-6+side*u,200+row*(18+i%3),row>0?Math.PI:0,i);
      });
      // 院墙在组团间的石径处断开，通往护城河散步道。
      for(const [u,width] of [[48,57],[105,39]]) {
        b.at(s.x-6+side*u,s.h,s.z+200+row*28);
        b.box(width,1.62,.5,0,-.1,0,plaster);
        b.box(width+.24,.19,.82,0,1.52,0,tiles[0]);
        for(let j=0;j<=6;j++) b.box(.28,1.55,.62,width*(j/6-.5),0,0,timber);
      }
      b.at(s.x-6+side*81,s.h,s.z+200+row*21);
      const length=row<0?29:21;
      b.box(5,.18,length,0,-.09,row*(length-21)/2,P.stone);
      stoneLantern(b,s.x-6+side*17,s.h,s.z+200+row*8);
    }
  }
  lights.finish();
  const dye=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  dye.onBeforeCompile=shader=>{
    shader.uniforms.townTime=WIND.time;
    shader.uniforms.townWind=WIND.vector;
    shader.vertexShader='attribute vec4 fold; varying vec2 clothUV; uniform float townTime; uniform vec2 townWind;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        clothUV=fold.xy;
        vec2 facing=vec2(sin(fold.z),cos(fold.z));
        float breeze=sin(townTime*2.7+fold.w+fold.x*1.5)+.46*sin(townTime*4.1+fold.x*5.);
        float swing=fold.y*fold.y*(.048*breeze+.21*clamp(dot(facing,townWind)*.18,-1.,1.));
        transformed.xz+=facing*swing;
        transformed.y+=swing*swing*.44;`);
    shader.fragmentShader='varying vec2 clothUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
        vec2 p=vec2(clothUV.x,(clothUV.y-.5)*1.13);
        float seal=abs(length(p)-.205);
        float petals=abs(length(p)-.091-.031*cos(5.*atan(p.y,p.x+.00001)));
        float border=abs(abs(p.y)-.468);
        float ink=1.-smoothstep(.014,.029,min(border,min(seal,petals)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.85,.59),ink);`);
  };
  const drapes=noren.mesh(dye,false);
  drapes.geometry.setAttribute('fold',new THREE.Float32BufferAttribute(folds,4));
  drapes.name='城下町 · 家纹暖帘';
  scene.add(drapes);
  signs.finish();
}
