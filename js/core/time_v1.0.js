/* 岛上时钟。选择时长与实际播放分开，跨过午夜时仍保留累计圈数。 */
'use strict';

function createTimeDial(camera) {
  const $=id=>document.getElementById(id);
  const panel=$('timePanel'), dial=$('timeDial'), ctx=dial.getContext('2d');
  const turn=2*Math.PI, limit=48*60;
  const home=new THREE.PerspectiveCamera(), far=new THREE.PerspectiveCamera();
  let mode='', start=0, minutes=0, pointer=null, angle=0, raw=0;
  let elapsed=0, duration=0, advanced=0;
  const stamp=m=>{
    const n=Math.floor(m+1e-8)%1440;
    return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  };
  function label(m) {
    return ['今天','明天','后天'][Math.floor((m+1e-8)/1440)]+' '+stamp(m);
  }

  function draw(offset) {
    const m=start+offset, hour=turn*m/720;
    ctx.setTransform(2,0,0,2,280,280);
    ctx.clearRect(-140,-140,280,280);
    function disc(x,y,r,color) {
      ctx.beginPath(); ctx.arc(x,y,r,0,turn); ctx.fillStyle=color; ctx.fill();
    }
    function line(a,from,to,width,color) {
      const x=Math.sin(a), y=-Math.cos(a);
      ctx.beginPath(); ctx.moveTo(x*from,y*from); ctx.lineTo(x*to,y*to);
      ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
    }
    disc(0,0,140,'#f1d6b6');
    disc(0,0,138,'#fff');
    disc(0,0,128,'#fff8eb');
    ctx.lineCap='round';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    for(let i=0;i<60;i++) {
      const a=turn*i/60, major=i%5===0;
      line(a,major?109:116,121,major?3:1.5,major?'#816049':'#cfb699');
      if(major) {
        ctx.fillStyle='#543f33'; ctx.font='bold 19px sans-serif';
        ctx.fillText(String(i/5||12),Math.sin(a)*94,-Math.cos(a)*94+1);
      }
    }
    // 外圈记录本圈的进度。细针指分钟，橙色圆头是时针的拖动位置。
    if(offset>0) {
      const end=hour-Math.PI/2;
      ctx.beginPath(); ctx.arc(0,0,133,end-turn*((offset%720)||720)/720,end);
      ctx.lineWidth=6; ctx.strokeStyle='#ffae58'; ctx.stroke();
    }
    line(turn*m/60,-12,85,4,'#516c75');
    line(hour,0,63,10,'#e8682e');
    const x=Math.sin(hour)*63, y=-Math.cos(hour)*63;
    disc(x,y,12,'#ed7137'); disc(x,y,5,'#fffaf1');
    disc(0,0,10,'#b64b24'); disc(0,0,4,'#ffdfa2');
    $('timeValue').textContent=label(m);
  }

  function select(value) {
    minutes=clamp(Math.round(value/5)*5,0,limit);
    draw(minutes);
    const delta=[minutes>=60 ? Math.floor(minutes/60)+' 小时' : '', minutes%60 ? minutes%60+' 分' : ''].filter(Boolean).join(' ') || '0 分';
    $('timeStatus').textContent='现在 '+stamp(start)+'　·　'+(minutes?'前进 '+delta:'最多前进 48 小时');
    $('timeGo').disabled=!minutes;
    dial.setAttribute('aria-valuenow',minutes);
    dial.setAttribute('aria-valuetext',label(start+minutes)+'，前进 '+delta);
  }
  function polar(e) {
    const rect=dial.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
    return Math.hypot(x,y)<rect.width*.065 ? null : Math.atan2(x,-y);
  }
  dial.addEventListener('pointerdown',e=>{
    if(mode!=='edit' || pointer!==null || e.button!==0) return;
    angle=polar(e);
    if(angle===null) return;
    pointer=e.pointerId;
    raw=minutes;
    dial.setPointerCapture(pointer);
    e.preventDefault();
  });
  dial.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId) return;
    const next=polar(e);
    if(next===null) return;
    const diff=next-angle;
    angle=next;
    // 使用最短角差，跨越十二点不跳变。到边界时立即允许反向微调。
    raw=clamp(raw+Math.atan2(Math.sin(diff),Math.cos(diff))*720/turn,0,limit);
    if(Math.round(raw/5)*5!==minutes) select(raw);
  });
  function release(e) {
    if(pointer===null || (e?.pointerId!=null && pointer!==e.pointerId)) return;
    const id=pointer;
    pointer=null;
    if(dial.hasPointerCapture(id)) dial.releasePointerCapture(id);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) dial.addEventListener(type,release);
  window.addEventListener('blur',release);
  for(const h of [6,12,24,48]) $('time'+h).addEventListener('click',()=>select(h*60));

  function open(clockH,focus) {
    mode='edit';
    start=clockH*60;
    home.position.copy(camera.position);
    home.quaternion.copy(camera.quaternion);
    // 沿当前视线后退并升高，保留玩家面前的地平线。
    const back=camera.getWorldDirection(new THREE.Vector3());
    back.y=0;
    far.position.copy(home.position).addScaledVector(back.normalize(),-128);
    far.position.y+=68;
    far.position.y=Math.max(far.position.y,getHeight(far.position.x,far.position.z)+24);
    far.lookAt(focus.x,focus.y+25,focus.z);
    panel.classList.remove('hidden');
    $('hud').inert=true;
    select(0);
    dial.focus();
  }
  function close() {
    release();
    mode='';
    panel.classList.add('hidden');
    panel.classList.remove('playing');
    $('hud').inert=false;
    $('hud').classList.remove('timelapse');
    $('mini').classList.remove('hidden');
    $('timeButton').focus({preventScroll:true});
  }
  function play() {
    if(!minutes || mode!=='edit') return;
    release();
    mode='play';
    elapsed=advanced=0;
    duration=3+minutes/240;
    panel.classList.add('playing');
    $('hud').classList.add('timelapse');
    $('mini').classList.add('hidden');
    $('timeFill').style.transform='scaleX(0)';
    draw(0);
    $('timeStatus').textContent='加速中 · 目标 '+label(start+minutes);
    $('timeWeather').textContent=$('daynight').textContent;
    dial.blur();
  }
  $('timeCancel').addEventListener('click',close);
  $('timeGo').addEventListener('click',play);
  panel.addEventListener('click',e=>{if(e.target===panel && mode==='edit') close();});
  function keydown(e) {
    if(mode==='play') { e.preventDefault(); return; }
    if(e.code==='Escape') close();
    else if(e.code==='ArrowRight' || e.code==='ArrowUp') select(minutes+5);
    else if(e.code==='ArrowLeft' || e.code==='ArrowDown') select(minutes-5);
    else if(e.code==='Enter' && e.target===dial) play();
    else return;
    e.preventDefault();
  }
  function advance(dt) {
    elapsed=Math.min(duration,elapsed+dt);
    const progress=smoothstep(0,duration,elapsed);
    const zoom=smoothstep(0,1.15,Math.min(elapsed,duration-elapsed));
    camera.position.copy(home.position).lerp(far.position,zoom);
    if(zoom>0) {
      const p=camera.position;
      p.y=Math.max(p.y,getHeight(p.x,p.z)+1.25);
    }
    camera.quaternion.copy(home.quaternion).slerp(far.quaternion,zoom);
    const previous=advanced;
    advanced=minutes*progress;
    draw(advanced);
    $('timeFill').style.transform='scaleX('+progress+')';
    if(elapsed===duration) close();
    return {hour:((start+advanced)/60)%24, seconds:(advanced-previous)*DAY_SECONDS/1440};
  }
  return {open,keydown,advance,get mode(){return mode;}};
}
