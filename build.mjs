// Bundles src/rer3d.js (with three.js) into one self-contained rer3d.html.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const out = await build({ entryPoints: ['src/rer3d.js'], bundle: true, minify: true, format: 'iife', write: false, legalComments: 'none',
  // DRACOLoader builds a default decoder URL from import.meta.url at load time; the page sets its own path.
  define: { 'import.meta.url': '"https://cdn.jsdelivr.net/npm/three/examples/jsm/loaders/DRACOLoader.js"' } });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/rer3d.html', 'utf8').replace('<!--BUNDLE-->', () => `<script>${js}</script>`);
writeFileSync('rer3d.html', html);
console.log('rer3d.html', (html.length / 1024).toFixed(0) + ' KB');
