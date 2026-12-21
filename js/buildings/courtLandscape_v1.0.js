/* 五院共用青砖、条石与园池。位置为建筑群局部坐标。 */
'use strict';

// 砖缝按世界坐标排版，接缝处无需叠加第二层路面。按屏幕像素宽度淡出远处的细纹。
function courtStoneMaterial() {
  const material=MAT.clone();
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float stonePaving; varying vec3 tilePos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n tilePos=vec3(position.xz,stonePaving);');
    shader.fragmentShader=`
      varying vec3 tilePos;
      float stoneHash(vec2 p) {
        vec3 t=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        t+=dot(t,t.yzx+33.33);
        return fract((t.x+t.y)*t.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(tilePos.z>.5) {
        vec2 p=tilePos.xy;
        vec2 block=p/vec2(2.5,1.25);
        block.x+=.5*mod(floor(block.y),2.);
        vec2 f=fract(block);
        float tone=stoneHash(floor(block))-.5;
        vec2 edge=min(f,1.-f)*vec2(2.5,1.25);
        float dist=min(edge.x,edge.y);
        float px=max(.001,max(fwidth(p.x),fwidth(p.y)));
        float fade=1.-smoothstep(.09,.65,px);
        float seam=1.-smoothstep(.018-px*.5,.024+px*.5,dist);
        float bevel=1.-smoothstep(.034,.062+px*.45,dist);
        float grain=stoneHash(floor(p*36.))-.5;
        float light=1.+tone*.22*fade+grain*.105*(1.-smoothstep(.014,.05,px));
        light+=fade*(bevel*.17-seam*.72);
        diffuseColor.rgb*=light;
      }
    `);
  };
  return material;
}

function buildCourtStones(scene) {
  const g=new GeoBuilder(),c=CHINA_COURT;
  const base=col(0xb5b8ae),rim=col(0x596461),cream=col(0xe2d8bc);
  // 沿青石铺地的外沿封边，内圈与台基相接，保留原有铺装和通行高度。
  function edge(a,b) {
    const foot=([x,,z])=>[x,Math.min(-.1,getHeight(g.ox+x,g.oz+z)-g.oy-.18),z];
    panel(g,a,foot(a),foot(b),b,rim);
  }
  function plaza(s,w,d,y,dx=0,dz=0) {
    g.at(s.x+dx,s.h+y,s.z+dz);
    const rect=(u,v)=>[[-u,0,-v],[-u,0,v],[u,0,v],[u,0,-v]];
    let outer=rect(w/2,d/2),offset=0;
    for(let i=0;i<4;i++) edge(outer[i],outer[(i+1)%4]);
    for(const [width,tint] of [[.39,rim],[.22,cream],[.14,rim]]) {
      offset+=width;
      const inner=rect(w/2-offset,d/2-offset);
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        panel(g,outer[i],outer[j],inner[j],inner[i],tint);
      }
      outer=inner;
    }
    panel(g,...outer,base);
  }
  function round(s,r,inner,y) {
    const outerRadius=r;
    g.at(s.x,s.h+y,s.z);
    for(const [width,tint] of [[.46,rim],[.22,cream],[.14,rim],[r-inner-.82,base]]) {
      const pt=(i,k)=>[k*Math.sin(i*Math.PI/64),0,k*Math.cos(i*Math.PI/64)];
      for(let i=0;i<128;i++) {
        if(r===outerRadius) edge(pt(i,r),pt(i+1,r));
        panel(g,pt(i,r),pt(i+1,r),pt(i+1,r-width),pt(i,r-width),tint);
      }
      r-=width;
    }
  }
  plaza(SITE.garden,150,130,.13);
  plaza(SITE.garden,5,61.6,.336,-72,-6);
  plaza(SITE.haiyan,96,104,.18,-2);
  plaza(SITE.dashuifa,99,95,.15,0,-2);
  round(SITE.qiniandian,55,44.8,.099);
  round(SITE.pagoda,36.3,20.5,.105);
  // 东南水院的桥头石径接入主路，桥南设回望平台。
  plaza(c,9.2,32.6,.104,178,113.7);
  plaza(c,25,12,.104,178,219);
  const mesh=g.mesh(courtStoneMaterial(),false);
  mesh.geometry.setAttribute('stonePaving',new THREE.Float32BufferAttribute(new Float32Array(g.p.length/3).fill(1),1));
  mesh.name='中式建筑群 · 五院青石铺地';
  pavementIndex(scene).add(mesh.geometry.attributes.position.array);
  scene.add(mesh);
}

