/* 林木模型库。游戏、巡览、图鉴共用同一组原型。 */
'use strict';

const treeKinds=['pine','sugi','cypress','cliff','round','birch','maple','willow','garden','acacia','jungle','datePalm','palm','bamboo','bush'];
const treeModels=new Map(), forestScenes=new WeakMap();

function distantTree(kind){
  if(kind==='bamboo') return distantBamboo();
  if(kind==='cliff') return wulingPine(true);
  if(kind==='sugi'){
    const g=new GeoBuilder();
    g.cyl(.23,.6,9,0,0,0,P.trunk,5);
    g.cone(3.94,6.8,0,5.7,0,col(0x194934),7);
    g.cone(2.88,7.5,0,8.9,0,col(0x226344),7);
    return g.geometry();
  }
  if(kind==='palm'||kind==='datePalm'){
    const b=new GeoBuilder();
    palmTree(b,0,0,0,0,8,true);
    return b.geometry();
  }
  const g=new CrownBuilder();
  // 远景保留冠幅、枝下高及主要色块，沙岸和山顶的树仍有树干。
  const [width,y,height,color]={
    pine:[3.35,6,5,0x285837],cypress:[1.65,7.6,6.7,0x255338],
    round:[4.1,6,3.48,0x548538],birch:[3,7,4.3,0x85a344],
    maple:[5,5.6,3,0xc74923],willow:[4.42,5.8,3.85,0x476e44],
    garden:[5,5,3.6,0x729544],jungle:[8.5,12,4.3,0x35733d],
    acacia:[6.1,7.3,1.64,0x718136],bush:[2,1.4,1.46,0x427139]
  }[kind];
  if(kind!=='bush') g.cyl(.18,.48,y,0,0,0,kind==='birch'?col(0xd6d2bb):P.trunk,4);
  if(kind==='pine'){
    g.cone(width,7,0,1.3,0,col(color),6);
    g.cone(width*.74,6.1,0,4.8,0,P.pine,6);
  }else g.ball(1,0,y,0,col(color),width,height,width,0);
  return g.geometry();
}

function treeModel(kind,level=0){
  const id=kind+level;
  if(!treeModels.has(id)){
    let g;
    if(level===2) g=distantTree(kind);
    else if(kind==='bamboo') g=detailedBamboo(level);
    else if(kind==='willow'||kind==='garden') g=detailedWillow(kind==='garden',level);
    else if(['pine','sugi','cypress','cliff'].includes(kind)) g=detailedConifer(kind,level);
    else if(['palm','datePalm','bush'].includes(kind)) g=detailedTropical(kind,level);
    else g=detailedBroadleaf(kind,level);
    g.name=kind+' LOD'+level;
    treeModels.set(id,g);
  }
  return treeModels.get(id);
}
function treeGeos(){
  return Object.fromEntries(treeKinds.map(kind=>[kind,treeModel(kind)]));
}

// r149 按 geometry 的包围球裁剪，地块只隔离边界，顶点及索引共用。
function treeBuffer(source){
  const g=new THREE.BufferGeometry();
  for(const [name,attr] of Object.entries(source.attributes)) g.setAttribute(name,attr);
  g.setIndex(source.index);
  g.name=source.name;
  return g;
}

function plantForest(scene,kind,items){
  if(!items.length) return;
  const bamboo=kind==='bamboo',dense=bamboo||kind==='bush'||kind==='jungle';
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  if(bamboo) bambooWind(material); else windBend(material);
  const groups=[];
  scatter(scene,treeModel(kind,1),material,items,groups,treeModel(kind,2),bamboo?64:dense?160:420);
  if(!forestScenes.has(scene)) forestScenes.set(scene,{cells:[],eye:new THREE.Vector3(Infinity,0,0)});
  const forest=forestScenes.get(scene);
  for(const cell of groups){
    const {mesh,far}=cell;
    mesh.name=kind+' · 林带';
    mesh.geometry=far;
    mesh.visible=false;
    cell.kind=kind;
    cell.range=bamboo?10:kind==='bush'?16:kind==='jungle'?28:36;
    cell.middle=bamboo?54:dense?125:230;
    cell.horizon=bamboo?900:kind==='bush'?225:3550;
    forest.cells.push(cell);
  }
}

