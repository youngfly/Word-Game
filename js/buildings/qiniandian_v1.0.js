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
    c.cyl(.39,.39,6.55,0,7,12.03,red,10);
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
  for(let i=0;i<96;i++) {
    const a=i*Math.PI/48;
    b.detail(0,0,0,a).box(.036,.012,9.65,0,.05,49.62,trim);
  }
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

  // 原模型约 44 万个三角面。远景和下载期间使用同尺寸轮廓，靠近后切换到 GLB。
  const silhouette=distant.mesh(MAT);
  silhouette.position.set(s.x,s.h,s.z);
  scene.add(silhouette);
  let model=null, pending=null;
  function update(position,redraw) {
    const distance=position.distanceTo(silhouette.position);
    if(!pending && distance<950) {
      pending=GameModels.load('qiniandian').then(root=>{
        model=root;
        root.name='祈年殿';
        root.position.copy(silhouette.position);
        root.traverse(part=>{
          if(part.isMesh) part.castShadow=part.receiveShadow=true;
        });
        root.visible=false;
        scene.add(root);
        if(redraw) redraw();
      }).catch(error=>console.warn('祈年殿暂用远景模型',error));
    }
    if(model) {
      model.visible=distance<670;
      silhouette.visible=!model.visible;
    }
  }
  return {update};
}
