/* 角色服装。所有尺寸均在原人物关节的局部坐标中，坐姿与站姿共用。 */
'use strict';

function wardrobeCatalog() {
  function suit(key,name,tag,text,colors,long=true,gloves=false) {
    const [coat,sleeve,pants,dark,accent,shoe]=colors.map(c=>col(c));
    return {key,name,tag,text,coat,sleeve,pants,dark,accent,shoe,long,gloves};
  }
  return [
    suit('jade','竹影侠客','国风','青绿交领短袍，配金边束腰、发簪和竹叶背纹。',[0x117e76,0x36a996,0x224450,0x152f3a,0xffd379,0x2d4250]),
    suit('sailor','白浪水手','航海','白色水手帽、深蓝披肩领和红领巾，背后绣有船锚。',[0xfff7e5,0xfff7e5,0x234b82,0x173462,0xe63339,0xefe8d8],false),
    suit('racer','赤焰车手','竞速','红黑连体赛服，配掀起面罩的头盔、方格袖章和 7 号背标。',[0xde2c25,0xe93728,0x252838,0x171c28,0xffedc9,0xcb2921],true,true),
    suit('alpine','极光雪客','滑雪','冰蓝绗缝夹克、紫色毛线帽、雪镜与橙色登山包。',[0x67d7e6,0x389bbc,0x344084,0x332457,0xff9137,0x6765a0],true,true),
    suit('western','暮野牛仔','西部','宽檐毡帽和红方巾，搭配皮马甲、牛仔裤与盘绳。',[0x9b512b,0xefd5a0,0x3e678a,0x562d21,0xf7bd51,0x86452c],false),
    suit('kimono','夜樱和服','日式','男款深靛蓝直身和服，配短发、浅色交领和低束角带。背后点缀银白樱纹，下摆绣有淡色落樱。',[0x23385b,0x30496b,0x192b46,0x101c31,0xbca16c,0xeee9de]),
    suit('aegean','爱琴月桂','古希腊','月桂金冠、象牙白褶衣和海蓝单肩披巾，配圆形肩扣与绑带凉鞋。',[0xfff4dc,0x2359ad,0xfff4dc,0x754023,0xf5b939,0xffc69a],false),
    suit('orbit','星轨远征','宇航员','白色舱外服搭配透明球形面罩、胸前控制盒和双罐生命维持背包。',[0xf0f4fc,0xdde8f3,0xe8edf4,0x233b5a,0xff7027,0xadbfd4],true,true),
    {key:'traveler',name:'海岛旅行者',tag:'原装',text:'黄色棒球帽、橙色短袖和背着卷毯的绿色旅行包。'},
    suit('kestrel','苍隼动力甲','自由飞行','双翼推进装甲。步行时按空格起飞，长按上升，松开悬停。W/S 前后，A/D 转向，Shift 加速，按住 C 下降着陆。',[0x2053a1,0xe2ebf2,0x253956,0x101d33,0x39f9ff,0x2866b5],true,true)
  ];
}

// 五瓣花同时用在发簪、袖面和衣摆。花心沿布面法向略微抬起。
function sakuraMotif(b,x,y,z,r,normal=1) {
  const silver=col(0xa7bdd5),white=col(0xe4ebf2);
  for(let j=0;j<5;j++) {
    const a=j*2*Math.PI/5;
    b.oval(x-Math.sin(a)*r*.56,y+Math.cos(a)*r*.56,z,r*.31,r*.51,r*.15,j%2?silver:white,a,10);
  }
  b.oval(x,y,z+normal*r*.14,r*.23,r*.23,r*.13,col(0xffbc43),0,10);
}

// 球冠与头盔共用半径和开口角，透明面罩单独绘制，跟随头部转动。
const helmetRadius=.681,visorAngle=1.04;
function makeVisor() {
  const glass=new THREE.SphereGeometry(helmetRadius,40,20,0,Math.PI*2,0,visorAngle);
  const mesh=new THREE.Mesh(glass,new THREE.MeshPhongMaterial({
    color:0x74c8f6,transparent:true,opacity:.23,depthWrite:false,shininess:65,specular:0xffffff
  }));
  mesh.name='宇航服面罩';
  mesh.rotation.x=Math.PI/2;
  mesh.position.set(0,.066,-.013);
  return mesh;
}

