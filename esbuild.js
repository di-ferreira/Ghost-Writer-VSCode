// Bundle da extensão para out/extension.js (CJS, plataforma Node).
// Uso: node esbuild.js [--watch] [--production]
const path = require('node:path');
const esbuild = require('esbuild');

const root = __dirname;
const entry = path.join(root, 'src', 'extension', 'extension.ts');
const out = path.join(root, 'out', 'extension.js');
const watch = process.argv.includes('--watch');
const production = process.argv.includes('--production');

const options = {
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['vscode'],
  sourcemap: true,
  outfile: out,
  minify: production,
};

if (watch) {
  esbuild.watch(options).then((watcher) => {
    process.on('exit', () => watcher.stop());
  });
} else {
  esbuild.build(options).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
