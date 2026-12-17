/* 云端漫游 v1.0 · 全岛地图（M 键开关）与右上角圆形小地图：按真实地形高度与场景位置绘制 */
'use strict';

const MAP_PX = 1152, MAP_HEIGHT = 960, BASE_PX = 1152, MAP_SPAN = WORLD+400;
const ATLAS_WIDTH = 7920, ATLAS_SCALE = MAP_PX/ATLAS_WIDTH;
const MINI_PX = 220, MINI_RANGE = 650;                // 小地图画布边长 / 显示半径（世界单位）
const MAP_DEEP_WATER='rgb('+mapWaterColor(24).join(',')+')';

// 河、湖和海按同一水深连续着色，底图外的深海与最深色一致。
function mapWaterColor(depth) {
  const shallow=smoothstep(0,7,depth), deep=smoothstep(4,24,depth);
  return [lerp(lerp(113,52,shallow),23,deep),lerp(lerp(207,149,shallow),79,deep),
    lerp(lerp(225,199,shallow),133,deep)];
}

function createWorldMap(grid, host, miniHost, travel, trex) {
  const mk = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const cv = mk(MAP_PX); cv.height=MAP_HEIGHT; cv.className = 'mapcv'; host.appendChild(cv);
  const g = cv.getContext('2d');
  const base = mk(BASE_PX), bg = base.getContext('2d');   // 地形底图只画一次
  const mini = mk(MINI_PX), mg = mini.getContext('2d');    // 右上角小地图
  if (miniHost) miniHost.appendChild(mini);
  // 全岛视图默认覆盖三座岛，驶入远海后平移以保留玩家标记。
  let left, north;
  const px = x => (x-left)*ATLAS_SCALE, py = z => (z-north)*ATLAS_SCALE;
  const destinations=[...SITES,trex,JET_DOCK,...SKI_STARTS,INARI,{...SPHINX,id:'sphinx',name:'狮身人面像',r1:49,ang:1.04}];
  const landmarks = [
    ...FORESTS, STEPPE, SAVANNA, ...LAKES,
    {name:'火山岛',x:VOLCANO.x,z:VOLCANO.z}, {name:'热带雨林',x:JUNGLE.x,z:JUNGLE.z},
    {name:CANYON.name,x:-812,z:431}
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
        if (depth>0) {
          const water=mapWaterColor(depth);
          d[k]=water[0]; d[k+1]=water[1]; d[k+2]=water[2]; d[k+3]=255;
          continue;
        }
        [r,gg,b]=terrainColor(x,z,h,getSlope(x,z));
        if (solid(x, z)) { r = lerp(r, 0.78, 0.8); gg = lerp(gg, 0.42, 0.8); b = lerp(b, 0.30, 0.8); }   // 建筑
        const relief=clamp(1+(getHeight(x+10,z+10)-getHeight(x-10,z-10))*0.012,0.68,1.24);
        r*=relief; gg*=relief; b*=relief;
        d[k] = r * 255; d[k + 1] = gg * 255; d[k + 2] = b * 255; d[k + 3] = 255;
      }
    }
    bg.putImageData(img, 0, 0);
    bg.beginPath(); bg.strokeStyle='#c53215'; bg.lineWidth=1.5;
    for(const p of INARI_PATH) bg.lineTo(toBase(p.x),toBase(p.z));
    bg.stroke();

    bg.lineWidth=1.55; bg.strokeStyle='#eed5a6'; bg.lineCap='round'; bg.lineJoin='round';
    for (const road of ROADS) {
      bg.beginPath();
      for (const [x,z] of road) bg.lineTo(toBase(x),toBase(z));
      bg.stroke();
    }
  }

  // 由同一帧的投影生成点击区域，兼容旋转、地图平移及 CSS 缩放。
  const pins = [], nearby = [];
  function clickable(canvas, hits) {
    function pick(e) {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX-rect.left-canvas.clientLeft)*canvas.width/canvas.clientWidth;
      const y = (e.clientY-rect.top-canvas.clientTop)*canvas.height/canvas.clientHeight;
      let result, best = Infinity;
      for (const h of hits) {
        const dot = Math.hypot(x-h.x,y-h.y);
        const label = Math.abs(y-h.v)<h.height && Math.abs(x-h.u)<h.width;
        const score = dot<11 ? dot : label ? 12+Math.hypot(x-h.u,y-h.v) : Infinity;
        if (score<best) { best=score; result=h.s; }
      }
      return result;
    }
    canvas.addEventListener('mousemove', e=>{
      const s=pick(e);
      canvas.style.cursor = s ? 'pointer' : canvas===mini ? 'zoom-in' : 'default';
      canvas.title = s ? '传送到'+s.name : canvas===mini ? '点击展开全岛地图' : '点击建筑名称或圆点传送';
    });
    canvas.addEventListener('click', e=>{
      const s=pick(e);
      canvas.title='';
      if (s || canvas===mini) travel(s);
    });
  }
  clickable(cv,pins);
  clickable(mini,nearby);

  function drawAtlas(pos) {
    pins.length=0;
    left=clamp(-3540,pos.x-ATLAS_WIDTH+280,pos.x-280);
    north=clamp(-3650,pos.z-MAP_HEIGHT/ATLAS_SCALE+280,pos.z-280);
    g.fillStyle=MAP_DEEP_WATER; g.fillRect(0,0,MAP_PX,MAP_HEIGHT);
    g.drawImage(base,px(-MAP_SPAN/2),py(-MAP_SPAN/2),MAP_SPAN*ATLAS_SCALE,MAP_SPAN*ATLAS_SCALE);
    g.lineJoin='round'; g.textBaseline='middle'; g.textAlign='center';
    // 经纬参考线只绘制在外海边缘，避免遮挡山脊和公路。
    g.fillStyle='rgba(255,255,255,0.48)';
    for (let m=-HALF;m<=HALF;m+=500) {
      g.fillRect(px(m),0,1.5,9); g.fillRect(px(m),MAP_HEIGHT-9,1.5,9);
      g.fillRect(0,py(m),9,1.5); g.fillRect(MAP_PX-9,py(m),9,1.5);
    }
    for (const region of REGIONS) {
      const u=px(region.x), v=py(region.z);
      g.beginPath(); g.roundRect(u-51,v-21,102,42,10);
      g.fillStyle=region.color; g.fill();
      g.strokeStyle='#fff4d7'; g.lineWidth=2; g.stroke();
      g.font='bold 28px '+FONT; g.fillStyle='#fffcf3'; g.fillText(region.name,u,v+1);
    }
    function textLabel(label,u,v,color,size) {
      g.font='bold '+size+'px '+FONT;
      g.lineWidth=5; g.strokeStyle='rgba(255,253,242,0.97)'; g.strokeText(label,u,v);
      g.fillStyle=color; g.fillText(label,u,v);
    }
    for (const l of landmarks) textLabel(l.name,px(l.x),py(l.z),'#214e48',18);
    // 密集的山城用引线把标注拉到聚落外侧，点的位置保持真实。
    const offsets = {
      ski0:[68,-28], ski1:[-66,-32], ski2:[-51,-32], dashuifa:[57,23],
      moai:[48,23], maya:[-69,-18], machu:[-57,-24], launch:[21,25], trex:[-32,-28],
      castle:[26,-25], windmill:[-77,-3], town:[0,22], village:[-62,9], rome:[-29,25],
      lakeVillage:[26,27], garden:[-54,-13], qiniandian:[56,1], haiyan:[-50,23], japan:[54,-3], inari:[-49,-15], pagoda:[-34,-13],
      farm:[-24,25], runway:[54,-3], harbor:[-34,23], jetDock:[56,12], mesa:[-39,-25],
      savanna:[47,-25], desert:[-43,-28], sphinx:[76,-22], lighthouse:[-42,21], beach:[47,16],
      karnak:[71,1], luxor:[76,16], simbel:[-73,18], mosque:[-58,-15]
    };
    for (const s of destinations) {
      const u=px(s.x), v=py(s.z), [dx,dy]=offsets[s.id] || [0,24];
      const ink=districtAt(s.x,s.z).color;
      g.strokeStyle='#fff8e9'; g.lineWidth=3;
      g.beginPath(); g.moveTo(u,v); g.lineTo(u+dx,v+dy); g.stroke();
      g.beginPath(); g.arc(u,v,5.9,0,2*Math.PI); g.fillStyle=ink; g.fill(); g.stroke();
      textLabel(s.name,u+dx,v+dy,'#4c3026',20);
      pins.push({s,x:u,y:v,u:u+dx,v:v+dy,width:g.measureText(s.name).width/2+4,height:12});
    }
    g.fillStyle='#fff9ed'; g.beginPath(); g.arc(MAP_PX-54,54,33,0,Math.PI*2); g.fill();
    g.fillStyle='#c44b31'; g.beginPath(); g.moveTo(MAP_PX-54,26); g.lineTo(MAP_PX-44,55); g.lineTo(MAP_PX-64,55); g.fill();
    g.fillStyle='#344451'; g.font='bold 17px '+FONT; g.fillText('北',MAP_PX-54,69);
    g.strokeStyle=g.fillStyle='#fff9ed'; g.lineWidth=4; g.beginPath();
    const end=32+1000*ATLAS_SCALE;
    g.moveTo(32,MAP_HEIGHT-41);g.lineTo(32,MAP_HEIGHT-30);g.lineTo(end,MAP_HEIGHT-30);g.lineTo(end,MAP_HEIGHT-41);g.stroke();
    g.font='bold 18px '+FONT; g.fillText('1 公里',(end+32)/2,MAP_HEIGHT-55);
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
    nearby.length=0;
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

    // 附近的地点（位置跟着转，文字保持正向）
    mg.textAlign = 'center'; mg.textBaseline = 'bottom'; mg.lineJoin = 'round';
    mg.font = '700 13px ' + FONT;
    for (const s of destinations) {
      const dx = (s.x - pos.x) / MINI_RANGE * R, dz = (s.z - pos.z) / MINI_RANGE * R;
      if (dx * dx + dz * dz > (R-16)*(R-16)) continue;
      const px = R + dx * cs - dz * sn, py = R + dx * sn + dz * cs;
      mg.beginPath(); mg.arc(px, py, 4, 0, 6.283); mg.fillStyle = '#e8503a'; mg.fill();
      mg.lineWidth = 1.5; mg.strokeStyle = '#fff'; mg.stroke();
      mg.lineWidth = 3; mg.strokeStyle = 'rgba(255,252,245,0.9)'; mg.strokeText(s.name, px, py - 5);
      mg.fillStyle = '#5b3d2e'; mg.fillText(s.name, px, py - 5);
      nearby.push({s,x:px,y:py,u:px,v:py-12,width:mg.measureText(s.name).width/2+3,height:9});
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
  }

  const atlas = mk(MAP_PX); atlas.height=MAP_HEIGHT;
  let painted = false;
  drawBase();   // 载入时就把底图画好，开始后小地图马上能用

  return {
    canvas: cv,
    toggle() {
      painted = false;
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
    },
  };
}