function outfitHat(b,{key,coat,dark,accent,sleeve},hair) {
  if(key==='boatman'){
    const straw=col(0xe5b762),rim=col(0x936136);
    b.cone(.91,.52,0,.244,0,straw,32);
    b.cyl(.91,.91,.044,0,.211,0,rim,32);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      beam(b,[0,.763,0],[.89*Math.sin(a),.26,.89*Math.cos(a)],.014,rim);
    }
    b.cyl(.097,.136,.064,0,.701,0,rim,16);
    b.seam([[-.51,.223,.12],[-.45,-.22,.153],[0,-.49,.16],[.45,-.22,.153],[.51,.223,.12]],.015,dark);
    return;
  }
  if(key==='kestrel') {
    b.profile([[-.48,.06],[-.41,.37],[-.18,.55],[.18,.56],[.4,.44],[.56,.08],[.56,0]],coat,1.06);
    b.oval(0,.013,.24,.56,.295,.39,dark,0,28);
    b.seam([[-.46,.06,.462],[0,-.033,.63],[.46,.06,.462]],.032,accent);
    b.bevel(.34,.15,.14,0,-.345,.394,sleeve);
    for(const s of [-1,1]){
      b.bevel(.144,.386,.32,s*.536,-.15,-.035,sleeve);
      b.bevel(.06,.221,.19,s*.603,-.06,-.035,accent);
      b.seam([[s*.38,.27,.382],[s*.26,.498,0],[s*.27,.31,-.426]],.042,sleeve);
    }
    return;
  }
  const white=col(0xfff7e6);
  if(key==='aegean') {
    b.oval(0,.219,-.062,.527,.336,.523,hair,0,28);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      b.oval(.389*Math.sin(a),.307,.404*Math.cos(a)-.042,.152,.13,.145,hair);
    }
    for(const s of [-1,1]) {
      const wreath=[];
      for(let j=0;j<13;j++) {
        const a=j*.227,x=s*.544*Math.sin(a),y=.247+.17*Math.cos(a),z=.545*Math.cos(a)-.045;
        wreath.push([x,y,z]);
        for(const d of [-1,1]) {
          b.add(new THREE.SphereGeometry(1,12,8),d>0?col(0xffdf62):accent,
            b.xf(x,y+d*.053,z,s*a,0,-s*d*.6,.126,.042,.026));
        }
      }
      b.seam(wreath,.018,accent);
    }
  } else if(key==='orbit') {
    const rim=helmetRadius*Math.sin(visorAngle),z=helmetRadius*Math.cos(visorAngle)-.013;
    b.add(new THREE.SphereGeometry(helmetRadius,40,28,0,Math.PI*2,visorAngle,Math.PI-visorAngle),
      coat,b.xf(0,.066,-.013,0,Math.PI/2));
    b.add(new THREE.TorusGeometry(rim,.054,10,48),dark,b.xf(0,.066,z));
    b.add(new THREE.TorusGeometry(rim+.011,.016,8,48),accent,b.xf(0,.066,z+.051));
    for(const s of [-1,1]) {
      b.oval(s*.637,.056,-.013,.095,.219,.213,dark);
      b.oval(s*.698,.056,-.013,.056,.147,.147,sleeve);
      b.oval(s*.744,.056,-.013,.017,.074,.074,accent);
    }
    b.bevel(.373,.126,.104,0,.045,-.665,dark);
    for(let j=-1;j<=1;j++) b.bevel(.064,.036,.013,j*.091,.091,-.719,col(0x6ad9ee));
  } else if(key==='kimono') {
    b.oval(0,.239,-.097,.55,.332,.535,hair,0,32);
    b.oval(-.103,.334,.316,.339,.127,.174,hair,.22,24);
    b.oval(.289,.297,.295,.195,.108,.151,hair,-.42,24);
  } else if(key==='jade') {
    b.oval(0,.27,-.065,.538,.31,.544,hair);
    b.oval(0,.535,-.2,.225,.197,.21,hair);
    b.cyl(.18,.206,.07,0,.456,-.2,accent,28);
    b.seam([[-.34,.48,-.18],[0,.54,-.18],[.32,.606,-.18]],.022,accent);
    b.oval(.326,.61,-.18,.06,.06,.06,coat);
    for(const s of [-1,1]) b.oval(s*.228,.303,.362,.269,.115,.106,hair,s*.38);
  } else if(key==='western') {
    b.oval(0,.267,-.04,.816,.066,.784,coat,0,36);
    b.oval(0,.44,-.054,.555,.22,.556,coat,0,32);
    b.cyl(.523,.562,.099,0,.317,-.054,dark,36);
    b.oval(0,.37,.504,.089,.082,.026,accent);
    for(const s of [-1,1]) b.oval(s*.212,.59,-.076,.202,.09,.397,coat,s*.18);
  } else if(key==='sailor') {
    b.oval(0,.44,-.08,.598,.203,.59,white,0,32);
    b.cyl(.551,.537,.147,0,.269,-.073,dark,40);
    b.cyl(.635,.556,.157,0,.397,-.073,white,40);
    b.cyl(.63,.624,.026,0,.513,-.073,dark,40);
    b.oval(0,.35,.475,.078,.072,.02,col(0xf7ba38));
    for(const s of [-1,1]) b.seam([[0,.34,-.61],[s*.097,.226,-.603],[s*.17,-.057,-.569]],.042,dark);
  } else if(key==='racer') {
    b.add(new THREE.SphereGeometry(1,40,18,0,Math.PI*2,0,1.83),coat,b.xf(0,.26,-.054,0,0,0,.607,.451,.625));
    b.oval(0,.102,-.345,.58,.407,.304,coat,0,28);
    for(const s of [-1,1]) {
      b.oval(s*.53,.029,-.071,.108,.249,.275,dark);
      b.oval(s*.598,.084,-.02,.049,.117,.14,accent);
      b.seam(Array.from({length:16},(_,i)=>[s*.147,.26+.446*Math.sin(i*.21),-.054+.606*Math.cos(i*.21)]),.032,accent);
    }
    b.oval(0,.323,.422,.54,.14,.221,dark,0,32);
    b.oval(-.07,.362,.514,.383,.041,.129,col(0x5bb9d8));
  } else {
    b.oval(0,.336,-.056,.573,.339,.588,dark,0,32);
    b.cyl(.579,.576,.139,0,.245,-.056,coat,40);
    b.cyl(.581,.581,.03,0,.31,-.056,white,40);
    b.oval(0,.692,-.055,.102,.097,.1,accent);
    for(const s of [-1,1]) {
      b.oval(s*.204,.36,.455,.236,.141,.095,accent,s*.1);
      b.oval(s*.204,.36,.486,.21,.11,.078,col(0x245072),s*.1);
      b.oval(s*.2-.041,.39,.558,.097,.017,.01,coat,.27);
    }
  }
}

