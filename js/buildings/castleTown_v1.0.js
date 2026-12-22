/* 云端漫游 v1.0 · 天守阁城下町 */
'use strict';

function buildCastleTown(b,s,scene) {
  const timber=col(0x513329), cedar=col(0x874c32), plaster=col(0xfff3da);
  const tiles=[0x404959,0x515d69,0x3d5158,0x53505a].map(col);
  const curtains=[0x294d73,0xa83f36,0x437569,0x784866,0xbc793c].map(col);
  const gravel=col(0xd9c5a4), curb=col(0xa69d8c);
  const shops=[
    ['松 风 茶 屋','#34513b'],['三 色 团 子','#963f53'],['手 打 荞 麦','#253b56'],
    ['花 见 旅 笼','#63362b'],['樱 川 钱 汤','#235965'],['青 叶 药 铺','#306154'],
    ['锦 织 吴 服','#753456'],['山 田 陶 房','#8b482e'],['杉 玉 酒 藏','#383c4e'],
    ['竹 林 书 店','#473435'],['夕 照 鱼 铺','#204861'],['城 下 番 所','#252c3b']
  ];
  const signs=streetLettering(scene,s,shops,'城下町 · 木匾');
  // 每组五栋从南桥向外排列，河街按由北到南的顺序布置。
  const lots=[
    2,8,null,7,null, 0,1,6,null,3,
    11,null,10,null,null, 5,9,null,2,null,
    null,null,0,1,4,null,
    null,9,null, 4,null,null, 6,null,7, null,3,null,
    null,11,null, null,5,null, 8,null,10, null,0,null
  ];
  // 町屋以临街一面为正 Z。墙体参与碰撞，瓦檐允许行人从下面通过。
  function machiya(x,z,angle,i) {
    const kind=lots[i], shop=kind!=null;
    const two=shop?[3,5,6,9].includes(kind):i%3!==0;
    const w=[13,14,11,15,12][i%5], half=w/2;
    const upper=.42+JPN.floorHeight;
    const h=upper+(two?JPN.floorHeight:0);
    const hip=shop?[0,3,11].includes(kind):i%4===0;
    const front=shop?[4,7,8].includes(kind):i%4===1;
    const roof=kind===0?col(0x656344):kind===7?col(0x874b3a):tiles[i%4];
    const cloth=shop?col(parseInt(shops[kind][1].slice(1),16)):curtains[(i+Math.floor(i/5))%5];
    const wood=i%3?timber:cedar, wall=kind===8?P.wallWhite:kind===3||kind===7?P.woodL:[plaster,P.wallWhite,col(0xdeb488),col(0xcac6ac)][i%4];
    b.at(s.x+x,s.h,s.z+z,angle);
    const top=b.overhead(), d=b.detail();
    b.box(w+.5,.6,11.4,0,-.18,0,curb);
    b.box(w,h-.42,11,0,.42,0,wall);
    b.box(w,.44,1.65,0,0,6.25,P.wood);
    b.box(3,.22,.7,0,0,7.4,P.stone);
    for(const y of [.44,5.4,h-.25]) b.box(w+.16,.25,11.16,0,y,0,wood);
    if(two) b.box(w+.16,.3,11.16,0,upper-.3,0,wood);
    for(const a of [-1,1]) {
      for(const side of [-1,1]) b.box(.26,h,.26,a*(half-.1),0,side*5.48,wood);
      for(const v of [-2.6,0,2.6]) d.box(.15,h-.45,.19,a*half,.45,v,wood);
      d.box(.12,1.22,10.8,a*half,.45,0,wood);
      for(let floor=0;floor<(two?2:1);floor++) {
        const sill=2+floor*JPN.floorHeight;
        d.box(2.3,2.85,.12,a*w*.24,sill,-5.55,timber);
        for(let k=-2;k<=2;k++) d.box(.1,2.8,.12,a*w*.24+k*.4,sill+.02,-5.65,P.woodL);
      }
    }
    // 山墙、切妻瓦顶、脊瓦与逐列瓦垄
    if(hip) {
      tiledRoof(b,h,w+2.2,13.4,w*.52,.52,kind===3?3.4:2.8,roof,P.roofGray,.48);
    } else if(front) {
      const rise=kind===8?3.8:3.05;
      top.gable(w,rise,11,0,h,0,wall);
      top.box(.44,.4,13.9,0,h+rise,0,roof);
      for(const a of [-1,1]) {
        const end=a*(half+1);
        // 梁沿斜坡放置，宽度沿屋脊展开。
        beam(top,[0,h+rise,0],[end,h-rise/half,0],13.4,roof,.32);
        beam(top,[0,h+rise,6.73],[end,h-rise/half,6.73],.24,wood,.4);
        for(let j=-6;j<=6;j++) beam(d,[0,h+rise+.17,j],[end,h-rise/half+.17,j],.12,P.roofGray);
        for(let j=1;j<=3;j++) d.box(.16,rise*(1-j/4),.16,a*j*half/4,h,5.54,wood);
      }
      top.box(.24,rise,.22,0,h,5.54,wood);
    } else {
    top.gable(11,2.2,w,0,h,0,wall,Math.PI/2);
    top.box(w+2.45,.36,.48,0,h+2.31,0,roof);
    for(const a of [-1,1]) {
      beam(top,[0,h+2.24,0],[0,h-.39,a*6.58],w+2,roof,.32);
      top.box(w+2.12,.23,.21,0,h-.59,a*6.54,wood);
      d.box(.2,2.1,.18,a*half,h,0,wood);
      for(let k=-half-.8;k<=half+.8;k+=.61)
        beam(d,[k,h+2.41,0],[k,h-.22,a*6.58],.09,P.roofGray,.085);
    }
    }
    beam(top,[0,6.16,5.42],[0,5.54,7.58],w+.68,roof,.18);
    top.box(w+.72,.15,.22,0,5.39,7.5,wood);
    // 通长格子窗、二层出格子和小阳台
    for(const side of [-1,1]) {
      const span=half-1.68, u=side*(1.49+span/2);
      d.box(span,4.84,.18,u,.5,5.55,wood);
      d.box(span-.28,3.6,.1,u,1.24,5.67,P.wallYellow);
      for(let k=.21;k<span;k+=shop?.94:i%2?.27:.53) d.box(.092,4.57,.12,side*(1.49+k),.63,5.79,wood);
      for(const y of [1.1,3,4.84]) d.box(span,.1,.14,u,y,5.85,wood);
      d.box(.21,4.96,.21,side*1.42,.44,5.68,wood);
      if(two) {
        const cx=side*w*.24;
        d.box(.19,JPN.floorHeight,.21,side*(half-.42),upper,5.54,wood);
        d.box(w*.4,3.82,.18,cx,upper+1.15,5.55,wood);
        d.box(w*.4-.25,3.57,.1,cx,upper+1.28,5.67,P.wallCream);
        for(let k=-3;k<=3;k++) d.box(.088,3.67,.1,cx+k*w*.048,upper+1.24,5.76,wood);
        d.box(w*.4,.085,.1,cx,upper+3,5.77,wood);
      }
    }
    if(two && (shop?kind!==5:i%2)) {
      d.box(w-.34,.16,.78,0,upper-.16,5.87,wood);
      d.box(w-.34,.12,.14,0,upper+1.84,6.2,cedar);
      for(let k=-half+.3;k<half-.2;k+=.37) d.box(.085,1.84,.085,k,upper,6.2,wood);
    }
    // 门前暖帘、家纹、提灯
    d.box(2.8,4.96,.15,0,.44,5.54,timber);
    for(let k=-1;k<=1;k+=2) {
      d.box(1.18,3.64,.12,k*.65,1.22,5.66,P.woodL);
      for(let j=-2;j<=2;j++) d.box(.07,3.62,.1,k*.65+j*.22,1.23,5.76,wood);
      d.box(1.31,1.1,.07,k*.69,4.23,6.49,cloth);
      d.ball(.21,k*.69,4.77,6.54,plaster,1,1,.12,1);
      d.ball(.13,k*.69,4.77,6.56,cloth,1,1,.13,1);
      d.cyl(.12,.12,1.68,k*1.93,4.02,6.88,wood,8);
      d.ball(.35,k*1.93,4.4,6.88,i%2?P.roofRed:P.lamp,1,1.43,1,1);
    }
    d.box(3.1,.09,.09,0,5.32,6.49,P.woodL);
    if(shop) {
      top.box(4.98,1.28,.22,0,5.43,7.67,timber);
      signs.add(kind,x+Math.sin(angle)*7.8,6.07,z+Math.cos(angle)*7.8,4.76,1.12,angle);
      shopFront(kind,d,top,half,h,cloth);
      return;
    }
    for(const side of [-1,1]) {
      d.box(2.6,.48,.84,side*(half-1.35),.02,7.63,cedar);
      for(let k=-1;k<=1;k++) d.ball(.61,side*(half-1.35)+k*.79,.7,7.63,k?P.pineL:P.leaf,1,.88,.83,1);
    }
  }

  function shopFront(kind,d,top,half,h,cloth) {
    const red=col(0xb63829), indigo=col(0x263e61), clay=col(0xaa5a39);
    const u=(half+1.5)/2;
    function barrel(x,z,y,r) {
      d.cyl(r,r*.93,r*1.65,x,y,z,P.woodL,12);
      for(const f of [.25,1.32]) d.cyl(r+.03,r+.03,.09,x,y+r*f,z,timber,12);
    }
    for(const a of [-1,1]) {
      const x=a*u;
      if(kind===11) {
        // 番所的交叉长枪、黑漆枪架和火警钟。
        d.box(2,.23,.65,x,.46,6.57,timber);
        for(const k of [-1,1]) {
          beam(d,[x+k*.64,.6,6.58],[x-k*.65,2.61,6.58],.085,cedar);
          d.cone(.13,.37,x-k*.65,2.61,6.58,P.stone,6);
        }
        continue;
      }
      if(kind===3 || kind===4) {
        for(let k=-1;k<=1;k++) {
          const p=x+k*1.06;
          d.box(.06,.38,.06,p,2.75,7.22,timber);
          d.ball(.42,p,2.42,7.22,kind===3?red:P.lamp,1,1.34,1,1);
          d.cyl(.23,.23,.1,p,1.87,7.22,timber,8);
        }
        if(kind===4) {
          barrel(x,6.46,.45,.65);
          d.cyl(.6,.6,.04,x,1.53,6.46,P.water,16);
        } else {
          d.box(.27,2.64,.27,x,.44,6.92,cedar);
          d.box(1.74,.55,.8,x,.45,6.36,timber);
        }
        continue;
      }
      if(kind===8) {
        for(const k of [-1,1]) barrel(x+k*.78,6.45,.44,.75);
        barrel(x,6.45,1.68,.63);
        continue;
      }
      if(kind===6) {
        d.box(3,.09,.1,x,2.88,6.9,timber);
        for(let j=-1;j<=1;j++) {
          const p=x+j*.94;
          d.box(.88,2.13,.08,p,.73,6.89,curtains[(j+2+a*2+5)%5]);
          for(let k=0;k<3;k++) d.ball(.145,p+.17*(k%2?1:-1),1+k*.63,6.95,P.wallCream,1,1,.18,1);
          d.cyl(.13,.13,.18,p,.65,6.91,P.gold,8);
        }
        continue;
      }
      d.box(3,.66,1.08,x,.45,6.45,cedar);
      d.box(3.14,.1,1.19,x,1.11,6.45,P.woodL);
      if(kind===5 || kind===9) {
        for(let j=0;j<3;j++) {
          const y=1.21+j*.56;
          d.box(3,.07,.57,x,y,6.36,timber);
          for(let k=0;k<10;k++) {
            const p=x-1.3+k*.29;
            if(kind===5) {
              d.cyl(.116,.14,.31,p,y+.07,6.36,k%2?plaster:clay,8);
              d.cyl(.09,.09,.08,p,y+.38,6.36,timber,8);
            } else d.box(.24,.32+.07*((k+j)%3),.46,p,y+.07,6.36,curtains[(k+j)%5]);
          }
        }
      } else if(kind===7) {
        for(let k=-1;k<=1;k++) {
          const p=x+k*.91,r=k===0?.47:.33,c=k===0?indigo:clay;
          d.ball(r,p,1.21+r,6.4,c,1,1.12,1,1);
          d.cyl(.52*r,.44*r,.28,p,1.21+1.8*r,6.4,c,12);
          d.cyl(.41*r,.41*r,.03,p,1.49+1.8*r,6.4,timber,12);
        }
      } else if(kind===10) {
        for(let k=-2;k<=2;k++) {
          const p=x+k*.54;
          d.ball(.21,p,1.35,6.48,P.glass,1,.71,2.2,1);
          d.ball(.054,p+.08,1.42,6.86,P.black);
          d.box(.32,.09,.21,p,1.34,6.01,indigo);
        }
      } else if(kind===1) {
        for(let k=-3;k<=3;k++) {
          const p=x+k*.4;
          d.cyl(.027,.027,.99,p,1.21,6.41,timber,6);
          [P.leaf,plaster,P.wallPink].forEach((c,j)=>d.ball(.16,p,1.43+j*.3,6.41,c));
        }
      } else {
        for(let k=-1;k<=1;k++) {
          const p=x+k*.9,r=kind===2?.38:.23;
          d.cyl(r,.16,.34,p,1.21,6.44,kind===2?indigo:plaster,12);
          d.cyl(r*.88,r*.88,.025,p,1.55,6.44,kind===2?P.hay:P.pine,12);
          if(kind===2) for(const offset of [0,.08])
            beam(d,[p+offset,1.55,6.44],[p+.33+offset,2.13,6.44],.04,P.woodL);
        }
      }
      if([0,1,2,10].includes(kind))
        for(let k=-1;k<=1;k++) d.box(.94,.6,.06,x+k,2.47,7.17,cloth);
    }
    if(kind===4 || kind===7) {
      const height=h+(kind===4?6.6:4.05);
      top.cyl(.52,.91,height,half-1,0,-3,kind===4?P.stoneD:clay,12);
      for(let k=0;k<3;k++) top.cyl(.64,.64,.18,half-1,height-.35-k*.73,-3,timber,12);
    } else if(kind===11) {
      for(const k of [-1,1]) top.box(.19,2.4,.19,k*.74,h+2.6,0,timber);
      top.box(2.4,.22,2.2,0,h+2.76,0,cedar);
      top.cyl(.35,.54,.83,0,h+3.86,0,P.gold,10);
      top.cone(1.91,1.06,0,h+4.85,0,tiles[0],4,Math.PI/4);
    } else if(kind===8) {
      top.ball(.78,0,h+.94,6.43,P.pine,1,1,1,2);
      top.box(.07,1.32,.07,0,h+1.49,6.43,timber);
    }
  }

  // 用嵌石广场衔接斜穿的御道与东西两段街面。
  b.at(s.x-6,s.h,s.z+200);
  b.box(28,.23,21,0,-.1,0,P.pave);
  const square=b.detail();
  square.cyl(4.5,4.5,.045,0,.12,0,curb,32);
  square.cyl(4.2,4.2,.05,0,.13,0,P.stone,32);
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*2/5;
    square.cyl(1.16,1.16,.04,2.17*Math.sin(a),.16,2.17*Math.cos(a),gravel,12);
  }
  square.cyl(.84,.84,.04,0,.16,0,gravel,16);
  function street(x,z,length,angle) {
    b.at(s.x+x,s.h,s.z+z,angle);
    b.box(length,.22,21,0,-.16,0,gravel);
    b.box(length,.21,11,0,-.08,0,P.pave);
    const d=b.detail();
    for(const sign of [-1,1]) {
      d.box(length,.12,.38,0,.04,sign*5.62,curb);
      for(let j=1;j<length;j+=2) d.box(1.97,.08,1.15,j-length/2,.09,sign*6.39,j%3?P.stone:P.stoneD);
    }
  }
  for(const side of [-1,1]) {
    const start=-6+side*14, corner=side*170;
    street((start+corner)/2,200,Math.abs(corner-start),0);
    street(side*180,22,336,Math.PI/2);
    b.at(s.x+side*180,s.h,s.z+200);
    b.box(20,.24,20,0,-.1,0,P.pave);
    machiya(side*150,219,Math.PI,side>0?22:23);
    machiya(side*201,218,Math.PI,side>0?24:25);
    // 滨河町屋每三户一组，组间留出庭树和石灯笼的空间。
    for(let group=0;group<4;group++) {
      const mid=-104+group*84;
      for(let j=-1;j<=1;j++) {
        const i=26+(side>0?12:0)+group*3+j+1;
        machiya(side*(199+i%3),mid+j*24,-side*Math.PI/2,i);
      }
      b.at(s.x+side*211,s.h,s.z+mid);
      b.box(.52,1.58,67,0,-.1,0,plaster);
      b.box(.82,.2,67.3,0,1.48,0,tiles[1]);
      for(let j=-5;j<=5;j++) b.box(.68,1.54,.24,0,0,j*6.6,timber);
      for(const dz of [-36,-12,12,36]) {
        b.plant(dz>0?'pine':'round',s.x+side*201,s.h-.2,s.z+mid+dz,.78,group);
        b.at(s.x+side*195,s.h,s.z+mid+dz);
        for(let k=-2;k<=2;k++) b.ball(.96,k*1.35,.62,0,k%2?P.pineL:P.leaf,1,.92,.85,1);
      }
      stoneLantern(b,s.x+side*189,s.h,s.z+mid-36);
    }
    for(const row of [-1,1]) {
      const offset=(side>0?5:0)+(row>0?10:0);
      [29,48,67,95,115].forEach((u,j)=>{
        const i=offset+j;
        machiya(-6+side*u,200+row*(18+i%3),row>0?Math.PI:0,i);
      });
      // 院墙在组团间的石径处断开，通往护城河散步道。
      for(const [u,width] of [[48,57],[105,39]]) {
        b.at(s.x-6+side*u,s.h,s.z+200+row*28);
        b.box(width,1.62,.5,0,-.1,0,plaster);
        b.box(width+.24,.19,.82,0,1.52,0,tiles[0]);
        for(let j=0;j<=6;j++) b.box(.28,1.55,.62,width*(j/6-.5),0,0,timber);
      }
      b.at(s.x-6+side*81,s.h,s.z+200+row*21);
      const length=row<0?29:21;
      b.box(5,.18,length,0,-.09,row*(length-21)/2,P.stone);
      stoneLantern(b,s.x-6+side*17,s.h,s.z+200+row*8);
    }
  }
  signs.finish();
}
