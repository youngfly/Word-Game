/* 镜湖新城 · 自由女神像。局部 +Z 为正面，雕像与基座同用米制。 */
'use strict';

function libertyPedestal(g,solid) {
  const stone=col(0xc6af91),rim=col(0xe3cda9),dark=col(0x776451),slot=col(0x403f38);
  // 十一角星形堡垒。外墙逐段收分，角点和碰撞面共用同一轮廓。
  const at=(i,y,k=1)=>{
    const a=(i+1)*Math.PI/11,r=(i%2===0?39:30)*k;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  };
  for(let i=0;i<22;i++) {
    const a=at(i,.38),b=at(i+1,.38),u=at(i,6,.93),v=at(i+1,6,.93);
    panel(g,a,b,v,u,i%2?stone:col(0xb1997f));
    g.tri([0,6,0],u,v,dark);
    beam(g,u,v,.68,rim);
    panel(solid,a,b,v,u,stone);
    // 楔体内部和外墙共享底标高，避免在堡垒内部找到落脚点。
    solid.bottom[solid.p.length/9]=.38;
    solid.tri([0,6,0],u,v,stone);
    for(let j=1;j<6;j++) beam(g,at(i,j,1-(j-.38)*.0124),at(i+1,j,1-(j-.38)*.0124),.066,dark);
  }
  for(let n=0;n<4;n++) {
    const width=38-n*2.5;
    g.box(width,1.26,width,0,6+1.24*n,0,n%2?stone:rim);
  }
  solid.box(38,5,38,0,6,0,stone);
  g.box(29,8,29,0,10.96,0,stone);
  for(let u of [-1,1]) for(let v of [-1,1]) {
    const a=[13*u,19,13*v],q=[9.9*u,36,9.9*v];
    panel(g,a,[13*v,19,-13*u],[9.9*v,36,-9.9*u],q,stone);
  }
  g.box(21.3,7,21.3,0,36,0,stone);
  solid.box(29,9,29,0,11,0,stone);
  solid.box(25,16,25,0,20,0,stone);
  solid.box(23,11,23,0,36,0,stone);
  for(const [y,w,h,c] of [[11,30,.54,dark],[17.93,30,.62,dark],[18.55,31,.88,rim],
    [34.7,22,.59,dark],[35.28,24,.88,rim],[36.16,23,.47,stone],[41.9,23.5,.72,dark],
    [42.56,25,.81,rim],[43.37,22,1.32,stone],[44.64,20,1.28,dark],[45.91,18,.94,rim]])
    g.box(w,h,w,0,y,0,c);
  for(let n=0;n<4;n++) {
    g.at(0,0,0,n*Math.PI/2);
    for(let i=-4;i<=4;i++) {
      const x=i*2.33;
      g.box(1.47,4.48,.26,x,37.03,10.69,slot);
      g.box(.52,5.28,.94,x+1.15,36.6,10.79,rim);
      g.box(.97,.48,1.29,x+1.15,41.42,10.87,stone);
    }
    for(let i=-2;i<=2;i++) {
      const x=i*5.18;
      g.box(3.72,4.82,.23,x,12.08,14.55,dark);
      g.box(3.07,4.33,.21,x,12.29,14.68,stone);
      g.gable(4.77,1.17,.83,x,16.63,14.78,rim);
      g.box(4.78,.35,1.18,x,16.35,14.78,rim);
    }
    for(let j=1;j<=15;j++) g.box(25.92-.365*j,.067,.12,0,19+j,13-.182*j,dark);
    for(let i=-11;i<=11;i++) g.box(.093,1.2,.093,i*1.07,43.32,12.21,dark);
    g.box(24.3,.12,.12,0,44.5,12.21,dark);
  }
  g.at(0,0,0);
}

