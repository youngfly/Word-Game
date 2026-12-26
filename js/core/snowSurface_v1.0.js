/* 覆雪地表与靴印。脚印只修改着色高度，不改变雪坡碰撞和滑雪线路。 */
'use strict';

function createSnowTracks(){
  // 每米 64 像素。单个鞋印只栅格化一次，随行区域按整像素滚动。
  const size=1024, scale=64, radius=32, width=radius*2, half=size/(2*scale);
  const area=new THREE.Vector3(0,0,0), texture={value:null};
  const prints=[],ankle=new THREE.Vector3();
  let phase,ageStep=0,sequence=0;

  function imprint(x,z,yaw,side,force,outfit){
    const seed=++sequence,random=mulberry32(5813+seed);
    const angle=yaw+side*(.04+.12*random());
    const c=Math.cos(angle),s=Math.sin(angle);
    const cx=Math.round(x*scale),cz=Math.round(z*scale);
    const data=new Uint8Array(width*width*4);
    const heavy=outfit==='alpine'||outfit==='orbit',armor=outfit==='kestrel';
    const flat=outfit==='aegean'||outfit==='kimono';
    const pressure=(.8+.18*random())*(.88+.12*force)*(flat?.8:1);
    const drag=.035*random()+.05*force;
    for(let j=0;j<width;j++) for(let i=0;i<width;i++){
      const dx=(cx+i-radius+.5)/scale-x,dz=(cz+j-radius+.5)/scale-z;
      const u=(dx*c-dz*s)*side,v=dx*s+dz*c;
      // 前掌、偏向外侧的足弓、后跟。碎雪被向两侧和蹬地方向挤出。
      const toe=Math.hypot((u+.008)/.191,(v-.107)/.196);
      const heel=Math.hypot((u-.012)/.159,(v+.172)/.135);
      const arch=Math.hypot((u-.032)/(heavy?.15:.116),(v+.038)/.151);
      const d=Math.min(toe,heel,arch);
      if(d>1.69) continue;
      const grain=random()-.5;
      const lump=vnoise(i*.19+seed,j*.19)-.5;
      const edge=d+.15*lump+.077*grain;
      const press=1-smoothstep(.79,1.15,edge);
      const lip=(1-smoothstep(.035,.44,Math.abs(edge-1.18)))*(.68+.52*lump+.28*grain);
      const smear=(1-smoothstep(.11,.18,Math.abs(u)))*(1-smoothstep(.035,.115,Math.abs(v+.237+drag)));
      // 后跟横槽、掌心人字纹和两侧独立的防滑齿。
      const stripe=v<-.08?v*14:(v+.47*Math.abs(u))*13;
      const groove=smoothstep(.04,.8,Math.cos(stripe*Math.PI*2));
      let lug=Math.abs(u)>.115 ? (v<-.08?1-groove:smoothstep(-.32,.5,Math.sin(84*v))) : groove;
      if(heavy) lug=smoothstep(-.35,.33,Math.cos(64*v))*(Math.abs(u)<.025?.15:1);
      if(flat) lug=outfit==='kimono'?1-smoothstep(.018,.04,Math.abs(Math.abs(v)-.145)):0;
      if(armor) lug=1-smoothstep(.009,.025,Math.abs(Math.hypot(u,v+.062)-.091));
      const k=4*(j*width+i);
      data[k]=255*pressure*Math.max(press,.58*smear);
      data[k+1]=255*Math.min(1,lip*(1+.18*force));
      data[k+2]=255*press*lug*(1-smoothstep(.7,.97,d));
      data[k+3]=255*Math.max(0,1-smoothstep(.9,1.63,edge))*smoothstep(.21,.5,grain+.4*lump);
    }
    prints.push({cx,cz,data,age:0});
    if(prints.length>96) prints.shift();
  }
  function paint(x,z){
    if(!texture.value){
      const map=new THREE.DataTexture(new Uint8Array(size*size*4),size,size);
      map.minFilter=map.magFilter=THREE.LinearFilter;
      texture.value=map;
    }
    const x0=Math.round(x*scale)-size/2,z0=Math.round(z*scale)-size/2;
    area.set(x0/scale,z0/scale,1/(size/scale));
    const pixels=texture.value.image.data;
    pixels.fill(0);
    for(const p of prints){
      const left=p.cx-radius-x0,top=p.cz-radius-z0;
      if(left>=size||top>=size||left<=-width||top<=-width) continue;
      const fade=1-smoothstep(8,105,p.age);
      for(let j=Math.max(0,-top);j<Math.min(width,size-top);j++){
        for(let i=Math.max(0,-left);i<Math.min(width,size-left);i++){
          const a=4*(j*width+i),b=4*((top+j)*size+left+i);
          const depth=p.data[a]*fade;
          if(depth>pixels[b]){
            pixels[b]=depth;
            pixels[b+2]=p.data[a+2]*fade*fade;
          }
          pixels[b+1]=Math.max(pixels[b+1],p.data[a+1]*fade*fade);
          pixels[b+3]=Math.max(pixels[b+3],p.data[a+3]*fade*fade);
        }
      }
    }
    texture.value.needsUpdate=true;
  }
  function update(dt,w,walking,outfit){
    let dirty=false;
    if(prints.length){
      const elapsed=dt*(1+.06*WIND.vector.value.length()+WIND.rain.value);
      for(const p of prints) p.age+=elapsed;
      while(prints.length && prints[0].age>=105){prints.shift();dirty=true;}
      ageStep+=elapsed;
      // 离开足迹范围时暂停上传空贴图，折返再按原来的世界坐标恢复。
      const moved=Math.abs(w.pos.x-area.x-half)>half*.5 || Math.abs(w.pos.z-area.y-half)>half*.5;
      if(dirty || ageStep>1.5 || (walking && moved && area.z>0)){
        const nearby=prints.some(p=>Math.abs(p.cx/scale-w.pos.x)<half && Math.abs(p.cz/scale-w.pos.z)<half);
        dirty=nearby || !prints.length;
        if(!nearby){area.z=0;ageStep=0;}
      }
    }
    const step=walking?Math.floor(w.phase/Math.PI):undefined;
    if(walking && phase!==undefined && step!==phase && Math.abs(w.speed)>.12 &&
       Math.abs(w.pos.y-getHeight(w.pos.x,w.pos.z))<.12){
      const side=step%2===0?1:-1;
      const body=figureModels.get(w.group);
      (side===1?body.legR:body.legL).ankle.getWorldPosition(ankle);
      const x=ankle.x+.062*Math.sin(w.yaw),z=ankle.z+.062*Math.cos(w.yaw);
      const h=getHeight(x,z);
      if(snowCover(x,z,h)>.4 && h>waterLevelAt(x,z) && !nearRoad(x,z,1)){
        imprint(x,z,w.yaw,side,smoothstep(4,11,Math.abs(w.speed)),outfit);
        dirty=true;
      }
    }
    phase=step;
    if(dirty){paint(w.pos.x,w.pos.z);ageStep=0;}
  }
  return {texture,area,update,imprint,paint};
}
const snowTracks=createSnowTracks();

