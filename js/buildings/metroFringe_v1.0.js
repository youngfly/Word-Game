/* 镜湖新城外的村镇沿支路分布，商住楼、别墅、果园和农田共用地块坐标。 */
'use strict';

function buildMetroFringe(b,scene) {
  const rng=mulberry32(61925),groups=new Map();
  const cream=col(0xf4ead5),ink=col(0x35444b),glass=col(0x527686);
  const plaster=[0xf2dbb5,0xddd7c8,0xe6b08c,0xe4e3d8].map(col);
  const roof=[0x9e4934,0x53636b,0xb85d3c,0x47595d].map(col);
  const cloth=[0xb83d32,0x2d806c,0xd89530,0x3c6698].map(col);
  // 同层数、同配色的住宅共用一套几何，实例矩阵调整面宽、进深和朝向。
  const shopHeight=n=>9+7*(n-1);
  function shopFacade(floors,type) {
    const g=new GeoBuilder(),w=16,h=shopHeight(floors),wall=plaster[type],cap=roof[type];
    g.box(w,h,10,0,0,0,wall);
    for(let side=0;side<4;side++) {
      g.at(0,0,0,side*Math.PI/2);
      const front=side%2?w/2:5,width=side%2?10:w;
      const panes=side%2?2:4;
      for(let level=0;level<floors;level++) {
        const y=level?shopHeight(level):0;
        if(level) g.box(width,.19,.21,0,y,front,cream);
        if(!side && !level) continue;
        for(let j=0;j<panes;j++) {
          const x=((j+.5)/panes-.5)*width;
          g.box(2.35,3.52,.18,x,y+1.62,front,cream);
          g.box(2.07,3.2,.09,x,y+1.78,front+.1,glass);
          g.box(.1,3.2,.08,x,y+1.78,front+.17,ink);
          g.box(2.56,.2,.41,x,y+1.47,front+.1,cap);
        }
        if(!side && level) {
          g.box(9.2,.22,1.53,0,y,front+.75,cream);
          g.box(9.1,.15,.11,0,y+2.02,front+1.41,ink);
          for(let i=-5;i<=5;i++) g.box(.085,1.82,.075,i*.9,y+.21,front+1.41,ink);
        }
      }
    }
    g.at(0,0,0);
    g.box(w+.56,.32,10.6,0,h-.25,0,cream);
    g.box(w+.3,.46,10.32,0,h,0,ink);
    g.box(5.1,1.66,3.6,-2.3,h+.46,-1.8,wall);
    g.box(5.4,.26,3.9,-2.3,h+2.12,-1.8,cream);
    g.box(14.9,5.4,.12,0,0,5.05,ink);
    for(let j=-3;j<=3;j++) g.box(1.96,4.5,.13,j*2.08,j?.52:0,5.15,glass);
    g.box(14.9,.42,.25,0,7.56,5.1,cap);
    for(let j=-8;j<=8;j++) {
      const fabric=j%2?cream:cloth[type];
      g.add(new THREE.BoxGeometry(.9,.13,2.34),fabric,g.xf(j*.9,5.45,6.06,0,.24));
      g.box(.9,.36,.12,j*.9,4.85,7.17,fabric);
    }
    return g.geometry();
  }

  for(const lot of METRO_FRINGE.lots) {
    const {x,z,a,w,depth,kind,floors}=lot;
    const c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[x+c*u+s*v,z+c*v-s*u];
    if(kind==='field') continue;
    if(kind==='orchard') {
      for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++) {
        const [u,v]=point(i*w*.19+rng(),j*depth*.32+rng());
        b.plant('round',u,getHeight(u,v)-.21,v,.56+rng()*.25,rng()*6.28);
      }
      continue;
    }
    if(kind==='house') {
      placeVilla(b,x,z,a,w,depth,lot.style,lot.setback,true);
      const side=Math.sin(x+z)>0?1:-1,[tx,tz]=point(side*(w/2+1.9),-depth*.24);
      if(!nearRoad(tx,tz,7)) b.plant(lot.style%2?'cypress':'round',tx,getHeight(tx,tz)-.24,tz,.87,a);
      continue;
    }
    let low=Infinity,high=-Infinity;
    for(const i of [-.5,0,.5]) for(const j of [-.5,0,.5]) {
      const h=getHeight(...point((w+.7)*i,(depth+.7)*j));
      low=Math.min(low,h);
      high=Math.max(high,h);
    }
    const y=high+.16,type=Math.floor(rng()*4);
    if(b.cityKit){
      const f=b.cityKit.facade(x,y,z,a),id=(type+Math.abs(Math.round(x+z)))%6;
      const front=depth/2;
      f.logo(0,5.96,front+.25,w*.66,1.36,id);
      for(const k of [-1,1]){
        f.boutique(k*w*.265,.65,front+.27,w*.377,3.94,id);
        f.box(.095,1.42,.21,k*.35,1.48,front+.32,cream);
        f.box(.24,shopHeight(floors),.24,k*(w/2-.25),.01,front+.1,ink);
        for(let j=1;j<floors;j++){
          const v=shopHeight(j);
          f.box(w*.29,.49,.58,k*w*.14,v+.24,front+1.05,roof[type]);
          f.box(w*.27,.42,.48,k*w*.14,v+.73,front+1.05,col(0x55764c));
        }
      }
    }
    const key=floors*4+type;
    if(!groups.has(key)) groups.set(key,{floors,type,items:[]});
    const transform=new THREE.Matrix4().makeRotationY(a);
    transform.scale(new THREE.Vector3(w/16,1,depth/10)).setPosition(x,y,z);
    groups.get(key).items.push(transform);
    // 台基下缘随坡地加深，临路踏步从门槛落到实地。
    const bottom=low-.45;
    b.at(x,bottom,z,a).box(w+.7,y-bottom,depth+.7,0,0,0,P.stoneD);
    b.collision.at(x,y,z,a).box(w,shopHeight(floors),depth,0,0,0,ink);
    b.flight.at(x,y,z,a).box(w,2.4,depth,0,shopHeight(floors),0,roof[type]);
    const door=depth/2,drop=y-getHeight(...point(0,door+1.5));
    const steps=Math.max(1,Math.ceil(drop/.34));
    for(let j=0;j<steps;j++) {
      const v=door+.23+j*.46,h=y-.06-j*drop/steps;
      const base=Math.min(h-.18,getHeight(...point(0,v))-.55);
      b.box(4,h-base,.48,0,base-bottom,v,P.stoneL);
    }
    if(rng()<.78) {
      const [u,v]=point((rng()<.5?-1:1)*(w/2+2.3),depth*.32);
      b.plant(rng()<.28?'cypress':'round',u,getHeight(u,v)-.2,v,.82+rng()*.41,rng()*6);
    }
    if(rng()<.66) GLOW.at(x,y,z,a).box(1.96,3.1,.05,w/8,10.83,door+.15*depth/10,P.white);
  }
  // 在空地上点植树丛，避开门前小径、耕地和路口。
  for(let i=0;i<145;i++) {
    const a=i*Math.PI/2,u=rng()*1040-520,v=469+rng()*201;
    const cx=SITE.metro.x+u*Math.cos(a)+v*Math.sin(a),cz=SITE.metro.z+v*Math.cos(a)-u*Math.sin(a);
    for(let j=0;j<6;j++) {
      const x=cx+rng()*26-13,z=cz+rng()*26-13;
      if(nearRoad(x,z,9) || nearMetroLot(x,z,6) || getHeight(x,z)<waterLevelAt(x,z)+2) continue;
      b.plant(j%3?'round':'cypress',x,getHeight(x,z)-.28,z,.77+rng()*.92,rng()*6);
    }
  }
  for(const {floors,type,items} of groups.values()) {
    const geo=shopFacade(floors,type),mesh=new THREE.InstancedMesh(geo,metroPanes('shop'),items.length);
    const box=new THREE.Box3(),p=new THREE.Vector3();
    items.forEach((m,i)=>{mesh.setMatrixAt(i,m);box.expandByPoint(p.setFromMatrixPosition(m));});
    geo.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    geo.boundingSphere.radius+=26;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.frustumCulled=true;
    mesh.name='城郊 · 沿街商住楼';
    scene.add(mesh);
  }
}
