/* 云端漫游 v1.0 · 行人：在机场出生的人物，可在地面行走（碰撞规则与载具一致，另外会被停着的载具挡住） */
'use strict';

// 按骨骼合并几何时保留曲面的顶点法线，避免脸和关节出现平面三角斑。
const PERSON_MAT=SOFT_MAT;
class FigurePart extends CurvedBuilder {
  oval(x,y,z,w,h,d,color,angle=0,n=16) {
    this.add(new THREE.SphereGeometry(1,n,Math.max(8,n/2)),color,this.xf(x,y,z,0,0,angle,w,h,d));
  }
  seam(points,r,color) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    this.add(new THREE.TubeGeometry(path,Math.max(6,points.length*3),r,6),color);
  }
  profile(rows,tint,depth=1) {
    const line=new THREE.SplineCurve(rows.map(([y,r])=>new THREE.Vector2(r,y)));
    this.add(new THREE.LatheGeometry(line.getPoints(rows.length*3),36),tint,this.xf(0,0,0,0,0,0,1,1,depth));
  }
}

// 衣服只替换各关节的几何体。顺序在创建时记录，滑雪板重组上身后仍能对应到同一关节。
const figureModels=new WeakMap();
const figureParts=new WeakMap();
const figureGeometry=new Map();
function buildPerson(scene, outfit=null) {
  const group=new THREE.Group();
  const parts=[],key=outfit?.key || 'traveler';
  figureParts.set(group,parts);
  const cached=figureGeometry.get(key);
  group.rotation.order='YXZ';
  const skin=col(0xffc69a),warm=col(0xe89a73),hair=col(0x452c24),brown=col(0x73432a);
  const orange=col(0xf67536),rust=col(0xb94428),cream=col(0xffefce);
  const blue=col(0x476a92),navy=col(0x253851),gold=col(0xffbb2e),lemon=col(0xffd541);
  const teal=col(0x208a8d),trim=col(0x134558);
  const joint=(parent,x,y,z=0)=>{
    const node=new THREE.Group();
    node.position.set(x,y,z);parent.add(node);return node;
  };
  function part(parent,draw) {
    let geometry=cached?.[parts.length];
    if(!geometry) {
      const b=new FigurePart();
      draw(b);
      geometry=b.geometry();
    }
    const mesh=new THREE.Mesh(geometry,PERSON_MAT);
    mesh.castShadow=mesh.receiveShadow=true;
    parts.push(mesh);
    parent.add(mesh);
  }
  part(group,b=>{
    if(outfit) {
      b.cyl(.167,.204,.29,0,2.1,0,skin,24);
      outfitBody(b,outfit);
      return;
    }
    b.profile([[1.12,.05],[1.16,.43],[1.38,.41],[1.88,.48],[2.04,.47],[2.14,.31],[2.16,.01]],orange,.66);
    b.profile([[1.11,.41],[1.15,.46],[1.26,.45],[1.29,.41]],navy,.69);
    b.bevel(.156,.115,.054,0,1.13,.32,P.gold);
    b.cyl(.167,.204,.29,0,2.1,0,skin,24);
    b.oval(0,2.126,0,.36,.09,.266,rust);
    b.oval(0,2.16,0,.29,.071,.24,cream);
    b.seam([[0,1.28,.288],[0,1.78,.33],[0,1.99,.326],[0,2.12,.247]],.012,rust);
    b.bevel(.056,.082,.042,0,1.926,.329,P.gold);
    b.bevel(.79,.87,.37,0,1.22,-.421,trim);
    b.bevel(.715,.78,.35,0,1.266,-.49,teal);
    b.bevel(.594,.347,.134,0,1.305,-.67,trim);
    b.bevel(.619,.137,.176,0,1.55,-.666,teal);
    b.bevel(.097,.123,.039,0,1.51,-.761,gold);
    b.add(new THREE.CylinderGeometry(.145,.145,.88,28),cream,b.xf(0,2.045,-.513,0,0,Math.PI/2));
    for(const s of [-1,1]) {
      b.add(new THREE.CylinderGeometry(.157,.157,.064,24),brown,b.xf(s*.25,2.045,-.513,0,0,Math.PI/2));
      for(const r of [.055,.109]) b.add(new THREE.TorusGeometry(r,.009,5,22),brown,b.xf(s*.443,2.045,-.513,Math.PI/2));
      b.seam([[s*.34,1.31,.175],[s*.308,1.77,.247],[s*.35,2.094,.16],[s*.33,2.14,-.161],[s*.32,1.9,-.37]],.062,trim);
      b.bevel(.125,.087,.054,s*.314,1.61,.282,gold);
      b.oval(s*.353,1.506,-.469,.082,.2,.151,trim);
      b.seam([[s*.247,1.58,-.75],[s*.243,1.364,-.75],[s*.13,1.339,-.75],[0,1.34,-.75]],.007,cream);
    }
  });
  const head=joint(group,0,2.76);
  head.name='人物头部';
  if(outfit?.key==='orbit') head.add(makeVisor());
  part(head,b=>{
    if(key==='kestrel') return outfitHat(b,outfit,hair);
    b.profile([[-.464,.01],[-.436,.16],[-.35,.314],[-.217,.436],[-.074,.477],
      [.112,.486],[.273,.43],[.428,.25],[.48,.001]],skin,.969);
    b.oval(0,.014,-.14,.515,.462,.416,hair,0,32);
    for(let i=-4;i<=4;i++) b.oval(i*.091,-.137,-.427+i*i*.012,.127,.208,.095,i%2?hair:brown,.17*i);
    for(const s of [-1,1]) {
      b.oval(s*.479,-.043,-.007,.103,.134,.084,skin);
      b.oval(s*.506,-.046,.053,.049,.074,.035,warm);
      b.oval(s*.44,.101,.132,.079,.174,.127,hair,s*.15);
      b.oval(s*.176,.025,.435,.099,.116,.043,cream,0,24);
      b.oval(s*.17,.022,.461,.068,.093,.038,brown,0,24);
      b.oval(s*.17,.032,.483,.049,.072,.023,col(0x24191a));
      b.oval(s*.17-.017,.068,.504,.018,.022,.01,P.white);
      b.oval(s*.17+.018,.002,.504,.009,.009,.006,cream);
      b.seam([[s*.085,.061,.463],[s*.168,.14,.447],[s*.27,.05,.422]],.013,hair);
      b.seam([[s*.097,.174,.452],[s*.174,.195,.421],[s*.264,.17,.381]],.019,brown);
      for(let i=0;i<3;i++) b.oval(s*(.223+i*.031),-.099+i%2*.02,.409-i*.02,.012,.011,.01,warm);
    }
    b.oval(0,-.091,.451,.062,.055,.061,skin);
    b.oval(0,-.115,.475,.044,.021,.021,warm);
    b.seam([[-.127,-.185,.429],[-.069,-.216,.429],[0,-.224,.427],[.069,-.216,.429],[.127,-.185,.429]],.012,col(0x9f493d));
    if(outfit) return outfitHat(b,outfit,hair);
    // 帽身只保留上半球，帽沿和眉毛之间留出完整额头。
    b.add(new THREE.SphereGeometry(1,40,14,0,Math.PI*2,0,1.73),lemon,b.xf(0,.313,-.067,0,0,0,.566,.368,.575));
    b.oval(0,.277,.429,.467,.047,.386,gold,0,36);
    b.oval(0,.297,.429,.469,.04,.388,lemon,0,36);
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      b.seam(Array.from({length:8},(_,i)=>{
        const t=i*.226;return [.568*Math.sin(a)*Math.cos(t),.313+.37*Math.sin(t),-.067+.577*Math.cos(a)*Math.cos(t)];
      }),.008,gold);
    }
    b.oval(0,.689,-.067,.073,.048,.073,rust);
    b.oval(0,.459,.461,.116,.101,.041,trim);
    b.seam([[-.069,.432,.501],[0,.498,.503],[.069,.432,.501]],.015,cream);
  });
  function leg(side) {
    const hip=joint(group,side*.228,1.15),knee=joint(hip,0,-.55),ankle=joint(knee,0,-.45);
    part(hip,b=>{
      if(outfit) return outfitLeg(b,outfit,side);
      b.profile([[-.61,.02],[-.55,.158],[-.271,.19],[-.04,.21],[.078,.183],[.098,.01]],blue,1.11);
      b.seam([[side*.208,-.011,0],[side*.185,-.297,.024],[side*.153,-.538,.018]],.011,navy);
      b.bevel(.071,.194,.218,side*.174,-.371,.012,navy);
      b.bevel(.085,.061,.23,side*.177,-.247,.012,blue);
    });
    part(knee,b=>{
      // 弯曲时用圆润的关节衔接大腿和小腿。
      b.oval(0,0,0,.154,.15,.164,outfit?.pants || blue);
      if(outfit) return outfitBoot(b,outfit);
      b.profile([[-.45,.118],[-.346,.168],[-.136,.16],[.022,.16],[.104,.008]],blue,1.09);
      b.cyl(.177,.184,.089,0,-.435,0,navy,22);
    });
    part(ankle,b=>{
      const sole=outfit?.dark || navy,shoe=outfit?.shoe || brown;
      b.oval(0,-.055,.062,.196,.106,.301,sole);
      b.oval(0,-.012,.058,.186,.116,.289,shoe);
      if(key==='kestrel') return b.cyl(.127,.111,.078,0,-.18,0,outfit.accent,10);
      if(outfit?.key==='aegean') {
        for(const z of [.064,.202]) b.oval(0,.042,z,.183,.059,.038,sole);
        return;
      }
      for(let i=0;i<3;i++) b.oval(0,.095-i*.009,.079+i*.047,.109,.011,.014,cream);
    });
    return {hip,knee,ankle};
  }
  function arm(side) {
    const shoulder=joint(group,side*.537,1.995),elbow=joint(shoulder,0,-.42),wrist=joint(elbow,0,-.4);
    part(shoulder,b=>{
      if(outfit) return outfitSleeve(b,outfit,side);
      b.profile([[-.423,.119],[-.348,.152],[-.063,.179],[.066,.145],[.12,.002]],orange,1.09);
      b.cyl(.167,.161,.078,0,-.414,0,rust,20);
      b.cyl(.165,.165,.022,0,-.383,0,cream,20);
    });
    part(elbow,b=>{
      const covered=outfit?.long || outfit?.key==='kimono';
      b.oval(0,0,0,.122,.12,.122,covered?outfit.sleeve:skin);
      if(outfit?.key==='kimono') return kimonoCuff(b,outfit,side);
      if(outfit && outfit.long) {
        b.profile([[-.423,.114],[-.28,.142],[-.058,.15],[.036,.124],[.079,.008]],outfit.sleeve);
        b.cyl(.143,.134,.083,0,-.414,0,outfit.dark,24);
        b.cyl(.146,.146,.023,0,-.34,0,outfit.accent,24);
        return;
      }
      b.profile([[-.429,.085],[-.27,.107],[-.063,.124],[.053,.091],[.079,.008]],skin);
      if(side<0 && outfit?.key!=='aegean'){b.cyl(.123,.116,.071,0,-.389,0,trim,18);b.oval(-.113,-.35,0,.021,.064,.065,gold);}
    });
    part(wrist,b=>{
      const hand=outfit?.gloves ? outfit.dark : skin;
      b.oval(0,-.076,0,.096,.127,.117,hand);
      b.oval(-side*.065,-.078,.093,.046,.078,.057,hand,.35*side);
      for(let i=0;i<4;i++) b.oval(0,-.156,(i-1.5)*.049,.074,.069,.031,hand);
    });
    return {shoulder,elbow,wrist};
  }
  scene.add(group);
  const person={group,head,legL:leg(-1),legR:leg(1),armL:arm(-1),armR:arm(1)};
  figureModels.set(group,person);
  if(key==="kimono") dressKimono(group,outfit);
  if(!cached) figureGeometry.set(key,parts.map(m=>m.geometry));
  return person;
}