// 周期边界上堆叠松雪并挖出风蚀小洼，预滤坡度，避免逐像素求导产生方格。
function powderTexture(){
  const n=256,random=mulberry32(41537),height=new Float32Array(n*n);
  const index=(x,z)=>(x&255)+((z&255)<<8);
  for(let k=0;k<720;k++){
    const x0=n*random(),z0=n*random();
    const radius=k<55?18+30*random():k<240?6+13*random():2+6*random();
    const depth=radius*(.14+.26*random())*(k<55?.63:1)*(random()>.51?1:-1);
    const skew=1+random(),tilt=random()*1.4-.7;
    for(let z=Math.floor(z0-radius);z<=z0+radius;z++) for(let x=Math.floor(x0-radius);x<=x0+radius;x++){
      const u=(x-x0)/radius,v=(z-z0)/radius;
      const r2=u*u+v*v+(skew-1)*(v+tilt*u)**2;
      if(r2<1) height[index(x,z)]+=depth*(1-r2)**2*(1+.65*u);
    }
  }
  const data=new Uint8Array(n*n*4);
  for(let z=0;z<n;z++) for(let x=0;x<n;x++){
    const i=index(x,z);
    data[4*i]=clamp(128+47*(height[index(x+1,z)]-height[index(x-1,z)]),0,255);
    data[4*i+1]=clamp(128+47*(height[index(x,z+1)]-height[index(x,z-1)]),0,255);
    data[4*i+2]=clamp(128+9*height[i],0,255);
    data[4*i+3]=random()*255;
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

const snowSurfaceGLSL=`
  float powder=0.,crystal=0.,compaction=0.,snowPocket=0.;
  vec2 powderGradient=vec2(0.);
  float snowPixel=length(fwidth(vRock.xz));
  if(vCover.z>.001){
    powder=vCover.z;
    vec2 st=vRock.xz;
    mat2 turn=mat2(.8,-.6,.6,.8);
    vec2 flow=st*turn;
    vec2 warp=texture2D(sandMap,st*.043).gb-.5;
    vec4 pillows=texture2D(powderMap,st*.093+warp*.105);
    vec4 crust=texture2D(powderMap,flow*.469+warp*.34);
    vec4 flecks=texture2D(powderMap,st*1.853);
    float bank=pillows.b-.5;
    float clots=crust.b-.5;
    float soft=1.-smoothstep(.034,.23,snowPixel);
    float closeUp=1.-smoothstep(.013,.071,snowPixel);
    float grain=mix(pillows.a,crust.a,closeUp)+.76*(flecks.a-.5)-.5;
    float drift=0.;
    float detail=1.-smoothstep(.07,.39,snowPixel);
    powderGradient=((pillows.rg-.502)*1.22+turn*(crust.rg-.502)*soft*.56
                    +(flecks.rg-.502)*closeUp*.27)*detail;
    float scatter=0.,rim=0.,tread=0.;
    vec2 uv=(st-snowPrintArea.xy)*snowPrintArea.z;
    if(snowPrintArea.z>0. && all(lessThan(abs(uv-.5),vec2(.5)))){
      float fade=1.-smoothstep(.464,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
      vec4 stamp=texture2D(snowPrintMap,uv)*fade;
      // 斜视时只露出远侧坑壁，压痕底部和鞋底纹理随视角向内偏移。
      vec3 eye=normalize(cameraPosition-vRock.xyz);
      vec2 shift=eye.xz*(.06/max(.56,eye.y))*stamp.r*snowPrintArea.z;
      vec4 bed=texture2D(snowPrintMap,uv-shift)*fade;
      compaction=stamp.r;
      tread=bed.b*stamp.r*closeUp;
      rim=stamp.g*(1.-compaction);
      scatter=stamp.a*soft;
      drift=-.096*compaction+.032*rim+.013*tread+.006*scatter;
      powderGradient*=1.-.87*compaction;
    }
    snowPocket=clamp(-.39*bank-soft*.14*clots+.76*compaction-.13*rim,0.,1.);
    float value=.765+.092*groundPatch.g+.092*bank+soft*(.07*clots+.19*grain)
                +.10*rim+.13*scatter+.38*tread;
    vec3 fresh=mix(vec3(.93,.954,.994),vec3(.32,.456,.69),snowPocket);
    relief=mix(relief,drift,vCover.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,fresh*value,vCover.z);
    // 近处小冰晶和稍远处的大晶簇按像素宽度交接，防止远景白点闪烁。
    float spark=dot(normalize(cameraPosition-vRock.xyz),vec3(4.,8.,-5.));
    float glints=smoothstep(.81,.99,crust.a+.084*sin(93.*crust.g+spark))*closeUp;
    glints+=smoothstep(.86,.997,pillows.a+.088*sin(87.*pillows.g+spark))*soft*(1.-closeUp);
    glints+=smoothstep(.8,.99,flecks.a+.096*sin(53.*flecks.g+spark))*closeUp;
    crystal=glints*(1.-compaction*.85);
  }
`;

const snowLightGLSL=`
  if(powder>.001){
    // 顺光的雪粒呈微暖色，雪坑保留偏蓝的天空散射，背光面不自发光。
    vec3 sunDir=directionalLights[0].direction;
    float facing=dot(normal,sunDir);
    float slopeLight=dot(geometryNormal,sunDir);
    float shade=clamp(.57+1.26*(facing-slopeLight)-.65*snowPocket,.0,1.);
    if(compaction>.025){
      vec3 ray=inverseTransformDirection(sunDir,viewMatrix);
      vec2 offset=ray.xz*(.105/max(.43,ray.y));
      vec2 sampleUV=(vRock.xz+offset-snowPrintArea.xy)*snowPrintArea.z;
      float wall=compaction-texture2D(snowPrintMap,sampleUV).r;
      shade*=1.-smoothstep(.08,.58,wall);
      reflectedLight.directDiffuse*=1.-.74*smoothstep(.07,.59,wall);
    }
    vec3 skyFill=mix(vec3(.54,.69,.93),vec3(1.,1.,1.04),shade);
    reflectedLight.indirectDiffuse*=mix(vec3(1.),skyFill*(1.-.31*snowPocket),powder);
    reflectedLight.directDiffuse*=mix(1.,(.59+.81*shade)*(1.-.5*snowPocket),powder);
    reflectedLight.directSpecular+=reflectedLight.directDiffuse*crystal*powder*2.3;
  }
`;
