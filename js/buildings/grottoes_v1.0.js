/* 赤岩峡谷三窟。局部 +Z 朝水，造像和山门共用基准面。 */
'use strict';

// 浮雕沿叶脊展开，各截面分别控制两侧宽度、弯曲和起伏。
function caveLeaf(g,x,y,z,a,w,h,depth,c,shade,bend=0) {
  const u=Math.sin(a),v=Math.cos(a);
  let prev;
  for(const [t,r,b] of [[0,.09,0],[.25,.81,.74],[.5,1,1],[.74,.62,.72],[1,.015,0]]) {
    const row=[-1,0,1].map(side=>{
      const dx=side*r*w+bend*t*t;
      return [x+u*h*t+v*dx,y+v*h*t-u*dx,z+(side?.06:1)*depth*b];
    });
    if(prev) for(let j=0;j<2;j++) panel(g,prev[j],prev[j+1],row[j+1],row[j],j?c:shade);
    prev=row;
  }
}

function caveLotus(g,x,y,z,r,c,shade) {
  for(let i=0;i<8;i++) caveLeaf(g,x,y,z,i*Math.PI/4,r*.22,r,.11*r,c,shade);
  g.ball(.21*r,x,y,z+.09*r,shade,1,1,.63,0);
}

// 舟形龛楣嵌入岩面，龛底向内退，外缘留出两道雕刻线脚。
function caveNiche(g,x,y,z,k,stone,pale,dark) {
  g.at(x,y,z,0,k);
  const arch=(a,r,d)=>[Math.sin(a)*r,.29+Math.cos(a)*r+.48*(1-Math.abs(Math.sin(a)))**2,d];
  g.relief(0,-1.66,.04,2.94,1.96,dark);
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/20-Math.PI/2,b=a+Math.PI/20;
    g.tri([0,.29,.04],arch(a,1.5,.04),arch(b,1.5,.04),dark);
    for(const [r,s,d,e,c] of [[1.46,1.56,.04,.52,stone],[1.56,1.72,.52,.55,pale],[1.72,1.91,.55,.02,stone]])
      panel(g,arch(a,r,d),arch(b,r,d),arch(b,s,e),arch(a,s,e),c);
  }
  for(const side of [-1,1]) {
    g.cyl(.145,.2,1.84,side*1.63,-1.54,.33,stone,8);
    for(const h of [-1.59,.1]) g.box(.5,.19,.66,side*1.63,h,.29,pale);
  }
  g.box(3.91,.24,1.41,0,-1.79,.62,pale);
  g.box(3.53,.19,1.23,0,-1.98,.55,stone);
  g.add(new THREE.TorusGeometry(.84,.087,4,20),pale,g.xf(0,.86,.25));
  g.loft(0,.57,[[-1.12,.94,.51],[-.27,.62,.41],[.21,.8,.38],[.48,.28,.32]],stone,10);
  g.ball(.52,0,.91,.66,pale,.93,1.14,.93,1);
  g.ball(.47,0,1.24,.59,stone,1.08,.71,1,1);
  g.ball(.24,0,1.57,.61,stone);
  for(const side of [-1,1]) {
    g.ball(.095,side*.19,.98,1.1,dark,1.14,.34,.5);
    g.cord([[side*.55,.13,.77],[side*.79,-.57,.84],[side*.12,-.74,1.18]],.17,pale,5);
    g.ball(1,side*.56,-1.04,.77,pale,.78,.38,.61,1);
  }
  g.ball(.13,0,.83,1.1,stone,.69,1.31,.84);
  for(let i=-3;i<=3;i++) caveLeaf(g,i*.38,-1.56,1.25,i*.09,.2,.46,.16,pale,stone);
  g.at(0,0,0);
}

