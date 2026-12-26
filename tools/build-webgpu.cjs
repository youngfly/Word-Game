// 仅更新本地发行文件时需要 Node 和 npm。游戏运行时不依赖 npm 或 CDN。
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const work = path.join(root, 'tests', 'webgpu-build');
const modules = path.join(work, 'node_modules');
const lib = path.join(root, 'js', 'lib');
for (const [name, version] of [['three', '0.182.0'], ['esbuild', '0.27.2']]) {
  const manifest = path.join(modules, name, 'package.json');
  if (!fs.existsSync(manifest) || require(manifest).version !== version) {
    throw new Error('请按 README 安装 ' + name + '@' + version);
  }
}
const entry = path.join(work, 'entry.js');
fs.writeFileSync(entry, `export * from 'three/webgpu';
`);
require(path.join(modules, 'esbuild')).buildSync({
  absWorkingDir: root,
  entryPoints: [entry],
  outfile: path.join(lib, 'three.webgpu.min.js'),
  globalName: 'THREE',
  format: 'iife',
  bundle: true,
  minify: true,
  legalComments: 'inline'
});
fs.copyFileSync(path.join(modules, 'three', 'LICENSE'), path.join(lib, 'three.webgpu.LICENSE.txt'));
