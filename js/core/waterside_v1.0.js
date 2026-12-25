/* 河畔垂柳、庭园矮柳与毛竹 */
'use strict';

// 沿一条折线铺连续变径枝干。截面朝向沿枝传递，弯折处共用同一圈顶点。
function stemTube(g,points,radii,tint,n){
  let axis=new THREE.Vector3(1,0,0), ring;
  const path=points.map(p=>new THREE.Vector3(...p));
  for(let i=0;i<path.length;i++){
    const dir=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
    if(Math.abs(dir.dot(axis))>.99) axis.set(0,0,1);
    const side=new THREE.Vector3().crossVectors(dir,axis).normalize();
    axis.crossVectors(side,dir).normalize();
    const next=Array.from({length:n},(_,k)=>{
      const a=k*2*Math.PI/n,r=radii[i]*(1+.046*Math.cos(5*a));
      return path[i].clone().addScaledVector(axis,Math.cos(a)*r).addScaledVector(side,Math.sin(a)*r).toArray();
    });
    if(ring) for(let k=0;k<n;k++){
      const j=(k+1)%n;
      panel(g,ring[k],ring[j],next[j],next[k],tint.clone().multiplyScalar(.85+.17*Math.sin(k*14.7)));
    }
    ring=next;
  }
}

function detailedWillow(garden,level){
  const g=new GeoBuilder(), rand=mulberry32(garden?5323:73421), fine=level===0;
  const bark=col(garden?0x60503a:0x534338), greens=(garden?
    [0x527238,0x709540,0x90ac51,0xa7bc64,0xb2c471]:
    [0x304c35,0x436440,0x54794d,0x638958,0x789756]).map(col);
  const fork=garden?1.94:3.03, root=[-.31,fork,0];
  stemTube(g,[[0,-.45,0],[.07,.55,.08],[-.15,fork*.65,.12],root],[.84,.56,.46,.4],bark,fine?15:7);
  if(fine) for(let k=0;k<10;k++){
    const a=k*2.4,pt=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
    stemTube(g,[pt(.24,1.41),pt(.55,.24),pt(1.18+.32*Math.sin(k),-.15)],[.21,.26,.035],bark,6);
  }
  // 同一簇的长枝先斜伸成拱，再按自身长度下垂，内外枝互相穿插。
  for(let j=0;j<16;j++){
    const a=j*2.4+.24*rand(), f=j/16;
    const r=(garden?4.15:3.42)*(1-.68*f)+rand()*.43, h=(garden?4.65:5.32)+f*3.1+rand()*.76;
    const at=(angle,d,y)=>[Math.cos(angle)*d,y,Math.sin(angle)*d];
    const end=at(a,r,h);
    stemTube(g,[root,at(a+.3,r*.33,fork+(h-fork)*.45),at(a-.13,r*.67,h-.59),end],
      [.24-.09*f,.15,.082,.031],bark,fine?6:3);
    for(let k=0;k<14;k++){
      const t=a+(k-6.5)*.093,reach=.42+rand()*1.22,drift=rand()-.5;
      const hang=Math.min(h-.65,(garden?1.32:2.17)+rand()*3.3), arch=.28+.79*rand();
      const color=greens[(j+k)%4],lit=greens[1+(j+k)%4];
      const shoot=u=>{
        const bend=1-Math.pow(1-u,4), ang=t+drift*.27*u;
        return [end[0]+reach*Math.cos(ang)*bend+drift*u,
          h+arch*Math.sin(Math.PI*Math.min(1,u*1.65))-hang*u*u,
          end[2]+reach*Math.sin(ang)*bend+.1*Math.sin(7*u)*u];
      };
      if(!fine && k%3!==0) continue;
      const count=fine?10:4;
      let prev=end;
      for(let b=1;b<=count;b++){
        const u=b/count,p=shoot(u),w=fine?.036:.35*(1.18-u*.7);
        const offset=v=>[v[0]-Math.sin(t)*w,v[1],v[2]+Math.cos(t)*w];
        panel(g,prev,offset(prev),offset(p),p,color);
        prev=p;
      }
      if(!fine) continue;
      for(let b=0;b<26;b++){
        const u=b/26,p=shoot(u),s=b%2?1:-1, angle=t+s*(1.22+.46*Math.sin(b+k));
        const len=.33+.19*Math.cos(b*8.6+k)*.56+.08*(1-u), dx=Math.cos(angle),dz=Math.sin(angle);
        const tip=[p[0]+len*dx,p[1]-.24-u*.21,p[2]+len*dz];
        const edge=l=>[p[0]+.4*len*dx-l*dz,p[1]-.045-u*.105,p[2]+.4*len*dz+l*dx];
        panel(g,p,edge(.076),tip,edge(-.076),b%3?color:lit);
      }
    }
  }
  return g.geometry();
}

