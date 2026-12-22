/* 中式园林东北院。模型以坛心为原点，题匾朝南（+Z），一单位为一米。 */
'use strict';

function buildQiniandian(b,s,scene) {
  const stone=col(0xd9d4c5), trim=col(0xaca699), red=col(0xa62b24), tile=col(0x184d88);
  const distant=new GeoBuilder(), c=b.collision;
  b.at(s.x,s.h,s.z);
  // 三层圜坛各高 2.1 米。圆台与八向石阶使用独立的行走面，不把瓦垄和雕花送入碰撞网格。
  for(let k=0;k<3;k++) {
    const r=45-6*k, y=2.1*k;
    b.decks.push({x:s.x,z:s.z,y:s.h+y+2.1,radius:r,range:r});
    distant.cyl(r,r,2.1,0,y,0,stone,64);
    distant.cyl(r+.1,r+.1,.17,0,y+1.93,0,trim,64);
    b.flight.at(s.x,s.h,s.z).cyl(r,r,2.1,0,y,0,stone,48);
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      const width=j%4===0 ? 8.2 : 5.6;
      b.at(s.x,s.h,s.z,a);
      b.deck(4.86,width,0,y+1.05,r+2.2,Math.PI/2,2.1/4.8);
      c.at(s.x,s.h,s.z,a);
      for(const side of [-1,1]) {
        const x=side*(width/2+.15);
        c.box(.38,3.1,4.75,x,y,r+2.2,stone);
      }
      // 护栏按分段圆弧围合，留出御路和侧阶的开口。
      const arc=Math.PI/32;
      for(let i=1;i<8;i++) {
        if(i===1 && j%4===0 || i===7 && (j+1)%4===0) continue;
        c.at(s.x,s.h,s.z,a+i*arc).box(r*arc+.08,3.56,.46,0,y,r-.36,stone);
      }
    }
  }
  // 殿前还有四级踏步。按实际格扇、门洞、柱列和迎门屏风挡行人。
  b.decks.push({x:s.x,z:s.z,y:s.h+7.03,radius:13.32,range:13.32});
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2;
    b.at(s.x,s.h,s.z,a).deck(1.56,5.15,0,6.665,13.95,Math.PI/2,.73/1.5);
    c.at(s.x,s.h,s.z,a+Math.PI/4).cyl(.64,.64,19,0,7,4.22,red,10);
  }
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    c.at(s.x,s.h,s.z,a+Math.PI/12);
    c.cyl(.39,.39,COURT_FLOOR+.03,0,7,12.03,red,10);
    c.cyl(.41,.41,13.35,0,7,8.32,red,10);
    c.at(s.x,s.h,s.z,a);
    if(i) c.box(5.88,6.25,.52,0,7,10.97,red);
    else for(const side of [-1,1]) c.box(1.6,6.25,.52,side*2.14,7,10.97,red);
  }
  c.at(s.x,s.h,s.z).box(11,6.2,.18,0,6.9,5,red);
  distant.cyl(14.76,14.76,8.6,0,6.3,0,red,48);
  for(const [y,r,top,h] of [[14.8,16.43,12.7,3.8],[20.35,14.14,10.2,4.04],[26.12,11.58,.8,9.24]]) {
    for(const g of [distant,b.flight.at(s.x,s.h,s.z)]) {
      g.cyl(r,r-.6,1.1,0,y-1.1,0,col(0x235a5a),40);
      g.cyl(top,r,h,0,y,0,tile,40);
      if(top>1) g.cyl(top,top,1.85,0,y+h,0,red,40);
    }
  }
  distant.ball(.96,0,36.44,0,P.gold,1,1.85,1,1);
  b.flight.at(s.x,s.h,s.z).cyl(.6,1,2.8,0,35.36,0,P.gold,10);

  // 坛外青石环道和两列柏树，正南留出完整的登坛视线。
  b.at(s.x,s.h,s.z);
  const d=b.detail();
  d.cyl(55,55,.16,0,-.12,0,trim,112);
  d.cyl(54.46,54.46,.17,0,-.12,0,col(0xc8c3b6),112);
  for(const side of [-1,1]) {
    for(const z of [57,66,75]) b.plant('cypress',s.x+side*12,s.h,s.z+z,1.06,z);
    for(let i=0;i<12;i++) {
      const a=(i+.5)*Math.PI/12;
      if(i===0 || i%3===0) continue;
      b.plant('cypress',s.x+side*64*Math.sin(a),s.h,s.z+64*Math.cos(a),1.04+.12*Math.sin(i),a);
    }
    for(const z of [56,69]) {
      const x=side*7;
      b.box(1.1,.46,1.1,x,0,z,trim);
      b.cyl(.22,.33,1.82,x,.46,z,stone,8);
      b.box(1.04,.17,1.04,x,2.28,z,trim);
      b.glowBox(.68,.8,.68,x,2.45,z,col(0xffbb58));
      b.cyl(.18,.96,.55,x,3.25,z,tile,4,Math.PI/4);
      b.ball(.15,x,3.84,z,P.gold);
    }
  }

  // 远景保留低面数轮廓，首次进入近景才构建细部，后续往返复用同一个对象。
  const silhouette=distant.mesh(MAT);
  silhouette.position.set(s.x,s.h,s.z);
  scene.add(silhouette);
  let model;
  function update(position) {
    const near=position.distanceToSquared(silhouette.position)<670*670;
    if(near && !model) {
      model=qinianDetails();
      model.position.copy(silhouette.position);
      scene.add(model);
    }
    if(model) model.visible=near;
    silhouette.visible=!near;
  }
  return {update};
}

