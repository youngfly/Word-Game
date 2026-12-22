/* 卡纳克外墙与卢克索内壁。原创彩绘共用砂岩底、凿刻线和边饰。符号组合为装饰，不是铭文转录。 */
'use strict';

function templePainting(theme,luxor) {
  const canvas=document.createElement('canvas');
  canvas.width=1536; canvas.height=1024;
  const g=canvas.getContext('2d'), rng=mulberry32((luxor?4280:1092)+theme);
  const ink='#573c2a', sand='#d8ad76', cream='#f3d9a3', gold='#d79a39';
  const blue=luxor?'#163e81':'#274d61', green=luxor?'#087e80':'#35776b';
  const red=luxor?'#bb3924':'#a94b30', skin='#af603d';
  const colors=[green,red,gold,blue,cream];
  g.scale(canvas.width/900,canvas.height/600);
  g.lineJoin='round'; g.lineCap='round';
  function local(x,y,sx,sy,draw) {
    g.save();g.translate(x,y);g.scale(sx,sy);draw();g.restore();
  }
  function paint(fill,line,width) {
    if(fill) {g.fillStyle=fill; g.fill();}
    if(line) {g.strokeStyle=line;g.lineWidth=width;g.stroke();}
  }
  function shape(fill,points,line=ink,width=2) {
    g.beginPath();g.moveTo(...points[0]);
    for(let j=1;j<points.length;j++) {
      const p=points[j];
      if(p.length===2) g.lineTo(...p); else g.quadraticCurveTo(...p);
    }
    if(fill) g.closePath();
    paint(fill,line,width);
  }
  const stroke=(color,width,...points)=>shape(null,points,color,width);
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function oval(x,y,rx,ry,c,line=ink,width=2) {
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);paint(c,line,width);
  }
  function disk(x,y,r) {
    oval(x,y,r,r,gold);
    oval(x,y,r*.81,r*.81,red);
    oval(x,y,r*.57,r*.57,'#b55230',null);
  }
  function lotus(x,y,s) {
    local(x,y,s,s,()=>{
      for(const sign of [-1,1]) {
        shape(green,[[0,0],[sign*17,-6,sign*30,-32],[sign*6,-28,0,-8]]);
        shape(blue,[[0,-2],[sign*12,-10,sign*17,-41],[sign*3,-30,0,-9]]);
      }
      shape(cream,[[0,-2],[-16,-22,0,-48],[16,-22,0,-2]]);
      stroke(gold,4,[-7,-1],[7,-1]);
    });
  }
  function sunWings(x,y,k) {
    local(x,y,k,k,()=>{
      for(const sign of [-1,1]) local(0,0,sign,1,()=>{
        shape(blue,[[9,3],[50,-33,105,-22],[180,-15,228,-33],[210,5,132,9],[62,13,22,25]]);
        for(let i=0;i<18;i++) {
          const u=i/18,l=23+u*192,h=4-16*u*u;
          shape(i%3===1?green:blue,[[l,h],[l+10,h-2],[l+22,h+18-9*u],[l+17,h+23-10*u]],gold,1.3);
        }
        stroke(gold,4,[16,1],[44,-26,110,-17],[169,-11,221,-28]);
        stroke(cream,2,[21,4],[79,-11,128,-8],[182,-8,218,-20]);
      });
      disk(0,0,26);
    });
  }
  // 锚形生命符、纸莎草、波纹、眼纹和柱形图案。
  function glyph(id,x,y,k) {
    local(x,y,k,k,()=>{
      switch(id%7) {
        case 0:
          oval(0,-8,6.5,9,gold);
          oval(0,-8,3,5.2,sand,null);
          stroke(ink,4,[-10,2],[10,2]);stroke(ink,4,[0,1],[0,16]);break;
        case 1:
          for(const h of [-7,0,7]) stroke(blue,3,[-16,h],[-10,h-4],[-4,h],[2,h-4],[8,h],[14,h-4]);break;
        case 2:
          shape(cream,[[-16,0],[-4,-13,14,0],[2,9,-16,0]]);
          oval(0,0,4,4,ink,null);
          stroke(ink,2.4,[-18,-6],[-4,-18,15,-5],[21,-5]);
          stroke(ink,2,[-6,4],[-9,15]);stroke(ink,2,[0,5],[13,20,14,9]);break;
        case 3: disk(0,0,11);break;
        case 4:
          stroke(green,5,[0,15],[0,-4]);lotus(0,-1,.39);break;
        case 5:
          shape(blue,[[-4,14],[-3,-7],[3,-7],[4,14]]);
          for(const h of [-13,-8,-3,2]) box(-10,h,20,3,ink);break;
        default:
          shape(green,[[-15,-5],[16,-5],[8,14,-9,10]]);
          stroke(ink,3,[-16,-9],[16,-9]);
      }
    });
  }
  function inscriptions(x,y,rows,seed,royal) {
    if(royal) {
      g.beginPath();g.roundRect(x-24,y-23,48,rows*39+7,24);paint(cream,ink,3);
      stroke(ink,5,[x-23,y+rows*39-14],[x+23,y+rows*39-14]);
    }
    for(let i=0;i<rows;i++) glyph(seed+i*3,x,y+39*i,1);
  }
  function collar(x,y) {
    for(let i=0;i<5;i++) {
      const r=53-i*7;
      shape([blue,gold,green,cream,blue][i],[[x-r,y],[x,y+1.61*r,x+r,y]],ink,1.5);
    }
    for(let i=-4;i<=4;i++) stroke(gold,1.7,[x+i*5,y+18-i*i*.68],[x+i*9,y+40-i*i*1.23]);
  }
  // 人物面向右方，头饰、项圈、褶裙和脚部均沿同一局部坐标绘制。
  function figure(x,y,k,dir,falcon) {
    local(x,y,k*dir,k,()=>{
      for(const sign of [-1,1]) {
        const u=sign*48;
        shape(sign<0?'#914b36':skin,[[sign*11,181],[u-13,296],[u-13,316],[u+32,316],
          [u+31,309],[u+6,301],[u*.76+10,248],[sign*32,188]]);
        stroke(ink,3,[u-14,317],[u+33,317]);
        stroke(gold,4,[u-10,293],[u+6,293]);
      }
      shape(skin,[[-44,68],[-71,67,-81,130],[-69,194],[-58,195],[-60,137],[-34,104]]);
      stroke(gold,6,[-72,176],[-59,175]);
      shape(skin,[[-15,38],[-15,60],[-63,68,-45,105],[-23,143],[-29,165],[32,165],
        [26,133],[45,85],[32,69,14,63],[14,38]]);
      shape(cream,[[-30,151],[30,151],[68,216],[-43,211]]);
      for(let j=0;j<=11;j++) stroke(j%3?gold:ink,1.45,[-27+j*5,158],[-40+j*9,210+j*.36]);
      shape(gold,[[-32,147],[34,147],[36,157],[-33,157]]);
      shape(blue,[[-2,155],[15,155],[27,221],[-7,220]]);
      for(let j=0;j<8;j++) stroke(gold,2,[-2-j*.36,161+j*7.5],[14+j*1.36,161+j*7.5]);
      shape(skin,[[29,70],[53,80,63,113],[99,83],[108,86],[68,136,57,134],[27,106]]);
      shape(skin,[[97,86],[99,71],[104,70],[105,79],[122,76],[124,81],[107,89]]);
      stroke(gold,6,[88,89],[99,99]);
      collar(0,66);
      if(falcon) {
        shape(blue,[[-32,6],[10,-20,36,10],[24,38],[35,60],[0,71,-31,51]]);
        shape(cream,[[-4,11],[32,3,42,21],[32,20],[17,46],[-6,32]]);
        shape(gold,[[32,14],[53,18,43,37],[40,24,27,24]]);
        stroke(blue,5,[12,19],[4,37],[19,30]);
        disk(1,-20,28);
      } else {
        shape(skin,[[-22,5],[31,4],[30,23],[38,31],[30,33],[29,49],[21,55,2,48],[-17,36]]);
        shape(blue,[[31,11],[-4,11],[-14,35],[0,62],[-38,57],[-27,30],[-36,4],[-28,-26,15,-19],[34,-15,31,11]]);
        for(let j=0;j<5;j++) stroke(gold,3,[-32+j*2,5+j*8],[-5-j*2,6+j*8]);
        stroke(gold,5,[-33,5],[31,5]);
        shape(gold,[[23,5],[17,-16,27,-19],[35,-15,29,5]]);
        stroke(ink,1.7,[28,40],[19,40]);
        shape(blue,[[24,52],[30,49],[38,71],[33,73]]);
      }
      shape(cream,[[3,20],[13,11,23,18],[17,25,3,20]],ink,1.5);
      oval(14,19,3.5,3.5,ink,null);
      stroke(ink,2,[-7,16],[12,10,23,13]);
      stroke(ink,4,[110,59],[108,312]);
      stroke(gold,2,[111,60],[109,312]);
      shape(gold,[[103,61],[98,47],[120,53],[114,63]]);
      glyph(0,-62,214,1.16);
    });
  }
  function barque() {
    for(let j=0;j<3;j++) for(let i=0;i<12;i++) glyph(1,217+i*42,444+j*20,1.15);
    shape(gold,[[190,305],[262,387,450,365],[638,387,710,305],[641,447,450,428],[259,447,190,305]]);
    stroke(blue,8,[216,343],[282,405,450,393],[618,405,684,343]);
    for(const x of [193,707]) {lotus(x,307,1.3);glyph(2,x,342,.68);}
    box(371,205,158,160,blue);
    for(const x of [376,516]) {
      box(x,203,9,162,gold);
      lotus(x+4,218,.72);
    }
    shape(red,[[362,201],[538,201],[556,173],[344,173]]);
    for(let i=0;i<21;i++) box(358+i*9,178,4,18,gold);
    disk(450,263,40);
    sunWings(450,322,.27);
    for(const sign of [-1,1]) {
      const x=450+sign*157;
      inscriptions(x,202,3,theme+sign+2,true);
      for(let i=-1;i<=1;i++) {
        stroke(ink,4,[x+18*i,367],[x+21*i,321]);
        lotus(x+21*i,321,.63);
      }
    }
  }
  function luxorScene(){
    // 星带下的仪仗队、尼罗河圣舟和莲花献礼。
    box(115,49,670,56,blue);
    for(let i=0;i<21;i++){
      const x=130+i*32;
      for(let j=0;j<5;j++){
        const a=j*2*Math.PI/5;
        stroke(gold,3,[x,76],[x+11*Math.sin(a),76-11*Math.cos(a)]);
      }
    }
    if(theme===0){
      for(let j=0;j<3;j++){
        const x=212+j*191;
        inscriptions(x,141,1,j+2,false);
        figure(x,195,.94,1,j===2);
        lotus(x+103,233,.72);
      }
      box(131,495,635,5,red);
    }else if(theme===1){
      sunWings(450,140,.82);
      barque();
      for(const sign of [-1,1]){
        const x=450+sign*287;
        for(let i=0;i<4;i++){
          const u=x+(i-1.5)*20,y=349+(i%2)*37;
          stroke(green,5,[x,480],[x,y+50,u,y]);
          lotus(u,y,.76);
        }
      }
    }else{
      figure(251,190,.96,1,false);
      figure(649,190,.96,-1,true);
      sunWings(450,158,.64);
      disk(450,242,43);
      for(let i=-3;i<=3;i++){
        stroke(gold,3,[450+i*9,291],[450+i*16,327]);
        stroke(green,4,[450,428],[450,385,450+i*22,373]);
        lotus(450+i*22,373,.75);
      }
      shape(blue,[[409,405],[491,405],[470,444],[486,490],[414,490],[430,444]]);
      for(const y of [410,437,480]) box(423,y,54,5,gold);
      for(const x of [145,755]) inscriptions(x,160,8,4,false);
    }
  }
  box(0,0,900,600,sand);
  // 不规则色块和颗粒为石灰砂岩打底。
  for(let i=0;i<750;i++) {
    g.globalAlpha=.034;
    oval(rng()*900,rng()*600,10+rng()*56,2+rng()*23,i%2?cream:ink,null);
  }
  g.globalAlpha=.87;
  for(const sign of [-1,1]) local(sign>0?0:900,0,sign,1,()=>{
    for(const x of [16,27,99,112]) box(x,48,3,487,ink);
    inscriptions(64,85,5,theme+(sign>0?0:1),true);
    inscriptions(64,297,6,theme+2+(sign>0?0:1),false);
    if(!luxor && theme!==1) {
      inscriptions(151,133,9,theme+1,false);
      for(const x of [128,175]) box(x,110,2,366,ink);
    }
  });
  if(!luxor) sunWings(450,90,1.27);
  if(luxor) luxorScene();
  else if(theme===1) barque();
  else {
    figure(282,178,1,1,theme===2);
    figure(618,178,1,-1,theme===0);
    if(theme===2) {
      disk(450,213,49);
      for(let i=-4;i<=4;i++) {
        const start=[450+i*7.5,263-Math.abs(i)*2.5],end=[450+i*14,310];
        stroke(ink,4,start,end);
        stroke(gold,2,start,end);
        oval(...end,3,3,gold);
      }
    } else {
      inscriptions(415,168,3,2,true);
      inscriptions(485,168,3,1,true);
    }
    shape(blue,[[423,373],[477,373],[463,403],[478,488],[422,488],[437,403]]);
    for(const y of [384,401,473]) box(430,y,40,5,gold);
    shape(gold,[[397,358],[503,358],[488,375],[412,375]]);
    for(let j=-2;j<=2;j++) lotus(450+j*21,356,j%2?.58:.86);
    for(const x of [202,697]) glyph(2,x,103,1.13);
  }
  for(const y of [24,506]) {
    box(0,y,900,25,ink);
    for(let j=0;j<60;j++) box(j*15+1,y+3,13,19,colors[(j+theme)%5]);
    box(0,y-6,900,3,blue); box(0,y+28,900,3,red);
  }
  for(let j=0;j<30;j++) lotus(15+j*30,580,j%2?.68:.86);
  box(0,582,900,4,blue);
  // 先分石块调色，再叠加磨损，砌缝连续穿过颜料。
  for(let row=0;row<10;row++) for(let i=-1;i<6;i++) {
    const x=150*i+(row%2)*75,y=row*60;
    g.globalAlpha=.05+.09*rng();
    box(x,y,150,60,rng()<.5?ink:cream);
    g.globalAlpha=.54;
    stroke(ink,1.35,[x,y+60],[x,y],[x+150,y]);
    stroke(cream,1.2,[x+1.3,y+60],[x+1.3,y+1.4],[x+150,y+1.4]);
    if(rng()<.23) {
      const u=x+rng()*140;
      stroke(ink,.85,[u,y],[u+7,y+9],[u+3,y+12],[u+14,y+23]);
    }
  }
  for(let i=0;i<9200;i++) {
    g.globalAlpha=.08+.39*rng();
    box(rng()*900,rng()*600,.4+rng()*2.5,.4+rng()*1.6,i%3?sand:ink);
  }
  g.globalAlpha=1;
  const map=new THREE.CanvasTexture(canvas);
  map.encoding=THREE.sRGBEncoding;
  map.anisotropy=4;
  return new THREE.MeshPhongMaterial({map,bumpMap:map,bumpScale:.075,shininess:3,
    specular:0x181009,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}

// 一种画面只提交一批网格，斜墙沿高度分段，避免宽窄不同的上下沿把图案拉歪。
function templeMurals(scene,s,luxor=false) {
  const batches=Array.from({length:3},()=>({pos:[],uv:[],idx:[]}));
  function face(theme,x,z,angle,width,h,top=width,setback=0,mirror=false,base=0) {
    const {pos,uv,idx}=batches[theme], steps=setback?16:1;
    const sn=Math.sin(angle),cs=Math.cos(angle);
    for(let j=0;j<=steps;j++) {
      const v=j/steps,half=lerp(width,top,v)/2;
      for(const sign of [-1,1]) {
        const depth=.022-setback*v;
        pos.push(x+cs*sign*half+sn*depth,base+v*h,z-sn*sign*half+cs*depth);
        uv.push((mirror?-sign:sign)*.5+.5,v);
      }
      const i=pos.length/3-4;
      if(j) idx.push(i,i+1,i+2,i+1,i+3,i+2);
    }
  }
  if(luxor){
    // 柱廊两侧朝向中庭，内墙从后殿延伸到塔门内缘。避开地面和墙顶。
    const span=134.5/14;
    for(const side of [-1,1]){
      for(let i=0;i<14;i++){
        face((i+(side>0?1:0))%3,side*34.73,-77.5+(i+.5)*span,-side*Math.PI/2,
          span,6.46,span,0,side>0,.36);
      }
      // 塔门从下到上后退两米，只画向内的一面，避开门框和过梁。
      face(side<0?0:1,side*22,57+.4/11,Math.PI,27.3,21.2,23.45,21.2/11,side>0,.4);
    }
    for(let i=-2;i<=2;i++) face([0,1,2,1,0][i+2],i*13.88,-77.5,0,13.88,9.4,13.88,0,i>0,.36);
  }else{
    for(const side of [-1,1]) {
      for(let i=0;i<12;i++) {
        const z=-84+(i+.5)*154/12;
        face((i+1)%3,52.5*side,z,side*Math.PI/2,154/12,8.5,undefined,0,side<0);
      }
    }
    for(let i=0;i<8;i++) face((i+2)%3,-47+(i+.5)*94/8,-89.4,Math.PI,94/8,9.7);
  }
  return {
    pylon(z,w,h,theme) {
      const wing=(w-14)/2;
      for(const sign of [-1,1]) {
        const x=sign*(7+wing/2);
        face(theme,x,z+5,0,wing,h,wing-4,2,sign>0);
        face((theme+1)%3,x,z-5,Math.PI,wing,h,wing-4,2,sign<0);
      }
    },
    finish(){
      batches.forEach(({pos,uv,idx},theme)=>{
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        geometry.setIndex(idx);geometry.computeVertexNormals();
        const mat=typeof document==='undefined'?new THREE.MeshLambertMaterial({color:EGYPT.sand}):templePainting(theme,luxor);
        const mesh=new THREE.Mesh(geometry,mat);
        mesh.name=luxor?'卢克索内壁 · '+['仪仗','尼罗河圣舟','莲花献礼'][theme]:
          '卡纳克外墙 · '+['献礼','圣舟','日轮'][theme];
        mesh.position.set(s.x,s.h,s.z);mesh.rotation.y=s.ang;mesh.scale.setScalar(s.scale);
        mesh.receiveShadow=true;
        scene.add(mesh);
      });
    }
  };
}