function outfitBody(b,{key,coat,dark,accent,sleeve}) {
  const ivory=col(0xfff3ce),red=col(0xcc3124);
  const waist=key==='kimono'?[[1.239,.03],[1.27,.412]]:[[1.117,.03],[1.167,.437]];
  b.profile([...waist,[1.407,.417],[1.88,.48],[2.04,.47],[2.14,.31],[2.16,.01]],coat,.67);
  if(key!=='kimono') {
    b.profile([[1.12,.42],[1.16,.459],[1.253,.458],[1.28,.426]],dark,.7);
    b.bevel(.161,.11,.061,0,1.143,.319,accent);
  }
  b.oval(0,2.128,0,.354,.077,.256,dark);
  if(key==='kestrel'){
    b.cyl(.217,.236,.24,0,2.1,0,dark,12);
    for(const s of [-1,1]){
      b.bevel(.38,.32,.22,s*.203,1.72,.239,sleeve);
      b.seam([[0,1.72,.36],[s*.18,1.83,.36],[s*.38,1.94,.33]],.047,dark);
      b.seam([[0,1.72,.398],[s*.18,1.83,.398],[s*.38,1.94,.368]],.021,accent);
      b.bevel(.256,.747,.313,s*.222,1.386,-.34,dark);
      b.bevel(.183,.51,.095,s*.222,1.56,-.5,sleeve);
      for(let j=0;j<3;j++) b.box(.143,.044,.024,s*.222,1.646+j*.11,-.55,accent);
      b.cyl(.128,.087,.15,s*.222,1.324,-.375,accent,10);
      b.add(new THREE.BoxGeometry(.14,.8,.16),coat,b.xf(s*.47,1.883,-.387,0,0,-s*.51));
    }
    for(let i=0;i<3;i++) b.bevel(.55,.09,.093,0,1.32+.117*i,.27,dark);
    return;
  }
  if(key==='aegean') {
    // 披巾顺着胸背绕过一侧肩膀，束在腰间，骑乘时不垂进座椅。
    for(const s of [-1,1]) {
      for(let i=0;i<3;i++) {
        b.seam([[-.32,2.061,.151*s],[-.21,1.866+i*.057,.31*s],
          [.063,1.624+i*.071,.305*s],[.361,1.436+i*.07,.16*s]],.071,i===1?col(0x3478ca):sleeve);
      }
      b.seam([[-.299,2.111,.161*s],[-.183,2.025,.317*s],[.097,1.829,.361*s],[.37,1.643,.21*s]],.016,accent);
    }
    b.oval(-.376,2.031,0,.172,.113,.283,sleeve);
    b.oval(-.297,2.027,.289,.113,.113,.041,accent);
    b.oval(-.297,2.027,.327,.061,.061,.022,col(0x2ac6bc));
    b.profile([[1.192,.468],[1.289,.472],[1.35,.452]],accent,.718);
    b.profile([[1.242,.477],[1.293,.48]],sleeve,.719);
  } else if(key==='orbit') {
    b.cyl(.406,.445,.135,0,2.067,0,dark,36);
    b.cyl(.426,.441,.049,0,2.093,0,accent,36);
    b.bevel(.539,.392,.19,0,1.571,.351,dark);
    b.bevel(.464,.207,.046,0,1.719,.451,col(0x387a9f));
    for(let i=-1;i<=1;i++) {
      b.oval(i*.135,1.651,.455,.038,.037,.019,i?accent:ivory);
      b.bevel(.077,.027,.022,i*.12,1.815,.481,col(0x95efff));
    }
    b.bevel(.789,.881,.364,0,1.232,-.44,dark);
    b.bevel(.692,.778,.164,0,1.29,-.605,coat);
    b.bevel(.669,.095,.037,0,1.835,-.69,accent);
    for(let i=0;i<4;i++) b.bevel(.385,.029,.027,0,1.391+i*.067,-.692,dark);
    for(const s of [-1,1]) {
      b.cyl(.117,.117,.646,s*.371,1.352,-.499,sleeve,20);
      b.cyl(.121,.121,.092,s*.371,1.472,-.499,accent,20);
      b.seam([[s*.209,1.585,.418],[s*.336,1.408,.319],[s*.487,1.347,0],[s*.401,1.412,-.446]],.036,dark);
    }
  } else if(key==='kimono') {
    // 交领延伸到低束的角带，背后收成扁结。
    for(const s of [-1,1]) {
      const edge=[[s*.205,2.139,.18],[s*.192,2.035,.296],[0,1.857,.343+s*.019],[-s*.215,1.62,.249],[-s*.342,1.374,.153]];
      b.seam(edge,.059,dark);
      b.seam(edge.map(([x,y,z])=>[x-s*.035,y+.019,z+.043]),.024,ivory);
    }
    b.profile([[1.222,.454],[1.25,.473],[1.378,.473],[1.404,.45]],dark,.76);
    for(const y of [1.254,1.363]) b.profile([[y,.476],[y+.012,.476]],accent,.76);
    b.bevel(.284,.147,.074,0,1.312,-.367,sleeve);
    b.bevel(.086,.154,.086,0,1.312,-.382,dark);
    sakuraMotif(b,0,1.891,-.324,.109,-1);
  } else if(key==='jade' || key==='boatman') {
    b.profile([[1.28,.44],[1.38,.48],[1.47,.441]],dark,.73);
    b.profile([[1.373,.482],[1.401,.479]],accent,.735);
    for(const side of [-1,1]) {
      const collar=[[side*.207,2.149,.163],[side*.237,2.03,.287],[0,1.843,.337],[-side*.338,1.558,.217]];
      b.seam(collar,.051,dark);
      b.seam(collar.map(([x,y,z])=>[x,y+.026,z+.04]),.012,accent);
    }
    b.oval(.19,1.378,.34,.065,.084,.028,accent);
    b.seam([[-.166,1.47,-.286],[.024,1.755,-.339],[.16,2.043,-.292]],.012,accent);
    for(const s of [-1,1]) for(let j=0;j<2;j++)
      b.oval(-.04+s*.095+j*.08,1.65+j*.18,-.327,.034,.117,.014,accent,-s*.79);
  } else if(key==='sailor') {
    for(let j=0;j<3;j++) {
      const y=1.32+.117*j,r=.432+.012*j;
      b.profile([[y,r],[y+.055,r+.005]],dark,.702);
    }
    b.bevel(.704,.439,.125,0,1.665,-.296,dark);
    b.bevel(.617,.033,.014,0,1.702,-.362,ivory);
    for(const s of [-1,1]) {
      b.seam([[s*.32,2.095,.12],[s*.272,1.99,.276],[0,1.811,.339]],.076,dark);
      b.oval(s*.049,1.729,.354,.047,.135,.046,red,s*.28);
    }
    b.oval(0,1.85,.396,.068,.057,.051,red);
    b.seam([[-.137,1.899,-.372],[0,1.793,-.372],[.137,1.899,-.372]],.021,ivory);
    b.seam([[0,1.795,-.372],[0,1.916,-.372],[0,2.018,-.372]],.021,ivory);
    b.oval(0,2.009,-.372,.048,.046,.019,ivory);
  } else if(key==='racer') {
    b.seam([[0,1.272,.304],[0,1.788,.332],[0,2.122,.25]],.018,dark);
    for(const s of [-1,1]) {
      b.seam([[s*.36,2.043,.16],[s*.29,1.87,.268],[s*.03,1.706,.327]],.047,accent);
      b.seam([[s*.327,1.3,.184],[s*.385,1.585,.173],[s*.435,1.9,.139]],.066,dark);
    }
    b.bevel(.54,.547,.095,0,1.47,-.3,dark);
    b.seam([[.141,1.915,-.362],[-.134,1.915,-.362],[-.134,1.886,-.362]],.041,accent);
    b.seam([[-.134,1.89,-.362],[-.029,1.732,-.362],[.038,1.556,-.362]],.042,accent);
  } else if(key==='alpine') {
    for(let j=0;j<4;j++) b.oval(0,1.39+j*.18,0,.473+j*.015,.152,.363,coat);
    b.oval(0,2.103,0,.426,.115,.321,accent);
    b.seam([[0,1.276,.323],[0,1.652,.377],[0,2.102,.33]],.021,dark);
    for(const s of [-1,1]) b.seam([[s*.3,1.482,.307],[s*.341,1.85,.3],[s*.324,2.078,.18],[s*.32,1.979,-.382]],.062,dark);
    b.bevel(.767,.775,.356,0,1.289,-.431,accent);
    b.bevel(.622,.392,.167,0,1.374,-.596,dark);
    for(const s of [-1,1]) b.bevel(.081,.697,.061,s*.22,1.325,-.611,sleeve);
    b.bevel(.174,.063,.041,0,1.539,-.684,ivory);
  } else {
    b.bevel(.24,.696,.107,0,1.297,.287,sleeve);
    for(let j=0;j<3;j++) b.oval(0,1.423+j*.13,.345,.024,.024,.013,dark);
    b.oval(0,2.106,0,.353,.086,.29,red);
    b.seam([[-.278,2.07,.21],[0,1.863,.348],[.278,2.07,.21]],.064,red);
    for(const s of [-1,1]) {
      b.bevel(.19,.157,.055,s*.24,1.495,.264,dark);
      b.bevel(.21,.049,.059,s*.24,1.628,.269,accent);
    }
    for(let j=0;j<3;j++) b.add(new THREE.TorusGeometry(.24+j*.024,.019,6,40),accent,b.xf(0,1.709,-.338));
    b.seam([[.24,1.74,-.35],[.29,1.502,-.324],[.236,1.251,-.313]],.021,accent);
  }
}

