/* 云端漫游 v1.0 · 天守阁、石灯笼、拱桥与日本园区装配 */
'use strict';

// ---------- 日本园区 ----------
// 石灯笼
function stoneLantern(b, x, y, z) {
  b.at(x, y, z, 0);
  const foot=Math.min(y,...[-.8,.8].flatMap(dx=>[-.8,.8].map(dz=>getHeight(x+dx,z+dz))))-.1;
  b.box(1.6,y+.4-foot,1.6,0,foot-y,0,P.stoneD);
  b.box(0.55, 2.0, 0.55, 0, 0.4, 0, P.stoneD);
  b.box(1.6, 0.35, 1.6, 0, 2.4, 0, P.stone);
  b.glowBox(1.1, 1.0, 1.1, 0, 2.75, 0, P.lamp);
  b.cone(1.3, 0.8, 0, 3.75, 0, P.stoneD, 4, Math.PI / 4);
  b.ball(0.26, 0, 4.65, 0, P.stoneD);
  const trim=b.detail();
  for(const h of [.42,.68,2.16,3.73]) trim.cyl(.57,.64,.15,0,h,0,P.stone,8);
  for(const i of [-1,1]) for(const j of [-1,1])
    trim.box(.19,1.07,.19,i*.605,2.71,j*.605,P.stoneD);
  trim.box(1.72,.13,1.72,0,3.75,0,P.stone);
  trim.cyl(.31,.39,.22,0,4.48,0,P.stone,8);
}

// 拱桥（沿局部 X 方向）
function archBridge(b, x, y, z, ry, len, w, rise, color) {
  b.at(x, y, z, ry);
  const n = 10, seg = len / n;
  for (let i = 0; i < n; i++) {
    const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, um = (u0 + u1) / 2;
    const h0 = rise * (1 - u0 * u0), h1 = rise * (1 - u1 * u1);
    b.deck(seg+0.22,w-0.65,um*len/2,(h0+h1)/2+0.6,0,0,(h1-h0)/seg);
    const ang = Math.atan2(h1 - h0, seg), L = Math.hypot(seg, h1 - h0);
    b.overhead().add(new THREE.BoxGeometry(L + 0.25, 0.6, w), color, b.xf((um * len) / 2, (h0 + h1) / 2 + 0.3, 0, 0, 0, ang));
    for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(L + 0.25, 0.95, 0.35), color, b.xf((um * len) / 2, (h0 + h1) / 2 + 1.05, sz * (w / 2 - 0.2), 0, 0, ang));
  }
  for (const sx of [-0.55, 0.55]) b.overhead().box(0.9, rise * 0.45 + 1, w, (sx * len) / 2, 0, 0, P.woodD);
}

