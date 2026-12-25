/* 云端漫游 · 阔叶树。形态取自 tests/tree 的栎、白桦、鸡爪槭、伞形金合欢和吉贝。 */
'use strict';

function detailedBroadleaf(kind,level=0) {
  // 下层侧枝起点、顶梢、冠幅半径、叶束尺度、主干半径、树皮、阴叶、阳叶
  const spec={
    round:  [2.05,8.45,3.52,.89,.53,0x61442e,0x286532,0x88be46],
    birch:  [3.15,10.97,2.85,.74,.31,0xe1dcca,0x54832d,0xc0d854],
    maple:  [1.32,7.82,4.77,1.01,.46,0x503329,0x861436,0xff4926],
    acacia: [.63,7.56,5.85,1.24,.40,0x5d4031,0x455b29,0xa4ab49],
    jungle: [5.77,13.42,7.45,1.58,.91,0x635443,0x145637,0x69a33a]
  };
  const [base,top,width,tuft,r,wood,shade,sun]=spec[kind];
  const birch=kind==='birch', maple=kind==='maple', jungle=kind==='jungle', thorn=kind==='acacia';
  const near=level===0, seed=38571+wood, rand=mulberry32(seed);
  // 粗枝骨架与细节各用独立序列，切换精度不移动树梢。
  const pattern=mulberry32(seed+327), leafRandom=mulberry32(seed+901);
  const bark=col(wood), old=col(0x42352b), low=col(shade), high=col(sun);
  const xyz=[],rgb=[],indices=[],tau=Math.PI*2;
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const out=(p,a,d,h)=>vec(p.x+d*Math.cos(a),p.y+h,p.z+d*Math.sin(a));
  const between=(p,q,t)=>p.clone().lerp(q,t);
  function vertex(p,c,v=1){
    xyz.push(p.x,p.y,p.z);
    rgb.push(c.r*v,c.g*v,c.b*v);
    return xyz.length/3-1;
  }
  // 同一根枝共用转弯处的截面。树皮棱线连续地从根部延伸到分叉处。
  function stem(path,radii,n,color=bark,trunk=false){
    const ridges=Array.from({length:n},()=>pattern());
    const axis=vec(0,0,0),right=vec(1,0,0),side=vec(0,0,0);
    let prev;
    for(let j=0;j<path.length;j++){
      const p=path[j];
      axis.subVectors(path[Math.min(path.length-1,j+1)],path[Math.max(0,j-1)]).normalize();
      if(Math.abs(axis.dot(right))>.97){
        if(Math.abs(axis.z)>.9) right.set(0,1,0);
        else right.set(0,0,1);
      }
      right.addScaledVector(axis,-right.dot(axis)).normalize();
      side.crossVectors(axis,right);
      const first=xyz.length/3;
      for(let i=0;i<n;i++){
        const a=tau*i/n+.09*j;
        const radius=radii[j]*(.9+.16*ridges[i]+pattern()*.07);
        const point=p.clone().addScaledVector(right,Math.cos(a)*radius).addScaledVector(side,Math.sin(a)*radius);
        vertex(point,color,(.67+.47*ridges[i]+.13*pattern())*(trunk&&j===0?.53:1));
        if(j){
          const k=(i+1)%n;
          indices.push(prev+i,prev+k,first+i,prev+k,first+k,first+i);
        }
      }
      if(trunk && near && j){
        // 四边形内插的小斑块贴在实际树皮表面，白桦保留横向剥裂的黑色皮孔。
        for(let k=0;k<(birch?16:10);k++){
          const i=Math.floor(pattern()*n),next=(i+1)%n;
          const surface=(u,t)=>{
            const edge=start=>vec(0,0,0).fromArray(xyz,3*(start+i))
              .lerp(vec(0,0,0).fromArray(xyz,3*(start+next)),u);
            const center=between(path[j-1],p,t);
            return between(edge(prev),edge(first),t).sub(center).multiplyScalar(1.027).add(center);
          };
          const u=.4+pattern()*.2,t=.3+pattern()*.4;
          const w=birch?.27+.12*pattern():.028+.06*pattern(),h=birch?.022+.052*pattern():.13+.15*pattern();
          const tone=birch?old:color;
          const a=vertex(surface(u-w,t-h*.4),tone,.42);
          vertex(surface(u+.25*w,t-h),tone,.67);
          vertex(surface(u+w,t+.1*h),tone,.54);
          vertex(surface(u-.16*w,t+h),tone,.8);
          indices.push(a,a+1,a+2,a,a+2,a+3);
        }
      }
      prev=first;
    }
    if(trunk) for(let j=1;j<n-1;j++)indices.push(prev,prev+j,prev+j+1);
  }

  // 叶片从叶柄向外折起。鸡爪槭为五个掌状裂片，金合欢为成对羽叶。
  function leaf(p,a,len,rise,c){
    const forward=vec(Math.cos(a),rise,Math.sin(a)).normalize();
    const across=vec(-Math.sin(a),leafRandom()*.94-.47,Math.cos(a));
    const point=(u,v,h)=>p.clone().addScaledVector(forward,u*len)
      .addScaledVector(across,v*len).addScaledVector(vec(0,1,0),h*len);
    const root=vertex(p,c,.72);
    if(maple){
      for(let j=-5;j<=5;j++){
        const f=j*.335,d=j%2?.39:.88+.12*Math.cos(f);
        const k=vertex(point(.15+Math.cos(f)*d,.71*Math.sin(f)*d,-.12*d),c,1.18-.055*Math.abs(j));
        if(j>-5) indices.push(root,k,k-1);
      }
    }else if(thorn){
      let base=root;
      for(let j=0;j<4;j++){
        const t=j*.21;
        const end=vertex(point(t+.21,0,(t+.21)*.125),c,.97);
        const k=vertex(point(t+.29,.29-.027*j,t*.125+.06),c,1.15);
        vertex(point(t+.29,.027*j-.29,t*.125+.06),c,1.15);
        indices.push(base,k,end,base,end,k+1);
        base=end;
      }
      const tip=vertex(point(1,0,.1),c,1.2);
      indices.push(base,tip,base+2);
    }else{
      const half=birch?.43:jungle?.25:.36;
      const mid=vertex(point(.44,0,.14),c,1.12);
      const tip=vertex(point(1,0,-.08),c,1.13);
      for(const s of [-1,1]){
        const k=vertex(point(birch?.31:.51,s*half,.02),c,.95);
        if(s<0)indices.push(root,mid,k,mid,tip,k);
        else indices.push(root,k,mid,mid,k,tip);
      }
    }
  }
  // 一束叶由折叠的内层叶面和一圈独立长叶组成，树梢的阴阳色随高度渐变。
  function spray(p,a,size,c,attachment){
    const rng=leafRandom;
    const num=near?9:5;
    const origin=vertex(p,c,.65);
    const incline=birch?-.6+rng()*.8:rng()*.85-.23;
    for(let j=0;j<num;j++){
      const angle=tau*j/num,d=size*(.69+.41*rng());
      const h=incline*Math.cos(angle)+.3-.48*rng();
      const q=out(p,a+angle,d,d*h);
      vertex(q,c,.96+.24*h+.11*rng());
      indices.push(origin,origin+1+(j+1)%num,origin+j+1);
    }
    // 中景省略枝末的小管，用一片带阴影的下层叶连接到原有分叉。
    if(attachment)indices.push(origin,origin+3,vertex(attachment,c,.42));
    if(!near)return;
    const count=maple||thorn?3:7;
    for(let j=0;j<count;j++){
      const index=origin+1+Math.floor(j*num/count);
      const q=between(p,vec(0,0,0).fromArray(xyz,3*index),.55+.35*rng());
      const t=a+tau*j/count+.7*rng()-.35;
      leaf(q,t,size*(.57+.54*rng()),rng()*1.72-(birch?1.45:.95),c);
    }
  }
  function foliage(p,a,tone,attachment){
    const rng=leafRandom;
    const c=low.clone().lerp(high,Math.min(.97,tone+.15*rng()));
    if(!near){
      spray(p,a,tuft*1.07,c,attachment);
      return;
    }
    for(let j=0;j<3;j++){
      const angle=a+2.094*j+rng()*.62;
      const q=out(p,angle,tuft*(.18+.38*rng()),tuft*(j*.28-.27+.14*rng()));
      stem([p,q],[.017*tuft,.008*tuft],3,old);
      spray(q,angle,tuft*(.41+.23*rng()),c.clone().multiplyScalar(.75+.15*j+.14*rng()));
    }
  }
  const origin=vec(0,0,0);
  // 粗壮的吉贝板根呈三角形，沿树身隆起并贴着地面延伸。
  const roots=jungle?8:6;
  for(let i=0;i<roots;i++){
    const a=i*tau/roots+rand()*.23,d=r*(2.3+rand()*1.31);
    const toe=out(origin,a,d,-.16);
    const knee=out(origin,a+.14,d*.53,r*.31);
    const start=out(origin,a,r*.55,r*(jungle?3.1+rand()*1.9:1.19));
    stem([start,knee,toe],[r*.32,r*.42,r*.085],near?6:3,birch?old:bark);
    if(jungle && near){
      const k=vertex(start,bark,1.2);
      vertex(knee,bark,.97);
      vertex(out(origin,a-.26,d*.57,-.17),bark,.53);
      vertex(out(origin,a+.24,d*.57,-.17),bark,.69);
      indices.push(k,k+1,k+2,k,k+3,k+1,k,k+2,k+3);
    }
  }
  const spine=[vec(0,-.38,0),vec(0,.31,0)],radii=[1.43*r,1.14*r];
  const limbs=12;
  for(let i=0;i<limbs;i++){
    const f=i/(limbs-1),y=base+(top-base)*f*.89;
    spine.push(vec(r*(.93*Math.sin(f*5.9)+.27*rand()),y,r*(.55*Math.sin(f*9)+.22*rand())));
    radii.push(r*(.96-.8*f));
  }
  stem(spine,radii,near?13:4,bark,true);
  // 金合欢低处分叉、冠顶平展；白桦上挑后垂下短枝；栎、枫和吉贝保留不齐的冠缘。
  for(let i=0;i<limbs;i++){
    const f=i/(limbs-1),p=spine[i+2],angle=i*2.39996+rand()*.31;
    const extent=width*(.82+.17*rand())*(1-(birch?.8*f:.91*f*f));
    const y=top-(top-base)*(1-f)*(thorn?.22:jungle?.48:birch?.73:.67)+tuft*(rand()-.5)*.5;
    const end=out(p,angle,extent*.78,y-p.y);
    const elbow=out(between(p,end,.42),angle+1.26,tuft*(rand()-.3)*.8,(thorn?.53:-.48)*tuft);
    const thick=r*(.43-.29*f);
    stem([p,elbow,end],[thick,thick*.69,thick*.24],near?7:3);
    for(let j=0;j<4;j++){
      const from=between(elbow,end,j*.22+.09);
      const a=angle+(j%2?1:-1)*(1.24-.24*j+.34*rand());
      const reach=tuft*(.85+rand()*.65);
      const tip=out(from,a,reach,y-from.y+tuft*(rand()-.48)*(thorn?.62:1.34));
      const pivot=out(between(from,tip,.48),a+.97,.22*tuft,(birch?.46:-.19)*tuft);
      if(near)stem([from,pivot,tip],[thick*.54,thick*.33,.024*tuft],4,birch?old:bark);
      else stem([from,tip],[.091*tuft,.031*tuft],3);
      const tone=.14+.34*f+.24*rand();
      for(let k=0;k<3;k++){
        const b=a+(k-1)*1.89+rand()*.56;
        const q=out(tip,b,tuft*(.44+.48*rand()),tuft*((k-1)*(birch?.76:.39)+.35*rand()-.16));
        if(near)stem([tip,q],[.033*tuft,.014*tuft],3,old);
        foliage(q,b,tone+.055*k,tip);
      }
    }
    if(near && thorn){
      for(let j=0;j<9;j++){
        const from=between(elbow,end,.08+.096*j);
        const tip=out(from,angle+(j%2?1:-1)*1.55,.34,.16);
        stem([from,tip],[.038,.002],3,col(0xd7c397));
      }
    }
    if(jungle && near && i%3===0){
      const start=between(elbow,end,.72);
      const vine=[start],widths=[.049];
      const green=col(0x346233),length=3.1+pattern()*2.24;
      for(let j=1;j<=7;j++){
        const q=out(start,angle+j,.17,-length*j/7);
        vine.push(q);
        widths.push(.047-.003*j);
        leaf(q,angle+j,.33,-.65,green);
      }
      stem(vine,widths,3,green);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
