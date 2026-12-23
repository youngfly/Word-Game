/* 云端漫游 v1.0 · 全岛地图（M 键开关）与右上角圆形小地图：按真实地形高度与场景位置绘制 */
'use strict';

const MAP_PX = 1152, MAP_HEIGHT = 960, BASE_PX = 1152, MAP_SPAN = WORLD+400*WORLD_SCALE;
const ATLAS_WIDTH = 7920*WORLD_SCALE, ATLAS_SCALE = MAP_PX/ATLAS_WIDTH;
const MINI_PX = 220, MINI_RANGE = 650*WORLD_SCALE;                // 小地图画布边长 / 显示半径（世界单位）
const MAP_DEEP_WATER='rgb('+mapWaterColor(24).join(',')+')';

// 河、湖和海按同一水深连续着色，底图外的深海与最深色一致。
function mapWaterColor(depth) {
  const shallow=smoothstep(0,7,depth), deep=smoothstep(4,24,depth);
  return [lerp(lerp(113,52,shallow),23,deep),lerp(lerp(207,149,shallow),79,deep),
    lerp(lerp(225,199,shallow),133,deep)];
}

// 通航河床在湖内仍有一段深槽。地图在岸线附近逐渐改用湖盆水深，
// 避免把河床的圆形端点画在湖里；实际水位、河床和船只吃水不变。
function mapWaterDepth(x,z,depth) {
  const lake=lakeZoneAt(x,z);
  if(!lake)return depth;
  const d=lakeDist(lake,x,z);
  const outer=1+LAKE_BANK;
  if(d>=outer)return depth;
  const basin=lake.level-lakeShape(lake.level,Math.min(1,d),lake);
  const excess=Math.max(0,depth-basin);
  return depth-excess*(1-smoothstep(1-LAKE_SHORE,outer,d));
}

