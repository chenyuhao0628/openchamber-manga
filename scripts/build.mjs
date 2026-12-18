import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, context } from 'esbuild';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wasmSrc = path.join(rootDir, 'node_modules/node-unrar-js/dist/js/unrar.wasm');
const wasmDest = path.join(rootDir, 'service/unrar.wasm');

async function copyWasm() {
  await mkdir(path.dirname(wasmDest), { recursive: true });
  await copyFile(wasmSrc, wasmDest);
}

const shared = {
  bundle: true,
  loader: { '.css': 'text' },
  logLevel: 'info',
};

const panel = {
  ...shared,
  entryPoints: [path.join(rootDir, 'src/panel/main.ts')],
  outfile: path.join(rootDir, 'panel/main.js'),
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
};

const service = {
  ...shared,
  entryPoints: [path.join(rootDir, 'src/service/main.ts')],
  outfile: path.join(rootDir, 'service/main.js'),
  format: 'esm',
  platform: 'node',
  target: 'node22',
  mainFields: ['main', 'module'],
  banner: {
    js: [
      `import { createRequire as __ocCreateRequire } from 'node:module';`,
      `import { fileURLToPath as __ocFileURLToPath } from 'node:url';`,
      `import { dirname as __ocDirname } from 'node:path';`,
      `const require = __ocCreateRequire(import.meta.url);`,
      `const __filename = __ocFileURLToPath(import.meta.url);`,
      `const __dirname = __ocDirname(__filename);`,
    ].join(' '),
  },
};

await copyWasm();

if (process.argv.includes('--watch')) {
  const contexts = await Promise.all([context(panel), context(service)]);
  await Promise.all(contexts.map((item) => item.watch()));
  console.log('watching…');
} else {
  await Promise.all([build(panel), build(service)]);
  console.log('built panel/main.js, service/main.js and service/unrar.wasm');
}
