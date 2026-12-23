/* 乡间别墅。面向局部 +Z，标准开间 11 米，进深 10 米。 */
'use strict';

const VILLA_NAMES=['白石露台','山墙木作','陶瓦拱廊','青瓦雅居','松木山舍','法式阁楼','红砖庭院','海蓝双山墙'];

function villaGeometry(style,city=false) {
  const g=new GeoBuilder();
  const wall=col([0xeeeae0,0xffe7bb,0xffe2ad,0xf8f4ea,0xbb7950,0xe8d4ba,0xad5541,0xcee1e4][style]);
  const roof=col([0x435159,0x784235,0xc8542b,0x37434a,0x324b4a,0x3a4a60,0x53555a,0x356482][style]);
  const trim=col([0x493d35,0x593523,0xf8edcc,0x673426,0x643a24,0xfff1cf,0x433630,0xfffdf2][style]);
  const white=col(0xfff5dc),stone=col(0xb9ad99),wood=col(0x995131),ink=col(0x283337);
  const pane=col(0x39647a),sky=col(0x7fadc0),leaf=col(0x42783c),brass=col(0xf4c367);
  const flower=col([0xf7b052,0xee535d,0xcf4793,0xffb0b1,0xf94444,0xc687dc,0xf7ce44,0xf06d8c][style]);
  const sides=[-1,1],box=(...args)=>g.box(...args);
  const line=(a,b,w,color)=>beam(g,a,b,w,color);
  const modern=style===0, chalet=style===4;
  const front=[2.4,5,3.7,4.1,5,5,3.3,5][style];
  const railing=modern||style===6?ink:trim;

  function windowBay(x,y,z,w,h,columns,shutters=false) {
    box(w+.28,h+.29,.18,x,y-.14,z+.04,trim);
    box(w,h,.12,x,y,z+.135,pane);
    box(w-.04,h*.29,.026,x,y+h*.7,z+.21,sky);
    for(let i=1;i<columns;i++) box(.075,h,.08,x-w/2+i*w/columns,y,z+.235,trim);
    box(w,.082,.08,x,y+h*.68,z+.234,trim);
    box(w+.43,.125,.43,x,y-.18,z+.14,white);
    if(shutters) for(const side of sides) {
      const u=x+side*(w/2+.43);
      box(.46,h+.1,.12,u,y-.04,z+.1,roof);
      for(let j=1;j<6;j++) box(.44,.055,.09,u,y+h*j/6,z+.17,trim);
    }
  }
  function planter(x,y,z,w) {
    box(w,.34,.45,x,y,z,wood);
    box(w+.08,.08,.53,x,y+.28,z,trim);
    box(w*.94,.21,.4,x,y+.35,z,leaf);
    for(let j=0;j<7;j++) g.ball(.13,x+(j-3)*w*.13,y+.59+.055*Math.cos(j*4),z+.08,j%3?flower:white,1,.84,1,0);
  }
  function hip(x,y,z,w,d,rise,ridge,tint=roof) {
    g.add(frustumGeo(w,d,ridge,.28,rise),tint,g.xf(x,y,z));
    box(w,.17,d,x,y-.15,z,trim);
    box(ridge+.42,.24,.43,x,y+rise-.04,z,tint);
    for(const side of sides) for(const end of sides)
      line([x+side*w/2,y,z+end*d/2],[x+side*ridge/2,y+rise,z+end*.14],.16,tint);
  }
  function gable(x,y,z,w,d,rise,fill,overhang=.55) {
    g.gable(w,rise,d,x,y,z,fill);
    const a=Math.atan2(rise,w/2),run=w/2+overhang;
    for(const side of sides) {
      g.add(new THREE.BoxGeometry(run/Math.cos(a),.27,d+1.12),roof,
        g.xf(x+side*run*.5,y+rise-run*Math.tan(a)*.5,z,0,0,-side*a));
      for(const end of sides) {
        const v=z+end*(d/2+.56);
        line([x,y+rise,v],[x+side*run,y+rise-run*Math.tan(a),v],.22,trim);
      }
    }
    box(.4,.22,d+1.3,x,y+rise,z,roof);
  }
  function chimney(x,z,base,top) {
    box(.93,top-base,.88,x,base,z,style===6?wall:stone);
    box(1.15,.21,1.09,x,top,z,trim);
    for(const side of sides) g.cyl(.16,.18,.4,x+side*.25,top+.21,z,ink,8);
  }
  function rail(x,y,z,w,d) {
    box(w,.12,.13,x,y+1,z,railing);
    const n=Math.ceil(w/(modern?1.48:.46));
    for(let j=0;j<=n;j++) box(.09,1,.09,x+w*(j/n-.5),y,z,railing);
    for(const side of sides) {
      const u=x+side*w/2;
      box(.13,.12,d,u,y+1,z-d/2,railing);
      for(let j=.5;j<d;j+=.5) box(.09,1,.09,u,y,z-j,railing);
    }
    if(modern) for(let j=1;j<=3;j++) box(w,.045,.055,x,y+j*.25,z,ink);
  }

  // 首层门厅和两翼落地窗，二层沿不同的退台线布置。
  box(11,4,10,0,0,0,wall);
  box(11,4,5+front,0,4,(front-5)/2,wall);
  box(11.18,.31,10.18,0,0,0,stone);
  box(11.22,.2,10.18,0,3.78,0,trim);
  const doorScale=city?4.5/(3.14*1.75):1;
  box(2.4,3.39*doorScale,.3,0,0,5.07,trim);
  box(1.99,3.14*doorScale,.16,0,0,5.23,wood);
  for(const side of sides) {
    box(.69,1.23*doorScale,.08,side*.47,1.6*doorScale,5.34,pane);
    box(.67,.8*doorScale,.09,side*.47,.37*doorScale,5.34,trim);
    box(.085,.49*doorScale,.1,side*.13,1.24*doorScale,5.36,brass);
    box(.23,.61,.19,side*1.39,2.04,5.23,ink);
    box(.16,.41,.12,side*1.39,2.14,5.35,brass);
    windowBay(side*3.44,.78,5,modern?3.23:2.39,2.45,3);
    if(style!==2) planter(side*3.44,.08,5.43,2.28);
  }
  for(const u of [-3.47,0,3.47]) {
    windowBay(u,u===0?4.29:4.82,front,modern?3.05:1.94,u===0?2.96:2.29,2,style===5||style===7);
    if(style===3) {
      for(const dx of [-.53,.53]) box(.055,2.3,.07,u+dx,4.82,front+.24,trim);
      for(let i=0;i<3;i++) box(2,.06,.08,u,6.59+i*.18,front+.24,trim);
    }
  }
  // 侧墙及背立面同样有窗套、分格玻璃和突出窗台。
  for(let i=1;i<=3;i++) {
    g.at(0,0,0,i*Math.PI/2);
    for(const level of [0,1]) {
      const span=level?front+5:10;
      for(const u of (i===2?[-3.52,0,3.52]:[-1,1])) {
        const x=i===2?u:u*span*.24+(i===1?1:-1)*(10-span)/2;
        windowBay(x,level*4+1.01,i===2?5:5.5,modern?2.7:1.78,1.94,2);
      }
    }
  }
  g.at(0,0,0);
  const full=[0,2,3,4,6,7].includes(style),width=full?11.3:5.25;
  const depth=6.72-front;
  box(width,.24,depth+.06,0,3.8,6.72-depth/2,white);
  const columns=full?[-5.06,-1.84,1.84,5.06]:[-2.18,2.18];
  for(const x of columns) {
    const classic=style===2||style===5;
    box(.52,.45,.52,x,0,6.23,stone);
    if(classic) g.cyl(.17,.22,3.17,x,.43,6.23,white,12);
    else box(.24,3.23,.24,x,.42,6.23,trim);
    box(.47,.27,.47,x,3.54,6.23,classic?white:trim);
  }
  rail(0,4.04,6.52,width-.36,6.52-front);
  if(style!==0 && style!==2) for(const side of sides) planter(side*(width/2-1.08),4.09,6.56,1.64);

  if(modern) {
    // 悬挑白框、木格栅和露台花架。
    box(12,.46,8.63,0,7.94,-.96,white);
    box(11.74,.14,8.41,0,8.4,-.96,ink);
    for(const x of [-5.34,-1.6]) box(.23,3.85,.23,x,4.04,6.21,ink);
    box(4.24,.24,.24,-3.47,7.75,6.2,ink);
    for(let j=0;j<10;j++) box(.15,.19,3.98,-5.42+j*.434,7.96,4.58,wood);
    for(let j=0;j<6;j++) box(.14,3.92,.52,1.18+j*.2,4,2.64,wood);
    box(2,1.02,2.8,2.62,8.54,-2,white);
    for(let i=0;i<4;i++) box(1.89,.064,.13,2.62,8.69+i*.2,-.6,ink);
    planter(3.45,4.04,5.85,2.95);
    for(const x of [2.45,3.35,4.39]) g.cone(.39,1.13,x,4.58,5.85,leaf,8);
  } else if(style===1) {
    hip(0,8,0,12,11.2,3.39,6);
    gable(-2.49,8,3.42,5.62,4.16,4.33,wall);
    for(const side of sides) {
      line([-2.49,8.02,5.55],[-2.49+side*1.72,9.61,5.55],.18,trim);
      for(const x of [1.43,5.24]) box(.19,7.7,.2,x*side,.3,5.08,trim);
    }
    box(.2,4.17,.19,-2.49,8,5.54,trim);
    box(5.6,.22,.22,-2.49,8,5.53,trim);
    chimney(3.63,-1.58,8,11.84);
  } else if(style===2) {
    hip(0,8,-.65,12.2,10,2.41,6.54);
    for(let i=0;i<3;i++) {
      const x=(columns[i]+columns[i+1])/2,r=(columns[i+1]-columns[i])*.5-.19;
      arcade(g,x,2.51,6.23,r,.96,.34,wall,white);
    }
    box(3.38,2.83,3.66,2.98,8,1.34,wall);
    windowBay(2.98,9.13,3.17,1.6,1.17,2);
    hip(2.98,10.83,1.34,4.22,4.6,1.46,.33);
    for(const side of sides) g.cyl(.21,.21,3.78,side*5.06,4.04,6.23,white,10);
    hip(0,7.84,5.29,11.9,3.61,.97,8);
  } else if(style===3) {
    hip(0,8,-.42,12.78,11.04,2.52,8.74);
    hip(0,7.86,5.54,12.29,3.07,.83,9.8);
    for(const side of sides) {
      line([side*4.25,10.58,-.42],[side*5.17,10.94,-.42],.27,roof);
      for(const x of [1.84,5.06]) box(.24,3.94,.26,side*x,4.02,6.23,trim);
      g.ball(.32,side*1.84,3.13,6.31,col(0xc53620),1,1.37,1,1);
    }
    for(let i=-12;i<=12;i++) line([i*.48,8.05,5.08],[i*.34,10.56,-.42],.085,ink);
  } else if(chalet) {
    gable(0,8,.57,11.7,11.9,3.98,wall);
    box(11.72,.24,11.9,0,7.82,.57,trim);
    for(let j=0;j<9;j++) box(10.45-j*1.16,.075,.12,0,8.2+j*.4,6.55,trim);
    windowBay(0,8.59,6.58,1.31,1.46,2);
    for(const side of sides) {
      box(.27,4.69,.27,side*4.95,4,6.28,trim);
      line([side*4.95,7.21,6.3],[side*3.46,9.34,6.3],.22,trim);
    }
    chimney(-3.11,-2.16,8,11.69);
  } else if(style===5) {
    g.add(frustumGeo(12,11,9.1,8.1,2.92),roof,g.xf(0,8,0));
    box(12.21,.32,11.17,0,7.82,0,white);
    hip(0,10.92,0,9.32,8.29,.84,5.3);
    for(const x of [-3.36,0,3.36]) {
      box(1.72,1.93,1.62,x,8.16,4.73,wall);
      windowBay(x,8.44,5.54,1.06,1.29,2);
      gable(x,10.09,4.73,1.88,1.7,.8,white);
    }
    for(const side of sides) chimney(side*4.24,-2.32,8,11.46);
  } else if(style===6) {
    hip(0,8,-.82,12.96,10.48,1.83,6.2);
    box(1.72,10.83,1.32,4.87,0,.05,wall);
    box(1.87,.32,1.49,4.87,10.83,.05,ink);
    for(let j=0;j<5;j++) box(1.8,.1,1.4,4.87,9.42+j*.26,.05,stone);
    for(const side of sides) for(let j=0;j<16;j++)
      box(j%2?.62:.41,.14,.14,side*5.24,1.1+j*.41,j<7?5.04:3.34,stone);
    for(const side of sides) box(.52,3.93,.5,side*5.02,4.04,6.17,wall);
    box(11.97,.3,3.65,0,7.94,4.94,ink);
    for(let j=0;j<4;j++) box(11.3,.12,10.36,0,.39+j*.15,0,stone);
  } else {
    gable(0,8,-1.78,11.36,6.62,2.74,wall);
    for(const side of sides) {
      const x=side*2.78;
      gable(x,8,2.86,5.56,4.93,2.87,wall,0);
      g.add(new THREE.CylinderGeometry(.47,.47,.12,16),white,g.xf(x,9.11,5.36,0,Math.PI/2));
      g.add(new THREE.CylinderGeometry(.34,.34,.13,16),pane,g.xf(x,9.11,5.41,0,Math.PI/2));
    }
    for(let j=0;j<7;j++) box(11.08,.064,10.09,0,.51+j*.46,0,white);
  }
  // 层高由实例变换调整，屋脊与烟囱仅跟随屋檐抬升。
  if(city) for(let i=1;i<g.p.length;i+=3) if(g.p[i]>8) g.p[i]=8+(g.p[i]-8)/1.75;
  return g.geometry();
}

