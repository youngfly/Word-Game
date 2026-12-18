/* 西南石像岛、雨林阶梯神庙和高地石城。局部 +Z 为正门。 */
'use strict';

// 世界坐标石材，按主法向选取纹理平面，倾斜台基和石屋共用。远景逐渐滤去细缝。
function relicMesh(scene,g,name,masonry) {
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});
  material.customProgramCacheKey=()=>'relic-'+masonry;
  material.onBeforeCompile=shader=>{
    shader.uniforms.rockMap=SAND.noise;
    shader.vertexShader='varying vec3 vStone;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStone=position;');
    shader.fragmentShader='varying vec3 vStone; uniform sampler2D rockMap;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 faceDir=abs(normalize(cross(dFdx(vStone),dFdy(vStone))));
        vec2 stoneUV=faceDir.y>0.73?vStone.xz:vec2(faceDir.x>faceDir.z?vStone.z:vStone.x,vStone.y);
        vec2 rockUV=vec2(vStone.x+vStone.z*0.73,vStone.y-vStone.z*0.54);
        vec3 wear=texture2D(rockMap,rockUV*0.039).rgb;
        vec3 fine=texture2D(rockMap,rockUV*0.32).rgb;
        float patina=0.56*(wear.g-0.5)+0.74*(fine.g-0.5)+0.48*(fine.r-0.5);
        diffuseColor.rgb*=1.+patina;
        diffuseColor.rgb+=smoothstep(0.68,0.89,wear.g+0.32*(fine.b-0.5))*vec3(0.105,0.101,0.084);
        ${masonry?`
        vec2 block=stoneUV/vec2(${masonry===1?'1.18,0.54':'1.59,0.82'});
        float px=length(fwidth(block));
        block+=${masonry===1?'0.026':'0.12'}*(wear.gb-0.5);
        block.x+=fract(sin(floor(block.y)*41.153)*234.73);
        float shade=texture2D(rockMap,(floor(block)+0.5)/256.).r;
        vec2 rim=min(fract(block),1.-fract(block));
        float mortar=1.-smoothstep(0.012,0.063,min(rim.x*1.8,rim.y));
        diffuseColor.rgb*=1.+(0.37*(shade-0.5)-0.56*mortar)*(1.-smoothstep(0.08,0.63,px));
        `:`
        diffuseColor.rgb*=0.79+0.42*wear.b+0.45*(texture2D(rockMap,rockUV*0.115).r-0.5);
        `}
      `);
  };
  const mesh=g.mesh(material);
  mesh.name=name;
  mesh.geometry.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
}

function buildRapaNui(b,scene,s) {
  const rng=mulberry32(7219), group=new GeoBuilder();
  const basalt=col(0x514a41);
  b.at(s.x,s.h,s.z);
  b.add(frustumGeo(145,15,140,10,2.25),basalt);
  const detail=b.detail();
  for(let row=0;row<3;row++) for(let i=0;i<62;i++) {
    const x=(i-30.5)*2.28+(row%2)*0.81;
    detail.box(2.22,0.71,1.28,x,row*0.74,7.02-0.81*row,
      basalt.clone().multiplyScalar(0.63+rng()*0.92),rng()*0.18);
  }
  // 横截面从肩、颈延伸到后脑。面部在同一连续表面压出眼窝，抬高眉弓、鼻嵴、鼻翼和薄唇。
  const sections=[
    [0,1.56,0.91,-0.05],[0.36,1.59,1,0],[1.4,1.69,1.13,0.07],
    [2.75,1.73,1.08,0.06],[3.83,1.76,1.03,0],[4.42,1.62,0.94,-0.09],
    [4.87,1.21,0.81,-0.16],[5.24,0.91,0.75,-0.12],[5.42,0.98,0.92,0.08],
    [5.53,1.09,1.27,0.34],[5.79,1.11,1.27,0.31],[6.38,1.17,1.25,0.24],
    [7.27,1.23,1.23,0.11],[8.13,1.18,1.17,-0.04],[8.79,1.15,1.19,-0.085],
    [9.17,1.13,1.19,-0.095],[9.57,1.06,1.07,-0.14],[9.79,0.87,0.84,-0.16],[9.84,0.02,0.02,-0.16]
  ];
  const bell=t=>Math.exp(-t*t);
  const heights=[1.27,1.57,1.35,1.61,1.42,1.65,1.38,1.96,1.51,1.46,1.54,1.6,1.39,1.45,1.22];
  for(let i=0;i<heights.length;i++) {
    const k=heights[i],x=(i-7)*9.15, y=s.h+2.22,z=s.z+(rng()-0.5)*0.65;
    const yaw=0.09*(rng()-0.5), width=0.9+0.21*rng(),hat=i===11;
    const stone=col([0x756044,0x88765d,0x635447,0x81705a,0x685746][i%5]);
    group.at(s.x+x,y,z,yaw);
    const sculpt=new GeoBuilder(), N=64;
    let previous;
    for(let j=0;j<sections.length-1;j++) {
      const a=sections[j],p=sections[j+1],steps=Math.ceil((p[0]-a[0])/(a[0]>5?0.069:0.25));
      for(let step=0;step<=steps;step++) {
        if(j && !step) continue;
        const [v,rx,rz,offset]=a.map((n,l)=>lerp(n,p[l],step/steps));
        const ring=[];
        for(let m=0;m<N;m++) {
          const t=m*2*Math.PI/N,u=rx*Math.sin(t),w=Math.abs(u);
          let depth=offset+rz*Math.cos(t),shade=1;
          const f=smoothstep(0.04,0.65,Math.cos(t));
          if(v>5.25) {
            const eye=bell((w-0.57)/0.39)*bell((v-8.38+0.22*w)/0.33);
            const brow=bell((v-8.86+0.36*w)/0.29);
            const nose=bell(u/(0.225+0.08*(8.7-v)))*smoothstep(6.94,7.17,v)*(1-smoothstep(8.57,8.98,v));
            const lip=v-6.35+0.21*w*w, mouth=bell(lip/0.054)*bell(u/0.56);
            depth+=f*(0.38*brow-0.39*eye+nose*(0.42+(8.58-v)*0.29)
              +0.26*bell((w-0.31)/0.19)*bell((v-7.13)/0.18)
              +bell(u/0.53)*(0.19*bell((lip-0.1)/0.126)+0.12*bell((lip+0.1)/0.115))
              -0.096*mouth+0.13*bell((w-0.78)/0.36)*bell((v-7.6)/0.5));
            shade-=f*(eye*0.65+mouth*0.66+0.47*bell((v-7.05)/0.093)*bell((w-0.25)/0.126));
          } else {
            depth+=f*(0.12*bell((w-0.71)/0.54)*bell((v-3.63)/0.45)-0.07*bell(u/0.09)*bell((v-1.36)/0.12));
          }
          ring.push([u*width,v,depth+0.047*(vnoise(3*u+i,3*v)-0.5),shade]);
        }
        if(previous) for(let m=0;m<N;m++) {
          const next=(m+1)%N, q=ring[m],tint=stone.clone().multiplyScalar((q[3]+previous[m][3])*0.5);
          panel(sculpt,previous[m],previous[next],ring[next],q,tint);
        }
        previous=ring;
      }
    }
    const line=(points,r,color=stone)=>sculpt.add(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(([u,v,w])=>new THREE.Vector3(u*width,v,w))),12,r,7,false),color);
    for(const side of [-1,1]) {
      const ear=1.125*side*width;
      sculpt.ball(1,ear,7.73,-0.21,stone,0.17,1.21,0.4,2);
      sculpt.ball(1,ear+side*0.122,7.81,-0.18,stone.clone().multiplyScalar(0.53),0.065,0.91,0.23);
      line([[1.22*side,6.74,-0.04],[1.27*side,8.45,0.04],[1.22*side,8.79,-0.27],[1.23*side,8.32,-0.5],[1.25*side,6.68,-0.31]],0.078);
      line([[side*1.39,4.07,0.21],[side*1.56,3.34,0.33],[side*1.55,1.51,0.39],[side*1.29,0.89,0.62],[side*0.93,0.69,0.84]],0.205);
      for(let n=0;n<5;n++) {
        const h=0.54+0.104*n;
        line([[side*1.15,h+0.09,0.72],[side*0.78,h-0.071,0.973],[side*(0.27+0.058*Math.abs(2-n)),h-0.25,1.016]],0.057);
      }
    }
    if(hat) {
      const red=col(0x873f2b);
      sculpt.cyl(1.58,1.44,1.97,0,9.71,-0.03,red,27);
      sculpt.cyl(0.91,1.01,0.4,0,11.67,-0.04,red,21);
    }
    const geom=sculpt.geometry();
    const color=geom.attributes.color.array;
    const from=group.c.length;
    group.add(geom,P.white,group.xf(0,0,0,0,0,0,k,k,k));
    for(let l=0;l<color.length;l++) group.c[from+l]=color[l];
    b.collision.at(s.x+x,y,z,yaw).cyl(k*1.08,k*1.52,(hat?12.1:9.85)*k,0,0,0,basalt,10);
  }
  relicMesh(scene,group,'汤加里基 · 十五尊摩艾',0);
  // 岸边的黑色火山岩和石台前的碎石铺地。
  for(let i=0;i<2100;i++) {
    const x=RAPA.x+(rng()*734-367)*WORLD_SCALE,z=RAPA.z+(rng()*512-256)*WORLD_SCALE,h=getHeight(x,z);
    if(h<-3.4 || h>8.7 || (z>RAPA.z && Math.abs(x-RAPA.x)<70)) continue;
    b.at(x,h-0.55,z).ball(1+rng()*3.1,0,0,0,basalt,1.4,0.69,1,0);
  }
  // 风化浮石与旱草成簇，石台正前方保留一条平坦通路。
  const tufts=[],grass=new GeoBuilder();
  for(let j=0;j<12;j++) {
    const a=2.4*j,r=0.11+0.35*rng(),u=Math.sin(a),v=Math.cos(a);
    grass.tri([r*u-0.08*v,0,r*v+0.08*u],[r*u+0.08*v,0,r*v-0.08*u],
      [u*(r+0.35),0.49+0.61*rng(),v*(r+0.35)],col(j%3===0?0xcbac57:0x87933d));
  }
  for(let i=0;i<540;i++) {
    const x=RAPA.x+(rng()*690-345)*WORLD_SCALE,z=RAPA.z+(rng()*458-229)*WORLD_SCALE;
    if(getHeight(x,z)<6 || (Math.abs(x-s.x)<79 && Math.abs(z-s.z)<14)) continue;
    if(Math.abs(x-s.x)>80 && rng()<0.38)
      b.at(x,getHeight(x,z)-0.35,z).ball(0.91+rng()*2.1,0,0,0,basalt,1.6,0.73,1,0);
    for(let j=0;j<16;j++) {
      const u=x+rng()*10-5,v=z+rng()*10-5;
      tufts.push({x:u,z:v,y:getHeight(u,v)-0.07,s:0.53+rng()*0.85,ry:rng()*6.28,tint:0.74+rng()*0.4});
    }
  }
  scatter(scene,grass.geometry(),windBend(MAT.clone(),true),tufts,[],null,440);
  for(let i=0;i<680;i++) detail.ball(0.18+rng()*0.54,rng()*147-73,0,7.5+rng()*4,basalt,1.35,0.56,1,0);
}

// 按比例放大到游戏角色的步幅。每面九层斜壁、凹龛、连续压顶和独立石阶。
function buildKukulkan(b,scene,s) {
  const g=new GeoBuilder(),rng=mulberry32(9311);
  const base=col(0xb7ab92),light=col(0xdcd2b9),lintel=col(0x928871),dark=col(0x584f40);
  const H=36,run=36,foot=53,landing=foot-run;
  const k=s.scale;
  const at=a=>{
    g.at(s.x,s.h,s.z,a,k);
    b.collision.at(s.x,s.h,s.z,a,k);
    b.at(s.x,s.h,s.z,a); // deck 使用世界尺寸，坡度保持不变。
  };
  at(0);
  for(let i=0;i<9;i++) {
    const w=45-3.4*i,y=i*4;
    const stone=base.clone().multiplyScalar(0.86+rng()*0.21);
    g.add(frustumGeo(w*2,w*2,2*w-2.32,2*w-2.32,3.61),stone,g.xf(0,y,0));
    g.box(2*w-1.64,0.46,2*w-1.64,0,y+3.54,0,light);
    const width=i===8?33.6:2*w;
    b.collision.add(frustumGeo(width,width,width-1.64,width-1.64,4),stone,b.collision.xf(0,y,0));
  }
  b.deck(34*k,34*k,0,H*k,0);
  for(let face=0;face<4;face++) {
    at(face*Math.PI/2);
    for(let i=0;i<9;i++) {
      const half=45-3.4*i,y=i*4;
      for(const sign of [-1,1]) {
        const n=9-i,span=(half-10)/n;
        for(let j=0;j<n;j++) {
          const x=9+j*span;
          const pt=(u,v,d)=>[sign*(x+u*span),y+v,half-0.321*v+d];
          panel(g,pt(0,1.42,0.06),pt(0.53,1.42,0.06),pt(0.53,3.51,0.06),pt(0,3.51,0.06),lintel);
          panel(g,pt(0,1.48,0.28),pt(0,3.51,0.28),pt(0,3.51,0.05),pt(0,1.48,0.05),dark);
          panel(g,pt(0.53,1.44,0.29),pt(0.99,1.44,0.29),pt(0.99,3.51,0.29),pt(0.53,3.51,0.29),light);
          panel(g,pt(0,1.39,0.06),pt(0.53,1.39,0.06),pt(0.53,1.51,0.24),pt(0,1.51,0.24),dark);
        }
      }
    }
    b.deck((run+0.08)*k,12.95*k,0,H*k/2,(foot-run/2)*k,Math.PI/2,H/run);
    beam(g,[0,-1.4,foot],[0,H-1.4,landing],13.64,lintel,1.91);
    for(let i=0;i<91;i++) {
      const t=(i+0.5)/91;
      g.box(13.65,H/91+0.2,run/91+0.048,0,H*i/91-0.2,foot-run*t,
        base.clone().multiplyScalar(0.68+0.32*rng()));
    }
    for(const sign of [-1,1]) {
      const x=sign*7.56;
      beam(g,[x,0.31,foot],[x,H+0.31,landing],1.83,light,1.45);
      beam(b.collision,[x,0.31,foot],[x,H+0.31,landing],1.83,light,1.45);
      // 梯侧三角石墙封闭踏步下方的空间。
      for(const off of [-0.92,0.92]) {
        g.tri([x+off,0,foot],[x+off,0,landing],[x+off,H,landing],lintel);
      }
      for(let i=0;i<18;i++) b.collision.box(1.82,(i+1)*2,run/18,x,0,foot-(i+0.5)*run/18,base);
      if(face!==0) continue;
      // 北阶蛇头：下颌、獠牙、深口、眼眶和伸出的分叉舌。
      g.bevel(2.86,0.63,4.08,x,0,foot+0.79,base);
      g.bevel(2.49,1.21,2.58,x,0.55,foot+0.26,dark);
      g.bevel(2.88,1.31,3.66,x,1.48,foot+1.04,base);
      g.bevel(2.1,0.72,1.24,x,2.37,foot+2.17,light);
      for(const side of [-1,1]) {
        g.ball(0.24,x+side*0.53,2.72,foot+2.76,dark,1,0.7,0.6);
        g.ball(0.47,x+side*1.37,2.39,foot+0.24,lintel,0.64,1,1.28);
        g.ball(0.29,x+side*1.61,2.43,foot+0.27,dark,0.45,1,1);
        g.cyl(0.24,0.04,0.88,x+side*0.88,0.76,foot+2.38,light,9);
        beam(g,[x,0.45,foot+2.66],[x+side*0.45,0.12,foot+4.45],0.39,base,0.19);
      }
      b.collision.box(2.85,2.9,3.95,x,0,foot+0.95,base);
    }
    // 神庙外壁留出通向内室的门，主立面为双柱三开间。
    const opening=face===0?6:2.46;
    for(const sign of [-1,1]) {
      const w=10.48-opening,x=sign*(opening+w/2);
      g.box(w,6.32,2.26,x,H,9.27,base);
      b.collision.box(w,6.32,2.26,x,H,9.27,base);
      g.box(0.48,6.08,2.44,sign*(opening+0.23),H,9.27,light);
      if(!face) {
        const colX=sign*2.36;
        g.cyl(0.83,0.95,6.2,colX,H,9.36,lintel,14);
        b.collision.cyl(0.86,0.95,6.2,colX,H,9.36,lintel,10);
        for(const y of [0,5.59]) g.box(2.09,0.59,2.12,colX,H+y,9.36,light);
        for(let j=0;j<7;j++) g.cyl(0.97,0.9,0.22,colX,H+0.87+j*0.64,9.36,base,14);
      }
    }
    for(let i=-10;i<11;i++) g.box(0.92,0.5,0.56,i,H+7.42,10.39,i%2?light:base);
  }
  at(0);
  for(const [w,y,h,c] of [[21.2,6,0.72,lintel],[22.36,6.72,0.59,light],[21,7.31,3.4,base],
      [22.13,10.71,0.58,light],[21.18,11.29,0.83,base]]) g.box(w,h,w,0,H+y,0,c);
  g.box(33.97,0.21,33.97,0,H-0.2,0,base);
  b.flight.at(s.x,s.h,s.z,0,k).box(22.3,6.2,22.3,0,H+6,0,light);
  relicMesh(scene,g,'库库尔坎 · 九层台基与羽蛇神庙',1);
}
// 安第斯山鞍，沿中轴登梯田，西侧是太阳神殿和祭祀区，东侧是民居。
function buildMachuPicchu(b,scene,s) {
  const g=new GeoBuilder(), turf=new GeoBuilder(), rock=new GeoBuilder(), rng=mulberry32(1572);
  const gray=col(0x908b7b), pale=col(0xb2ab98), moss=col(0x696b54);
  const eaves=col(0xb28a47), c=b.collision;
  const tone=(color,k=0.78+0.4*rng())=>color.clone().multiplyScalar(k);
  function at(x=0,y=0,z=0,a=0) {
    for(const part of [g,turf,rock,c,b,b.flight]) part.at(s.x+x,s.h+y,s.z+z,a);
  }
  at();
  // 台地由不等宽的条带拼接，立面与可行走顶面共用轮廓。
  function terrace(left,right,back,front,h) {
    const w=right-left,l=front-back,x=(left+right)/2,z=(front+back)/2;
    g.box(w,h+0.83,l,x,-1,z,tone(gray));
    turf.box(w+0.03,0.21,l+0.03,x,h-0.21,z,tone(col(0x85a64c)));
    c.box(w,h+1,l,x,-1,z,gray);
    b.deck(w,l,x,h,z);
    for(let u=left+0.8;u<right-0.6;u+=1.56) {
      g.box(1.51,0.52,0.41,u,h-0.59-rng()*0.12,front-0.08,tone(rng()<0.3?moss:gray),rng()*0.16);
    }
  }
  function stair(x,front,back,low,high,width) {
    const len=front-back,n=Math.ceil((high-low)/0.31);
    b.deck(len+0.01,width,x,(high+low)/2,(front+back)/2,Math.PI/2,(high-low)/len);
    for(let j=0;j<n;j++) {
      const y=lerp(low,high,(j+1)/n), z=front-(j+0.5)*len/n;
      g.box(width,y+0.33,len/n+0.01,x,-0.33,z,tone(pale));
      c.box(width,y,len/n,x,0,z,gray);
    }
  }
  for(let j=0;j<8;j++) {
    const f=109-j*8,h=(j+1)*2.4;
    terrace(-68-j*3.7,-3,f-8,f,h);
    terrace(3,56+j*4.9,f-8,f,h);
    stair(0,f,f-8,h-2.4,h,6);
  }
  for(let i=0;i<5;i++) {
    const f=45-i*31, left=-87+Math.max(0,i-1)*11, right=92-Math.max(0,i-2)*17;
    terrace(left,right,f-31,f,19.2);
    // 山城两翼向谷底逐层退台。
    for(const sign of [-1,1]) {
      let x=sign<0?left:right;
      for(let j=0;j<6;j++) {
        const end=x+sign*(3.4+rng()*1.04);
        terrace(Math.min(x,end),Math.max(x,end),f-31,f,16.6-j*2.68);
        x=end;
      }
    }
  }
  // 西侧祭台，石阶及草坪；东侧成排石屋之间保留纵横街巷。
  terrace(-76,-17,-19,0,23.4);
  terrace(-76,-17,0,24,23.4);
  stair(-33,36,24,19.2,23.4,5);
  terrace(-67,-16,-56,-19,27.5);
  stair(-33,-7,-19,23.4,27.5,5);
  terrace(-54,-17,-85,-56,31.1);
  stair(-33,-46,-56,27.5,31.1,5);
  for(let i=0;i<4;i++) {
    const z=-51-i*8;
    terrace(-13,14,z-8,z,21.4+i*2.2);
    stair(0,z+8,z,19.2+i*2.2,21.4+i*2.2,5);
  }
  // 梯形门窗用内收的侧石与整块过梁围出真实开口。
  function opening(x,y,z,w,h) {
    const t=w*0.105;
    for(const sign of [-1,1]) {
      const u=x+sign*w/2;
      const a=[u,y,z+0.54],p=[u-sign*t,y+h,z+0.54];
      const v=[u,y,z-0.54],q=[u-sign*t,y+h,z-0.54];
      panel(g,a,p,q,v,pale);
      for(const d of [-0.54,0.54])
        g.tri([u,y,z+d],[u-sign*t,y+h,z+d],[u,y+h,z+d],gray);
    }
    g.box(w+0.87,0.6,1.16,x,y+h,z,tone(pale));
  }
  function house(x,h,z,w,d,a=0,roof=false,ruin=false) {
    at(x,h,z,a);
    const high=ruin?3.8:5.25, crown=w*0.43, side=w/2, end=d/2;
    function wall(wid,ht,dep,u,v) {
      g.box(wid,ht,dep,u,0,v,tone(gray));
      c.box(wid,ht,dep,u,0,v,gray);
    }
    for(const sign of [-1,1]) {
      wall(1,high,d-1,sign*(side-0.5),0);
      wall(side-1.58,high,1,sign*(side+1.58)/2,end);
      if(!ruin) g.gable(w,crown,1,0,high,sign*end,gray);
      // 排列不齐的墙顶石与山墙木栓。
      for(let i=0;i<d-1;i+=1.32)
        g.box(1.08,rng()*(ruin?1.2:0.35)+0.12,1.25,sign*(side-0.5),high-0.08,i-end+1,tone(gray));
      if(roof) {
        beam(turf,[0,high+crown+0.2,0],[sign*(side+0.9),high-0.35,0],d+2,eaves,0.75);
        for(let j=-end-0.9;j<end+1;j+=0.42)
          beam(turf,[0,high+crown+0.61,j],[sign*(side+0.95),high+0.07,j],0.36,tone(eaves),0.27);
      }
    }
    opening(0,0,end,3.16,3.62);
    if(!ruin) g.box(3.16,high-4.2,1,0,4.2,end,gray);
    wall(w,1.66,1,0,-end);
    const n=w>=14?3:2, span=w/n;
    for(let i=0;i<n;i++) {
      const u=-side+span*(i+0.5);
      opening(u,1.66,-end,1.92,1.51);
      for(const sign of [-1,1]) g.box((span-1.92)/2,2.14,1,u+sign*(span+1.92)/4,1.66,-end,tone(gray));
    }
    if(!ruin) g.box(w,high-3.75,1,0,3.75,-end,gray);
    b.flight.box(w,ruin?high:high+crown,d,0,0,0,gray);
  }
  for(let row=0;row<6;row++) {
    for(let i=0;i<(row===5?2:3);i++) {
      const x=25+22*i+Math.sin(row*2)*3;
      house(x,19.2,32-23*row+2*rng(),12+3*rng(),13+4*rng(),
        (i===1?-Math.PI/2:0)+0.12*Math.cos(row),row===0&&i===2,(row+i)%3===0);
    }
  }
  house(-63,23.4,7,13,22,0.12);
  house(-46,23.4,3,11,16,-0.12,false,true);
  house(-52,27.5,-36,18,15,0,true);
  house(-24,27.5,-35,11,17,0,false,true);
  house(-44,31.1,-71,13,14,0,false,true);
  // 两座守望屋各占两级并成的晒台，侧翼从高一级的田埂进入。
  at();
  terrace(-75,-50,69,85,12.02);
  terrace(34,63,61,77,14.42);
  house(-63,12.02,77,12,10,0.16,true);
  house(49,14.42,69,13,11,-0.11,false,true);

  // 宅院围墙沿地形断续伸展，留出朝向广场的通道。
  at();
  const lowWall=(x,z,w,l,h)=>{
    g.box(w,h,l,x,19.2,z,tone(gray));
    c.box(w,h,l,x,19.2,z,gray);
    const n=Math.floor(Math.max(w,l)/1.3);
    for(let i=0;i<n;i++) {
      const t=(i+0.5)/n-0.5;
      g.box(w>l?w/n-0.03:w+0.08,0.16+rng()*0.63,w>l?l+0.08:l/n-0.03,
        x+(w>l?t*w:0),19.16+h,z+(l>w?t*l:0),tone(pale,0.52+rng()*0.36),rng()*0.12);
    }
  };
  for(let i=0;i<5;i++) {
    const z=21-23*i;
    lowWall(25,z,18,1.05,1.63+rng()*0.81);
    lowWall(51,z,23,1,1.71+rng());
    if(i<4) lowWall(75,z,14,1.2,1.53);
    lowWall(11-i*0.4,z+10,1.45,12+i*0.87,1.43+rng()*0.47);
  }
  // 三窗神庙残壁与层层凿出的拴日石。
  at(-35,31.1,-80);
  g.box(22,1.49,1.5,0,0,0,pale);
  for(const x of [-9,-3,3,9]) g.box(3.24,3.53,1.5,x,1.49,0,tone(pale));
  for(const x of [-6,0,6]) opening(x,1.49,0,2.76,3.53);
  g.box(21.4,1.14,1.6,0,5.6,0,gray);
  c.box(22,6.72,1.6,0,0,0,gray);
  at(-25,31.1,-68,0.38);
  g.ball(3.75,0,-0.3,0,gray,1.38,0.67,1,0);
  g.box(4.52,1.08,3.8,0,1.2,0,pale);
  g.box(2.27,2.32,1.76,0.32,2.27,0,pale);
  c.cyl(2,4.4,4.6,0,0,0,gray,7);

  // 太阳神殿弧墙和朝向山谷的日照窗。
  at(-24,23.4,9);
  for(let i=0;i<=20;i++) {
    const a=(i-10)*0.228,x=Math.sin(a)*7.21,z=Math.cos(a)*7.21;
    const window=i===6||i===11||i===16;
    g.box(1.77,window?2.43:6.5,1.15,x,0,z,tone(pale),a);
    if(window) g.box(1.84,1.84,1.15,x,4.66,z,pale,a);
    c.box(1.77,6.5,1.15,x,0,z,pale,a);
    g.box(1.82,0.53,1.26,x,6.45,z,tone(pale),a);
  }
  rock.ball(2.7,0,0,0,gray,1.28,0.96,1);
  c.cyl(2.7,3.1,2.7,0,0,0,gray);
  at();
  for(let i=0;i<42;i++) {
    const x=-16-rng()*61,z=28+rng()*14,r=0.73+rng()*2.63;
    if(Math.abs(x+33)<7) continue;
    rock.ball(r,x,19.22,z,tone(gray),1.29,0.65+rng(),1,0);
    c.cyl(r,r,r,x,19.2,z,gray,6);
  }
  for(const [x,z,k] of [[-9,-19,1.29],[-12,12,0.83],[9,36,0.93],[87,3,1.22],[-79,-10,1.42]])
    b.plant('round',s.x+x,s.h+19.1,s.z+z,k,rng()*6);
  for(let i=0;i<99;i++) {
    const a=rng()*Math.PI*2,r=132+rng()*38;
    const x=s.x+Math.sin(a)*r,z=s.z+Math.cos(a)*r;
    if(Math.abs(x-s.x)>9 && getSlope(x,z)<1.02 && !nearRoad(x,z,8))
      b.plant('round',x,getHeight(x,z)-0.55,z,0.66+rng()*0.9,a);
  }
  relicMesh(scene,g,'马丘比丘 · 梯田石城和太阳神殿',2);
  relicMesh(scene,rock,'马丘比丘 · 采石场',0);
  relicMesh(scene,turf,'马丘比丘 · 草坡与茅顶',0);
}
