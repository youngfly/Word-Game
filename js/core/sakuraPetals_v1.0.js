/* 樱枝花序。按线性色在内存中绘制，白樱与粉樱共用，色调由实例和枝梢决定。 */
'use strict';

let sakuraSprayMap;
function sakuraPetalTexture() {
  if(sakuraSprayMap) return sakuraSprayMap;
  const size=512, pixels=new Uint8ClampedArray(size*size*4);
  const rng=mulberry32(20643), tau=2*Math.PI, flowers=[];
  // UV 原点在下方，枝条从花序底部向外生长。
  function paint(x,y,r,g,b) {
    if(x<0 || x>=size || y<0 || y>=size) return;
    const i=(y*size+x)*4;
    pixels[i]=r; pixels[i+1]=g; pixels[i+2]=b; pixels[i+3]=255;
  }
  function stroke(x,y,u,v,r,c) {
    const n=Math.ceil(Math.hypot(u-x,v-y))+1;
    for(let k=0;k<=n;k++) {
      const px=x+(u-x)*k/n,py=y+(v-y)*k/n;
      for(let j=Math.ceil(py-r);j<=py+r;j++) for(let i=Math.ceil(px-r);i<=px+r;i++)
        if((i-px)**2+(j-py)**2<=r*r) paint(i,j,c[0],c[1],c[2]);
    }
  }
  // 每朵花有独立的开合度、倾角和花心。瓣尖略凹，花脉由花托向外扩散。
  function bloom({x,y,r,angle,tilt,light,bud}) {
    const c=Math.cos(angle),s=Math.sin(angle),phase=rng()*tau;
    const radii=Array.from({length:5},()=>.89+.11*rng());
    for(let j=Math.ceil(y-r);j<=y+r;j++) for(let i=Math.ceil(x-r);i<=x+r;i++){
      const u=((i-x)*c+(j-y)*s)/r,v=((j-y)*c-(i-x)*s)/(r*tilt);
      const d2=u*u+v*v;
      if(d2>1) continue;
      if(bud) {
        const k=.5+.5*Math.sqrt(1-d2)+.18*v;
        paint(i,j,221*k,66*k+44*v,103*k+49*v);
        continue;
      }
      const d=Math.sqrt(d2),turn=(Math.atan2(v,u)+phase+tau)*5/tau;
      const sector=Math.floor(turn),t=2*(turn-sector)-1;
      const rim=radii[sector%5]*(1-.34*t**4-.118*Math.max(0,1-Math.abs(t)*4));
      if(d>rim) continue;
      const vein=.028*Math.cos(13*t+u)*(1-d);
      const k=light*(.98+.07*v-.13*t*t+vein+.05*Math.cos(sector*2.4));
      const blush=Math.min(1,1.3*(1-d)**3+.06);
      paint(i,j,255*k,(253-187*blush)*k,(250-142*blush)*k);
    }
    if(bud) return;
    const count=8+Math.floor(5*rng());
    for(let k=0;k<count;k++){
      const a=tau*k/count,scale=r*(.18+.19*rng());
      const u=scale*Math.cos(a),v=scale*tilt*Math.sin(a);
      const px=x+u*c-v*s,py=y+u*s+v*c;
      stroke(x,y,px,py,.58,[248,197,165]);
      stroke(px,py,px,py,1.2,[255,161,43]);
    }
  }

  // 主梢两侧伸出长短不齐的小枝，同一点的花梗呈伞状展开。
  const twig=[43,19,14],stalk=[100,39,34];
  let x=253,y=15;
  for(let row=0;row<6;row++){
    const ax=x+rng()*35-15,ay=90+row*64;
    stroke(x,y,ax,ay,3.6-row*.46,twig);
    x=ax;y=ay;
    for(const side of [-1,1]){
      let px=x,py=y;
      const count=[2,3,3,3,2,1][row];
      for(let j=0;j<count;j++){
        const bx=x+side*(32+53*j+rng()*24),by=y+48*rng()+10*j;
        stroke(px,py,bx,by,2.05-j*.41,twig);
        px=bx;py=by;
        const angle=rng()*tau,shade=.76+.26*rng();
        for(let k=0;k<8;k++){
          const a=k*2.4+angle,d=10+Math.sqrt(k)*14;
          const fx=bx+Math.cos(a)*d,fy=by+Math.sin(a)*d+11;
          const bud=rng()<.16;
          stroke(bx,by,fx,fy,1.04,stalk);
          flowers.push({x:fx,y:fy,r:bud?7+4*rng():16+11*rng(),angle:a,
            tilt:bud?.59:.57+.43*rng(),light:shade*(.93+.14*rng()),bud});
        }
      }
    }
  }
  // 亮花压住背光花。透明区向外延展两像素花色，避免线性过滤时出现黑边。
  flowers.sort((a,b)=>a.light-b.light).forEach(bloom);
  // 外缘让完整的小花自然收尾，避免花纹在花序的轮廓处被直线截断。
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const r=Math.hypot(i-256,j-256);
    pixels[(j*size+i)*4+3]*=1-smoothstep(180,226,r);
  }
  // 左下角留出一朵正面花，供近景卷起的单花表面采样。
  for(let j=0;j<80;j++) pixels.fill(0,j*size*4,(j*size+80)*4);
  bloom({x:40,y:40,r:34,angle:0,tilt:1,light:1,bud:false});
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]) continue;
    let source=i;
    for(let d=1;d<=2 && source===i;d++){
      const dx=4*d,dy=4*size*d;
      if(pixels[i+dx+3]) source=i+dx;
      else if(pixels[i-dx+3]) source=i-dx;
      else if(pixels[i+dy+3]) source=i+dy;
      else if(pixels[i-dy+3]) source=i-dy;
    }
    pixels[i]=source===i?189:pixels[source];
    pixels[i+1]=source===i?150:pixels[source+1];
    pixels[i+2]=source===i?161:pixels[source+2];
  }
  const tex=new THREE.DataTexture(new Uint8Array(pixels.buffer),size,size,THREE.RGBAFormat);
  tex.generateMipmaps=true;
  tex.anisotropy=4;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  sakuraSprayMap=tex;
  return tex;
}