function caveOrnaments(g,style,wall,cy,stone,pale,dark,gold,red,green) {
  if(style==='mogao') {
    // 藻井式卷草边饰，洞口宝相花与内壁千佛彩塑。
    const ivory=col(0xffd9a0),blue=col(0x295268);
    for(let i=0;i<20;i++) {
      const a=(i+.5)*Math.PI/20;
      const pt=(t,r)=>[r*Math.cos(a+t),18+r*Math.sin(a+t),11.24];
      const [x,y,z]=pt(0,17);
      g.ball(1,x,y,z,i%2?green:blue,1.13,1.13,.14,1);
      caveLotus(g,x,y,z+.15,.95,i%2?ivory:gold,i%2?gold:red);
      for(const s of [-1,1]) {
        const p=pt(s*.055,15.81);
        caveLeaf(g,...p,-a+s*.57,.22,1.16,.13,green,blue);
      }
    }
    for(const side of [-1,1]) {
      for(let i=0;i<4;i++) {
        const y=4.27+i*5.3,x=side*11.8;
        g.relief(x,y-2.59,wall+.04,5.1,5.18,i%2?blue:green);
        caveNiche(g,x,y,wall+.08,1.12,red,gold,green);
      }
      for(let j=0;j<3;j++) g.cord(Array.from({length:17},(_,i)=>{
        const a=i*Math.PI/8;
        return [side*(10.55+j*1.03+1.48*Math.sin(a)),21+i*.57,wall+.32];
      }),.115,j===1?ivory:gold,24);
    }
  } else if(style==='longmen') {
    for(let j=-12;j<=12;j++) {
      const a=j*.156;
      caveLeaf(g,10.36*Math.sin(a),cy+10.36*Math.cos(a),wall+.31,a,.81,1.71+.39*Math.cos(2*j),.44,pale,stone);
    }
    // 奉先寺崖壁上的宝盖、垂幔和小型供养像。
    for(const side of [-1,1]) {
      for(let j=0;j<4;j++) {
        const x=side*(13.2+j*6.19),y=[17,22,20,18][j];
        for(const [w,h,c] of [[5.4,0,stone],[6.25,.37,pale],[6.7,.69,stone]]) g.box(w,.34,2.2,x,y+h,wall+.91,c);
        for(let n=-3;n<=3;n++) {
          const h=.64+Math.abs(n)*.39;
          caveLeaf(g,x+n*.83,y,wall+1.76,Math.PI,.4,h,.29,pale,stone);
          g.ball(.125,x+n*.83,y-h,wall+1.8,pale);
        }
        caveNiche(g,x,27.23+.52*Math.cos(j*2),wall,1.33,stone,pale,dark);
      }
    }
  } else {
    for(let j=0;j<4;j++) for(let i=0;i<2;i++)
      caveNiche(g,-17.5+i*4.1,8+j*4.64,wall,.99,stone,pale,dark);
    for(const side of [-1,1]) for(let i=0;i<3;i++)
      caveNiche(g,side*(13.37+3.56*i),27.56-i*.48,wall,.86,stone,pale,dark);
  }
  for(let i=0;i<36;i++) {
    const a=i*Math.PI/18;
    g.ball(.146,8.54*Math.sin(a),cy+8.54*Math.cos(a),wall+.69,gold);
  }
}

