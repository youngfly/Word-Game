// Run with Node and local Chrome. The simulation hooks below are injected only by this loopback server.
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=new Set([...html.matchAll(/<script src="(js\/[\w./-]+)"/g)].map(m=>'/'+m[1]));
function verify(labels){
  let fixed=12532;
  Math.random=()=>((fixed=Math.imul(fixed,1664525)+1013904223>>>0)/4294967296);
  const report=o=>fetch('/log',{method:'POST',body:String(o).slice(0,2400)});
  let last='',warnings=new Set();
  for(const key of ['warn','error'])console[key]=(...args)=>{
    if(key==='warn'){if(warnings.has(args[0]))return;warnings.add(args[0]);report(args.join(' '));return;}
    report(key+': '+args.map(x=>x?.stack||x).join(' '));
  };
  window.onerror=(m,f,l,c,e)=>console.error(e||m);
  window.onunhandledrejection=e=>console.error(e.reason);
  if(window.GPUDevice){
    const original=GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice=async function(...args){
      const device=await original.apply(this,args);
      device.addEventListener('uncapturederror',e=>console.error(e.error.message));
      return device;
    }
  }
  let frame=0;
  const timer=setInterval(async()=>{
    const stage=document.getElementById('loadingStage')?.textContent||document.getElementById('loading')?.textContent;
    if(last!==stage){last=stage;report(Math.round(performance.now())+' '+stage);}
    if(!window.__dbg)return;
    clearInterval(timer);
    const {renderer,scene,camera}=window.__dbg;
    if((new URLSearchParams(location.search).get('renderer')==='webgl')!==!renderer.backend?.isWebGPUBackend)console.error('Backend mismatch');
    report('Ready '+performance.now().toFixed(1)+'ms');
    report([renderer.backend?.isWebGPUBackend,THREE.REVISION,scene.children.length,renderer.domElement.dataset.renderer]);
    const gl=!renderer.backend?.isWebGPUBackend;
    const canvas=document.createElement('canvas');
    canvas.width=1920;canvas.height=12*270;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingQuality='high';
    renderer.setPixelRatio(1);renderer.setSize(1280,720,false);
    camera.aspect=16/9;camera.updateProjectionMatrix();
    const post=(url,image)=>fetch(url,{method:'POST',body:image.toDataURL().split(',')[1]});
    window.viewIndex=0;
    window.checkFrame=async()=>{
      if(++frame%5!==0||window.viewIndex>=labels.length)return;
      const i=window.viewIndex++;
      ctx.drawImage(renderer.domElement,(i%4)*480,Math.floor(i/4)*270,480,270);
      if(i+1!==labels.length)return;
      await post('/shot',canvas);
      if(gl)return report('DONE');
      const reference=new Image();
      reference.src='/reference.png';await reference.decode();
      const sheet=document.createElement('canvas');
      sheet.width=960;sheet.height=6*270;
      const side=sheet.getContext('2d',{willReadFrequently:true});
      const differences=[];
      for(const [j,label] of labels.entries()){
        const x=j%4*480,y=Math.floor(j/4)*270,row=j%6*270;
        side.drawImage(reference,x,y,480,270,0,row,480,270);
        side.drawImage(canvas,x,y,480,270,480,row,480,270);
        const first=side.getImageData(0,row,480,270).data;
        const second=side.getImageData(480,row,480,270).data;
        let sum=0;
        for(let k=0;k<first.length;k++)if(k%4!==3)sum+=Math.abs(first[k]-second[k]);
        differences.push(sum/(480*270*3));
        if(j%6===5)await post('/sheet-'+Math.floor(j/6),sheet);
      }
      report('RESULT '+JSON.stringify(differences));
    };
  },350);
}