// 沿用原建筑的米制剖面。旋转体共用坛心，重复的木构、栏杆和瓦垄按圆周实例化。
function qinianDetails() {
  const root=new THREE.Group();
  root.name='祈年殿';
  const [navy,green,light,azure,jade,gold,wine,red,pale,white,shadow,grey,blue,tile,edge]=
    [0x112c57,0x15817a,0xffd273,0x2056a0,0x38b09c,0xffb83c,0x721813,0xb72b1d,
     0xc3bfb6,0xd7d3c8,0x20151a,0xbdb9ae,0x123666,0x1d427d,0x276fb1].map(col);
  const tau=Math.PI*2, block=new THREE.BoxGeometry(1,1,1);
  // 构件中心用距坛心的半径、高度和沿切线的偏移定位。
  function box(g,r,y,w,d,h,color,x=0,tilt=0,roll=0) {
    g.add(block,color,g.xf(x,y,r,0,-tilt,roll,w,h,d));
  }
  function profile(g,rows,color,n=144,offset=0,caps=true) {
    const path=rows.map(([y,r])=>new THREE.Vector2(r,y));
    if(caps) {
      path.unshift(new THREE.Vector2(0,rows[0][0]));
      path.push(new THREE.Vector2(0,rows[rows.length-1][0]));
    }
    smoothPart(g,new THREE.LatheGeometry(path,n),color,offset);
  }
  const finish=(metalness,roughness)=>new THREE.MeshStandardMaterial({
    vertexColors:true,metalness,roughness,side:THREE.DoubleSide
  });
  const glaze=finish(.11,.27),enamel=finish(.077,.32),gilt=finish(.3575,.26),lacquer=finish(0,.38);
  // GeoBuilder 按三角形合批。旋转曲面保留母线法线，砖石和梁枋继续使用硬边。
  const curved=new Map();
  function smoothPart(g,part,color,offset) {
    const start=g.p.length,triangles=part.toNonIndexed();
    g.add(triangles,color,g.xf(0,0,offset));
    if(!curved.has(g)) curved.set(g,[]);
    curved.get(g).push([start,triangles.attributes.normal.array]);
  }
  function geometry(g) {
    const geo=g.geometry();
    for(const [offset,normals] of curved.get(g)||[]) geo.attributes.normal.array.set(normals,offset);
    curved.delete(g);
    return geo;
  }
  function add(g,name,material=MAT) {
    const mesh=new THREE.Mesh(geometry(g),material);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name=name;
    root.add(mesh);
  }
  function repeat(g,name,count,phase=0,material=MAT) {
    const geo=geometry(g),mesh=new THREE.InstancedMesh(geo,material,count);
    const matrix=new THREE.Matrix4();
    for(let i=0;i<count;i++) mesh.setMatrixAt(i,matrix.makeRotationY((i+phase)*tau/count));
    // 本项目使用的 Three 版本按源几何体裁剪。包围球要覆盖整圈实例。
    geo.computeBoundingSphere();
    const sphere=geo.boundingSphere;
    sphere.radius+=Math.hypot(sphere.center.x,sphere.center.z);
    sphere.center.x=sphere.center.z=0;
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }

  function post(g,r,y,x=0) {
    box(g,r,y+.57,.29,.29,1.14,white,x);
    const rows=[[1.08,.19],[1.17,.209],[1.24,.145],[1.39,.18],[1.53,.108],[1.56,.03]];
    const head=new THREE.LatheGeometry(rows.map(([h,w])=>new THREE.Vector2(w,h)),10);
    g.add(head,white,g.xf(x,y,r));
  }
  for(let level=0;level<3;level++) {
    const R=45-6*level,y=level*2.1,top=y+2.1,base=new GeoBuilder();
    profile(base,[[y-.035,R+.11],[y+.15,R+.11],[y+.28,R-.1],[y+1.76,R-.1],
      [y+1.9,R+.085],[top,R+.085]],pale,240);
    base.cyl(R+.12,R+.12,.091,0,top-.085,0,white,240);
    add(base,'坛座 '+(level+1));
    const rail=new GeoBuilder();
    // 南北御路各有一块斜雕石，东西和斜向六道石阶较窄。半圈重复一次。
    const width=i=>i%4===0?8.2:5.6;
    for(let i=0;i<4;i++) {
      const angle=i*tau/8,w=width(i);
      rail.at(0,0,0,angle);
      for(let j=0;j<12;j++) rail.box(w,(j+1)*.175,.412,0,y,R+4.4-j*.4,white);
      for(const side of [-1,1]) {
        const x=side*(w/2+.16);
        box(rail,R+2.19,y+1.18,.41,5.31,.35,pale,x,-.412);
        for(let j=0;j<5;j++) post(rail,R+4.5-j*1.21,y+.13+j*.525,x);
        box(rail,R+2.07,y+2.23,.23,5.43,.22,white,x,-.412);
        box(rail,R+2.07,y+1.74,.118,5.34,.69,pale,x,-.412);
      }
      if(i===0) {
        box(rail,R+2.19,y+1.2,1.82,5.31,.23,grey,0,-.412);
        for(const side of [-1,1]) box(rail,R+2.19,y+1.31,.115,5.32,.13,white,side*.89,-.412);
        for(let j=0;j<20;j++) box(rail,R+4.36-j*.23,y+.4+j*.1,.48,.19,.07,white,
          .38*Math.sin(j*.67),-.412,.32*Math.sin(j*.91));
      }
      const start=angle+(w/2+.23)/R,end=angle+tau/8-(width(i+1)/2+.23)/R;
      const n=Math.round((end-start)*R/2.18),da=(end-start)/n,span=2*(R-.36)*Math.sin(da/2);
      for(let j=0;j<n;j++) {
        rail.at(0,0,0,start+(j+.5)*da);
        for(const [h,d,t,m] of [[.16,.25,.23,white],[.535,.14,.54,pale],[.876,.23,.13,white],[1.07,.215,.14,white]])
          box(rail,R-.36,top+h,span,d,t,m);
        for(const k of [-1,0,1]) box(rail,R-.27,top+.535,.34,.065,.34,white,k*span*.265,0,tau/8);
        if(j) post(rail.at(0,0,0,start+j*da),R-.36,top);
      }
    }
    repeat(rail,'石栏与御路 '+(level+1),2);
  }

  const floor=new GeoBuilder();
  profile(floor,[[6.3,13.56],[6.57,13.56],[6.68,13.27],[6.92,13.27],[7.03,12.98]],white,128);
  for(let i=0;i<4;i++) {
    floor.at(0,0,0,i*tau/4);
    for(let j=0;j<4;j++) floor.box(5.29,.182*(j+1),.402,0,6.3,14.44-.39*j,pale);
    for(const side of [-1,1]) box(floor,13.94,6.78,.257,1.85,.215,white,side*2.73,-.427);
  }
  add(floor,'殿基与踏跺');
  for(const [name,n,r,h,w] of [['龙井柱',4,4.22,26.23,.59],['金柱',12,8.32,20.35,.395],['檐柱',12,12.03,7.03+COURT_FLOOR,.365]]) {
    const g=new GeoBuilder();
    profile(g,[[7,w*1.46],[7.16,w*1.46],[7.3,w*1.19],[7.39,w]],pale,24,r);
    g.cyl(w*.91,w,h-7.31,0,7.31,r,red,28);
    for(const y of [7.43,h-.44,h-.22]) g.cyl(w*1.017,w*1.017,.045,0,y,r,gold,24);
    if(name==='檐柱') for(const y of [12.18,12.36,12.49]) g.cyl(.383,.383,.062,0,y,r,gold,20);
    repeat(g,name,n,.5,lacquer);
  }
  // 十二开间，每间八扇，正面中央四扇留作入口。
  const doors=new GeoBuilder(),r=11.07,w=2*r*Math.tan(tau/24),dw=w/8;
  for(let i=0;i<12;i++) {
    doors.at(0,0,0,i*tau/12);
    if(i) box(doors,r-.22,10.11,w,.28,6.22,wine);
    else {
      box(doors,r-.04,12.56,3.12,.33,.74,red);
      box(doors,r+.145,12.56,2.94,.055,.5,navy);
      box(doors,r+.185,12.31,2.96,.046,.052,gold);
      for(const side of [-1,1]) {
        box(doors,r,9.73,.173,.48,5.42,wine,side*1.45);
        box(doors,r+.248,9.73,.04,.06,5.37,gold,side*1.45);
      }
      box(doors,r,7.15,2.84,.48,.25,red);
      box(doors,5,10,11,.17,6.2,shadow);
    }
    for(let j=0;j<8;j++) {
      const x=(j-3.5)*dw;
      if(!i && j>=2 && j<=5) {
        box(doors,r+.17,12.56,.22,.089,.22,light,x,0,tau/8);
        continue;
      }
      box(doors,r,10.04,dw-.043,.23,5.99,red,x);
      box(doors,r+.123,10.91,dw-.165,.035,3.27,shadow,x);
      for(let k=0;k<4;k++) box(doors,r+.152,10.91,.034,.04,3.27,wine,x+(k-1.5)*.132);
      for(let k=0;k<14;k++) box(doors,r+.154,9.36+k*.238,dw-.16,.04,.034,red,x);
      for(const side of [-1,1]) box(doors,r+.153,8.225,.59,.04,.066,light,x,0,side*.78);
      for(const y of [7.46,8.99,12.69]) box(doors,r+.137,y,dw-.05,.068,.112,wine,x);
      box(doors,r+.158,8.22,.28,.087,.28,gold,x,0,tau/8);
    }
    box(doors,r,13.02,w,.56,.38,red);
  }
  add(doors,'朱漆格扇',lacquer);

  function eaves(R,y,patterns,brackets,label) {
    const band=new GeoBuilder(),motif=new GeoBuilder(),arm=new GeoBuilder(),rafter=new GeoBuilder();
    const r=R-2.46,base=y-2.56,H=1.42,span=tau*r/patterns;
    band.cyl(r,r,H,0,base,0,navy,144);
    for(const [dy,h,d,m] of [[0,.11,.14,green],[.12,.05,.08,light],[.23,.09,.14,azure],
      [.78,.06,.17,jade],[.9,.1,.19,green],[.97,.027,.23,light]])
      band.cyl(r+d,r+d,h,0,base+H*dy,0,m,144);
    band.cyl(r+.52,r+.52,1.13,0,y-1.24,0,wine,144);
    add(band,'彩枋 '+label);
    box(motif,r+.05,base+H*.51,span*.87,.135,H*.44,azure);
    for(const side of [-1,1]) {
      box(motif,r+.14,base+H*.51,span*.19,.078,.062,light,side*span*.27,0,side*.38);
      box(motif,r+.127,base+H*.51,span*.154,.066,.143,jade,side*span*.382,0,-side*.78);
    }
    for(const [size,d,m] of [[.36,.14,gold],[.275,.16,navy],[.164,.18,light]])
      box(motif,r+d,base+H*.52,size,.069,size,m,0,0,tau/8);
    repeat(motif,'和玺彩画 '+label,patterns);
    for(let j=0;j<3;j++) {
      const u=R-2.23+j*.48,h=y+j*.356;
      box(arm,u,h-1.36,.49+j*.15,.95,.23,j===1?azure:green);
      for(const side of [-1,1]) {
        box(arm,u,h-1.16,.48,.37,.138,j===1?jade:azure,side*(.24+.085*j),0,side*.55);
        box(arm,u+.2,h-1.05,.22,.29,.184,j===1?light:red,side*(.42+.065*j));
      }
    }
    box(arm,R-1.46,y-.69,.26,2.4,.29,navy,0,-.26);
    repeat(arm,'斗拱 '+label,brackets);
    box(rafter,R-.93,y-.363,.148,1.77,.149,red,0,-.134);
    box(rafter,R-.044,y-.48,.125,.052,.129,light);
    repeat(rafter,'金头檐椽 '+label,brackets*4);
  }
  function roof(R,y,end,neck,count,label) {
    const shell=new GeoBuilder(),rib=new GeoBuilder();
    const curve=t=>y+(end-y)*(.38*t+.62*Math.pow(t,2.28)),radius=t=>lerp(R,neck,t);
    const rows=[[y-.47,R-.16],[y-.18,R],[y,R]];
    for(let j=1;j<=28;j++) rows.push([curve(j/28),radius(j/28)]);
    profile(shell,rows,blue,192);
    shell.cyl(R+.006,R+.006,.089,0,y-.38,0,green,192);
    shell.cyl(R+.018,R+.018,.036,0,y-.22,0,light,192);
    const seams=Math.floor((end-y)*3.15);
    for(let j=1;j<seams;j++) {
      const h=curve(j/seams),r=radius(j/seams);
      profile(shell,[[h,r+.026],[h+.039,r+.025]],tile,192,0,false);
    }
    add(shell,'蓝琉璃瓦 '+label,enamel);
    // 每道筒瓦沿曲面取二十个断面，半圆瓦筒在宝顶下逐渐收细。
    const strip=[],indices=[];
    for(let j=0;j<20;j++) {
      const t=j/19,r=radius(t),q=.109*Math.min(1,r/R*1.7);
      for(let k=0;k<5;k++) {
        const a=k*tau/8;
        strip.push([q*Math.cos(a),curve(t)+q*Math.sin(a)-.009,r+.069*Math.sin(a)*Math.min(1,r/R*2)]);
        if(j && k) {
          const p=strip.length-1;
          indices.push(p-6,p-1,p,p-6,p,p-5);
        }
      }
    }
    const tube=new THREE.BufferGeometry();
    tube.setAttribute('position',new THREE.Float32BufferAttribute(strip.flat(),3));
    tube.setIndex(indices);
    tube.computeVertexNormals();
    smoothPart(rib,tube,tile,0);
    const lip=i=>[.105*Math.cos(i*tau/8),y-.057+.115*Math.sin(i*tau/8),R+.037];
    for(let k=1;k<7;k++) rib.tri(lip(0),lip(k),lip(k+1),edge);
    repeat(rib,'筒瓦与瓦当 '+label,count,0,glaze);
  }
  const levels=[[16.36,15.23,18.48,11.48,360,48,60],[14.07,20.81,24.28,8.86,312,40,52],
    [11.51,26.58,35.34,.89,256,32,44]];
  levels.forEach(([R,y,end,neck,count,patterns,brackets],i)=>{
    eaves(R,y,patterns,brackets,i+1);
    roof(R,y,end,neck,count,i+1);
  });

  const crown=new GeoBuilder();
  profile(crown,[[35.12,1.12],[35.36,1.23],[35.51,1.19],[35.67,.89],[35.87,.71],
    [36.04,.81],[36.22,.84],[36.3,.62],[36.48,.52],[36.76,.75],[37.09,.83],
    [37.43,.718],[37.68,.49],[37.86,.17],[38.16,.034]],gold,88);
  for(let i=0;i<24;i++) box(crown.at(0,0,0,i*tau/24),.867,35.74,.14,.19,.52,light,0,-.85);
  crown.at(0,0,0);
  for(const [z,width,height,m] of [[12.03,1.97,3.63,wine],[12.127,1.87,3.54,gold],
    [12.22,1.65,3.37,navy],[12.32,1.47,3.24,light],[12.37,1.39,3.16,navy]])
    box(crown,z,24.72,width,.13,height,m);
  for(const side of [-1,1]) for(let j=0;j<13;j++)
    box(crown,12.395,23.19+.253*j,.134,.15,.145,gold,side*.842,0,tau/8);
  add(crown,'鎏金宝顶与匾框',gilt);
  if(typeof document!=='undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=512; canvas.height=1536;
    const ctx=canvas.getContext('2d');
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='512px KaiTi, STKaiti, serif';
    ctx.shadowColor='#713e08';ctx.shadowOffsetY=9;ctx.shadowBlur=4;
    ctx.fillStyle='#ffd273';
    ctx.strokeStyle=ctx.fillStyle;
    ctx.lineWidth=5;
    [...root.name].forEach((ch,i)=>{
      ctx.strokeText(ch,256,256+i*512,500);
      ctx.fillText(ch,256,256+i*512,500);
    });
    const map=new THREE.CanvasTexture(canvas);
    map.encoding=THREE.sRGBEncoding;
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1.02,3.06),
      new THREE.MeshLambertMaterial({map,transparent:true,alphaTest:.08}));
    plaque.position.set(0,24.72,12.46);
    plaque.name='祈年殿题字';
    root.add(plaque);
  }
  return root;
}
