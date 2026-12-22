'use strict';

// 只在调用时读取模型。同步建场景和生成碰撞不依赖下载结果。
function createModelRegistry(ids) {
  const cache = new Map();

  // 本地、静态服务器和 GitHub Pages 都只请求打包好的脚本。
  async function loadPacked(id) {
    const key=id+'Gzip';
    const script=document.createElement('script');
    script.src='models/'+id+'.glb.js';
    try {
      await new Promise((resolve,reject)=>{
        script.onload=resolve;
        script.onerror=()=>reject(new Error('无法加载 '+script.src));
        document.head.appendChild(script);
      });
      if(typeof window[key]!=='string') throw new Error('模型数据缺失 '+script.src);
      const raw=atob(window[key]), bytes=new Uint8Array(raw.length);
      for(let i=0;i<bytes.length;i++) bytes[i]=raw.charCodeAt(i);
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new StaticGLTFLoader().parse(await new Response(stream).arrayBuffer());
    } finally {
      script.remove();
      delete window[key];
    }
  }

  async function load(id) {
    if (!ids.has(id)) throw new Error('未登记模型 ' + id);
    if (!cache.has(id)) {
      const pending = loadPacked(id).catch(error => {
        cache.delete(id);
        throw error;
      });
      cache.set(id, pending);
    }
    // 各实例独立变换，几何和材质共享。
    const original=await cache.get(id),copy=original.clone(true);
    // SkinnedMesh.clone 会引用原骨架。将每个实例的网格重新绑定到自己的骨骼。
    copy.animations=original.animations.slice();
    const skeletons=new Map();
    copy.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return;
      const source=mesh.skeleton;
      if(!skeletons.has(source)){
        const bones=source.bones.map(b=>copy.getObjectByName(b.name));
        skeletons.set(source,new THREE.Skeleton(bones,source.boneInverses.map(m=>m.clone())));
      }
      mesh.bind(skeletons.get(source),mesh.bindMatrix);
    });
    return copy;
  }

  return Object.freeze({
    load,
    parse: buffer => new StaticGLTFLoader().parse(buffer)
  });
}
const GameModels = createModelRegistry(new Set());
