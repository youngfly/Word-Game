// 轻量加载器，仅支持无贴图、未压缩的静态 GLB 2.0。
'use strict';
class StaticGLTFLoader {
 async loadAsync(url){
  const response=await fetch(url)
  if(!response.ok)throw Error(url+' HTTP '+response.status)
  return this.parse(await response.arrayBuffer())
 }
 parse(buffer){
  const v=new DataView(buffer),u=i=>v.getUint32(i,true)
  if(u(0)!==0x46546c67||u(4)!==2)throw Error('请选择 GLB 2.0 文件')
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u(12)))),bin=28+u(12)
  if(g.animations||g.images||g.skins||g.extensionsRequired?.length)throw Error('此素材请用 Blender 导入预览')
  function attr(id){
   const a=g.accessors[id],view=g.bufferViews[a.bufferView],Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],size={VEC3:3,SCALAR:1}[a.type]
   if(view.byteStride||a.sparse||!Type||!size)throw Error('此布局请用 Blender 导入预览')
   return new THREE.BufferAttribute(new Type(buffer,bin+(view.byteOffset||0)+(a.byteOffset||0),size*a.count),size)
  }
  const meshes=g.meshes.map(m=>{
   const group=new THREE.Group()
   for(const p of m.primitives){
    if((p.mode??4)!==4||p.targets)throw Error("仅支持静态三角网格")
    const geo=new THREE.BufferGeometry(),a=p.attributes
    geo.setAttribute('position',attr(a.POSITION))
    if(p.indices!=null)geo.setIndex(attr(p.indices))
    if(a.NORMAL!=null)geo.setAttribute('normal',attr(a.NORMAL));else geo.computeVertexNormals()
    const mat=g.materials?.[p.material]?.pbrMetallicRoughness||{}
    group.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color().fromArray(mat.baseColorFactor||[1,1,1]),metalness:(mat.metallicFactor||0)*.55,roughness:mat.roughnessFactor??.6,side:THREE.DoubleSide})))
   }
   return group
  })
  function node(i){
   const n=g.nodes[i],o=n.mesh==null?new THREE.Group():meshes[n.mesh].clone()
   o.name=n.name||''
   if(n.matrix)o.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix))
   if(n.translation)o.position.fromArray(n.translation)
   if(n.rotation)o.quaternion.fromArray(n.rotation)
   if(n.scale)o.scale.fromArray(n.scale)
   for(const c of n.children||[])o.add(node(c))
   return o
  }
  const root=new THREE.Group()
  for(const i of g.scenes[g.scene||0].nodes)root.add(node(i))
  return root
 }
}

