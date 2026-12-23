// 全岛樱树共用枝干和花簇。三种树形各有三档精度，花枝坐标跨档保持一致。
'use strict';
const sakuraKinds=new Set(['cherry','sakuraWhite','sakuraPink']);
const sakuraModels=new Map();
const sakuraGroves=new WeakMap();

function sakuraCrown(seed,lod,tips){
  const pos=[],uv=[],colors=[],normals=[],indices=[];
  const fan=[[-1,-1],[1,-1],[1,1],[-1,1],[0,0]];
  const rim=fan.slice(0,4);
  const bend=new THREE.Vector3();
  const center=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3();
  const corner=new THREE.Vector3(),normal=new THREE.Vector3();
  // 每四个末梢共用一个远景花序，保留枝间的空隙。近处花梗从枝端向外舒展。
  for(let i=0;i<tips.length;i+=lod===2?4:1){
    const rng=mulberry32(seed+456+i*757);
    center.copy(tips[i]);
    if(lod===2) center.add(tips[i+1]).add(tips[i+2]).add(tips[i+3]).multiplyScalar(.25);
    const a=Math.atan2(center.x,center.z)+rng()*1.8-.9;
    const scale=(.53+.21*rng())*[1,1.25,2.08][lod];
    const tone=.73+.29*rng(), pink=rng();
    const lift=.75+.28*clamp((center.y-4)/5,0,1);
    for(let k=0;k<(lod===0?4:2);k++){
      const angle=a+2.4*k, x=Math.sin(angle), z=Math.cos(angle);
      const tilt=k===0?.16+rng()*.66:k===1?.96+rng()*.54:k===2?1.65+rng()*.65:.37+rng()*1.6;
      const v=Math.cos(tilt),h=Math.sin(tilt);
      right.set(z,0,-x).multiplyScalar(scale);
      up.set(x*h,v,z*h).multiplyScalar(scale);
      const start=pos.length/3;
      bend.crossVectors(right,up).normalize();
      for(const [u,t] of lod===0?fan:rim){
        corner.copy(center).addScaledVector(right,u).addScaledVector(up,t+.51);
        if(t===0) corner.addScaledVector(bend,.31*scale);
        pos.push(corner.x,corner.y,corner.z);
        uv.push((u+1)*.5,(t+1)*.5);
        // 花簇法线沿树冠朝外，柔化交叉花片的硬边。
        normal.set(corner.x*.13+x*.34,.68+v*.38,corner.z*.13+z*.34).normalize();
        normals.push(normal.x,normal.y,normal.z);
        const value=tone*lift*(t===1?1.28:.84);
        colors.push(value,value*(.79+.21*pink),value*(.87+.13*pink));
      }
      if(lod===0){
        for(let j=0;j<4;j++) indices.push(start+j,start+(j+1)%4,start+4);
      }else indices.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  const geo=new THREE.BufferGeometry();
  for(const [name,data,n] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
    geo.setAttribute(name,new THREE.Float32BufferAttribute(data,n));
  geo.setIndex(indices);
  return geo;
}

function sakuraModel(shape,lod){
  const id=shape*3+lod;
  if(!sakuraModels.has(id)){
    const seed=[221,786,1359][shape];
    const {geometry,tips}=sakuraBranches(seed,lod);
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
  // 侧看花序时避免纹理缩小后变成不透光的直线。
  const base=bloom.onBeforeCompile;
  bloom.customProgramCacheKey=()=>animated?'sakura-wind':'sakura-studio';
  bloom.onBeforeCompile=(shader,renderer)=>{
    base.call(bloom,shader,renderer);
    shader.vertexShader='varying vec3 blossomEye;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nblossomEye=mvPosition.xyz;');
    shader.fragmentShader='varying vec3 blossomEye;\n'+shader.fragmentShader.replace(
      '#include <alphatest_fragment>',`
        vec3 petalFace=normalize(cross(dFdx(blossomEye),dFdy(blossomEye)));
        float frontAngle=abs(dot(petalFace,normalize(blossomEye)));
        diffuseColor.a*=smoothstep(.04,.32,frontAngle);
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
  const depth=materials.map(mat=>windBend(new THREE.MeshDepthMaterial({
    depthPacking:THREE.RGBADepthPacking,side:mat.side,map:mat.map,alphaTest:mat.alphaTest
  })));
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
      mesh.castShadow=lod!==2;
      mesh.receiveShadow=true;
      mesh.customDepthMaterial=depth[i];
      mesh.frustumCulled=true;
      mesh.visible=false;
      scene.add(mesh);
      return mesh;
    }));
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
      const level=d<(it.level===0?64:55)?0:d<(it.level===1?220:190)?1:d<3100?2:3;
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