// 只对附近地块逐株分拣。飞离后恢复完整的中远景实例，避免近景模型和树冠重叠。
function updateForest(scene,eye,force=false){
  const forest=forestScenes.get(scene);
  if(!forest||(!force&&forest.eye.distanceToSquared(eye)<2.25)) return;
  forest.eye.copy(eye);
  const active=[],candidates=[];
  for(const cell of forest.cells){
    const {mesh,sph,stems,kind}=cell;
    const distance=eye.distanceTo(sph.center)-sph.radius;
    mesh.visible=mesh.count>0&&distance<cell.horizon;
    mesh.castShadow=kind!=='bamboo'&&distance<300;
    if(distance>cell.middle*1.1&&!cell.mid?.visible&&!cell.close?.visible) continue;
    active.push(cell);
    for(const it of stems){
      const dx=eye.x-it.x,dy=eye.y-it.y,dz=eye.z-it.z;
      const limit=cell.range*Math.min(kind==='bamboo'?1.18:2,it.s)*(it.detail===2&&!force?1.14:1);
      const middle=cell.middle*(it.detail===1&&!force?1.08:1);
      const d2=dx*dx+dy*dy+dz*dz;
      it.nextDetail=d2<middle*middle?1:0;
      if(d2<limit*limit){
        const g=treeModel(kind);
        candidates.push({it,score:d2/(limit*limit),cost:(g.index||g.attributes.position).count/3});
      }
    }
  }
  // 稠密林带优先保留近处和占屏较大的树。预算以实际三角面计算，超出时保留中景。
  candidates.sort((a,b)=>a.score-b.score);
  let budget=720000;
  for(const {it,cost} of candidates){
    if(cost>budget) continue;
    it.nextDetail=2;
    budget-=cost;
  }
  for(const cell of active){
    const {mesh,sph,stems,kind}=cell;
    let changed=false;
    for(const it of stems){
      const level=it.nextDetail;
      if(level!==(it.detail||0)){it.detail=level;changed=true;}
    }
    if(!changed) continue;
    const parts=[mesh,cell.mid,cell.close];
    for(const part of parts) if(part) part.count=0;
    const obj=new THREE.Object3D(),color=new THREE.Color();
    for(const it of stems){
      const n=it.detail||0;
      if(!parts[n]){
        const geometry=n===2?treeBuffer(treeModel(kind)):cell.near;
        geometry.boundingSphere=sph;
        const part=new THREE.InstancedMesh(geometry,mesh.material,stems.length);
        if(THREE.TSL) part.boundingSphere=sph;
        part.count=0;
        part.frustumCulled=part.receiveShadow=true;
        part.castShadow=kind!=='bamboo';
        part.customDepthMaterial=mesh.customDepthMaterial;
        part.name=kind+(n===2?' · 近景':' · 中景');
        scene.add(part);
        parts[n]=part;
        if(n===2) cell.close=part;
        else cell.mid=part;
      }
      obj.position.set(it.x,it.y,it.z);
      obj.scale.setScalar(it.s);
      obj.rotation.y=it.ry;
      obj.updateMatrix();
      const batch=parts[n];
      batch.setMatrixAt(batch.count,obj.matrix);
      batch.setColorAt(batch.count++,color.setScalar(it.tint));
    }
    for(const part of parts) if(part){
      part.visible=part.count>0&&eye.distanceTo(sph.center)-sph.radius<cell.horizon;
      part.instanceMatrix.needsUpdate=true;
      if(part.instanceColor) part.instanceColor.needsUpdate=true;
    }
  }
}
