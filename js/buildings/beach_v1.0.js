/* 云端漫游 v1.0 · 沙滩、贝壳与海滨设施 */
'use strict';

// ---------- 沙滩 ----------
function beachShells(b,world,occupied) {
  const rng=mulberry32(70731), tau=2*Math.PI;
  const shells=[0xffb18d,0xf5dac1,0xe99787,0xe6b4b8,0xffedcb].map(col);
  const rocks=[0x908781,0xc39872,0xa9aca5,0x717979].map(col);
  const ivory=col(0xfff1d6), coral=col(0xe86539), amber=col(0xffae4b);
  const pick=list=>list[Math.floor(rng()*list.length)];
  function fan(g) {
    const c=pick(shells), rim=c.clone().lerp(ivory,.64);
    let prev;
    for(let j=0;j<=20;j++) {
      const a=(j-10)*.115, rib=j%2, ca=Math.cos(a), sa=Math.sin(a);
      const point=(r,y)=>[r*sa,y,r*ca-.22];
      const row=[point(.11,.036),point(.37,.11+rib*.033),point(.54+rib*.02,.056),point(.61+rib*.02,-.015)];
      if(j===0 || j===20) for(let k=0;k<3;k++) g.tri([0,-.01,-.22],row[k],row[k+1],c);
      if(prev) {
        g.tri([0,0,-.22],prev[0],row[0],rim);
        for(let k=0;k<3;k++) panel(g,prev[k],prev[k+1],row[k+1],row[k],k===2?rim:c);
      }
      prev=row;
    }
    g.ball(.105,0,.014,-.2,c,1.8,.47,.75,0);
  }
  function spiral(g) {
    const c=pick(shells);
    g.ball(.32,0,.018,0,c,1,.73,.88,1);
    const line=[];
    for(let i=0;i<=28;i++) {
      const t=i/28, a=t*tau*2.1, r=.305*(1-t);
      line.push(new THREE.Vector3(r*Math.cos(a),.086+.18*Math.sqrt(t),r*.88*Math.sin(a)));
    }
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),28,.032,4,false),ivory);
    g.ball(.14,.24,.068,-.06,ivory,1,.85,1.34,1);
    g.ball(.105,.26,.079,-.13,col(0x995a44),1,.91,1,0);
  }
  function star(g) {
    const c=rng()<.65?coral:amber;
    const p=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
    for(let i=0;i<5;i++) {
      const a=i*tau/5, l=.46+.1*rng();
      const left=p(a-tau/10,.18,.005), right=p(a+tau/10,.18,.005);
      const mid=p(a,.26,.091), tip=p(a+.06,l,.008), center=[0,.14,0];
      for(const edge of [left,right]) g.tri(edge,center,mid,c).tri(edge,mid,tip,c);
      g.ball(.028,...mid,ivory,1,1,1,0);
    }
  }
  // 从海面向陆地找潮线，再往沙滩内侧散布小簇。细节网格不参与碰撞。
  const points=[];
  for(let i=0;i<130;i++) {
    const u=rng()*296-148;
    let v=218;
    while(v>0 && getHeight(...world(u,v))<.65) v-=3;
    v-=rng()<.62?rng()*32:rng()*v;
    const count=2+Math.floor(rng()*5);
    for(let j=0;j<count;j++) {
      const a=rng()*tau, r=rng()*3.5;
      const lx=u+Math.cos(a)*r,lz=v+Math.sin(a)*r;
      if(lz<0 || (lz>127 && Math.abs(lx-30)<5)) continue;
      if(occupied.some(([x,z,,clearance])=>Math.hypot(x-lx,z-lz)<clearance)) continue;
      if(points.some(([x,z])=>(x-lx)**2+(z-lz)**2<1.1)) continue;
      const [x,z]=world(lx,lz), y=getHeight(x,z);
      if(y<waterLevelAt(x,z)+.45 || y>3.2 || getSlope(x,z)>.23) continue;
      points.push([lx,lz]);
      const g=b.at(x,y,z,rng()*tau,.57+rng()*.57).detail(), start=g.p.length;
      const kind=rng();
      if(kind<.43) fan(g);
      else if(kind<.61) spiral(g);
      else if(kind<.76) star(g);
      else g.ball(.16,0,.012,0,pick(rocks),1.52,.64,1,0);
      // 贴合潮间带的斜坡，避免壳边悬空或埋入沙地。
      for(let k=start;k<g.p.length;k+=3) g.p[k+1]+=getHeight(g.p[k],g.p[k+2])-y;
    }
  }
}

function buildBeach(b, s) {
  const rng = mulberry32(707);
  const occupied=[];
  const sin = Math.sin(s.ang), cos = Math.cos(s.ang);
  const W = (lx, lz) => [s.x + lx * cos + lz * sin, s.z - lx * sin + lz * cos];   // 局部坐标 → 世界坐标（局部 +Z 朝海）
  for (let i = 0; i < 18; i++) {                                    // 遮阳伞与躺椅
    const lx = (rng() * 2 - 1) * 115, lz = 10 + rng() * 120;
    if (Math.hypot(lx, lz) > 135) continue;
    const [x, z] = W(lx, lz), y = getHeight(x, z);
    if (y < 1.0) continue;
    occupied.push([lx,lz,8,4]);
    b.at(x, y, z, rng() * 6.283);
    b.cyl(0.13, 0.13, 3.6, 0, 0, 0, P.white, 6);
    b.cone(2.8, 1.2, 0, 3.3, 0, BRIGHT[i % BRIGHT.length], 8);
    b.box(1.2, 0.35, 3, 2.2, 0.1, 0, P.wallWhite);
  }
  for (let i = 0; i < 6; i++) {                                     // 彩色小屋
    const [x, z] = W(-100 + i * 40, -70 + (i % 2) * 14);
    occupied.push([-100+i*40,-70+(i%2)*14,12,6]);
    house(b, x, z, 8, 7, 5, 3.6, BRIGHT[(i * 2 + 1) % BRIGHT.length], P.wallWhite, s.ang + (rng() - 0.5) * 0.3);
  }
  // 小屋背后与两侧沙地形成椰林，保留中央看海视野和上栈桥的通路。
  let planted=0;
  for(let i=0;i<800 && planted<68;i++) {
    const lx=(rng()*2-1)*134, lz=rng()*228-124;
    if(Math.hypot(lx,lz)>138 || Math.abs(lx)<12 || (lz>0 && Math.abs(lx)<45)) continue;
    if(occupied.some(([u,v,r])=>(lx-u)**2+(lz-v)**2<r*r)) continue;
    const [x,z]=W(lx,lz), h=getHeight(x,z);
    if(h<waterLevelAt(x,z)+1.1 || getSlope(x,z)>.26 || nearRoad(x,z,12)) continue;
    palmTree(b,x,h-.3,z,rng()*Math.PI*2,6.8+rng()*4.7);
    occupied.push([lx,lz,10,1.4]);
    planted++;
  }
  beachShells(b,W,occupied);
  b.at(s.x, 0, s.z, s.ang);                                         // 伸向海里的栈桥
  b.deck(7,124,30,2.8,198);
  b.box(7, 0.6, 124, 30, 2.2, 198, P.wood);
  for (let k = 0; k < 9; k++) for (const sx of [-3, 3]) b.pile(.45,30+sx,3,144+k*14,P.woodD);
}