const COURT_POOLS=[
  {name:'听松池',x:-46,z:-29,rx:14,rz:12,phase:.34},
  {name:'映枫池',x:45,z:-30,rx:13,rz:11,phase:2.43},
  {name:'涵月池',x:178,z:171,rx:48,rz:32,phase:1.19,bridge:true}
];
function courtPoolRadius(pool,a) {
  const ellipse=1/Math.hypot(Math.cos(a)/pool.rx,Math.sin(a)/pool.rz);
  return ellipse*(1+.097*Math.sin(3*a+pool.phase)+.063*Math.cos(5*a-pool.phase)+.031*Math.sin(8*a));
}

function courtyardBridge(b) {
  b.collision.at(b.ox,b.oy,b.oz);
  const d=b.overhead(),stone=col(0xb8bbb1),pale=col(0xe5dfcc),slate=col(0x67736d);
  const pavers=[0xbac0b6,0xc6c7bd,0xb4b8ae,0xc5c5bb].map(col);
  const height=z=>.12+4.65*(1-(z/42)**2);
  const foot=(side,z,h)=>[side*3.26,height(z)+h,z];
  for(let j=0;j<=28;j++) {
    const z=j*3-42,y=height(z);
    if(j<28) {
      const next=height(z+3),mid=(next+y)/2;
      // 桥面逐跨插值，碰撞高度与可见石板保持一致。
      b.deck(3.002,6.9,0,mid,z+1.5,Math.PI/2,(y-next)/3);
      beam(d,[0,y-.37,z],[0,next-.37,z+3],6.9,slate,.68);
      for(let i=0;i<3;i++) {
        const pt=(side,k)=>[side*3.26,lerp(y,next,k/3),z+k];
        for(let l=0;l<3;l++) {
          const left=(l-1.5)/1.5,right=left+2/3;
          panel(d,pt(left+.009,i+.017),pt(left+.009,i+.983),pt(right-.009,i+.983),pt(right-.009,i+.017),pavers[(j+3*i+l)%4]);
        }
      }
      if(j%4===2) {
        d.box(6.55,mid+.05,1.23,0,-.42,z+1.5,slate);
        d.box(6.84,.43,1.6,0,mid-.99,z+1.5,stone);
      }
    }
    for(const side of [-1,1]) {
      const x=side*3.26;
      d.box(.46,1.83,.46,x,y-.24,z,pale);
      d.cyl(.26,.37,.19,x,y+1.59,z,stone,8);
      d.ball(.28,x,y+1.91,z,pale,1,1.22,1);
      if(j===28) continue;
      for(const h of [.24,1.19]) beam(d,foot(side,z,h),foot(side,z+3,h),.26,pale);
      for(let i=1;i<4;i++) d.box(.14,.96,.14,x,lerp(y,height(z+3),i/4)+.24,z+i*.75,stone);
      b.collision.box(.39,1.76+Math.abs(y-height(z+3)),3,x,Math.min(y,height(z+3))-.14,z+1.5,stone);
    }
  }
}