// 天守阁：石垣 + 五重碧瓦 + 白墙与黑金望楼 + 顶层金鯱
function tenshu(b, x, y, z, ry) {
  b.at(x, y, z, ry);
  const WALL = col(0xfbf7ee), WALL_D = col(0xe4dccb), ROOF = JPN.tile, ROOF_D = JPN.edge, STONE = col(0x9c988f), STONE_D = col(0x807c75);
  b.add(frustumGeo(52, 46, 42, 36, 9), STONE, b.xf(0, 0, 0));               // 石垣
  // 石垣分层错缝。每一层按台基坡度收分，底部保留深色灰缝。
  const rock = mulberry32(1425);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,0,0,i*Math.PI/2), width = i%2 ? 46 : 52;
    const stone = (u,y) => [u*(width-10*y/9),y,(i%2 ? 26 : 23)-5*y/9+0.05];
    for (let row = 0; row < 9; row++) {
      const count = 15-row%2;
      for (let j = 0; j < count; j++) {
        const u = j/count-0.499, v = (j+1)/count-0.501;
        panel(f,stone(u,row),stone(v,row),stone(v,row+0.935),stone(u,row+0.935),
          STONE_D.clone().multiplyScalar(0.78+rock()*0.58));
      }
    }
  }
  b.box(42.6, 0.7, 36.6, 0, 9, 0, STONE_D);
  b.box(9, 5.6, 3, 0, 9.7, 17.2, WALL);                                     // 入口
  b.box(3.6, 4.2, 0.4, 0, 9.7, 18.8, P.dark);
  b.gable(11, 2.6, 4.4, 0, 15.3, 17.2, ROOF_D);
  // 大手口的两扇包铁板门，门钉和乳金具压在横带上。
  const gate=b.detail();
  for(const side of [-1,1]){
    gate.box(.39,5.59,.55,side*2,9.7,18.9,JPN.wood);
    gate.box(.46,.79,.6,side*2,9.7,18.91,ROOF_D);
    for(let j=0;j<6;j++)
      gate.box(.28,4.13,.105,side*(.15+j*.3),9.71,19.02,j%2?P.woodD:JPN.wood);
    for(const y of [10.04,11.33,12.84,13.54]){
      gate.box(1.92,.17,.19,side*.99,y,19.1,ROOF_D);
      for(const d of [.18,1.56]) gate.ball(.065,side*d,y+.085,19.21,JPN.gold,1,1,.55,0);
    }
    gate.add(new THREE.TorusGeometry(.18,.039,5,12),JPN.gold,gate.xf(side*.39,11.26,19.26));
    beam(gate,[side*2,13.81,19.01],[side*2,14.8,20.05],.26,JPN.wood);
  }
  japanCanopy(gate,0,15.23,18.69,9.8,1.97,.38,ROOF);
  gate.box(9.65,.31,.52,0,14.17,19.97,JPN.wood);
  // 层间瓦檐收在本层内，石垣和最上方的屋顶单独计高。
  const tiers = [[36,30],[31,26],[25,21],[19,16]];
  const rise=1.82,h=JPN.floorHeight-rise;
  let yy = 9.7;
  for (const [w,d] of tiers) {
    b.box(w, h, d, 0, yy, 0, WALL);
    b.box(w + 0.5, 0.9, d + 0.5, 0, yy + h - 0.9, 0, WALL_D);
    tiledRoof(b,yy+h,w+12,d+12,w-2,d-2,rise,ROOF,ROOF_D,.82,true);
    for (let i = 0; i < 4; i++) {
      const f = b.detail(0,yy,0,i*Math.PI/2);
      const width = i%2 ? d : w, depth = (i%2 ? w : d)/2;
      japanBay(f,0,1.28,depth+.012,width-.39,h-2.21,WALL,.56);
      f.box(width+0.56,0.32,0.48,0,0.15,depth,ROOF_D);
      // 腰板、狭间、出桁和成排椽木。沿用本层标高，挑檐端头随屋角上翘。
      f.box(width+.39,.83,.31,0,.44,depth,JPN.wood);
      f.box(width+.49,.14,.49,0,1.24,depth,ROOF_D);
      f.box(width+.86,.25,.57,0,h-.95,depth,ROOF_D);
      const n=Math.ceil(width/1.03);
      for(let j=0;j<=n;j++){
        const u=j/n-.5,x=u*width;
        f.box(.11,.78,.12,x,.46,depth+.18,ROOF_D);
        const edge=u*(width+11.6),lift=.82*(2*u)**4;
        beam(f,[x,h-.74,depth+.15],[edge,h-.46+lift,depth+5.86],.165,ROOF_D,.19);
        f.box(.18,.17,.17,edge,h-.55+lift,depth+5.83,WALL_D);
      }
      for(const k of [-1,1]){
        f.box(.37,h-1.3,.42,k*(width/2-.16),1.28,depth,JPN.wood);
        f.box(.42,.88,.14,k*width*.152,2.18,depth+.05,ROOF_D);
        f.box(.51,.11,.26,k*width*.152,2.07,depth+.11,WALL_D);
      }
      for (let k = -1; k <= 1; k++) {
        if (!k && !i && yy < 10) continue;
        casement(f,k*width*0.31,h*0.32,depth,width*0.155,h*0.32,ROOF_D,4,false);
        for(const side of [-1,1]){
          const u=k*width*.31+side*(width*.0775+.12);
          f.box(.15,h*.32+.22,.29,u,h*.32-.08,depth+.13,JPN.wood);
          beam(f,[u,h*.64-.34,depth+.13],[u,h*.64+.16,depth+.67],.12,ROOF_D);
        }
        f.box(width*.155+.54,.18,.82,k*width*.31,h*.64+.14,depth+.35,ROOF_D);
        f.box(width*.155+.54,.072,.85,k*width*.31,h*.64+.31,depth+.36,JPN.tile);
      }
      for (let k = -3; k <= 3; k++) {
        const u=k*width/6.4;
        f.box(.38,.42,3.12,u,h-.44,depth+1.4,ROOF_D);
        f.box(.72,.24,1.14,u,h-.84,depth+.44,JPN.wood);
        f.box(1.05,.2,1.72,u,h-.63,depth+.68,ROOF_D);
        f.ball(.131,u,h-.24,depth+2.99,JPN.gold,1,1,.41,0);
      }
      if (i%2) continue;
      // 破风山墙与屋顶相接
      const span = w*0.20, start = h+.32;
      f.gable(span*2,2.46,5.4,0,start,depth+1.15,WALL);
      for (const s of [-1,1]) {
        beam(f,[0,start+2.62,depth+1.18],[s*(span+0.5),start,depth+1.18],5.98,ROOF_D,0.32);
        beam(f,[0,start+2.53,depth+4.21],[s*(span+.42),start,depth+4.21],.22,JPN.tile,.25);
        beam(f,[0,start+2.35,depth+4.22],[s*(span+.1),start-.06,depth+4.22],.11,WALL_D);
      }
      f.box(span*2+.5,.18,.36,0,start-.08,depth+4.01,ROOF_D);
      // 白灰破风下的深色木框，悬鱼与金饰挂在脊檩正下方。
      for(const side of [-1,1]){
        for(let j=1;j<=4;j++){
          const t=.43+j*.1;
          f.box(.1,2.38*(1-t),.11,side*t*span,start,depth+3.9,ROOF_D);
        }
        beam(f,[0,start+1.49,depth+4.04],[side*span*.29,start+1.49,depth+4.04],.16,JPN.wood);
      }
      f.box(.31,1.04,.22,0,start+1.44,depth+3.97,ROOF_D);
      f.ball(.32,0,start+1.85,depth+3.97,JPN.gold,1,1,.41,1);
      casement(f,0,start+0.18,depth+3.86,span*.8,.96,ROOF_D,4,false);
    }
    yy += JPN.floorHeight;
  }
  b.box(13,JPN.floorHeight,11,0,yy,0,JPN.wood);
  b.box(15.8, 0.48, 13.8, 0, yy + 2.18, 0, JPN.gold);
  for (const sx of [-1, 1]) b.box(0.5, 2, 3.2, sx * 6.55, yy + 3.6, 0, P.dark);
  b.box(4.4, 2, 0.5, 0, yy + 3.6, 5.55, P.dark);
  const roofY=yy+JPN.floorHeight;
  tiledRoof(b,roofY,26,23,7,1.5,7.5,ROOF,ROOF_D,1.28,true);
  for (let i = 0; i < 4; i++) {
    const f = b.detail(0,yy,0,i*Math.PI/2);
    const width = i%2 ? 12 : 14, depth = i%2 ? 7 : 6;
    // 顶层回廊背后的连窗，窗下设黑漆裙板和金色压条。
    const face=depth-.5;
    for(const side of [-1,1]){
      const cx=side*width*.259;
      f.box(width*.34,2.4,.16,cx,3.16,face+.03,P.dark);
      for(let j=-3;j<=3;j++)
        f.box(.082,2.36,.18,cx+j*width*.044,3.18,face+.14,JPN.wood);
      f.box(width*.36,.12,.38,cx,5.54,face+.2,JPN.gold);
    }
    f.box(width,0.18,0.14,0,3.58,depth+0.68,JPN.gold);
    for(const h of [2.44,3.11,5.84]) f.box(width+.12,.14,.28,0,h,depth+.69,JPN.edge);
    for(let j=-5;j<=5;j++){
      f.box(.2,.64,1.44,j*width/11,5.85,depth-.05,JPN.edge);
      f.box(.22,.15,.14,j*width/11,5.95,depth+.7,JPN.gold);
    }
    for(let k=-2;k<=2;k++) {
      f.box(0.15,JPN.floorHeight-2.88,0.29,k*width*0.218,2.66,depth-0.49,JPN.gold);
      f.ball(0.53,k*width*0.211,1.09,depth-0.46,JPN.gold,1,1,0.19,1);
    }
    for (let k = -5; k <= 5; k++) f.box(0.1,1.06,0.14,k*width/10,2.5,depth+0.68,P.woodD);
  }
  b.gable(7.4,4,2.2,0,roofY+2,9.4,WALL_D);
  b.gable(7.4,4,2.2,0,roofY+2,-9.4,WALL_D);
  for (const s of [-1,1]) {
    const f = b.detail(0,roofY,0,s > 0 ? 0 : Math.PI);
    for (const dx of [-1,1]) beam(f,[0,6.2,9.27],[dx*4.35,1.93,9.27],3.32,ROOF_D,0.48);
    casement(f,0,2.33,10.55,2.46,1.52,ROOF_D,4,false);
  }
  b.box(7.4,1.1,1.3,0,roofY+7.2,0,ROOF_D);
  for(const side of [-1,1]) {
    const f=b.detail(3.48*side,roofY+7.9,0);
    f.ball(0.98,0,0.56,0,P.gold,1.26,0.81,0.82,1);
    for(let i=0;i<7;i++) f.ball(0.74-i*0.064,side*(0.43+0.91*Math.sin(i*0.46)),1.06+i*0.42,0,JPN.gold,1,1.15,0.9,1);
    for(const v of [-1,1]) f.cone(0.42,1.24,side*(0.48+v*0.39),3.55,0,JPN.gold,6);
  }
}