function outfitSleeve(b,{key,sleeve,dark,accent},side) {
  if(key==='kestrel'){
    b.cyl(.154,.119,.46,0,-.41,0,dark,10);
    b.bevel(.396,.31,.436,side*.026,-.162,0,sleeve);
    b.box(.032,.065,.29,side*.22,-.101,0,accent);
    return;
  }
  if(key==='aegean') {
    b.profile([[-.425,.114],[-.266,.131],[-.061,.158],[.104,.024]],col(0xffc69a));
    b.profile([[-.176,.181],[-.064,.201],[.065,.16],[.119,.009]],side<0?sleeve:col(0xfff4dc),1.08);
    b.cyl(.158,.152,.054,0,-.282,0,accent,24);
    return;
  }
  if(key==='orbit') {
    b.profile([[-.419,.16],[-.22,.183],[-.04,.194],[.099,.156],[.13,.02]],sleeve,1.1);
    b.cyl(.193,.191,.068,0,-.28,0,accent,24);
    b.oval(side*.181,-.082,0,.027,.105,.106,dark);
    b.oval(side*.201,-.081,0,.023,.069,.07,col(0x5096dd));
    return;
  }
  if(key==='kimono') {
    b.profile([[-.43,.167],[-.346,.19],[-.064,.185],[.072,.155],[.12,.005]],sleeve,1.14);
    return;
  }
  b.profile([[-.425,.128],[-.35,.158],[-.07,.182],[.066,.151],[.12,.002]],sleeve,1.09);
  b.cyl(.172,.161,.076,0,-.414,0,dark,24);
  b.cyl(.171,.171,.025,0,-.343,0,accent,24);
  if(key==='racer') {
    for(let i=0;i<3;i++) for(let j=0;j<2;j++)
      b.box(.027,.067,.067,side*.183,-.172+.067*j,(i-1)*.067,(i+j)%2?dark:accent);
  }
  if(key==='sailor') b.cyl(.183,.183,.039,0,-.237,0,dark,24);
}
function kimonoCuff(b,{coat,sleeve,accent},side) {
  // 宽袖沿前臂延伸，袖摆跟着肘关节转动，不连接躯干。
  b.profile([[-.391,.201],[-.316,.219],[-.055,.18],[.068,.124],[.094,.005]],sleeve,1.21);
  b.profile([[-.413,.184],[-.4,.21],[-.327,.223]],coat,1.21);
  b.profile([[-.348,.224],[-.326,.224]],accent,1.21);
}
function outfitLeg(b,{key,pants,accent,dark},side) {
  if(key==='kestrel'){
    b.cyl(.195,.151,.59,0,-.52,0,pants,10);
    b.bevel(.089,.31,.231,side*.154,-.366,0,dark);
    return;
  }
  if(key==='aegean') {
    b.profile([[-.553,.217],[-.501,.227],[-.232,.22],[.087,.208]],pants,1.23);
    for(const s of [-1,1]) for(const x of [-.128,0,.128]) {
      const z=s*(x===0?.266:.215);
      b.seam([[x*.81,.055,z*.86],[x,-.228,z],[x,-.49,z]],.022,col(0xecd5a4));
    }
    b.profile([[-.552,.227],[-.505,.232]],accent,1.245);
    return;
  }
  if(key==='orbit') {
    b.profile([[-.601,.132],[-.497,.206],[-.24,.213],[.072,.218],[.093,.034]],pants,1.07);
    b.bevel(.101,.207,.214,side*.19,-.353,0,col(0xb0c4d5));
    b.cyl(.213,.212,.058,0,-.449,0,accent,24);
    return;
  }
  if(key==='kimono') {
    b.cyl(.099,.091,.57,0,-.55,0,dark,16);
    return;
  }
  b.profile([[-.61,.02],[-.55,.162],[-.271,.192],[-.04,.21],[.078,.183],[.098,.01]],pants,1.11);
  b.seam([[side*.208,-.011,0],[side*.19,-.297,.024],[side*.153,-.538,.018]],.014,accent);
  if(key==='alpine'||key==='western') b.bevel(.064,.205,.194,side*.179,-.391,0,dark);
}
function outfitBoot(b,{key,pants,shoe,dark,accent}) {
  if(key==='kestrel'){
    b.cyl(.204,.161,.49,0,-.45,0,shoe,10);
    b.cyl(.182,.182,.056,0,-.392,0,accent,10);
    b.bevel(.253,.241,.132,0,-.11,.154,dark);
    return;
  }
  if(key==='aegean') {
    b.profile([[-.448,.106],[-.258,.149],[-.075,.163],[.079,.066]],shoe);
    for(let j=0;j<2;j++) b.cyl(.162-j*.012,.156-j*.012,.045,0,-.251-j*.133,0,dark,22);
    for(const s of [-1,1]) b.seam([[s*.102,-.222,.109],[0,-.303,.151],[-s*.091,-.368,.096]],.015,dark);
    return;
  }
  if(key==='orbit') {
    b.profile([[-.455,.176],[-.224,.192],[-.018,.193],[.08,.058]],pants,1.08);
    for(let i=0;i<3;i++) b.cyl(.199,.199,.042,0,-.117-i*.079,0,dark,24);
    b.cyl(.201,.194,.075,0,-.405,0,accent,24);
    return;
  }
  if(key==='kimono') {
    b.cyl(.091,.082,.34,0,-.33,0,dark,16);
    b.cyl(.113,.106,.21,0,-.45,0,shoe,20);
    return;
  }
  b.profile([[-.45,.118],[-.346,.168],[-.136,.16],[.022,.16],[.104,.008]],pants,1.09);
  const high=key==='western'||key==='jade'||key==='alpine';
  b.cyl(.179,.176,high ? .289 : .1,0,-.445,0,high?shoe:dark,24);
  b.cyl(.184,.184,.032,0,high?-.188:-.38,0,accent,24);
}