function createWorldMap(grid, host, miniHost, travel) {
  const mk = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const cv = mk(MAP_PX); cv.height=MAP_HEIGHT; cv.className = 'mapcv'; host.appendChild(cv);
  const g = cv.getContext('2d');
  const base = mk(BASE_PX), bg = base.getContext('2d');   // 地形底图只画一次
  const mini = mk(MINI_PX), mg = mini.getContext('2d');    // 右上角小地图
  if (miniHost) miniHost.appendChild(mini);
  // 全岛视图默认覆盖三座岛，驶入远海后平移以保留玩家标记。
  let left, north;
  const px = x => (x-left)*ATLAS_SCALE, py = z => (z-north)*ATLAS_SCALE;
  const guideSites=[...SITES,...CITY_TOWERS,JET_DOCK,...SKI_STARTS,NORTH_ICE,INARI,SPHINX,YARDANG,
    {id:'volcano',name:'火山岛',x:VOLCANO.x,z:VOLCANO.z+VOLCANO.r+45,arrivalRadius:0},
    {id:'seaKarst',name:SEA_KARST.name,...SEA_KARST.landing,arrivalRadius:0,ang:-Math.PI/2}
  ];
  // 大小地图共用市中心入口，图鉴保留各地标和近郊设施。
  const citySites=new Set([...CITY_TOWERS,SITE.northAirport,SITE.launch,SITE.research,
    SITE.starlight,SITE.sports,SITE.nuclear]);
  // 建筑群共用园林南门外的主路交叉口，图鉴保留各建筑条目。
  const courtEntrance={id:'chinaCourt',name:CHINA_COURT.name,...courtSite(0,92),arrivalRadius:0};
  // 日式园区统一从天守阁进入，千本鸟居仍可在图鉴中单独前往。
  // 赤岩峡谷只保留高处的台地石城，三处石窟仍可从图鉴前往。
  // 镜湖西岸共用路网中心的小镇入口。
  const westShore=new Set([SITE.castle,SITE.windmill,SITE.village,SITE.lakeVillage,SITE.rome]);
  // 沙漠及南缘村寨共用吉萨金字塔群入口。
  const gizaSurroundings=new Set([SPHINX,YARDANG,SITE.simbel,SITE.karnak,SITE.luxor,SITE.savanna]);
  const destinations=guideSites.filter(s=>!citySites.has(s) && !westShore.has(s) && !gizaSurroundings.has(s) &&
    !s.court && s!==INARI && !s.grotto && s!==JET_DOCK);
  destinations.push(courtEntrance);
  const pinLabel=s=>s===SITE.metro?'镜湖新城 · 市中心':s===SITE.japan?'日式园区 · 天守阁':s.name;
  const landmarks = [
    ...FORESTS, STEPPE, SAVANNA, ...LAKES, TRAVERTINE, WULING,
    {name:FJORD.name,...fjordPoint(555,-665)},
    {name:KARST.name,x:KARST.water.x,z:KARST.water.z},
    {name:'青溪',x:3520,z:creekSection(3520).z},
    {name:SEA_KARST.name,x:SEA_KARST.x+250,z:SEA_KARST.z},
    {name:'火山岛',x:VOLCANO.x,z:VOLCANO.z}, {name:'热带雨林',x:JUNGLE.x,z:JUNGLE.z},
    {name:CANYON.name,x:-812*WORLD_SCALE,z:431*WORLD_SCALE}
  ];
  const toBase = (w) => (w / MAP_SPAN + 0.5) * BASE_PX;
  const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

  function drawBase() {
    const img = bg.createImageData(BASE_PX, BASE_PX), d = img.data;
    const solid = grid.buildingAt;   // 只标建筑，不含树
    for (let py = 0; py < BASE_PX; py++) {
      const z = (py / BASE_PX - 0.5) * MAP_SPAN;
      for (let px = 0; px < BASE_PX; px++) {
        const x = (px / BASE_PX - 0.5) * MAP_SPAN, h = getHeight(x, z);
        const wl = waterLevelAt(x, z), depth = wl - h;                  // 当地水面与水深
        let r, gg, b;
        const k = (py * BASE_PX + px) * 4;
        // 湖心石台位于原湖床上方，按可通行轮廓绘制到大小地图。
        if(depth>0 && Math.abs(x-SITE.mosque.x)<SITE.mosque.r2 &&
          Math.abs(z-SITE.mosque.z)<SITE.mosque.r2 && grid.deckAt(x,z)>wl) {
          const color=solid(x,z)?[183,124,78]:[247,233,201];
          d[k]=color[0]; d[k+1]=color[1]; d[k+2]=color[2]; d[k+3]=255;
          continue;
        }
        if (depth>0) {
          const pool=terracePoolAt(x,z);
          const water=pool?terraceTint(pool,depth):mapWaterColor(mapWaterDepth(x,z,depth));
          d[k]=water[0]; d[k+1]=water[1]; d[k+2]=water[2]; d[k+3]=255;
          continue;
        }
        [r,gg,b]=terrainColor(x,z,h,getSlope(x,z));
        if (solid(x, z)) { r = lerp(r, 0.78, 0.8); gg = lerp(gg, 0.42, 0.8); b = lerp(b, 0.30, 0.8); }   // 建筑
        const contrast=iceRegion(x,z)?1-.58*polarCover(x,z,h):1;
        const relief=clamp(1+(getHeight(x+10,z+10)-getHeight(x-10,z-10))*0.012*WORLD_SCALE*contrast,0.68,1.24);
        r*=relief; gg*=relief; b*=relief;
        d[k] = r * 255; d[k + 1] = gg * 255; d[k + 2] = b * 255; d[k + 3] = 255;
      }
    }
    bg.putImageData(img, 0, 0);
    bg.save();
    bg.translate(toBase(SITE.northAirport.x),toBase(SITE.northAirport.z));
    bg.scale(BASE_PX/MAP_SPAN,BASE_PX/MAP_SPAN);
    bg.fillStyle='#929ea6';
    bg.fillRect(-115,-202,153,404);
    for(const z of [-190,190]) bg.fillRect(-160,z-24,75,48);
    bg.fillStyle='#465568';
    const strip=NORTH_STRIP;
    bg.fillRect(strip.x-strip.width/2,strip.north,strip.width,strip.south-strip.north);
    bg.fillRect(114,-165,20,374);
    bg.fillStyle='#faf9ec';
    bg.fillRect(36,-119,66,238);
    for(let z=strip.north+15;z<strip.south-25;z+=48) bg.fillRect(strip.x-4,z,8,25);
    bg.restore();
    // 体育中心的跑道和场馆共用场景中的北向坐标。
    bg.save();
    bg.translate(toBase(SITE.sports.x),toBase(SITE.sports.z));
    bg.scale(BASE_PX/MAP_SPAN,BASE_PX/MAP_SPAN);
    bg.fillStyle='#d4dbcd';
    bg.fillRect(-172,-175,344,44);
    bg.fillRect(20,-135,19,282);
    bg.fillRect(-192,-163,378,18);
    bg.fillRect(-192,142,378,16);
    for(const x of [-192,173]) bg.fillRect(x,-150,12,300);
    for(const [id,x,z,a,w,depth] of SPORTS_BUILDINGS) {
      bg.save();
      bg.translate(x,z);
      bg.rotate(-a);
      bg.fillStyle=id===13 || id===11?'#9ec6d2':'#d6c8ac';
      bg.fillRect(-w/2,-depth/2,w,depth);
      bg.restore();
    }
    for(const [radius,color] of [[83,'#bb513d'],[68,'#459c61']]) {
      bg.fillStyle=color;
      bg.beginPath();
      bg.arc(-78,-58,radius,Math.PI,2*Math.PI);
      bg.arc(-78,58,radius,0,Math.PI);
      bg.closePath();
      bg.fill();
    }
    bg.fillStyle='#2979a7';
    for(const x of [67,132]) bg.fillRect(x-25,-117,50,73);
    bg.fillStyle='#e38a42';
    bg.fillRect(45,-28,46,69);
    bg.fillStyle='#177f7a';
    for(const x of [115,152]) bg.fillRect(x-15,-23,30,59);
    bg.fillStyle='#445e7a';
    bg.fillRect(52,60,116,75);
    bg.restore();
    // 漩涡按真实作用半径标在底图上，大小地图共用。
    bg.save();
    bg.translate(toBase(WHIRL.x),toBase(WHIRL.z));
    const vortexRadius=WHIRL.r*BASE_PX/MAP_SPAN;
    bg.lineWidth=1.15;
    bg.strokeStyle='rgba(194,249,255,.88)';
    for(let arm=0;arm<3;arm++) {
      bg.beginPath();
      for(let k=0;k<=60;k++) {
        const f=.16+.84*k/60,a=arm*2*Math.PI/3+3.9*Math.log(1+f*WHIRL.r*.043);
        bg.lineTo(Math.sin(a)*f*vortexRadius,Math.cos(a)*f*vortexRadius);
      }
      bg.stroke();
    }
    bg.restore();
    // 新城底图的街道、楼群与四片公园采用与场景相同的街距。
    const cityRect=(x,z,w,color)=>{
      bg.fillStyle=color;
      const size=w*BASE_PX/MAP_SPAN;
      bg.fillRect(toBase(SITE.metro.x+x)-size/2,toBase(SITE.metro.z+z)-size/2,size,size);
    };
    cityRect(0,0,CITY_EDGE*2,'#e6dcca');
    const villageColors={shop:'#af8372',house:'#c58559',orchard:'#64904b',field:'#bbad60'};
    for(const {x,z,w,kind} of METRO_FRINGE.lots)
      cityRect(x-SITE.metro.x,z-SITE.metro.z,w,villageColors[kind]);
    for(let i=-CITY_HALF;i<CITY_HALF;i++) for(let j=-CITY_HALF;j<CITY_HALF;j++) {
      const x=(i+.5)*CITY_BLOCK,z=(j+.5)*CITY_BLOCK;
      if(cityPlaza(SITE.metro.x+x,SITE.metro.z+z)) continue;
      cityRect(x,z,54,Math.abs(x)<CITY_BLOCK && Math.abs(z)<CITY_BLOCK?'#669e53':'#758795');
    }
    bg.beginPath(); bg.strokeStyle='#c53215'; bg.lineWidth=1.5;
    for(const p of INARI_PATH) bg.lineTo(toBase(p.x),toBase(p.z));
    bg.stroke();

    bg.lineWidth=1.55; bg.strokeStyle='#eed5a6'; bg.lineCap='round'; bg.lineJoin='round';
    for (const road of ROADS) {
      bg.beginPath();
      for (const [x,z] of road) bg.lineTo(toBase(x),toBase(z));
      bg.stroke();
    }
    bg.strokeStyle='#555f69'; bg.lineWidth=19*BASE_PX/MAP_SPAN;
    bg.beginPath();
    for(const [x,z] of AIRPORT_ROAD) bg.lineTo(toBase(x),toBase(z));
    bg.stroke();
  }

  // 由同一帧的投影生成点击区域，兼容旋转、地图平移及 CSS 缩放。
  const pins = [];
  function pointer(canvas) {
    const p={x:0,y:0,inside:false};
    function move(e) {
      const rect=canvas.getBoundingClientRect();
      p.x=(e.clientX-rect.left-canvas.clientLeft)*canvas.width/canvas.clientWidth;
      p.y=(e.clientY-rect.top-canvas.clientTop)*canvas.height/canvas.clientHeight;
      p.inside=true;
    }
    canvas.addEventListener('mousemove',move);
    canvas.addEventListener('mouseleave',()=>{p.inside=false;});
    return {p,move};
  }
  const atlasMouse=pointer(cv), miniMouse=pointer(mini);
  function pick() {
    const p=atlasMouse.p;
    if(!p.inside) return;
    let nearest,best=11;
    for(const pin of pins){
      const dist=Math.hypot(p.x-pin.x,p.y-pin.y);
      if(dist<best){ best=dist; nearest=pin; }
    }
    return nearest;
  }
  cv.addEventListener('click',e=>{
    if(!painted || host.classList.contains('hidden')) return;
    atlasMouse.move(e);
    const pin=pick();
    if(pin) travel(pin.s);
  });
  function hoverLabel(ctx,pin,small) {
    const {x,y,label}=pin;
    const size=small?14:22, height=size+14, gap=small?10:15;
    ctx.save();
    ctx.font='bold '+size+'px '+FONT;
    ctx.textBaseline='middle'; ctx.textAlign='center';
    const w=Math.min(ctx.measureText(label).width+20,small?MINI_PX*.72:MAP_PX-10);
    const r=MINI_PX/2;
    const above=small?y>=r:y>height+gap+4;
    const v=above?y-height-gap:y+gap;
    // 小地图有圆形裁剪，按标签最远一角所在的弦宽限制位置。
    const dy=Math.max(Math.abs(v-r),Math.abs(v+height-r));
    const inset=small?r-Math.sqrt(Math.max(0,(r-4)**2-dy**2)):5;
    const u=clamp(x,w/2+inset,(small?MINI_PX:MAP_PX)-w/2-inset);
    ctx.beginPath(); ctx.arc(x,y,small?6:9,0,Math.PI*2);
    ctx.fillStyle='#ff713a'; ctx.fill();
    ctx.strokeStyle='#fff9ed'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='rgba(51,34,26,.94)';
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(u-w/2,v,w,height,8);
    else ctx.rect(u-w/2,v,w,height);
    ctx.fill();
    ctx.fillStyle='#fff9ed'; ctx.fillText(label,u,v+height/2,w-14);
    ctx.restore();
  }
  mini.style.cursor='zoom-in';
  mini.addEventListener('click',()=>travel());

  function drawAtlas(pos) {
    pins.length=0;
    left=clamp(-3540*WORLD_SCALE,pos.x-ATLAS_WIDTH+280*WORLD_SCALE,pos.x-280*WORLD_SCALE);
    north=clamp(-3650*WORLD_SCALE,pos.z-MAP_HEIGHT/ATLAS_SCALE+280*WORLD_SCALE,pos.z-280*WORLD_SCALE);
    g.fillStyle=MAP_DEEP_WATER; g.fillRect(0,0,MAP_PX,MAP_HEIGHT);
    g.drawImage(base,px(-MAP_SPAN/2),py(-MAP_SPAN/2),MAP_SPAN*ATLAS_SCALE,MAP_SPAN*ATLAS_SCALE);
    g.lineJoin='round'; g.textBaseline='middle'; g.textAlign='center';
    // 经纬参考线只绘制在外海边缘，避免遮挡山脊和公路。
    g.fillStyle='rgba(255,255,255,0.48)';
    for (let m=-HALF;m<=HALF;m+=500*WORLD_SCALE) {
      g.fillRect(px(m),0,1.5,9); g.fillRect(px(m),MAP_HEIGHT-9,1.5,9);
      g.fillRect(0,py(m),9,1.5); g.fillRect(MAP_PX-9,py(m),9,1.5);
    }
    for(const s of destinations) pins.push({s,x:px(s.x),y:py(s.z),label:pinLabel(s)});
    // 以画布像素预留圆点、白边和文字描边。仅移动地名，点击位置始终与圆点一致。
    const occupied=pins.map(({x,y})=>({x,y,w:11,h:11}));
    occupied.push({x:px(pos.x),y:py(pos.z),w:17,h:17});
    g.font='bold 18px '+FONT;
    function textLabel(label,u,v) {
      const w=g.measureText(label).width/2+4,h=13;
      let x=u,y=v;
      // 从原锚点向外搜索，优先上下让位，尽量贴近对应地貌。
      search: for(let r=0;r<=96;r+=4){
        for(const [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0],[.7,-.7],[-.7,-.7],[.7,.7],[-.7,.7]]){
          const a=u+r*dx,b=v+r*dy;
          if(occupied.some(o=>Math.abs(a-o.x)<w+o.w && Math.abs(b-o.y)<h+o.h)) continue;
          x=a; y=b;
          break search;
        }
      }
      occupied.push({x,y,w,h});
      g.lineWidth=5; g.strokeStyle='rgba(255,253,242,0.97)'; g.strokeText(label,x,y);
      g.fillStyle='#214e48'; g.fillText(label,x,y);
    }
    for (const l of landmarks) textLabel(l.name,px(l.x)-(l===TRAVERTINE?62:0),py(l.z)+(l===LAKES[0]?-30:l===LAKES[1]?34:l===SOURCE_LAKE?32:0));
    for(const {x,y} of pins){
      g.strokeStyle='#fff8e9'; g.lineWidth=3;
      g.beginPath(); g.arc(x,y,5.9,0,2*Math.PI);
      g.fillStyle='#963e34'; g.fill(); g.stroke();
    }
    g.fillStyle='#fff9ed'; g.beginPath(); g.arc(MAP_PX-54,54,33,0,Math.PI*2); g.fill();
    g.fillStyle='#c44b31'; g.beginPath(); g.moveTo(MAP_PX-54,26); g.lineTo(MAP_PX-44,55); g.lineTo(MAP_PX-64,55); g.fill();
    g.fillStyle='#344451'; g.font='bold 17px '+FONT; g.fillText('北',MAP_PX-54,69);
    g.strokeStyle=g.fillStyle='#fff9ed'; g.lineWidth=4; g.beginPath();
    const end=32+1000*WORLD_SCALE*ATLAS_SCALE;
    g.moveTo(32,MAP_HEIGHT-41);g.lineTo(32,MAP_HEIGHT-30);g.lineTo(end,MAP_HEIGHT-30);g.lineTo(end,MAP_HEIGHT-41);g.stroke();
    g.font='bold 18px '+FONT; g.fillText(WORLD_SCALE+' 公里',(end+32)/2,MAP_HEIGHT-55);
  }

  // ang：画布上的朝向角（0 = 朝右，-π/2 = 朝上）
  function arrow(c, x, y, ang) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.beginPath(); c.moveTo(13, 0); c.lineTo(-8, 8); c.lineTo(-4, 0); c.lineTo(-8, -8); c.closePath();
    c.fillStyle = '#e8503a'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.lineJoin = 'round';
    c.fill(); c.stroke();
    c.restore();
  }

  // 右上角圆形小地图：以当前位置为中心，车头方向始终朝上——地图内容与外圈方向环一起转，中心箭头固定朝上
  function drawMini(pos, yaw, t) {
    const R = MINI_PX / 2;
    const rot = -Math.PI / 2 - Math.atan2(Math.cos(yaw), Math.sin(yaw));   // 把车头方向转到正上方
    const cs = Math.cos(rot), sn = Math.sin(rot);
    mg.save();
    mg.clearRect(0, 0, MINI_PX, MINI_PX);
    mg.beginPath(); mg.arc(R, R, R, 0, 6.283); mg.clip();
    mg.fillStyle = MAP_DEEP_WATER; mg.fillRect(0, 0, MINI_PX, MINI_PX);
    mg.translate(R, R);
    mg.rotate(rot);
    const half = (MINI_RANGE / MAP_SPAN) * BASE_PX;                                   // 在底图上要取的范围
    mg.drawImage(base, toBase(pos.x) - half, toBase(pos.z) - half, half * 2, half * 2, -R, -R, MINI_PX, MINI_PX);
    mg.restore();

    // 位置随朝向更新，即使鼠标不动也重新匹配最近的圆点。
    let hovered,best=8;
    mg.lineJoin='round';
    // 密集院落共用一个小地图标注，全岛地图保留每个独立落点。
    for (const s of destinations) {
      const label=pinLabel(s);
      const dx = (s.x - pos.x) / MINI_RANGE * R, dz = (s.z - pos.z) / MINI_RANGE * R;
      if (dx * dx + dz * dz > (R-16)*(R-16)) continue;
      const px = R + dx * cs - dz * sn, py = R + dx * sn + dz * cs;
      mg.beginPath(); mg.arc(px, py, 4, 0, 6.283); mg.fillStyle = '#e8503a'; mg.fill();
      mg.lineWidth = 1.5; mg.strokeStyle = '#fff'; mg.stroke();
      if(miniMouse.p.inside){
        const dist=Math.hypot(miniMouse.p.x-px,miniMouse.p.y-py);
        if(dist<best){ best=dist; hovered={x:px,y:py,label}; }
      }
    }

    // 外圈方向环：刻度随地图一起转，北/东/南/西标在真实方位上
    mg.save();
    mg.translate(R, R);
    mg.strokeStyle = 'rgba(255,252,245,0.6)'; mg.lineWidth = 2;
    mg.beginPath(); mg.arc(0, 0, R - 7, 0, 6.283); mg.stroke();
    mg.rotate(rot);
    mg.strokeStyle = 'rgba(255,252,245,0.9)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283, inner = i % 6 === 0 ? R - 24 : R - 15;
      mg.beginPath(); mg.moveTo(Math.cos(a) * inner, Math.sin(a) * inner); mg.lineTo(Math.cos(a) * (R - 7), Math.sin(a) * (R - 7)); mg.stroke();
    }
    mg.restore();
    mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.font = '700 14px ' + FONT;
    for (const [name, a] of [['北', -Math.PI / 2], ['东', 0], ['南', Math.PI / 2], ['西', Math.PI]]) {
      const ang = a + rot, px = R + Math.cos(ang) * (R - 46), py = R + Math.sin(ang) * (R - 46);
      mg.lineWidth = 3; mg.strokeStyle = 'rgba(255,252,245,0.9)'; mg.strokeText(name, px, py);
      mg.fillStyle = name === '北' ? '#e8503a' : '#5b3d2e'; mg.fillText(name, px, py);
    }

    // 车头方向：固定在正上方
    mg.save();
    mg.translate(R, R);
    mg.beginPath(); mg.arc(0, 0, R - 7, -Math.PI / 2 - 0.3, -Math.PI / 2 + 0.3);
    mg.strokeStyle = '#e8503a'; mg.lineWidth = 8; mg.stroke();
    mg.beginPath(); mg.moveTo(0, -(R - 34)); mg.lineTo(-10, -(R - 14)); mg.lineTo(10, -(R - 14)); mg.closePath();
    mg.fillStyle = '#e8503a'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.lineJoin = 'round'; mg.fill(); mg.stroke();
    mg.restore();

    // 中心箭头：始终朝上（自己的车头方向）
    mg.beginPath(); mg.arc(R, R, 13 + Math.sin(t * 4) * 3, 0, 6.283);
    mg.fillStyle = 'rgba(232,80,58,0.28)'; mg.fill();
    arrow(mg, R, R, -Math.PI / 2);
    if(hovered) hoverLabel(mg,hovered,true);
  }

  const atlas = mk(MAP_PX); atlas.height=MAP_HEIGHT;
  let painted = false;
  drawBase();   // 载入时就把底图画好，开始后小地图马上能用

  return {
    canvas: cv,
    destinations,guideSites,
    drawLocator(canvas,site) {
      const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
      const scale=BASE_PX/MAP_SPAN*6*WORLD_SCALE;
      ctx.drawImage(base,toBase(site.x)-w*scale/2,toBase(site.z)-h*scale/2,w*scale,h*scale,0,0,w,h);
      ctx.beginPath();
      ctx.arc(w/2,h/2,9,0,2*Math.PI);
      ctx.fillStyle='#d34624';
      ctx.fill();
      ctx.lineWidth=4;
      ctx.strokeStyle='white';
      ctx.stroke();
    },
    toggle() {
      painted = false;
      atlasMouse.p.inside=miniMouse.p.inside=false;
      cv.style.cursor='default';
      host.classList.toggle('hidden');
      return !host.classList.contains('hidden');
    },
    get visible() { return !host.classList.contains('hidden'); },
    // 每帧重画大地图（打开时）和小地图，再叠加当前位置与朝向
    update(pos, yaw, t) {
      if (miniHost) drawMini(pos, yaw, t);
      if (host.classList.contains('hidden')) return;
      // 地图开启期间游戏暂停，仅刷新当前位置光圈。
      if (!painted) {
        drawAtlas(pos);
        atlas.getContext('2d').drawImage(cv,0,0);
        painted = true;
      } else g.drawImage(atlas,0,0);
      const u=px(pos.x), v=py(pos.z);
      g.beginPath(); g.arc(u, v, 12 + Math.sin(t * 4) * 3, 0, 6.283);
      g.fillStyle = 'rgba(232,80,58,0.28)'; g.fill();
      arrow(g, u, v, Math.atan2(Math.cos(yaw), Math.sin(yaw)));   // 大地图保持上北下南，箭头指向车头方向
      const hovered=pick();
      cv.style.cursor=hovered?'pointer':'default';
      if(hovered) hoverLabel(g,hovered,false);
    },
  };
}
