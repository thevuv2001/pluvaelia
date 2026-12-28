import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

await build({
  absWorkingDir: here,
  entryPoints: ['src/vercel.ts'],
  outfile: 'dist/vercel.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  // An optional part of pg in C, which is not installed.
  external: ['pg-native'],
  loader: { '.md': 'text' },
  // pg is CommonJS and asks for its parts with require().
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
console.log('Pluvaelia accounts built in packages/pluvaelia-account/dist');
