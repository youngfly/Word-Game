/* 镜湖新城固定车辆。车头朝 -X，Y=0 为铺装顶面。实拍参照见 tests/car。 */
'use strict';

// 标识共用图集，每辆车的漆面、玻璃、轮组、文字合为一次绘制。
let metroFleetPaint;
function metroFleetMaterial() {
  if(metroFleetPaint) return metroFleetPaint;
  if(typeof document==='undefined') return PAINT_MAT;
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=512;
  const c=canvas.getContext('2d');
  c.fillStyle='#fff'; c.fillRect(0,0,1024,512);
  const ink='#102e50',red='#ce1728';
  function print(i,txt,aspect,fg,bg='#f6f7f6'){
    const x=i%4*256,y=Math.floor(i/4)*128;
    c.fillStyle=bg; c.fillRect(x,y,256,128);
    c.fillStyle=fg;
    // 图集单元为 2:1，车辆上的字牌有不同的长宽比。
    gameLettering(c,txt,x+128,y+64,224,98,aspect*224/196,740);
  }
  print(0,'120',.77/.35,red);
  print(1,'镜湖急救',1.22/.46,ink);
  print(2,'消防救援',1.25/.425,'white','#cb2425');
  print(3,'119',.62/.348,'white','#cb2425');
  print(4,'公',.542/.37,ink);
  print(5,'POLICE',.885/.193,'white',ink);
  print(6,'急 救',1.09/.297,red);
  print(11,'安',.542/.37,ink);
  print(12,'0110',1.02/.41,ink);
  for(const [i,txt] of ['JH·0120','JH·0119','JH·0110'].entries())
    print(8+i,txt,.57/.17,i===0?'white':ink,['#215699','#ffc44c','white'][i]);
  // 车门盾徽，使用虚构的镜湖标志。
  c.save(); c.translate(896,192);
  c.fillStyle=ink; c.fillRect(-128,-64,256,128);
  c.strokeStyle='#ffcc64'; c.lineWidth=7; c.fillStyle='#28558c';
  c.beginPath(); c.moveTo(0,-54); c.lineTo(86,-34); c.quadraticCurveTo(89,34,0,55);
  c.quadraticCurveTo(-89,34,-86,-34); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='#ffcc64'; gameLettering(c,'★',0,-3,112,59,1);
  c.restore();
  const tex=new THREE.CanvasTexture(canvas);
  useSRGB(tex);
  metroFleetPaint=islandFinish('paint');
  const finish=metroFleetPaint.onBeforeCompile;
  metroFleetPaint.onBeforeCompile=shader=>{
    finish(shader);
    shader.uniforms.finishGlass.value=col(0x213e51);
  };
  metroFleetPaint.map=tex;
  metroFleetPaint.name='镜湖 · 公务车漆';
  return metroFleetPaint;
}

