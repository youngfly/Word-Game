'use strict';

// 只在调用时读取模型。同步建场景和生成碰撞不依赖下载结果。
const GameModels = (() => {
  const paths = new Map([
    ['sphinx', 'models/sphinx.glb']
  ]);
  const cache = new Map();

  async function load(id) {
    if (!paths.has(id)) throw new Error('未登记模型 ' + id);
    if (!cache.has(id)) {
      const pending = new StaticGLTFLoader().loadAsync(paths.get(id)).catch(error => {
        cache.delete(id);
        throw error;
      });
      cache.set(id, pending);
    }
    // 各实例独立变换，几何和材质共享。
    return (await cache.get(id)).clone(true);
  }

  return Object.freeze({
    load,
    parse: buffer => new StaticGLTFLoader().parse(buffer)
  });
})();
