/* 云端漫游 v1.0 · 全岛地图（M 键开关）与右上角圆形小地图：按真实地形高度与场景位置绘制 */
'use strict';

const MAP_PX = 720, BASE_PX = 640, MAP_SPAN = 5200;   // 大地图显示边长 / 地形底图边长 / 覆盖的世界范围（略大于 5000 的地形）
const MINI_PX = 220, MINI_RANGE = 520;                // 小地图画布边长 / 显示半径（世界单位）

function createWorldMap(places, host, miniHost) {
  const mk = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const cv = mk(MAP_PX); cv.className = 'mapcv'; host.appendChild(cv);
  const g = cv.getContext('2d');
  const base = mk(BASE_PX), bg = base.getContext('2d');   // 地形底图只画一次
  const lab = mk(MAP_PX), lg = lab.getContext('2d');      // 地名、指北针、比例尺
  const mini = mk(MINI_PX), mg = mini.getContext('2d');    // 右上角小地图
  if (miniHost) miniHost.appendChild(mini);
  const toPx = (w) => (w / MAP_SPAN + 0.5) * MAP_PX;
  const toBase = (w) => (w / MAP_SPAN + 0.5) * BASE_PX;
  const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

  function drawBase() {
    const img = bg.createImageData(BASE_PX, BASE_PX), d = img.data;
    const solid = buildObstacleGrid(places, [], []).solid;   // 只标建筑，不含树
    for (let py = 0; py < BASE_PX; py++) {
      const z = (py / BASE_PX - 0.5) * MAP_SPAN;
      for (let px = 0; px < BASE_PX; px++) {
        const x = (px / BASE_PX - 0.5) * MAP_SPAN, h = getHeight(x, z);
        const wl = waterLevelAt(x, z), depth = wl - h;                  // 当地水面与水深
        let r, gg, b;
        if (riverDist(x, z) < RIVER_HW || depth > 0) {                  // 河、湖、海
          const t = smoothstep(0, 14, depth);
          r = lerp(0.42, 0.13, t); gg = lerp(0.75, 0.42, t); b = lerp(0.90, 0.66, t);
        } else { const c = terrainColor(x, z, h, getSlope(x, z)); r = c[0]; gg = c[1]; b = c[2]; }   // 陆地：与场景地形同色
        if (depth <= 0 && solid(x, z)) { r = lerp(r, 0.78, 0.8); gg = lerp(gg, 0.42, 0.8); b = lerp(b, 0.30, 0.8); }   // 建筑
        const k = (py * BASE_PX + px) * 4;
        d[k] = r * 255; d[k + 1] = gg * 255; d[k + 2] = b * 255; d[k + 3] = 255;
      }
    }
    bg.putImageData(img, 0, 0);

    // 地名标注
    const labels = SITES.map((s) => [s.name, s.x, s.z]);
    labels.push(['火山岛', VOLCANO.x, VOLCANO.z - 60], ['热带雨林', JUNGLE.x, JUNGLE.z]);
    for (const m of MOUNTAINS) if (m.h >= 180) labels.push(['雪山', m.x, m.z]);
    for (const l of LAKES) labels.push([l.name, l.x, l.z]);
    lg.textAlign = 'center'; lg.textBaseline = 'middle';
    lg.font = '700 15px ' + FONT;
    lg.lineJoin = 'round';
    for (const [name, x, z] of labels) {
      const px = toPx(x), py = toPx(z);
      lg.lineWidth = 4; lg.strokeStyle = 'rgba(255,252,245,0.92)';
      lg.strokeText(name, px, py);
      lg.fillStyle = '#5b3d2e';
      lg.fillText(name, px, py);
    }
    // 指北针与比例尺（1 单位 = 1 米）
    lg.fillStyle = 'rgba(255,252,245,0.9)'; lg.strokeStyle = '#c98f5a'; lg.lineWidth = 2;
    lg.beginPath(); lg.arc(MAP_PX - 40, 40, 24, 0, 6.283); lg.fill(); lg.stroke();
    lg.fillStyle = '#e8503a'; lg.beginPath(); lg.moveTo(MAP_PX - 40, 22); lg.lineTo(MAP_PX - 32, 46); lg.lineTo(MAP_PX - 48, 46); lg.closePath(); lg.fill();
    lg.fillStyle = '#5b3d2e'; lg.font = '700 13px sans-serif'; lg.fillText('北', MAP_PX - 40, 56);
    const bar = (500 / MAP_SPAN) * MAP_PX;
    lg.fillStyle = 'rgba(255,252,245,0.9)'; lg.fillRect(18, MAP_PX - 36, bar + 20, 24);
    lg.strokeStyle = '#5b3d2e'; lg.lineWidth = 3; lg.beginPath(); lg.moveTo(28, MAP_PX - 20); lg.lineTo(28 + bar, MAP_PX - 20); lg.stroke();
    lg.fillStyle = '#5b3d2e'; lg.font = '700 12px sans-serif'; lg.textAlign = 'left'; lg.fillText('500 米', 28, MAP_PX - 28);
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
    mg.fillStyle = '#2a6fa8'; mg.fillRect(0, 0, MINI_PX, MINI_PX);                    // 底图范围之外是海
    mg.translate(R, R);
    mg.rotate(rot);
    const half = (MINI_RANGE / MAP_SPAN) * BASE_PX;                                   // 在底图上要取的范围
    mg.drawImage(base, toBase(pos.x) - half, toBase(pos.z) - half, half * 2, half * 2, -R, -R, MINI_PX, MINI_PX);
    mg.restore();

    // 附近的地点（位置跟着转，文字保持正向）
    mg.textAlign = 'center'; mg.textBaseline = 'bottom'; mg.lineJoin = 'round';
    mg.font = '700 13px ' + FONT;
    for (const s of SITES) {
      const dx = (s.x - pos.x) / MINI_RANGE * R, dz = (s.z - pos.z) / MINI_RANGE * R;
      if (dx * dx + dz * dz > MINI_RANGE * MINI_RANGE) continue;
      const px = R + dx * cs - dz * sn, py = R + dx * sn + dz * cs;
      mg.beginPath(); mg.arc(px, py, 4, 0, 6.283); mg.fillStyle = '#e8503a'; mg.fill();
      mg.lineWidth = 1.5; mg.strokeStyle = '#fff'; mg.stroke();
      mg.lineWidth = 3; mg.strokeStyle = 'rgba(255,252,245,0.9)'; mg.strokeText(s.name, px, py - 5);
      mg.fillStyle = '#5b3d2e'; mg.fillText(s.name, px, py - 5);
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

  drawBase();   // 载入时就把底图画好，开始后小地图马上能用

  return {
    canvas: cv,
    toggle() {
      host.classList.toggle('hidden');
      return !host.classList.contains('hidden');
    },
    get visible() { return !host.classList.contains('hidden'); },
    // 每帧重画大地图（打开时）和小地图，再叠加当前位置与朝向
    update(pos, yaw, t) {
      if (miniHost) drawMini(pos, yaw, t);
      if (host.classList.contains('hidden')) return;
      g.drawImage(base, 0, 0, MAP_PX, MAP_PX);
      g.drawImage(lab, 0, 0);
      const px = toPx(pos.x), py = toPx(pos.z);
      g.beginPath(); g.arc(px, py, 12 + Math.sin(t * 4) * 3, 0, 6.283);
      g.fillStyle = 'rgba(232,80,58,0.28)'; g.fill();
      arrow(g, px, py, Math.atan2(Math.cos(yaw), Math.sin(yaw)));   // 大地图保持上北下南，箭头指向车头方向
    },
  };
}
