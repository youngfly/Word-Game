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

// 五院青石灯。半径以六角外接圆为准，每一面都留有真实的圆窗和内退的灯纸。
function courtLanternGeometry(fine){
  const g=new GeoBuilder(),sixth=Math.PI/3;
  const stone=col(0x908f82),edge=col(0xaaa797),shade=col(0x635f53),recess=col(0x514e42);
  const cap=col(0x64665f),lip=col(0x808078),soot=col(0x41433d),bronze=col(0x483624);
  function turn(profile,color,n=fine?28:10){
    const points=profile.map(([r,y])=>new THREE.Vector2(r,y));
    const surface=new THREE.LatheGeometry(points,n);
    g.add(surface,color,g.xf(0,0,0,n===6?sixth/2:0));
  }
  // 六角须弥座、鼓形柱础、收分柱身和两层承盘。
  turn([[0,-.08],[.76,-.08],[.81,.025],[.81,.18],[.77,.225],[.73,.225]],stone,6);
  turn([[.74,.222],[.74,.247],[.685,.25],[.49,.477],[.39,.495]],shade,6);
  turn(fine?[[.36,.46],[.412,.48],[.44,.514],[.44,.55],[.408,.584],[.35,.59],
    [.39,.618],[.393,.65],[.36,.68],[.316,.695],[.288,1.45],[.31,1.458],[.31,1.5],
    [.345,1.515],[.376,1.567],[.37,1.61],[.292,1.65],[.298,1.71]]:
    [[.42,.45],[.42,.63],[.32,.68],[.29,1.47],[.37,1.56],[.3,1.72]],stone);
  turn([[.28,1.67],[.4,1.73],[.58,1.79],[.736,1.914],[.756,1.96]],shade,6);
  turn([[.72,1.925],[.807,1.975],[.807,2.173],[.767,2.218],[0,2.218]],stone,6);
  turn([[.55,2.218],[.604,2.24],[.604,2.288],[.571,2.306],[.571,2.34]],edge,6);
  turn([[.567,3.104],[.609,3.132],[.609,3.195],[.7,3.23],[.7,3.28]],shade,6);
  if(fine){
    turn([[.315,.7],[.321,.713],[.321,.731],[.315,.735]],edge);
    turn([[.29,1.405],[.3,1.412],[.3,1.429],[.289,1.436]],shade);
    turn([[.73,1.934],[.794,1.96],[.798,1.974]],edge,6);
  }
  // 六瓣攒尖顶。檐口中央下垂，脊线向角上挑出，檐下封底。
  const rows=fine?[[.16,3.894],[.31,3.857],[.44,3.795],[.57,3.65],[.71,3.48],
    [.844,3.391],[.963,3.351],[1.072,3.35],[1.146,3.37]]:[[.16,3.894],[.47,3.78],[.79,3.42],[1.146,3.37]];
  const columns=fine?10:4;
  function tile([r,y],t){
    const rise=Math.pow(Math.abs(t),3.2)*Math.pow(r/1.146,2.2);
    return [r*.5*t,y+.168*rise,r*Math.cos(sixth/2)];
  }
  for(let i=0;i<6;i++){
    g.at(0,0,0,i*sixth);
    for(let j=0;j<columns;j++){
      const u=j*2/columns-1,v=(j+1)*2/columns-1;
      for(let k=1;k<rows.length;k++){
        const a=rows[k-1],b=rows[k];
        panel(g,tile(a,u),tile(b,u),tile(b,v),tile(a,v),cap);
      }
      const a=tile(rows.at(-1),u),b=tile(rows.at(-1),v);
      const under=p=>[p[0]*.976,p[1]-.102,p[2]*.976];
      const bevel=p=>[p[0]*1.008,p[1]-.022,p[2]*1.008];
      panel(g,a,bevel(a),bevel(b),b,lip);
      panel(g,bevel(a),under(a),under(b),bevel(b),cap);
      g.tri(under(a),[0,3.151,0],under(b),soot);
    }
    if(fine){
      for(let k=1;k<rows.length;k++){
        const crown=(r,side)=>{const p=tile(r,side);p[1]+=.023;return p;};
        const a=rows[k-1],b=rows[k];
        panel(g,tile(a,.915),tile(b,.915),crown(b,1),crown(a,1),lip);
        panel(g,crown(a,-1),crown(b,-1),tile(b,-.915),tile(a,-.915),cap);
      }
      // 翘角上的滴水瓦当。
      g.at(0,0,0,(i+.5)*sixth);
      g.ball(.078,0,3.475,1.135,cap,1,1.08,.43,1);
      g.ball(.041,0,3.475,1.165,lip,1,1,.3,1);
      g.at(0,0,0,i*sixth);
      // 承盘的回纹边框与连菱纹。
      g.box(.651,.142,.01,0,2.005,.699,recess);
      g.box(.611,.109,.012,0,2.021,.705,edge);
      g.box(.586,.087,.012,0,2.032,.712,shade);
      for(let j=-3;j<=3;j++){
        const u=j*.079;
        for(const s of [-1,1]){
          beam(g,[u-.04,2.075,.721],[u,2.075+s*.031,.721],.011,edge);
          beam(g,[u,2.075+s*.031,.721],[u+.04,2.075,.721],.011,edge);
        }
      }
      // 斜座上的如意卷草，沿石面起伏。
      const scroll=(u,y)=>[u,y,.602-.742*(y-.25)];
      for(const s of [-1,1]){
        let last=scroll(0,.407);
        for(let j=0;j<=13;j++){
          const a=2.64+j*.46,r=.099-.0056*j;
          const p=scroll(s*(.149+r*Math.cos(a)),.354+r*Math.sin(a)*.78);
          beam(g,last,p,.023,stone);
          last=p;
        }
      }
    }

    const face=.4945,y=2.726,n=fine?32:12;
    const ring=(a,r,z)=>[Math.cos(a)*r,y+Math.sin(a)*r*1.13,z];
    function wall(a){
      const x=Math.cos(a),h=Math.sin(a),r=1/Math.max(Math.abs(x),Math.abs(h));
      return [.286*r*x,y+.389*r*h,face];
    }
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
      panel(g,wall(a),wall(b),ring(b,.233,face),ring(a,.233,face),stone);
      panel(g,ring(a,.233,face),ring(b,.233,face),ring(b,.213,.484),ring(a,.213,.484),edge);
      panel(g,ring(a,.213,.484),ring(b,.213,.484),ring(b,.213,.44),ring(a,.213,.44),recess);
    }
    if(fine){
      for(const s of [-1,1]){
        g.box(.044,.771,.046,s*.255,2.342,.503,edge);
        g.box(.465,.037,.037,0,y+s*.34-.0185,.507,edge);
        // 窗内铜棂，中央攒成六角，端头埋进窗洞。
        g.box(.013,.484,.016,s*.058,y-.242,.463,bronze);
        for(const k of [-1,1]){
          beam(g,[s*.058,y,.463],[s*.17,y+k*.156,.463],.014,bronze);
        }
      }
      g.box(.443,.015,.017,0,y-.0075,.464,bronze);
      for(const s of [-1,1]) g.box(.233,.012,.016,0,y+s*.079-.006,.462,bronze);
    }
  }
  g.at(0,0,0);
  // 宝珠、覆莲、束腰，分别收出轮廓。
  turn([[0,3.856],[.25,3.856],[.25,3.907],[.18,3.968],[.17,4.026],[.2,4.07],
    [.155,4.14],[.132,4.171],[.189,4.2],[.21,4.255],[.188,4.323],[.117,4.39],
    [.056,4.43],[.068,4.467],[.047,4.514],[0,4.532]],cap);
  if(fine) for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    g.ball(.087,.172*Math.sin(a),4.074,.172*Math.cos(a),lip,.86,1.08,.86,1);
  }
  // 最后一次写入六面灯纸，单独标记发光范围，不让夜光盖住石框及铜棂。
  const start=g.p.length/3;
  g.cyl(.519,.519,.627,0,2.414,0,col(0xffe1ab),6,sixth/2);
  const geo=g.geometry(),paper=new Uint8Array(geo.attributes.position.count);
  paper.fill(1,start);
  geo.setAttribute('paper',new THREE.BufferAttribute(paper,1));
  return geo;
}

