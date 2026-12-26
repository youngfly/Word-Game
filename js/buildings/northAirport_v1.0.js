/* 镜湖北机场 · 西侧飞行区，东侧公共交通区 */
'use strict';

// 每侧只收集本场地位于玻璃前方的三角形。镜像使用同一台相机，
// 不重绘全岛，也不把反射几何加入碰撞、投影或小地图。
function finishAirportSurfaces(scene,s,panes,windows,trim,batches){
  const target=new THREE.WebGLRenderTarget(512,320,{depthBuffer:true,stencilBuffer:false});
  const strength={value:0};
  const mirrors=[-1,1].map(side=>{
    const wall=s.x+68+side*28.1;
    const copy=new GeoBuilder();
    for(const [g,start] of batches){
      for(let i=start;i<g.p.length;i+=9){
        if(side*(g.p[i]-wall)<.01 || side*(g.p[i+3]-wall)<.01 || side*(g.p[i+6]-wall)<.01) continue;
        for(let j=i;j<i+9;j+=3){
          copy.p.push(2*wall-g.p[j],g.p[j+1],g.p[j+2]);
          copy.c.push(g.c[j],g.c[j+1],g.c[j+2]);
        }
      }
    }
    const local=new THREE.Scene();
    local.add(copy.mesh(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),false));
    return local;
  });
  const material=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,
    specular:0x6d8794,shininess:66});
  if(THREE.TSL) material.airportGlass={target,strength,origin:new THREE.Vector3(s.x,s.h,s.z)};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{airportSky:waterSky,airportLight:waterLight,airportWet:WIND.rain,
      airportNight:metroNight,airportMirror:{value:target.texture},mirrorAmount:strength,
      airportOrigin:{value:new THREE.Vector3(s.x,s.h,s.z)}});
    shader.vertexShader='varying vec4 airportClip; varying vec3 airportPos;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nairportClip=gl_Position; airportPos=position;');
    shader.fragmentShader=`
      varying vec4 airportClip;
      varying vec3 airportPos;
      uniform vec3 airportSky,airportLight,airportOrigin;
      uniform float airportWet,airportNight,mirrorAmount;
      uniform sampler2D airportMirror;
    `+shader.fragmentShader.replace('#include <envmap_fragment>',`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 eye=normalize(cameraPosition-airportPos);
      vec3 ray=reflect(-eye,n);
      float grazing=pow(1.-clamp(dot(n,eye),0.,1.),4.);
      vec3 p=airportPos-airportOrigin;
      vec3 sky=airportSky*mix(vec3(1.04),vec3(.32,.58,.95),smoothstep(0.,.72,ray.y));
      float glint=pow(max(dot(ray,airportLight),0.),110.);
      sky+=vec3(1.,.86,.62)*glint*(1.-airportWet)*(1.-airportNight);
      vec3 env=mix(airportSky*vec3(.22,.27,.31),sky,smoothstep(-.15,.055,ray.y));
      if(abs(abs(p.x-68.)-28.1)<.025 && mirrorAmount>0.){
        vec4 local=texture2D(airportMirror,airportClip.xy/airportClip.w*.5+.5);
        env=mix(env,local.rgb*(.87-.68*airportNight),mirrorAmount*local.a);
      }
      float incidence=.32+.46*grazing+.09*airportWet;
      outgoingLight=mix(outgoingLight*.76,env*vec3(.69,.91,1.),incidence);
      float bay=floor((abs(n.x)>.7?p.z:p.x)/6.);
      float level=floor(p.y/8.);
      float lit=step(.3,fract(sin(bay*13.4+level*34.7)*2849.));
      float arch=step(24.,p.y)*(1.-step(39.,p.y));
      float ceiling=fract((p.y+.6)/8.);
      float band=smoothstep(.69,.81,ceiling)*(1.-smoothstep(.83,.95,ceiling));
      float room=mix(.08+.34*lit+.27*band,.045+.055*lit,arch);
      outgoingLight+=airportNight*room*(1.-abs(n.y))*vec3(1.,.63,.29);
    `);
  };
  const curtain=panes.mesh(material,false);
  curtain.name='镜湖北机场 · 玻璃幕墙';
  const reflectTerminal=(renderer,world,camera)=>{
    const pos=camera.position,dx=pos.x-s.x-68;
    const range=Math.hypot(dx,pos.y-s.h,Math.max(0,Math.abs(pos.z-s.z)-114));
    strength.value=0;
    if(range>=340 || Math.abs(dx)<28.1) return;
    const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    try{
      renderer.setRenderTarget(target);
      renderer.setClearAlpha(0);
      renderer.render(mirrors[dx>0?1:0],camera);
      strength.value=Math.min(1,(340-range)/90);
    }finally{
      renderer.setRenderTarget(prior);
      renderer.setClearAlpha(alpha);
    }
  };
  // WebGPU 在主场景之前完成反射，避免在同一个渲染通道内嵌套绘制。
  if(THREE.TSL) material.airportGlass.reflect=reflectTerminal;
  else curtain.onBeforeRender=reflectTerminal;
  // 天窗与塔台无需镜面通道，单独绑定光照，避免与主幕墙共享绘制状态。
  const skylight=THREE.TSL?material.clone():material;
  if(THREE.TSL) skylight.airportGlass={target,strength:{value:0},origin:material.airportGlass.origin};
  const glazing=windows.mesh(skylight,false);
  glazing.name='镜湖北机场 · 天窗与塔台玻璃';
  const frame=trim.mesh(new THREE.MeshPhongMaterial({vertexColors:true,specular:0x89949c,shininess:47}));
  frame.name='镜湖北机场 · 铝合金与钢构件';
  scene.add(curtain,glazing,frame);
}

