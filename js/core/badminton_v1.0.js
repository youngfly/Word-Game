/* 镜湖综合体育中心 · 羽毛球单打。局部 +Z 为玩家半场。 */
'use strict';

function badmintonMatch(random=Math.random) {
  const score=[0,0],players=[1,-1].map(side=>({side,x:0,z:0,swing:0,stride:0,moving:false}));
  const ball={x:0,y:0,z:0},width=5.18,depth=13.4;
  let phase,server=0,timer,flight,rally,pending,message;
  function ready() {
    phase='serve';timer=0;rally=0;pending=null;flight=null;
    for(const p of players) {
      p.x=p.side*(score[server]%2?-2:2);
      p.z=p.side*(p===players[server]?6:8);
      p.swing=0;p.moving=false;
    }
    const p=players[server];
    Object.assign(ball,{x:p.x,y:1.85,z:p.z-p.side});
    message=server?'电脑发球 · 准备接球':'空格发球 · 7 分制，11 分封顶';
  }
  function point(winner,reason) {
    server=winner;
    score[winner]++;
    const over=score[winner]===11 || (score[winner]>=7 && score[winner]-score[1-winner]>=2);
    phase=over?'over':'point';timer=0;pending=null;
    message=over?(winner?'电脑获胜':'你赢了')+' · R 再来一局':reason+' · '+(winner?'电脑得分':'你得分');
    for(const p of players) p.moving=false;
  }
  function canHit(i) {
    const p=players[i];
    return phase==='play' && flight.from!==i && ball.z*p.side>.3 &&
      ball.y>=.45 && ball.y<=4.85 && Math.hypot(p.x-ball.x,p.z-ball.z)<=2.95;
  }
  function hit(i,type,aim=0,long=0) {
    const p=players[i],serve=phase==='serve';
    if(type==='smash' && ball.y<3.35) type='clear';
    const smash=type==='smash',drop=type==='drop';
    let x,z;
    if(serve) {
      x=-p.x;z=9.4;
    } else if(i===1) {
      const stretch=Math.hypot(ball.x-p.x,ball.z-p.z);
      const spread=Math.min(14,5.8+rally*.62+stretch*.72);
      x=(random()-.5)*spread;
      z=drop?3+random()*2:7+random()*5;
    } else {
      x=aim*4.52+(random()-.5)*.68;
      z=drop?2.8:smash?7:10.8;
      z+=long*1.5;
    }
    z=-p.side*clamp(z,2,13.1);
    const span=Math.hypot(x-ball.x,z-ball.z);
    const duration=serve?1.59:smash?.48+span*.018:drop?.91+span*.023:1.17+span*.026;
    // 水平速度受空气阻力衰减，竖直方向按起点、落点和飞行时间解抛物线。
    flight={from:i,origin:{...ball},x,z,duration,type,drag:1-Math.exp(-1.12*duration)};
    p.swing=.34;rally++;timer=0;phase='play';pending=null;
    message=serve?'发球':smash?'扣杀':drop?'网前吊球':'高远球';
  }
  function move(p,dx,dz,dt,speed) {
    const distance=Math.hypot(dx,dz);
    const stride=Math.min(distance,speed*dt);
    p.moving=stride>.001;
    if(!p.moving) return;
    p.x=clamp(p.x+dx*stride/distance,-6.3,6.3);
    p.z=p.side*clamp((p.z+dz*stride/distance)*p.side,1.05,14.1);
    p.stride+=stride*1.65;
  }
  function step(dt,keys) {
    timer+=dt;
    for(const p of players) p.swing=Math.max(0,p.swing-dt);
    if(phase==='over') return;
    if(phase==='point') { if(timer>1.52) ready(); return; }
    const [me,cpu]=players;
    const dx=Number(!!keys.right)-Number(!!keys.left),dz=Number(!!keys.down)-Number(!!keys.up);
    if(phase==='serve') {
      if(server) {
        move(me,dx,dz,dt,10.8);
        if(timer>1.4) hit(1,'clear');
      }
      return;
    }
    move(me,dx,dz,dt,10.8);
    const f=flight,t=Math.min(timer,f.duration),u=t/f.duration;
    const factor=(1-Math.exp(-1.12*t))/f.drag,last=ball.z;
    ball.x=lerp(f.origin.x,f.x,factor);
    ball.z=lerp(f.origin.z,f.z,factor);
    ball.y=f.origin.y*(1-u)+11*t*(f.duration-t);
    if(last*ball.z<=0 && ball.y<3.12) { point(1-f.from,'触网');return; }
    if(u>=1) {
      const out=Math.abs(f.x)>width || Math.abs(f.z)>depth;
      point(out?1-f.from:f.from,out?'出界':'落地');
      return;
    }
    if(!f.from) {
      // 对手先判断方向再移动，连续多拍后回防变慢。
      const delay=.23+Math.min(.36,rally*.032);
      if(timer>delay) move(cpu,f.x-cpu.x,f.z-.55-cpu.z,dt,Math.max(3.8,8.6-rally*.54));
      else cpu.moving=false;
      const reach=Math.max(1.55,2.8-rally*.13);
      if(canHit(1) && ball.y<4.12 && u>.48 && Math.hypot(cpu.x-ball.x,cpu.z-ball.z)<reach) {
        const r=random();
        hit(1,rally>4 && r<.18?'smash':r<.38?'drop':'clear');
      }
    } else {
      move(cpu,-cpu.x,-7.6-cpu.z,dt,5);
      if(pending) {
        if(canHit(0)) hit(0,pending,dx,-dz);
        else if(me.swing<=0) pending=null;
      }
    }
  }
  function press(code) {
    if(phase==='over' && code==='KeyR') { score.fill(0);server=0;ready();return; }
    if(phase==='serve' && !server && code==='Space') { hit(0,'clear');return; }
    if(phase!=='play' || flight.from!==1 || players[0].swing>0) return;
    pending=code==='KeyJ'?'drop':code==='KeyK'?'smash':'clear';
    players[0].swing=.34;
  }
  ready();
  return {players,score,ball,press,canHit,
    get phase(){return phase;},get rally(){return rally;},get flight(){return flight;},
    get status(){return canHit(0)?ball.y>=3.35?'可击球 · K 扣杀':'可击球 · 空格回击':message;},
    update(dt,keys){for(let left=dt;left>1e-7;left-=1/120) step(Math.min(left,1/120),keys);}
  };
}