function courtLanternMaterial(){
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.courtNight=metroNight;
    shader.uniforms.courtGrain=SAND.noise;
    shader.vertexShader='attribute float paper; varying vec4 lampPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n lampPos=vec4(position,paper);');
    shader.fragmentShader='uniform sampler2D courtGrain; uniform float courtNight; varying vec4 lampPos;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 lp=lampPos.xyz;
        // 按面法线混合三向石粒，柱身和檐口都保持同样的颗粒尺度。
        vec3 weight=abs(cross(dFdx(lp),dFdy(lp)));
        weight*=weight;
        weight/=max(1.e-18,dot(weight,vec3(1.)));
        vec3 pores=texture2D(courtGrain,lp.zy*.51).rgb*weight.x
                  +texture2D(courtGrain,lp.xz*.51).rgb*weight.y
                  +texture2D(courtGrain,lp.xy*.51).rgb*weight.z-.5;
        float stain=texture2D(courtGrain,(lp.xy+lp.z*vec2(.71,-.33))*.19).g-.5;
        float weathering=1.+pores.r*.73+pores.g*.51+stain*.32-.24*smoothstep(.25,.435,-pores.r);
        float damp=(1.-smoothstep(0.,.8,lp.y))*smoothstep(-.1,.24,stain+.2*pores.g);
        diffuseColor.rgb*=weathering*mix(vec3(1.),vec3(.65,.74,.52),damp);
        // 檐下与承盘下方的反照比朝天石面暗。
        float underEave=smoothstep(2.75,3.25,lp.y)*(1.-smoothstep(3.25,3.36,lp.y));
        diffuseColor.rgb*=1.-.36*underEave-.24*smoothstep(1.36,1.83,lp.y)*(1.-smoothstep(1.86,1.98,lp.y));
      `).replace('#include <output_fragment>',`
        if(lampPos.w>.5){
          float radius=length(vec2(sqrt(max(0.,dot(lp.xz,lp.xz)-.202)),lp.y-2.725));
          float center=1.-smoothstep(.015,.26,radius);
          vec3 amber=mix(vec3(1.55,.68,.12),vec3(4.,2.87,1.07),center);
          outgoingLight=mix(vec3(.95,.61,.25)*(.72+.28*center),amber,courtNight)*(1.+pores.g*.15);
        }else{
          float spill=1.-smoothstep(.18,.69,abs(lp.y-2.72));
          outgoingLight+=vec3(.24,.104,.024)*spill*courtNight*diffuseColor.rgb;
        }
        #include <output_fragment>`);
  };
  return mat;
}

