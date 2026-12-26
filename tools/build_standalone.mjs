// Optional: makes dist/logic-writing-studio.html, one file that opens by double-click.
//   npm install --no-save esbuild && node tools/build_standalone.mjs
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), read = p => readFile(root + p, 'utf8');
const paths = [...(await read('app/data.js')).matchAll(/'((?:datasets|review|config|demo-data)\/[^']+\.json)'/g)].map(m => m[1]);
const files = Object.fromEntries(await Promise.all(paths.map(async p => [p, JSON.parse(await read(p))])));
const js = (await build({ entryPoints: [root + 'app/main.js'], bundle: true, format: 'iife', write: false, charset: 'utf8' })).outputFiles[0].text;
const font = (await readFile(root + 'app/fonts/host-grotesk-latin-wght-normal.woff2')).toString('base64');
const css = (await read('app/styles/main.css')).replace('../fonts/host-grotesk-latin-wght-normal.woff2', () => 'data:font/woff2;base64,' + font);
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const html = (await read('index.html')).replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script>globalThis.__STUDIO_FILES__=${JSON.stringify(files).replace(/</g, '\\u003c')}</script>\n<script>${safe(js)}</script>`);
await mkdir(root + 'dist', { recursive: true }); await writeFile(root + 'dist/logic-writing-studio.html', html);
console.log(`dist/logic-writing-studio.html, ${(html.length / 1024).toFixed(0)} KB`);
