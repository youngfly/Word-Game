// 轻量加载器，支持无贴图、未压缩的 GLB 2.0，以及线性骨骼和形变动画。
'use strict';
class StaticGLTFLoader {
 parse(buffer){
  const v=new DataView(buffer),u=i=>v.getUint32(i,true)
  if(u(0)!==0x46546c67||u(4)!==2)throw Error('请选择 GLB 2.0 文件')
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u(12)))),bin=28+u(12)
  if(g.images||g.extensionsRequired?.length)throw Error('此素材请用 Blender 导入预览')
  function attr(id){
   const a=g.accessors[id],view=g.bufferViews[a.bufferView],Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],size={VEC3:3,VEC4:4,SCALAR:1,MAT4:16}[a.type]
   if(view.byteStride||a.sparse||!Type||!size)throw Error('此布局请用 Blender 导入预览')
   return new THREE.BufferAttribute(new Type(buffer,bin+(view.byteOffset||0)+(a.byteOffset||0),size*a.count),size,!!a.normalized)
  }
  const meshes=g.meshes.map(m=>{
   const group=new THREE.Group()
   for(const p of m.primitives){
    if((p.mode??4)!==4)throw Error("仅支持三角网格")
    const geo=new THREE.BufferGeometry(),a=p.attributes
    geo.setAttribute('position',attr(a.POSITION))
    if(a.JOINTS_0!=null){
     geo.setAttribute('skinIndex',attr(a.JOINTS_0))
     geo.setAttribute('skinWeight',attr(a.WEIGHTS_0))
    }
    if(a.COLOR_0!=null)geo.setAttribute('color',attr(a.COLOR_0))
    if(p.indices!=null)geo.setIndex(attr(p.indices))
    if(a.NORMAL!=null)geo.setAttribute('normal',attr(a.NORMAL));else geo.computeVertexNormals()
    if(p.targets){
     geo.morphTargetsRelative=true
     geo.morphAttributes.position=p.targets.map(t=>attr(t.POSITION))
    }
    const source=g.materials?.[p.material]||{},mat=source.pbrMetallicRoughness||{}
    const MeshType=a.JOINTS_0==null?THREE.Mesh:THREE.SkinnedMesh
    group.add(new MeshType(geo,new THREE.MeshStandardMaterial({vertexColors:a.COLOR_0!=null,color:new THREE.Color().fromArray(mat.baseColorFactor||[1,1,1]),metalness:(mat.metallicFactor||0)*.55,roughness:mat.roughnessFactor??.6,side:THREE.DoubleSide})))
    const material=group.children.at(-1).material
    if(source.emissiveFactor)material.emissive.fromArray(source.emissiveFactor)
    material.emissiveIntensity=source.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1
   }
   return group
  })
  const animated=new Map(),nodes=[]
  const joints=new Set((g.skins||[]).flatMap(s=>s.joints))
  function node(i){
   const n=g.nodes[i]
   const o=joints.has(i)?new THREE.Bone():n.mesh==null?new THREE.Group():meshes[n.mesh].clone()
   nodes[i]=o
   // Three.js 的动画属性路径用点分隔，骨骼名中的点须先转义。
   o.name=o.isBone?THREE.PropertyBinding.sanitizeNodeName(n.name||'Joint_'+i):n.name||''
   if(n.mesh!=null&&o.children[0]?.morphTargetInfluences){
    animated.set(i,o.children.slice())
    o.children.forEach((mesh,j)=>{
     mesh.name='Morph_'+i+'_'+j
     const weights=n.weights||g.meshes[n.mesh].weights
     if(weights)mesh.morphTargetInfluences=weights.slice()
    })
   }
   if(n.matrix)o.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix))
   if(n.translation)o.position.fromArray(n.translation)
   if(n.rotation)o.quaternion.fromArray(n.rotation)
   if(n.scale)o.scale.fromArray(n.scale)
   for(const c of n.children||[])o.add(node(c))
   return o
  }
  const root=new THREE.Group()
  for(const i of g.scenes[g.scene||0].nodes)root.add(node(i))
  // 骨架可能在网格之后出现，等节点树完整再按 glTF 关节顺序绑定。
  for(const [i,n] of g.nodes.entries()){
   if(n.skin==null||!nodes[i])continue
   const skin=g.skins[n.skin],bones=skin.joints.map(j=>nodes[j])
   const data=skin.inverseBindMatrices==null?null:attr(skin.inverseBindMatrices).array
   const inverses=bones.map((_,j)=>data?new THREE.Matrix4().fromArray(data,j*16):new THREE.Matrix4())
   const skeleton=new THREE.Skeleton(bones,inverses)
   for(const mesh of nodes[i].children)if(mesh.isSkinnedMesh){
    mesh.normalizeSkinWeights()
    mesh.bind(skeleton,new THREE.Matrix4())
   }
  }
  root.animations=(g.animations||[]).map(clip=>{
   const tracks=[]
   for(const {target,sampler} of clip.channels){
    const s=clip.samplers[sampler],parts=animated.get(target.node)
    if(!['LINEAR','STEP'].includes(s.interpolation||'LINEAR'))throw Error('不支持的动画插值')
    const mode=s.interpolation==='STEP'?THREE.InterpolateDiscrete:THREE.InterpolateLinear
    const times=attr(s.input).array,values=attr(s.output).array
    if(target.path==='weights'&&parts){
     for(const mesh of parts)tracks.push(new THREE.NumberKeyframeTrack(mesh.name+'.morphTargetInfluences',times,values,mode))
    }else{
     const prop={translation:'position',rotation:'quaternion',scale:'scale'}[target.path]
     if(!prop||!nodes[target.node]?.isBone)throw Error('不支持的动画目标')
     const Track=prop==='quaternion'?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack
     tracks.push(new Track(nodes[target.node].name+'.'+prop,times,values,mode))
    }
   }
   return new THREE.AnimationClip(clip.name||'Loop',-1,tracks)
  })
  return root
 }
}

