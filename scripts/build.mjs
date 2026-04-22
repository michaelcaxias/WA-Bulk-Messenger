import { mkdir, copyFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const distDir = join(rootDir, 'dist');

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });

await esbuild.build({
  bundle: true,
  entryPoints: [join(rootDir, 'src/content-script/index.js')],
  format: 'iife',
  outfile: join(distDir, 'content-script.js'),
  target: 'chrome114'
});

await esbuild.build({
  bundle: true,
  entryPoints: [join(rootDir, 'src/popup/index.js')],
  format: 'iife',
  outfile: join(distDir, 'popup.js'),
  target: 'chrome114'
});

await copyFile(join(rootDir, 'src/popup/popup.css'), join(distDir, 'popup.css'));
await copyFile(join(rootDir, 'src/popup/popup.html'), join(distDir, 'popup.html'));
await copyFile(join(rootDir, 'manifest.json'), join(distDir, 'manifest.json'));
