/* Puts Studio and the API into .vercel/output, the folder that Vercel takes as a finished build.
   Run by "pnpm build:vercel" after the API is built. */
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const api = fileURLToPath(new URL('..', import.meta.url));
const root = join(api, '../..');
const output = join(root, '.vercel/output');
const site = join(output, 'static');
const functions = join(output, 'functions/api.func');
const accounts = join(output, 'functions/account.func');
/** What Vercel takes at most for one function. */
const maxFunction = 250 * 1024 * 1024;

await rm(output, { recursive: true, force: true });
await mkdir(functions, { recursive: true });

/* ---------- the pages ---------- */

await cp(join(root, 'demos'), site, { recursive: true });

/* ---------- the API ---------- */

/** Copies a package and what it needs, as real files: a function may not link out of its folder. */
async function copyPackage(name, from) {
  const require = createRequire(from);
  const folder = require.resolve
    .paths(name)
    .map((path) => join(path, name))
    .find((path) => require('node:fs').existsSync(join(path, 'package.json')));
  if (!folder) throw new Error(`The package ${name} is not installed: run "pnpm install" first.`);
  const target = join(functions, 'node_modules', name);
  await mkdir(dirname(target), { recursive: true });
  const real = require('node:fs').realpathSync(folder);
  await cp(real, target, {
    recursive: true,
    filter: (path) => !path.slice(real.length).includes('node_modules') && !path.endsWith('.map'),
  });
  const { dependencies = {} } = JSON.parse(await readFile(join(real, 'package.json'), 'utf8'));
  for (const needed of Object.keys(dependencies)) {
    await copyPackage(needed, join(real, 'package.json'));
  }
}

for (const name of ['vercel.mjs', 'page.js']) {
  await cp(join(api, 'dist', name), join(functions, name));
}
for (const name of ['playwright-core', '@sparticuz/chromium']) {
  await copyPackage(name, join(api, 'package.json'));
}

const write = (path, value) => writeFile(join(output, path), `${JSON.stringify(value, null, 2)}\n`);
await write('functions/api.func/.vc-config.json', {
  runtime: 'nodejs24.x',
  handler: 'vercel.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  // The browser draws faster with more memory; 2 GB is what the free plan has.
  memory: 2048,
  maxDuration: 60,
});

/* ---------- the accounts ---------- */

await mkdir(accounts, { recursive: true });
await cp(join(root, 'packages/pluvaelia-account/dist/vercel.mjs'), join(accounts, 'vercel.mjs'));
await write('functions/account.func/.vc-config.json', {
  runtime: 'nodejs24.x',
  handler: 'vercel.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  // The AI may take three turns for one answer.
  maxDuration: 60,
});

const seconds = { day: 86_400, year: 31_536_000 };
await write('config.json', {
  version: 3,
  routes: [
    {
      src: '/.*',
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
      continue: true,
    },
    {
      src: '/studio/(fonts|emoji)/.*',
      headers: { 'Cache-Control': `public, max-age=${seconds.day}` },
      continue: true,
    },
    { src: '/api/account(?:/.*)?', dest: '/account' },
    { src: '/api/.*', dest: '/api' },
    // The links in a page count from its folder, so the slash at the end matters.
    {
      src: '/(docs(?:/[\\w-]+)?|studio|privacy|terms|skill)',
      status: 308,
      headers: { Location: '/$1/' },
    },
    { handle: 'filesystem' },
  ],
});

/* ---------- what came out ---------- */

async function sizeOf(folder) {
  let bytes = 0;
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) bytes += (await stat(join(entry.parentPath, entry.name))).size;
  }
  return bytes;
}
const megabytes = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const size = await sizeOf(functions);
if (size > maxFunction) {
  throw new Error(`The function has ${megabytes(size)}; Vercel takes ${megabytes(maxFunction)}.`);
}
console.log(`Built .vercel/output: pages ${megabytes(await sizeOf(site))}, API ${megabytes(size)}`);
