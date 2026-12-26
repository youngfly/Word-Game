/* 火山岛北岸摩艾、雨林阶梯神庙和高地石城。局部 +Z 为正门。 */
'use strict';

// 世界坐标石材，按主法向选取纹理平面，倾斜台基和石屋共用。远景逐渐滤去细缝。
function relicMesh(scene,g,name,masonry) {
  const material=new THREE.MeshStandardMaterial({roughness:.86,side:THREE.DoubleSide,vertexColors:true});
  material.customProgramCacheKey=()=>'relic-'+masonry;
  if(THREE.TSL) material.userData.relic=masonry||0;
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
  const rng=mulberry32(7219), group=new GeoBuilder(),outline=new GeoBuilder();
  const basalt=col(0x514a41);
  b.at(s.x,s.h,s.z);
  b.add(frustumGeo(145,15,140,10,2.25),basalt);
  const detail=b.detail();
  const weather=mulberry32(5321);
  // 顺着台基的收分逐层砌石，两面的缝隙错开，压顶石略挑出。
  for(const side of [-1,1]) for(let row=0;row<4;row++) {
    const half=71.7-row*.55,cap=row===3;
    for(let left=-half;left<half;) {
      let right=Math.min(half,left+1.35+weather()*2.15);
      if(half-right<1) right=half;
      detail.bevel(right-left-.028,cap ? .37 : .64,cap?1.44:1.14,(left+right)/2,
        row*.64-.015,side*(7.19-row*.71+weather()*.11),
        basalt.clone().multiplyScalar((cap?1.13:.72)+weather()*.58));
      left=right;
    }
  }
  // 石台前铺设由大到小的卵石，向草地渐疏。
  for(let row=0;row<8;row++) for(let x=-71;x<71;x+=.85+weather()*.5) {
    if(weather()<.012*row*row) continue;
    detail.ball(.43+weather()*.19,x,-.08,7.78+row*.76+weather()*.24,
      basalt.clone().multiplyScalar(.68+weather()*.97),1.22,.42,.92,0);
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
    outline.at(s.x+x,y,z,yaw,k);
    const sculpt=new GeoBuilder(), N=72;
    const jaw=.91+.16*weather(), noseLength=.86+.27*weather();
    const eyeLevel=8.33+.16*weather(), lipLevel=6.26+.2*weather();
    const browDepth=.33+.16*weather(), wear=.016+.035*weather();
    const handSurface=(u,v)=>.07+1.13*Math.sqrt(Math.max(0,1-(u/1.69)**2))-.12*(1.4-v);
    let previous,coarse;
    for(let j=0;j<sections.length-1;j++) {
      const a=sections[j],p=sections[j+1],steps=Math.ceil((p[0]-a[0])/(a[0]>5 ? .058 : .18));
      for(let step=0;step<=steps;step++) {
        if(j && !step) continue;
        const [v,rx,rz,offset]=a.map((n,l)=>lerp(n,p[l],step/steps));
        const ring=[];
        for(let m=0;m<N;m++) {
          const t=m*2*Math.PI/N,u=rx*Math.sin(t)*(1+(jaw-1)*bell((v-5.9)/.85)),w=Math.abs(u);
          let depth=offset+rz*Math.cos(t),shade=.73+.27*smoothstep(0,.95,v);
          const f=smoothstep(0.04,0.65,Math.cos(t));
          if(v>5.25) {
            const socket=v-eyeLevel+.22*w;
            const eye=bell((w-.58)/.41)*bell(socket/.32);
            const brow=bell((socket-.46+.14*w)/.26);
            const nose=bell(u/(.215+.078*(8.7-v)))*smoothstep(6.94,7.17,v)*(1-smoothstep(8.57,8.98,v));
            const lip=v-lipLevel+.26*w*w, mouth=bell(lip/.059)*bell(u/.61);
            const nostril=bell((v-7.074)/.078)*bell((w-.255)/.105);
            const chin=bell((v-5.76)/.24)*bell(u/.78);
            depth+=f*(browDepth*brow-.41*eye+nose*noseLength*(.42+(8.58-v)*.29)
              +.12*chin-.13*nostril-.061*bell(u/.095)*bell((v-6.78)/.21)
              +0.26*bell((w-0.31)/0.19)*bell((v-7.13)/0.18)
              +bell(u/0.53)*(0.19*bell((lip-0.1)/0.126)+0.12*bell((lip+0.1)/0.115))
              -0.096*mouth+0.13*bell((w-0.78)/0.36)*bell((v-7.6)/0.5));
            shade-=f*(eye*.69+mouth*.72+.55*nostril+.16*bell((v-5.5)/.12));
          } else {
            const collar=bell((v-4.18-.19*w)/.14)*bell((w-.7)/.65);
            const arm=bell((w-1.36)/.1)*smoothstep(1,1.8,v)*(1-smoothstep(3.5,4.3,v));
            depth+=f*(.095*collar-.092*arm+.12*bell((w-.71)/.54)*bell((v-3.63)/.45)-.09*bell(u/.11)*bell((v-1.36)/.12));
            shade-=f*(.29*arm+.17*bell((v-3.23)/.12)*bell((w-.71)/.55));
          }
          const grain=vnoise(3*u+i,3*v)-.5;
          ring.push([u*width,v,depth+wear*grain,shade*(1+.14*grain)]);
        }
        // 远景仍沿同一组头颈截面取样，不提交眼窝、指节等细密雕刻。
        if(!step || step===steps){
          if(coarse) for(let m=0;m<N;m+=6){
            const next=(m+6)%N;
            panel(outline,coarse[m],coarse[next],ring[next],ring[m],stone);
          }
          coarse=ring;
        }
        if(previous) for(let m=0;m<N;m++) {
          const next=(m+1)%N, q=ring[m],tint=stone.clone().multiplyScalar((q[3]+previous[m][3])*0.5);
          panel(sculpt,previous[m],previous[next],ring[next],q,tint);
        }
        previous=ring;
      }
    }
    for(let m=1;m<N-1;m++) sculpt.tri(previous[0],previous[m],previous[m+1],stone);
    const line=(points,r,color=stone)=>sculpt.add(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(([u,v,w])=>new THREE.Vector3(u*width,v,w))),12,r,7,false),color);
    for(const side of [-1,1]) {
      const ear=1.125*side*width;
      sculpt.ball(1,ear,7.73,-0.21,stone,0.17,1.21,0.4,2);
      sculpt.ball(1,ear+side*0.122,7.81,-0.18,stone.clone().multiplyScalar(0.53),0.065,0.91,0.23);
      line([[1.22*side,6.74,-0.04],[1.27*side,8.45,0.04],[1.22*side,8.79,-0.27],[1.23*side,8.32,-0.5],[1.25*side,6.68,-0.31]],0.078);
      line([[side*1.39,4.07,.43],[side*1.56,3.34,.4],[side*1.55,1.51,.46],[side*1.29,.89,.68],[side*.99,.72,.84]],.218);
      for(let n=0;n<5;n++) {
        const h=.53+.113*n,tip=.23+.056*(2-n)**2;
        line([[1.12,h+.07],[.84,h-.028],[.64,h-.12],[tip,h-.19]].map(
          ([u,v])=>[side*u,v,handSurface(u,v)+.018]),.066);
      }
    }
    if(hat) {
      const red=col(0x873f2b);
      outline.cyl(1.44,1.5,1.95,0,9.68,0,red,12);
      outline.cyl(.8,1.02,.45,0,11.62,0,red,10);
      // 红色火山渣石冠，磨圆下缘，顶部收成偏心的发髻。
      let last;
      for(const [h,r] of [[9.68,1.31],[9.8,1.48],[11.42,1.56],[11.61,1.46],[11.68,1.02],[11.98,.91],[12.07,.79],[12.07,0]]) {
        const rim=[];
        for(let n=0;n<36;n++) {
          const t=n*Math.PI/18,radius=r*(1+.018*Math.sin(5*t)+.012*Math.sin(9*t+h));
          rim.push([radius*Math.sin(t)+.045*(h-10),h,-.04+radius*Math.cos(t)*.96]);
        }
        if(last) for(let n=0;n<36;n++) {
          const m=(n+1)%36,tint=red.clone().multiplyScalar(.82+.3*weather());
          if(r) panel(sculpt,last[n],last[m],rim[m],rim[n],tint);
          else sculpt.tri(last[n],last[m],rim[n],tint);
        }
        else for(let n=0;n<36;n++) sculpt.tri(rim[n],[0,h,0],rim[(n+1)%36],red);
        last=rim;
      }
    }
    const geom=sculpt.geometry();
    const color=geom.attributes.color.array;
    const from=group.c.length;
    group.add(geom,P.white,group.xf(0,0,0,0,0,0,k,k,k));
    for(let l=0;l<color.length;l++) group.c[from+l]=color[l];
    b.collision.at(s.x+x,y,z,yaw).cyl(k*1.08,k*1.52,(hat?12.1:9.85)*k,0,0,0,basalt,10);
  }
  const statues=relicMesh(scene,group,'汤加里基 · 十五尊摩艾',0);
  addIslandLevels(scene,statues,statues.geometry.boundingSphere,[[760,outline.geometry()]]);
  // 风化浮石与旱草成簇，石台正前方保留一条平坦通路。
  const tufts=[],grass=new GeoBuilder();
  for(let j=0;j<12;j++) {
    const a=2.4*j,r=0.11+0.35*rng(),u=Math.sin(a),v=Math.cos(a);
    grass.tri([r*u-0.08*v,0,r*v+0.08*u],[r*u+0.08*v,0,r*v-0.08*u],
      [u*(r+0.35),0.49+0.61*rng(),v*(r+0.35)],col(j%3===0?0xcbac57:0x87933d));
  }
  for(let i=0;i<58;i++) {
    const x=s.x+rng()*244-122,z=s.z+rng()*146-73;
    if(getHeight(x,z)<6 || (Math.abs(x-s.x)<79 && z>s.z-14 && z<s.z+20)
      || (z>s.z && Math.abs(x-s.x)<15)) continue;
    if(Math.abs(x-s.x)>80 && rng()<0.38)
      b.at(x,getHeight(x,z)-0.35,z).ball(0.91+rng()*2.1,0,0,0,basalt,1.6,0.73,1,0);
    for(let j=0;j<16;j++) {
      const u=x+rng()*10-5,v=z+rng()*10-5;
      tufts.push({x:u,z:v,y:getHeight(u,v)-0.07,s:0.53+rng()*0.85,ry:rng()*6.28,tint:0.74+rng()*0.4});
    }
  }
  scatter(scene,grass.geometry(),windBend(MAT.clone(),true),tufts,[],null,440);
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
    b.deck(run*k,12.95*k,0,H*k/2,(foot-run/2)*k,Math.PI/2,H/run,91,.024*k);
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
    b.deck(len,width,x,(high+low)/2,(front+back)/2,Math.PI/2,(high-low)/len,n,.005);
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
  // 住宅单独使用固定随机序列，细部增减不改变后续地块和植被。
  const blocks=new GeoBuilder(),wood=new GeoBuilder(),straw=new GeoBuilder();
  const timber=col(0x68472f),clay=col(0xa65b36),joint=col(0x514f42);
  const granite=[0xa79e89,0x9d9989,0x87887a,0xb5ad9c,0x918b7b].map(k=>col(k));
  function house(x,h,z,w,d,a=0,roof=false,ruin=false) {
    at(x,h,z,a);
    for(const part of [blocks,wood,straw]) part.at(s.x+x,s.h+h,s.z+z,a);
    const rand=mulberry32(Math.round(563*x+719*z)),side=w/2,end=d/2;
    const high=ruin?4.32:6.08,crown=w*(roof ? .51 : .44);
    const shade=()=>granite[Math.floor(rand()*granite.length)];
    // 一面墙使用自己的水平轴和外法向，砌块外缘削角、内面齐平。
    function facade(sign,long){
      const L=long?end-.51:side;
      const point=(u,y,t)=>long?[sign*(side-.5+t),y,u]:[u,y,sign*(end+t)];
      function stone(l,r,y,Y,l2=l,r2=r,color=shade(),depth=.55+rand()*.115){
        const bevel=Math.min(.085,(r-l)*.11,(Y-y)*.16);
        const ring=(t,k)=>[point(l+k,y+k,t),point(r-k,y+k,t),
          point(r2-k,Y-k,t),point(l2+k,Y-k,t)];
        const back=ring(-.5,0),edge=ring(depth-.095,0),face=ring(depth,bevel);
        panel(blocks,...back,color);
        panel(blocks,...face,color);
        for(let j=0;j<4;j++){
          const n=(j+1)%4;
          panel(blocks,back[j],back[n],edge[n],edge[j],color);
          panel(blocks,edge[j],edge[n],face[n],face[j],color);
        }
      }
      function course(l,r,y,Y,l2=l,r2=r){
        const count=Math.max(1,Math.round((r-l)/((y<1?2.56:1.95)+rand()*.45)));
        let u=l,v=l2;
        for(let i=1;i<=count;i++){
          const t=i===count?1:(i+rand()*.32-.16)/count;
          const U=lerp(l,r,t),V=lerp(l2,r2,t)+(i<count?(rand()-.5)*Math.min(.31,(r2-l2)/count*.44):0);
          stone(u,U,y,Y,v,V);
          u=U;v=V;
        }
      }
      const front=!long&&sign===1;
      // 梯形门窗自下而上收窄，过梁横跨开口，背面和侧面都能看到窗洞。
      const n=front?1:long?(d>=16?2:1):w>=14?3:2;
      const span=2*L/n,base=front?0:1.82,top=front?4.21:3.64;
      const half=y=>(front?1.78:1.09)*(1-.21*(y-base)/(top-base));
      if(!front){
        course(-L,L,0,1.02);
        course(-L,L,1.02,base);
      }
      const rows=front?5:2;
      for(let j=0;j<rows;j++){
        const y=lerp(base,top,j/rows),Y=lerp(base,top,(j+1)/rows);
        let lo=-L,hi=-L;
        for(let k=0;k<n;k++){
          const mid=-L+(k+.5)*span;
          course(lo,mid-half(y),y,Y,hi,mid-half(Y));
          lo=mid+half(y);hi=mid+half(Y);
        }
        course(lo,L,y,Y,hi,L);
      }
      let start=-L;
      for(let k=0;k<n;k++){
        const mid=-L+(k+.5)*span,t=half(top)+.61;
        course(start,mid-t,top,top+.68);
        stone(mid-t,mid+t,top,top+.68,mid-t,mid+t,pale,.74);
        start=mid+t;
        if(!front) blocks.box(long ? .44 : 2.62,.22,long ? 2.62 : .44,...point(mid,base-.21,.62),gray);
      }
      course(start,L,top,top+.68);
      if(ruin){
        for(let u=-L;u<L-.1;u+=1.37){
          const edge=Math.min(u+1.37,L);
          if(rand()>.29) stone(u,edge,top+.68,top+.92+rand()*.85,u,edge,rand()<.26?moss:shade());
        }
      }else{
        if(!front) course(-L,L,top+.68,5.14);
        course(-L,L,front?top+.68:5.14,high);
      }
      if(front){
        for(const dir of [-1,1]) c.box(side-1.49,high,1.1,dir*(side+1.49)/2,0,end,gray);
        c.box(3.02,high-top+.68,1.1,0,top,end,gray);
      }else if(long) c.box(1.1,high,2*L,sign*(side-.5),0,0,gray);
      else c.box(w,high,1.1,0,0,-end,gray);
      if(long||ruin) return;
      // 山墙逐层缩进，山脊石和外挑栓石压住两边的细砌面。
      const courses=Math.ceil(crown/.92);
      for(let i=0;i<courses;i++){
        const y=high+crown*i/courses,Y=high+crown*(i+1)/courses;
        const u=L*(1-i/courses),v=Math.max(.24,L*(1-(i+1)/courses));
        course(-u,u,y,Y,-v,v);
        if(i%2===0 && u>2) for(const dir of [-1,1]){
          const X=dir*(u-1.48);
          blocks.box(.54,.45,1.86,X,y+.15,sign*(end+.24),gray);
          wood.box(.35,.24,.14,X,y+.25,sign*(end+1.19),timber);
        }
      }
    }
    for(const sign of [-1,1]){
      facade(sign,false);facade(sign,true);
    }
    // 门框外层另砌内收踏口，突出过梁和底部基石。
    for(const dir of [-1,1]){
      for(let i=0;i<5;i++){
        const bottom=i*.842;
        const X=dir*(2.12-(i+.5)*.074);
        blocks.box(.69,.82,.34,X,bottom,end+.693,i===0?gray:pale);
      }
      blocks.box(1.18,.49,.59,dir*2.38,0,end+.65,gray);
      blocks.box(.63,.39,.49,dir*1.79,3.82,end+.68,gray);
    }
    blocks.box(4.68,.64,.38,0,4.21,end+.75,pale);
    // 夯土地面、门槛、靠墙石台及储藏陶罐，保持屋内中线畅通。
    turf.box(w-1.98,.12,d-1,0,-.07,0,col(0x967953));
    blocks.box(3.55,.19,1.49,0,-.07,end,pale);
    for(let i=0;i<3;i++) blocks.box(1.11,.12,.78,(i-1)*1.14,-.035,end+1.16,shade());
    for(const sign of [-1,1]){
      const X=sign*(side-1.67);
      for(let j=0;j<3;j++) blocks.box(1.35,.69,1.44,X,.05,j*1.48-end+1.43,shade());
      c.box(1.35,.74,4.43,X,0,2.91-end,gray);
      if(roof){
        wood.ball(.73,X,1.39,2.68-end,clay,.81,1,.81,1);
        wood.cyl(.29,.39,.35,X,1.96,2.68-end,clay,12);
        wood.cyl(.34,.31,.1,X,2.3,2.68-end,eaves,12);
        wood.cyl(.24,.24,.025,X,2.4,2.68-end,joint,12);
      }
    }
    const ridge=high+crown+.28;
    if(roof){
      beam(wood,[0,ridge,-end-1.31],[0,ridge,end+1.31],.46,timber);
      for(let i=0;i<=5;i++){
        const v=lerp(-end-.76,end+.76,i/5);
        beam(wood,[-side,high,v],[side,high,v],.27,timber);
        for(const sign of [-1,1]) beam(wood,[0,ridge,v],[sign*(side+1),high-.64,v],.32,timber);
      }
      // 分层覆草，沿坡面压绳，檐口草束各自伸出少许。
      for(const sign of [-1,1]){
        const slope=(t,v,lift=0)=>[sign*(side+1.21)*t,ridge+.49-(crown+1.15)*t+lift,v];
        beam(straw,slope(0,0),slope(1,0),d+2.3,eaves,.67);
        for(let j=0;j<4;j++){
          const t=j*.25;
          for(let v=-end-1.03;v<end+1.1;v+=.32){
            const len=t+.264+rand()*(j===3?.045:.015);
            const lift=.53+rand()*.105;
            beam(straw,slope(t,v,.36),slope(len,v,lift),.322,tone(eaves,.69+rand()*.58),.26);
            if(j===3) beam(straw,slope(len-.055,v,lift+.05),slope(len+.02+rand()*.025,v,lift-.11),.19,eaves,.16);
          }
          beam(wood,slope(t+.15,-end-1.08,.72),slope(t+.15,end+1.08,.72),.16,timber);
        }
        for(let i=0;i<=5;i++){
          const v=lerp(-end-.8,end+.8,i/5);
          beam(wood,slope(0,v,.71),slope(1,v,.71),.13,timber);
        }
      }
      for(let i=0;i<3;i++){
        const u=(i-1)*.32,y=ridge+(i===1?1.39:1.18);
        beam(straw,[u,y,-end-1.22],[u,y,end+1.22],.41,eaves,.38);
      }
      for(let i=0;i<=8;i++) wood.box(1.14,.77,.14,0,ridge+.86,lerp(-end-1,end+1,i/8),timber);
    }else if(ruin){
      for(const sign of [-1,1]) for(let i=0;i<9;i++){
        const u=sign*(side-1.5-rand()*1.3),v=(rand()-.5)*(d-2);
        blocks.box(.47+rand()*.48,.2+rand()*.44,.51+rand()*.27,u,.05,v,shade(),rand()*1.6);
      }
    }
    b.flight.box(w,ruin?5.92:ridge+(roof?1.47:0),d,0,0,0,gray);
  }
  for(let row=0;row<6;row++) {
    for(let i=0;i<(row===5?2:3);i++) {
      const x=25+22*i+Math.sin(row*2)*3;
      house(x,19.2,32-23*row+2*rng(),12+3*rng(),13+4*rng(),
        (i===1?-Math.PI/2:0)+0.12*Math.cos(row),(row===0||row===2)&&i===2||row===4&&i===0,(row+i)%3===0);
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
    // 在正对石屋的围墙上留出院门，按该排房子的横向偏移定位。
    const entrance=25+Math.sin((i+1)*2)*3;
    function courtyard(left,right,gate,depth,height){
      const a=gate-2.65,b=gate+2.65;
      if(a-left>1) lowWall((left+a)/2,z,a-left,depth,height);
      if(right-b>1) lowWall((right+b)/2,z,right-b,depth,height);
    }
    courtyard(16,34,entrance,1.05,1.63+rng()*.81);
    lowWall(51,z,23,1,1.71+rng());
    if(i<4) courtyard(68,82,entrance+44,1.2,1.53);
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
  relicMesh(scene,blocks,'马丘比丘 · 凿石民居',0);
  relicMesh(scene,wood,'马丘比丘 · 屋架与器物',0);
  relicMesh(scene,straw,'马丘比丘 · 守望屋草束',0);
  relicMesh(scene,rock,'马丘比丘 · 采石场',0);
  relicMesh(scene,turf,'马丘比丘 · 草坡与茅顶',0);
}
