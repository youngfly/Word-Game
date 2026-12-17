// 一个世界单位为一米。速度 m/s，加速度 m/s²，角速度 rad/s。
'use strict';
const GRAVITY=9.81;
const VEHICLE_SPEED=2;

// 保持加速到极速及制动所需时间，速度、加速度同比放大，平方阻力系数反向缩放。
function vehicleDynamics(d) {
  for(const key of ['maxF','maxR','maxBoost','acc','brake','reverse','drag','vy']) {
    if(key in d) d[key]*=VEHICLE_SPEED;
  }
  if('resistance' in d) d.resistance/=VEHICLE_SPEED;
  return d;
}
function approachSpeed(speed,target,acceleration,dt) {
  return speed+clamp(target-speed,-acceleration*dt,acceleration*dt);
}

// 驱动力随速度衰减，滚阻或水阻始终存在。松开加速只改变动力，不截断惯性。
function driveSpeed(speed,keys,d,dt,grade=0) {
  const sign=Number(!!keys.up)-Number(!!keys.down);
  const gravity=-VEHICLE_SPEED*GRAVITY*grade/Math.hypot(1,grade);
  const drag=d.drag+d.resistance*speed*speed;
  if(keys.brake || sign*speed<0) {
    return approachSpeed(speed,0,Math.max(VEHICLE_SPEED,d.brake+drag-Math.sign(speed)*gravity),dt);
  }
  if(!sign && !speed) return 0; // 驻车
  const boost=sign>0 && keys.boost;
  const limit=sign<0?d.maxR:boost?d.maxBoost:d.maxF;
  const thrust=sign<0?d.reverse:d.acc*(boost?1.28:1);
  const power=thrust/(1+Math.pow(speed/limit,2));
  // 超过当前挡位速度后滑行。下坡超过最高速度时逐步施加制动力。
  if(!sign || Math.abs(speed)>limit) {
    const excess=Math.max(0,Math.abs(speed)-(speed<0?d.maxR:d.maxBoost));
    const next=approachSpeed(speed+gravity*dt,0,drag+Math.min(d.brake,excess*2),dt);
    return speed*next<0?0:next;
  }
  // 接近巡航速度时逐渐收油，坡道上保留重力分量。
  const force=Math.min(power,drag+(limit-Math.abs(speed))*2);
  const next=approachSpeed(speed+(sign*force+gravity)*dt,0,drag,dt);
  return next*sign<0?0:next;
}

// 低速以转弯半径控制，速度升高后平滑降低角速度，保留高速变向能力。
function turnRate(speed,d) {
  const rate=d.turn*(1-.45*smoothstep(0,d.maxBoost,Math.abs(speed)));
  return Math.sign(speed)*Math.min(Math.abs(speed)*1.35/d.radius,rate);
}
