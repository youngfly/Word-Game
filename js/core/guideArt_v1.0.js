// 各地标相对中心的取景偏移、距离、方位和俯角（弧度）。
const GUIDE_VIEWS={
  simbel:[7,21,0,90,1.57,.04],yardang:[0,24,0,758,.78,.61],
  sphinx:[0,7.4,0,65,.64,.22],karnak:[0,7,10,259,.41,.67],luxor:[0,10,-59,102,3.34,.29],
  mogao:[0,17,0,64,1.51,.04],longmen:[0,15,0,70,1.57,.09],yungang:[0,15,0,56,1.71,.08],
  dashuifa:[0,12,0,111,-.19,.245],mosque:[-30,12,0,247,.94,.52],savanna:[0,4.8,38,38,3.29,.2],
  farm:[0,2,3,156,.48,.75],icefield:[0,65,0,2860,3.33,.72],haiyan:[-8,7.8,0,98,-1.57,.26],
  garden:[0,7,-14,102,.22,.55],qiniandian:[0,14,0,116,.21,.32],pagoda:[0,21,0,78,.51,.18],
  japan:[0,27,-42,125,.33,.25],castle:[0,37,0,178,.89,.31],town:[20,18,-20,82,-.65,.27],
  village:[5,6,36,40,3.35,.27],lakeVillage:[-35,5,-10,42,.89,.21],launch:[0,65,0,221,.36,.12],
  research:[0,13,0,144,-1.21,.24],metro:[0,255,0,1590,-.38,.39],sports:[0,5,0,422,3.44,.93],
  starlight:[-32,15,12,206,3.36,.58],northAirport:[-64,7,-151,1000,-1.04,.85],
  nuclear:[0,35,0,335,3.56,.44],windmill:[11.7,12,27.6,51,.99,.19],harbor:[0,6,12,100,.5,.36],
  jetDock:[0,2,0,45,1.04,.5],lighthouse:[0,21,0,75,.68,.17],runway:[-34,7,40,85,2.15,.4],
  rome:[0,11,-18,125,.49,.38],mesa:[0,7,0,125,.62,.42],moai:[0,7,0,415,.32,.58],
  maya:[0,17,0,151,.58,.34],machu:[0,55,-10,366,-.32,.49],beach:[0,4,0,124,.64,.44],
  volcano:[0,125,0,2760,.42,.65],seaKarst:[0,50,0,830,.9,.41],desert:[0,50,0,1750,.52,.82]
};

function guideCamera({site,name,tag}){
  const {id}=site;
  let origin=site, view=GUIDE_VIEWS[id], scale=id==='simbel'?SIMBEL_SCALE:site.scale||1;
  const lake=LAKES.find(l=>l.name===name);
  if(id==='volcano') origin={...VOLCANO,h:0};
  if(id==='seaKarst') origin=SEA_KARST;
  if(id==='desert') origin=GIZA_CENTER;
  if(CITY_TOWERS.includes(site)) view=[0,site.clear*.48,0,site.clear*1.43,site.x>SITE.metro.x?1.3:-1.3,.16];
  if(site.base) view=[0,site.base*.26,0,site.base*1.38,.35+GIZA.findIndex(p=>p.name===name)*.85,.36];
  if(tag==='雪山'){
    const i=SKI_STARTS.indexOf(site);
    origin=SNOW_PEAKS[i];
    view=[0,-160,0,1120,i*2+.46,.33];
  }
  if(lake) view=[0,0,0,lake.r*2.34,.54+LAKES.indexOf(lake),.76];
  if(tag==='神庙大道') view=[0,4,0,120,.09,.23];
  if(tag==='森林') view=[0,8,0,72,.53,.32];
  if(tag==='沙漠') view=[0,-8,85,154,2.92,.31];
  if(name===RAINBOW_FALL.name){
    origin={...RAINBOW_FALL,h:53};
    view=[0,0,0,189,-1.32,.29];
  }
  if(tag==='单人对打') view=[0,2,0,34,.4,.78];
  const [x,y,z,d,yaw,pitch]=view || (id?[0,9,0,86,.31,.52]:[0,15,0,480,.71,.53]);
  const focus=new THREE.Vector3(origin.x+x*scale,(origin.h??getHeight(origin.x,origin.z))+y*scale,origin.z+z*scale);
  const distance=d*scale;
  const camera=new THREE.PerspectiveCamera(48,5/3,Math.max(.12,distance*.005),distance*3.3+250);
  camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(focus);
  camera.position.y=Math.max(camera.position.y,getHeight(camera.position.x,camera.position.z)+distance*.04);
  camera.lookAt(focus);
  return {camera,focus,distance};
}

