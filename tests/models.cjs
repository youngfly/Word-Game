const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'..',name));
const scripts = ['js/lib/three.min.js','js/models/GLTFLoader.js','js/models/models_v1.0.js'];
for (const file of ['index.html','architecture.html','Preview.html']) {
  const html = read(file).toString();
  const sources = [...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(sources.slice(0,3),scripts);
  for (const src of sources) read(src);
  if (file==='Preview.html') new Function(html.match(/<script>([\s\S]+?)<\/script>/)[1]);
}
let requests = 0;
const fetchModel = async url => {
  assert.equal(url,'models/sphinx.glb');
  if (++requests===1) return {ok:false,status:404};
  return {ok:true,arrayBuffer:async()=>Uint8Array.from(read(url)).buffer};
};
const models = new Function('THREE','fetch',
  scripts.slice(1).map(read).join('\n')+'\nreturn GameModels;')(require('../js/lib/three.min.js'),fetchModel);
async function test() {
  assert.equal(requests,0);
  await assert.rejects(models.load('sphinx'),/404/);
  const [a,b] = await Promise.all([models.load('sphinx'),models.load('sphinx')]);
  assert.equal(requests,2);
  assert.notEqual(a,b);
  const meshes = [];
  a.traverse(o=>{if(o.isMesh) meshes.push(o);});
  assert.ok(meshes.length && a.getObjectByName('Tail'));
  console.log('GLB meshes:',meshes.length);
}
test().catch(e=>{console.error(e);process.exitCode=1;});
