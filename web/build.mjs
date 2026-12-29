import { rollup } from 'rollup';
import resolve from '@rollup/plugin-node-resolve';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname);
const bundle = await rollup({
  input: path.join(root, 'src', 'main.js'),
  plugins: [resolve()]
});

const { output } = await bundle.generate({
  format: 'iife',
  name: 'SrinagarGame'
});
await bundle.close();

const jsCode = output[0].code;
const template = await fs.readFile(path.join(root, 'src', 'index.html'), 'utf8');
const finalHtml = template.replace(
  '<!-- BUNDLED_SCRIPT_PLACEHOLDER -->',
  () => `<script>\n${jsCode}\n</script>`
);

const distDir = path.join(root, 'dist');
await fs.mkdir(distDir, { recursive: true });
const outFile = path.join(distDir, 'index.html');
await fs.writeFile(outFile, finalHtml, 'utf8');
console.log(`Built self-contained browser game: ${outFile} (${(Buffer.byteLength(finalHtml) / 1024).toFixed(1)} KB)`);
