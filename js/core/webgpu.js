/* Three.js r182 · 浏览器原生 WebGPU。所有材质节点都使用游戏的模拟时间。 */
'use strict';
window.islandGPU=(()=>{
  const T=THREE,N=T.TSL;
  // r149 的全局调色板在 boot 开启色彩管理之前创建。r182 默认已经开启，
  // 也要保留这段初始化顺序，否则天空、半球光和建筑预设色都会被额外线性化。
  T.ColorManagement.enabled=false;
  const {vec2,vec3,vec4,float,mix,smoothstep,uniform,texture,attribute,uv,positionLocal,
    positionWorld,cameraPosition,normalWorld,screenUV,sin,cos,fract,dot}=N;
  const refs=new WeakMap();
  function live(source){
    // 时间、夜色与风速由整个渲染通道共享。按物体缓存会让共用材质的
    // 部分网格在切换视点后仍沿用上一次绘制时的值。
    if(!refs.has(source)) refs.set(source,uniform(source.value).setGroup(N.renderGroup).onRenderUpdate(()=>source.value));
    return refs.get(source);
  }
  function fallback(error){
    console.warn('WebGPU 渲染不可用，切换到兼容渲染',error);
    const url=new URL(location.href);
    url.searchParams.set('renderer','webgl');
    location.replace(url.href);
  }
  async function createRenderer(){
    // 场景使用 4x MSAA，全屏合成不再分配多重采样缓冲。
    const renderer=new T.WebGPURenderer({antialias:false,powerPreference:'high-performance'});
    await renderer.init();
    if(!renderer.backend.isWebGPUBackend){
      renderer.dispose();
      throw Error('未获得原生 WebGPU 设备');
    }
    renderer.onDeviceLost=info=>fallback(info);
    const convert=renderer.library.fromMaterial.bind(renderer.library);
    renderer.library.fromMaterial=mat=>{
      if(mat.isPointsMaterial) return pointMaterial(mat);
      if(mat.isShaderMaterial) return effect(mat);
      const node=convert(mat);
      if(!node || mat.isNodeMaterial) return node;
      if(mat.userData.grassWind!==undefined || mat.userData.bambooWind) wind(node,mat);
      if(mat.userData.finishKind && !mat.stonePaving && mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile) finish(node,mat.userData.finishKind,mat);
      if(mat.stonePaving||mat.lawnPatch||mat.sportGrain) pavement(node,mat);
      if(mat.moatPetals) node.positionNode=islandShaders.moatPetals(N.positionGeometry,live(mat.moatPetals.path),live(mat.moatPetals.clock),float(MOAT_SPEED));
      if(mat.userData.lavaPool){
        const v=N.positionGeometry,t=live(magmaTime);
        node.positionNode=v.add(vec3(0,sin(v.x.mul(.33).add(t)).mul(cos(v.z.mul(.37).sub(t.mul(.61)))).mul(.17),0));
        node.colorNode=islandShaders.lavaPool(...pair(SAND.noise.value),N.materialColor.rgb,N.varying(v).xz,t,live(magmaHeat));
      }
      if(mat.userData.shop){
        const grazing=dot(normalWorld,cameraPosition.sub(positionWorld).normalize()).saturate().oneMinus();
        lightPass(node,light=>light.add(N.diffuseColor.rgb.mul(vec3(1,.79,.51)).mul(live(metroNight).mul(.95).add(.22)))
          .add(live(waterSky).mul(grazing.pow2().mul(.29).add(.055))));
      }
      if(mat.userData.relic!==undefined){
        node.vertexColors=false;
        node.colorNode=islandShaders.relicStone(...pair(SAND.noise.value),attribute('color','vec3'),
          N.varying(N.positionGeometry),float(mat.userData.relic));
      }
      if(mat.pearlTower){
        const pearl=N.varying(vec4(N.positionGeometry,attribute('pearlZone','float')));
        const n=N.cameraWorldMatrix.mul(vec4(node.normalNode,0)).xyz;
        lightPass(node,light=>islandShaders.pearlLights(light,N.diffuseColor.rgb,n,pearl,live(metroNight),live(WIND.time)));
      }
      scenery(node,mat);
      if(mat.userData.cityFacade) glass(node);
      if(mat.userData.panes) glass(node,mat.userData.panes);
      if(mat.streetBake) street(node,mat.streetBake);
      if(mat.airportGlass) airportGlass(node,mat.airportGlass);
      if(mat.gardenPond||mat.seaField||mat.lakeTime||mat.riverField||mat.poolField||mat.cascadeTime) water(node,mat);
      if(mat.groundSurface) ground(node,mat.groundSurface);
      if(mat.islandAtlas) islandLight(node,mat.islandAtlas);
      return node;
    };
    return renderer;
  }
  function scenery(node,mat){
    const data=mat.userData;
    const local=()=>N.varying(N.positionGeometry),color=()=>attribute('color','vec3');
    const grain=()=>pair(SAND.noise.value);
    if(data.yardang){
      node.vertexColors=false;
      node.colorNode=islandShaders.cliffRock(...grain(),color(),local());
    }else if(data.nubia){
      const {grainScale,limestone}=data.nubia;
      const stone=islandShaders.nubianStone(color(),N.normalView,local(),float(grainScale),float(limestone?1:0));
      node.vertexColors=false;
      node.colorNode=stone.element(0);
      node.normalNode=stone.element(1);
    }else if(data.gardenLamp!==undefined){
      lightPass(node,light=>islandShaders.teaGlass(...grain(),light,N.diffuseColor.rgb,normalWorld,
        cameraPosition.sub(positionWorld),live(waterSky),live(metroNight),float(data.gardenLamp)));
    }else if(mat.paperLamp){
      const pos=N.varying(vec4(N.positionGeometry,attribute('paper','float')));
      const lamp=islandShaders.lampStone(...grain(),color(),pos);
      node.vertexColors=false;
      node.colorNode=lamp.rgb;
      lightPass(node,light=>islandShaders.lampLight(light,N.diffuseColor.rgb,pos,live(metroNight),lamp.a));
    }else if(mat.noren){
      const fold=attribute('fold','vec4'),style=attribute('printStyle','vec2');
      node.vertexColors=false;
      node.positionNode=islandShaders.clothWave(N.positionGeometry,fold,live(WIND.vector),live(WIND.time));
      node.colorNode=islandShaders.clothPattern(color(),vec4(fold.xy,style));
    }else if(data.oasis || mat.gardenPool){
      const time=live(WIND.time),view=N.cameraViewMatrix;
      const pool=data.oasis
        ?islandShaders.oasisPool(color(),N.normalView,local().xz,time,view)
        :islandShaders.gardenPool(N.materialColor.rgb,N.normalView,local().xz,attribute('shoreDistance','float'),time,view);
      node.vertexColors=false;
      node.colorNode=pool.element(0);
      node.normalNode=pool.element(1);
    }else if(data.waterJets){
      node.vertexColors=false;
      node.colorNode=islandShaders.jetSpray(...grain(),color(),local(),live(WIND.time));
    }else if(mat.sprayTime){
      const phase=uv().x.mul(61).sub(live(mat.sprayTime).mul(18));
      node.colorNode=mix(N.materialColor.rgb,vec3(1),sin(phase).mul(.5).add(.5).pow(4).mul(.75));
    }
  }
  // WebGPU 的 point-list 只绘制一个像素。每个粒子用一个实例四边形，
  // 在裁剪空间按屏幕像素展开，保留原点集的轨迹、绘制数量和裁剪范围。
  class Particles extends T.Mesh{
    constructor(source,material){
      // 图鉴调用 Object3D.clone() 时先无参构造，再复制共享的几何体。
      if(!source){super();return;}
      const plane=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry();
      g.setIndex(plane.index);
      for(const [key,a] of Object.entries(plane.attributes))g.setAttribute(key,a);
      const streams=[];
      for(const [key,a] of Object.entries(source.attributes)){
        const stream=new T.InstancedBufferAttribute(a.array,a.itemSize,a.normalized).setUsage(a.usage);
        g.setAttribute(key==='position'?'pointCenter':key,stream);
        streams.push([a,stream]);
      }
      if(!source.boundingSphere)source.computeBoundingSphere();
      g.boundingSphere=source.boundingSphere;
      g.instanceCount=source.attributes.position.count;
      super(g,material);
      this.onBeforeRender=()=>{
        g.instanceCount=Math.min(source.attributes.position.count,source.drawRange.count);
        for(const [a,stream] of streams)stream.version=a.version;
      };
    }
    copy(source,recursive){
      super.copy(source,recursive);
      this.onBeforeRender=source.onBeforeRender;
      return this;
    }
  }
  function pointQuad(node,center,size){
    const eye=N.modelViewMatrix.mul(vec4(center,1)),clip=N.cameraProjectionMatrix.mul(eye);
    const pixels=size(eye.z.negate().max(1),eye.xyz.length().max(1)).max(1);
    const offset=N.positionGeometry.xy.mul(pixels).mul(2).div(N.screenSize).mul(clip.w);
    node.vertexNode=vec4(clip.xy.add(offset),clip.zw);
    return N.varying(eye.z.negate());
  }
  function pointMaterial(mat){
    const node=new T.MeshBasicNodeMaterial();
    node.transparent=mat.transparent;
    node.depthWrite=mat.depthWrite;
    node.fog=mat.fog;
    node.blending=mat.blending;
    node.color=mat.color;
    node.map=mat.map;
    const p=attribute('pointCenter','vec3');
    pointQuad(node,p,d=>N.screenSize.y.mul(mat.size*.5).div(d));
    if(mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile)
      node.opacityNode=smoothstep(.06,.5,uv().sub(.5).length()).oneMinus().mul(N.materialOpacity);
    return node;
  }
  function effect(mat){
    const u=mat.uniforms;
    const node=new T.MeshBasicNodeMaterial();
    node.transparent=mat.transparent;
    node.depthWrite=mat.depthWrite;
    node.side=mat.side;
    node.forceSinglePass=mat.forceSinglePass;
    node.fog=false;
    node.blending=mat.blending;
    if(u.cirrusMap){
      const d=positionLocal.normalize(),h=d.y.saturate();
      const base=mix(live(u.horizon),live(u.mid),smoothstep(0,.2,h));
      const coord=d.xz.div(h.add(.09)).mul(vec2(.058,.135)).sub(live(u.cirrusTime).mul(vec2(.0016,.0007)));
      const veil=texture(u.cirrusMap.value,coord);
      const cloud=smoothstep(.45,.76,veil.g.mul(.57).add(veil.b.mul(.19)).add(texture(u.cirrusMap.value,coord.mul(3.42).add(veil.gb.mul(.16))).g.mul(.24)));
      const glow=live(u.glow).mul(dot(d,live(u.sunDir)).max(0).pow(6)).mul(h.mul(-.7).add(1));
      node.colorNode=mix(mix(base,live(u.top),smoothstep(.16,.85,h)),live(u.horizon).mul(.8).add(live(u.mid).mul(.23)),
        cloud.mul(smoothstep(.035,.21,h)).mul(live(u.cirrusLight)).mul(.64)).add(glow);
    }else if(u.uOpacity){
      node.colorNode=attribute('aColor','vec3');
      const phase=attribute('aPhase','float'),t=live(u.uTime);
      pointQuad(node,attribute('pointCenter','vec3'),()=>attribute('aSize','float').mul(sin(t.mul(3.3).add(phase.mul(1.7))).mul(.28).add(1)));
      node.opacityNode=live(u.uOpacity).mul(sin(t.mul(2.2).add(phase)).mul(.38).add(.62))
        .mul(smoothstep(.05,.5,uv().sub(.5).length()).oneMinus());
    }else if(u.mistNoise){
      const shape=attribute('shape','vec4'),origin=attribute('anchor','vec3'),t=live(u.t);
      const center=origin.add(vec3(sin(t.mul(.069).add(shape.w)).mul(shape.x).mul(.12),
        sin(t.mul(.16).add(shape.w)).mul(shape.y).mul(.19),0));
      const offset=N.modelWorldMatrix.mul(vec4(center,1)).xyz.sub(cameraPosition);
      const distance=offset.length(),above=offset.y.abs().div(distance.max(1));
      const height=mix(shape.y,shape.x.mul(.74),above.pow2());
      const coord=N.positionGeometry.xy;
      node.positionNode=billboard(center,coord.mul(vec2(shape.x,height)));
      const alpha=shape.z.mul(smoothstep(18,shape.x.mul(.96),distance))
        .mul(smoothstep(900,1850,distance).oneMinus()).mul(above.mul(-.4).add(1));
      node.colorNode=islandShaders.valleyMist(...pair(u.mistNoise.value),N.varying(positionLocal),
        N.varying(coord),N.varying(alpha),live(u.drift),live(u.horizon),live(u.sky),live(u.sun),live(u.rain),t);
      node.fog=false;
    }else if(u.lift){
      const seed=attribute('seed','float'),lift=live(u.lift);
      if(mat.defines.DUST_BANK){
        const origin=attribute('center','vec4'),d=N.modelViewMatrix.mul(vec4(origin.xyz,1)).xyz.length();
        const scale=seed.mul(seed).mul(1.5).add(.5);
        const offset=N.positionGeometry.xy.mul(vec2(37,lift.mul(10).add(4))).mul(scale);
        node.positionNode=billboard(origin.xyz,offset);
        const clearance=N.varying(origin.w.add(dot(offset,N.cameraViewMatrix.element(1).xy)));
        const opacity=N.varying(lift.mul(lift.mul(.41).add(.16)).mul(smoothstep(4,16,d)).mul(smoothstep(65,100,d).oneMinus()));
        const p=uv().mul(2).sub(1),coord=uv().mul(vec2(.61,.32)).add(seed.mul(13));
        const map=texture(u.sandMap.value),time=live(u.clock);
        const eddy=map.sample(coord.mul(.62).sub(vec2(0,time.mul(.026)))).g;
        const dust=map.sample(coord.add(eddy.mul(.18)).sub(vec2(0,time.mul(.011)))).g;
        node.colorNode=live(u.tint).mul(eddy.mul(.72).add(.28).add(uv().y.mul(.39)));
        node.opacityNode=opacity.mul(smoothstep(.03,1,dot(p,p)).oneMinus()).mul(smoothstep(.24,.77,dust)).mul(smoothstep(0,1.3,clearance));
      }else{
        const p=attribute('pointCenter','vec3');
        pointQuad(node,p,(_,d)=>seed.mul(20).add(9).div(d).clamp(1,5));
        const d=N.varying(N.modelViewMatrix.mul(vec4(p,1)).xyz.length());
        node.colorNode=live(u.tint).mul(mix(.15,1.6,fract(seed.mul(71))));
        node.opacityNode=lift.mul(seed.mul(.5).add(.42)).mul(smoothstep(1,3,d)).mul(smoothstep(9,17,d).oneMinus())
          .mul(smoothstep(.13,.5,uv().sub(.5).length()).oneMinus());
      }
    }else if(u.heat){
      const p=N.positionGeometry,f=p.y.negate(),clock=live(u.clock),phase=live(u.phase);
      const wave=sin(f.mul(39).sub(clock.mul(17)).add(phase)).add(sin(f.mul(67).sub(clock.mul(26))).mul(.5));
      const w=f.mul(3.6).add(1.58).add(wave.mul(.18)).mul(smoothstep(.42,1,f).mul(-.8).add(.98));
      const center=vec3(p.x.mul(w).add(f.mul(.46).mul(wave)),p.y,p.z.mul(w));
      node.positionNode=center;
      const dir=cameraPosition.sub(N.modelWorldMatrix.mul(vec4(center,1)).xyz).normalize();
      const edge=N.varying(dot(N.modelWorldMatrix.mul(vec4(N.normalGeometry,0)).xyz.normalize(),dir).abs());
      const flow=vec2(uv().x,N.varying(f));
      const n=texture(u.turbulence.value,flow.mul(vec2(.5,1.85)).add(vec2(phase,clock.mul(-2.3))));
      const heat=flow.y.add(dot(n.rgb,vec3(.55,.3,.15)).sub(.5).mul(.45)).add(edge.oneMinus().mul(.19));
      node.colorNode=mix(mix(vec3(1,.095,.005),vec3(1,.69,.09),smoothstep(.12,.96,heat).oneMinus()),
        vec3(1,.99,.82),smoothstep(.08,.48,heat).oneMinus());
      node.opacityNode=live(u.heat).mul(smoothstep(0,.58,edge.add(.13))).mul(smoothstep(.42,1,heat).oneMinus());
    }else if(u.turbulence){
      const center=attribute('centerSize','vec4'),smoke=attribute('smoke','vec4'),disk=N.positionGeometry.xy;
      node.positionNode=billboard(center.xyz,disk.mul(center.w));
      const n=texture(u.turbulence.value,disk.mul(.24).add(smoke.z).sub(vec2(0,live(u.clock).mul(.056))));
      const eddy=dot(n.rgb.sub(.5),vec3(.72,.37,.21));
      const color=mix(vec3(.29,.27,.25),vec3(.92,.95,1),smoke.y).mul(live(u.day)).mul(disk.y.mul(.22).add(.78).add(eddy.mul(.43)));
      node.maskNode=dot(disk,disk).lessThanEqual(1);
      node.colorNode=mix(color,vec3(1,.29,.036),smoke.w);
      node.opacityNode=smoothstep(.02,1,dot(disk,disk).add(eddy)).oneMinus().mul(smoke.x);
    }else if(u.power){
      pointQuad(node,attribute('pointCenter','vec3'),d=>float(15200).div(d).clamp(6,170));
      const r=uv().sub(.5).length().mul(2),core=smoothstep(.14,.47,r).oneMinus();
      node.colorNode=mix(vec3(1,.34,.03),vec3(1,1,.91),core);
      node.opacityNode=live(u.power).mul(core.add(r.mul(-3.9).exp().mul(.45)));
    }else if(u.wet){
      const lamp=attribute('lightData','vec4'),x=uv().x,y=uv().y;
      const windowLight=float(.96).sub(x.mul(x).mul(.27)).sub(y.sub(.5).pow2().mul(.36));
      const shine=x.abs().sub(.28).pow2().mul(-90).exp().mul(live(u.wet)).mul(.22);
      const lattice=smoothstep(.48,.98,cos(x.mul(43))).mul(.16).mul(y.oneMinus());
      const pool=smoothstep(.42,1,x.abs()).oneMinus().mul(smoothstep(.03,1,y).oneMinus())
        .mul(shine.add(.39).sub(lattice));
      const halo=vec2(x,y.mul(2).sub(1)).length().oneMinus().max(0).pow2().mul(.42);
      const shape=lamp.x.lessThan(.5).select(windowLight,lamp.x.lessThan(1.5).select(pool,
        lamp.x.lessThan(2.5).select(halo,cos(y.mul(50)).mul(-.1).add(.94))));
      node.colorNode=lamp.x.lessThan(2.5).select(mix(vec3(1,.36,.075),vec3(1,.72,.31),lamp.w),vec3(1,.29,.038));
      node.opacityNode=smoothstep(lamp.z,lamp.z.add(.51),live(u.night)).mul(lamp.y).mul(shape)
        .mul(smoothstep(240,690,N.positionView.length()).oneMinus());
    }else if(u.night){
      const p=attribute('pointCenter','vec3'),high=p.z.greaterThan(1.5),low=p.z.lessThan(.5);
      const age=fract(p.y.add(live(u.clock).mul(high.select(.83,1.45))));
      const r=mix(low.select(1.71,high.select(.09,.91)),low.select(2.54,high.select(.77,1.56)),age);
      const h=mix(low.select(2.6,high.select(3.88,3.83)),low.select(1.16,high.select(3.84,2.61)),age)
        .add(age.mul(age.oneMinus()).mul(high.select(8.8,1.9)));
      const a=p.x.add(sin(p.y.mul(271)).mul(.023));
      const depth=pointQuad(node,vec3(r.mul(sin(a)),h,r.mul(cos(a))),d=>float(69).div(d).clamp(1,7));
      node.colorNode=mix(vec3(.8,.97,1),vec3(.26,.81,1),live(u.night));
      node.opacityNode=smoothstep(.17,.5,uv().sub(.5).length()).oneMinus().mul(smoothstep(65,175,depth).oneMinus()).mul(.84);
    }else if(u.uTime){
      const p=attribute('pointCenter','vec3'),mist=N.step(.62,p.z);
      const t=fract(p.x.add(live(u.uTime).mul(mist.mul(-.58).add(.85))));
      const lift=mix(t.mul(t.oneMinus()).mul(42),t.mul(26),mist);
      const center=vec3(t.mul(p.z.mul(-26).sub(9)),lift,p.y.sub(.5).mul(122).add(sin(p.x.mul(60)).mul(t).mul(9)));
      pointQuad(node,center,d=>mist.mul(9200).mul(t.add(.35)).add(750).div(d).clamp(1,200));
      node.colorNode=vec3(.87,.97,1);
      node.opacityNode=t.oneMinus().mul(mix(.87,.095,mist)).mul(smoothstep(.04,.5,uv().sub(.5).length()).oneMinus());
    }else{
      throw Error('没有对应的 WebGPU 材质 '+Object.keys(u).join(','));
    }
    return node;
  }
  function billboard(center,offset){
    return center.add(N.cameraWorldMatrix.mul(vec4(offset,0,0)).xyz);
  }
  function finish(node,kind,mat){
    const color=attribute('color','vec3');
    const is=tint=>color.distance(vec3(...tint.toArray())).lessThan(.003162).select(float(1),float(0));
    const timber=is(P.wood).max(is(P.woodD)).max(is(P.woodL)).max(is(P.wallWood));
    const flags=N.varying(vec3(is(mat.name==='镜湖 · 公务车漆'?col(0x213e51):P.glass),is(P.gold),timber));
    const scales=kind==='paint'?vec4(1.5,.12,.02,1):kind==='cloth'?vec4(4,.32,.045,0):vec4(.34,1,.075,0);
    const rain=live(WIND.rain),eye=cameraPosition.sub(positionWorld);
    const sample=islandShaders.surfaceFinish(...pair(SAND.noise.value),N.materialColor.rgb,N.normalView,normalWorld.y,
      N.varying(N.positionGeometry),flags,N.positionView,rain,N.materialRoughness,N.materialMetalness,scales);
    node.colorNode=sample.element(0);
    node.normalNode=sample.element(1);
    node.roughnessNode=sample.element(2).x;
    node.metalnessNode=sample.element(2).y;
    const normal=N.cameraWorldMatrix.mul(vec4(node.normalNode,0)).xyz;
    lightPass(node,light=>islandShaders.finishLight(light,N.diffuseColor.rgb,normal,eye,
      live(poolHorizon),live(poolTop),live(waterLight),rain,node.roughnessNode,flags.x,flags.y));
  }
  function islandLight(node,atlas){
    let pane=float(0);
    if(!atlas.ground && node.vertexColors){
      const color=attribute('color','vec3');
      let distance=float(1);
      for(const tint of atlas.glass) distance=distance.min(color.distance(vec3(...tint.toArray())));
      pane=N.varying(distance.lessThan(.0001).select(float(1),float(0)));
    }
    const normal=node.normalNode?N.cameraWorldMatrix.mul(vec4(node.normalNode,0)).xyz:normalWorld;
    const shade=atlas.ground?islandShaders.groundContact:islandShaders.buildingBounce;
    const maps=[texture(atlas.roofPages.value),...pair(atlas.roofField.value)];
    lightPass(node,light=>shade(...maps,light,N.diffuseColor.rgb,cameraPosition.sub(positionWorld),cameraPosition,normal,
      float(atlas.roofSize.value),live(WIND.rain),live(metroNight),live(waterSky),live(waterLight),pane));
  }
  function wind(node,mat){
    const grass=mat.userData.grassWind,bamboo=mat.userData.bambooWind,meadow=grass==='meadow';
    const key=mat.customProgramCacheKey(),local=N.varying(N.positionGeometry);
    const bend=bamboo?islandShaders.bambooWind:meadow?islandShaders.meadowWind:islandShaders.stemsWind;
    const time=live(WIND.time),speed=live(WIND.vector);
    // 与原版一致，先在每株植物自身坐标内弯曲，再应用旋转、缩放和批次变换。
    const setup=node.setupPosition.bind(node);
    node.setupPosition=builder=>{
      if(!builder.object.isInstancedMesh) return setup(builder);
      const inst=N.instancedMesh(builder.object);
      inst.toStack();
      N.positionLocal.assign(N.Fn(()=>{
        const matrix=inst.instanceMatrixNode;
        let v=bend(N.positionGeometry,matrix,N.modelWorldMatrix,time,speed,meadow?uv():vec2(0),
          bamboo?attribute('leafFlex','vec2'):vec2(0),float(grass?1:0));
        if(key==='meadow-fill'){
          const dist=N.modelWorldMatrix.mul(matrix.element(3)).xyz.sub(cameraPosition).length();
          v=v.mul(smoothstep(5,13,dist).oneMinus());
        }
        // InstancedMeshNode 负责应用实例矩阵，这里只写局部变形。
        return v;
      })());
      return N.positionLocal;
    };
    if(meadow){
      const tip=smoothstep(.15,.97,uv().y),across=uv().x.abs();
      const vein=smoothstep(.025,.18,across).oneMinus().mul(smoothstep(.74,.98,uv().y).oneMinus());
      const rim=smoothstep(.74,.99,across),close=smoothstep(3,14,N.positionView.length()).oneMinus();
      const wet=live(WIND.rain);
      node.colorNode=mix(vec3(.22,.36,.31),vec3(1.16,1.14,.96),tip)
        .mul(vein.mul(.21).add(rim.mul(.25)).add(uv().x.mul(.095)).mul(close).add(1)).mul(wet.mul(-.11).add(1));
      node.normalNode=N.normalView.mul(close.mul(.37).add(.35)).add(N.cameraViewMatrix.mul(vec4(0,1,0,0)).xyz).normalize();
      const halfDir=N.positionView.normalize().negate().add(N.cameraViewMatrix.mul(vec4(live(waterLight),0)).xyz).normalize();
      const glint=dot(node.normalNode,halfDir).max(0).pow(12);
      const shine=vein.mul(.045).add(rim.mul(.12)).add(glint.mul(wet.mul(.32).add(.16))).mul(tip).mul(close);
      lightPass(node,light=>light.add(vec3(.94,1,.81).mul(shine).mul(light.g)));
    }else if(grass){
      node.colorNode=mix(vec3(.72,.83,.74),vec3(1.16,1.09,.96),smoothstep(.05,.82,local.y));
    }else{
      const grain=pair(plantGrainTexture()),setupDiffuse=node.setupDiffuseColor.bind(node);
      node.setupDiffuseColor=builder=>{
        setupDiffuse(builder);
        N.diffuseColor.rgb.assign(islandShaders.plantTint(...grain,N.diffuseColor.rgb,local));
      };
    }
    if(key.startsWith('sakura-bark')){
      const st=vec2(local.x.add(local.z.mul(.72)),local.y),noise=SAND.noise.value;
      const warp=texture(noise,st.mul(.19)).g;
      const furrow=texture(noise,vec2(st.x.mul(1.46).add(warp.mul(.24)),st.y.mul(.17))).g;
      const pore=texture(noise,st.mul(vec2(.38,3.7))).b;
      node.colorNode=vec3(furrow.mul(.95).add(.58).add(smoothstep(.71,.94,pore).mul(.37)));
    }else if(key.startsWith('sakura-volume')){
      const dir=N.cross(N.dFdx(N.positionView),N.dFdy(N.positionView)).normalize();
      const facing=dot(dir,N.positionView.normalize()).abs();
      const close=smoothstep(32,125,N.positionView.length()).oneMinus();
      node.opacityNode=mix(float(1),smoothstep(.06,.46,facing),close.mul(N.step(.16,uv().x.max(uv().y))));
    }
  }
  function pavement(node,mat){
    const c=attribute('color','vec3'),noise=pair(SAND.noise.value);
    node.vertexColors=false;
    if(mat.sportGrain){
      node.colorNode=islandShaders.sportsTint(...noise,...pair(meadowTexture()),...pair(mat.sportGrain),
        c,positionWorld.xz.sub(vec2(SITE.sports.x,SITE.sports.z)),attribute('finish','float'),N.positionView);
    }else if(mat.lawnPatch){
      node.colorNode=islandShaders.lawnTint(...noise,...pair(meadowTexture()),c,attribute('lawnPatch','vec4'));
    }else{
      const tile=vec3(N.varying(N.positionGeometry).xz,attribute('stonePaving','float'));
      node.colorNode=islandShaders.stoneTint(c,tile);
      if(!mat.roadBed)return;
      node.colorNode=islandShaders.gravelTint(...noise,node.colorNode,tile,live(WIND.rain),live(roadWater));
      const heights=pair(metroEnvironment.value),road=vec2(attribute('roadBed','float'),positionWorld.y);
      lightPass(node,light=>N.Fn(()=>{
        const wet=islandShaders.gravelLight(...noise,...heights,light,live(roadWater),road,
          cameraPosition.sub(positionWorld),normalWorld,tile,live(metroOrigin),live(waterSky),live(metroNight)).toVar();
        N.diffuseColor.a.assign(wet.a);
        return wet.rgb;
      })());
    }
  }
  // Insert the original fragment operation before fog and preserve the lighting
  // result computed by Three. Alpha on opaque roads carries puddle coverage.
  function lightPass(node,transform){
    const before=node.setupLighting.bind(node);
    node.setupLighting=builder=>transform(before(builder));
  }
  function glass(node,panes){
    const heights=texture(metroEnvironment.value);
    const roomArgs=[cameraPosition,live(metroOrigin),live(waterLight),live(waterSky),live(metroNight)];
    const eye=cameraPosition.sub(positionWorld);
    const p=N.varying(N.positionGeometry),face=N.varying(N.normalGeometry);
    if(panes){
      const c=attribute('color','vec3');
      const mask=c.distance(vec3(...panes.first.toArray())).min(c.distance(vec3(...panes.second.toArray()))).lessThan(.00316);
      const along=face.x.abs().greaterThan(face.z.abs()).select(p.z,p.x);
      const data=vec4(along,p.y,0,N.varying(mask.select(float(1),float(0))));
      lightPass(node,light=>islandShaders.fittedWindows(heights,heights,data,vec4(...panes.dimensions),
        normalWorld,eye,...roomArgs,light));
    }else{
      const wall=N.varying(dot(N.positionGeometry.xz,N.normalGeometry.xz.abs()).mul(64).round()).setInterpolation('flat');
      lightPass(node,light=>islandShaders.towerWindows(heights,heights,p,face,eye,wall,...roomArgs,N.diffuseColor.rgb,light));
    }
  }
  function airportGlass(node,{target,strength,origin}){
    lightPass(node,light=>islandShaders.airportPane(light,normalWorld,cameraPosition,positionWorld,vec3(origin),
      live(waterSky),live(waterLight),live(metroNight),live(WIND.rain),live(strength),texture(target.texture,screenUV)));
  }
  function street(node,bake){
    const p=positionWorld.sub(live(metroOrigin)),view=positionWorld.sub(cameraPosition),side=normalWorld.y.abs().oneMinus();
    const heights=texture(metroEnvironment.value),noise=texture(SAND.noise.value),baked=texture(bake);
    node.colorNode=islandShaders.roadSurface(p,view,side);
    lightPass(node,light=>N.Fn(()=>{
      const wet=islandShaders.roadLighting(baked,baked,noise,noise,heights,heights,p,view,side,
        live(metroNight),live(WIND.rain),live(roadWater),live(metroOrigin),live(waterSky),N.diffuseColor.rgb,light).toVar();
      N.diffuseColor.a.assign(wet.a);
      return wet.rgb;
    })());
  }
  function pair(map){
    const t=texture(map);
    return [t,t];
  }
  function water(node,mat){
    const p=positionWorld,sea=mat.seaField,river=mat.riverField;
    const color=vec4(N.materialColor.rgb,1);
    if(mat.cascadeTime){
      node.colorNode=islandShaders.cascade(attribute('aFlow','vec3'),live(mat.cascadeTime));
      node.opacityNode=float(1);
      return;
    }
    if(mat.poolField){
      const {bed,base,rect,clock}=mat.poolField,t=live(clock),wet=live(WIND.rain);
      const v=N.positionGeometry,h=attribute('hydro','vec3');
      const phase=vec2(dot(v.xz,vec2(.48,.28)).sub(t.mul(1.54)),dot(v.xz,vec2(-.22,.36)).sub(t.mul(.93)));
      node.positionNode=v.add(vec3(0,smoothstep(.02,.65,h.x).mul(dot(sin(phase),vec2(.065,.044))).mul(wet.mul(.45).add(1)),0));
      const result=islandShaders.travertine(...pair(bed),vec4(attribute('color','vec3'),1),p,h,normalWorld,
        cameraPosition,t,wet,live(poolHorizon),live(waterSky),live(poolTop),uniform(rect),float(base));
      node.vertexColors=false;
      node.colorNode=result.element(0);
      node.opacityNode=float(1);
      node.normalNode=N.cameraViewMatrix.mul(vec4(result.element(1).xyz,0)).xyz;
      const reflection=result.element(2);
      lightPass(node,lit=>lit.mul(reflection.w.oneMinus()).add(reflection.rgb));
      return;
    }
    const t=live(sea?sea.uTime:river?river.clock:mat.gardenPond?WIND.time:mat.lakeTime);
    let waves=p.xz.sub(vec2(1.1,.54).mul(t)),depth=float(-1),attenuation=vec3(1);
    if(sea){
      const xz=N.modelWorldMatrix.mul(vec4(N.positionGeometry,1)).xz,region=live(sea.uRiverBox);
      const channel=q=>texture(sea.uRiver.value,q.sub(region.xy).mul(region.zw));
      const amp=smoothstep(HALF-400,HALF+480,xz.abs().x.max(xz.abs().y)).oneMinus()
        .mul(smoothstep(60*WORLD_SCALE,170,channel(xz).level(0).r.mul(255)).mul(.9).add(.1));
      const swell=sin(dot(xz,vec2(.045,.013)).sub(t.mul(1.25))).mul(.34)
        .add(sin(dot(xz,vec2(-.02,.06)).sub(t.mul(1.05))).mul(.24))
        .add(sin(xz.x.add(xz.y).mul(.028).sub(t.mul(.7))).mul(.51));
      const bed=texture(bedTexture(),xz.div(N1*CELL).add(.5)).level(0);
      const gale=smoothstep(5,21,float(32).sub(dot(bed.rg,vec2(256,1)).mul(255/128))).mul(live(WIND.gale));
      const wave=swell.add(gale.mul(swell.mul(.85).add(sin(dot(xz,vec2(.034,.027)).sub(t.mul(1.1))).mul(1.12))));
      node.positionNode=N.positionGeometry.add(vec3(0,wave.mul(amp),0));
      node.maskNode=channel(p.xz).g.lessThanEqual(.5);
      node.colorNode=islandShaders.seaTint(color,N.positionView,p.xz,t,p.y,vec2(SEA_KARST.x,SEA_KARST.z),float(HALF));
    }else if(river){
      let coord;
      if(river.moatPath){
        coord=islandShaders.moatWaves(p,vec2(SITE.japan.x,SITE.japan.z),live(river.moatPath),float(MOAT_SPEED),t);
      }else{
        const flow=attribute('aFlow','float'),side=attribute('aSide','float'),phase=flow.sub(t.mul(3.6));
        coord=vec2(side,phase);
        const wave=sin(phase.mul(.83).add(side.mul(7))).mul(.043).add(sin(phase.mul(1.47).sub(side.mul(17))).mul(.023));
        const fade=river.source?float(1):smoothstep(0,3.2,N.positionGeometry.y);
        node.positionNode=N.positionGeometry.add(vec3(0,wave.mul(smoothstep(0,16,flow.abs())).mul(fade),0));
        if(river.streamLength)depth=attribute('aDepth','float');
        if(river.source||river.streamLength){
          const k=river.streamLength?smoothstep(22,59,flow.negate().min(flow.add(river.streamLength))):
            smoothstep(6,51,flow.add(qingxiPath.length));
          attenuation=mix(vec3(.018,.053,.065),vec3(1),k);
        }
      }
      node.colorNode=islandShaders.riverTint(color,coord,p);
      waves=coord.mul(vec2(37,1));
    }else if(!mat.gardenPond){
      node.colorNode=islandShaders.lakeTint(vec4(N.materialColor.rgb,N.materialOpacity),N.positionView,p.xz,t,vec3(WHIRL.x,WHIRL.z,WHIRL.r));
      node.opacityNode=float(1);
    }
    const detail=pair(waveDetailTexture()),bed=pair(bedTexture());
    lightPass(node,lit=>islandShaders.waterLightPass(...detail,...bed,p,cameraPosition,waves,float(sea ? .135 : river ? .158 : mat.gardenPond ? .055 : .076),
      depth,t,float(1/(N1*CELL)),live(WIND.rain),live(waterLight),live(waterSky),live(poolTop),live(poolHorizon),lit).mul(attenuation));
  }
  function ground(node,{maps,sun,volcanic}){
    const rock=vec4(N.varying(N.positionGeometry),attribute('rockMask','float'));
    const weights=attribute('groundCover','vec4'),cover=weights.xyz,sand=weights.w;
    const snow=pair(snowTracks.texture.value),area=uniform(snowTracks.area);
    const noise=pair(SAND.noise.value),view=N.positionView.negate();
    const data=islandShaders.groundSurface(...noise,...pair(SAND.tracks.map),...pair(meadowTexture()),
      ...pair(maps.powderMap),...snow,attribute('color','vec3'),rock,cover,sand,view,N.normalView,
      cameraPosition,N.cameraViewMatrix,live(SAND.migration),live(SAND.drift),live(SAND.lift),
      uniform(SAND.tracks.bounds),area,live(WIND.rain),vec3(YARDANG.x,YARDANG.z,YARDANG.ang));
    // 颜色已包含顶点色；粗糙度、法线和积雪共用一次高度场采样。
    node.vertexColors=false;
    node.colorNode=data.element(0).rgb;
    node.roughnessNode=data.element(0).w;
    node.normalNode=data.element(1).xyz;
    if(volcanic)node.emissiveNode=islandShaders.basalt(...noise,rock.xyz,vec2(VOLCANO.x,VOLCANO.z),live(magmaTime),live(magmaHeat));
    const modelFor=node.setupLightingModel.bind(node);
    const red=uniform(1).onRenderUpdate(()=>sun.color.r*sun.intensity);
    const ray=live(waterLight);
    const dunes=pair(maps.dunes.map),bounds=uniform(maps.dunes.area);
    node.setupLightingModel=builder=>{
      const model=modelFor(builder),start=model.start.bind(model);
      model.start=ctx=>{
        start(ctx);
        const {directDiffuse,directSpecular,indirectDiffuse}=ctx.context.reflectedLight;
        const lighting=islandShaders.groundLight(...snow,...dunes,directDiffuse,directSpecular,indirectDiffuse,
          data,N.normalView,view,rock,sand,N.cameraViewMatrix.mul(vec4(ray,0)).xyz,ray,red,live(WIND.rain),bounds,area).toVar();
        directDiffuse.assign(lighting.element(0));
        directSpecular.assign(lighting.element(1));
        indirectDiffuse.assign(lighting.element(2));
        const shaded=sand.greaterThan(.18).and(rock.y.greaterThan(5)).or(cover.z.greaterThan(.5));
        N.diffuseColor.a.assign(shaded.select(float(254/255),float(1)));
      };
      return model;
    };
  }
  function surfaces(renderer,scene,terrain){
    const seen=new Set(),reflections=[];
    snowTracks.paint(0,0);
    const sun=scene.children.find(obj=>obj.isDirectionalLight);
    scene.traverse(obj=>{
      const mat=obj.material,g=obj.geometry;
      if(!mat || !g) return;
      if(g.attributes.cover && g.attributes.sandstone && !g.attributes.groundCover) packTerrainChannels(g);
      // r149 把整批实例的范围存在 geometry 上。r182 若再乘一次实例矩阵，
      // 远离世界原点的街区、树丛和阴影会在转动相机时错误消失。
      if(obj.isInstancedMesh && g.boundingSphere) obj.boundingSphere=g.boundingSphere;
      // WebGPU 需要完整的顶点布局，包括原先由 GLSL 直接投影的点和广告板。
      if(!g.attributes.normal && (obj.isPoints || obj.isMesh)){
        const count=g.attributes.position.count;
        const normals=new Float32Array(count*3);
        for(let i=1;i<normals.length;i+=3) normals[i]=1;
        g.setAttribute('normal',new T.BufferAttribute(normals,3));
        if(obj.isPoints && mat.map && !g.attributes.uv)
          g.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2).fill(.5),2));
      }
      if(g.attributes.paper && g.attributes.paper.array instanceof Uint8Array)
        g.setAttribute('paper',new T.Float32BufferAttribute(g.attributes.paper.array,1));
      if(seen.has(mat)) return;
      seen.add(mat);
      if(mat.airportGlass?.reflect){
        reflections.push(mat.airportGlass.reflect);
        // 首帧先以渲染目标的格式分配镜面。否则远景绑定的纹理会在进机场时被替换。
        const prior=renderer.getRenderTarget();
        try{
          renderer.setRenderTarget(mat.airportGlass.target);
          renderer.clear();
        }finally{renderer.setRenderTarget(prior);}
      }
      if(g.attributes.shoreDistance) mat.gardenPool=true;
      if(g.attributes.fold && g.attributes.printStyle) mat.noren=true;
      if(g.attributes.paper) mat.paperLamp=true;
      if(g.attributes.pearlZone){
        mat.pearlTower=true;
      }else if(g.attributes.puff){
        const puff=attribute('puff','vec4'),time=live(WIND.time);
        const life=fract(puff.y.add(time.mul(puff.z.mul(.022).add(.062))));
        const a=puff.w.mul(6.283).add(life.mul(.83));
        const move=vec2(cos(a),sin(a)).mul(puff.z.mul(8).add(5).add(life.mul(17)))
          .add(live(WIND.vector).mul(life.mul(life)).mul(4.1))
          .add(vec2(sin(a.add(time.mul(.51))),cos(a.mul(2).add(time.mul(.43)))).mul(life).mul(6));
        const center=vec3(puff.x.mul(65).add(move.x),life.mul(112),move.y);
        mat.positionNode=billboard(center,N.positionGeometry.xy.mul(life.mul(54).add(15).add(puff.z.mul(8))));
        const billow=texture(SAND.noise.value,uv().mul(.43).add(life.mul(.2))).g;
        mat.colorNode=N.materialColor.rgb.mul(billow.mul(.19).add(.86).add(uv().y.mul(.045)));
        const edge=uv().sub(.5).length().add(billow.sub(.5).mul(.34));
        mat.opacityNode=smoothstep(.04,.49,edge).oneMinus().mul(.29).mul(smoothstep(0,.065,life)).mul(smoothstep(.14,.94,life).oneMinus());
      }else if(g.attributes.petalTint){
        const origin=attribute('origin','vec4'),seed=attribute('seed','vec4'),time=live(WIND.time);
        mat.positionNode=islandShaders.fallingPetal(N.positionGeometry,origin,seed,time,live(WIND.vector));
        mat.colorNode=attribute('petalTint','vec3').mul(smoothstep(0,.72,live(waterSky).b).mul(.86).add(.18));
      }else if(g.attributes.cover && g.attributes.sandstone){
        mat.groundSurface={maps:terrain.material.groundMaps,sun,volcanic:mat!==terrain.material};
      }else if(g.attributes.stonePaving){
        mat.stonePaving=true;
        mat.roadBed=!!g.attributes.roadBed;
      }else if(g.attributes.lawnPatch){
        mat.lawnPatch=true;
      }
    });
    return reflections;
  }
  function createFilm(renderer,camera,scene,terrain,boostView){
    const reflections=surfaces(renderer,scene,terrain);
    const target=depthBuffer=>new T.RenderTarget(1,1,{
      type:T.HalfFloatType,samples:depthBuffer?4:0,depthBuffer,depthTexture:depthBuffer?new T.DepthTexture(1,1,T.UnsignedIntType):null
    });
    const frame=target(true),bright=target(false),halo=target(false);
    const size=new T.Vector2(),pixel=uniform(new T.Vector2()),clip=uniform(new T.Vector2());
    const focal=uniform(1),projection=uniform(new T.Vector2()),viewUp=uniform(new T.Vector3());
    const cameraToWorld=uniform(new T.Matrix3()),eye=uniform(camera.position);
    const quad=fragmentNode=>{
      const mat=new T.NodeMaterial();
      mat.depthTest=mat.depthWrite=false;
      mat.fragmentNode=fragmentNode;
      return new T.QuadMesh(mat);
    };
    // 同原版 1/3 分辨率高光提取及 1/8 分辨率扩散，各使用 3x3 二项式核。
    function diffuse(src,first){
      const tap=texture(src.texture);
      let sum=vec3(0);
      for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
        let c=tap.sample(screenUV.add(pixel.mul(vec2(x,y)).mul(first?1:5))).rgb;
        if(first){
          const peak=c.r.max(c.g).max(c.b);
          c=c.mul(smoothstep(.48,1.08,peak)).mul(float(2).div(peak.max(.01)).min(1));
        }
        sum=sum.add(c.mul((x?1:2)*(y?1:2)/16));
      }
      return quad(vec4(sum,1));
    }
    const isolate=diffuse(frame,true),spread=diffuse(bright,false);
    const src=texture(frame.texture),b=texture(bright.texture),h=texture(halo.texture),noise=texture(SAND.noise.value);
    const depth=texture(frame.depthTexture);
    const grade=islandShaders.islandGrade(src,src,b,b,h,h,noise,noise,depth,vec2(screenUV.x,screenUV.y.oneMinus()),
      pixel,clip,focal,live(metroNight),viewUp,projection,cameraToWorld,eye,live(roadWater),live(WIND.rain),live(WIND.time));
    const graded=target(false),compose=quad(grade);
    const encoded=texture(graded.texture);
    const ray=screenUV.sub(vec2(.5,.46)),strength=live(boostView.strength);
    const delta=ray.mul(smoothstep(.14,.51,ray.mul(vec2(1,.54)).length())).mul(strength).mul(.095/12);
    const finish=quad(N.Fn(()=>{
      const sum=encoded.sample(screenUV).toVar();
      N.Loop({start:1,end:13},({i})=>{sum.addAssign(encoded.sample(screenUV.sub(delta.mul(float(i)))));});
      return sum.div(13);
    })());
    function resize(){
      renderer.getDrawingBufferSize(size);
      frame.setSize(size.x,size.y);
      graded.setSize(size.x,size.y);
      bright.setSize(Math.ceil(size.x/3),Math.ceil(size.y/3));
      halo.setSize(Math.ceil(size.x/8),Math.ceil(size.y/8));
      pixel.value.set(1/size.x,1/size.y);
    }
    return {
      async compile(){
        resize();
        renderer.setRenderTarget(frame);
        try{await renderer.compileAsync(scene,camera);}
        finally{renderer.setRenderTarget(null);}
      },
      render(){
        resize();
        clip.value.set(camera.near,camera.far);
        camera.updateMatrixWorld();
        cameraToWorld.value.setFromMatrix4(camera.matrixWorld);
        viewUp.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
        projection.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
        focal.value=size.y*projection.value.y*.5;
        for(const reflect of reflections) reflect(renderer,scene,camera);
        renderer.setRenderTarget(frame);
        renderer.render(scene,camera);
        renderer.setRenderTarget(bright);isolate.render(renderer);
        renderer.setRenderTarget(halo);spread.render(renderer);
        if(!boostView.strength.value){renderer.setRenderTarget(null);compose.render(renderer);return;}
        renderer.setRenderTarget(graded);compose.render(renderer);
        renderer.setRenderTarget(null);finish.render(renderer);
      }
    };
  }
  return {createRenderer,createFilm,fallback,Particles};
})();