// 推拉门共用一块网格。沿反射方向采样林冠明暗，檐底压暗，入夜后映出茶室的暖色。
function teaGardenDoors(scene,b,frame){
  const glass=new GeoBuilder().at(b.ox,b.oy,b.oz,b.ry);
  const w=1.73;
  for(let i=0;i<6;i++){
    const x=(i-2.5)*w,z=i%2?4.11:4.245;
    japanBay(glass,x,1.21,z,w,3.59,P.white,.37);
    for(const side of [-1,1]){
      frame.box(.096,4.21,.119,x+side*(w/2-.05),.72,z,JPN.wood);
      frame.box(.034,4.08,.03,x+side*(w/2-.092),.79,z+.05,P.wood);
    }
    frame.box(w-.18,.45,.08,x,.75,z,P.wood);
    for(const y of [.72,1.13,4.77]) frame.box(w,.13,.14,x,y,z,P.woodD);
    frame.box(w,.056,.1,x,3.98,z,JPN.wood);
    const pull=x+(i%2?-1:1)*.811;
    frame.box(.069,.52,.027,pull,2.17,z+.07,JPN.edge);
    frame.box(.027,.34,.029,pull,2.26,z+.075,JPN.gold);
  }
  for(const y of [.65,4.91]){
    frame.box(10.68,.12,.48,0,y,4.19,JPN.wood);
    for(const z of [4.11,4.245]) frame.box(10.39,.027,.037,0,y+.117,z,JPN.edge);
  }
  scene.add(glass.mesh(gardenGlassMaterial(1),false));
}