function detailedBamboo(level){
  const g=new GeoBuilder(),flex=[],fine=level===0;
  const leaves=[0x316335,0x497b3e,0x699344,0x87a749,0x93b061].map(col);
  const cane=col(0x507337),shadow=col(0x364d28),rim=col(0x9ea768);
  const trunk=y=>[.0029*y*y,y,-.0014*y*y], radius=y=>.171-.013*y;
  for(let j=0;j<15;j++){
    const y=j*.71,r=radius(y);
    if(fine){
      stemTube(g,[trunk(y),trunk(y+.048),trunk(y+.39),trunk(y+.71)],[r,r*.99,r*.91,radius(y+.71)],cane,10);
      stemTube(g,[trunk(y-.018),trunk(y+.012),trunk(y+.038)],[r,r+.02,r+.012],shadow,10);
      stemTube(g,[trunk(y+.038),trunk(y+.063)],[r+.012,r],rim,10);
    }else stemTube(g,[trunk(y),trunk(y+.71)],[r,radius(y+.71)],cane,5);
    if(j<5) continue;
    const a=j*2.4, span=1.08+Math.sin((j-5)*.35)*.99;
    const point=(u,w)=>[trunk(y)[0]+span*u*Math.cos(a)-w*Math.sin(a),
      y+u*(1.98-1.54*u),trunk(y)[2]+span*u*Math.sin(a)+w*Math.cos(a)];
    stemTube(g,[point(0,0),point(.44,0),point(.74,0),point(1,0)],[.043,.028,.018,.007],cane,4);
    for(let i=0;i<9;i++){
      const side=i%2?1:-1, f=.2+i*.09, branch=point(f,0);
      const end=point(f+.19,side*(.72-.32*f));
      if(fine) stemTube(g,[branch,end],[.017,.006],cane,3);
      const n=fine?8:2;
      for(let k=0;k<n;k++){
        const u=fine?.125*(k+1):0,base=branch.map((v,t)=>lerp(v,end[t],u));
        const t=a+side*(.81+.56*(k%2?1:-1)+.39*u),dx=Math.cos(t),dz=Math.sin(t);
        const len=(fine?.54:.85)+.12*Math.sin(k+j*7+i)+.22*f;
        const pt=(v,w,rise)=>[base[0]+dx*len*v-dz*w,base[1]+rise-(.24+.27*f)*v*v,base[2]+dz*len*v+dx*w];
        const tip=pt(1,0,0),weight=fine?.067:.143,phase=i*1.72+k*.32+j;
        while(flex.length<g.p.length/3*2) flex.push(0,0);
        const shade=(j+i+k)%4;
        if(fine){
          const ridge=pt(.43,0,.124);
          for(const sign of [-1,1]){
            panel(g,base,pt(.45,sign*weight,.087),tip,ridge,leaves[shade+(sign>0?1:0)]);
            for(const v of [0,.42,1,0,1,.42]) flex.push(v,phase);
          }
        }else{
          panel(g,base,pt(.45,weight,.1),tip,pt(.45,-weight,.1),leaves[shade]);
          for(const v of [0,.42,1,0,1,.42]) flex.push(v,phase);
        }
      }
    }
  }
  const geometry=g.geometry();
  geometry.setAttribute('leafFlex',new THREE.Float32BufferAttribute(flex,2));
  return geometry;
}