// 筏工沿用玩家的头部、身体及四肢。腰部前倾时，脚掌仍固定在竹筏上。
function buildBoatman(raft){
  const person=buildPerson(raft,{
    key:'boatman',coat:col(0x255879),sleeve:col(0x478299),pants:col(0x253449),
    dark:col(0x14283b),accent:col(0xe8c77d),shoe:col(0x6d4830),long:true
  });
  const {group,head,legL,legR,armL,armR}=person;
  group.name='筏工';
  group.position.set(.81,.17,2.56);
  group.rotation.y=Math.PI/2;
  const pole=raft.getObjectByName('竹篙');
  group.add(pole);
  const waist=new THREE.Group();
  waist.name='筏工腰部';
  const hipY=legL.hip.position.y;
  group.add(waist);
  for(const node of [figureParts.get(group)[0],head,armL.shoulder,armR.shoulder]){
    node.position.y-=hipY;
    waist.add(node);
  }
  const down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0);
  const target=new THREE.Vector3(),direction=new THREE.Vector3(),bend=new THREE.Vector3();
  const upper=new THREE.Vector3(),lower=new THREE.Vector3(),axis=new THREE.Vector3();
  const inverse=new THREE.Quaternion();
  // 在腰部坐标系中用两段骨骼反求肘的位置，末段长度包含腕关节到掌心。
  function grip({shoulder,elbow,wrist},side){
    target.copy(pole.position).addScaledVector(axis,-side*.225).sub(waist.position)
      .applyQuaternion(inverse).sub(shoulder.position);
    const a=-elbow.position.y,b=-wrist.position.y+.076;
    const d=clamp(target.length(),Math.abs(a-b)+.001,a+b-.001);
    direction.copy(target).normalize();
    bend.set(side*.65,-1,-.34);
    bend.addScaledVector(direction,-bend.dot(direction)).normalize();
    const reach=(d*d+a*a-b*b)/(2*d);
    upper.copy(direction).multiplyScalar(reach).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-reach*reach)));
    lower.copy(target).sub(upper).normalize();
    shoulder.quaternion.setFromUnitVectors(down,upper.normalize());
    elbow.quaternion.copy(shoulder.quaternion).invert();
    lower.applyQuaternion(elbow.quaternion);
    elbow.quaternion.setFromUnitVectors(down,lower);
  }
  return phase=>{
    const push=Math.sin(phase),lift=Math.cos(phase);
    const crouch=.07+.045*push;
    const height=hipY-crouch;
    waist.position.set(0,height,0);
    waist.rotation.x=.16+.11*push;
    head.rotation.set(-waist.rotation.x*.55,-.57+.08*lift,0);
    for(const leg of [legL,legR]){
      const a=-leg.knee.position.y,b=-leg.ankle.position.y;
      const drop=a+b-crouch;
      const knee=Math.acos((drop*drop-a*a-b*b)/(2*a*b));
      leg.hip.position.y=height;
      leg.hip.rotation.x=-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee));
      leg.knee.rotation.x=knee;
      leg.ankle.rotation.x=-leg.hip.rotation.x-knee;
    }
    // 篙脚在筏外从前向后划过，双掌始终跟随上、下握点。
    axis.set(-.23-.48*push,.86,-.52).normalize();
    pole.quaternion.setFromUnitVectors(up,axis);
    pole.position.set(.048*push,height+.68+.09*lift,.53+.09*push);
    inverse.copy(waist.quaternion).invert();
    grip(armL,-1);
    grip(armR,1);
  };
}