// 町屋已有独立的逐户窗灯，夜色中只保留暗淡的玻璃底色。
function gardenGlassMaterial(lampGain){
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:64,side:THREE.DoubleSide});
  mat.customProgramCacheKey=()=>'tea-garden-glass';
  if(THREE.TSL) mat.userData.gardenLamp=lampGain;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{gardenNoise:SAND.noise,gardenSky:waterSky,gardenNight:metroNight,gardenLamp:{value:lampGain}});
    shader.fragmentShader='uniform sampler2D gardenNoise;uniform vec3 gardenSky;uniform float gardenNight,gardenLamp;\n'+
      shader.fragmentShader.replace('#include <output_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        vec2 uvG=vec2(ray.x-ray.z,ray.y);
        float hedge=texture2D(gardenNoise,uvG*.038).r*.64+texture2D(gardenNoise,uvG*.18).r*.36;
        vec3 leaf=mix(vec3(.018,.048,.033),vec3(.41,.54,.16),smoothstep(.31,.73,hedge));
        float openSky=smoothstep(.12,.35,ray.y+hedge*.43-.22);
        vec3 garden=mix(leaf,gardenSky,openSky)*(.43+.47*pow(1.-abs(dot(eye,normal)),2.));
        outgoingLight=diffuseColor.rgb*mix(garden,vec3(.79,.41,.135)*gardenLamp,gardenNight)+outgoingLight*.08;
        #include <output_fragment>`);
  };
  return mat;
}

