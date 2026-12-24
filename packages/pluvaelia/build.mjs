/* Builds what npm gets: the library, the command, one file for a <script> tag, and the types. */
import { build } from 'esbuild';
import { generateDtsBundle } from 'dts-bundle-generator';
import { chmod, copyFile, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const { version } = JSON.parse(await readFile(at('package.json'), 'utf8'));

await rm(at('dist'), { recursive: true, force: true });

const common = {
  absWorkingDir: here,
  bundle: true,
  // The browsers of browserslist in the root
  target: ['chrome121', 'firefox123', 'safari17.4', 'node22'],
  define: { PLUVAELIA_VERSION: JSON.stringify(version) },
  logLevel: 'warning',
};
await build({
  ...common,
  entryPoints: ['src/index.ts', 'src/page.ts', 'src/cli.ts'],
  outdir: 'dist',
  format: 'esm',
  splitting: true,
  chunkNames: 'shared-[hash]',
  external: ['node:*'],
});
await build({
  ...common,
  entryPoints: ['src/script.ts'],
  outfile: 'dist/pluvaelia.min.js',
  format: 'iife',
  minify: true,
  banner: { js: `/*! Pluvaelia ${version} | MIT | https://github.com/thevuv2001/pluvaelia */` },
});

const cli = at('dist/cli.js');
await writeFile(cli, `#!/usr/bin/env node\n${await readFile(cli, 'utf8')}`);
await chmod(cli, 0o755);

const names = ['index', 'page'];
const types = generateDtsBundle(
  names.map((name) => ({
    filePath: at(`src/${name}.ts`),
    output: { noBanner: true, exportReferencedTypes: false },
  })),
  { preferredConfigPath: at('tsconfig.json') }
);
for (const [i, name] of names.entries()) await writeFile(at(`dist/${name}.d.ts`), types[i]);

await copyFile(at('../../LICENSE'), at('LICENSE'));
console.log(`Pluvaelia ${version} for npm built in packages/pluvaelia/dist`);
