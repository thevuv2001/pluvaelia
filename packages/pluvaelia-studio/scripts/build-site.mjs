/* Writes every page of the site into demos/. Part of "pnpm build:studio".

   With --pictures http://localhost:8090 it also draws the pictures of these pages with the image API
   that "pnpm start:api" runs. The pictures are committed, so this is needed only when they change. */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { format, resolveConfig } from 'prettier';
import { createServer } from 'vite';

const studio = fileURLToPath(new URL('..', import.meta.url));
const demos = join(studio, '../../demos');
const { values } = parseArgs({ options: { pictures: { type: 'string' } } });

// Studio keeps its settings in the browser. Here is no browser, and nothing to remember.
globalThis.localStorage = { getItem: () => null, setItem: () => undefined };
globalThis.document = { documentElement: {} };

async function put(path, content) {
  await mkdir(dirname(join(demos, path)), { recursive: true });
  const file = join(demos, path);
  // The commit hook formats these pages, so the build does too: the same input gives the same file.
  const text = path.endsWith('.html')
    ? await format(content, { ...(await resolveConfig(file)), filepath: file })
    : content;
  await writeFile(file, text);
}

const server = await createServer({
  root: studio,
  configFile: join(studio, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'warn',
});
try {
  const { siteFiles, pictureCodes, missing } = await server.ssrLoadModule('/src/site/render.tsx');
  await rm(join(demos, 'sitemap.xml'), { force: true });
  // A guide that is gone leaves no page behind.
  await rm(join(demos, 'docs'), { recursive: true, force: true });
  for (const [path, text] of Object.entries(siteFiles())) await put(path, text);

  for (const [name, code] of values.pictures ? Object.entries(pictureCodes()) : []) {
    const answer = await fetch(`${values.pictures}/api/v1/images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, format: 'png', scale: 2 }),
    });
    if (!answer.ok) throw new Error(`${name}: ${await answer.text()}`);
    await put(`site/${name}.png`, Buffer.from(await answer.arrayBuffer()));
  }

  const gaps = missing();
  if (gaps.length > 0) {
    console.warn(`src/site/company.json does not say yet: ${gaps.join(', ')}.`);
  }
} finally {
  await server.close();
}
