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
  const timber=col(0x422e25), cedar=col(0x693e2b), plaster=col(0xfff3da);
  const windows=new GeoBuilder();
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
  const folds=[], prints=[], linen=col(0xf1e5cc);
  function curtain(x,z,angle,side,cloth,i) {
    // 以挂杆为轴，褶皱和染色纹样共用网格，摆动时家纹不会脱离布面。
    noren.at(s.x+x,s.h,s.z+z,angle);
    const phase=i*2.13+side;
    const motif=i%3, drop=[2.35,1.32,1.68][motif];
    const point=(u,t)=>[side*.69+u,5.32-t*drop-.034*t*Math.cos(u*5+phase),
      6.52+(.041+.022*t)*Math.sin(14*u+phase)+.025*t*Math.cos(7*u)];
    for(let j=0;j<12;j++) for(let k=0;k<5;k++){
      const u=(j/12-.5)*1.3,v=u+1.3/12,t=k/5;
      panel(noren,point(u,t),point(v,t),point(v,t+.2),point(u,t+.2),motif===0?linen:cloth);
      for(let n=0;n<6;n++) prints.push(side,motif);
      folds.push(u,t,angle,phase,v,t,angle,phase,v,t+.2,angle,phase,
        u,t,angle,phase,v,t+.2,angle,phase,u,t+.2,angle,phase);
    }
  }
  const iron=col(0x32363a),brass=col(0xc79b55),paper=col(0xe6ce9f);
  // 顺着两种切妻的坡面铺筒瓦，脊端收口，檐底露出椽头。
  // 平瓦搭缝横贯整坡，筒瓦的折面遮住搭缝，檐口逐列收圆。
  function tileSlope(g,point,width,length,tile){
    const count=Math.round(width/.43),rows=Math.round(length/.52);
    const light=tile.clone().multiplyScalar(1.48),shade=tile.clone().multiplyScalar(.53);
    for(let j=1;j<rows;j++){
      const t=j/rows;
      panel(g,point(-1,t,.018),point(1,t,.018),point(1,t+.013,.018),point(-1,t+.013,.018),shade);
      panel(g,point(-1,t+.013,.018),point(1,t+.013,.018),point(1,t+.024,.037),point(-1,t+.024,.037),light);
    }
    for(let j=0;j<count;j++){
      const u=(2*j+1)/count-1;
      let last,far;
      for(let k=0;k<=4;k++){
        const a=k*Math.PI/4,at=u-.25*Math.cos(a)/width,y=.012+.125*Math.sin(a);
        const p=point(at,-.09/length,y),q=point(at,1,y);
        if(k){
          panel(g,last,p,q,far,k===2 && j%5!==2?light:k===4?shade:tile);
          g.tri(last,p,point(u,-.09/length,-.064),k===1?light:tile);
        }
        last=p;far=q;
      }
    }
  }

  // 分层叠瓦，两端的鬼瓦由翘起的肩饰和中心圆纹组成。
  function ridgeCap(top,d,x,y,z,half,front,tile){
    const at=(u,h,v)=>front?[x+v,y+h,z+u]:[x+u,y+h,z+v];
    const light=tile.clone().multiplyScalar(1.46);
    beam(top,at(-half,.15,0),at(half,.15,0),.55,tile,.32);
    beam(d,at(-half,.31,0),at(half,.31,0),.62,light,.075);
    beam(top,at(-half,.42,0),at(half,.42,0),.35,tile,.18);
    for(const a of [-1,1]){
      const end=a*(half+.04);
      for(const s of [-1,1]){
        beam(d,at(end,.61,0),at(end,.04,s*.52),.28,tile,.24);
        beam(d,at(end,.04,s*.46),at(end,.14,s*.68),.29,light,.14);
      }
      d.ball(.23,...at(end+a*.13,.35,0),P.roofGray,1,1,1,1);
      d.ball(.115,...at(end+a*.31,.35,0),light,1,1,1,0);
    }
  }
  function pitchedTiles(top,g,front,w,h,rise,roof,wood){
    const extent=front?w/2+1:6.58,half=front?6.7:w/2+1;
    const low=h-rise*(extent/(front?w/2:5.5)-1),high=h+rise;
    const length=Math.hypot(extent,high-low),skin=.16*length/extent;
    ridgeCap(top,g,0,high+.07,0,half+.17,front,roof);
    for(const sign of [-1,1]){
      const point=(u,t,dy)=>{
        const along=half*u,out=sign*extent*(1-t),y=lerp(low,high,t)+skin+dy;
        return front?[out,y,along]:[along,y,out];
      };
      beam(top,point(0,0,-skin),point(0,1,-skin),half*2,roof,.32);
      tileSlope(g,point,2*half,length,roof);
      beam(top,point(-1,0,-.31),point(1,0,-.31),.21,wood,.23);
      const count=Math.ceil(half/.46);
      for(let j=0;j<count;j++){
        const u=(2*j+1)/count-1;
        beam(g,point(u,0,-.47),point(u,.19,-.46),.16,wood,.2);
      }
      for(const side of [-1,1]){
        beam(g,point(side,0,-.23),point(side,1,-.23),.24,wood,.42);
        beam(g,point(side,0,.045),point(side,1,.045),.3,roof,.13);
        const u=side*(1+.125/half);
        beam(g,point(u,0,-.13),point(u,1,-.13),.034,P.wallCream,.072);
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
  function crossGable(top,g,x,base,span,rise,wood,tile){
    // 千鸟破风后缘埋入正坡，前缘挑出，山墙内嵌百叶与托木。
    const extent=span+.36,depth=7.24;
    top.gable(2*span,rise,6.72,x,base,3.36,P.wallCream);
    top.box(2*span+.28,.52,1.38,x,base-.42,6.12,wood);
    for(const a of [-1,1]){
      const p=(u,t,h)=>[x+a*extent*(1-t),base+rise*(1-extent*(1-t)/span)+h,depth*(1+u)/2];
      beam(top,p(0,0,0),p(0,1,0),depth,tile,.26);
      tileSlope(g,(u,t,h)=>p(u,t,h+.166),depth,extent,tile);
      beam(g,p(1,0,-.03),p(1,1,-.03),.24,wood,.38);
      beam(g,p(1.036,0,.04),p(1.036,1,.04),.05,P.wallCream,.086);
      g.box(.22,.62,.9,x+a*span*.8,base-.43,6.76,wood);
      beam(g,[x+a*span*.72,base,6.82],[x,base+rise*.69,6.82],.12,wood);
    }
    ridgeCap(top,g,x,base+rise+.047,depth/2,depth/2+.12,true,tile);
    g.box(span*.86,rise*.38,.13,x,base+.12,6.8,P.dark);
    for(let k=-4;k<=4;k++) g.box(.09,rise*.4,.15,x+k*span/11,base+.1,6.92,P.woodD);
    g.box(.21,rise*.52,.2,x,base+rise*.45,6.78,wood);
  }

  // 越屋根在寄栋主脊上另起一层窄小的通风阁。
  function roofVent(top,d,h,w,roof,wood){
    const half=w*.23;
    top.box(half*2,1.84,2.32,0,h-.76,0,wood);
    for(const a of [-1,1]){
      d.box(half*2-.34,.72,.08,0,h+.13,a*1.18,P.dark);
      for(let j=-8;j<=8;j++) d.box(.103,.78,.12,j*(half-.27)/8,h+.1,a*1.24,wood);
      const p=(u,t,y)=>[u*(half+.52),h+.85+t*.81+y,a*1.8*(1-t)];
      beam(top,p(0,0,0),p(0,1,0),2*half+1.04,roof,.21);
      tileSlope(d,(u,t,y)=>p(u,t,y+.116),2*half+1.04,1.98,roof);
    }
    top.gable(2.32,.53,half*2,0,h+1.07,0,P.wallCream,Math.PI/2);
    ridgeCap(top,d,0,h+1.71,0,half+.6,false,roof);
  }

  // 京町屋的虫笼窗、出格子与犬矢来。木条用折面合批，侧面也能看见厚度。
  function lattice(g,x,y,z,w,h,count,wood,tilt=0,group=0){
    const dark=wood.clone().multiplyScalar(.47),r=Math.min(.071,w/count*.21);
    for(let k=0;k<count;k++){
      // 京格子用粗通子间隔短切子，窗上端留出透光的横带。
      const cut=group && k%group, t=cut?h*.76:h;
      const u=x+w*((k+.5)/count-.5),radius=group?r*(cut ? .68 : 1.32):r;
      const l=u-radius,right=u+radius;
      const a=[l,y,z+tilt],p=[right,y,z+tilt],q=[right,y+t,z],b=[l,y+t,z];
      panel(g,a,p,q,b,cut?cedar:wood);
      panel(g,p,[right,y,z+tilt-.12],[right,y+t,z-.12],q,dark);
      panel(g,a,[l,y,z+tilt-.12],[l,y+t,z-.12],b,dark);
    }
    if(group) g.box(w,.1,.17,x,y+h*.76-.05,z-.03,wood);
    for(const t of [0,1]) g.box(w+.14,.12,.19,x,y+t*h-.06,z+(1-t)*tilt-.06,wood);
  }
  // 两道推拉轨。相邻扇的框料前后错开，铜引手嵌在靠中间的竖框上。
  function slidingBay(g,x,y,w,h,wood){
    const n=w>4.9?4:2, step=w/n;
    for(const dy of [0,h]) g.box(w+.1,.15,.31,x,y+dy-.075,5.84,wood);
    for(let k=0;k<n;k++){
      const u=x-w/2+(k+.5)*step, z=5.79+.11*(k%2);
      for(const sign of [-1,1]){
        g.box(.1,h,.1,u+sign*(step-.08)/2,y,z,wood);
        g.box(step,.07,.1,u,y+h*(sign<0 ? .21 : .82),z,wood);
      }
      if(k===n/2 || k===n/2-1)
        g.box(.05,.38,.04,u+Math.sign(x-u)*(step/2-.045),y+h*.42,z+.065,brass);
    }
  }
  // 二楼小出窗的独立挑台，两侧栏杆收回墙面，下方斜撑承托。
  function windowBox(g,x,y,w,wood){
    g.box(w+.2,.17,1.14,x,y-.17,6.05,wood);
    lattice(g,x,y+.09,6.57,w,1.17,Math.ceil(w/.235),wood);
    for(const side of [-1,1]){
      const u=x+side*w/2;
      g.box(.14,1.34,.14,u,y,6.52,wood);
      g.box(.14,.13,.98,u,y+1.2,6.03,wood);
      for(const dz of [.0,.26,.52]) g.box(.08,1.22,.08,u,y,5.83+dz,wood);
      beam(g,[u,y-.91,5.52],[u,y-.15,6.49],.16,wood,.18);
    }
  }
  function bambooShade(g,x,y,w,h){
    const reed=col(0xba915e), shadow=col(0x89643b);
    const n=Math.ceil(h/.115),dy=h/n;
    for(let k=0;k<n;k++){
      const a=y-k*dy;
      panel(g,[x-w/2,a-dy+.012,6.06],[x+w/2,a-dy+.012,6.06],
        [x+w/2,a,6.02],[x-w/2,a,6.02],k%4?reed:shadow);
    }
    for(const side of [-1,1]) g.box(.036,h,.04,x+side*w*.39,y-h,6.07,timber);
    g.box(w+.1,.12,.14,x,y-h,6.05,cedar);
    g.box(w+.14,.14,.59,x,y,5.83,timber);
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
    if(gallery) windows.at(s.x+x,s.h,s.z+z,angle);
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
      const rise=kind===3?3.4:2.8;
      tiledRoof(b,h,w+2.2,13.4,w*.52,.52,rise,roof,P.roofGray,.48,true);
      if(two || kind===0) roofVent(top,d,h+rise,w,roof,wood);
      else ridgeCap(top,d,0,h+rise,0,w*.26,false,roof);
    } else {
      const rise=front?(kind===8?3.8:3.05):2.45+.19*(i%4);
      const span=front?half:5.5;
      top.gable(span*2,rise,front?11:w,0,h,0,wall,front?0:Math.PI/2);
      for(const a of [-1,1]){
        const end=front?5.54:half+.04;
        for(let j=-3;j<=3;j++){
          const u=j*span/4;
          d.box(j?.16:.24,rise*(1-Math.abs(j)/4),.19,front?u:a*end,h,front?a*end:u,wood);
        }
        for(const k of [-1,1]){
          const p=(t)=>front?[k*t*span,h+rise*(1-t)-.16,a*(end+.08)]:[a*(end+.08),h+rise*(1-t)-.16,k*t*span];
          beam(d,p(0),p(1),.14,wood,.21);
        }
      }
      pitchedTiles(top,d,front,w,h,rise,roof,wood);
      if(!front && (two || i%4===2))
        crossGable(top,d,(i%3-1)*w*.13,h-.03,Math.min(3.8,w*.27),rise-.14,wood,roof);
    }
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
    // 临街店面分为玻璃缘侧、木格商铺和带犬矢来的住宅。
    for(const side of [-1,1]) {
      const span=half-1.68, u=side*(1.49+span/2);
      d.box(span,4.84,.18,u,.5,5.55,wood);
      if(gallery) japanBay(windows,u,1.24,5.72,span-.28,3.6,P.white,.42);
      else japanBay(d,u,1.24,5.711,span-.28,3.6,shop?paper:P.wallCream,.38);
      if(gallery){
        slidingBay(d,u,.62,span-.22,4.17,wood);
        japanBay(windows,u,.72,5.72,span-.3,.49,P.white,.83);
      }else{
        const group=shop?3:4;
        const bars=Math.round((span-.26)/.24/group)*group+1;
        for(const edge of [-1,1]) d.box(.17,4.6,.43,u+edge*(span/2-.09),.6,5.77,wood);
        lattice(d,u,1.16,5.97,span-.29,3.04,bars,wood,0,group);
        d.box(span,.105,.24,u,2.07,5.87,wood);
        d.box(span,.17,.52,u,1.01,5.8,cedar);
        const boards=Math.ceil(span/.48), bw=(span-.33)/boards;
        for(let k=0;k<boards;k++) japanBay(d,u+(k+.5-boards/2)*bw,.56,5.88,bw-.023,.45,k%3?cedar:wood);
        japanBay(d,u,4.28,5.719,span-.3,.86,P.woodD);
        lattice(d,u,4.33,5.93,span-.29,.8,Math.ceil(span/.23),wood);
      }
      if(!shop && !gallery){
        // 犬矢来收在花箱内侧，留出门前石阶。
        const length=half-4.47, center=side*(1.63+length/2);
        lattice(d,center,.09,7.05,length,1.02,Math.ceil(length/.2),P.woodD,.61);
        for(const k of [-1,1]) beam(d,[center+k*length/2,.1,7.66],[center+k*length/2,1.11,7.05],.15,wood);
      }
      d.box(.21,4.96,.21,side*1.42,.44,5.68,wood);
      if(two) {
        const cx=side*w*.24;
        d.box(.19,JPN.floorHeight,.21,side*(half-.42),upper,5.54,wood);
        d.box(w*.4,3.82,.18,cx,upper+1.15,5.55,wood);
        if(gallery) japanBay(windows,cx,upper+1.28,5.72,w*.4-.25,3.57,P.white,.36);
        else japanBay(d,cx,upper+1.28,5.711,w*.4-.25,3.57,louver?P.woodD:P.wallCream);
        const width=w*.4;
        if(louver){
          // 虫笼窗的灰泥边框上下内收，两侧用厚墙包住格栅。
          lattice(d,cx,upper+1.72,5.91,width-.21,2.47,Math.ceil(width/.31),wall);
          for(const dy of [1.1,4.19]) d.box(width+.32,.64,.52,cx,upper+dy,5.74,wall);
          for(const k of [-1,1]) d.box(.21,3.9,.5,cx+k*width/2,upper+1.08,5.73,wall);
          d.box(width+.57,.12,.69,cx,upper+1,5.81,wood);
        }else{
          slidingBay(d,cx,upper+1.24,width-.18,3.65,wood);
          if(gallery || kind===5) windowBox(d,cx,upper+1.16,width*.64,wood);
          else {
            lattice(d,cx,upper+1.24,6.01,width-.13,1.34,Math.ceil(width/.24),wood);
            if(side===(i%4===1?-1:1)) bambooShade(d,cx,upper+4.94,width+.08,1.28+.42*(i%3));
          }
        }
      }
    }
    // 门前暖帘、家纹、提灯
    d.box(2.8,4.96,.15,0,.44,5.54,timber);
    d.box(3.01,.22,.44,0,4.87,5.77,cedar);
    d.box(2.81,.09,.46,0,.49,5.78,P.stoneD);
    for(let k=-1;k<=1;k+=2) {
      d.box(1.18,3.64,.12,k*.65,1.22,5.66,P.woodL);
      for(let j=-2;j<=2;j++) d.box(.07,3.62,.1,k*.65+j*.22,1.23,5.76,wood);
      d.box(1.19,.55,.17,k*.65,.61,5.74,wood);
      for(const y of [1.15,2.23,3.96]) d.box(1.24,.11,.12,k*.65,y,5.81,wood);
      d.box(.16,4.35,.21,k*.08,.56,5.78,wood);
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
  const glazing=windows.mesh(gardenGlassMaterial(.035),false);
  glazing.name='城下町 · 推拉窗庭影';
  scene.add(glazing);
  const dye=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  dye.onBeforeCompile=shader=>{
    shader.uniforms.townTime=WIND.time;
    shader.uniforms.townWind=WIND.vector;
    shader.vertexShader='attribute vec4 fold; attribute vec2 printStyle; varying vec4 clothUV; uniform float townTime; uniform vec2 townWind;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        clothUV=vec4(fold.xy,printStyle);
        vec2 facing=vec2(sin(fold.z),cos(fold.z));
        float breeze=sin(townTime*2.7+fold.w+fold.x*1.5)+.46*sin(townTime*4.1+fold.x*5.);
        float swing=fold.y*fold.y*(.048*breeze+.21*clamp(dot(facing,townWind)*.18,-1.,1.));
        transformed.xz+=facing*swing;
        transformed.y+=swing*swing*.44;`);
    shader.fragmentShader='varying vec4 clothUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
        bool natural=clothUV.w<.5;
        vec2 p=vec2(clothUV.x,(clothUV.y-.5)*(natural?2.35:clothUV.w<1.5?1.32:1.68));
        if(natural) p.x+=clothUV.z*.69;
        float a=atan(p.y,p.x+.00001), r=length(p);
        float frame=natural?max(abs(p.x),abs(p.y)):r;
        float seal=abs(frame-(natural?.78:.38));
        float blossom=abs(r-(natural?.45:.205)*(1.+.32*cos((clothUV.w>1.5?8.:5.)*a)));
        float line=min(seal,min(blossom,abs(r-(natural?.18:.075))));
        float aa=max(.003,fwidth(p.x)+fwidth(p.y));
        float ink=1.-smoothstep(.0,aa,line-(natural?.049:.021));
        float hem=min(.65-abs(clothUV.x),.5-abs(clothUV.y));
        float thread=sin(210.*p.x)*sin(180.*p.y)*(1.-smoothstep(.006,.03,aa));
        diffuseColor.rgb=mix(diffuseColor.rgb,natural?vec3(.38,.107,.026):vec3(.96,.85,.59),ink);
        diffuseColor.rgb*=(.8+.2*smoothstep(.015,.024,hem)+.085*thread);`);
  };
  const drapes=noren.mesh(dye,false);
  drapes.geometry.setAttribute('fold',new THREE.Float32BufferAttribute(folds,4));
  drapes.geometry.setAttribute('printStyle',new THREE.Float32BufferAttribute(prints,2));
  drapes.name='城下町 · 家纹暖帘';
  scene.add(drapes);
  signs.finish();
}
