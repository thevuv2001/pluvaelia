import {
  copyFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import { licenseText } from '../../scripts/third-party.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const demos = join(root, 'demos');
const outDir = join(demos, 'studio');

/* Emoji names for the ReUI emoji picker, served from Studio itself, not from a CDN. */
const emojiData = dirname(createRequire(import.meta.url).resolve('emojibase-data/package.json'));
/* Packages that the build takes styles, a font or data from. Vite does not list those as modules. */
const taken = [
  'emojibase-data',
  '@fontsource-variable/jetbrains-mono',
  'tailwindcss',
  'tw-animate-css',
];
const emojiFiles = ['data.json', 'messages.json'];

const types: Record<string, string> = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
};

function studioFiles(): Plugin {
  return {
    name: 'studio-files',
    writeBundle(_options, bundle) {
      const files = Object.values(bundle).flatMap((part) =>
        part.type === 'chunk' ? Object.keys(part.modules) : []
      );
      writeFileSync(
        join(outDir, 'licenses.txt'),
        licenseText(
          [...files, ...taken.map((name) => join(here, 'node_modules', name, 'package.json'))],
          {
            copied: ['ReUI', 'Be Vietnam Pro'],
          }
        )
      );
      const folder = join(outDir, 'emoji', 'en');
      mkdirSync(folder, { recursive: true });
      for (const name of emojiFiles) {
        copyFileSync(join(emojiData, 'en', name), join(folder, name));
      }
    },
    /* In development the downloads come from where the build leaves them. */
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = decodeURIComponent((request.url ?? '/').split('?')[0]);
        // docs.html and studio.html stand for the pages that the build writes.
        if (/^\/docs(?:\/[\w-]*)*$/.test(path)) request.url = '/docs.html';
        if (/^\/studio\/?$/.test(path)) request.url = '/studio.html';
        const emoji = path.startsWith('/studio/emoji/');
        const file = [
          ...(emoji ? [join(emojiData, path.slice('/studio/emoji/'.length))] : []),
          join(demos, path),
        ].find((name) => extname(name) !== '.html' && existsSync(name) && statSync(name).isFile());
        if (!file || path.startsWith('/src/') || path.startsWith('/node_modules/')) {
          next();
          return;
        }
        response.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(response);
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  root: here,
  base: command === 'build' ? './' : '/',
  publicDir: false,
  // The image API, when "pnpm start:api" runs beside the development server.
  server: { proxy: { '/api': 'http://127.0.0.1:8090' } },
  plugins: [tailwindcss(), studioFiles()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${join(here, 'src')}/` },
      { find: /^shiki(\/.*)?$/, replacement: join(here, 'src/lib/shiki-stub.ts') },
    ],
  },
  build: {
    outDir,
    emptyOutDir: true,
    target: ['chrome121', 'firefox123', 'safari17.4'],
    // The Studio folder is served without a build step, so file names stay the same between builds.
    rollupOptions: {
      input: { studio: join(here, 'src/main.tsx'), home: join(here, 'src/home.ts') },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: (asset) =>
          asset.names[0]?.endsWith('.css') ? 'studio.css' : 'fonts/[name][extname]',
        // The front page needs the engine, and nothing else of Studio.
        manualChunks: (id) => {
          if (id.includes('node_modules')) return 'vendor';
          return /pluvaelia-engine|src\/(?:core\/(?:pluvaelia|theme-line|themes)|lib\/(?:engine|highlight|store)|texts)\./.test(
            id
          )
            ? 'engine'
            : undefined;
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
}));