// 同一条跑道交替向北离场、由北进场。两班错开半个周期，航段在地图外衔接。
function northFlight(time,gate){
  const t=(time+342)%360,pi=Math.PI,run=NORTH_STRIP.x;
  const f={x:-27,z:gate,y:.05,yaw:0,pitch:0,bank:0,gear:1,visible:true,docked:0,passengers:null};
  // 转弯半径 26 米，直线段减速至机头对准登机桥。
  function stand(u,reverse){
    const arc=26*pi/2,L=44+arc;
    const distance=L*smoothstep(0,1,reverse?u:1-u);
    const angle=Math.max(0,distance-44)/26;
    f.x=-27-Math.min(44,distance)-26*Math.sin(angle);
    f.z=gate+(reverse?-1:1)*26*(1-Math.cos(angle));
    f.yaw=(reverse?-1:1)*angle;
  }
  function turn(u,out){
    const a=pi*u,sign=out?1:-1;
    f.x=-128.5+sign*31.5*Math.cos(a);
    f.z=166+31.5*Math.sin(a);
    f.yaw=-pi/2-sign*a;
  }
  if(t<12){
    f.phase='推出';stand(t/12,true);
  }else if(t<42){
    f.phase='出港滑行'; f.x=-97;f.yaw=-pi/2;
    f.z=lerp(gate-26,166,(t-12)/30);
  }else if(t<53){
    f.phase='进入跑道';turn((t-42)/11,true);
  }else if(t<132 || (t>=215 && t<301)){
    const out=t<132;
    const elapsed=out?t-67:285-t,threshold=out?-320:-470;
    // 离地和接地速度约 70 米/秒。地面段采用匀加速与反向制动。
    const d=elapsed<0?(out?486/196*elapsed*(28+elapsed):elapsed*(70+1.890625*elapsed)):
      elapsed*(out?486/7:70)+elapsed*elapsed*1.13;
    f.phase=out?(d<0?'起飞滑跑':'爬升离场'):(d>0?'进近':'着陆滑跑');
    f.z=threshold-d;
    f.x=run;
    f.yaw=out?pi/2:-pi/2;
    f.pitch=(out?.145:.078)*smoothstep(-110,0,d)*(1-smoothstep(550,2900,d));
    // 主轮在机身原点后方约 4 米，抬头时绕轮轴转动。
    f.y=.06+4*Math.sin(f.pitch);
    if(d>0){
      const rise=Math.sqrt(d*d+65*65)-65;
      f.y+=860*Math.tanh(rise*(out?.34:.32)/860);
      f.gear=1-smoothstep(110,390,d);
      if(out){
        // 起飞后向西偏航，绕开下一班的下滑线。
        const u=clamp((d-300)/2400,0,1);
        f.x-=800*smoothstep(0,1,u);
        f.yaw+=Math.atan(2*u*(1-u));
        f.bank=.26*Math.sin(2*pi*u);
      }
    }
  }else if(t<215){
    f.phase='地图外';f.visible=false;f.z=-11000;f.y=860;f.gear=0;
  }else if(t<312){
    f.phase='脱离跑道';turn((t-301)/11,false);
  }else if(t<326){
    f.phase='进港滑行';f.x=-97;f.yaw=pi/2;
    f.z=lerp(166,gate+26,(t-312)/14);
  }else if(t<337){
    f.phase='靠桥';stand((t-326)/11,false);
  }else{
    f.docked=smoothstep(337,339,t)*(1-smoothstep(358,360,t));
    f.phase=t<339?'接桥':t<347?'下客':t<358?'上客':'撤桥';
    if(t>=339 && t<347) f.passengers=(t-339)/8;
    if(t>=347 && t<358) f.passengers=(t-347)/11;
  }
  return f;
}