// 在各区域共用实例批次，按实际坡面放置台基、踏步、庭灯及临路绿篱。
function placeVilla(b,x,z,a,w,depth,style,yard=0,city=false) {
  const sy=city?1.75:1,key=city?style+VILLA_NAMES.length:style;
  const c=Math.cos(a),s=Math.sin(a);
  const ground=(u,v)=>getHeight(x+c*u+s*v,z+c*v-s*u);
  const porch=depth*.67,door=depth/2;
  let low=Infinity,high=-Infinity;
  for(const u of [-w/2-.31,0,w/2+.31]) for(const v of [-door-.3,0,door,porch]) {
    const h=ground(u,v);
    low=Math.min(low,h);
    high=Math.max(high,h);
  }
  const y=high+.12,bottom=low-.51;
  if(city && b.cityKit){
    const f=b.cityKit.facade(x,y,z,a);
    for(const side of [-1,1]){
      const u=side*w*.315;
      f.box(w*.28,.14,.82,u,5.88,door+.42,col(0x384c54));
      for(const k of [-1,1]) f.box(.09,.47,.49,u+k*w*.105,5.43,door+.28,P.woodD);
      f.box(.42,1.23,.28,side*1.68,2.02,door+.18,P.woodD);
      f.box(.3,.84,.21,side*1.68,2.22,door+.4,P.lamp);
    }
  }
  b.villas??=new Map();
  if(!b.villas.has(key)) {
    const geo=villaGeometry(style,city);
    geo.computeBoundingBox();
    b.villas.set(key,{geo,items:[]});
  }
  const {geo,items}=b.villas.get(key);
  const matrix=new THREE.Matrix4().makeRotationY(a);
  matrix.scale(new THREE.Vector3(w/11,sy,depth/10)).setPosition(x,y,z);
  items.push(matrix);
  const base=b.at(x,bottom,z,a),pad=y-bottom;
  base.box(w+.62,pad,depth+.6,0,0,0,P.stoneD);
  base.box(w+.51,pad-.05,porch-door+.2,0,0,(door+porch)/2,P.stoneD);
  base.box(w+.6,.14,porch-door+.34,0,pad-.14,(door+porch)/2,P.stoneL);
  const hit=b.collision.at(x,y,z,a);
  hit.box(w,8*sy,depth,0,0,0,P.stoneD);
  const posts=style===1||style===5?[2.18]:[1.84,5.06];
  for(const side of [-1,1]) for(const u of posts)
    hit.box(.36,3.8*sy,.36,side*u*w/11,0,depth*.623,P.stoneD);
  const air=b.flight.at(x,y,z,a);
  air.box(w+.72,(geo.boundingBox.max.y-8)*sy,depth+.8,0,8*sy,0,P.stoneD);
  air.box(w,.32*sy,porch-door,0,3.8*sy,(door+porch)/2,P.stoneD);
  const glow=GLOW.at(x,y,z,a);
  for(const side of [-1,1]) glow.box(.16*w/11,.4*sy,.12,side*1.39*w/11,2.14*sy,.536*depth,P.white);
  if(style%3!==1) glow.box(w*.21,2.33*sy,.045,-3.44*w/11,.83*sy,depth*.521,P.white);
  for(let j=0;j<12;j++) {
    const v=porch+.34+j*.44,top=y-.16-j*.29,h=ground(0,v);
    if(top<h-.08) break;
    const foot=Math.min(ground(-1.7,v),ground(1.7,v),h)-.38;
    base.box(city?4.2:3.45,top-foot,.48,0,foot-bottom,v,P.stoneL);
  }
  if(!yard) return;
  const d=b.detail(),wall=col(0xe1d4ba),hedge=col(style%2?0x457148:0x66823a);
  for(const side of [-1,1]) {
    const v=Math.min(yard-6.6,porch+3.2);
    if(v<porch+1) continue;
    const u=side*2.31,h=ground(u,v)-bottom;
    base.box(.52,1.51,.52,u,h-.29,v,wall);
    d.box(.66,.14,.66,u,h+1.2,v,P.stoneD);
    d.box(.33,.45,.33,u,h+1.34,v,P.lamp);
    d.box(.47,.09,.47,u,h+1.79,v,P.woodD);
    glow.box(.34,.46,.34,u,h+1.34-pad,v,P.white);
    const span=w/2-2.55;
    for(let i=0;i<4;i++) {
      const q=side*(2.55+(i+.5)*span/4),step=ground(q,v)-bottom;
      base.box(span/4+.02,.94,.37,q,step-.39,v,wall);
      d.box(span/4+.05,.49,.64,q,step+.51,v,hedge);
      d.ball(.17,q,step+1.01,v,col(i%2?0xffbc43:0xe55056),1.4,.87,1,0);
    }
  }
}

function addVillas(b,scene) {
  for(const [style,{items,geo}] of b.villas) {
    const mesh=new THREE.InstancedMesh(geo,style>=VILLA_NAMES.length?metroPanes('villa'):MAT,items.length);
    const bounds=new THREE.Box3(),p=new THREE.Vector3();
    items.forEach((m,i)=>{mesh.setMatrixAt(i,m);bounds.expandByPoint(p.setFromMatrixPosition(m));});
    geo.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
    geo.boundingSphere.radius+=26;
    mesh.castShadow=mesh.receiveShadow=mesh.frustumCulled=true;
    mesh.name='乡间别墅 · '+VILLA_NAMES[style%VILLA_NAMES.length];
    scene.add(mesh);
  }
}