function metroServiceVehicle(kind) {
  const truck=kind==='fire',van=kind==='ambulance',sedan=kind==='police';
  const g=new GeoBuilder(), decals=[];
  const [name,L,W,r,axles,belt]={
    ambulance:['救护车',3.48,1.23,.445,[-2.23,2.16],1.4],
    fire:['消防车',4.32,1.37,.60,[-2.86,2.57],1.58],
    police:['巡逻警车',2.96,1.13,.416,[-1.88,1.84],1.12]
  }[kind]; // 半长、半宽、轮胎半径、前后轴、腰线高
  const [white,red,navy,black,rubber,steel,silver,chrome,glass,ice,amber,blue,scarlet,seam]=[
    0xf6f7f6,0xcb2425,0x102e50,0x101820,0x20242c,0x48535e,0xaab6bf,0xe1e9ed,
    0x213e51,0xdaf8ff,0xffae27,0x126df2,0xff2031,0x7f9099
  ].map(col);
  const paint=truck?red:white, sides=[-1,1];
  const box=(...args)=>g.box(...args);
  const line=(a,b,d,tint)=>beam(g,a,b,d,tint);
  const quad=(a,b,c,d,tint)=>panel(g,a,b,c,d,tint);
  // 门板、前后面上的标记保持正读。仅标记三角形需要非零 UV。
  function label(i,x,y,z,w,h,side,front=false) {
    const point=(u,v)=>side===0?[x-v*h,y,z+u*w]:
      [x+(front?0:side*u*w),y+v*h,z-(front?side*u*w:0)];
    decals.push([g.p.length/3,i]);
    quad(point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5),P.white);
  }
  // 从下至上连接带倒角的水平轮廓，适用于斜风挡、引擎盖和收窄的高顶。
  function shell(rows,tint,corner=.115){
    let prev;
    for(const [y,a,b,w] of rows){
      const k=corner;
      const ring=[[a,-w+k],[a+k,-w],[b-k,-w],[b,-w+k],[b,w-k],[b-k,w],[a+k,w],[a,w-k]]
        .map(([x,z])=>[x,y,z]);
      if(prev) for(let i=0;i<8;i++){
        const j=(i+1)%8;
        quad(prev[i],ring[i],ring[j],prev[j],tint);
      }
      prev=ring;
    }
    for(let i=1;i<7;i++) g.tri(prev[0],prev[i+1],prev[i],tint);
  }
  // 在任意凸四边形内嵌玻璃，留出黑色密封胶条和上沿的遮阳带。
  function pane(a,b,c,d){
    const p=(u,v)=>a.map((n,i)=>(n+(b[i]-n)*u)*(1-v)+(d[i]+(c[i]-d[i])*u)*v);
    const band=(v,t,color)=>quad(p(.035,v),p(.965,v),p(.965,t),p(.035,t),color);
    quad(a,b,p(1,.065),p(0,.065),black);
    quad(p(0,.935),p(1,.935),c,d,black);
    for(const u of [0,.965]) quad(p(u,.065),p(u+.035,.065),p(u+.035,.935),p(u,.935),black);
    band(.065,.79,glass); band(.79,.88,col(0x355869)); band(.88,.935,navy);
  }
  function screen(x,y,w,X,Y,U,front=true){
    pane([x,y,-w],[x,y,w],[X,Y,U],[X,Y,-U]);
    if(front) for(const s of sides){
      const at=(t,z)=>[x+(X-x)*t-.028,y+(Y-y)*t,z];
      line(at(.07,s*w*.44-.27),at(.16,s*w*.44+.29),.026,black);
      line(at(.13,s*w*.44),at(0,s*w*.44+.25),.025,black);
    }
  }
  function mirror(x,y,s){
    const z=s*(W+.19),h=truck?.40:van?.285:.16;
    line([x+.09,y-.12,s*(W-.04)],[x,y,z],.057,black);
    g.bevel(.16,h,.22,x,y-h*.45,z,sedan?white:black);
    box(.016,h*.7,.17,x+.08,y-h*.32,z,silver);
    box(.025,.031,.16,x-.079,y,z,amber);
  }
  function bar(x,y,w){
    for(const s of sides) box(.19,.085,.09,x,y,s*w*.31,black);
    box(.32,.06,w,x,y+.08,0,steel);
    for(let i=0;i<10;i++){
      const z=w*(i-4.5)/10;
      const lens=i===4||i===5?ice:(i<4&&!van)?blue:scarlet;
      box(.30,.13,w*.095,x,y+.14,z,lens);
      box(.305,.027,w*.08,x,y+.21,z,i===4||i===5?chrome:lens.clone().lerp(white,.37));
    }
    box(.29,.022,w*.98,x,y+.27,0,silver);
  }
  function plate(s,y,x=L+.052){
    box(x-L+.024,.205,.61,s*((L+x)/2+.008),y-.102,0,black);
    label(van?8:truck?9:10,s*(x+.023),y,0,.57,.17,s,true);
  }
  function grille(x,y,w,h,n){
    box(.056,h,w,x,y,0,black);
    for(let j=1;j<=n;j++) box(.064,.026,w-.04,x-.015,y+h*j/(n+1),0,j===n?chrome:steel);
    box(.063,h*.52,.17,x-.05,y+h*.24,0,silver);
  }

  // 轮胎从地面起算，轮拱沿圆弧挖空，侧裙在前后桥之间收进车底。
  const arch=r+.064,base=truck?.44:van?.31:.245;
  const tyreW=truck?.36:.276;
  const dark=col(0x090e16);
  box(2*L-.24,belt-base-.024,2*(W-tyreW-.055),0,base+.012,0,dark);
  function wheel(x,s){
    const z=W+.018;
    function disc(rad,depth,face,tint,n=20){
      g.add(new THREE.CylinderGeometry(rad,rad,depth,n),tint,g.xf(x,r,s*(face-depth/2),0,Math.PI/2));
    }
    disc(r,tyreW,z-.028,rubber);
    disc(r*.925,tyreW*.98,z,black);
    disc(r*.69,.05,z+.021,silver);
    disc(r*.575,.03,z+.029,steel);
    const count=truck?8:sedan?5:6;
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count;
      const at=t=>[x+r*t*Math.cos(a),r+r*t*Math.sin(a),s*(z+.043)];
      line(at(.15),at(.59),r*(sedan?.14:.18),chrome);
      if(sedan) line(at(.36),[x+r*.58*Math.cos(a+.26),r+r*.58*Math.sin(a+.26),s*(z+.043)],.037,silver);
    }
    disc(r*.238,.082,z+.082,silver,12);
    disc(r*.136,.04,z+.096,truck?red:navy,10);
    const edge=(t,R)=>[x-R*Math.cos(t),r+R*Math.sin(t),s*W];
    for(let j=0;j<12;j++){
      const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
      const v=edge(a,arch),u=edge(b,arch),A=edge(a,arch+.045),B=edge(b,arch+.045);
      quad(v,u,B,A,truck?black:seam);
      quad(A,B,[B[0],belt,B[2]],[A[0],belt,A[2]],paint);
      quad(v,[v[0],v[1],v[2]-s*.39],[u[0],u[1],u[2]-s*.39],u,dark);
    }
    for(const t of [-1,1]) box(.045,r-base,.09,x+t*(arch+.0225),base,s*(W-.045),steel);
  }
  const gap=arch+.045;
  // 封住轮拱上方的翼子板。前后保险杠截面从侧翼向车头、车尾收圆。
  for(const x of axles) quad([x-gap,belt,W],[x+gap,belt,W],[x+gap,belt,-W],[x-gap,belt,-W],paint);
  function endPanel(a,b,y,h,w,tint){
    const s=a<0?-1:1, outer=s<0?a:b, inner=s<0?b:a;
    const d=truck?.105:sedan?.242:.188;
    const path=[[inner,-w],[outer-s*d,-w],[outer-s*d*.28,-w+.29*d],[outer,-w+d],
      [outer,w-d],[outer-s*d*.28,w-.29*d],[outer-s*d,w],[inner,w]];
    const top=path.map(([x,z])=>[x,y+h,z]),bottom=path.map(([x,z])=>[x,y,z]);
    for(let i=1;i<path.length;i++){
      quad(bottom[i-1],bottom[i],top[i],top[i-1],tint);
      if(i>1){
        g.tri(top[0],top[i-1],top[i],tint);
        g.tri(bottom[0],bottom[i],bottom[i-1],tint);
      }
    }
  }
  for(const [a,b] of [[-L,axles[0]-gap],[axles[0]+gap,axles[1]-gap],[axles[1]+gap,L]]){
    const section=a===-L||b===L?endPanel:
      (a,b,y,h,w,tint)=>box(b-a,h,w*2,(a+b)/2,y,0,tint);
    section(a,b,base+.072,belt-base-.072,W,paint);
    section(a,b,base-.03,.102,W+.016,truck?steel:black);
  }
  for(const s of sides) for(const x of axles) wheel(x,s);
  if(van) ambulance();
  if(truck) engine();
  if(sedan) patrol();
  const geo=g.geometry(),uv=new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2);
  // 未贴标识的漆面采样图集右下方的纯白空格。
  for(let i=0;i<uv.count;i++) uv.setXY(i,.875,.125);
  for(const [start,i] of decals){
    const corners=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
    corners.forEach(([u,v],j)=>uv.setXY(start+j,(i%4+.03+.94*u)/4,1-(Math.floor(i/4)+.97-.94*v)/4));
  }
  geo.setAttribute('uv',uv);
  geo.computeBoundingBox();
  const mesh=new THREE.Mesh(geo,metroFleetMaterial());
  mesh.name='镜湖 · '+name;
  mesh.castShadow=mesh.receiveShadow=true;
  // 碰撞随车身分段，低引擎盖及行李厢上方保留飞行空间。
  const top=geo.boundingBox.max.y;
  mesh.userData.hulls=truck?[[-L,L,2*W,top]]:[
    [-L,van?-1.95:-1.32,2*W,belt],
    [van?-1.95:-1.32,van?L:1.73,2*W,top],
    ...(sedan?[[1.73,L,2*W,belt]]:[])
  ];
  return mesh;

  // 高顶救护车。短斜头、加高的医疗舱和后部双开门。
  function ambulance(){
    shell([[belt,-2.55,L,W],[2.66,-1.55,L-.04,1.16],
      [3.02,-1.31,L-.1,1.13],[3.17,-1.09,L-.21,1.01]],white);
    shell([[belt,-3.427,-2.4,1.13],[1.49,-2.75,-2.45,1.02]],white,.135);
    screen(-2.515,1.47,1.08,-1.636,2.58,1.008);
    const z=y=>W-.07*(y-belt)/1.26;
    const point=(x,y,s)=>[x,y,s*(z(y)+.014)];
    bar(-.88,3.17,1.65);
    g.bevel(1.12,.19,1.09,1.07,3.165,0,chrome);
    for(let i=0;i<7;i++) box(.055,.017,.74,.77+.1*i,3.35,0,seam);
    // 顶盖两侧的滴水槽，前后示廓灯。
    for(const s of sides){
      line([-.61,3.184,s*.86],[3.1,3.184,s*.86],.034,silver);
      for(const x of [-.28,1.2,2.88]){
        box(.36,.115,.09,x,2.85,s*1.15,navy);
        box(.29,.079,.102,x,2.868,s*1.16,x===1.2?ice:blue);
      }
      pane(point(-2.31,1.52,s),point(-.64,1.52,s),point(-.64,2.55,s),point(-1.49,2.55,s));
      line(point(-1.88,1.52,s),point(-1.88,1.97,s),.04,black);
      mirror(-2.06,1.77,s);
      // 滑门、隐私窗与外置导轨。
      pane(point(-.39,1.57,s),point(.95,1.57,s),point(.95,2.48,s),point(-.39,2.48,s));
      for(const x of [-.54,1.09]){
        line(point(x,belt,s),point(x,2.64,s),.022,seam);
        box(.022,belt-.43,.02,x,.43,s*W,seam);
      }
      box(.04,.36,.034,-1.65,1.04,s*W,seam);
      box(1.99,.065,.06,2.14,1.47,s*1.23,steel);
      box(3.35,.066,.22,-.11,.27,s*1.26,silver);
      box(2.92,.03,.14,-.13,.333,s*1.29,black);
      box(6.6,.156,.036,0,1.072,s*W,red);
      box(6.6,.033,.035,0,1.25,s*W,red);
      for(const t of sides) {
        const corner=[[3.294,W+.018],[3.437,W-.04],[3.492,W-.183]];
        for(let i=1;i<corner.length;i++){
          const p=(j,y)=>[t*corner[j][0],y,s*corner[j][1]];
          quad(p(i-1,1.072),p(i,1.072),p(i,1.228),p(i-1,1.228),red);
        }
      }
      for(const x of [-.78,-.25]) box(.27,.057,.058,x,1.31,s*1.24,black);
      for(const x of [-1.44,.18,1.39,3.17]) box(.134,.063,.051,x,.46,s*W,amber);
      // 医疗标识和急救号码位于车厢平板。
      const cross=(x,y,w,h)=>quad(point(x-w,y-h,s),point(x+w,y-h,s),point(x+w,y+h,s),point(x-w,y+h,s),red);
      cross(1.62,2.12,.33,.105); cross(1.62,1.905,.105,.11); cross(1.62,2.335,.105,.11);
      label(1,2.62,2.14,s*1.217,1.22,.46,s);
      label(0,-1.08,.812,s*1.241,.77,.35,s);
      // 前灯、雾灯、尾部竖灯及铰链。
      box(.094,.24,.434,-L,1.012,s*.876,steel);
      box(.111,.155,.381,-L,1.068,s*.864,ice);
      line([-L-.026,1.147,s*1.062],[-L+.228,1.237,s*1.219],.105,amber);
      box(.195,.115,.282,-L,.508,s*.903,ice);
      box(.088,.84,.184,L,.62,s*1.075,red);
      for(const [y,c] of [[.78,ice],[1.03,amber],[1.29,scarlet]]) box(.048,.105,.153,L+.03,y,s*1.075,c);
      pane([L+.017,1.62,s*.07],[L+.017,1.62,s*.96],[L-.01,2.47,s*.96],[L-.01,2.47,s*.07]);
      box(.09,.104,.34,L-.058,2.88,s*.824,blue);
      for(const y of [.76,2.24]) box(.05,.125,.125,L+.014,y,s*.978,steel);
      box(.06,.053,.21,L+.025,1.324,s*.172,black);
    }
    grille(-L-.02,.811,1.286,.466,4);
    endPanel(-L-.084,-L+.259,.357,.316,1.238,black);
    box(.041,.132,1.257,-L-.085,.422,0,steel);
    endPanel(L-.24,L+.07,.31,.21,1.238,black);
    box(.31,.073,1.89,L+.139,.277,0,steel);
    box(.034,.156,2.114,L+.009,1.072,0,red);
    line([L+.033,.52,0],[L-.025,2.64,0],.028,steel);
    box(.06,.076,.6,L-.08,2.994,0,red);
    label(6,L-.014,2.683,0,1.09,.297,1,true);
    plate(-1,.732,L+.094); plate(1,.846);
  }

  // 双排座水罐消防车。独立驾驶室、百叶器材舱、尾泵仓与固定式车顶梯。
  function engine(){
    shell([[belt,-L,-1.04,W],[2.86,-L+.13,-1.04,1.33],[3.03,-L+.22,-1.11,1.25]],red);
    screen(-L-.018,1.685,1.198,-L+.09,2.785,1.169);
    bar(-3.61,3.03,2.24);
    grille(-L-.037,.882,1.88,.651,6);
    box(.192,.418,2.76,-L,.43,0,red);
    box(.122,.164,1.75,-L-.061,.478,0,black);
    box(.181,.105,2.698,-L-.028,.359,0,steel);
    plate(-1,.725,L+.12);
    // 红色舱体上盖和防滑走道。
    box(5.27,1.54,2.71,1.665,1.572,0,red);
    box(5.37,.093,2.79,1.666,3.103,0,silver);
    box(5.18,.058,2.51,1.673,3.19,0,steel);
    g.cyl(.527,.56,.074,.115,3.242,.14,black,20);
    g.cyl(.493,.493,.052,.115,3.314,.14,silver,20);
    box(.68,.058,.073,.115,3.366,.14,steel);
    for(const s of sides){
      const sidePoint=(x,y)=>[x,y,s*(W-.04*(y-belt)/1.28+.012)];
      for(const [a,b] of [[-4.126,-2.734],[-2.55,-1.234]]){
        pane(sidePoint(a,1.736),sidePoint(b,1.736),sidePoint(b,2.724),sidePoint(a+.096,2.724));
        line(sidePoint(a+.44,1.736),sidePoint(a+.49,2.724),.04,black);
        box(.236,.064,.077,b-.15,1.501,s*W,black);
      }
      line(sidePoint(-2.635,belt),sidePoint(-2.635,2.858),.039,steel);
      box(.062,.76,.075,-1.096,.82,s*W,steel);
      box(3.23,.087,.063,-2.697,1.403,s*W,chrome);
      label(2,-1.809,1.016,s*1.388,1.25,.425,s);
      label(3,-3.861,1.119,s*1.398,.62,.348,s);
      mirror(-4.178,2.126,s);
      line([-4.09,2.76,s*1.3],[-4.178,2.68,s*1.565],.05,black);
      line([-4.178,2.68,s*1.565],[-4.178,2.075,s*1.565],.05,black);
      box(.101,.213,.389,-L-.071,.565,s*1.099,steel);
      for(const u of [-1,1]) box(.06,.131,.142,-L-.114,.615,s*(1.096+.091*u),ice);
      box(.122,.131,.131,-L,.884,s*1.223,amber);
      for(const x of [-3.955,-1.682]){
        for(const y of [.364,.618]) box(.67,.076,.224,x,y,s*(W+.017),silver);
      }
      box(.096,2.59,.109,-1.017,.498,s*W,steel);
      // 轮轴上方的卷帘缩短，其他舱门向下延伸。
      for(const [x,w,y] of [[.017,1.83,.868],[1.732,1.44,1.337],[3.387,1.714,1.337]]){
        const h=2.868-y;
        box(w,h,.079,x,y,s*W,steel);
        box(w-.09,h-.115,.078,x,y+.061,s*(W+.031),chrome);
        for(let i=1;i<h/.119-.5;i++) box(w-.096,.018,.018,x,y+i*.119,s*(W+.073),seam);
        box(.51,.074,.107,x,y+.119,s*(W+.046),black);
        box(.37,.03,.139,x,y+.151,s*(W+.052),silver);
      }
      box(2.76,.172,.25,.414,.445,s*1.326,steel);
      box(2.59,.052,.288,.415,.637,s*1.326,silver);
      box(5.278,.057,.091,1.659,2.968,s*W,white);
      for(const x of [-.824,.747,2.362,4.076]){
        box(.241,.129,.097,x,2.921,s*1.415,black);
        box(.198,.091,.11,x,2.94,s*1.417,ice);
        box(.132,.065,.084,x,.548,s*W,amber);
        box(.053,.251,.052,x,3.196,s*1.309,silver);
      }
      box(5.21,.054,.068,1.629,3.417,s*1.309,chrome);
      box(.079,.44,.315,3.324,.192,s*1.157,black);
      box(.134,.341,.327,L+.061,.649,s*1.176,steel);
      for(let i=0;i<3;i++) box(.052,.08,.251,L+.132,.668+i*.1,s*1.176,[scarlet,ice,amber][i]);
      box(.126,.111,.28,L-.012,2.95,s*1.179,scarlet);
    }
    // 梯轨、横档和绑带，长梯收在车顶的右半边。
    for(const x of [-.36,1.5,3.82]) box(.149,.104,1.043,x,3.239,-.651,black);
    for(const z of [-1.061,-.271]) box(5.95,.146,.082,1.093,3.327,z,chrome);
    for(let i=0;i<19;i++) box(.069,.085,.754,-1.7+i*.31,3.36,-.666,silver);
    for(const x of [-.36,3.82]) box(.115,.05,.974,x,3.472,-.666,red);
    // 屋顶水炮及转座。
    g.cyl(.278,.339,.215,2.42,3.222,.61,steel,14);
    g.cyl(.126,.17,.314,2.42,3.388,.61,red,12);
    line([2.56,3.675,.61],[1.762,3.81,.61],.174,red);
    line([1.81,3.803,.61],[1.55,3.846,.61],.204,black);
    // 车尾卷帘、踏步和爬梯。
    box(.131,2.197,1.658,L,.755,-.172,steel);
    box(.102,2.039,1.56,L+.041,.829,-.172,silver);
    for(let i=1;i<17;i++) box(.036,.024,1.55,L+.09,.83+i*.118,-.172,seam);
    box(.153,.084,.617,L+.044,.946,-.172,black);
    for(const z of [.743,1.23]) box(.102,2.981,.061,L+.164,.59,z,chrome);
    for(let j=0;j<10;j++) box(.094,.052,.487,L+.164,.712+j*.303,.987,silver);
    for(const y of [.77,2.85]) box(.278,.049,.546,L+.064,y,.987,steel);
    box(.42,.106,2.762,L+.104,.42,0,steel);
    plate(1,.651,L+.111);
  }

  // 三厢巡逻车。腰线上收，独立的前舱、弧形车顶及短尾厢。
  function patrol(){
    shell([[belt,-1.703,2.051,W],[1.763,-.681,1.164,.937],
      [1.838,-.465,.941,.841],[1.86,-.18,.59,.751]],white,.081);
    shell([[belt,-2.911,-1.58,1.064],[1.187,-2.213,-1.615,.986]],white,.052);
    shell([[belt,1.938,2.937,1.094],[1.198,2.023,2.808,1.038]],white,.062);
    screen(-1.628,1.184,1.023,-.787,1.712,.871);
    screen(1.987,1.182,1.043,1.251,1.714,.871,false);
    bar(-.092,1.86,1.648);
    label(12,.37,1.868,0,1.02,.41,0);
    line([.755,1.827,0],[1.03,2.122,0],.026,black);
    grille(-L-.009,.74,1.16,.302,3);
    endPanel(-L-.05,-L+.265,.379,.233,1.142,white);
    box(.116,.137,1.274,-L-.016,.381,0,black);
    plate(-1,.642); plate(1,.793);
    box(.094,.122,2.127,L,.316,0,navy);
    box(.054,.047,1.537,L+.018,.921,0,chrome);
    box(.039,.092,.17,L+.029,1.002,0,steel);
    for(const s of sides){
      const at=(x,y)=>[x,y,s*(W-.193*(y-belt)/.643+.012)];
      pane(at(-1.466,1.172),at(.007,1.172),at(.007,1.707),at(-.645,1.707));
      pane(at(.087,1.172),at(1.788,1.172),at(1.075,1.707),at(.087,1.707));
      line(at(.049,1.156),at(.049,1.73),.068,black);
      line(at(1.229,1.165),at(.947,1.709),.039,black);
      line(at(-1.5,1.15),at(1.852,1.15),.029,silver);
      mirror(-1.219,1.256,s);
      // 深蓝警用涂装由前翼子板延伸至后门，保留白色字区。
      const stripe=(a,b,c,d)=>quad(...[a,b,c,d].map(([x,y])=>[x,y,s*(W+.012)]),navy);
      stripe([-1.398,.362],[-.327,.362],[-.765,1.115],[-1.398,1.115]);
      stripe([-1.399,.952],[-1.399,1.108],[-2.751,1.108],[-2.371,.952]);
      stripe([.816,.363],[1.332,.363],[1.332,1.115],[1.186,1.115]);
      stripe([1.331,.955],[2.472,.955],[2.646,1.115],[1.331,1.115]);
      for(const x of [-1.329,.049,1.326]) box(.017,.737,.021,x,.372,s*(W+.021),seam);
      box(2.711,.059,.105,-.031,.264,s*W,navy);
      for(const x of [-.181,1.086]) box(.221,.044,.056,x,1.012,s*(W+.027),silver);
      label(7,-1.025,.764,s*1.162,.452,.456,s);
      label(4,-.244,.787,s*1.151,.542,.37,s);
      label(11,.375,.787,s*1.151,.542,.37,s);
      label(5,.064,.49,s*1.165,.885,.193,s);
      // 灯眉、双光碗及包角尾灯。
      box(.067,.221,.387,-L,.809,s*.776,steel);
      for(const dz of [-.087,.087]) box(.086,.107,.139,-L,.876,s*(.776+dz),ice);
      line([-L-.009,.914,s*.938],[-L+.204,1.006,s*1.118],.134,ice);
      line([-L+.176,1.003,s*1.108],[-L+.297,1.016,s*1.122],.062,amber);
      box(.133,.156,.304,-L,.419,s*.803,black);
      box(.142,.063,.219,-L,.463,s*.811,chrome);
      box(.098,.168,.503,L,.87,s*.728,red);
      box(.068,.048,.442,L+.033,.921,s*.746,ice);
      line([L,.947,s*.932],[L-.216,.968,s*1.112],.142,scarlet);
      box(.209,.147,.05,L-.296,.89,s*W,scarlet);
      box(.053,.069,.295,L+.027,.462,s*.886,red);
      box(.182,.085,.204,L-.016,.226,s*.785,steel);
    }
  }
}