function createGuideArt(renderer,world,details,trees,hidden,models){
  const cache=new Map(),pending=new Map(),w=240,h=144;
  let observer,frame,target,pixels;
  async function capture(scene,camera,ctx){
    if(!target){
      target=new THREE.WebGLRenderTarget(w,h);
      useSRGB(target.texture);
      pixels=new Uint8Array(w*h*4);
    }
    const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
    const scale=renderer.isWebGPURenderer?Math.PI:1;
    const sky=new THREE.HemisphereLight(0xfffaff,0xdbe0d6,1.08*scale);
    const sun=new THREE.DirectionalLight(0xfff1d6,.96*scale);
    sun.position.set(-.6,1,.7).applyAxisAngle(new THREE.Vector3(0,1,0),camera.rotation.y);
    scene.add(sky,sun);
    let readback;
    try {
      renderer.shadowMap.enabled=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      if(renderer.isWebGPURenderer) readback=renderer.readRenderTargetPixelsAsync(target,0,0,w,h);
      else renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    } finally {
      scene.remove(sky,sun);
      renderer.shadowMap.enabled=shadows;
      renderer.setRenderTarget(previous);
    }
    // 先还原主场景，再等待拷贝。WebGPU 行首按 256 字节对齐，原点位于左上。
    const image=ctx.createImageData(w,h),data=readback?await readback:pixels;
    const stride=readback?Math.ceil(w*4/256)*256:w*4;
    for(let y=0;y<h;y++) image.data.set(data.subarray(y*stride,y*stride+w*4),(readback?y:h-1-y)*w*4);
    ctx.putImageData(image,0,0);
  }

  function landscape(entry,ctx){
    const {camera,focus,distance}=guideCamera(entry);
    const {background,fog}=world;
    const visible=[...hidden,...details].map(o=>[o,o.visible]);
    const restoreTrees=trees.previewTrees(camera.position);
    try {
      for(const obj of hidden) obj.visible=false;
      for(const mesh of details){
        const sphere=mesh.geometry.boundingSphere;
        mesh.visible=focus.distanceTo(sphere.center)<sphere.radius+350;
      }
      world.background=new THREE.Color(0xbadcf0);
      world.fog=new THREE.Fog(0xbadcf0,distance*1.12,distance*2.8+90);
      return capture(world,camera,ctx);
    } finally {
      restoreTrees();
      for(const [obj,state] of visible) obj.visible=state;
      Object.assign(world,{background,fog});
    }
  }


  function studio(source,category,ctx){
    const scene=new THREE.Scene(),model=source.clone();
    model.visible=true;
    model.position.set(0,0,0);
    model.rotation.set(0,0,0);
    if(source===models.canopy) model.scale.setScalar(1);
    scene.background=new THREE.Color(category==='植物'?0xe4f1de:0xdceef6);
    scene.add(model);
    model.updateMatrixWorld(true);
    const box=new THREE.Box3();
    model.traverseVisible(o=>{
      if(!o.isMesh || o.material.transparent) return;
      if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    if(box.isEmpty()) box.setFromObject(model);
    const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const tilt=source===models.board ? .86 : .24;
    const span=1.13*Math.max(size.y*Math.cos(tilt)+Math.hypot(size.x,size.z)*Math.sin(tilt),Math.hypot(size.x,size.z)*h/w);
    const camera=new THREE.OrthographicCamera(-span*w/h/2,span*w/h/2,span/2,-span/2,.01,span*10);
    camera.position.setFromSphericalCoords(span*4,Math.PI/2-tilt,category==='动物'?-1.4:1.06).add(center);
    camera.lookAt(center);
    return capture(scene,camera,ctx);
  }

  function draw({entry,category},canvas){
    const ctx=canvas.getContext('2d');
    if(entry.kind){
      if(sakuraKinds.has(entry.kind)){
        const tree=sakuraSpecimen(entry.kind);
        try {return studio(tree,category,ctx);}
        finally {for(const part of tree.children) part.material.dispose();}
      }
      const geo=trees.geos[entry.kind];
      if(!geo) return guideIllustration(ctx,entry);
      return studio(new THREE.Mesh(geo,MAT),category,ctx);
    } else if(entry.site) return landscape(entry,ctx);
    else if(entry.model||entry.id) return studio(models[entry.model||entry.id],category,ctx);
    else guideIllustration(ctx,entry);
  }

  function paint(node,image){
    node.getContext('2d').drawImage(image,0,0);
    node.previousElementSibling.hidden=true;
  }
  async function next(){
    frame=0;
    if(!pending.size) return;
    const [node,item]=pending.entries().next().value;
    pending.delete(node);
    try {
      const image=document.createElement('canvas');
      image.width=w; image.height=h;
      await draw(item,image);
      cache.set(item.key,image);
      paint(node,image);
    } catch(error){console.warn('图鉴缩略图生成失败',item.key,error);}
    if(pending.size && !frame) frame=requestAnimationFrame(next);
  }
  function stop(){
    observer?.disconnect();
    observer=null;
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    pending.clear();
  }
  function show(grid,entries){
    stop();
    const nodes=grid.querySelectorAll('canvas[data-art]');
    if(!nodes.length) return;
    function queue(node){
      const item=entries[node.dataset.art];
      pending.set(node,item);
      if(!frame) frame=requestAnimationFrame(next);
    }
    if(typeof IntersectionObserver!=='undefined'){
      const current=new IntersectionObserver(changes=>{
        if(current!==observer) return;
        for(const {target,isIntersecting} of changes){
          if(!isIntersecting) pending.delete(target);
          else if(cache.has(entries[target.dataset.art].key)) current.unobserve(target);
          else queue(target);
        }
      },{root:grid,rootMargin:'80px'});
      observer=current;
    }
    for(const node of nodes){
      const image=cache.get(entries[node.dataset.art].key);
      if(image) paint(node,image);
      else if(observer) observer.observe(node);
      else queue(node);
    }
  }
  return {show,stop};
}

// 小型草花只在玩家附近生成，天气也无法同时出现，使用固定的示意图。
function guideIllustration(c,{name,kind,icon}){
  const sea=/海/.test(name),sand=/沙/.test(name),snow=/雪/.test(name),night=/昼夜/.test(name);
  const wet=/雨|暴/.test(name)&&!sand,storm=/风暴|雷暴|龙卷/.test(name);
  const sky=c.createLinearGradient(0,0,0,144);
  sky.addColorStop(0,sand?'#ba7442':night?'#29356c':storm?'#284268':wet?'#7498b4':'#76c8ef');
  sky.addColorStop(1,sand?'#ffdb84':night?'#ffb87b':'#f8f8e0');
  c.fillStyle=sky;c.fillRect(0,0,240,144);
  function oval(x,y,a,b,color,r=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,r,0,Math.PI*2);c.fill();
  }
  function shape(color,...points){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.fill();
  }
  if(name==='晴天'){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(120+46*Math.cos(a),58+46*Math.sin(a),9,3,'#fff3ad',a);
    }
    oval(120,58,32,32,'#ffdb59');
  } else if(!wet&&!sand&&!snow&&!storm) oval(night?120:184,night?90:34,night?33:22,night?33:22,'#ffe192');
  if(sea||kind==='lotus'){
    c.fillStyle=storm?'#235579':'#339bb5';c.fillRect(0,94,240,50);
    for(let i=0;i<24;i++) oval(i*53%247,97+i*17%46,12,1.6,'#bde8ee',storm?-.24:0);
  } else {
    oval(42,145,196,58,sand?'#edb863':snow?'#acc5da':'#7aad82');
    oval(206,153,220,50,sand?'#d79249':snow?'#fafcff':'#4e9168');
  }
  if(kind){
    for(let i=-2;i<=2;i++){
      const x=120+i*34,y=38+Math.abs(i)*18;
      shape('#387550',x-3,131,x,y,x+3,131);
      for(const sign of [-1,1]) oval(x+sign*11,104,7,24,kind==='savannaGrass'?'#edbe5b':'#6da13e',sign*.63);
      if(kind==='flower'){
        for(let j=0;j<6;j++) oval(x+10*Math.cos(j*1.047),y+10*Math.sin(j*1.047),8,8,i%2?'#ffaeae':'#fff8eb');
        oval(x,y,7,7,'#ffb22b');
      }
      if(kind==='wheat') for(let j=0;j<8;j++) oval(x+(j%2?4:-4),y+j*4,4,8,'#ffce56',j%2 ? .55 : -.55);
      if(kind==='savannaGrass'||kind==='grass') for(let j=-3;j<=3;j++){
        shape(kind==='grass'?(j%2?'#489749':'#94c848'):(j%2?'#c49238':'#f3d471'),x-6,132,x+j*12,y+j*j*4,x+6,132);
      }
      if(kind==='corn') oval(x,y+17,10,26,'#ffd448',.22);
      if(kind==='lotus'||kind==='pumpkin') oval(120+i*14,kind==='lotus'?73:92,18,36,i%2?(kind==='lotus'?'#ffa7c9':'#f68a21'):(kind==='lotus'?'#ffd7e5':'#ffae38'),kind==='lotus'?i*.56:0);
    }
    return;
  }
  if(name==='平原草地') for(let i=0;i<48;i++) oval(i*53%240,100+i*31%44,2,5,i%3?'#a7cb57':'#ffdf78',.4);
  if(snow||name==='火山喷发'){
    shape('#566c83',0,144,103,39,137,39,240,144);
    shape(snow?'#fff':'#ff722f',65,78,103,39,137,39,186,89,135,69,119,96,103,66);
    if(!snow) for(let i=0;i<18;i++) oval(120+Math.sin(i)*i*3,36-i*2,4,5,'#ff5e1a');
    if(name==='雪崩') for(let i=0;i<24;i++) oval(133+i*2+17*Math.sin(i),58+i*3,12+i*.6,12,'#eefaff');
  }
  if(wet||storm||name==='流云'||sand){
    for(let i=0;i<7;i++) oval(17+i*35,34+Math.sin(i*2)*9,39,22,sand?'#cd8d51':storm?'#415774':wet?'#92aabd':'#ffffff');
  }
  if(wet||sand||name==='飘雪') for(let i=0;i<54;i++) oval(i*89%240,52+i*37%92,snow?2:1,snow?2:sand?16:6,sand?'#ffda82':'#e5faff',sand?1.44:.36);
  if(/雷暴|大风暴/.test(name)) shape('#fff188',130,30,94,82,119,78,103,122,151,64,127,67,152,30);
  if(name==='海上龙卷风') for(let i=0;i<20;i++) oval(120+14*Math.sin(i*.29),40+i*4,52-i*2.25,6,i%2?'#98acbc':'#718ea1');
  if(name==='风与气流') for(let i=0;i<7;i++) oval(32+i*27,52+19*Math.cos(i),22,4,'#effffa',-.35);
  if(name==='足球'||name==='射击'){c.font=gameFont(72,400);c.textAlign='center';c.fillText(icon,120,98);}
}
