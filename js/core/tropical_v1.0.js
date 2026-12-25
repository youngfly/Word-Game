/* 云端漫游 · 海岸椰林、绿洲椰枣和雨林马缨丹。参考 tests/tree 15、16、18。 */
'use strict';

function detailedTropical(kind,level=0) {
  const g=new GeoBuilder(), near=level===0, date=kind==='datePalm';
  const tau=2*Math.PI, sin=Math.sin, cos=Math.cos;
  const move=(p,a,r,h,w=0)=>[p[0]+r*cos(a)-w*sin(a),p[1]+h,p[2]+r*sin(a)+w*cos(a)];
  const shade=(c,f)=>c.clone().multiplyScalar(f);
  const quad=(p,q,r,s,c)=>g.tri(p,q,r,c).tri(p,r,s,c);
  const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);

  // 枝干、花梗和叶脊均用逐段收尖的管面，不在每段之间封口。
  function stem(points,r0,r1,c,n=3) {
    let prev;
    const direction=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();
    for(let i=0;i<points.length;i++){
      const p=points[i], r=r0+(r1-r0)*i/(points.length-1);
      direction.fromArray(points[Math.min(i+1,points.length-1)])
        .sub(v.fromArray(points[Math.max(0,i-1)])).normalize();
      if(!i) u.set(Math.abs(direction.x)<.8?1:0,0,Math.abs(direction.x)<.8?0:1);
      v.crossVectors(direction,u).normalize();
      u.crossVectors(v,direction);
      const row=[];
      for(let k=0;k<n;k++) {
        const a=k*tau/n;
        row.push(new THREE.Vector3().fromArray(p).addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a)).toArray());
      }
      if(i) for(let k=0;k<n;k++){
        const j=(k+1)%n;
        quad(prev[k],prev[j],row[j],row[k],c);
      }
      prev=row;
    }
  }

  // 椰子干向海弯出，梢段又往上长；椰枣干近乎直立，旧叶基沿干交错排列。
  const axis=t=>date?[.09*sin(4*t),8*t,.05*t]:[.83*sin(2.22*t),8*t,.26*t*t];
  function trunk() {
    const rng=mulberry32(1557),n=near?14:8,bands=near?30:8;
    const bark=col(date?0x825937:0x93725b), scar=col(date?0xb5814b:0xbc9a79);
    const radius=t=>(date?.444:.364)-.093*t+.176*Math.exp(-12*t)+.067*t**6;
    let prev;
    for(let j=0;j<=bands;j++){
      const t=j/bands,center=axis(t),r=radius(t),row=[];
      for(let k=0;k<n;k++) row.push(move(center,k*tau/n,r,.021*sin(k*tau*2/n+j*.7)));
      if(j) for(let k=0;k<n;k++){
        const h=(k+1)%n,c=shade(bark,.9+.17*rng());
        if(near&&!date) {
          const p=move(mix(prev[k],row[k],.85),tau*k/n,.019,0);
          const q=move(mix(prev[h],row[h],.85),tau*h/n,.019,0);
          quad(prev[k],p,q,prev[h],c);
          quad(p,row[k],row[h],q,shade(scar,.68+.26*rng()));
        } else quad(prev[k],row[k],row[h],prev[h],c);
      }
      if(near&&date&&j>0){
        for(let k=0;k<9;k++) {
          const a=tau*(k+.5*(j%2))/9, h=.1*rng();
          const p=move(center,a,r+.017,-.41),top=move(center,a,r+.02,.045);
          const left=move(center,a,r-.01,-.18,-.175),right=move(center,a,r-.01,-.18,.175);
          const lip=move(center,a,r+.044+h,-.08-h);
          g.tri(p,left,lip,bark).tri(p,lip,right,shade(bark,.77))
            .tri(left,top,lip,shade(scar,.56+h*3)).tri(right,lip,top,shade(scar,.77));
        }
      }
      prev=row;
    }
    g.ball(.45,...axis(1),bark,1,1.22,1,0);
  }

  function frond(id,reach,drop,width,tint) {
    const rng=mulberry32(565+id*73),a=id*2.399963+.21*rng();
    const tip=drop+.44*rng()-.22, arch=(date?.83:1.31)+.34*rng();
    const length=reach*(.92+.15*rng()),bend=.89*(rng()-.5);
    const base=move(axis(1),a,0,-.11+.19*rng());
    const spine=t=>move(base,a,length*t,tip*t+4*arch*t*(1-t),bend*t*t);
    const leaf=shade(col(tint),.8+.36*rng());
    const spread=t=>width*(.13+.87*Math.pow(Math.max(0,sin(t*Math.PI)),.69));
    if(!near) {
      // 中景保留叶缘裂口和中央折脊。
      for(let j=0;j<5;j++){
        const t=j/5,p=spine(t),q=spine(t+.2),r=spread(t+.09);
        for(const side of [-1,1]){
          const edge=u=>move(spine(u),a,0,-spread(u)*.51,side*spread(u)*.78);
          const l=edge(t),m=edge(t+.2),tip=move(spine(t+.19),a,.32*r,-.69*r,side*r);
          const c=shade(leaf,.81+.28*rng());
          g.tri(p,l,tip,c).tri(p,tip,q,c).tri(q,tip,m,c);
        }
      }
      return;
    }
    const count=date?31:40, n=12;
    const path=Array.from({length:n+1},(_,k)=>spine(k/n));
    stem(path,.102,.012,leaf.clone().lerp(col(0xcbaa53),.45));
    for(let j=0;j<count;j++) for(const side of [-1,1]){
      const t=.11+.875*(j+(side>0?.35:0))/count;
      const k=Math.floor(t*n),root=mix(path[k],path[k+1],t*n-k);
      const r=spread(t)*(.91+.2*rng()), advance=r*(.35+.5*t);
      const fall=(date?.35:.72)+.29*rng(),tilt=(tip+4*arch*(1-2*t))/length;
      // 窄小叶的中脉起拱，叶缘内折，末梢自然悬垂。与主叶脊共用锚点。
      const blade=(f,b=0)=>{
        const run=advance*f+b;
        const y=tilt*run*.67+r*(.22*f-fall*f*f)-.37*Math.abs(b);
        return move(root,a,run,y,side*r*(1.38*f-.38*f*f));
      };
      const span=(date?.52:.68)*length/count*(1-.25*t);
      const mid=blade(.46),end=blade(1),c=shade(leaf,.77+.39*rng());
      for(const hand of [-1,1]) {
        const l=blade(.27,hand*span),m=blade(.72,hand*span*.74);
        const color=hand===1?c:shade(c,.79);
        g.tri(root,l,mid,color).tri(mid,l,m,color).tri(mid,m,end,color);
      }
    }
  }

  function crown() {
    // 从下层老叶到直立新叶。椰枣叶更短硬，椰子叶长而向下弯曲。
    const rings=date?
      [[6,3.1,-2.96,.63,0x887338],[11,4.93,-1.28,.82,0x536436],
       [9,4.27,.73,.8,0x708343],[6,2.27,2.58,.63,0x93a857],
       [4,3.3,1.87,.72,0x849744]]:
      [[3,3.4,-3.04,.76,0x758236],[8,4.8,-1.96,.96,0x347442],
       [8,4.25,-.34,1.04,0x4e9540],[5,2.69,1.45,.89,0x8cba43]];
    let id=0;
    for(const [count,...shape] of rings) for(let j=0;j<count;j++) frond(id++,...shape);
  }

  function fruit() {
    const rng=mulberry32(1712),stalk=col(0xb57826);
    const colors=(date?[0x9f3520,0xb8491e,0xe5861d,0xf1ae2f]:[0x676e2c,0x897431,0x8c9c3a,0x705021]).map(col);
    for(let i=0;i<6;i++) {
      const a=i*tau/6,root=axis(1),p=move(root,a,date?1.21:.63,-.15-rng()*.33);
      const tone=colors[i%4];
      if(!date) {
        g.ball(.32,...p,tone,1,1.23,1,near?1:0);
        if(near) {
          const q=move(p,a,-.11,-.43,.32);
          stem([root,p,q],.071,.026,P.woodD);
          g.ball(.26,...q,colors[(i+2)%4],1,1.24,1,1);
        }
      } else {
        stem([root,move(root,a,.74,.37),p],.083,.04,stalk);
        if(!near) {g.ball(.26,p[0],p[1]-.45,p[2],tone,1,2.2,1,0);continue;}
        // 每穗六束并生果梗，橙黄至枣红的椭圆果实错落着生。
        for(let j=0;j<6;j++){
          const q=move(p,j*tau/6,.27,-.64-.45*rng()),end=move(q,a,.18,0);
          stem([p,end],.019,.009,stalk);
          for(let k=1;k<=7;k++){
            const center=move(mix(p,end,k/7),k*2.4,.045,0);
            const c=tone.clone().lerp(colors[k%4],.38*rng());
            g.ball(.064,...center,c,1,1.59,1,0);
          }
        }
      }
    }
  }

  function lantana() {
    const bark=col(0x795b37),twig=col(0x59743c);
    const greens=[0x296643,0x428443,0x62993d,0x438c52,0x75a64d].map(col);
    const petals=[0xee4c23,0xf38321,0xf47a99,0xffcb38,0xffee84].map(col);
    function leaf(p,a,len,dy,c) {
      const point=(u,w=0)=>move(p,a,len*u,dy*u+len*.63*u*(1-u)-Math.abs(w)*.46,w);
      const tip=point(1),mid=point(.46);
      for(let k of [-1,1]){
        const tone=k<0?shade(c,.81):c;
        const l=point(.24,len*.29*k),r=point(.68,len*.24*k);
        g.tri(p,l,mid,tone).tri(mid,l,r,tone).tri(mid,r,tip,tone);
      }
    }
    function flower(p,a,pink) {
      // 马缨丹花序中央淡黄，外圈较成熟的小花呈橙红或粉色。
      const point=(u,v,y)=>move(p,a,.78*u+.62*y,.78*y-.62*u,v);
      const top=point(0,0,.16),rim=pink?petals[2]:petals[0];
      for(let j=0;j<12;j++) {
        const t=j*tau/12,anchor=b=>point(.175*cos(b),.175*sin(b),.071);
        g.tri(top,anchor(t),anchor(t+tau/12),j%3?rim:petals[1]);
      }
      if(!near) return;
      for(let j=0;j<17;j++){
        const r=.16*Math.sqrt(j/16),x=r*cos(2.4*j),y=r*sin(2.4*j);
        const z=.17-r*r*3.2,heart=point(x,y,z),color=j<6?petals[3]:j<10?petals[pink?4:1]:rim;
        const edge=t=>point(x+.052*cos(t),y+.052*sin(t),z+.025+.009*cos(4*t));
        for(let k=0;k<8;k++){
          const u=edge(k*tau/8),v=edge((k+1)*tau/8);
          g.tri(heart,u,v,color).tri(p,v,u,shade(color,.83));
        }
      }
    }
    for(let i=0;i<14;i++) {
      const rng=mulberry32(4221+i*717),a=i*2.39996;
      const r=.27+1.68*Math.sqrt((i+.4)/14),h=2.58-r*r*.37+.31*rng();
      const root=[0,-.09,0],base=move(root,a,r*.39,h*.26),fork=move(root,a,r*.77,h*.66);
      stem([root,base,fork],.073,.037,bark);
      for(let j=-1;j<=1;j++){
        const end=move(root,a,r+.23*rng(),h+.22*rng(),j*(.39+.24*rng()));
        const dir=a+j*.77,shoulder=move(end,dir,-.06,-.35);
        if(near) stem([fork,shoulder,end],.036,.016,twig);
        else if(!j) stem([fork,end],.052,.021,twig);
        const color=greens[(i+j+2)%greens.length];
        if(near) {
          // 对生叶逐节旋转，较低的老叶向下展开。
          for(let k=0;k<7;k++){
            const t=k/7,p=t<.62?mix(fork,shoulder,t/.62):mix(shoulder,end,(t-.62)/.38);
            for(let side=0;side<2;side++)
              leaf(p,dir+k*1.58+side*Math.PI,.79-.32*t+.09*rng(),.42*t-.33+.14*rng(),shade(color,.62+.51*t));
          }
        } else {
          for(let k=0;k<4;k++) {
            const b=dir+k*tau/4,tip=move(end,b,.8,-.54);
            g.tri(end,move(shoulder,b,.16,-.47,.43),tip,color)
              .tri(end,tip,move(shoulder,b,.16,-.47,-.43),color);
          }
        }
        flower(end,dir,(i+j)%4===0);
      }
    }
  }
  if(kind==='bush') lantana();
  else {trunk();crown();fruit();}
  return g.geometry();
}