const labels='city night road grass japan garden hall nuclear giza mosque harbor airport castle sports launch maya lava ice mountains ponds rome lakeVillage ruins lanterns sphinx yardang town village windmill research starlight pagoda haiyan machu moai mesa farm runway lighthouse simbel karnak luxor savanna beach dock inari terminal shops'.split(' ');
const out=path.join(root,'tests');
fs.mkdirSync(out,{recursive:true});
let chrome,timer,gl=true,saved=false;
function stop(error){
  if(error){console.error(error);process.exitCode=1;}
  clearTimeout(timer);chrome?.kill();server.close();server.closeAllConnections();
}
function start(){
  const executable=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'island-parity-'));
  const url='http://127.0.0.1:'+server.address().port+'/'+(gl?'?renderer=webgl':'');
  chrome=spawn(executable,['--headless=new','--enable-gpu','--no-first-run','--disable-background-networking',
    '--window-size=1280,800','--user-data-dir='+profile,url],{windowsHide:true,stdio:'ignore'});
  chrome.on('error',stop);
  timer=setTimeout(()=>stop('Render timed out'),125000);
}
const server=http.createServer((req,res)=>{
  const url=req.url.split('?')[0];
  if(url==='/'){
    res.setHeader('Content-Type','text/html; charset=utf-8');
    return res.end(html.replace('<head>','<head><script>('+verify.toString()+')('+JSON.stringify(labels)+')</script>'));
  }
  if(url==='/reference.png'&&!gl){
    res.setHeader('Content-Type','image/png');
    return res.end(fs.readFileSync(path.join(out,'render-gl.png')));
  }
  if(req.method==='POST'&&(url==='/log'||url==='/shot'||/^\/sheet-[0-7]$/.test(url))){
    let data='';
    req.on('data',c=>{data+=c;if(data.length>40000000)req.destroy();});
    req.on('end',()=>{
      if(url!=='/log'){
        const id=url==='/shot'?(gl?'gl':'gpu'):url.slice(1);
        fs.writeFileSync(path.join(out,'render-'+id+'.png'),Buffer.from(data,'base64'));
        if(url==='/shot')saved=true;
        return res.end();
      }
      res.end();
      if(data.startsWith('error:'))return stop(data);
      if(data==='DONE'&&gl&&saved){
        clearTimeout(timer);chrome.kill();saved=false;gl=false;return start();
      }
      if(data.startsWith('RESULT ')&&!gl&&saved){
        const scores=JSON.parse(data.slice(7));
        const mean=scores.reduce((a,b)=>a+b,0)/scores.length;
        const views=Object.fromEntries(labels.map((label,i)=>[label,scores[i]]));
        console.table(views);console.log('Mean RGB absolute error',mean);
        fs.writeFileSync(path.join(out,'render-report.json'),JSON.stringify({mean,views},null,2));
        return stop();
      }
      console.log(data);
    });
    return;
  }
  if(!files.has(url)){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type','text/javascript; charset=utf-8');
  let src=fs.readFileSync(path.join(root,url),'utf8');
  if(url.endsWith('/game_v1.0.js'))src=src.replace('freeze: false','freeze: true').replace(/    renderWorld\(\);\r?\n  \}\);/,`
    if(window.viewIndex>=0 && window.viewIndex<48){
      const m=SITE.metro,n=SITE.nuclear,j=SITE.japan;
      const site=(s,dx,h,dz,focus=10,hour=13)=>[s.x+dx,(s.h??getHeight(s.x,s.z))+h,s.z+dz,-dx,focus-h,-dz,hour];
      const [x,y,z,dx,dy,dz,hour]=[
        [m.x-144,m.h+65,m.z+150,0,-34,-130,11],[m.x+144,m.h+51,m.z+209,0,-18,-148,22],
        [m.x-144,m.h+3,m.z+140,0,-1,-72,16],[680,getHeight(680,-2860)+2.5,-2860,48,-6,-28,10],
        site(j,82,55,180,25),site(SITE.garden,21,40,101,6),site(SITE.qiniandian,23,19,97),site(n,0,105,205,107,10),
        site(SITE.desert,100,155,520,15,16),site(SITE.mosque,90,41,175),site(SITE.harbor,36,26,230,8,17),
        site(SITE.northAirport,168,25,60,19),site(SITE.castle,120,55,140),site(SITE.sports,60,65,180),
        site(SITE.launch,40,90,200,65),site(SITE.maya,160,130,265),
        site(VOLCANO,120,155,420,-60,17),[-580,330,-4650,0,-140,-200,14],
        [2050,260,-2110,0,-120,-430,12],[1270,230,-2190,0,-115,-180,15],
        site(SITE.rome,60,46,190),site(SITE.lakeVillage,100,38,102),site(SITE.dashuifa,50,42,110),site(j,-36,31,-166,10,21),
        site(SPHINX,150,53,121),site(YARDANG,-55,101,216),site(SITE.town,-41,24,103,7,21),
        site(SITE.village,34,24,71),site(SITE.windmill,13,22,44),site(SITE.research,36,24,102),
        site(SITE.starlight,-52,100,261,29,20),site(SITE.pagoda,18,28,74),site(SITE.haiyan,-70,22,20),
        site(SITE.machu,53,75,144),site(SITE.moai,-12,10,55,6),site(SITE.mesa,42,31,86),
        site(SITE.farm,27,35,82),site(SITE.runway,44,29,125),site(SITE.lighthouse,31,28,68,11,17),
        site(SITE.simbel,235,76,60,50),site(SITE.karnak,98,85,244),site(SITE.luxor,94,55,-210),
        site(SITE.savanna,-48,40,112),site(SITE.beach,55,31,108),site(JET_DOCK,15,6,37,2,15),
        site(INARI,9,6,21,2),site(SITE.northAirport,163,8,37,21,22),
        [m.x-144,m.h+4,m.z+140,-24,0,-51,19]
      ][window.viewIndex];
      camera.position.set(x,y,z);camera.lookAt(x+dx,y+dy,z+dz);
      WIND.rain.value=[1,2,26,47].includes(window.viewIndex)?.65:0;WIND.sea=0;roadWater.value=WIND.rain.value>.1?.9:0;
      WIND.time.value=4;WIND.vector.value.set(1,2);
      sky.update(camera,camera.position,hour,0,4);metroNight.value=sky.night;glow.visible=sky.night>.03;glowMat.opacity=sky.night*.95;
      for(const mill of mills)mill.rotation.z=-4.4;
      places.metroClocks.update(hour);places.trackTelescope(hour);places.starlight(4,camera);
      waterworks.update(4,camera.position);fountain.update(4,camera.position);
      boats.update(4);lakeBoat.update(4);
      water.update(4);lakes.update(4);river.update(4);clouds.update(0,4,sky.night);
    }
    renderWorld();window.checkFrame?.();
  });`);
  res.end(src);
});
server.listen(0,'127.0.0.1',start);