// 同一个角色骨架，通过髋、膝和肩部的姿态适配不同坐骑。
function buildRider(parent, mount) {
  const p = buildPerson(parent), horse = mount === 'horse', jet=mount==='jetboat';
  if(jet) p.group.position.set(0,.19,-.97);
  else p.group.position.set(0,horse ? 2.68 : 0.48,horse ? -0.3 : -0.68);
  if (!horse) p.group.rotation.x=0.36;
  for (const [leg, arm, side] of [[p.legL,p.armL,-1], [p.legR,p.armR,1]]) {
    leg.hip.position.x = side * (horse ? 0.53 : 0.38);
    leg.hip.rotation.set(horse ? -0.69 : -1.12, 0, side * (horse ? 0.6 : 0.35));
    leg.knee.rotation.set(horse ? 0.9 : 1.4, 0, -leg.hip.rotation.z);
    if(jet) {
      leg.hip.rotation.set(-1.28,0,side*.48);
      leg.knee.rotation.z=-side*.16;
      leg.ankle.rotation.x=-.49;
    }
    // 上臂略向后收，前臂向前，手仍朝向缰绳或车把。
    const bend=horse ? .69 : jet ? .54 : .61;
    arm.shoulder.rotation.x = (horse ? -1.08 : -1.48)+(bend-.38)*.5;
    arm.elbow.rotation.x = -bend;
  }
  p.group.visible = false;
  return p.group;
}

