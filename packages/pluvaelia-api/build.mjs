import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { licenseText } from '../../scripts/third-party.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));

/* The page that draws comes first: its hash names the engine in every picture's ETag. */
const drawing = await build({
  absWorkingDir: here,
  metafile: true,
  entryPoints: ['src/page/draw.ts'],
  outfile: 'dist/page.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'chrome121',
  loader: { '.woff2': 'dataurl' },
});
const page = await readFile(new URL('dist/page.js', import.meta.url));
const engine = createHash('sha256').update(page).digest('hex').slice(0, 16);

const service = await build({
  absWorkingDir: here,
  metafile: true,
  // The same API, started as a server or called as a function of Vercel.
  entryPoints: ['src/server.ts', 'src/vercel.ts'],
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['playwright-core', '@sparticuz/chromium', 'pg-native'],
  loader: { '.md': 'text' },
  define: { PLUVAELIA_ENGINE: JSON.stringify(engine) },
  // Ajv is CommonJS and asks for its parts with require().
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
const files = [drawing, service].flatMap(({ metafile }) => Object.keys(metafile.inputs));
await writeFile(
  new URL('dist/licenses.txt', import.meta.url),
  licenseText(files.map((file) => resolve(here, file)))
);
console.log('Pluvaelia API built in packages/pluvaelia-api/dist');