// 腰带下方是一整幅环绕双腿的裙摆。以角度、离腰距离描述布料，
// 衣襟、滚边和樱纹都使用同一套坐标，迈步时随布面弯曲。
function makeKimonoSkirt(person,{coat,pants,dark,accent}) {
  const geo=new THREE.BufferGeometry(), points=[],colors=[],indices=[];
  const tau=2*Math.PI,segments=56;
  const vertex=(a,t,offset,color)=>{
    const angle=a+.55-.36*t;
    const x=Math.sin(angle),z=Math.cos(angle);
    const pleat=.011*Math.cos(12*angle+.8*t)+.005*Math.cos(18*angle);
    points.push({x,z,t,offset:offset+t*pleat});
    colors.push(color.r,color.g,color.b);
    return points.length-1;
  };
  const strip=(a,b,top,bottom,color,offset=0)=>{
    const n=Math.max(1,Math.ceil((b-a)*segments/tau));
    const rows=Math.max(1,Math.ceil((bottom-top)*12));
    for(let j=0;j<=rows;j++) for(let i=0;i<=n;i++) {
      const k=vertex(lerp(a,b,i/n),lerp(top,bottom,j/rows),offset,color);
      if(i && j) indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
    }
  };
  strip(0,tau,0,.86,coat);
  strip(0,tau,.86,.87,accent);
  strip(0,tau,.87,.96,pants);
  strip(0,tau,.96,.976,accent);
  strip(0,tau,.976,1,dark);
  // 斜向衣襟压在内层之上。
  strip(-.061,.065,0,.96,dark,.009);
  strip(-.025,.015,0,.96,accent,.014);
  const pink=col(0xa7bdd5),blush=col(0xeadde6);
  for(const [a,t,r] of [[-.91,.72,.075],[-.56,.79,.043],[2.62,.74,.069],[2.92,.66,.038]]) {
    for(let j=0;j<5;j++) {
      const phi=j*tau/5;
      const middle=vertex(a+Math.sin(phi)*r,t-Math.cos(phi)*r*.5,.023,pink);
      const first=points.length;
      for(let i=0;i<10;i++) {
        const u=.51+.51*Math.cos(i*tau/10),v=.31*Math.sin(i*tau/10);
        const k=vertex(a+2*r*(u*Math.sin(phi)+v*Math.cos(phi)),t-r*(u*Math.cos(phi)-v*Math.sin(phi)),.019,blush);
        if(i) indices.push(middle,k-1,k);
      }
      indices.push(middle,first+9,first);
    }
    const center=vertex(a,t,.03,accent);
    for(let i=0;i<8;i++) vertex(a+.4*r*Math.cos(i*tau/8),t+.2*r*Math.sin(i*tau/8),.029,accent);
    for(let i=0;i<8;i++) indices.push(center,center+1+i,center+1+(i+1)%8);
  }
  const pos=new THREE.BufferAttribute(new Float32Array(points.length*3),3);
  pos.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.86,0),1.65);
  const mesh=new THREE.Mesh(geo,PERSON_MAT);
  mesh.name='夜樱和服 · 连身裙摆';
  mesh.castShadow=mesh.receiveShadow=true;
  const legs=[person.legL,person.legR].map(leg=>({
    ...leg,thigh:new THREE.Vector3(),foot:new THREE.Vector3()
  }));
  const waist=new THREE.Vector3();
  function fit() {
    for(const {hip,knee,ankle,thigh,foot} of legs) {
      thigh.copy(knee.position).applyQuaternion(hip.quaternion).add(hip.position);
      foot.copy(ankle.position).applyQuaternion(knee.quaternion).applyQuaternion(hip.quaternion).add(thigh);
    }
    const [l,r]=legs, seated=Math.abs(l.hip.rotation.z)>.2;
    const chest=figureParts.get(person.group)[0].parent;
    for(let i=0;i<points.length;i++) {
      const {x,z,t,offset}=points[i];
      const lower=smoothstep(.35,1,t),sway=clamp(.5+.83*x,0,1);
      const lx=lerp(l.thigh.x,l.foot.x,lower),rx=lerp(r.thigh.x,r.foot.x,lower);
      const lz=lerp(l.thigh.z,l.foot.z,lower),rz=lerp(r.thigh.z,r.foot.z,lower);
      const spread=smoothstep(0,.56,t);
      const width=lerp(.448,(rx-lx)*.5+.246+.008*t,spread);
      const stride=Math.abs(lz-rz);
      const depth=.333+.024*t+spread*(.075*stride+.045);
      let px=x*(width+offset);
      let py=lerp(1.274,lerp(l.foot.y,r.foot.y,sway)+.128,t);
      let pz=z*(depth+offset)+spread*lerp(lz,rz,sway);
      if(seated) {
        // 骑跨时布料搭在膝上，中心收至鞍面，外侧沿小腿垂下。
        const side=smoothstep(.04,.88,Math.abs(x));
        const knee=lerp(l.thigh.y,r.thigh.y,sway);
        const hem=lerp(l.foot.y,r.foot.y,sway)+.13;
        const bend=smoothstep(0,.55,t);
        py=lerp(1.274,knee+.12+.1*z,bend)+lower*lerp(-.13,hem-knee-.12,side);
        pz=z*(depth+offset)+bend*lerp(lz,rz,sway)*(.53+.47*side);
      }
      if(chest!==person.group && t<.4) {
        waist.set(px,py-1.15,pz).applyQuaternion(chest.quaternion).add(chest.position);
        const weight=1-smoothstep(0,.4,t);
        px=lerp(px,waist.x,weight); py=lerp(py,waist.y,weight); pz=lerp(pz,waist.z,weight);
      }
      pos.setXYZ(i,px,py,pz);
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  }
  return {mesh,fit};
}