function buildCourtLanterns(b,scene){
  const material=courtLanternMaterial(),near=courtLanternGeometry(true),far=courtLanternGeometry(false);
  const group=new THREE.Group();
  group.name='中式园林 · 六角石灯';
  scene.add(group);
  // 每处路口共用一次实例绘制，远处只保留灯窗、分层台座和翘檐轮廓。
  function cluster(x,z,offsets,k,platform){
    const lod=new THREE.LOD();
    lod.position.set(x,platform??getHeight(x,z),z);
    const matrices=[];
    for(const [u,v] of offsets){
      const wx=x+u,wz=z+v,h=platform??getHeight(wx,wz);
      matrices.push(new THREE.Matrix4().makeScale(k,k,k).setPosition(u,h-lod.position.y,v));
      const c=b.collision.at(wx,h,wz,0,k);
      c.cyl(.76,.8,.48,0,0,0,P.stone,6,Math.PI/6);
      c.cyl(.31,.37,1.42,0,.46,0,P.stone,8);
      c.cyl(.68,.8,1.43,0,1.85,0,P.stone,6,Math.PI/6);
      c.cyl(.22,1.13,.64,0,3.25,0,P.stone,6,Math.PI/6);
      c.cyl(.07,.24,.64,0,3.89,0,P.stone,8);
      // 内芯同时给全岛光照图登记周围地面反光。
      GLOW.at(wx,h,wz,0,k).box(.32,.42,.32,0,2.52,0,P.white);
    }
    for(const [geo,range] of [[near,0],[far,115]]){
      const mesh=new THREE.InstancedMesh(geo,material,matrices.length);
      matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.name=range?'石灯 · 远景':'石灯 · 近景';
      mesh.castShadow=mesh.receiveShadow=true;
      lod.addLevel(mesh,range);
    }
    group.add(lod);
  }
  const c=CHINA_COURT;
  for(const [x,z] of [[-205,92],[-150,92],[-42,92],[0,92],[105,92],[178,92],[-42,225],[-125,225]])
    cluster(c.x+x,c.z+z,[[-8.3,-8.3],[-8.3,8.3],[8.3,-8.3],[8.3,8.3]],1);
  const q=SITE.qiniandian,p=SITE.pagoda;
  cluster(q.x,q.z+62.5,[[-7,-6.5],[-7,6.5],[7,-6.5],[7,6.5]],.9);
  // 山寺上层台面半径 17 米，底座完整落在台面上，避开中央石阶。
  cluster(p.x,p.z+14.55,[[-5.65,0],[5.65,0]],1,p.h+2);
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
