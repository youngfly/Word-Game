const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'..',name));
const scripts = ['js/lib/three.min.js','js/models/GLTFLoader.js','js/models/models_v1.0.js'];
for (const file of ['index.html','architecture.html','Preview.html']) {
  const html = read(file).toString();
  const sources = [...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  if(file==='Preview.html'){
    assert.doesNotMatch(html,/openFile\(null\)|models\/[^'"]+\.glb/i);
    assert.deepEqual(sources,[],'预览页应可单独离线发送')
    const runtime=html.match(/<script id="preview-runtime">([\s\S]+?)<\/script>/)[1]
    assert.ok(runtime.includes(read(scripts[0]).toString().trim()))
    new Function(runtime)
  }else assert.deepEqual(sources.slice(0,3),scripts);
  for (const src of sources) read(src);
  if (file==='Preview.html') new Function(html.match(/<script>([\s\S]+?)<\/script>/)[1]);
}
let requests = 0;
const host={};
const document={
  createElement(tag){assert.equal(tag,'script');return {remove(){}};},
  head:{appendChild(script){
    assert.match(script.src,/^models\/(qiniandian|trex_walk)\.glb\.js$/);
    if(++requests===1) return script.onerror();
    const file=read(script.src).toString();
    new Function('window',file)(host);
    const id=path.basename(script.src,'.glb.js');
    const source=script.src.slice(0,-3);
    if(fs.existsSync(path.resolve(__dirname,'..',source))){
      const unpacked=require('node:zlib').gunzipSync(Buffer.from(host[id+'Gzip'],'base64'));
      assert.ok(unpacked.equals(read(source)),id+' 源文件与运行资源不一致');
    }
    script.onload();
  }}
};
const models=new Function('THREE','window','document',
  scripts.slice(1).map(read).join('\n')+'\nreturn GameModels;')(require('../js/lib/three.min.js'),host,document);
async function test() {
  assert.equal(requests,0);
  await assert.rejects(models.load('trex_walk'),/无法加载 models\/trex_walk\.glb\.js/);
  const [rex,other] = await Promise.all([models.load('trex_walk'),models.load('trex_walk')]);
  assert.equal(requests,2);
  assert.notEqual(rex,other);
  const skinned=rex.getObjectByProperty('isSkinnedMesh',true);
  assert.equal(skinned.skeleton.bones.length,20);
  assert.ok(skinned.skeleton.bones.includes(rex.getObjectByName('FootL')));
  assert.notEqual(skinned.skeleton,other.getObjectByProperty('isSkinnedMesh',true).skeleton);
  const THREE=require('../js/lib/three.min.js');
  const build=new Function('THREE',read('js/characters/trex_v1.0.js').toString()+';return buildLakeTrex;')(THREE);
  const standingHeight=3.508;
  const {body,feet,pose,stride}=build(rex,standingHeight);
  const size=new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
  assert.ok(size.y>=4*standingHeight && size.y<4.2*standingHeight);
  assert.ok(Math.abs(size.x-41.5)<.1 && Math.abs(size.z-9.4)<.1);
  const footHeights=t=>{
    pose(t*stride);
    return feet.map(f=>f.getWorldPosition(new THREE.Vector3()).y);
  };
  const left=footHeights(.25),right=footHeights(.75);
  assert.ok(left[0]>left[1]+.9 && right[1]>right[0]+.9);
  assert.deepEqual(footHeights(1),footHeights(0));
  console.log('霸王龙骨骼独立、左右步循环、身高体长及宽度通过');
  const hall=await models.load('qiniandian');
  assert.equal(hall.children.length,20);
  for(const name of ['祈','年','殿','蓝琉璃瓦 3','石栏与御路 1','鎏金宝顶与匾框'])
    assert.ok(hall.getObjectByName(name),name);
  assert.equal(requests,3);
  assert.deepEqual(host,{});
  console.log('祈年殿匾额、资源缓存、失败重试和解压清理通过');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
