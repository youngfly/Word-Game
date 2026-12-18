// 在 Node 中用项目自带的 Three.js 验证场景与碰撞，无需浏览器或 npm 依赖。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const files = [...read('index.html').matchAll(/<script src="([^"]+_v1\.0\.js)"/g)]
  .map(match => match[1]).filter(name => name !== 'js/core/game_v1.0.js');
const run = new Function('THREE','assert',files.map(read).join('\n')+'\n'+verify.toString()+'\nverify();');
run(require('../js/lib/three.min.js'),assert);

function verify() {
  THREE.ColorManagement.legacyMode = false;
  assert.equal(WORLD,10000);
  assert.equal(CELL,15.625);
  assert.ok(H.every(Number.isFinite));
  // 与扩建前相同的 5 米网格。海岸线内面积与扣除湖河的陆地分别比较。
  let main=0, isle=0, dry=0, rapa=0;
  for (let z=-HALF; z<HALF; z+=5) for (let x=-HALF; x<HALF; x+=5) {
    const h=getHeight(x,z);
    if (h<=0) continue;
    if (Math.hypot(x-RAPA.x,z-RAPA.z)<460) { rapa+=25; continue; }
    if (Math.hypot(x-VOLCANO.x,z-VOLCANO.z)<VOLCANO.isle) isle+=25;
    else main+=25;
    if (h>waterLevelAt(x,z)) dry+=25;
  }
  for (const [area,old] of [[main,4846675],[isle,567575],[dry,5069925]]) {
    assert.ok(Math.abs(area/(4*old)-1)<0.005,'面积偏离四倍目标 '+area);
  }
  assert.ok(rapa>75000 && rapa<280000,'摩艾岛面积异常');
  console.log('主岛、火山岛、摩艾岛、净陆地面积（平方米）',main,isle,rapa,dry+rapa);
  const zones = {
    欧洲: ['castle','town','village','windmill','rome','lakeVillage'],
    亚洲: ['machu','garden','japan','pagoda','haiyan','dashuifa','launch'],
    美洲: ['moai','maya','mesa','farm','runway','harbor','lighthouse'],
    非洲: ['desert','karnak','luxor','simbel','mosque','savanna','beach']
  };
  for (const [zone,ids] of Object.entries(zones)) for (const id of ids) {
    const {x,z}=SITE[id];
    assert.equal(districtAt(x,z).name,zone,id);
    assert.ok(getHeight(x,z)>waterLevelAt(x,z),id+' 中心被淹');
  }
  RIVER.forEach(({x,z,s},i)=>{
    if (i) assert.ok(s<=RIVER[i-1].s,'河面逆坡 '+i);
    if (i) assert.ok(RIVER[i-1].s-s<=RIVER_MAX_DROP+1e-6,'局部落差过大 '+i);
    assert.ok(waterLevelAt(x,z)-getHeight(x,z)>3,'河床过浅 '+i);
  });
  const peaks=SNOW_PEAKS.map(()=>-Infinity);
  let bare=0;
  for(let i=0;i<H.length;i++) {
    if(H[i]<140) continue;
    const x=i%N1*CELL-HALF,z=Math.floor(i/N1)*CELL-HALF;
    const j=SNOW_PEAKS.findIndex(m=>Math.hypot((x-m.x)/m.rx,(z-m.z)/m.rz)<1);
    if(j<0) bare=Math.max(bare,H[i]);
    else peaks[j]=Math.max(peaks[j],H[i]);
  }
  assert.ok(peaks[1]>400 && peaks[2]>400 && peaks.every(h=>h>bare));
  console.log('三座雪峰与其他地形最高点',peaks.map(Math.round),Math.round(bare));
  assert.ok(snowCover(RIVER[0].x,RIVER[0].z)>.38 && RIVER.at(-1).s===SEA);
  for(let i=1;i<RIVER.length;i++) {
    const p=RIVER[i-1],q=RIVER[i];
    if(p.seg!==q.seg) {
      assert.equal(p.s,LAKES[p.seg].level);
      assert.equal(p.s,q.s);
      continue;
    }
    const x=(p.x+q.x)/2,z=(p.z+q.z)/2;
    assert.ok(Math.abs(waterLevelAt(x,z)-(p.s+q.s)*.5)<.05,'水面插值 '+i);
  }
  const scene = new THREE.Scene();
  const terrain=buildTerrain(scene);
  buildWater(scene);
  buildLakes(scene);
  const river=buildRiver(scene);
  river.update(1);
  const foam=scene.getObjectByName('河湖相连 · 漂沫').geometry;
  const samples=foam.attributes.position.array.slice();
  river.update(2);
  assert.ok(foam.drawRange.count>1000 && samples.some((v,i)=>v!==foam.attributes.position.array[i]));
  const trees = buildTrees(scene,terrain);
  const {places, mills, buildingDetails, waterClock,waterworks} = buildLandmarks(scene);
  for(const name of ['作物 · 玉米','作物 · 麦穗','作物 · 南瓜']) {
    const plants=scene.children.filter(m=>m.name===name);
    assert.ok(plants.reduce((n,p)=>n+p.count,0)>250,name);
  }
  assert.equal(waterworks.paths.length,3+10+8+2*(13*9+1));
  waterworks.update(2,SITE.dashuifa);
  assert.ok(scene.getObjectByName('大水法 · 石龛跌水与双塔').visible);
  waterworks.update(3,SITE.runway);
  assert.ok(!scene.getObjectByName('大水法 · 石龛跌水与双塔').visible);
  console.log('河湖连通、三种作物和大水法喷水检查通过');
  const court=SITE.haiyan;
  assert.equal(ZODIAC.map(v=>v.name).join(''),'鼠牛虎兔龙蛇马羊猴鸡狗猪');
  assert.equal(waterClock.jets.length,12);
  const spraying=hour=>{
    waterClock.update(hour,0.5,court);
    return waterClock.jets.flatMap(({stream},i)=>stream.visible?[i]:[]);
  };
  for (let i=0;i<12;i++) {
    assert.deepEqual(spraying((23+i*2)%24),[i]);
    const {x,z,yaw}=ZODIAC[i];
    const {stream}=waterClock.jets[i];
    const start=stream.geometry.parameters.path.v0;
    assert.ok(Math.abs(start.x-x-1.14*Math.sin(yaw))<1e-5);
    assert.ok(Math.abs(start.z-z-1.14*Math.cos(yaw))<1e-5);
    const end=stream.geometry.parameters.path.v2;
    assert.ok(Math.abs(end.x)<7.5+(end.z-6)*9.5/26 && end.z<38 && end.z>6);
  }
  assert.deepEqual(spraying(0),[0]);
  assert.equal(spraying(12).length,12);
  assert.equal(spraying(12.24).length,12);
  assert.deepEqual(spraying(12.25),[6]);
  assert.equal(mills.length,3);
  assert.ok(buildingDetails.length);
  assert.ok(GLOW.p.every(Number.isFinite));
  scene.traverse(obj => {
    if (!obj.geometry) return;
    for (const attr of Object.values(obj.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    if (obj.instanceMatrix) assert.ok(obj.instanceMatrix.array.every(Number.isFinite));
  });

  const grid = buildObstacleGrid(places,trees.obstacles);
  for (const {x,h,z} of SITES) trees.update(new THREE.Vector3(x,h+10,z),grid);
  const cover=terrain.geometry.attributes.cover;
  let snowVertices=0;
  for(let i=0;i<H.length;i++) {
    const x=i%N1*CELL-HALF,z=Math.floor(i/N1)*CELL-HALF;
    if(Math.hypot(x-FUJI.x,z-FUJI.z)>FUJI.rx || H[i]<snowLine(FUJI,x,z)) continue;
    assert.equal(cover.getZ(i),1,'白笠山雪线以上应完全覆雪');
    assert.equal(cover.getY(i),0,'白笠山雪面露出岩层');
    assert.ok(!grid.solid(x,z),'白笠山雪面残留碰撞 '+[x,z]);
    snowVertices++;
  }
  assert.ok(snowVertices>0);
  for(const peak of SNOW_PEAKS) {
    const p=scene.getObjectByName(peak.name+' · 片岩').geometry.attributes.position;
    if(peak===FUJI) for(let i=0;i<p.count;i++)
      assert.equal(snowCover(p.getX(i),p.getZ(i)),0,'白笠山岩石侵入雪面');
  }
  console.log('白笠山雪面覆雪、岩石边界及碰撞检查通过',snowVertices);
  const lion=scene.getObjectByName('吉萨 · 狮身人面像');
  assert.ok(lion);
  const size=new THREE.Box3().setFromObject(lion).getSize(new THREE.Vector3());
  assert.ok(size.x>size.y*3.4 && size.x>100 && size.x<112 && size.z<32,'卧狮比例或朝向错误');
  assert.ok(grid.solid(SPHINX.x,SPHINX.z),'卧狮缺少碰撞');
  assert.ok(grid.solid(SPHINX.x+40,SPHINX.z+8),'前爪缺少碰撞');
  assert.ok(!grid.solid(SPHINX.x+40,SPHINX.z),'两爪之间应可步行');
  const blocked = (id,x,z) => grid.solid(SITE[id].x+x,SITE[id].z+z);
  for (let z=SITE.garden.z+64;z<=court.z-52;z++)
    assert.ok(!grid.solid(SITE.garden.x,z),'月洞门至海晏堂受阻 '+z);
  for (let z=court.z-52;z<=court.z+52;z++)
    assert.ok(!grid.solid(court.x-45,z),'池前步道受阻 '+z);
  assert.ok(grid.solid(court.x-23,court.z),'前池缺少碰撞');
  assert.ok(grid.solid(court.x+15,court.z),'海晏堂缺少碰撞');
  console.log('海晏堂入口、池前步道、生肖轮换与正午齐喷检查通过');
  const dock = {x:SITE.harbor.x+10,z:SITE.harbor.z+131,yaw:0};
  const ship = createShip(scene,grid,dock);
  for (let m=0;m<=300;m++) assert.ok(ship.canFloat(dock.x,dock.z+m,0),'出港受阻 '+m);
  // 复用汽车的车身尺寸、坡度、水深和碰撞判断，忽略临时停放的其他载具。
  const car = createVehicle(scene,grid,SITE.runway,{},CAR_DIMS,[]);
  const launch=SITE.launch;
  const lakeDistance=lakeDist(LAKES[0],launch.x,launch.z);
  assert.ok(launch.x>LAKES[0].x && lakeDistance>1 && lakeDistance<LAKE_HOLD);
  for(const dx of [-47,47]) for(const dz of [-43,43])
    assert.ok(Math.abs(getHeight(launch.x+dx,launch.z+dz)-launch.h)<.01,'发射场地坪未贴地');
  const rocket=scene.getObjectByName('镜湖 · 土星五号');
  const rocketBox=new THREE.Box3().setFromObject(rocket);
  assert.ok(Math.abs(rocketBox.max.y-rocketBox.min.y-111)<1);
  const tower=new THREE.Box3().setFromObject(scene.getObjectByName('镜湖 · 发射塔与登舱桥'));
  assert.ok(tower.max.y>rocketBox.max.y && tower.max.y<=launch.h+launch.clear);
  assert.ok(grid.top(launch.x-10,launch.z,.5)>=tower.max.y-.1,'吊机缺少飞行碰撞');
  assert.ok(grid.top(launch.x+8,launch.z,.5)>rocketBox.max.y,'吊臂下方缺少飞行碰撞');
  assert.ok(blocked('launch',-10,0) && blocked('launch',18,0),'台基缺少碰撞');
  for(let z=-16;z<=launch.arrivalRadius;z++)
    assert.ok(car.canStand(launch.x+8,launch.z+z,0),'发射平台下方通道受阻 '+z);
  console.log('镜湖发射场位置、火箭高度、塔架净空和台下通行检查通过');
  // 以胡夫为原点，对照实测的西向、南向距离（米）。三座塔各自的四角都应贴地。
  assert.equal(GIZA.length,3);
  assert.ok(GIZA_SPACING<GIZA_SCALE);
  for(let i=1;i<GIZA.length;i++) {
    const a=GIZA[i-1],b=GIZA[i],half=(a.base+b.base)/2;
    const dx=Math.max(0,a.x-b.x-half),dz=Math.max(0,b.z-a.z-half);
    assert.ok(Math.hypot(dx,dz)>40,'塔基之间保留通行空间');
  }
  const person=new THREE.Box3().setFromObject(buildPerson(new THREE.Scene()).group);
  const targetHeight=(person.max.y-person.min.y)*100;
  for (const [i,[west,south]] of [[0,0],[334.41,353.86],[574.45,739.19]].entries()) {
    const p=GIZA[i];
    const bounds=new THREE.Box3().setFromObject(scene.getObjectByName(p.name));
    const height=targetHeight*[146.5,143.5,65][i]/146.5;
    assert.ok(Math.abs(bounds.max.y-bounds.min.y-height)<.001,p.name+' 塔高');
    assert.ok(Math.abs(bounds.max.x-bounds.min.x-p.base)<.001,p.name+' 底边');
    assert.ok(Math.abs(grid.top(p.x,p.z)-bounds.max.y)<.001,p.name+' 飞行碰撞高度');
    assert.ok(grid.top(p.x+p.base*.38,p.z)<bounds.max.y*.5,p.name+' 斜面净空');
    assert.ok(Math.abs((GIZA[0].x-p.x)/GIZA_SPACING-west)<0.02);
    assert.ok(Math.abs((p.z-GIZA[0].z)/GIZA_SPACING-south)<0.02);
    assert.equal(landformAt(p.x,p.z),p.name);
    assert.equal(districtAt(p.x,p.z).name,'非洲');
    assert.ok(grid.solid(p.x,p.z));
    for (const u of [-1,1]) for (const v of [-1,1]) {
      assert.ok(Math.abs(getHeight(p.x+p.base*u/2,p.z+p.base*v/2)-SITE.desert.h)<0.01);
    }
  }
  assert.equal(KARNAK_HALL.length,134);
  assert.equal(KARNAK_HALL.filter(p=>p.open).length,12);
  assert.equal(new Set(KARNAK_HALL.map(p=>[p.x,p.z].join())).size,134);
  assert.equal(SITE.luxor.x,SITE.karnak.x);
  const north=SITE.karnak,south=SITE.luxor;
  for(const [site,w,depth] of [[north,108,187],[south,76,165]]) {
    assert.equal(landformAt(site.x,site.z),site.name);
    for(const x of [site.x-w,site.x+w]) for(const z of [site.z-depth,site.z+depth]) {
      assert.ok(Math.abs(getHeight(x,z)-site.h)<.01,site.name+' 台基未贴地');
    }
  }
  assert.equal(landformAt(AVENUE.x,AVENUE.z),'狮身像大道');
  assert.ok(grid.top(north.x-34,north.z+78)>=north.h+69.9,'卡纳克方尖碑高度');
  assert.ok(grid.top(south.x+40,south.z-150)>=south.h+63.9,'卢克索方尖碑高度');
  assert.ok(grid.solid(north.x+16,north.z+6) && grid.solid(south.x-16,south.z+12),'两座神庙的柱列应同步放大');
  for (let z=SITE.karnak.z-154;z<=SITE.luxor.z+138;z++)
    assert.ok(car.canStand(SITE.karnak.x,z,0),'神庙中轴线受阻 '+z);
  for (let dx=-50;dx<=80;dx++) assert.ok(!blocked('simbel',dx,0),'阿布辛贝门道受阻 '+dx);
  assert.ok(blocked('simbel',12,26) && blocked('simbel',12,-26));
  const facade=scene.getObjectByName('阿布辛贝大神庙');
  const sculpture=scene.getObjectByName('岩窟近景石刻');
  assert.ok(facade && sculpture);
  facade.geometry.computeBoundingBox();
  for(const mesh of [facade,sculpture]) assert.deepEqual(mesh.getWorldScale(new THREE.Vector3()).toArray(),[2,2,2]);
  const roof=new THREE.Box3().setFromObject(facade).max.y;
  assert.ok(roof-SITE.simbel.h < SITE.simbel.clear);
  assert.ok(grid.top(SITE.simbel.x,SITE.simbel.z)>=roof);
  assert.ok(facade.position.distanceTo(new THREE.Vector3(SITE.simbel.x,SITE.simbel.h,SITE.simbel.z))<0.01);
  assert.ok(blocked('simbel',40,30),'落地头冠缺少碰撞');
  console.log('吉萨三塔位置、柱厅、狮身像大道和岩窟入口检查通过');
  for (const [i,road] of ROADS.entries()) {
    for (let j=1;j<road.length;j++) {
      const [ax,az]=road[j-1], [bx,bz]=road[j];
      const steps=Math.ceil(Math.hypot(bx-ax,bz-az));
      const yaw=Math.atan2(bx-ax,bz-az);
      for (let k=0;k<=steps;k++) {
        const x=lerp(ax,bx,k/steps), z=lerp(az,bz,k/steps);
        assert.ok(car.canStand(x,z,yaw),'道路 '+i+' 中心受阻 '+[x,z]);
      }
    }
  }
  console.log(SITES.length+' 个地点、'+ROADS.length+' 条道路中心线、河道和出港航线检查通过');
  for (const [x,z] of [[20,6],[26,40],[36,40],[40,60],[22,22],[0,85]]) {
    assert.ok(!blocked('runway',x,z),'机场出生点受阻 '+[x,z]);
  }
  for (let d = -6; d <= 6; d++) {
    assert.ok(!blocked('rome',0,50+d),'凯旋门受阻');
    assert.ok(!blocked('rome',-74+d,0),'水道桥下受阻');
    assert.ok(!blocked('garden',0,64+d),'月洞门受阻');
    assert.ok(!blocked('mosque',0,59+d),'清真寺外门受阻');
  }
  assert.ok(blocked('garden',12,64),'月洞门旁缺少院墙碰撞');
  assert.ok(blocked('rome',-74,7),'水道桥缺少桥墩碰撞');
  assert.ok(blocked('runway',-34,40),'机库缺少碰撞');
  console.log('建筑网格、机场出生点、通道及实体碰撞检查通过');
}