function createWalker(scene, grid, start, blockers) {
  const model = buildPerson(scene);
  const group = model.group;
  const HW = 0.5;
  const w = { group, pos: new THREE.Vector3(start.x, 0, start.z), yaw: start.yaw || 0, speed: 0, vy: 0, camDist: 9, camH: 4.6, blocked: false, phase: 0 };
  w.pos.y = grid.ground(w.pos.x, w.pos.z);

  // 这个位置能不能站：不能进水、不能太陡、不能压到建筑或树、不能撞上停着的载具
  function canStand(x, z) {
    if (Math.hypot(x, z) > LIMIT - 40) return false;                   // 世界边缘
    if (!grid.dry(x,z) || grid.slope(x,z)>(snowCover(x,z)>.28?1.52:0.95)) return false;
    return !grid.solid(x,z,HW,3.45) && !parkedOverlap(blockers,x,z,HW);
  }
  w.canStand = canStand;

  // 让桥边的检测范围覆盖整套盔甲，避免肩膀先碰到桥面投影。
  const suitRadius=1.05,suitHeight=3.6;
  w.beginSuit=()=>{
    const {x,y,z}=w.pos;
    // 装甲半径会扫到前方几级石阶；只放行可跨越范围内已登记的踏面。
    const tread=grid.stairTop(x,z,suitRadius);
    const support=tread<=y+1.28?Math.max(y,tread):y;
    if(grid.top(x,z,suitRadius,support+.04)>-Infinity) return false;
    // 先让双脚离开相邻踏面，避免后续飞行将梯段交界当成桥底。
    w.pos.y=support;
    w.vy=12;
    return true;
  };
  const belowDeck=(x,z,y)=>grid.deckAt(x,z,suitRadius)>y;
  w.flySuit=function(dt,keys){
    const p=w.pos;
    w.yaw+=(Number(keys.left)-Number(keys.right))*dt*1.9;
    const target=keys.up?(keys.boost?84:37):keys.down?-16:0;
    w.speed=approachSpeed(w.speed,target,target?48:78,dt);
    w.vy=approachSpeed(w.vy,keys.descend?-23:keys.brake?28:0,64,dt);
    const distance=w.speed*dt, steps=Math.max(1,Math.ceil(Math.abs(distance)/.5));
    // 加速时角色绕脚部前倾，头盔会超出直立时的碰撞范围。
    const reach=suitRadius+2.7*Math.abs(Math.sin(clamp(w.speed/66,-.23,1.16)));
    for(let i=0;i<steps;i++){
      const x=p.x+Math.sin(w.yaw)*distance/steps,z=p.z+Math.cos(w.yaw)*distance/steps;
      const under=belowDeck(x,z,p.y);
      const terrain=Math.max(under?getHeight(x,z):grid.ground(x,z),waterLevelAt(x,z));
      if(Math.hypot(x,z)>LIMIT-40 || terrain>p.y ||
          grid.top(x,z,reach,p.y+.04,under?p.y+suitHeight:Infinity,false,true)>-Infinity ||
          (p.y-terrain<4 && parkedOverlap(blockers,x,z,HW))){
        w.speed=0;
        break;
      }
      p.x=x; p.z=z;
    }
    const under=belowDeck(p.x,p.z,p.y);
    const ground=under?getHeight(p.x,p.z):grid.ground(p.x,p.z);
    const floor=Math.max(ground,waterLevelAt(p.x,p.z),
      grid.top(p.x,p.z,w.speed?reach:suitRadius,ground+.1,under?p.y:Infinity,false,true));
    const nextY=Math.min(1200,p.y+w.vy*dt);
    // 整段上升路径都必须有头部净空，下降时也不能隔着桥板切回步行。
    if(under && nextY>p.y &&
        grid.top(p.x,p.z,suitRadius,p.y+.04,nextY+suitHeight,false,true)>-Infinity) {
      w.vy=0;
    } else p.y=nextY;
    if(!under && keys.descend && p.y<=floor+.65 && floor>ground+1 && grid.onRoof(p.x,p.z,floor)){
      p.y=floor;
      w.vy=w.speed=0;
      return 'walk';
    }
    if(!under && keys.descend && p.y<=ground+.65 && canStand(p.x,p.z)){
      p.y=ground;
      w.vy=w.speed=0;
      return 'walk';
    }
    if(p.y<floor+.55){
      p.y=floor+.55;
      w.vy=Math.max(0,w.vy);
    }
    return 'suit';
  };

  // 起跳后保留水平惯性，空中可以小幅调整速度和方向。
  const takeoff=w.pos.clone();
  let jumpedFromRoof=false;
  // 仅缩放徒步水平运动，同步加减速，保持原来的起步与刹停时间。
  const moveScale=2;
  const pace=keys=>moveScale*(keys.up?(keys.boost?5.6:3.3):keys.down?-1.15:0);
  w.beginJump = function (impulse=3.9,keys={}) {
    takeoff.copy(w.pos);
    jumpedFromRoof=grid.onRoof(takeoff.x,takeoff.z,takeoff.y);
    w.vy=impulse;
    // 向前蹬地起跳，助跑时保留已有速度。
    if(impulse>0 && keys.up) w.speed=Math.max(w.speed,moveScale*(keys.boost?4.6:3.6));
    w.blocked=false;
  };
  w.stepJump = function (dt,keys) {
    const p=w.pos,gravity=GRAVITY;
    if((keys.up || keys.down) && w.speed*pace(keys)<=0) w.speed=approachSpeed(w.speed,pace(keys),1.6*moveScale,dt);
    else w.speed*=Math.exp(-dt*.08);
    w.yaw+=(Number(keys.left)-Number(keys.right))*1.65*dt;
    const y=p.y+w.vy*dt-gravity*dt*dt/2;
    w.vy-=gravity*dt;
    const x=p.x+Math.sin(w.yaw)*w.speed*dt,z=p.z+Math.cos(w.yaw)*w.speed*dt;
    // 在屋顶换装后普通跳跃也要落回原楼层，不能回落到街道高度。
    if(jumpedFromRoof) {
      w.blocked=!grid.onRoof(x,z,takeoff.y);
      if(w.blocked) w.speed=0;
      else { p.x=x; p.z=z; }
      p.y=Math.max(y,takeoff.y);
      if(y>takeoff.y) return 'jump';
      w.vy=0;
      return 'walk';
    }
    const ground=grid.ground(x,z);
    // 跃过崖边时不沿地面吸附。高墙、树干和停放的载具仍会挡住角色。
    const feet=Math.max(y,ground);
    w.blocked=Math.hypot(x,z)>LIMIT-40 || ground>Math.max(p.y,y)+.1 ||
      grid.top(x,z,HW,Math.max(feet+.05,ground+1.28),feet+3.45)>-Infinity ||
      (feet-ground<4.5 && parkedOverlap(blockers,x,z,HW));
    if(!w.blocked) {p.x=x;p.z=z;}
    else w.speed=0;
    const floor=Math.max(grid.ground(p.x,p.z),waterLevelAt(p.x,p.z));
    p.y=y;
    if(w.vy<0 && y-floor>1.5 && w.speed>2) {
      // 陡坡、阶梯高台：检查前方滑翔路线的净落差，避免先落到下一级台阶。
      const clearance=(x,z)=>y-Math.max(grid.ground(x,z),waterLevelAt(x,z),grid.top(x,z,HW));
      if(clearance(p.x,p.z)>1.5 &&
         clearance(p.x+Math.sin(w.yaw)*11,p.z+Math.cos(w.yaw)*11)>=8) return 'chute';
    }
    if(w.vy<0 && y-floor>=8 && y-grid.top(p.x,p.z,HW)>=8) return 'chute';
    if(y>floor && grid.top(p.x,p.z,HW,Math.max(floor+1.28,y+.05),y+3.45)===-Infinity) return 'jump';

    // 水面、陡坡或障碍物顶端不能站立，优先落在邻近的可行走地面。
    if(!canStand(p.x,p.z)) {
      const spot=drySpot(w,p.x,p.z,0,w.yaw,15) || takeoff;
      p.x=spot.x;p.z=spot.z;
      w.speed=0;
    }
    p.y=grid.ground(p.x,p.z);
    w.vy=0;
    return 'walk';
  };

  w.step = function (dt, keys) {
    const target=pace(keys);
    w.speed=approachSpeed(w.speed,target,moveScale*(Math.abs(target)<Math.abs(w.speed)?6:4.8),dt);
    w.yaw += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * 2.4 * dt;

    // 前进拆成小步，撞上东西就沿着它滑
    const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw);
    const rooftop=grid.onRoof(w.pos.x,w.pos.z,w.pos.y);
    const walkable=rooftop?(x,z)=>grid.onRoof(x,z,w.pos.y):canStand;
    const grade=rooftop?0:clamp(grid.ground(w.pos.x+fx,w.pos.z+fz)-w.pos.y,-.8,.8);
    const dist = w.speed * dt / Math.hypot(1,grade), steps = Math.max(1, Math.ceil(Math.abs(dist) / 0.6));
    let hit = false;
    for (let i = 0; i < steps; i++) {
      const sx = (fx * dist) / steps, sz = (fz * dist) / steps;
      if (walkable(w.pos.x + sx, w.pos.z + sz)) { w.pos.x += sx; w.pos.z += sz; }
      else if (walkable(w.pos.x + sx, w.pos.z)) { w.pos.x += sx; hit = true; }
      else if (walkable(w.pos.x, w.pos.z + sz)) { w.pos.z += sz; hit = true; }
      else { hit = true; break; }
    }
    if (hit) w.speed *= 0.6;
    w.blocked = hit;
    if(rooftop) return 'walk';
    const floor=grid.ground(w.pos.x,w.pos.z);
    if(w.pos.y-floor>1.5) {
      w.beginJump(0);
      return 'jump';
    }
    w.pos.y=floor;
    return 'walk';
  };

  const limbs=[[model.legL,model.armL,-1],[model.legR,model.armR,1]];
  const plume=new THREE.Mesh(new THREE.ConeGeometry(.115,1,10).rotateX(Math.PI).translate(0,-.5,0),
    new THREE.MeshBasicMaterial({color:0x42eaff,transparent:true,opacity:.65,depthWrite:false}));
  plume.add(new THREE.Mesh(new THREE.ConeGeometry(.081,.65,10).rotateX(Math.PI).translate(0,-.325,0),
    new THREE.MeshBasicMaterial({color:0xf0ffff})));
  const jets=limbs.map(([leg])=>{
    const jet=plume.clone();
    jet.name='苍隼尾焰';
    jet.position.y=-.16;
    leg.ankle.add(jet);
    return jet;
  });
  w.sync = function (dt, state = 'walk') {
    const flying=state==='suit', lean=flying?clamp(w.speed/66,-.23,1.16):0;
    for(const jet of jets) jet.visible=flying;
    const speed=Math.abs(w.speed)/moveScale,run=smoothstep(3.3,5.6,speed);
    const k=clamp(speed/3.3,0,1);
    // 和服采用小步快走，只改骨骼动画，不影响实际速度。
    const kimono=!!model.skirt?.mesh.parent;
    let bob=0;
    if(state==='walk') {
      w.phase+=dt*(w.speed/moveScale)*Math.PI/lerp(.98,1.2,run)*(kimono?1.25:1);
      const stride=k*lerp(.39,.51,run)*(kimono ? .62 : 1);
      const reach=Math.cos(w.phase)*stride, cycle=Math.sin(w.phase);
      // 双脚经过身体正下方时髋部最高，跨步时降低，支撑脚不随身体浮起。
      const flight=run*.135*(1-smoothstep(0,.62,Math.abs(cycle)));
      const stance=Math.sqrt(.994**2-reach*reach)-1-k*(.012+.05*run)*cycle*cycle;
      bob=stance+flight;
      const onSteps=grid.stairTop?.(w.pos.x,w.pos.z,1)>w.pos.y-.85;
      const bodyRise=onSteps?clamp(grid.stairTop(w.pos.x,w.pos.z)-w.pos.y,0,.85):0;
      bob+=bodyRise;
      const fx=Math.sin(w.yaw),fz=Math.cos(w.yaw);
      for(const [leg,arm,side] of limbs) {
        const swing=Math.max(0,-side*cycle);
        const lift=k*lerp(.18,.43,run)*swing*swing*(kimono ? .57 : 1);
        const forward=side*reach-lift*.38;
        let down=1+stance-lift;
        if(onSteps){
          // 左右脚各自检查鞋底覆盖的踏步。抬膝越过台阶，不抬高整个人物。
          const x=w.pos.x+leg.hip.position.x*fz+(forward+.06)*fx;
          const z=w.pos.z-leg.hip.position.x*fx+(forward+.06)*fz;
          const rise=grid.stairTop(x,z,.31)-w.pos.y-bodyRise;
          if(rise>-.5 && rise<1.28)
            down=Math.max(.18,Math.min(down,1+stance-.032-rise));
        }
        // 从目标脚踝位置反求髋与膝的角度。+Z 朝前，膝盖朝前、小腿向后折。
        const thigh=-leg.knee.position.y, shin=-leg.ankle.position.y;
        const knee=Math.acos(clamp((forward*forward+down*down-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1));
        const hip=-Math.atan2(forward,down)-Math.atan2(shin*Math.sin(knee),thigh+shin*Math.cos(knee));
        leg.hip.rotation.x=hip;
        leg.knee.rotation.x=knee;
        leg.ankle.rotation.x=-hip-knee+(onSteps?0:lift*(1.1-side*Math.cos(w.phase)));

        // 同侧腿前伸时上臂后摆，前臂始终向前屈，跑动时收紧肘部。
        const swingArm=side*Math.cos(w.phase-.12);
        const bend=.21+k*(.36+.79*run-.16*swingArm);
        arm.shoulder.rotation.x=.32*bend+k*(.48+.38*run)*swingArm;
        arm.shoulder.rotation.z=side*(.08+.07*k);
        arm.elbow.rotation.x=-bend;
        arm.wrist.rotation.x=.09*k;
      }
    } else {
      for(const [,arm] of limbs) {
        arm.shoulder.rotation.z=0;
        arm.wrist.rotation.x=0;
      }
    }
    if(flying){
      w.phase+=dt*31;
      for(const jet of jets) jet.scale.y=.62+.11*Math.sin(w.phase)+Math.abs(lean)+Math.max(0,w.vy)*.024;
      for(const [leg,arm,side] of limbs){
        leg.hip.rotation.x=-.14;
        leg.knee.rotation.x=.26;
        leg.ankle.rotation.x=-.12;
        arm.shoulder.rotation.x=.26;
        arm.shoulder.rotation.z=side*.45;
        arm.elbow.rotation.x=-.24;
      }
    } else if (state==='jump') {
      const lift=smoothstep(-3.9,3.9,w.vy);
      for(const [leg,arm,side] of limbs) {
        leg.hip.rotation.x=-.24-lift*(side<0 ? .78 : .24);
        leg.knee.rotation.x=.48+lift*.64;
        leg.ankle.rotation.x=.18;
        arm.shoulder.rotation.x=side*(.44+.66*lift);
        arm.shoulder.rotation.z=side*(1.14-.73*lift);
        arm.elbow.rotation.x=-.36;
      }
    } else if (state==='chute') {
      for (const arm of [model.armL,model.armR]) {
        arm.shoulder.rotation.x = -2.42;
        arm.elbow.rotation.x = -0.68;
      }
      for (const leg of [model.legL,model.legR]) {
        leg.hip.rotation.x = -0.58;
        leg.knee.rotation.x = 0.94;
        leg.ankle.rotation.x = 0;
      }
    }
    if(kimono) model.skirt.fit();
    group.position.set(w.pos.x, w.pos.y + bob, w.pos.z);
    group.rotation.set(lean,w.yaw,0);
    model.head.rotation.x=-lean*.85;
  };
  w.sync(0);
  return w;
}