function grottoHead(g,y,z,style,skin,hair,shade,ink) {
  const wide=style==='yungang',paint=style==='mogao',k=wide?1.1:1;
  const lip=paint?col(0xa5493a):shade;
  const profile=[[0,.64,1.02,1.16],[.22,1.51,1.61,1],[.76,2.16,2.33,.59],
    [1.65,2.75,2.78,.29],[2.68,3.11,3.04,.15],[3.42,3.19,3.09,.08],
    [4.12,3.18,3.17,0],[5.35,3.12,3.08,0],[6.5,2.75,2.7],[7.44,1.87,1.97],[7.91,.18,.23]];
  g.loft(0,z,profile.map(([h,r,d,v])=>[y+h,r*k*(wide&&h<2.7?1.08:1),d,v]),skin,56,wide?.87:.93);
  // 眉弓、垂目和眼睑贴着面部曲率向鬓角收拢。
  for(const side of [-1,1]) {
    const path=points=>points.map(([x,h,d])=>[side*x*k,y+h,z+d]);
    const ear=side*3.14*k;
    g.ball(1,ear,y+2.55,z,skin,.57,2.24,.58,2);
    g.ball(1,ear+side*.1,y+2.92,z+.39,shade,.32,1.45,.24);
    g.cord(path([[3.02,3.88,.58],[3.45,4.17,.46],[3.47,3.01,.58],[3.22,1.85,.64],[3.16,1.15,.48]]),.132,skin);
    g.cord(path([[.22,3.78,3.2],[.72,4.17,3.19],[1.46,4.39,2.91],[2.09,4.27,2.49],[2.62,3.96,1.92]]),.139,paint?ink:shade);
    g.cord(path([[.51,3.35,3.19],[1,3.47,3.11],[1.57,3.5,2.85],[2.17,3.43,2.39]]),.148,skin);
    g.cord(path([[.46,3.29,3.17],[1.03,3.16,3.08],[1.66,3.18,2.83],[2.29,3.42,2.3]]),.068,ink);
    g.cord(path([[.63,3.13,3.14],[1.21,3,3.02],[1.78,3.08,2.74]]),.069,skin);
    g.ball(.27,side*.36,y+2.29,z+3.2,skin,1.22,.86,1.12);
    g.ball(.105,side*.3,y+2.18,z+3.43,ink,1.45,.6,.68);
    g.cord(path([[0,1.56,3.17],[.25,1.63,3.16],[.61,1.52,3.06],[1.04,1.64,2.91]]),.131,lip);
  }
  g.loft(0,z,[[y+2.12,.2,.22,3.24],[y+2.37,.43,.52,3.3],[y+2.62,.35,.47,3.23],[y+3.78,.24,.26,3.12],[y+4.02,.38,.17,3.01]],skin,22);
  g.ball(1,0,y+1.31,z+3.02,lip,.79,.202,.19,2);
  g.cord([[-1.02,y+1.63,z+2.92],[-.49,y+1.44,z+3.17],[0,y+1.41,z+3.25],[.49,y+1.44,z+3.17],[1.02,y+1.63,z+2.92]],.047,ink);
  // 白毫、眼尾和鼻翼下的细阴线。
  for(const side of [-1,1]) {
    g.cord([[side*.48*k,y+3.49,z+3.19],[side*1.34*k,y+3.65,z+3.01],[side*2.19*k,y+3.54,z+2.4]],.046,shade);
    g.cord([[side*.11,y+2.14,z+3.3],[side*.17,y+1.88,z+3.2],[side*.25,y+1.7,z+3.18]],.058,skin);
    g.cord([[side*3.25*k,y+3.66,z+.63],[side*3.09*k,y+3.24,z+.69],[side*3.19*k,y+2.69,z+.65]],.083,skin);
  }
  g.add(new THREE.TorusGeometry(.23,.038,5,20),shade,g.xf(0,y+4.52,z+3.18));
  g.ball(wide?.22:.145,0,y+4.52,z+3.18,paint?P.gold:skin,1,1,.68);
  g.ball(1,0,y+5.98,z-.21,hair,3.27*k,2.49,3.31,3);
  g.ball(1,0,y+8.03,z-.31,hair,1.81,1.23,1.93,2);
  for(let j=0;j<8;j++) {
    const h=5.57+j*.47,r=[3.19,3.26,3.18,3.01,2.71,2.18,1.73,1.36][j],n=Math.floor(r*10.8);
    for(let i=0;i<n;i++) {
      const a=(i+.5*(j%2))*2*Math.PI/n;
      const c=hair.clone().multiplyScalar(.88+.22*Math.cos(i*4+j));
      g.ball(.34,Math.sin(a)*r*k,y+h-.85*Math.max(0,-Math.cos(a)),z-.16+Math.cos(a)*r,c,1,1,.98,1);
    }
  }
}

