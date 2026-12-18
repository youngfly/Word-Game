/* 海岛图鉴。共用背包的放置规则和地图的落点，图鉴只补充解说。 */
'use strict';

function createGuide($, vehicles, map, summon, travel, samples, trexSite, wardrobe) {
  const places = {
    castle:['🏰','从山脚抬头看城墙和塔楼，登高可俯瞰山下的集镇。'],
    town:['🕰️','在集市寻找钟楼，再沿街走到教堂。'],
    village:['🏘️','乡间住宅散布在林地边缘，向北可见风车。'],
    windmill:['🌬️','风车立在村庄和小镇之间的坡地上。'],
    rome:['🏛️','沿着引水桥寻找古城的神庙、凯旋门和椭圆斗兽场。'],
    lakeVillage:['🏡','镜湖西岸的一排木屋，隔湖可望见火箭发射塔。'],
    launch:['🚀','按 H 观测发射，留意廊桥收回、发动机点火和升空后的尾迹。'],
    pagoda:['🛕','中式建筑群西院的宝塔，沿南侧坡道可到园林月洞门。'],
    garden:['🏮','听荷堂两侧是听松池和映枫池。出月洞门，沿青石路往东，可到祈年殿南面的涵月池石桥。'],
    qiniandian:['🔵','沿圜坛仰望三重蓝瓦屋檐，近看和玺彩画与匾额。'],
    haiyan:['⛲','海晏堂前排列着十二生肖，正午可看兽首一起喷水。'],
    dashuifa:['⛲','远瀛观前的喷泉群，找找十狗逐鹿和十三级喷水塔。'],
    japan:['🏯','跨过护城河，沿樱花御道游览枯山水、池泉、苔庭和神社。'],
    inari:['⛩️','朱红鸟居沿白笠山南坡折返，尽头是石狐守候的奥社。'],
    machu:['🧱','梯田环绕山脊上的石城，沿台阶寻找太阳神殿。'],
    moai:['🗿','十五尊摩艾面向岛内，其中一尊戴着红色石冠。'],
    maya:['🐍','从蛇头之间登上九层台基，顶端坐落着一座神庙。'],
    mesa:['🪨','石城建在赤岩峡谷的台地上，崖壁下方是河谷。'],
    farm:['🌾','沿谷仓和筒仓旁的田埂走，可以找到小麦、玉米和南瓜藤。'],
    runway:['🛫','跑道旁有机库与塔台，靠近停放的载具按 F 使用。'],
    harbor:['⚓','码头连接仓库和栈桥，轮船停靠在港内。'],
    jetDock:['🛟','从港口东侧栈桥上快艇，沿海岸探索小岛。'],
    lighthouse:['🗼','从海上返航时，可用岸边的高塔辨认方向。'],
    desert:['🔺','胡夫、哈夫拉和孟卡拉三座金字塔沿吉萨高原依次展开。'],
    sphinx:['🦁','狮身人面像卧在金字塔群附近，侧面可见前爪和长长的狮身。'],
    karnak:['🏛️','穿过塔门进入大多柱厅，在柱列间观察明暗变化。'],
    luxor:['🏺','沿狮身像大道走向神庙，寻找入口的巨像。'],
    simbel:['🗿','四尊巨像守在岩壁前，近看倒落的头冠和门楣上的日神龛。'],
    mogao:['🪷','赤岩峡谷上游，赭红袈裟的弥勒倚坐于彩绘穹窿下，双足踏莲。'],
    longmen:['🪷','峡谷中段，卢舍那大佛垂目含笑，弟子、菩萨与护法分立两侧。'],
    yungang:['🪷','峡谷下游，露天大佛偏袒右肩，沿肩带看细密的衣纹与石刻。'],
    mosque:['🕌','翡翠湖心的白色穹顶大殿，四座宣礼塔环绕花石庭院。可乘船在正门前的石台靠岸，也可从地图直接抵达。'],
    savanna:['🛖','茅草屋散布在稀树草原，屋外可以看见随风起伏的草浪。']
  };
  const tips = {
    board:'↑ 蹬板，左右压刃，空格刹车。离开雪区自动收板。',
    plane:'↑ 拉升，↓ 俯冲，Shift 加速，F 降落。',
    car:'↑ 前进，↓ 制动或倒车，Shift 加速，空格刹车。',
    moto:'按住 Shift 加速，车尾会喷出尾焰。',
    jetboat:'用方向键转弯，Shift 加速。遇到浅滩请绕行。',
    ship:'需要较深的水域，进港时提前按空格减速。',
    heli:'↑↓ 控制高度，Shift 前进，空格后退，F 落地。',
    horse:'↑ 前进，↓ 后退，Shift 奔跑，空格停下。'
  };
  const rides = vehicles.map(v=>({...v,tag:v.id==='board'?'雪地装备':'可召唤',text:v.rule+'。'+tips[v.id]}));
  rides.push(
    {icon:'🪂',name:'滑翔伞',tag:'自动装备',text:'从高处跳下时自动开伞。飞机或直升机离地至少 15 米时按 P 跳伞，落地自动收伞。'},
    {icon:'⛵',name:'湖上游船',tag:'观景',text:'在湖边可以观赏水上游船。想自己驾驶，可在岸边召唤摩托快艇。'}
  );
  const buildings=[], terrain=[];
  const natural = {
    beach:['🏖️','海岸','沙带沿着海岸伸展，从浅水到外海，海色逐渐变深。'],
  };
  for(const site of map.destinations) {
    const {id,name,x,z}=site;
    if (id.startsWith('ski')) {
      terrain.push({site,name,icon:'🏔️',tag:'雪山',text:SNOW_PEAKS[SKI_STARTS.indexOf(site)]===FUJI
        ?'白笠山的圆锥形山体覆盖着连片白雪。按 F 穿板，沿雪坡下滑。'
        :'雪线上方适合滑雪，按 F 穿板。下滑时可看到扬起的雪粉。'});
    } else if(natural[id]) {
      const [icon,tag,text]=natural[id];
      terrain.push({site,name,icon,tag,text});
    } else {
      const [icon,text]=places[id]||['📍',name];
      buildings.push({site,name,icon,tag:districtAt(x,z).name,text});
    }
  }
  GIZA.forEach((p,i)=>buildings.push({
    name:p.name,icon:'🔺',tag:'吉萨高原',site:{...p,arrivalRadius:p.base/2+26},
    text:'塔高约 '+p.height.toFixed(1)+' 米。'+['三座中最大的一座，位于金字塔群东北端。','位于三座金字塔中间，向东北能望见胡夫金字塔。','位于西南端，规模最小，从这里可以回望另外两座金字塔。'][i]
  }));
  const avenue={name:'狮身像大道',x:AVENUE.x,z:AVENUE.z,arrivalRadius:5};
  buildings.push({name:avenue.name,icon:'🦁',tag:'非洲',site:avenue,text:'沿着两排石像向北通往卡纳克神庙，向南可到卢克索神庙。'});
  function landscape(point, name, icon, tag, text, radius=18) {
    terrain.push({name,icon,tag,text,site:{x:point.x,z:point.z,name,arrivalRadius:radius}});
  }
  LAKES.forEach((lake,i)=>landscape(lake,lake.name,'💧','湖泊',i
    ?'白色的湖上清真寺坐落在湖心，湖水从南岸继续奔向大海。'
    :'湖水从北侧雪山流入，向南进入赤岩峡谷。东西两岸分别是发射塔和湖畔小屋。',lake.r*1.12));
  landscape(STEPPE,STEPPE.name,'🌼','草甸','高地上野花与草叶交错，山脊上可以找到马丘比丘。');
  landscape(SAVANNA,SAVANNA.name,'🌾','草原','树木间隔开阔，风吹过时能看到草浪掠过村寨。');
  landscape(JUNGLE,'热带雨林','🌴','森林','浓密树冠包围玛雅金字塔，林中偶尔响起雷声。');
  FORESTS.forEach((p,i)=>landscape(p,p.name,'🌲','森林',[
    '山地城堡西侧成片的云杉，尖塔般的树冠沿山坡起伏。',
    '宽阔的树冠连成绿带，向南逐渐过渡到沙地。',
    '松林沿山坡延伸，再往南是红色岩层。'
  ][i]));
  landscape(CANYON,CANYON.name,'🏜️','峡谷','河道切过层叠的红色岩壁，连接镜湖与翡翠湖。');
  landscape(DESERT,'吉萨沙丘','🐪','沙漠','近看沙粒和风积波纹，强风会把地面的沙尘卷起。',280);
  landscape(VOLCANO,'火山岛','🌋','离岛','主岛东北方的火山岛。按 E 触发喷发，在山脚观察火山口。',VOLCANO.r+45);
  const [x,z]=RIVER_SEGS[0][0];
  landscape({x,z},'雪山河源','🏞️','河流','从云霁雪山顺流而下，经过镜湖、赤岩峡谷和翡翠湖，最后汇入海湾。',RIVER_HW+14);
  terrain.push(
    {name:'近海与深海',icon:'🌊',tag:'海洋',text:'沿岸浅水明亮，外海偏深蓝。轮船适合驶向深水，快艇可以探索较窄的水道。'},
    {name:'平原草地',icon:'🌱',tag:'平原',text:'道路和建筑之间生长着矮草与小花，可步行或骑马穿过。'}
  );

  const weather = [
    ['☀️','晴天','全岛','光照随时间变化，适合从空中观察岛屿和海岸线。'],
    ['☁️','流云','高空','云层会随时间移动，飞行时能近距离观察。'],
    ['🌧️','降雨','全岛','每隔 38 至 88 秒重新抽取天气，有 36% 的概率下雨。雨丝会随风倾斜。'],
    ['🌦️','海上降雨','海洋','出海后可能遇到阵雨，雨势加大时请留意海上风暴。'],
    ['⛈️','海上大风暴','外海','乌云、暴雨与雷电伴随大浪。强风会使船偏航，驶向浅水区可以避开强风浪。'],
    ['🌪️','海上龙卷风','外海','部分风暴会出现水龙卷，海面飞沫沿漏斗向上旋转。靠近时会受到旋转气流影响。'],
    ['⛈️','局地雷暴','热带雨林','雨林有自己的雷暴，留意树冠上方的闪电和随后的雷声。'],
    ['🍃','风与气流','全岛','观察树冠、草叶和樱花花瓣的运动。跳伞时也会随风漂移。'],
    ['🌪️','沙尘暴','吉萨沙漠','风从沙丘表面扬起沙粒，风力增强时远处的金字塔会隐入沙尘。'],
    ['🌨️','飘雪','雪山','雪花在山间飘落，入夜后亮度降低。'],
    ['❄️','雪崩','雪山现象','雪块偶尔沿山坡滚落，带起雪雾。玩家不会因此受伤。'],
    ['🌅','昼夜交替','时间','点击左上角时钟，拖动时针最多快进 48 小时，天色和天气也会随之变化。'],
    ['🌋','火山喷发','火山岛现象','关闭图鉴后按 E 触发火山喷发，观察喷出的熔岩和烟尘。']
  ].map(([icon,name,tag,text])=>({icon,name,tag,text}));
  // 林木和作物使用场景中的实际植株。草花在走近后分块生成，定位到有代表性的草地。
  const habitats={
    grass:{x:SITE.runway.x+27,z:SITE.runway.z},
    savannaGrass:scaleRegion({x:980,z:1545}),
    flower:scaleRegion({x:945,z:-1400})
  };
  const plants=[
    ['pine','🌲','松杉','针叶乔木','深绿的枝叶层层向上收拢，树梢颜色较浅，远看像一座尖塔。'],
    ['sugi','🌲','日本柳杉','针叶乔木','沿千本鸟居的弯道生长，笔直的树干在参道两旁排开。'],
    ['cypress','🌲','柏树','针叶乔木','树冠窄而挺拔。除了野外，祈年殿外的御道两侧也能看到。'],
    ['round','🌳','圆冠阔叶树','阔叶乔木','枝条从主干向四周伸展，深浅不一的叶簇拼成宽圆的树冠。'],
    ['birch','🌳','白桦','阔叶乔木','浅白色树干上有深色横纹，细枝斜向上伸，叶簇之间透着天光。'],
    ['maple','🍁','红枫','阔叶乔木','村庄附近的橙红色树冠很显眼，可以和周围的绿叶树对照观察。'],
    ['willow','🌿','垂柳','水岸乔木','枝叶从树冠边缘低垂下来，沿河岸、湖畔和园林水边都能找到。'],
    ['acacia','🌳','金合欢','草原乔木','树干向外分叉，扁平的树冠像一把撑开的伞。'],
    ['datePalm','🌴','椰枣树','吉萨绿洲','在沙漠泉眼周围成簇生长，弯垂的羽状长叶下挂着金橙色果串。'],
    ['palm','🌴','椰子树','海岸棕榈','树干带有一圈圈环纹，长叶从顶端向外弯成两层弧线。'],
    ['jungle','🌴','雨林乔木','热带雨林','粗壮的树干托起宽大的树冠，抬头可以看到垂下的藤蔓。',14],
    ['bush','🌺','开花灌木','热带雨林','在高大乔木下寻找低矮的绿丛，枝头点缀着粉红和黄色的花。',5],
    ['cherry','🌸','山野樱树','观花乔木','粉色花簇散布在林缘，天守阁与中式园林外围都能遇见。'],
    ['sakuraWhite','💮','白樱','天守阁','浅白花簇与城墙相映。站在树下，可以看到白色花瓣随风飘落。'],
    ['sakuraPink','🌸','粉樱','天守阁','沿御道和护城河分布，粉色落花会随风飘向路面与水面。'],
    ['bamboo','🎋','竹子','北门竹林','从中式建筑群北门沿石径入林，可以看到成片竹梢随风摇动。',0],
    ['lotus','🪷','荷花','水生植物','中式园林九曲桥旁，圆形荷叶浮在池面，粉色花朵高出叶片。',6],
    ['grass','🌱','平原青草','草本植物','走近草地可以看清一簇簇细长的草叶，风吹过时叶尖会弯向一侧。',2],
    ['savannaGrass','🌾','稀树草原草丛','草本植物','开阔草原上的草叶偏黄绿，远看时成片起伏，形成草浪。',2],
    ['flower','🌼','高地野花','草本植物','在草叶间寻找淡紫、粉色、乳白和黄色的小花，花盘随风轻轻摆动。',2],
    ['corn','🌽','玉米','农作物','高大的茎秆两侧伸出长叶，果穗长在叶片与茎秆之间。',9],
    ['wheat','🌾','小麦','农作物','细长的麦秆上缀着金色麦穗，成熟的麦田会随风起伏。',9],
    ['pumpkin','🎃','南瓜','农作物','顺着地面上的藤蔓看，宽叶下藏着橙色的南瓜。',9]
  ].map(([kind,icon,name,tag,text,arrivalRadius=10])=>{
    const point=samples[kind] || habitats[kind];
    const site=point && {name:name+'观察点',x:point.x,z:point.z,arrivalRadius};
    return {kind,icon,name,tag,text,site};
  });
  const animals=[
    {icon:'🦖',name:trexSite.name,tag:'镜湖东岸',site:trexSite,
      text:'沿湖岸往返巡游，身高约为旅行者的四倍。留意它转弯时摆动的长尾。'},
    {icon:'🐎',name:'马',tag:'可骑乘',
      text:'初始位置在机场跑道东侧。靠近按 F 上马，按住 Shift 奔跑。也可以在载具图鉴里召唤。'}
  ];
  const tabs=[
    ['🚗','载具',rides,'选择载具查看使用条件，确认后召唤到身边。'],
    ['🏛️','建筑',buildings,'选择地标查看介绍，点击前往可传送到附近。'],
    ['🏔️','地貌',terrain,'选择地貌了解环境，带定位图的条目可以直接前往。'],
    ['🌤️','天气',weather,'了解岛上的天气、昼夜变化与自然现象。'],
    ['🌿','植物',plants,'选择植物查看辨认特征，点击「前往观察」可到达附近。'],
    ['🦋','动物',animals,'查看动物的活动地点与习性。选择霸王龙可前往镜湖东岸观察。'],
    ['👕','衣服',wardrobe.items,'点击任意套装立即换装。左侧为正面，右侧为背面。']
  ];
  const panel=$('bag'), nav=$('guideNav'), grid=$('bagGrid'), action=$('bagYes');
  const detail=$('bagAsk'), locator=$('guideLocator');
  let selected, pressed, entries;
  function describe(title,text) {
    detail.innerHTML='<b>'+title+'</b>'+text;
  }
  function showTab(index) {
    const [,title,items,hint]=tabs[index];
    entries=items;
    selected=pressed=null;
    nav.innerHTML=tabs.map(([icon,name,list],i)=>
      '<button data-tab="'+i+'" aria-pressed="'+(i===index)+'"><span>'+icon+'</span>'+name+'<small>'+list.length+'</small></button>'
    ).join('');
    const dressing=items===wardrobe.items;
    if(dressing) grid.classList.add('dressing');
    else grid.classList.remove('dressing');
    grid.innerHTML=items.map((entry,i)=>{
      const picture=dressing?'<canvas width="320" height="208"></canvas>':'<span>'+entry.icon+'</span>';
      return '<button data-entry="'+i+'" aria-pressed="'+(dressing && entry.key===wardrobe.current)+'">'+picture+
        '<b>'+entry.name+'</b><small>'+entry.tag+'</small></button>';
    }).join('');
    if(dressing) {
      pressed=grid.querySelector('[aria-pressed=true]');
      wardrobe.preview(grid);
    }
    grid.scrollTop=0;
    describe(title+' · '+items.length+' 项',index===3 && $('daynight').textContent
      ? '当前：'+$('daynight').textContent+'。'+hint : hint);
    action.classList.add('hidden');
    locator.classList.add('hidden');
  }
  const guide={
    get visible() { return !panel.classList.contains('hidden'); },
    toggle() {
      panel.classList.toggle('hidden');
      if(this.visible) {
        showTab(0);
        $('guideClose').focus();
      } else selected=null;
      return this.visible;
    }
  };
  nav.addEventListener('click',e=>{
    const btn=e.target.closest('[data-tab]');
    if(btn) {
      const index=Number(btn.dataset.tab);
      showTab(index);
      nav.children?.[index].focus();
    }
  });
  grid.addEventListener('click',e=>{
    const btn=e.target.closest('[data-entry]');
    if(!btn) return;
    pressed?.setAttribute('aria-pressed','false');
    pressed=btn;
    pressed.setAttribute('aria-pressed','true');
    selected=entries[btn.dataset.entry];
    const {name,rule,text,site,id}=selected;
    if(entries===wardrobe.items) {
      wardrobe.equip(selected);
      describe('已穿戴 · '+name,text);
      return;
    }
    describe(name,(rule ? rule+'。' : '')+text);
    if(site) {
      locator.classList.remove('hidden');
      map.drawLocator(locator,site);
    } else locator.classList.add('hidden');
    if(site || id) {
      action.textContent=entries===plants || entries===animals?'前往观察':site?'前往':id==='board'?'穿上':'召唤';
      action.classList.remove('hidden');
    } else action.classList.add('hidden');
  });
  action.addEventListener('click',()=>{
    if(!selected) return;
    const {site,id}=selected;
    if(site) {
      guide.toggle();
      travel(site);
    } else if(id) summon(id);
  });
  $('guideClose').addEventListener('click',()=>guide.toggle());
  panel.addEventListener('keydown',e=>{
    if(e.key!=='Tab') return;
    const first=$('guideClose');
    const last=action.classList.contains('hidden') ? grid.lastElementChild : action;
    if(e.shiftKey ? e.target===first : e.target===last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });
  panel.addEventListener('click',e=>{ if(e.target===panel) guide.toggle(); });
  return guide;
}
