/* 镜湖综合体育中心 · 网球单打抢七。+Z 为近端，场线与体育中心一致。 */
'use strict';

function tennisMatch(random=Math.random) {
  const score=[0,0],players=[1,-1].map(side=>({side,x:0,z:0,swing:0,stride:0,moving:false}));
  const ball={x:0,y:0,z:0},radius=.24,gravity=24;
  let phase,server,timer,flight,rally,pending,message,second;
  function ready(retry=false) {
    const n=score[0]+score[1];
    server=Math.floor((n+1)/2)%2;
    phase='serve';second=retry;timer=rally=0;pending=flight=null;
    for(const p of players) {
      p.x=p.side*(n%2?-4:4);
      p.z=p.side*(p===players[server]?24.2:20);
      p.swing=0;p.moving=false;
    }
    const p=players[server];
    Object.assign(ball,{x:p.x,y:1.75,z:p.z-p.side*.8});
    message=(retry?'二发 · ':'')+(server?'电脑发球 · 落地后接球':'空格发球 · 抢七决胜');
  }
  function finish(winner,reason) {
    const fault=flight.type==='serve' && !flight.bounced;
    phase=fault && !second?'fault':'point';
    timer=0;pending=null;
    for(const p of players) p.moving=false;
    if(phase==='fault') {message=reason+' · 一发失误';return;}
    score[winner]++;
    message=(fault?'双误':reason)+' · '+(winner?'电脑得分':'你得分');
    if(score[winner]>=7 && score[winner]-score[1-winner]>=2) {
      phase='over';
      message=(winner?'电脑获胜':'你赢了')+' · R 再来一局';
    }
  }
  function canHit(i) {
    if(phase!=='play' || flight.from===i || (flight.type==='serve' && !flight.bounced)) return false;
    const p=players[i];
    return ball.z*p.side>.4 && ball.y>=.42 && ball.y<=4.1 &&
      Math.hypot(ball.x-p.x,ball.z-p.z)<=3.15;
  }
  function hit(i,type,keys) {
    const p=players[i],serve=type==='serve',slice=type==='slice',fast=type==='power';
    const volley=!serve && !flight.bounced;
    const dx=Number(!!keys.right)-Number(!!keys.left);
    const dz=Number(!!keys.up)-Number(!!keys.down);
    const jitter=()=>random()*2-1;
    let x,depth;
    if(serve) {
      ball.y=4.12;
      x=-p.x+(i?jitter()*1.75:dx*2.3);
      // 默认发球留有余量，前压瞄准能打得更深，也更容易越过发球线。
      depth=(second?9.5:11)+jitter()*(second?1.2:1.35)+(i?0:dz*2.05);
    } else if(i===1) {
      const stretch=Math.hypot(p.x-ball.x,p.z-ball.z);
      x=jitter()*Math.min(10.5,5+rally*.43+stretch*.55);
      depth=slice?8+random()*4:15+random()*7;
    } else {
      x=dx*(fast?7.55:6.9)+jitter()*(fast?1.05:.38);
      depth=(slice?9:fast?20.6:18.7)+dz*2.45+jitter()*(fast?1.25:.5);
    }
    const z=-p.side*depth,span=Math.hypot(x-ball.x,z-ball.z);
    const duration=serve?(second?1.26:1.08):slice?.91+span*.016:fast?.42+span*.018:.68+span*.023;
    // 解出从拍面到第一落点的初速度，弹跳后保留水平惯性，切削球弹得更低。
    flight={from:i,type,x,z,originX:ball.x,bounced:false,vx:(x-ball.x)/duration,vz:(z-ball.z)/duration,
      vy:(radius-ball.y)/duration+gravity*duration/2};
    phase='play';rally++;timer=0;pending=null;p.swing=.34;
    message=serve?'发球 · 等待一跳':volley?'网前截击':slice?'切削短球':fast?'强力抽击':'底线抽球';
  }
  function move(p,x,z,speed,dt) {
    const dist=Math.hypot(x,z),step=Math.min(dist,speed*dt);
    p.moving=step>.001;
    if(!p.moving) return;
    p.x=clamp(p.x+x*step/dist,-11.6,11.6);
    p.z=p.side*clamp((p.z+z*step/dist)*p.side,1.2,29);
    p.stride+=step*1.45;
  }
  function step(dt,keys) {
    timer+=dt;
    for(const p of players) p.swing=Math.max(0,p.swing-dt);
    if(phase==='over') return;
    if(phase==='point' || phase==='fault') {
      if(timer>1.35) ready(phase==='fault');
      return;
    }
    const [me,cpu]=players;
    if(phase==='serve' && !server) return;
    move(me,Number(!!keys.right)-Number(!!keys.left),Number(!!keys.down)-Number(!!keys.up),14.4,dt);
    if(phase==='serve') {
      if(timer>1.32) hit(1,'serve',keys);
      return;
    }
    const f=flight,last=ball.z;
    ball.x+=f.vx*dt;ball.z+=f.vz*dt;
    ball.y+=(f.vy-gravity*dt/2)*dt;f.vy-=gravity*dt;
    if(last*ball.z<=0 && ball.y-radius<2.12 && Math.abs(ball.x)<11.5) {
      finish(1-f.from,'下网');return;
    }
    if(ball.y<=radius) {
      ball.y=radius;
      if(f.bounced) {finish(f.from,'二次落地');return;}
      const serve=f.type==='serve';
      if(Math.abs(f.x)>8.1 || Math.abs(f.z)>(serve?12.6:23.5) ||
         (serve && f.x*f.originX>=0)) {
        finish(1-f.from,'出界');return;
      }
      f.bounced=true;
      f.vy=-f.vy*(f.type==='slice'?.44:.61);
      f.vz*=.68;f.vx*=.68;
      if(f.from) message='已弹起 · 移动接球';
    }
    if(f.from===1) {
      move(cpu,-cpu.x,-19-cpu.z,8,dt);
      if(pending && canHit(0)) hit(0,pending,keys);
      else if(!me.swing) pending=null;
    } else {
      const delay=.19+Math.min(.55,rally*.052);
      if(timer>delay) {
        const offset=Math.min(6,Math.max(1,24+f.z));
        const x=f.x-offset*f.vx/f.vz;
        move(cpu,x-cpu.x,f.z-offset-cpu.z,Math.max(5.7,13-rally*.83),dt);
      } else cpu.moving=false;
      const reach=Math.max(1.85,3.15-.13*rally);
      if(canHit(1) && Math.hypot(ball.x-cpu.x,ball.z-cpu.z)<reach &&
          (f.bounced || (f.vy<0 && ball.y<2.8 && cpu.z>-15))) {
        const r=random();
        hit(1,rally>3 && r<.22?'power':rally>2 && r<.43?'slice':'drive',keys);
      }
    }
  }
  function press(code,keys={}) {
    if(phase==='over' && code==='KeyR') {score.fill(0);ready();return;}
    if(phase==='serve' && !server && code==='Space') {hit(0,'serve',keys);return;}
    if(phase!=='play' || !flight.from || players[0].swing>0 || code==='KeyR') return;
    players[0].swing=.34;
    pending=code==='KeyJ'?'slice':code==='KeyK'?'power':'drive';
  }
  ready();
  return {score,players,ball,press,canHit,
    get rally(){return rally;},get flight(){return flight;},get phase(){return phase;},
    get status(){return canHit(0)?flight.bounced?'可击球 · 空格回击':'可截击 · 空格回击':message;},
    update(dt,keys){for(let t=dt;t>1e-7;t-=1/120) step(Math.min(t,1/120),keys);}
  };
}