// 两种球类共用运动员、持拍动作、落点标记与比分板。
function createRacketGame(scene,camera,$) {
  const root=new THREE.Group();
  scene.add(root);
  const outfits=wardrobeCatalog();
  const athletes=[buildPerson(root),buildPerson(root,outfits.find(o=>o.key==='sailor'))];
  const white=col(0xfffdec),lime=col(0xeaff41),blue=col(0x164962);
  for(const person of athletes) {
    const g=new GeoBuilder();
    g.cyl(.052,.075,1.04,0,-1.16,0,blue,8);
    g.add(new THREE.TorusGeometry(.46,.047,6,32),lime,g.xf(0,-1.65,0,0,0,0,.85,1.18,1));
    for(let i=-3;i<=3;i++) {
      const w=Math.sqrt(1-i*i/13);
      g.box(.022,w*1.02,.022,i*.1,-1.65-w*.51,0,white);
      g.box(w*.76,.022,.022,0,-1.65+i*.136,0,white);
    }
    person.armR.wrist.add(g.mesh(MAT));
  }
  const shuttle=new GeoBuilder();
  shuttle.ball(.18,0,.18,0,lime);
  shuttle.cyl(.135,.31,.53,0,-.41,0,white,12);
  shuttle.cyl(.154,.164,.08,0,.01,0,blue);
  const bird=shuttle.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false);
  root.add(bird);
  const tennisBall=new THREE.Mesh(new THREE.SphereGeometry(.24,16,12),
    new THREE.MeshBasicMaterial({color:0xeaff36}));
  root.add(tennisBall);
  function marker(inner,outer,color) {
    const mesh=new THREE.Mesh(new THREE.RingGeometry(inner,outer,48),
      new THREE.MeshBasicMaterial({color,transparent:true,opacity:.89,depthWrite:false}));
    mesh.rotation.x=-Math.PI/2;
    root.add(mesh);
    return mesh;
  }
  const landing=marker(.76,.91,0xffe550),shadow=marker(0,.25,0x103e43);
  const playerRing=marker(.97,1.08,0x84fff2);
  const axis=new THREE.Vector3(0,1,0),velocity=new THREE.Vector3();
  const lamp=new THREE.PointLight(0xfff3df,.84,58);
  lamp.position.set(0,15,0);root.add(lamp);
  function pose(person,p) {
    const swing=Math.sin(Math.PI*p.swing/.34);
    person.group.position.set(p.x,0,p.z);
    person.group.rotation.y=p.side>0?Math.PI:0;
    const stride=p.moving?Math.sin(p.stride)*.53:0;
    person.legR.hip.rotation.x=stride;
    person.legL.hip.rotation.x=-stride;
    if(tennis) person.armR.shoulder.rotation.set(-1.06-.56*swing,.82-1.72*swing,.8-.54*swing);
    else person.armR.shoulder.rotation.set(-.88-swing*1.35,0,.44);
    person.armR.elbow.rotation.x=-.63;
    person.armR.wrist.rotation.x=-.29+swing*.75;
    person.armL.shoulder.rotation.set(-.54+stride*.5,0,-.42);
    person.armL.elbow.rotation.x=-.55;
  }
  function label(id,value) {
    const el=$(id);
    if(el.textContent!==String(value)) el.textContent=String(value);
  }
  let match,tennis;
  root.visible=false;
  function draw() {
    const {players,ball,flight,score}=match;
    athletes.forEach((a,i)=>pose(a,players[i]));
    if(tennis) tennisBall.position.set(ball.x,ball.y,ball.z);
    else {
      velocity.set(ball.x,ball.y,ball.z).sub(bird.position);
      if(velocity.lengthSq()>1e-9) bird.quaternion.setFromUnitVectors(axis,velocity.normalize());
      bird.position.set(ball.x,Math.max(.22,ball.y),ball.z);
    }
    shadow.position.set(ball.x,.042,ball.z);
    landing.visible=match.phase==='play' && flight.from===1;
    if(landing.visible) {
      if(flight.bounced) landing.position.set(ball.x,.05,ball.z);
      else landing.position.set(flight.x,.05,flight.z);
    }
    playerRing.position.set(players[0].x,.04,players[0].z);
    playerRing.material.color.setHex(match.canHit(0)?0xeaff41:0x84fff2);
    const {x,y,z}=root.position;
    const zoom=Math.max(1,1.04/camera.aspect);
    camera.position.set(x,y+(tennis?29:18)*zoom,z+(tennis?44:24)*zoom);
    camera.lookAt(x,y+2,z+(tennis?6:1));
    label('scorePlayer',score[0]);label('scoreCPU',score[1]);
    label('courtRally',match.rally?match.rally+' 拍':tennis?'网球抢七':'羽毛球单打');
    label('courtStatus',match.status);
  }
  return {
    get active(){return !!match;},
    start(court) {
      tennis=TENNIS_COURTS.includes(court);
      match=tennis?tennisMatch():badmintonMatch();
      bird.visible=!tennis;
      tennisBall.visible=tennis;
      root.position.set(court.x,court.h,court.z);
      root.visible=true;
      $('hud').classList.add('badminton');
      $('courtBoard').classList.remove('hidden');
      $('mini').classList.add('hidden');
      label('hint',tennis?'WASD / 方向键 移动瞄准　空格 发球 / 抽球　J 切削　K 强击　F / Esc 退出':
        'WASD / 方向键 移动瞄准　空格 发球 / 高远球　J 吊球　K 扣杀　F / Esc 退出');
      draw();
    },
    press(code,keys){match.press(code,keys);},
    update(dt,keys){match.update(dt,keys);draw();},
    leave() {
      match=null;
      root.visible=false;
      $('hud').classList.remove('badminton');
      $('courtBoard').classList.add('hidden');
      $('mini').classList.remove('hidden');
    }
  };
}
