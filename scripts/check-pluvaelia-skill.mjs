/* cspell:disable */
/* Draws every ```pluvaelia example of the Pluvaelia skill the way Pluvaelia Studio does.
 * Usage: node scripts/check-pluvaelia-skill.mjs [folder] [--shots <folder>]
 * Needs the Playwright Chromium. */
import { createServer } from 'node:http';
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const shotsAt = args.indexOf('--shots');
const shots = shotsAt >= 0 ? resolve(args.splice(shotsAt, 2)[1]) : '';
const folder = resolve(args[0] ?? join(root, 'demos/skill/pluvaelia-diagrams'));

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return walk(path);
    }
    return path.endsWith('.md') ? [path] : [];
  });

const examples = walk(folder).flatMap((path) => {
  const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  return [...text.matchAll(/^```pluvaelia\n([\S\s]*?)^```$/gm)].map((match) => ({
    name: `${relative(folder, path).replace(/\\/g, '/')}:${text.slice(0, match.index).split('\n').length}`,
    code: match[1].trimEnd(),
  }));
});

// The engine is TypeScript, so it is bundled here as Studio bundles it.
const bundle = await build({
  entryPoints: [join(root, 'packages/pluvaelia-studio/src/core/pluvaelia.ts')],
  bundle: true,
  format: 'esm',
  write: false,
});

const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (path === '/') {
    response.setHeader('content-type', 'text/html; charset=utf-8');
    response.end(
      '<!doctype html><body style="margin:0"><div id="host" style="display:inline-block;padding:16px"></div>'
    );
    return;
  }
  if (path === '/pluvaelia.js') {
    response.setHeader('content-type', 'text/javascript');
    response.end(bundle.outputFiles[0].text);
    return;
  }
  for (const base of ['packages/pluvaelia-studio/src/core']) {
    try {
      const body = readFileSync(join(root, base, path));
      response.setHeader('content-type', types[extname(path)] ?? 'application/octet-stream');
      response.end(body);
      return;
    } catch {
      /* try the next folder */
    }
  }
  response.statusCode = 404;
  response.end();
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const browser = await chromium
  .launch()
  .catch(() => chromium.launch({ channel: 'chrome' }))
  .catch(() => chromium.launch({ channel: 'msedge' }));
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.evaluate(async () => {
  const load = (path) => import(path);
  const { drawCode } = await load('/pluvaelia.js');
  const { themes, themeById } = await load('/themes.js');
  const { formatCode } = await load('/studio-indent.js');
  let serial = 0;
  globalThis.draw = (source) => {
    const match = /^((?:\s|\/\/[^\n]*\n)*)!theme\s+([\da-z-]+)\s*\n?/i.exec(source);
    const theme = match ? themeById(match[2]) : themes[0];
    if (!theme) {
      throw new Error(`Unknown theme ${match[2]}`);
    }
    const svg = drawCode(source, `check-${++serial}`, theme);
    const host = document.querySelector('#host');
    host.style.background = theme.paper;
    host.innerHTML = svg;
    const node = host.querySelector('svg');
    const width = node.viewBox?.baseVal?.width;
    if (width) {
      node.style.width = `${width}px`;
    }
    const box = node.getBoundingClientRect();
    return {
      empty: box.width < 20 || box.height < 20,
      tidy: formatCode(source),
    };
  };
});

if (shots) {
  mkdirSync(shots, { recursive: true });
}
let failed = 0;
for (const { name, code } of examples) {
  let problem = '';
  try {
    const result = await page.evaluate((source) => globalThis.draw(source), code);
    if (result.empty) {
      problem = 'drew nothing';
    } else if (result.tidy !== code) {
      problem = `indentation differs from the Studio formatter:\n${result.tidy}`;
    }
    if (shots) {
      await page
        .locator('#host')
        .screenshot({ path: join(shots, `${name.replace(/[/:]/g, '_')}.png`) });
    }
  } catch (error) {
    problem = error.message;
  }
  if (problem) {
    failed += 1;
    console.error(`FAIL ${name}\n  ${problem.split('\n').slice(0, 14).join('\n  ')}`);
  }
}
await browser.close();
server.close();
console.log(`${examples.length - failed}/${examples.length} examples drawn`);
process.exitCode = failed || examples.length === 0 ? 1 : 0;