function grottoBuddha(g,style) {
  const paint=style==='mogao',bare=style==='yungang';
  const skin=col(paint?0xe3ad75:bare?0xc49a71:0xb2a38c);
  const robe=col(paint?0xa13a2a:bare?0xb08861:0x978977);
  const hair=col(paint?0x253643:bare?0x8f6d51:0x756957);
  const trim=col(paint?0xe5b954:bare?0xd5af80:0xb6aa94);
  const shade=skin.clone().multiplyScalar(.55),ink=skin.clone().multiplyScalar(.18);
  const jade=paint?col(0x2d786e):shade;
  const y=paint?20:17.9;
  const base=col(paint?0x386d68:bare?0x927459:0x84755f);
  g.cyl(10,10.6,1.38,0,0,1,base,32);
  g.cyl(10.24,9.61,.44,0,1.38,1,trim,32);
  // 双层仰覆莲，花瓣沿圆座外翻并向尖端收束。
  for(let row=0;row<2;row++) for(let j=0;j<32;j++) {
    const a=(j+row*.5)*Math.PI/16;
    let last;
    for(const [t,w,d] of [[0,.71,.11],[.35,1,.44],[.7,.78,.49],[1,.04,.23]]) {
      const ring=[-1,0,1].map(i=>{
        const u=a+i*w*.095,r=10.58+(row?-.24:.07)+d*(i?.36:1);
        return [r*Math.sin(u),row?.88+t*.91:.89-.75*t,1+r*Math.cos(u)];
      });
      if(last) for(let i=0;i<2;i++) panel(g,last[i],last[i+1],ring[i+1],ring[i],row?(i?trim:robe):(i?base:shade));
      last=ring;
    }
  }
  g.cyl(10.94,10.94,.11,0,.82,1,trim,80);
  for(let i=-16;i<=16;i++) {
    const a=i*Math.PI/32;
    g.ball(.105,10.99*Math.sin(a),.87,1+10.99*Math.cos(a),paint?jade:shade,1,1,1,0);
  }
  if(paint) {
    g.bevel(13,6.44,8,0,1.6,-1,base);
    for(const s of [-1,1]) {
      g.loft(s*3.51,4,[[1.9,1.57,1.48],[4.6,2.06,2.1],[7.7,2.94,2.55],[9,2.86,2.41],[10.2,1.23,1.45]],robe,24);
      g.ball(1,s*3.51,2.5,6,skin,1.68,.85,2.93,2);
      for(let i=0;i<5;i++) g.ball(.39,s*(2.38+i*.55),2.41,8.43-i*.13,skin,1,.86,1.5);
      for(let j=0;j<5;j++) {
        const v=3.6+j*.87;
        g.cord([[-1.53,v+.59,5.75+j*.107],[0,v,6.04+j*.157],[1.53,v+.59,5.75+j*.107]].map(([x,h,z])=>[s*3.51+x,h,z]),.14,j?shade:trim);
      }
    }
  } else {
    g.loft(0,1,[[1.8,9.49,6.38],[3.71,10.56,6.52],[5.2,9.2,5.84],[7.32,5,3.61]],robe,48,.77);
    for(const s of [-1,1]) g.ball(1,s*6.65,4.56,2.78,robe,4.53,2.74,4.32,2);
    for(let j=0;j<6;j++) g.cord([[-8.4,4.45+j*.35,5.93],[-4.1,3.28+j*.42,7.18],[0,2.35+j*.53,7.5],[4.1,3.36+j*.42,7.18],[8.4,4.45+j*.35,5.93]],.134,j%2?trim:shade);
  }
  g.loft(0,0,[[5,6.42,4.9],[y-7,5.94,4.23],[y-4.3,6.6,4.35],[y-2.84,6.86,3.81],[y-1.51,4.64,2.87],[y-1.25,2.7,2.24]],bare?skin:robe,40);
  g.cyl(2.21,2.76,3.47,0,y-2,0,skin,32);
  for(let j=0;j<3;j++) g.cord([[-2.2,y-1.12+.36*j,1.2],[0,y-1.59+.36*j,2.64],[2.2,y-1.12+.36*j,1.2]],.093,shade);
  for(let j=0;j<9;j++) {
    const a=y-2-j*.85;
    const pt=(x,h,z)=>[x,h-(bare?(6-x)*.47:0),z];
    if(bare) panel(g,pt(-6,a,2.45),pt(0,a-2.46,4.59),pt(0,a-3.36,4.58),pt(-6,a-.9,2.45),robe);
    if(bare) panel(g,pt(0,a-2.46,4.59),pt(6,a,2.82),pt(6,a-.9,2.82),pt(0,a-3.36,4.58),robe);
    g.cord([pt(-5.99,a,2.52),pt(-3.6,a-1.6,3.92),pt(0,a-2.46,4.67),pt(3.6,a-1.6,3.93),pt(6,a,2.9)],j===0?.33:.156,j===0?trim:j===1?jade:j%2?robe:shade,26);
  }
  for(const s of [-1,1]) {
    const sleeve=bare&&s<0?skin:robe;
    const lifted=paint&&s<0;
    const arm=[[s*5.33,y-3.9,0],[s*6.87,y-5.45,1.44],[s*7.5,y-9,2.47],
      lifted?[-7.62,12.57,5.41]:[s*6.24,y-10.85,4.66],lifted?[-7.44,15.32,6.38]:[s*(paint?3.83:2.7),paint?10.3:7.4,5.69]];
    // 肩、肘、腕逐渐收细，截面沿手臂中心线连续转动。
    const curve=new THREE.CatmullRomCurve3(arm.map(p=>new THREE.Vector3(...p)));
    const frame=curve.computeFrenetFrames(22,false);
    let last;
    for(let i=0;i<=22;i++) {
      const t=i/22,center=curve.getPointAt(t);
      const r=(bare&&s<0?1.88:2.17)-.21*t-.86*smoothstep(.67,1,t);
      const row=Array.from({length:16},(_,j)=>{
        const a=j*Math.PI/8;
        return center.clone().addScaledVector(frame.normals[i],Math.cos(a)*r)
          .addScaledVector(frame.binormals[i],Math.sin(a)*r).toArray();
      });
      if(last) for(let j=0;j<16;j++) {
        const n=(j+1)%16;
        panel(g,last[j],last[n],row[n],row[j],sleeve);
      }
      last=row;
    }
    const wrist=arm[4];
    g.ball(1,...wrist,sleeve,1.31,1.23,1.23,2);
    if(!paint) {
      const h=7.21+s*.39;
      g.ball(1,2.14*s,h,6.18,skin,1.65,.71,1.13,2);
      g.cord([[s*2.1,h+.2,6.33],[s*1.24,h+.5,6.93],[s*.69,h+.72,6.97]],.31,skin);
    }
    if(sleeve===robe) for(let j=0;j<5;j++) g.cord([[s*5.88,y-4.2-j*.94,2.32],[s*7.3,y-5.3-j*.94,3.46],[s*8.7,y-5.4-j*.94,2.23]],.116,j?shade:trim);
    if(lifted) {
      g.ball(1,-7.45,16.63,6.69,skin,1.46,1.69,.71,2);
      for(let j=0;j<4;j++) g.ball(.349,-8.41+j*.66,18.38,6.75,skin,.96,[3.31,4.05,4.29,3.71][j],1,2);
      for(let j=0;j<4;j++) {
        const x=-8.41+j*.66;
        for(const v of [18.11,18.83]) g.cord([[x-.18,v,7.01],[x,v-.04,7.098],[x+.18,v,7.01]],.019,shade,4);
      }
      g.cord([[-8.37,17.38,7.11],[-7.56,17.02,7.41],[-6.65,17.17,7.24]],.034,shade);
      g.cord([[-7.74,15.63,7.25],[-7.11,16.43,7.4],[-6.67,16.58,7.3]],.034,shade);
      g.cord([[-6.81,16.05,7],[-5.94,16.89,7],[-5.65,17.93,6.99]],.386,skin);
    } else {
      const x=s*(paint?3.7:1.09),h=paint?10.09:7.25+.32*s;
      g.ball(1,x,h,6.6,skin,paint?1.43:2.06,.68,1.42,2);
      for(let j=0;j<4;j++) g.ball(.271,x+s*(j-1.5)*.5,h-.24,7.51,skin,paint?1:2.8,1,paint?3.46:1);
    }
  }
  if(paint) {
    // 袈裟织边沿垂领展开，花心与金线隔开，避免远景闪烁。
    for(let i=-6;i<=6;i++) {
      const x=i*.72;
      const v=y-2.72-2.46+.068*x*x;
      caveLotus(g,x,v,4.75-.045*x*x,.28,trim,jade);
    }
    for(const side of [-1,1]) {
      for(let j=0;j<4;j++) {
        const x=side*(2.38+j*.55);
        g.ball(.206,x,2.59,8.87-j*.13,skin.clone().multiplyScalar(1.14),1,.62,.58);
      }
    }
  }
  grottoHead(g,y,.73,style,skin,hair,shade,ink);
}

