// 全岛樱树共用枝干和花簇。三种树形各有三档精度，花枝坐标跨档保持一致。
'use strict';
const sakuraKinds=new Set(['cherry','sakuraWhite','sakuraPink']);
const sakuraModels=new Map();
const sakuraShadows=new Map();
const sakuraGroves=new WeakMap();

function sakuraCrown(seed,lod,tips){
  const pos=[],uv=[],colors=[],normals=[],indices=[];
  const center=new THREE.Vector3(),axis=new THREE.Vector3(),right=new THREE.Vector3();
  const up=new THREE.Vector3(),origin=new THREE.Vector3(),point=new THREE.Vector3();
  const n=new THREE.Vector3(),radial=new THREE.Vector3(),tau=2*Math.PI;
  function vertex(p,normal,u,v,light,tint){
    pos.push(p.x,p.y,p.z);
    uv.push(u,v);
    normals.push(normal.x,normal.y,normal.z);
    colors.push(light,light*(.76+.24*tint),light*(.85+.15*tint));
  }
  // 花心低于瓣缘。每朵花从花簇表面独立展开，法线沿杯口弯曲。
  function blossom(root,direction,r,angle,light,pink){
    const a=new THREE.Vector3().set(-direction.z,0,direction.x).normalize();
    const b=new THREE.Vector3().crossVectors(direction,a);
    const start=pos.length/3;
    vertex(root,direction,40/512,40/512,light*.74,pink);
    for(let j=0;j<10;j++){
      const t=tau*j/10+angle,x=Math.cos(t),y=Math.sin(t);
      radial.copy(a).multiplyScalar(x).addScaledVector(b,y);
      const curl=.46+.19*Math.cos(3*t+angle)+.1*Math.sin(5*t);
      point.copy(root).addScaledVector(radial,r).addScaledVector(direction,r*curl);
      n.copy(direction).addScaledVector(radial,-curl).normalize();
      vertex(point,n,(40+36*x)/512,(40+36*y)/512,light*1.32,pink);
      indices.push(start,start+1+j,start+1+(j+1)%10);
    }
  }
  // 顺着枝梢的生长方向交错排列小花束；每束从花柄向外弯曲，单花向不同方向探出。
  const sides=[6,5,4][lod],sprays=[9,5,3][lod];
  const stem=new THREE.Vector3(),tip=new THREE.Vector3(),dir=new THREE.Vector3();
  for(let i=0;i<tips.length;i+=lod===2?4:1){
    const rng=mulberry32(seed+456+i*757);
    center.copy(tips[i]);
    if(lod===2) center.add(tips[i+1]).add(tips[i+2]).add(tips[i+3]).multiplyScalar(.25);
    const a=Math.atan2(center.x,center.z)+rng()*2.4-1.2;
    const tone=(.72+.3*rng())*(.78+.25*clamp((center.y-4)/5,0,1));
    stem.set(Math.sin(a),rng()*.98-.22,Math.cos(a)).normalize();
    for(let k=0;k<sprays;k++){
      const rand=mulberry32(seed+903+i*143+k*739);
      const angle=a+k*2.4+rand()*.6,x=Math.sin(angle),z=Math.cos(angle);
      const v=(k*.618+rand()*.22)%1*1.8-.83,h=Math.sqrt(1-v*v);
      axis.set(x*h,v,z*h).addScaledVector(stem,.49).normalize();
      right.set(axis.z,0,-axis.x).normalize();
      up.crossVectors(axis,right);
      const size=(.34+.16*rand())*[1,1.34,2.5][lod];
      const tint=rand(),light=tone*(.91+rand()*.28);
      origin.copy(center).addScaledVector(stem,.16).addScaledVector(axis,(.17+.29*rand())*(lod===2?1.6:1));
      const start=pos.length/3,phase=rand()*tau;
      tip.copy(origin).addScaledVector(axis,size*.36);
      n.copy(axis).addScaledVector(center,.15).normalize();
      vertex(tip,n,.5,.5,light*(1.07+.15*axis.y),tint);
      for(let j=0;j<sides;j++){
        const t=phase+tau*j/sides,u=Math.cos(t),w=Math.sin(t);
        radial.copy(right).multiplyScalar(u).addScaledVector(up,w);
        point.copy(origin).addScaledVector(radial,size*(.78+.5*rand()))
          .addScaledVector(axis,size*(rand()-.5)*.46);
        n.copy(radial).addScaledVector(axis,.79).addScaledVector(center,.22).normalize();
        vertex(point,n,.5+.52*u,.5+.52*w,light*(.94+.24*radial.y),tint);
        indices.push(start,start+1+j,start+1+(j+1)%sides);
      }
      if(lod===0){
        for(let j=0;j<2;j++){
          const index=start+1+(k+j*3)%sides;
          point.fromArray(pos,index*3).lerp(tip,.28+rand()*.54);
          dir.fromArray(normals,index*3).addScaledVector(axis,.6).normalize();
          blossom(point,dir,.057+.042*rand(),tau*rand(),light*1.21,tint);
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  for(const [name,data,width] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
    geo.setAttribute(name,new THREE.Float32BufferAttribute(data,width));
  geo.setIndex(indices);
  return geo;
}

function sakuraModel(shape,lod){
  const id=shape*3+lod;
  if(!sakuraModels.has(id)){
    const seed=[221,786,1359][shape];
    const {geometry,tips}=sakuraBranches(seed,lod);
    if(lod===2){
      // 保留主干和分枝。每四个相邻花梢只投一团疏密不等的影子，枝间保留透光缝。
      const crown=new GeoBuilder(),center=new THREE.Vector3();
      for(let i=0;i<tips.length;i+=4){
        center.copy(tips[i]).add(tips[i+1]).add(tips[i+2]).add(tips[i+3]).multiplyScalar(.25);
        let radius=0;
        for(let j=0;j<4;j++) radius=Math.max(radius,center.distanceTo(tips[i+j]));
        crown.ball(.53+.63*radius,center.x,center.y,center.z,P.white,1,.78,1,0);
      }
      for(const value of geometry.attributes.position.array) crown.p.push(value);
      const hull=new THREE.BufferGeometry();
      hull.setAttribute('position',new THREE.Float32BufferAttribute(crown.p,3));
      sakuraShadows.set(shape,hull);
    }
    sakuraModels.set(id,[geometry,sakuraCrown(seed,lod,tips)]);
  }
  return sakuraModels.get(id);
}

function sakuraTint(kind,t){
  if(kind==='sakuraWhite') return new THREE.Color(1.07,1.25,1.28);
  return col(kind==='cherry'?0xffbfcd:0xffa5c6).lerp(col(0xffe1ed),t*.65);
}

function sakuraMaterials(animated){
  const bark=new THREE.MeshLambertMaterial({vertexColors:true});
  const bloom=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,
    map:sakuraPetalTexture(),alphaTest:.35});
  if(animated){
    windBend(bark);
    windBend(bloom);
  }
  // 老树树皮纵裂，横向皮孔在近看时显现。图鉴和场景使用相同的树皮。
  const wood=bark.onBeforeCompile;
  bark.customProgramCacheKey=()=>animated?'sakura-bark-wind':'sakura-bark-studio';
  bark.onBeforeCompile=(shader,renderer)=>{
    wood.call(bark,shader,renderer);
    shader.uniforms.barkNoise=SAND.noise;
    shader.vertexShader='varying vec3 woodPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwoodPos=position;');
    shader.fragmentShader='varying vec3 woodPos; uniform sampler2D barkNoise;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
        vec2 woodUV=vec2(woodPos.x+.72*woodPos.z,woodPos.y);
        float bend=texture2D(barkNoise,woodUV*.19).g;
        float furrow=texture2D(barkNoise,vec2(woodUV.x*1.46+bend*.24,woodUV.y*.17)).g;
        float pore=texture2D(barkNoise,woodUV*vec2(.38,3.7)).b;
        diffuseColor.rgb*=.58+.95*furrow+.37*smoothstep(.71,.94,pore);
      `);
  };
  // 近乎侧视的花束会被纹理过滤拉成长条，逐渐露出后方花朵。保留单花的卷边。
  const flowers=bloom.onBeforeCompile;
  bloom.customProgramCacheKey=()=>animated?'sakura-volume-wind':'sakura-volume-studio';
  bloom.onBeforeCompile=(shader,renderer)=>{
    flowers.call(bloom,shader,renderer);
    shader.vertexShader='varying vec3 flowerEye;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nflowerEye=mvPosition.xyz;');
    shader.fragmentShader='varying vec3 flowerEye;\n'+shader.fragmentShader.replace(
      '#include <alphatest_fragment>',`
        vec3 faceDir=normalize(cross(dFdx(flowerEye),dFdy(flowerEye)));
        float facing=abs(dot(faceDir,normalize(flowerEye)));
        float closeView=1.-smoothstep(32.,125.,length(flowerEye));
        float spray=step(.16,max(vUv.x,vUv.y));
        diffuseColor.a*=mix(1.,smoothstep(.06,.46,facing),closeView*spray);
        #include <alphatest_fragment>`);
  };
  bloom.extensions={derivatives:true};
  return [bark,bloom];
}

function sakuraSpecimen(kind){
  const group=new THREE.Group(),materials=sakuraMaterials(false);
  materials[1].color.copy(sakuraTint(kind,.4));
  const shape=kind==='sakuraWhite'?0:kind==='cherry'?2:1;
  sakuraModel(shape,0).forEach((geometry,i)=>group.add(new THREE.Mesh(geometry,materials[i])));
  return group;
}

function plantSakura(scene,kind,items){
  if(!items.length) return;
  if(!sakuraGroves.has(scene)) sakuraGroves.set(scene,[]);
  const groups=sakuraGroves.get(scene);
  const materials=sakuraMaterials(true);
  const forms=[[],[],[]],transform=new THREE.Object3D();
  for(const it of items){
    const random=mulberry32(Math.floor(it.x*997+it.z*1777));
    transform.position.set(it.x,it.y,it.z);
    transform.rotation.y=it.ry;
    transform.scale.set(it.s,it.s*(.95+.1*random()),it.s);
    transform.updateMatrix();
    forms[Math.floor(random()*3)].push({root:transform.position.clone(),matrix:transform.matrix.clone(),
      tint:sakuraTint(kind,random()).multiplyScalar(it.tint),size:it.s,level:-1});
  }
  forms.forEach((stems,shape)=>{
    if(!stems.length) return;
    const batches=[0,1,2].map(lod=>sakuraModel(shape,lod).map((source,i)=>{
      // Three r149 从 geometry 读取包围球，各批次独立裁剪，共用顶点缓冲。
      const geo=new THREE.BufferGeometry();
      for(const [key,attr] of Object.entries(source.attributes)) geo.setAttribute(key,attr);
      geo.setIndex(source.index);
      geo.boundingSphere=new THREE.Sphere();
      const mesh=new THREE.InstancedMesh(geo,materials[i],stems.length);
      mesh.name=kind+(i?' · 花簇':' · 树干')+' LOD'+lod;
      mesh.receiveShadow=true;
      mesh.frustumCulled=true;
      mesh.visible=false;
      scene.add(mesh);
      return mesh;
    }));
    const cells=new Map();
    for(const {matrix,root} of stems){
      const cell=Math.floor(root.x/240)+','+Math.floor(root.z/240);
      if(!cells.has(cell)) cells.set(cell,[]);
      cells.get(cell).push(matrix);
    }
    for(const matrices of cells.values()) canopyShadow(scene,sakuraShadows.get(shape),matrices);
    groups.push({stems,batches});
  });
}

function updateSakura(scene,position){
  const groups=sakuraGroves.get(scene);
  if(!groups) return;
  for(const {stems,batches} of groups){
    let changed=false;
    for(const it of stems){
      const d=position.distanceTo(it.root)/it.size;
      const level=d<(it.level===0?36:30)?0:d<(it.level===1?180:155)?1:d<3100?2:3;
      if(level!==it.level){it.level=level;changed=true;}
    }
    if(!changed) continue;
    for(const [level,pair] of batches.entries()){
      const box=new THREE.Box3();
      let n=0,r=0;
      for(const it of stems) if(it.level===level){
        pair[0].setMatrixAt(n,it.matrix);
        pair[1].setMatrixAt(n,it.matrix);
        pair[1].setColorAt(n,it.tint);
        n++;
        box.expandByPoint(it.root);
        r=Math.max(r,it.size*13);
      }
      for(const mesh of pair){
        mesh.count=n;
        mesh.visible=n>0;
        if(!n) continue;
        box.getBoundingSphere(mesh.geometry.boundingSphere);
        mesh.geometry.boundingSphere.radius+=r;
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      }
    }
  }
}