function dressKimono(group,item) {
  const person=figureModels.get(group);
  if(item.key==='kimono') {
    const skirt=person.skirt??=makeKimonoSkirt(person,item);
    group.add(skirt.mesh);
    skirt.fit();
  } else if(person.skirt) group.remove(person.skirt.mesh);
}

// 用游戏的同一套模型生成正、背两面缩略图。只在第一次打开衣服页时绘制。
function outfitThumbnails(renderer,models) {
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3.05,3.05,1.98,-1.98,.1,30);
  camera.position.set(0,2.6,10);
  camera.lookAt(0,1.76,0);
  const scale=renderer.isWebGPURenderer?Math.PI:1;
  const light=new THREE.DirectionalLight(0xfff3df,.83*scale);
  light.position.set(4,7,5);
  scene.add(light,new THREE.HemisphereLight(0xfffaff,0xf5d9c8,.73*scale));
  scene.background=new THREE.Color(0xdcebe9);
  const w=320,h=208, pixels=new Uint8Array(w*h*4);
  const target=new THREE.WebGLRenderTarget(w,h);
  useSRGB(target.texture);
  const previous=renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    return models.map(model=>{
      const front=model.clone(),back=model.clone();
      front.position.x=-1.04;
      front.rotation.y=.27;
      back.position.x=1.09;
      back.rotation.y=Math.PI-.31;
      back.scale.setScalar(.91);
      scene.add(front,back);
      renderer.render(scene,camera);
      const readback=renderer.isWebGPURenderer?renderer.readRenderTargetPixelsAsync(target,0,0,w,h):null;
      if(!readback) renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
      scene.remove(front,back);
      const image=document.createElement('canvas');
      image.width=w;image.height=h;
      const ctx=image.getContext('2d'),data=ctx.createImageData(w,h);
      if(readback) return readback.then(bytes=>{
        data.data.set(bytes);
        ctx.putImageData(data,0,0);
        return image;
      });
      for(let y=0;y<h;y++) data.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
      ctx.putImageData(data,0,0);
      return image;
    });
  } finally {
    renderer.setRenderTarget(previous);
    target.dispose();
  }
}