function buildCourtPools(b,s,scene,beds) {
  const rng=mulberry32(8135);
  for(const pool of COURT_POOLS) {
    const {x,z,bridge,name}=pool,ox=s.x+x,oz=s.z+z;
    const radiusAt=a=>courtPoolRadius(pool,a);
    b.ponds.push({x:ox,z:oz,r:1.2*pool.rx,radiusAt});
    b.at(ox,s.h,oz);
    const d=b.detail(),n=bridge?232:88,pts=[0,0,0],dist=[pool.rz],indices=[];
    const tau=Math.PI*2;
    for(let i=0;i<n;i++) {
      const a=i*tau/n,r=radiusAt(a),u=r*Math.cos(a),v=r*Math.sin(a);
      pts.push(u,0,v);dist.push(0);
      indices.push(0,(i+1)%n+1,i+1);
      if(bridge && Math.abs(u)<4.5) continue;
      const k=.81+rng()*.57;
      d.ball(k,u,.29,v,col([0x75807a,0x8f9185,0x646d66,0x9d9d90][i%4]),1.23,.55+rng()*.39,1.15,0);
      if(i%3===0) d.ball(.67,u,.84,v,col(0x597c42),1.23,.49,.97,0);
      if(i%4===1) beds.reeds(x+u,z+v);
      if(i%4!==2 || rng()<.44) continue;
      for(let j=0;j<5;j++) {
        const t=a+j*.041,r0=radiusAt(t)-1.7-rng()*(bridge?6:2.6);
        const px=r0*Math.cos(t),pz=r0*Math.sin(t);
        if(bridge && Math.abs(px)<4.4) continue;
        d.cyl(.42+rng()*.38,.48,.047,px,.48+j*.013,pz,col(j%2?0x528444:0x78a24e),12);
        if(j || rng()<.2) continue;
        d.cyl(.035,.044,.51,px,.5,pz,col(0x587541),6);
        for(let l=0;l<10;l++) {
          const theta=l*tau/10,h=l%2?.25:.41;
          d.ball(.162,px+h*Math.cos(theta),1.03+.09*(l%2),pz+h*Math.sin(theta),
            col(l%2?0xffc4ce:0xf78aa4),1,1.87,1,1);
        }
        d.ball(.14,px,1.17,pz,P.gold);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geometry.setAttribute('shoreDistance',new THREE.Float32BufferAttribute(dist,1));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    gardenWater(scene,geometry,ox,s.h+.45,oz,name,true);
    if(bridge) courtyardBridge(b);
  }
}

function gardenWater(scene,surface,x,y,z,name,customShore=false) {
  if(!customShore) surface.setAttribute('shoreDistance',new THREE.Float32BufferAttribute(new Float32Array(surface.attributes.position.count).fill(-1),1));
  const mat=new THREE.MeshPhongMaterial({color:0x42877a,side:THREE.DoubleSide,specular:0xb3e1d8,shininess:48});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pondTime=WIND.time;
    shader.vertexShader='attribute float shoreDistance; varying float gardenDepth; varying vec2 gardenXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n gardenXZ=position.xz; gardenDepth=shoreDistance;');
    shader.fragmentShader='varying float gardenDepth; varying vec2 gardenXZ; uniform float pondTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 p=gardenXZ;
      float t=pondTime;
      float shore=min(length(p-vec2(30.,30.))-20.,min(length(p-vec2(50.,20.))-14.,length(p-vec2(20.,48.))-12.));
      float depth=smoothstep(.1,6.,gardenDepth<0.?-shore:gardenDepth);
      vec2 q=p+vec2(sin(p.y*.76+.36*t)+cos(p.x*.54-.4*t),sin(p.x*.94+t*.42))*.43;
      float a=sin(dot(q,vec2(2.1,5.4))-t*1.42)+.6*sin(dot(p,vec2(-2.4,7.3))+t*1.8);
      float b=cos(dot(q,vec2(1.2,-4.7))+t*.95)+.48*cos(dot(p,vec2(3.2,8.43))-t);
      normal=normalize(normal+mat3(viewMatrix)*vec3(.045*a,0.,.045*b));
      float glint=smoothstep(1.67,2.98,a+b);
      diffuseColor.rgb=mix(vec3(.174,.356,.218),vec3(.034,.178,.165),depth);
      diffuseColor.rgb*=.96+.04*b+.045*a+.08*cos(q.x*.46+q.y*.38);
      diffuseColor.rgb+=vec3(.05,.098,.101)*glint;
    `);
  };
  const water=new THREE.Mesh(surface,mat);
  water.position.set(x,y,z);
  water.name='中式园林 · '+name;
  water.receiveShadow=true;
  scene.add(water);
}

// 五院外围按林带补植。保留原有树木，园内花境的树单独定位。
function plantCourtGroves(b) {
  const c=CHINA_COURT,rng=mulberry32(51807);
  const occupied=[];
  for(const trees of b.plants.values()) for(const t of trees) {
    if(courtDistance(t.x,t.z)<=0) occupied.push(t);
  }
  const original=occupied.length;
  function plant(kind,x,z,size,bed=false) {
    const u=c.x+x,v=c.z+z;
    if(nearRoad(u,v,10) || courtDistance(u,v)>-8) return false;
    // 宽冠之间容许少量交叠，树干与现有植株保持间距。
    if(occupied.some(t=>(t.x-u)**2+(t.z-v)**2<(3.25*(size+t.s))**2)) return false;
    if(!bed) {
      if(Math.abs(x)<81 && Math.abs(z)<71) return false;
      if(Math.hypot(x+150,z+22)<42 || Math.hypot(x-178,z+24)<62) return false;
      if(Math.abs(x+125)<56 && Math.abs(z-162)<54) return false;
      if(Math.abs(x-38)<55 && Math.abs(z-174)<59) return false;
      if(Math.abs(x-178)<21 && z>25) return false;
      if(Math.abs(z-92)<15 || (Math.abs(x+42)<15 && z>210)) return false;
      for(const pool of COURT_POOLS) {
        const dx=x-pool.x,dz=z-pool.z;
        if(Math.hypot(dx,dz)<courtPoolRadius(pool,Math.atan2(dz,dx))+5) return false;
      }
    }
    const tree=b.plant(kind,u,getHeight(u,v)+(bed?.28:-.16),v,size,rng()*Math.PI*2);
    occupied.push(tree);
    return true;
  }
  for(const [x,z,kind,k] of [[-61,45,'cherry',.83],[-44,48,'round',.98],
    [-32,39,'cherry',.84],[-15,38,'maple',.78],[-30,20,'round',.82],
    [-46,-56,'cherry',.92],[20,-55,'cypress',.81],[60,55,'cherry',.86]]) {
    plant(kind,x,z,k,true);
  }
  // 山寺以松柏为主，祈年殿外以阔叶树衬柏树，南墙和池畔点缀花树。
  const hill=['pine','cypress','pine','round','maple'];
  const shade=['round','birch','round','pine','cypress','maple'];
  const bloom=['cherry','round','maple','round','cherry','birch'];
  for(const [x0,x1,z0,z1,count,kinds] of [
    [-232,-82,-119,69,81,hill],[-81,94,-120,-73,46,shade],
    [83,289,-120,71,102,shade],[-134,-81,17,70,20,bloom],
    [-232,-55,109,245,45,hill],[-26,127,111,245,48,bloom],
    [126,289,111,245,95,shade],[115,282,226,245,26,bloom]
  ]) {
    let added=0;
    for(let j=0;j<count*12 && added<count;j++) {
      const x=lerp(x0,x1,rng()),z=lerp(z0,z1,rng());
      const kind=kinds[Math.floor(rng()*kinds.length)];
      const size=(kind==='cherry'?.81:1)+rng()*.64;
      if(plant(kind,x,z,size)) added++;
    }
  }
  b.courtGroveCount=occupied.length-original;
}
