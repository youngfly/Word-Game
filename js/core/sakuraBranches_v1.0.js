/* 老樱的骨架。所有距离共用同一棵树的生长点，简化只发生在树皮放样阶段。 */
'use strict';

function sakuraBranches(seed,lod=0) {
  const rng=mulberry32(seed), grain=mulberry32(seed^0x531272);
  const range=(a,b)=>a+rng()*(b-a), tau=2*Math.PI;
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const polar=(angle,r,y)=>vec(r*Math.sin(angle),y,r*Math.cos(angle));
  const tips=[],positions=[],normals=[],colors=[];
  const brown=col(0x593b30), plum=col(0x452b23), light=col(0x906554);
  function vertex(v){
    positions.push(v.p.x,v.p.y,v.p.z);
    normals.push(v.n.x,v.n.y,v.n.z);
    colors.push(v.c.r,v.c.g,v.c.b);
  }
  // 相邻截面沿切线运输同一根参考轴，弯头不扭折。木质纹路与枝条的随机数独立。
  function branch(path,radii,sides,stride=1,scar=false){
    if(!sides) return;
    const phase=grain()*tau, base=brown.clone().lerp(plum,grain()*.84);
    let axis,previous;
    const last=path.length-1;
    for(let i=0;;i=Math.min(last,i+stride)){
      const tangent=path[Math.min(i+1,last)].clone().sub(path[Math.max(i-1,0)]).normalize();
      if(!axis) axis=Math.abs(tangent.x)<.8?vec(1,0,0):vec(0,0,1);
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
      const side=tangent.clone().cross(axis), ring=[];
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,angle=a+phase+.055*i;
        const ridge=.5+.5*Math.sin(7*a+phase-.28*i);
        const scale=1+.07*Math.cos(a*3+phase)+.13*ridge+.056*(grain()-.5);
        const n=axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle));
        const p=path[i].clone().addScaledVector(n,radii[i]*scale);
        n.addScaledVector(tangent,.12).normalize();
        const c=base.clone().lerp(light,.12*ridge+.1*grain()).multiplyScalar(.61+.52*ridge+.21*grain());
        ring.push({p,n,c});
      }
      if(previous) for(let j=0;j<sides;j++){
        const k=(j+1)%sides;
        vertex(previous[j]);vertex(previous[k]);vertex(ring[k]);
        vertex(previous[j]);vertex(ring[k]);vertex(ring[j]);
      }
      if(i===last){
        if(lod===0 && (scar || radii[i]>.06)){
          const center={p:path[i].clone().addScaledVector(tangent,scar?-.023:0),n:tangent,c:scar?light:base};
          for(let j=0;j<sides;j++){
            vertex(center);vertex(ring[j]);vertex(ring[(j+1)%sides]);
          }
        }
        break;
      }
      previous=ring;
    }
  }
  const trunk=[vec(0,-.24,0),vec(0,.13,0),vec(.04,.36,-.04),vec(.13,.71,-.09),
    vec(.18,1.06,-.12),vec(.11,1.39,-.08),vec(.02,1.73,.02),vec(-.05,1.96,.08),vec(-.08,2.31,.15)];
  branch(trunk,[.84,.78,.65,.54,.49,.45,.47,.44,.25],[18,9,5][lod],[1,2,4][lod]);
  for(let i=0;i<9;i++){
    const a=i*tau/9+range(-.19,.19),r=range(1.26,1.96);
    branch([trunk[4],polar(a,.37,.58),polar(a+.09,.75,.29),
      polar(a-.06,r*.83,.09),polar(a+.08,r,-.12)],
      [.19,.26,.18,.077,.018],[7,4,0][lod],lod+1);
  }
  // 不等高的四个骨干枝。下部主枝斜展，外缘回垂，内侧枝条争光向上。
  const rotation=range(0,tau);
  for(let i=0;i<4;i++){
    const a=rotation+i*tau/4+range(-.21,.21);
    const h=range(3.33,3.93), radius=range(1.2,1.84);
    const stem=[trunk[5+i],polar(a-.1,.42,2.35+i*.13),polar(a+.1,.72,2.86+i*.08),
      polar(a+.16,radius*.78,h-.37),polar(a,radius,h)];
    branch(stem,[.30,.27,.22,.18,.14],[10,6,4][lod],lod===2?2:1);
    for(let j=0;j<4;j++){
      const high=j===3;
      const az=a+[-.52,.49,.04,.29][j]+range(-.15,.15);
      const r=high?range(.65,1.64):j===2?range(2.5,3.53):range(3.65,4.35);
      const y=high?range(7.05,7.76):j===2?range(5.91,6.76):range(4.28,5.64);
      const start=stem[[2,3,4,3][j]],end=polar(az,r,y);
      const arm=[start];
      for(let k=1;k<6;k++){
        const t=k/6, bend=Math.sin(t*Math.PI);
        const d=polar(az+Math.PI/2,range(-.28,.28)*bend,(high?.03:.38)*bend+range(-.14,.14));
        arm.push(start.clone().lerp(end,t).add(d));
      }
      arm.push(end);
      branch(arm,[.151,.139,.113,.086,.073,.054,.036],[7,5,3][lod],[1,2,3][lod]);
      for(let k=0;k<3;k++){
        const root=arm[2+k*2], ang=az+[-.79,.86,0][k]+range(-.32,.32);
        const rise=high?range(.58,1.14):k===2&&j<2?range(-.53,.59):range(.55,1.43);
        const tip=root.clone().add(polar(ang,range(.82,1.34),rise));
        const spray=[root,root.clone().lerp(tip,.27).add(polar(ang+1.57,.14,.13)),
          root.clone().lerp(tip,.55).add(polar(ang-1.57,.09,.24)),
          root.clone().lerp(tip,.78).add(polar(ang-1.57,.12,.07)),tip];
        branch(spray,[.076,.059,.046,.035,.022],[5,3,0][lod],lod+1);
        for(let n=0;n<4;n++){
          const bud=spray[n+1],theta=ang+[-1.41,1.32,-.61,.41][n]+range(-.38,.38);
          const reach=range(.47,.92), dy=range(.02,.87)-(j<2 && k===2?.31:0);
          const point=bud.clone().add(polar(theta,reach,dy));
          const mid=bud.clone().lerp(point,.39).add(polar(theta+1.57,.09,-.08));
          const elbow=bud.clone().lerp(point,.71).add(polar(theta-1.57,.042,-.1));
          branch([bud,mid,elbow,point],[.035,.026,.018,.007],[4,3,0][lod],lod===1?3:1);
          tips.push(point);
          if(lod===0) for(const side of [-1,1]){
            const fork=side===1?mid:elbow;
            const spur=fork.clone().add(polar(theta+side*.83,.23,.09));
            branch([fork,spur,spur.clone().add(polar(theta+side*1.29,.2,.13+grain()*.32))],
              [.014,.01,.003],3);
          }
        }
      }
    }
  }
  // 老枝修剪后留下隆起的愈伤环和略微凹陷的断口。只在近处放样。
  if(lod===0){
    for(let i=0;i<4;i++){
      const a=rotation+i*2.39;
      const base=trunk[3+i],size=[.11,.16,.087,.12][i];
      const direction=polar(a,1,.28+grain()*.57).normalize();
      const knot=d=>base.clone().addScaledVector(direction,d);
      const reach=.65+grain()*.13;
      branch([base,knot(reach*.78),knot(reach),knot(reach+.018),knot(reach+.019)],
        [size*1.6,size*1.27,size,size*.82,size*.66],10,1,true);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return {geometry,tips};
}