function libertyHead(g,green,patina,light,shade) {
  g.loft(0,0,[[73.3,1.97,1.6],[75.4,1.39,1.22],[77,1.57,1.26]],green);
  g.ball(1,0,78.54,-.36,patina,2.45,2.82,2.28,3);
  g.loft(0,0,[[75.47,.52,.73,1.02],[75.69,1.01,1.23,.64],[76.52,1.62,1.71,.33],
    [77.63,1.98,2.03,.16],[78.53,2.05,2.07,.06],[79.83,1.95,1.99],[80.86,1.21,1.34]],green,40,.88);
  for(const s of [-1,1]) {
    const cord=(line,r,c)=>g.cord(line.map(([x,y,z])=>[s*x,y,z]),r,c);
    g.ball(.38,s*2.03,77.41,.05,green,.73,1.74,.77,2);
    cord([[.18,78.51,2.13],[.54,78.65,2.13],[1.03,78.66,1.94],[1.61,78.45,1.5]],.126,patina);
    cord([[.34,78.15,2.18],[.78,78.27,2.11],[1.23,78.25,1.87],[1.49,78.22,1.64]],.096,light);
    cord([[.33,78.12,2.19],[.81,78.04,2.1],[1.31,78.14,1.79]],.061,shade);
    g.ball(.17,s*.24,77.25,2.29,green,1,.78,1.08);
    g.ball(.075,s*.19,77.18,2.42,shade);
    for(let n=0;n<4;n++) cord([[.07,80.53+n*.12,1.93-n*.2],[.91,80.13+n*.12,1.86-n*.1],
      [1.82,79.67+n*.12,1.25],[2.14+n*.1,78.52,.41],[2.22,77.12,-.61],[1.65,75.64,-1.01]],.23,n%2?green:patina);
    cord([[0,76.71,2.15],[.21,76.74,2.12],[.66,76.64,1.99]],.088,patina);
  }
  g.loft(0,0,[[77.12,.16,.18,2.24],[77.35,.27,.38,2.29],[78.52,.15,.14,2.1]],green,16);
  g.ball(1,0,76.54,2.07,light,.5,.096,.12,2);
  g.cyl(2.7,2.43,1.32,0,79.95,0,patina,40);
  for(let n=0;n<25;n++) {
    const a=2*n*Math.PI/25;
    g.box(.38,.83,.19,2.59*Math.sin(a),80.26,2.59*Math.cos(a),shade,a);
  }
  for(const y of [79.98,81.17]) g.cyl(2.77,2.77,.18,0,y,0,light,40);
  g.ball(1,0,81.19,0,green,2.47,.87,2.49,2);
  for(let i=-3;i<=3;i++) {
    const a=i*.51,u=Math.sin(a),v=Math.cos(a);
    const point=(r,d,z)=>[r*u+d*v,79.85+r*v-d*u,z];
    const tip=point(6.83,0,-.52);
    for(const side of [-1,1]) {
      g.tri(point(2.29,side*.53,-.24),point(2.22,0,.38),tip,side<0?green:light);
      g.tri(point(2.29,side*.53,-.24),point(2.22,0,-.88),tip,patina);
    }
  }
}

// 法版向外倾，字母和石板共用局部坐标。
function libertyTablet(g,green,light,shade) {
  const pt=(u,v,d)=>[5.44+u*.924+v*.382,68.96-u*.382+v*.924,4.36+d];
  const geo=new THREE.BoxGeometry(4.83,7.39,.72);
  g.add(geo,green,g.xf(5.44,68.96,4.36,0,0,-.392));
  for(const side of [-1,1]) {
    beam(g,pt(side*2.2,-3.51,.37),pt(side*2.2,3.51,.37),.095,light);
    beam(g,pt(-2.2,side*3.51,.37),pt(2.2,side*3.51,.37),.095,light);
  }
  const letters={J:['012','25876'],U:['0367852'],L:['03678'],Y:['04','247'],X:['048','246'],I:['012','147','678'],
    V:['072'],M:['60428'],D:['036','01576'],C:['2103678']};
  ['JULY','IV','MDCC','LXXVI'].forEach((word,j)=>{
    [...word].forEach((ch,k)=>{
      const p=n=>pt((k-(word.length-1)/2)*.71+(n%3-1)*.24,2.06-j*1.24-Math.floor(n/3)*.39,.397);
      for(const path of letters[ch]) for(let i=1;i<path.length;i++)
        beam(g,p(+path[i-1]),p(+path[i]),.064,shade);
    });
  });
  for(let j=0;j<4;j++) g.cord([pt(2.36,-1.96+j*.34,-.33),pt(2.49,-2+j*.34,.34),pt(1.78,-2.23+j*.34,.57)],.175,light);
}