function buildNorthAirport(b,s,scene) {
  const white=col(0xf6f5e9),steel=col(0x567183),silver=col(0xc2d2d6),dark=col(0x263948),
    glass=col(0x397a96),blue=col(0x126399),gold=col(0xffb52c),concrete=col(0xabb6ba);
  const signs=streetLettering(scene,s,[['镜 湖 北 机 场','#114669'],['JINGHU   NORTH','#2077a0'],
    ['出发   DEPARTURES','#12658b'],['到达   ARRIVALS','#20756b'],['A01','#124473'],['A02','#124473'],
    ['A03','#124473'],['A04','#124473'],['01   MAINTENANCE','#165679'],['02   SERVICE','#165679'],
    ['P   短时停车','#196098'],['T1   国内航站楼','#115078'],['行李托运   →','#125582'],
    ['←   出租车','#167269'],['JINGHU AIR','#125582'],['JINGHU AIR','#aa3835']],'镜湖北机场 · 导向牌');
  b.at(s.x,s.h,s.z);
  const high=b.overhead(),d=b.detail();
  const batches=[b,high,d].map(g=>[g,g.p.length]);
  const trim=new GeoBuilder().at(s.x,s.h,s.z);
  function pave(x,z,w,l,y,c) {
    b.box(w,y+.1,l,x,-.1,z,c);
  }
  const strip=NORTH_STRIP,runLength=strip.south-strip.north;
  const pavementStart=b.p.length;
  pave(strip.x,(strip.north+strip.south)/2,strip.width,runLength,.14,P.run);
  pave(-22,0,120,404,.1,concrete);
  // 混凝土分仓缝，避开滑行道和停机线。
  const seam=col(0x8e999e);
  for(let x=-78;x<38;x+=12) d.box(.065,.017,403,x,.103,0,seam);
  for(let z=-198;z<202;z+=12) d.box(120,.018,.065,-22,.105,z,seam);
  pave(-97,0,30,428,.12,steel);
  for(const side of [-1,1]) pave(-119,side*190,14,48,.12,steel);
  pavementIndex(scene).add(b.p.slice(pavementStart));
  for(const side of [-1,1]){
    const end=side>0?strip.south:strip.north;
    b.box(.46,.03,runLength-4,strip.x+side*32,.15,(strip.north+strip.south)/2,white);
    for(let i=0;i<24;i++){
      const p=a=>[-128.5+31.5*Math.cos(a),.19,side*(166+31.5*Math.sin(a))];
      beam(d,p(i*Math.PI/24),p((i+1)*Math.PI/24),.47,gold,.03);
    }
    for(let z=strip.north+6;z<strip.south;z+=14){
      if(Math.abs(Math.abs(z)-190)<25 && side>0) continue;
      b.glowBox(.68,.24,.68,strip.x+side*34,.13,z,Math.min(z-strip.north,strip.south-z)<30?P.roofRed:P.glass);
    }
    for(let i=-8;i<=8;i++) if(i) b.box(1.55,.03,14,strip.x+i*3,.15,end-side*12,white);
    for(const x of [-12,12]) for(const z of [65,80,145,160]) b.box(4,.03,10,strip.x+x,.15,end-side*z,white);
    // 两端的数字顺着进近方向读取
    const digits=side>0?['abgcd','afgecd']:['bc','abcdefg'];
    digits.forEach((n,i)=>{
      const x=-160+side*(i*9-4.5);
      for(const [key,u,v] of [['a',0,-7],['b',3,-3.5],['c',3,3.5],['d',0,7],['e',-3,3.5],['f',-3,-3.5],['g',0,0]]){
        if(n.includes(key)) b.box(u?1.5:7.5,.03,u?7:1.5,x+side*u,.15,end+side*(v-36),white);
      }
    });
  }
  for(let z=strip.north+60;z<=strip.south-60;z+=20) b.box(.95,.035,11,strip.x,.15,z,white);
  b.box(.52,.03,332,-97,.145,0,gold);

  // 候机厅的三个拱跨，东西两面共用一套桁架节距。
  b.box(56,25,228,68,0,0,glass);
  // 主立面和其他朝向的玻璃分开，只有主立面使用平面倒影。
  const panes=new GeoBuilder().at(s.x,s.h,s.z);
  const windows=new GeoBuilder().at(s.x,s.h,s.z);
  function pane(x,z0,z1,y0,y1,shade){
    const start=panes.c.length;
    panel(panes,[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],shade);
    for(const i of [2,4,5]){
      const k=start+i*3;
      panes.c[k]+=.18; panes.c[k+1]+=.23; panes.c[k+2]+=.22;
    }
  }
  const tints=[0x22516a,0x285e77,0x305e72,0x21495b].map(v=>col(v));
  for(const y of [0,7,15,23.7]) b.box(57,1.4,229,68,y,0,white);
  for(const side of [-1,1]){
    const x=68+side*28.2;
    for(let i=0;i<76;i++){
      const z=i*3-114;
      for(const [lo,hi] of [[1.4,7],[8.4,15],[16.4,23.7]]){
        pane(x-side*.1,z,z+3,lo,hi,tints[(i*7+Math.floor(i/5))%4]);
      }
    }
    for(let z=-114;z<=114;z+=6) b.box(.7,25,.48,x,0,z,silver);

    for(let z=-111;z<=111;z+=6){
      d.box(.19,24,.16,x,0,z,steel);
      for(const y of [4,11,19]) d.box(.38,.22,6,x,y,z,steel);
    }
    for(const y of [7,15,23.7]){
      high.box(2,.3,228,x+side*.8,y,0,silver);
      d.glowBox(.22,.22,228,x+side*1.8,y,0,P.lamp);
      // 层间不透明带：深色背板、铝合金折边、遮阳横片。
      high.box(.23,1.06,228,x+side*.46,y+.26,0,steel);
      for(const dy of [.43,.85]) trim.box(.88,.105,228,x+side*.84,y+dy,0,silver);
      for(let u=-111;u<=111;u+=6) d.box(.67,1.03,.12,x+side*.82,y+.22,u,dark);
    }
    for(let z=-108;z<=108;z+=12){
      // 铝合金竖梃的压盖、接驳件和带状遮阳片。
      for(const y of [7,15,23.7]){
        d.box(.46,.68,.94,x+side*1.28,y+.19,z,steel);
        for(const dz of [-.28,.28]) d.box(.18,.22,.15,x+side*1.57,y+.4,z+dz,silver);
      }
      for(const y of [19.7,20.27,20.84])
        d.box(1.08,.12,11.93,x+side*.7,y,z,silver);
      for(const dz of [-3,0,3])
        d.box(.17,6.9,.13,x+side*.23,16.5,z+dz,white);
      if(side===1 && Math.abs(z)===48){
        // 入户跨落在门洞两侧，给旅客留出整幅通道。
        for(const dz of [-8,8]) beam(b,[x+3,0,z+dz],[x+5,25,z+dz*.6],.64,white);
        continue;
      }
      for(const offset of [-5,5]) beam(high,[x+side*3,0,z],[x+side*5,25,z+offset],.61,white);
      d.box(1.75,.65,1.75,x+side*3,0,z,steel);
      for(const y of [7,15]) beam(d,[x,y,z],[x+side*4.3,y,z],.26,silver);
    }
    signs.add(side===1?0:1,x+side*5.7,19,0,40,7,side*Math.PI/2);
    high.box(.45,7.3,40.4,x+side*5.4,15.35,0,dark);
  }
  // 端墙的竖向遮阳鳍片与分层玻璃。
  for(const side of [-1,1]){
    const z=side*114.16;
    for(let i=0;i<14;i++){
      const x=40+4*i;
      for(const y of [1.4,8.4,16.4]){
        const h=y===1.4?5.6:y===8.4?6.6:7.3;
        windows.box(3.86,h,.18,x+2,y,z,glass);
      }
      trim.box(.19,24,1.45,x,1,z,silver,side*.34);
    }
  }
  for(const z of [-76,0,76]){
    const arch=i=>[25+(z?8:13)*Math.sin(i*Math.PI/16),z-38+i*4.75];
    for(let i=0;i<16;i++){
      const [y0,z0]=arch(i),[y1,z1]=arch(i+1);
      const rib=(x,w,c)=>beam(high,[x,y0,z0],[x,y1,z1],w,c,.78);
      rib(68,68,white);
      for(const x of [34,102]) rib(x,1.2,steel);
      for(const x of [51,68,85]){
        beam(windows,[x,y0+.46,z0],[x,y1+.46,z1],5,glass,.24);
        for(const dx of [-2.55,0,2.55])
          beam(trim,[x+dx,y0+.54,z0],[x+dx,y1+.54,z1],.13,silver,.22);
      }
      if(!(i%2)) beam(high,[34,y0+.62,z0],[102,y0+.62,z0],.36,silver);
      for(const side of [-1,1]){
        const x=68+28*side,edge=68+34*side;
        panel(windows,[x,24.9,z0],[x,y0,z0],[x,y1,z1],[x,24.9,z1],glass);
        beam(trim,[edge,y0+.5,z0],[edge,y1+.5,z1],1.35,silver,.32);
        beam(trim,[edge+side*.63,y0-.26,z0],[edge+side*.63,y1-.26,z1],.17,dark,.43);
        if(i){
          const joint=i%2?25:y0;
          trim.add(new THREE.CylinderGeometry(.47,.47,.64,10),steel,
            trim.xf(edge,joint,z0,0,0,Math.PI/2));
          d.box(.78,.24,.24,edge,joint,z0,silver);
        }
        if(i) d.box(.55,y0-25,.23,x,25,z0,silver);
        beam(high,[edge,25,z0],[edge,25,z1],.4,white);
        beam(high,[edge,i%2?25:y0,z0],[edge,i%2?y1:25,z1],.31,white);
        beam(d,[edge,y0-.61,z0],[edge,y1-.61,z1],.17,gold);
      }
    }
  }
  // 落客雨棚、斑马线、停车位和行道树
  pave(105,0,18,234,.18,concrete);
  pave(124,22,20,374,.12,P.run);
  pave(157,0,46,224,.1,steel);
  for(let z=-160;z<=200;z+=10) b.box(.3,.03,5,124,.13,z,white);
  for(const side of [-1,1]){
    const z=side*48;
    high.box(17,.7,56,105,9,z,white);
    high.box(1,.48,56,113.1,9,z,blue);
    signs.add(side===1?2:3,113.7,9,z,16,3,Math.PI/2);
    signs.add(side===1?12:13,107,6.95,z,10,2.1,Math.PI/2);
    for(const dz of [-4,4]) d.cyl(.07,.07,1,107,7.9,z+dz,steel);
    for(const dz of [-24,-12,12,24]) b.cyl(.4,.52,9,111,0,z+dz,steel,10);

    for(let dz=-24;dz<=24;dz+=6){
      d.box(16,.36,.27,105,8.7,z+dz,steel);
      d.glowBox(5,.15,.42,106,8.5,z+dz,P.lamp);
    }
    for(let dz=-7;dz<=7;dz+=2){
      d.box(.19,5,.12,97.76,.2,z+dz,silver);
      if(Math.abs(dz)>3) {
        b.cyl(.18,.23,1.8,101,.18,z+dz,steel);
        d.cyl(.19,.19,.32,101,1.46,z+dz,gold);
      }
    }
    d.box(.16,.2,14,97.81,2.6,z,gold);
    for(let i=-4;i<=4;i++) b.box(19,.035,.66,124,.17,z+i*1.3,white);
    b.box(1,5.8,15,97,.1,z,dark);
    for(const dz of [-5,0,5]){
      windows.box(.2,4.9,4.5,97.6,.2,z+dz,glass);
      for(const v of [-2.26,0,2.26]) trim.box(.24,5.08,.105,97.73,.2,z+dz+v,silver);
      d.box(.16,.17,4.5,97.8,4.56,z+dz,steel);
      for(const offset of [-.32,.32]){
        trim.box(.16,1.62,.1,97.98,1.55,z+dz+offset,silver);
        for(const y of [1.65,3.07]) d.box(.34,.09,.09,97.84,y,z+dz+offset,steel);
      }
    }
    // 门斗顶盖、包柱和嵌灯。
    high.box(4.8,.52,16.8,99,5.7,z,steel);
    trim.box(.24,.35,16.9,101.4,5.83,z,silver);
    d.glowBox(.24,.12,15.7,101,5.57,z,P.lamp);
    for(const v of [-7.74,7.74]){
      b.box(3.8,5.55,.54,98.7,.18,z+v,steel);
      trim.box(.22,5.56,.61,100.65,.18,z+v,silver);
    }
    for(const dz of [-27,27]){
      for(let i=0;i<4;i++) trim.box(14,.15,.16,105,7.7+i*.31,z+dz,silver);
      for(const dx of [100,110]) trim.box(.18,1.5,.18,dx,7.5,z+dz,steel);
    }
    for(let i=0;i<9;i++){
      windows.box(11,.14,5.7,105,9.7,z-24+i*6,glass);
      trim.box(11,.22,.17,105,9.69,z-27+i*6,silver);
    }
  }
  for(let z=-108;z<=108;z+=6){
    for(const x of [144,172]) d.box(10,.035,.18,x,.11,z,white);
    if(z%18===0) b.plant('sugi',s.x+184,s.h,s.z+z,.91);
  }
  signs.add(11,102,5,0,15,3,Math.PI/2);
  for(const z of [-6,6]) b.cyl(.18,.22,4,101.8,0,z,steel);
  for(const z of [-92,92]){
    b.box(.6,3,10,137,4,z,blue);
    signs.add(10,136.62,5.5,z,9.9,2.9,-Math.PI/2);
    for(const dz of [-4,4]) b.cyl(.17,.2,4,137,0,z+dz,steel);
  }
  for(const z of [-105,-75,-21,21,75,105]){
    b.cyl(.16,.32,13,135,0,z,steel);
    for(const side of [-1,1]){
      beam(high,[135,12,z],[135+side*4,13.5,z],.21,steel);
      high.box(2,.36,1,135+side*4,13.4,z,dark);
      high.glowBox(1.8,.11,.88,135+side*4,13.28,z,P.lamp);
    }
  }
  // 塔台外挑的环形观察室和天线
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    beam(high,[60+7.9*Math.cos(a),1,-154+7.9*Math.sin(a)],
      [60+5.1*Math.cos(a),38,-154+5.1*Math.sin(a)],.48,white);
  }
  for(let y=9;y<39;y+=9){
    const r=8.3-y/13;
    high.cyl(r,r,.55,60,y,-154,steel,24);
  }
  b.cyl(5,8,39,60,0,-154,silver,24);
  b.cyl(12,5,5,60,38,-154,white,24);
  b.cyl(12.5,12.5,1,60,43,-154,dark,24);
  windows.cyl(12,10,6,60,44,-154,glass,24);
  // 保留塔台玻璃后方的实体，供飞行碰撞检测。
  high.cyl(11.6,9.6,6,60,44,-154,dark,24);
  trim.cyl(11.1,10.98,.32,60,46.8,-154,silver,24);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,pt=(r,y)=>[60+r*Math.sin(a),y,-154+r*Math.cos(a)];
    beam(high,pt(10,44),pt(12,50),.33,dark);
    const q=pt(12.32,45.8);
    const next=[60+12.32*Math.sin(a+Math.PI/12),45.8,-154+12.32*Math.cos(a+Math.PI/12)];
    beam(d,pt(12.32,44),q,.14,white);
    beam(d,q,next,.14,white);
    if(i%6===0) high.glowBox(.48,.48,.48,q[0],45.75,q[2],P.roofRed);
  }
  b.cyl(12,13,1.4,60,50,-154,white,24);
  b.cyl(5,7,2,60,51.4,-154,steel,24);
  b.ball(3.2,60,55,-154,white,1,1,1,2);
  b.cyl(.17,.4,12,66,51,-154,steel);
  b.glowBox(.74,.74,.74,66,63,-154,P.roofRed);
  // 北跨封闭，南跨开放；用独立墙体保留维修位的通行空间。
  b.box(66,20,27,70,0,152.5,silver);
  b.box(1,20,27,102.5,0,179.5,steel);
  b.box(66,20,1,70,0,192.5,silver);
  pave(70,179,64,26,.11,concrete);
  high.box(68,1,56,70,20,166,blue);
  // 压型钢板、侧墙高窗和防雨百叶。
  for(let i=0;i<33;i++){
    const x=38+i*2;
    for(const side of [-1,1]) for(const y of [4,8,15.3,18.1])
      trim.box(1.95,.12,.46,x+1,y,166+side*27.35,silver);
    trim.box(.14,.23,56,x,21,166,silver);
    for(const side of [-1,1]){
      const z=166+side*27.2;
      d.box(.18,20,.34,x,0,z,steel);
      windows.box(1.82,3,.18,x+1,12,z,glass);
      d.box(1.93,.15,.33,x+1,13.45,z,silver);
    }
  }
  for(const z of [146,158,174,186]){
    high.box(.36,6,9,103,5,z,dark);
    for(let i=0;i<12;i++) trim.box(.86,.18,8.8,103.24,5+i*.5,z,silver);
    high.box(3,.38,10,104.35,11,z,blue);
    for(const dz of [-4,4]) beam(d,[103,9,z+dz],[105.7,11,z+dz],.19,steel);
  }
  for(const z of [152.5,179.5]){
    const closed=z<166;
    signs.add(closed?8:9,35.35,17.65,z,17,3.4,-Math.PI/2);
    high.box(2,5,27,36.5,15,z,blue);
    for(const edge of [-12.8,12.8]){
      b.box(2,16,1.4,36.9,0,z+edge,steel);
      for(let y=0;y<6;y+=1.4) d.box(2.1,.64,1.46,36.9,y,z+edge,gold);
    }
    if(closed){
      b.box(.7,15,24,36.9,0,z,dark);
      for(let i=0;i<15;i++) d.box(.4,.9,23.9,36.45,i,z,i===9||i===10?glass:concrete);
    }
    for(let x=40;x<=100;x+=6){
      high.box(.25,.32,27,x,21,z,silver);
      if(closed) continue;
      high.box(.55,.54,26,x,16,z,steel);
      for(let j=0;j<6;j++) beam(high,[x,j%2?20:16,z-13+j*4.33],
        [x,j%2?16:20,z-13+(j+1)*4.33],.27,steel);
      d.glowBox(.7,.18,8,x,15.78,z,P.lamp);
      d.box(.45,15.9,.55,x,0,191.9,steel);
    }
  }
  for(const z of [169,189]) d.box(62,.035,.26,69,.13,z,gold);
  // 机库内的桥式吊车、轨道和检修墙
  for(const z of [167,191]){
    high.box(64,.68,.64,70,13.6,z,steel);
    for(let x=40;x<=100;x+=6){
      d.box(.48,13.6,.6,x,0,z,steel);
      d.box(5.42,3,.3,x+3,8.7,z,glass);
      d.box(5.42,.16,.35,x+3,10.1,z,silver);
    }
  }
  for(const x of [57,60]) high.box(.86,1.2,25,x,14.28,179,gold);
  high.box(4.6,1.3,3,58.5,13.1,173,dark);
  for(const x of [58,59]) d.cyl(.065,.065,5,x,8.1,173,steel);
  high.box(1.54,1.2,1,58.5,7.1,173,gold);
  for(let y=2;y<12;y+=2) d.box(.25,.18,16,101.88,y,179,silver);
  d.box(.35,12,16,101.98,0,179,blue);
  for(const z of [169,189]){
    b.box(3,5,3,99,0,z,dark);
    for(let y=1;y<5;y++) d.box(.25,.75,2.7,97.4,y,z,steel);
  }
  for(const x of [55,73,91]){
    b.box(8,3,2,x,.11,190,blue);
    d.box(8.2,.3,2.2,x,3.1,190,steel);
    for(const y of [1,1.9,2.8]) d.box(7.5,.12,.16,x,y,188.96,silver);
    windows.box(8,.4,4,x,21.03,152,glass);
    for(const z of [181,187]){
      high.box(6,2.1,4,x,21,z,steel);
      for(const dx of [-1.5,1.5]){
        trim.cyl(1.35,1.35,.3,x+dx,23.1,z,silver,16);
        d.cyl(1.17,1.17,.12,x+dx,23.4,z,dark,16);
        for(let k=0;k<4;k++) d.box(2.32,.06,.1,x+dx,23.53,z,silver,k*Math.PI/4);
      }
    }
  }
  // 静态车辆共享轮组。车体与轮胎登记碰撞，窗框等小件只在近景绘制。
  const rubber=col(0x20242a),tint=col(0x173746),orange=col(0xff741c);
  const lacquer=new GeoBuilder().at(s.x,s.h,s.z);
  const vehicleGlass=new GeoBuilder().at(s.x,s.h,s.z);
  // 轮轴沿 Z 轴。外圈、轮毂和轴帽分层，避免车身侧板吞掉轮胎。
  function disc(g,x,y,z,r,width,c,n=14){
    g.add(new THREE.CylinderGeometry(r,r,width,n),c,g.xf(x,y,z,0,Math.PI/2));
  }
  function wheels(x,z,span,track,r){
    for(const u of [-span,span]) for(const side of [-1,1]){
      const v=z+side*track,y=r+.11;
      disc(b,x+u,y,v,r,.5,rubber,16);
      disc(d,x+u,y,v+side*.25,r*.64,.055,silver,12);
      disc(d,x+u,y,v+side*.28,r*.49,.048,steel,10);
      disc(d,x+u,y,v+side*.31,r*.24,.05,silver,8);
      if(r>.6) for(let k=0;k<3;k++)
        d.add(new THREE.BoxGeometry(r*1.09,.076,.05),silver,d.xf(x+u,y,v+side*.31,0,0,k*Math.PI/3));
    }
  }
  // 各截面给出纵距、底高、顶高、半宽。沿车头方向依次连接。
  function shell(g,x,z,sections,paint){
    const rings=sections.map(([u,lo,hi,w])=>[
      [x+u,lo,z-w],[x+u,hi-.16,z-w],[x+u,hi,z-w+.18],
      [x+u,hi,z+w-.18],[x+u,hi-.16,z+w],[x+u,lo,z+w]
    ]);
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],q=rings[j];
      for(let k=0;k<6;k++){
        const n=(k+1)%6;
        panel(g,a[k],a[n],q[n],q[k],paint);
      }
    }
    for(const end of [rings[0],rings[rings.length-1]]){
      panel(g,end[0],end[1],end[4],end[5],paint);
      panel(g,end[1],end[2],end[3],end[4],paint);
    }
  }
  const fleet=[white,blue,steel,P.roofRed,silver,gold];
  for(const x of [144,172]){
    for(let i=0;i<36;i++){
      const z=-105+i*6;
      if((i*13+x)%11>3 || Math.abs(Math.abs(z)-48)<8) continue;
      const paint=fleet[(i*5+x)%6],suv=i%3===0,h=suv?3.59:3.14;
      const rear=suv?-4.18:-3.52,roof=suv?-3.72:-2.04;
      wheels(x,z,2.75,1.73,suv?.78:.7);
      b.box(8.04,1.05,3.18,x,.76,z,rubber);
      shell(lacquer,x,z,[[-4.48,.81,2.04,1.63],[-4.15,.68,2.24,1.83],
        [2.24,.68,2.13,1.83],[4.15,.74,1.98,1.76],[4.46,.91,1.68,1.58]],paint);
      shell(vehicleGlass,x,z,[[rear,2,2.26,1.71],[roof,2,h,1.56],[.98,2,h,1.56],[2.53,2,2.24,1.72]],tint);
      b.box(3,1,2.8,x-.54,1.93,z,dark);
      lacquer.box(1.12-roof,.14,2.92,x+(roof+1)/2,h-.03,z,paint);
      d.box(.14,.64,1.87,x+4.48,.97,z,dark);
      lacquer.box(.23,.18,3.24,x+4.41,.77,z,paint);
      d.box(.21,.12,3.29,x+4.44,.68,z,rubber);
      for(const y of [1.08,1.28,1.48]) d.box(.1,.046,1.8,x+4.56,y,z,silver);
      for(const side of [-1,1]){
        const p=(u,y,v)=>[x+u,y,z+side*v];
        beam(d,p(.97,h-.06,1.49),p(2.53,2.12,1.68),.14,paint);
        beam(d,p(roof,h-.06,1.49),p(rear,2.16,1.68),.19,paint);
        d.box(.2,h-2.1,.14,...p(-.52,2.1,1.59),dark);
        d.box(5.8,.1,.14,...p(-.46,2.12,1.73),silver);
        if(suv) d.box(4.46,.13,.16,...p(-1.4,h+.12,1.24),steel);
        d.box(.45,.23,.48,...p(1.69,2.22,1.93),paint);
        d.box(.1,.15,.34,...p(1.45,2.27,1.98),silver);
        for(const u of [-2.12,-.12]) d.box(.43,.1,.09,...p(u,1.85,1.84),silver);
        d.box(.22,.34,.73,...p(4.39,1.33,1.27),dark);
        d.box(.12,.16,.63,...p(4.48,1.44,1.27),white);
        d.box(.1,.12,.16,...p(4.47,1.33,1.51),orange);
        d.box(.09,.11,.67,...p(4.51,1.02,1.28),steel);
        d.box(.045,1.36,.04,...p(-.53,.77,1.83),dark);
        d.box(3.74,.12,.1,...p(0,.69,1.83),rubber);
        d.box(.15,.31,.93,...p(-4.45,1.52,1.16),P.roofRed);
        d.box(.12,.27,.86,...p(side>0?4.61:-4.49,1.06,0),white);
      }
    }
  }
  function baggageTrain(z){
    const x=18;
    wheels(x,z,2,1.42,.73);
    b.bevel(6,1.5,3.1,x,.71,z,gold);
    b.box(2.58,2,2.48,x+.83,2.14,z,dark);
    shell(vehicleGlass,x,z,[[-.72,2.12,4.22,1.44],[2.03,2.12,4.22,1.44],[2.52,2.12,2.45,1.44]],glass);
    lacquer.bevel(3.41,.29,3.26,x+.69,4.17,z,white);
    d.cyl(.32,.34,.12,x,4.46,z,dark);
    d.glowBox(.42,.34,.42,x,4.58,z,orange);
    d.box(1.94,.2,1.33,x-1.83,2.18,z,steel);
    d.box(.14,.69,1.38,x+3.08,1.36,z,rubber);
    for(let k=0;k<4;k++) d.box(.075,.048,1.26,x+3.16,1.46+k*.14,z,silver);
    d.box(.13,.24,.79,x+3.2,.84,z,white);
    for(let j=0;j<6;j++) d.box(.12,.07,1.23,x-2.61+j*.31,2.38,z,dark);
    for(const side of [-1,1]){
      const p=(u,y,v)=>[x+u,y,z+v*side];
      beam(d,p(2.03,4.25,1.42),p(2.55,2.19,1.42),.17,gold);
      for(const u of [-.72,.12]) d.box(.15,2.07,.16,...p(u,2.15,1.44),gold);
      d.box(.15,1.4,3.09,...p(side*3, .75,0),steel);
      d.box(.23,.48,3.25,...p(side*3.06,.73,0),rubber);
      d.box(.18,.43,.57,...p(3.1,1.49,1.06),white);
      d.box(.14,.14,.46,...p(3.14,1.29,1.07),orange);
      d.box(.08,.92,.08,...p(-.72,1.26,1.56),steel);
      d.box(.08,.92,.08,...p(1.09,1.26,1.56),steel);
      for(let k=0;k<3;k++) d.box(.69,.07,.11,...p(-1.39,1.81+.12*k,1.55),dark);
      d.box(.14,.3,.46,...p(-3.09,1.73,1.19),P.roofRed);
      d.box(1.98,.18,.55,...p(0,.73,1.74),dark);
      d.box(1.83,.12,.36,...p(0,1.15,1.66),silver);
      d.box(.4,.12,.13,...p(.46,1.95,1.56),dark);
      beam(d,p(2,3.72,1.44),p(2,3.51,1.98),.1,dark);
      d.box(.17,.58,.36,...p(2,3.04,1.98),dark);
      d.box(.08,.47,.29,...p(1.91,3.09,1.98),silver);
      for(let k=0;k<4;k++) d.box(.1,.44,.15,...p(-3.11,1.35,.17+k*.21),gold);
      for(const u of [-2,2]) lacquer.box(1.78,.15,.46,...p(u,1.61,1.54),gold);
    }
    beam(d,[x+2.49,2.67,z-.93],[x+2.21,3.72,z+.55],.065,dark);
    for(let j=0;j<3;j++){
      const u=x-7-j*7;
      wheels(u,z,1.8,1.3,.49);
      b.box(5.6,.42,3,u,.93,z,steel);
      b.box(1.55,.18,.28,u+3.5,1,z,dark);
      d.cyl(.16,.16,.38,u+4, .94,z,gold);
      for(const v of [-1.34,1.34]){
        beam(d,[u+2.72,1.05,z+v*.72],[u+3.91,1.05,z],.12,steel);
        d.box(5.62,.16,.15,u,1.07,z+v,gold);
        for(const k of [-2.4,2.4]) d.box(.32,.18,.18,u+k,1.04,z+v,white);
        for(const k of [-2.58,2.58]) d.box(.13,2.85,.13,u+k,1.3,z+v,silver);
        d.box(5.3,.14,.14,u,2,z+v,silver);
        d.box(5.56,.19,.13,u,3.97,z+v,steel);
        beam(d,[u-2.58,1.34,z+v],[u-1.77,2,z+v],.09,silver);
      }
      for(let k=0;k<3;k++){
        const center=u+1.61*(k-1),h=1.2+(k+j)%2*.5;
        b.bevel(1.48,h,2.3,center,1.35,z,fleet[1+j+k]);
        d.box(.15,h+.05,2.35,center-.25,1.33,z,dark);
        d.box(.47,.18,.14,center,1.35+h,z,steel);
        for(const v of [-1.16,1.16]) d.box(.35,.25,.04,center+.33,1.68,z+v,white);
      }
      high.box(5.55,.19,3,u,4.1,z,blue);
    }
  }
  baggageTrain(-149);
  baggageTrain(19);
  // 按 1.75 米的角色换算机体尺寸，桥面与前舱门共用标高。
  const m=PERSON_HEIGHT/1.75, cx=-27, floor=3.45*m, door=cx+14*m;
  const flights=[],aircraft=[];
  // 两端候机指廊延伸到外侧机位，南侧止于机库前。
  for(const side of [-1,1]){
    const z=side*126;
    b.box(17,14,24,45,0,z,glass);
    for(const y of [0,6,13.8]) b.box(18,.78,24,45,y,z,white);
    for(let k=-10;k<=10;k+=4) d.box(.42,14,.28,36.43,0,z+k,silver);
    for(const x of [37,41,45,49,53]) d.box(.28,14,.42,x,0,side*138,silver);
  }
  const bridgeGlass=new THREE.MeshPhongMaterial({color:0x73b3cb,transparent:true,opacity:.38,depthWrite:false});
  for(let i=0;i<4;i++){
    const z=(i-1.5)*84;
    b.box(107,.03,.45,-43,.14,z,gold);
    for(const side of [-1,1]){
      b.box(91,.04,.32,-22,.115,z+side*39,white);
      d.box(.28,.036,21,10,.12,z+side*28,P.roofRed);
      for(let k=0;k<6;k++) d.box(2,.04,.2,12+k*3,.13,z+side*33,white,side*.72);
    }
    // 伸缩通道、玻璃窗带、支撑轮与接机软篷
    high.box(39,1.47,6,20.5,floor-.54,z+8,white);
    high.box(39,1.08,6,20.5,floor+4.18,z+8,white);
    const glazing=new THREE.Mesh(new THREE.BoxGeometry(39,3.25,6.18),bridgeGlass);
    glazing.position.set(s.x+20.5,s.h+floor+2.555,s.z+z+8);
    scene.add(glazing);
    for(let x=4;x<40;x+=3){
      d.box(.22,4,6.36,x,floor+.6,z+8,steel);
      d.box(.32,.16,6.2,x,floor+5.25,z+8,silver);
    }
    for(const x of [8,31]){
      b.cyl(.82,1.04,floor,x,0,z+8,steel);
      b.box(2,.75,5,x,.72,z+8,dark);
      for(const side of [-1,1]) b.ball(.82,x,.91,z+8+side*2,dark,1,1,.55);
    }
    high.box(6,6,6,door,floor-.6,z+8,silver);
    const bellows=new GeoBuilder();
    for(let k=0;k<6;k++) bellows.box(4.4+k*.14,5.2+k*.15,.25,0,0,-1.38+k*.24,k%2?dark:steel);
    const bridge=bellows.mesh(MAT);
    bridge.position.set(s.x+door,s.h+floor-.38,s.z+z+5.2);
    scene.add(bridge);
    signs.add(4+i,door-3.06,floor+2.7,z+8,5.6,2.7,-Math.PI/2);
    if(i===0||i===2) flights.push(airliner(z,i===0?blue:col(0xb53839),bridge));
  }
  signs.finish();
  for(const [g,label,specular,shininess] of [[lacquer,'烤漆',0x707982,58],[vehicleGlass,'车窗与舷窗',0xb2c8dc,86]]){
    const mesh=g.mesh(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular,shininess}));
    mesh.name='镜湖北机场 · '+label;
    scene.add(mesh);
    batches.push([g,0]);
  }
  finishAirportSurfaces(scene,s,panes,windows,trim,batches);
  const update=time=>flights.forEach((animate,i)=>animate(time+180*i));
  // 动态机体不能写入不再刷新的建筑网格。用机身局部坐标检测，离位后释放机坪。
  update.top=(x,z,r,min,max)=>{
    let top=-Infinity;
    for(const jet of aircraft){
      const p=jet.position,dx=x-p.x,dz=z-p.z;
      if(!jet.visible || Math.abs(dx)>42+r || Math.abs(dz)>42+r || p.y>max || p.y+26<min) continue;
      const c=Math.cos(jet.rotation.y),sn=Math.sin(jet.rotation.y);
      const u=dx*c-dz*sn,v=Math.abs(dx*sn+dz*c);
      const y=p.y+u*Math.sin(jet.rotation.z);
      if(Math.abs(u)<37+r && v<4+r && y+3.3<=max) top=Math.max(top,y+12);
      if(Math.abs(u-3)<5+r && Math.abs(v-11)<2.5+r && y+1.2<=max) top=Math.max(top,y+6.3);
      if(max===Infinity){
        if(v<35+r && Math.abs(u+v*.48)<8+r) top=Math.max(top,y+9.3);
        if(u< -20+r && u> -37-r && v<1+r) top=Math.max(top,y+24);
      }
    }
    return top>=min?top:-Infinity;
  };
  update(0);
  return update;

  function airliner(gate,paint,bridge){
    // 客机使用局部坐标，避免把移动部件烘焙到地面碰撞和静态幕墙倒影中。
    const plane=new THREE.Group(),cx=0,z=0;
    plane.name='镜湖北机场 · '+(paint===blue?'A01':'A03')+' 客机';
    aircraft.push(plane);
    scene.add(plane);
    const b=new GeoBuilder(),d=b,trim=b,high=b,vehicleGlass=new GeoBuilder();
    const signs=streetLettering(plane,{x:0,h:0,z:0},[['JINGHU AIR','#125582'],['JINGHU AIR','#aa3835']],plane.name+' · 涂装');
    const lights=new GeoBuilder();
    // 机身纵向截面 [纵距、中心高度、半径]，平直客舱接上翘尾锥。
    const sections=[[-19,5,.08],[-17,4.95,.65],[-13,4.55,1.48],[-10,4.2,1.92],
      [-8,4.14,2],[14,4.14,2],[15.7,4.08,1.92],[17,3.94,1.65],
      [18,3.71,1.22],[18.7,3.6,.72],[19,3.6,.05]];
    const pt=(x,y,v)=>[cx+x*m,y*m,z+v*m];
    function ring([x,h,r],i){
      const a=Math.PI*i/16;
      return pt(x,h+r*Math.sin(a),r*Math.cos(a));
    }
    for(let j=1;j<sections.length;j++){
      const p=sections[j-1],q=sections[j];
      for(let k=0;k<32;k++){
        const windshield=j===8 && k>=2 && k<14;
        const c=windshield?dark:k>=19&&k<=28?paint:k===18||k===29?gold:white;
        if(windshield && k%2===0) beam(d,ring(p,k),ring(q,k),.1,silver);
        panel(windshield?vehicleGlass:b,ring(p,k),ring(p,k+1),ring(q,k+1),ring(q,k),c);
      }
    }
    // 有厚度的翼面，按两边的前缘、后缘封口。
    function foil(points,t,c){
      const back=points.map(p=>p.map((v,i)=>v+t[i]));
      panel(high,...points,c);
      panel(high,...back,c);
      points.forEach((p,i)=>{
        const n=(i+1)%4;
        panel(high,p,points[n],back[n],back[i],c);
      });
    }
    foil([pt(-9,5.6,-.12),pt(-16.5,4.9,-.12),pt(-18.4,12,-.12),pt(-16,12,-.12)],[0,0,.48],paint);
    for(const side of [-1,1]){
      const p=(x,y,v)=>pt(x,y,v*side);
      beam(high,p(-17,10.4,.14),p(-12.9,6,.14),.63,gold);
      beam(high,p(-17.3,9.5,.15),p(-14.25,6.28,.15),.32,white);
      panel(high,p(-16.7,9.2,.17),p(-16,10.85,.17),p(-14.15,9.42,.17),p(-15.76,9.76,.17),white);
      foil([p(3.8,3.25,1),p(-4.4,3.25,1),p(-9,4.5,17),p(-7.4,4.5,17)],[0,-.62,0],silver);
      foil([p(-7.4,4.5,17),p(-9,4.5,17),p(-9.7,6.6,17.8),p(-9,6.6,17.8)],[0,0,.18*side],paint);
      foil([p(-12,5.1,.3),p(-16.6,5.1,.3),p(-18,5.7,6.8),p(-16.6,5.7,6.8)],[0,-.34,0],white);
      beam(high,p(-3,3.29,2),p(-8.6,4.54,16.9),.13,steel);
      beam(trim,p(3.8,3.19,1),p(-7.4,4.44,17),.22,silver);
      lights.ball(.34,...p(-7.74,4.57,17),side===1?P.roofRed:col(0x2cfa98));
      for(const v of [4,8,12,15]){
        const t=(v-1)/16;
        beam(d,p(-4.4-4.6*t,3.27+1.25*t,v),p(3.8-11.2*t,3.27+1.25*t,v),.067,steel);
      }
      for(const v of [6,10,14]) beam(high,p(-1-v*.27,3+v*.08,v),p(-5-v*.29,3+v*.08,v),.41,steel);
      // 舷窗及舱门
      signs.add(paint===blue?0:1,14,10.04,side*3.76,12,1.53,side===1?0:Math.PI);
      for(let i=-12;i<=19;i++){
        const u=i*.68;
        if(Math.abs(u+7.35)<.76) continue;
        const [wx,wy,wz]=p(u,4.46,1.973);
        for(const [g,r,c,offset] of [[d,.355,silver,0],[vehicleGlass,.276,tint,.047]]){
          g.add(new THREE.CylinderGeometry(r,r,.11,10),c,
            g.xf(wx,wy+offset*.16,wz+side*offset,0,Math.PI/2-side*.16,0,1,1,1.39));
        }
      }
      for(const u of [-7.35,14]){
        high.box(2.26,4.36,.24,...p(u,3.4,1.94),steel);
        high.box(2,4.1,.27,...p(u,3.45,1.97),white);
        d.box(.56,.69,.32,...p(u,4.7,2),dark);
        d.box(.68,.12,.34,...p(u+.2,4.3,2),P.roofRed);
      }
      // 吊架、短舱、进气唇口和风扇
      const pod=(u,r,l,c,back=r)=>b.add(new THREE.CylinderGeometry(r,back,l,32),c,b.xf(...p(u,1.86,5.55),0,0,-Math.PI/2));
      b.box(5,2,1.2,...p(1,2.47,5.55),steel);
      pod(1.84,2.52,5.05,paint,2.29);
      pod(.14,2.29,1.8,paint,1.86);
      pod(-.56,1.71,1.26,steel,1.33);
      pod(-.9,1.21,.14,rubber);
      pod(-1.08,.78,.7,silver,.16);
      pod(3.13,2.23,.19,rubber);
      trim.add(new THREE.TorusGeometry(2.34,.21,8,36),silver,trim.xf(...p(3.55,1.86,5.55),Math.PI/2));
      high.add(new THREE.CylinderGeometry(2.34,2.5,.77,32,1,true),paint,high.xf(...p(3.37,1.86,5.55),0,0,-Math.PI/2));
      high.add(new THREE.CylinderGeometry(2.14,2.13,.75,32,1,true),dark,high.xf(...p(3.37,1.86,5.55),0,0,-Math.PI/2));
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10;
        const fan=(r,t)=>p(3.23,1.86+r*Math.cos(a+t),5.55+r*Math.sin(a+t));
        panel(d,fan(.19,0),fan(.19,.18),fan(1.06,.54),fan(1.06,.31),steel);
        beam(d,fan(.19,0),fan(1.06,.31),.045,silver);
      }
      pod(3.36,.18,.76,silver,.59);
    }
    signs.finish();
    plane.add(b.mesh(MAT),vehicleGlass.mesh(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:78})),
      lights.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false));
    const gearBuilder=new GeoBuilder();
    for(const [x,v,r] of [[13,0,.77],[-2,3.5,1.14],[-2,-3.5,1.14]]){
      const b=gearBuilder,d=b,trim=b;
      const u=cx+x*m,w=z+v*m;
      b.cyl(.29,.41,5,u,.25,w,steel,10);
      beam(b,[u,r+.2,w],[u-2,5,w],.32,silver);
      trim.cyl(.48,.48,.48,u,2.65,w,silver,12);
      d.cyl(.44,.44,.28,u,2.31,w,rubber,12);
      beam(d,[u,r+.2,w],[u+1,2.38,w],.15,dark);
      beam(d,[u+1,2.38,w],[u,3.28,w],.15,dark);
      for(const side of [-1,1]){
        const y=r+.11,f=w+side*.61;
        disc(b,u,y,f,r,.81,rubber,24);
        disc(d,u,y,f+side*.4,r*.59,.09,silver);
        disc(d,u,y,f+side*.45,r*.43,.08,steel);
        disc(d,u,y,f+side*.5,r*.2,.1,silver);
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4;
          disc(d,u+r*.33*Math.cos(a),y+r*.33*Math.sin(a),f+side*.5,.055,.06,silver,6);
        }
      }
    }
    const gear=gearBuilder.mesh(MAT);
    plane.add(gear);
    const travelers=new THREE.Group();
    travelers.position.set(s.x+door,s.h+floor,s.z+gate+8);
    scene.add(travelers);
    // 旅客沿玻璃廊桥行走。
    const people=new GeoBuilder(),limb=new GeoBuilder();
    people.ball(.49,0,2.83,0,col(0xe7b18c));
    people.ball(.51,-.09,3.04,0,dark,1,.81,1);
    people.box(.69,1.29,.93,0,1.09,0,paint);
    people.box(.34,.94,.77,-.43,1.27,0,gold);
    limb.box(.34,1.09,.34,0,-1.09,0,dark);
    limb.box(.51,.21,.36,.07,-1.13,0,white);
    const queue=new THREE.InstancedMesh(people.geometry(),MAT,6);
    const legs=new THREE.InstancedMesh(limb.geometry(),MAT,24);
    queue.frustumCulled=legs.frustumCulled=false;
    travelers.add(queue,legs);
    const joint=new THREE.Object3D();
    function walk(progress,dir){
      let count=0;
      for(let j=0;j<6;j++){
        const position=progress*57-j*3.2;
        if(position<0 || position>41) continue;
        const x=dir>0?position:41-position;
        const swing=.46*Math.sin(position*2.65);
        joint.position.set(x,.08+.07*Math.abs(swing),0);
        joint.rotation.set(0,dir>0?0:Math.PI,0,'YXZ');
        joint.scale.setScalar(1);
        joint.updateMatrix();
        queue.setMatrixAt(count,joint.matrix);
        for(let k=0;k<4;k++){
          const side=k%2?1:-1,arm=k>=2;
          joint.position.set(x,arm?2.32:1.21,side*(arm?.57:.23));
          joint.rotation.z=side*swing*(arm?-1:1);
          joint.scale.setScalar(arm?.81:1);
          joint.updateMatrix();
          legs.setMatrixAt(count*4+k,joint.matrix);
        }
        count++;
      }
      queue.count=count;legs.count=count*4;
      queue.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true;
    }
    return time=>{
      const state=northFlight(time,gate);
      plane.position.set(s.x+state.x,s.h+state.y,s.z+state.z);
      plane.rotation.set(state.bank,state.yaw,state.pitch,'YZX');
      plane.visible=state.visible;
      plane.userData.phase=state.phase;
      gear.scale.y=state.gear;
      gear.position.y=5*(1-state.gear);
      gear.visible=state.gear>.02;
      bridge.scale.z=.08+.92*state.docked;
      travelers.visible=state.passengers!=null;
      if(travelers.visible) walk(state.passengers,state.phase==='下客'?1:-1);
    };
  }
}