// 奉先寺的弟子、菩萨和护法，以及云冈东侧立佛。
function grottoAttendant(g,x,z,k,rank,stone) {
  const shade=stone.clone().multiplyScalar(.63),edge=stone.clone().multiplyScalar(1.19);
  const crown=rank>0,strong=rank>1,side=Math.sign(x);
  g.at(x,0,z,-side*.21,k);
  g.cyl(2.61,3,1.24,0,0,0,shade,10);
  g.loft(0,0,[[1.21,2.35,1.67],[2.4,2,1.5],[7.88,1.57,1.16],[9,1.89,1.48],
    [10.8,strong?3.14:2.44,1.4],[11.27,1.26,1.02]],stone,18);
  for(let j=0;j<7;j++) {
    const u=(j-3)*.46;
    g.cord([[u,1.42,1.67-.25*u*u],[u*.7,5,1.44-.21*u*u],[u*.67,8.4,1.25-.13*u*u]],.09,j%2?edge:shade);
  }
  for(const v of [-1,1]) {
    g.cord([[v*1.9,10.3,0],[v*2.49,8.3,.67],[v*(strong?1.56:.51),strong?7.8:9.38,1.72]],.56,stone);
    g.ball(.51,v*(strong?1.51:.46),strong?7.82:9.7,1.85,edge,1,1.43,1);
    if(crown) for(let j=0;j<5;j++) g.ball(.17,v*(1.48-j*.25),10.9-j*.34,1.37,edge);
  }
  g.cyl(.84,1.02,1.4,0,10.74,0,stone,12);
  g.ball(1,0,12.59,.13,stone,1.3,1.62,1.2,2);
  for(const v of [-1,1]) {
    g.ball(.22,v*1.29,12.35,.11,stone,1,2.59,1);
    g.cord([[v*.17,12.81,1.33],[v*.51,12.74,1.29],[v*.94,12.84,1.03]],.056,shade);
    g.cord([[v*.14,13,1.35],[v*.6,13.17,1.23],[v*.98,12.99,1.02]],.077,shade);
  }
  g.ball(.23,0,12.53,1.3,edge,1,1.93,1);
  g.ball(.124,0,11.98,1.21,shade,3,.88,1);
  if(strong) {
    g.cyl(1.98,1.87,.67,0,7.52,0,shade,14);
    g.ball(.55,0,7.83,1.78,edge,1,1,.48);
    for(const side of [-1,1]) {
      g.ball(1,side*2.25,10.38,0,shade,1.27,.88,1.74,1);
      g.ball(.88,side*.84,9.91,1.12,edge,1,.93,.62);
      for(let i=0;i<5;i++) g.box(1.54,.29,.24,side*.83,7.04-.42*i,1.32,i%2?shade:stone);
    }
  }
  for(const v of [-1,1]) {
    for(let j=0;j<3;j++) {
      const x=v*(strong?1.5:.45),y=(strong?7.81:9.72)+.21*(j-1);
      g.cord([[x-v*.29,y,2.18],[x,y+.08,2.36],[x+v*.29,y+.06,2.16]],.078,stone,4);
    }
    if(strong) for(let j=0;j<4;j++)
      caveLeaf(g,v*(1.62+j*.44),10.65,1.67,Math.PI-v*.26,.27,1.17-.16*j,.24,edge,stone);
  }
  if(rank===3) {
    g.ball(1,0,13.64,0,shade,1.34,.79,1.16);
    g.ball(.62,0,14.41,0,shade);
    for(const v of [-1,1]) g.cord([[0,12.86,1.34],[v*.74,13.19,1.28],[v*.98,13.08,.99]],.11,shade);
  } else if(crown) {
    g.cyl(1.43,1.24,.73,0,13.45,0,shade,16);
    for(let j=-2;j<=2;j++) {
      const x=j*.51,z=1.42-j*j*.092;
      caveLeaf(g,x,13.66,z,j*.18,.43,2.14-.41*Math.abs(j),.19,edge,stone);
      caveLeaf(g,x,13.81,z+.21,j*.18,.21,1.32-.25*Math.abs(j),.08,shade,stone);
    }
    for(const v of [-1,1]) {
      g.add(new THREE.TorusGeometry(.26,.072,5,12),edge,g.xf(v*1.31,11.62,.24));
      for(let j=0;j<10;j++) g.ball(.097,v*(1.37-.083*j),10.84-.42*j,1.39+.12*Math.sin(j),edge,1,1.18,1,0);
      g.cord([[v*1.21,13.94,.12],[v*1.68,13.27,.14],[v*1.62,11.52,-.14],[v*2.24,10.43,.93]],.108,edge);
    }
    caveLotus(g,0,8.48,1.61,.64,edge,shade);
    g.ball(.37,0,14,1.16,stone);
  }
  g.at(0,0,0);
}