function buildLiberty(g,solid,flight,t,scene) {
  const green=col(0x63aa91),light=col(0x86c5a6),patina=col(0x428975),shade=col(0x255953);
  libertyPedestal(g,solid);
  // 袍身以多道椭圆截面放样。褶裥向腰部汇聚，再斜搭至左肩。
  const profile=[[46.9,7.62,5.9,-.34],[48.24,7.33,5.64,-.31],[52.7,6.11,5.11,-.53],
    [57,5.21,4.55,-.22],[62.9,4.82,3.93,.03],[66,4.09,3.23,.07],
    [69,4.64,3.54,.23],[72.31,5.53,3.13,.11],[73.83,4.73,2.51],[74.66,1.85,1.68]];
  let prev;
  for(const [y,w,d,z=0] of profile) {
    const row=Array.from({length:144},(_,i)=>{
      const a=i*Math.PI/72,fold=(.27*Math.sin(15*a+y*.19)+.17*Math.cos(23*a-y*.25))*(y<65?1:.45);
      return [(w+fold)*Math.sin(a),y,z+(d+fold)*Math.cos(a)];
    });
    if(prev) for(let i=0;i<144;i++) {
      const j=(i+1)%144;
      panel(g,prev[i],prev[j],row[j],row[i],green);
    }
    prev=row;
  }
  for(let n=0;n<7;n++) {
    const k=n*.83;
    g.cord([[-4.72,70.8-k,1.4],[-2.5,69.32-k,3.49],[.42,69.5-k*.91,3.85],
      [2.74,71.18-k*.74,3.14],[4.38,73.74-k*.41,1.64]],n===0?.41:.25,n%2?patina:light,20);
  }
  for(let n=0;n<5;n++) g.cord([[-5.6+n*.63,48,3.75+n*.35],[-4+n*.52,54.2,3.31+n*.32],
    [-1+n*.54,59,4.53],[3.92,63.87+n*.57,2.77],[4.51,68+n*.44,.33]],.31,n%2?green:patina,20);
  g.loft(5.23,0,[[60.3,.59,.82],[63.52,2.33,2.61],[67.9,2.54,3.03],[72.7,1.72,2.19],[74.07,.48,.81]],green,24);
  for(let j=0;j<4;j++) g.cord([[4.88,61+j*1.44,2],[7.11,63.55+j*1.24,1.47],[7.58,67.57+j*.89,.2]],.28,patina);
  g.cord([[6.02,69.73,.22],[7.65,66.43,1.72],[7.06,66.61,4.26]],1.19,green);
  libertyTablet(g,green,light,shade);
  libertyHead(g,green,patina,light,shade);
  // 右袖、上臂、手肘和腕部沿举火的方向收细。
  g.loft(0,0,[[68.3,.69,1,.22,-5.12],[71.47,2.48,2.55,.14,-5.76],[75.25,2.24,2.13,.25,-6.33],
    [77,1.58,1.71,.4,-6.87]],green,28);
  for(let i=0;i<4;i++) g.cord([[-4.4,70+i,1.96],[-6.13,71+i*1.23,2.74],[-8.22,73.8+i,.96]],.21,i%2?patina:light);
  g.loft(0,0,[[76,1.46,1.47,.41,-6.76],[78.87,1.13,1.23,.71,-7.45],[80.38,1.32,1.28,.82,-7.68],
    [84.11,.89,.91,1.54,-8.31],[85,.97,.99,1.63,-8.35]],green,24);
  g.ball(1,-8.33,85.14,1.62,green,1.32,1.46,1.21,2);
  const x=-8.49,z=2.22;
  for(let n=0;n<4;n++) g.cord([[x-1,84.52+n*.43,z-.48],[x-1.01,84.57+n*.43,z+.55],[x+.46,84.45+n*.42,z+.72]],.241,light);
  g.cord([[x+1.15,84.37,z],[x+.87,85.54,z+.73],[x+.19,85.92,z+.93]],.37,green);
  g.cyl(.68,.44,5.59,x,82.31,z,patina,20);
  g.loft(x,z,[[86.14,.61,.61],[87.17,1.12,1.12],[87.98,1.92,1.92],[88.45,2.27,2.27],[89,1.78,1.78]],green,32);
  for(const [y,r] of [[82.38,.69],[86.81,1.22],[88.16,2.49],[89.25,2.38]]) g.cyl(r,r,.18,x,y,z,light,32);
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10;
    g.cyl(.059,.071,1.17,x+2.29*Math.sin(a),88.18,z+2.29*Math.cos(a),patina,6);
  }
  const flame=new RockCarver();
  flame.loft(x,z,[[88.94,.95,.96],[89.7,1.64,1.35],[90.42,1.41,1.21,0,-.35],[91.18,.78,.63,0,-.54],
    [92.16,.42,.34,0,.11],[93,.035,.039,0,-.18]],col(0xffbd37),24);
  for(const u of [-1,1]) flame.loft(x+u*.84,z+.38,[[89.42,.56,.58],[90.58,.57,.52,0,u*.38],[91.72,.03,.03,0,u*.81]],col(0xffdb65),14);
  const fire=flame.mesh(new THREE.MeshLambertMaterial({vertexColors:true,emissive:0xa96108}),false);
  fire.position.set(t.x,t.h,t.z);
  fire.name='自由女神像 · 金色火焰';
  scene.add(fire);
  flight.box(15,28,13,0,46,0,green);
  flight.box(5,13,5,0,74,0,green);
  flight.box(14,3,3,0,79,0,green);
  flight.box(6,12,5,5,63,3.5,green);
  flight.box(4,11,4,-7,74,1,green);
  flight.box(5,9,5,x,84,z,green);
}