function createWardrobe(renderer,characters) {
  const items=wardrobeCatalog(),storageKey='youngfly.outfit';
  let current='traveler',thumbnails;
  const models=new Map();
  function modelFor(item) {
    if(!models.has(item.key)) {
      const model=buildPerson(new THREE.Group(),item.key==='traveler'?null:item);
      models.set(item.key,model.group);
    }
    return models.get(item.key);
  }
  function wear(item) {
    if(current===item.key) return;
    const model=modelFor(item),source=figureParts.get(model);
    const visor=model.getObjectByName('宇航服面罩');
    for(const character of characters) {
      figureParts.get(character).forEach((part,i)=>{part.geometry=source[i].geometry;});
      dressKimono(character,item);
      const head=character.getObjectByName('人物头部');
      const previous=head.getObjectByName('宇航服面罩');
      if(previous) head.remove(previous);
      if(visor) head.add(visor.clone());
    }
    current=item.key;
  }
  let saved;
  try { saved=window.localStorage?.getItem(storageKey); } catch { /* 本地文件可能禁用存储 */ }
  const initial=items.find(item=>item.key===saved);
  if(initial) wear(initial);
  return {
    items,
    get current(){return current;},
    equip(item) {
      wear(item);
      try { window.localStorage?.setItem(storageKey,current); } catch { /* 仍可在本局换装 */ }
    },
    preview(grid) {
      const slots=grid.querySelectorAll('canvas[data-outfit]');
      if(!slots.length) return;
      thumbnails??=outfitThumbnails(renderer,items.map(modelFor));
      slots.forEach((canvas,i)=>{
        const image=thumbnails[canvas.dataset.outfit??i];
        const paint=source=>canvas.getContext('2d').drawImage(source,0,0);
        if(renderer.isWebGPURenderer) image.then(paint).catch(console.error);
        else paint(image);
      });
    }
  };
}