function buildJapan(b, s, scene) {
  const y = s.h - 0.3;
  const rng = mulberry32(1615);
  const VERMILION = col(0xe0452c), THATCH = col(0x9a7b4f);
  const A = (lx, lz, ry = 0) => b.at(s.x + lx, y, s.z + lz, ry);

  // 天守阁
  tenshu(b, s.x, y, s.z - 42, 0);

  castleBanks(b,s);
  castleStairs(b,s);
  gardenPaths(b,s);
  zenCourt(b,s);
  shrine(b,s.x+61,s.h,s.z-21);
  for(const x of [50,72]) stoneLantern(b,s.x+x,s.h,s.z-7);
  inariGates(scene,b);
  castleBlossoms(b,s,scene);

  // 与护城河共用波光与雨滴，石岸沿三段相交的池缘铺设。
  const pond=new GeoBuilder();
  const pondMat=new THREE.MeshLambertMaterial({color:0x247e79,side:THREE.DoubleSide});
  if(THREE.TSL) pondMat.gardenPond=true;
  pondMat.onBeforeCompile=shader=>{
    shader.uniforms.uTime=WIND.time;
    shader.fragmentShader='uniform float uTime;\n'+shader.fragmentShader;
    surfaceLight(shader,'0.055');
  };
  for (const [px, pz, pr] of [[-56, 40, 22], [-38, 57, 15], [-72, 57, 14]]) {
    A(px, pz);
    b.pond(pr);
    b.cyl(pr + 1.8, pr + 1.8, 0.5, 0, 0.1, 0, P.stoneD, 18);
    pond.at(s.x+px,s.h+0.45,s.z+pz);
    pond.add(new THREE.CircleGeometry(pr,48),P.white,pond.xf(0,0,0,0,-Math.PI/2));
    for(let i=0;i<40;i++) {
      const a=i*Math.PI/20,x=Math.cos(a)*pr,z=Math.sin(a)*pr;
      if(Math.abs(pz+z-40)<4 || b.ponds.some(p=>Math.hypot(pond.ox+x-p.x,pond.oz+z-p.z)<p.r-0.2)) continue;
      b.detail().ball(1.21,x,0.57,z,i%3?P.stoneD:P.stone,1.35,0.41+rng()*0.52,1.12,0);
    }
  }
  scene.add(pond.mesh(pondMat,false));
  // 水面只在岸边零星铺叶，拱桥中段留出倒影。
  A(-56,40);
  const pads=b.detail(),pondRand=mulberry32(4711);
  for(const [u,v] of [[-15,9],[12,11],[5,-15],[-6,17],[14,-10]]){
    for(let i=0;i<14;i++){
      const a=i*2.4,r=Math.sqrt(i)*.83,x=u+r*Math.cos(a),z=v+r*Math.sin(a);
      const size=.36+pondRand()*.44,h=.81+pondRand()*.06;
      const point=t=>[x+size*Math.cos(t),h+.034*Math.sin(t*3),z+size*.81*Math.sin(t)];
      for(let k=0;k<10;k++){
        const t=a+k*.58;
        pads.tri([x,h-.045,z],point(t+.58),point(t),col(k%3?0x497a46:0x56834c));
      }
      if(i%6===0){
        pads.cyl(.036,.055,.38,x,h-.08,z,JPN.moss,5);
        for(let k=0;k<8;k++){
          const t=k*Math.PI/4;
          pads.ball(.14,x+.15*Math.sin(t),h+.28,z+.15*Math.cos(t),col(k%2?0xffdbc9:0xffacc0),1,1.36,1,0);
        }
        pads.ball(.12,x,h+.4,z,JPN.gold,1,.72,1,0);
      }
    }
  }
  archBridge(b, s.x - 56, y + 0.4, s.z + 40, 0, 46, 4.6, 4.6, VERMILION);
  A(-56,40);
  const rail=b.detail();
  // 桥面分板顺着原十段坡面铺设，边梁和栏板保留净宽。
  const bridgeH=i=>1+4.6*(1-(i/5)**2);
  for(let i=-5;i<5;i++){
    const deckPoint=(t,z)=>[(i+t)*4.6,lerp(bridgeH(i),bridgeH(i+1),t)+.044,z];
    for(let k=0;k<6;k++){
      const l=k/6,r=l+.158;
      panel(rail,deckPoint(l,-1.92),deckPoint(l,1.92),deckPoint(r,1.92),deckPoint(r,-1.92),k%2?P.wood:P.woodD);
    }
    for(const sign of [-1,1]){
      const z=sign*2.32;
      for(const h of [-.6,.09,.89]) beam(rail,[i*4.6,bridgeH(i)+h,z],[(i+1)*4.6,bridgeH(i+1)+h,z],.145,JPN.wood);
      for(let j=1;j<5;j++){
        const [x,y]=deckPoint(j/5,z);
        rail.box(.11,.79,.13,x,y,z,JPN.lacquer);
      }
    }
  }
  for(const sign of [-1,1]) for(let i=-5;i<=5;i++) {
    const x=i*4.54, level=1.04+4.6*(1-(x/23)**2);
    rail.box(0.39,1.86,0.39,x,level,sign*2.1,VERMILION);
    for(const h of [.1,.93,1.74]) rail.box(.49,.14,.5,x,level+h,sign*2.1,JPN.edge);
    rail.box(.43,.17,.43,x,level+1.86,sign*2.1,JPN.gold);
    rail.ball(0.24,x,level+1.94,sign*2.1,JPN.gold,1,1.51,1,1);
    if(i<5) beam(rail,[x,level+1.48,sign*2.1],[x+4.54,2.52+4.6*(1-((x+4.54)/23)**2),sign*2.1],0.29,JPN.wood);
  }
  for(const x of [-12.65,12.65]){
    const height=bridgeH(2)*.25+bridgeH(3)*.75;
    rail.box(1.23,height-.58,4.42,x,-.1,0,JPN.wood);
    rail.box(1.82,.43,4.88,x,height-.99,0,JPN.edge);
    for(const side of [-1,1]) for(const k of [-1,1]){
      const end=x+k*2.8,j=Math.floor(end/4.6);
      const y=lerp(bridgeH(j),bridgeH(j+1),end/4.6-j)-.56;
      beam(rail,[x,1.32,side*2.06],[end,y,side*2.19],.34,JPN.wood);
    }
  }
  for (const [lx, lz] of [[-30, 20], [-84, 28], [-52, 76], [-22, 66]]) stoneLantern(b, s.x + lx, y, s.z + lz);

  // 茶屋
  A(-86, -4, 0.6);
  b.box(14, 0.6, 11, 0, 0, 0, P.woodD);
  const eave=.6+JPN.floorHeight;
  b.box(11,JPN.floorHeight,8,0,.6,0,P.wallWood);
  b.add(frustumGeo(16,13,7,3,4.4),THATCH,b.xf(0,eave,0));

  // 茅葺屋面的分层束草与压脊竹，顺着四面收分。
  for(let i=0;i<4;i++){
    const side=b.detail(0,0,0,i*Math.PI/2);
    const half=i%2?6.5:8,head=i%2?1.5:3.5,front=i%2?8:6.5,back=i%2?3.5:1.5;
    const point=(u,t)=>[u*lerp(half,head,t),eave+4.4*t,lerp(front,back,t)+.063];
    for(let n=-24;n<=24;n++){
      const u=n/24;
      beam(side,point(u,0),point(u,1),.073,n%3?col(0xc09b62):P.woodD,.067);
    }
    for(let k=0;k<7;k++) beam(side,point(-1,k/7),point(1,k/7),.15,k?col(0x876841):P.woodD,.116);
    side.box(2*half,.44,.31,0,eave-.4,front-.12,col(0x765132));
  }
  for(const a of [-1,1]){
    const side=b.detail(0,0,0,a*Math.PI/2);
    gardenScreen(side,0,1.97,5.5,4.9,3.34,P.woodD,P.wallCream,8);
    for(const u of [-3.74,3.74]) side.box(.25,6.84,.34,u,.61,5.51,JPN.wood);
    for(let k=-5;k<=5;k++) side.box(.13,.21,2.5,k*.9,eave-.45,6.52,P.woodD);
  }
  const rear=b.detail(0,0,0,Math.PI);
  for(const x of [-3.44,0,3.44]) gardenScreen(rear,x,2.03,4,2.64,3.1,JPN.wood,P.wallCream);
  const shoji=b.detail();
  // 庭院侧通长缘廊。上段细木栏间，下方推拉门通往茶席。
  for(let n=-4;n<=4;n++){
    const x=n*1.15;
    japanBay(shoji,x,5.14,4.04,1.11,1.27,P.wallCream);
    for(let k=-2;k<=2;k++) shoji.box(.054,1.31,.12,x+k*.221,5.13,4.16,P.woodD);
  }
  for(const y of [5.02,6.39]) shoji.box(10.86,.14,.29,0,y,4.16,JPN.wood);
  for(const side of [-1,1]){
    shoji.box(.23,6.6,.26,side*1.73,.6,4.19,P.woodD);
    beam(shoji,[side*6,5.89,5.13],[side*4.83,7.1,5.13],.17,P.woodD);
    for(let i=0;i<5;i++){
      shoji.box(1.43,.072,1.48,side*6.23,.61,i*1.5-3,P.woodD);
      shoji.box(.31,.56,.32,side*6.68,.03,i*1.5-3,P.stoneD);
    }
    for(let i=0;i<3;i++) shoji.box(.58,5.45,.15,side*(5.17-i*.53),.72,-4.13,P.wood);
  }
  for(let k=-11;k<=11;k++)
    shoji.box(.575,.047,1.42,k*.6,.6,4.76,k%3?JPN.wood:P.woodD);
  for(const k of [-1,1]){
    shoji.box(7.56,.33,.4,0,eave+4.38,k*1.3,JPN.wood);
    for(let j=-3;j<=3;j++) beam(shoji,[j,eave+4.18,k*1.71],[j,eave+4.99,-k*.54],.19,P.woodD);
    shoji.box(.21,6.28,.29,k*5.37,.63,4.13,JPN.wood);
    shoji.box(2.84,.18,.52,k*3.54,4.86,4.33,P.woodD);
    shoji.box(2.91,.2,.85,k*3.48,.98,4.74,JPN.wood);
    shoji.box(2.69,.13,.76,k*3.48,1.18,4.74,JPN.lacquer);
    shoji.cyl(.04,.04,1.22,k*4.62,6.06,5.41,JPN.wood,6);
    shoji.ball(.48,k*4.62,5.53,5.41,col(0xd74929),1,1.45,1,1);
    GLOW.at(b.ox,b.oy,b.oz,b.ry).ball(.49,k*4.62,5.53,5.41,col(0xff7542),1,1.45,1,1);
    for(let j=-2;j<=2;j++){
      const r=.49*Math.sqrt(1-(j*.38)**2);
      shoji.cyl(r,r,.055,k*4.62,5.51+j*.265,5.41,JPN.edge,12);
    }
    for(const v of [-1,1]) shoji.box(.21,.44,.61,k*3.48+v,.59,4.74,JPN.wood);
  }
  for(let i=-2;i<=2;i++){
    const x=i*.81;
    shoji.box(.78,1.82,.086,x,3.91,5.11,col(0x24475a));
    shoji.box(.77,.058,.11,x,4.05,5.11,P.wallCream);
    shoji.add(new THREE.TorusGeometry(.24,.037,4,16),P.wallCream,shoji.xf(x,4.82,5.18));
    shoji.ball(.099,x,4.82,5.18,P.wallCream,1,1,.53,0);
  }
  shoji.box(11.94,.23,.26,0,5.72,5.12,JPN.wood);
  for(let i=-8;i<=8;i++) shoji.box(.17,.23,2.38,i*.7,eave-.43,5.23,P.woodD);
  teaGardenDoors(scene,b,shoji);
  for (const x of [-6,6]) b.box(.26,JPN.floorHeight,.26,x,.6,5.16,P.woodD);
  b.box(14.3,.29,11.32,0,eave-.26,0,P.woodD);
  // 竹林
  for (let i = 0; i < 28; i++) {
    const a = rng() * 6.283, d = rng() * 20;
    const bx = s.x + 70 + Math.sin(a) * d * 0.82, bz = s.z - 67 + Math.cos(a) * d, hh = 8 + rng() * 5;
    b.plant('bamboo',bx,y,bz,hh/10,rng()*6.283);
  }


}