function buildGrotto(b,s,scene) {
  const g=new RockCarver(),paint=s.id==='mogao',court=s.id==='longmen';
  const rng=mulberry32(330+s.z),k=s.scale;
  const stone=col(paint?0xb8744a:court?0x998876:0xb48863);
  const pale=stone.clone().multiplyScalar(1.39),dark=stone.clone().multiplyScalar(.52);
  const red=paint?col(0x903523):dark,gold=paint?col(0xdeb35c):pale,green=paint?col(0x206860):stone;
  const width=court?36:paint?19:25;
  const wall=paint?-7:-6,cy=paint?24:22;
  b.at(s.x,s.h,s.z,s.ang,k);
  const solid=b.collision.at(s.x,s.h,s.z,s.ang,k);
  // 背板向后穿入山体，前壁按岩层留出龛口。
  g.box(width*2,35,21,0,-1,wall-10.5,dark);
  solid.box(width*2,35,21,0,-1,wall-10.5,dark);
  for(let i=0;i<22;i++) {
    const y=i*1.73;
    for(const side of [-1,1]) {
      const w=paint?2.8+rng()*1.4:3.48+rng()*2.1;
      const x=side*(width+1.8),d=paint?2:court?4:6;
      g.loft(x,-9,[[y-2,w+1,15+d],[y+.97,w,14+d+rng()*1.4],[y+1.57,w+.61,14+d]],stone.clone().multiplyScalar(.72+rng()*.48),10,.48);
    }
    if(i<18) continue;
    for(let j=-width;j<width;j+=6) {
      const y0=y+2.6+1.12*Math.cos(j*.28);
      g.ball(1,j,y0,-13,stone.clone().multiplyScalar(.81+rng()*.43),6+rng()*4,2+rng()*2.8,10+rng()*3,1);
    }
  }
  for(const side of [-1,1]) solid.box(8,37,paint?32:25,side*(width+1),0,-1,stone);
  // 崖龛两翼用红砂岩接回峡谷，碎石在坡脚收拢。
  const apron=mulberry32(731+s.z);
  for(const side of [-1,1]) {
    for(let j=0;j<12;j++) {
      const x=side*(width+6+apron()*2.5),y=j*2.86;
      const c=stone.clone().lerp(col(0xc16a3c),.43+apron()*.45);
      const w=5.6+apron()*3+(12-j)*.28,d=17+apron()*6-j*.29;
      g.loft(x,-9,[[y-3,w,d],[y+1.7,w*.9,d*.96],[y+3.2,w*.86,d*.85]],c,9,.63);
    }
    solid.box(11,34,30,side*(width+9),0,-5,stone);
  }
  b.flight.at(s.x,s.h,s.z,s.ang,k).box(2*width+12,12,26,0,33,-13,stone);
  // 主像背光，莲瓣与火焰纹都由浅浮雕构成。
  const disc=(radius,depth,c)=>g.add(new THREE.CylinderGeometry(radius,radius,.23,72),c,g.xf(0,cy,depth,0,Math.PI/2));
  const ring=(radius,depth,t,c)=>g.add(new THREE.TorusGeometry(radius,t,6,72),c,g.xf(0,cy,depth));
  disc(10.5,wall+.15,green);
  for(const [r,color] of [[10.3,gold],[9.58,red],[8.2,gold],[6.48,gold],[6.05,red]]) ring(r,wall+.39,.17,color);
  for(let i=0;i<48;i++) {
    const a=i*Math.PI/24;
    const p=(r,t,z)=>[r*Math.sin(a+t),cy+r*Math.cos(a+t),wall+z];
    for(const side of [-1,1]) {
      panel(g,p(6.51,0,.43),p(7.39,side*.063,.48),p(8.16,0,.43),p(7.44,0,.77),side>0?gold:red);
      if(i%2===0) panel(g,p(8.23,0,.44),p(9,.09*side,.44),p(10.12,.055,.45),p(9,0,.75),side>0?gold:pale);
    }
  }
  if(s.id==='yungang') {
    // 石刻火焰背光，火舌向上翻卷。左侧残壁上保留一列浅龛。
    for(let i=-13;i<=13;i++) {
      const a=i*.143;
      const ray=(r,d,h)=>[r*Math.sin(a+d),cy+r*Math.cos(a+d),wall+h];
      const tip=ray(12.4+.59*Math.cos(i*2),-.09*Math.sin(a),.66);
      caveLeaf(g,...ray(10.38,0,.73),a,.66,2.83+.58*Math.cos(i*2),.48,pale,stone,-1.35*Math.sin(a));
      for(const side of [-1,1]) panel(g,ray(10.4,0,.41),ray(11.26,side*.062,.53),tip,ray(11.58,0,1.01),side===1?pale:stone);
    }
  }
  caveOrnaments(g,s.id,wall,cy,stone,pale,dark,gold,red,green);
  if(paint) {
    // 半圆彩绘龛楣，洞内可从木柱之间直视北大像。
    for(let i=0;i<40;i++) {
      const a=i*Math.PI/40,t=a+Math.PI/40;
      const arc=(u,r,z)=>[Math.cos(u)*r,18+Math.sin(u)*r,z];
      panel(g,arc(a,15,11),arc(t,15,11),arc(t,15,-7),arc(a,15,-7),i%2?dark:red);
      panel(g,arc(a,15,11),arc(t,15,11),arc(t,19,11),arc(a,19,11),i%2?red:green);
      panel(g,arc(a,19,11),arc(t,19,11),arc(t,19,-7),arc(a,19,-7),stone);
      g.tri(arc(a,15.42,11.03),arc(t,15.42,11.03),arc((a+t)/2,18.54,11.11),gold);
      for(const r of [15,18.94]) beam(g,arc(a,r,11),arc(t,r,11),.38,gold);
    }
    for(const side of [-1,1]) {
      const x=side*16.8;
      g.box(4,18,14,x,0,2,green);
      const border=side*14.75;
      for(const h of [1,1.48,8.74,9.26,16.8,17.28]) g.box(.17,.23,11.9,border,h,2,h%1===0?gold:red);
      for(let i=0;i<2;i++) for(let j=0;j<3;j++) {
        const z=-2+j*4,y=5.17+i*7.77;
        const p=(a,r,t)=>[border-side*t,y+r*Math.sin(a)*1.63,z+r*Math.cos(a)];
        for(let l=0;l<12;l++) {
          const a=l*Math.PI/6;
          panel(g,p(a,.24,.14),p(a-.23,.91,.16),p(a,1.81,.17),p(a+.23,.91,.16),l%2?red:gold);
        }
        g.ball(.45,border,y,z,gold,.61,1.6,1);
      }
      g.cyl(1.16,1.33,18,x,0,10,red,16);
      for(let i=0;i<7;i++) {
        const h=2.9+i*1.94;
        for(let j=0;j<6;j++) {
          const a=j*Math.PI/3;
          g.ball(.175,x+.48*Math.cos(a),h+.48*Math.sin(a),11.23,gold,1.1,1.43,1);
        }
        g.ball(.23,x,h,11.27,green);
      }
      for(const y of [0,1.23,15.4,16,17]) g.cyl(1.63,1.55,.52,x,y,10,gold,12);
      for(let j=0;j<4;j++) g.box(3+j*.31,.43,3+j*.31,x,16.5+j*.44,10,j%2?green:red);
    }
    b.flight.at(s.x,s.h,s.z,s.ang,k).box(34,3,18,0,34,2,stone);
  }
  if(court) for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=side*(13.2+i*6.19),z=-1.7+i*i*.92;
      const size=[1.06,1.38,1.18,1.07][i];
      grottoAttendant(g,x,z,size,i,stone);
      solid.cyl(size*2.46,size*2.87,size*15,x,0,z,stone,10);
    }
  }
  if(s.id==='yungang') {
    grottoAttendant(g,15.3,0,1.42,0,pale);
    g.ball(1,15.3,19.32,0,stone,1.93,1.35,1.82,2);
    g.ball(.97,15.3,20.57,0,stone);
    for(let j=0;j<9;j++) g.cord([[12.9,15.5-j,1.76],[14.72,14.4-j,2.12],[17.61,15.1-j,1.94]],.094,pale);
    solid.cyl(3,4,20,15.3,0,0,stone,12);
    for(let j=0;j<14;j++) g.ball(1,-14-rng()*6,1+rng()*3,rng()*8,stone,2+rng()*2,2,2,0);
    solid.box(8,5,9,-17,0,4,stone);
  }
  grottoBuddha(g,s.id);
  solid.cyl(10.33,10.56,7,0,0,1,stone,28);
  solid.box(16,12,10,0,7,1,stone);
  solid.box(7,paint?11:9,7,0,18,.6,stone);
  // 前坪以石板铺地，两侧石栏在河岸方向留开口。
  b.box(width*2,.48,31,0,-.37,7,stone);
  for(let i=0;i<=7;i++) g.box(width*2,.016,.045,0,.118,10+i*1.7,dark);
  for(let i=-width+3;i<width;i+=3.2) g.box(.039,.014,12,i,.117,16,dark);
  for(const side of [-1,1]) {
    for(let j=0;j<6;j++) {
      const x=side*(width-1),z=10+j*2.45;
      g.box(.58,1.32,.58,x,.1,z,pale);
      g.ball(.38,x,1.51,z,pale);
      if(j<5) g.box(.28,.29,2.45,x,.91,z+1.225,stone);
    }
    solid.box(.64,1.56,12.6,side*(width-1),0,16,stone);
  }
  const mesh=g.mesh(nubianMaterial());
  mesh.name='赤岩峡谷 · '+s.name;
  mesh.position.set(s.x,s.h,s.z);
  mesh.scale.setScalar(k);
  mesh.rotation.y=s.ang;
  scene.add(mesh);
}
