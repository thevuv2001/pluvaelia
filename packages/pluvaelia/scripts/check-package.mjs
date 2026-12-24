/* Packs the package as npm would, installs it into an empty project, and uses it there: as a library,
   with its types, as a command, and on a page. Run "pnpm --filter pluvaelia build" first. */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = fileURLToPath(new URL('..', import.meta.url));
const project = await mkdtemp(join(tmpdir(), 'pluvaelia-package-'));
const windows = process.platform === 'win32';
const npm = (args, cwd) =>
  execFileSync('npm', args, {
    cwd,
    encoding: 'utf8',
    shell: windows,
    stdio: ['ignore', 'pipe', 2],
  });
const node = (args, input) =>
  spawnSync(process.execPath, args, { cwd: project, encoding: 'utf8', input });
const code = 'activity\nstart\n: Write text\nstop\n';

try {
  const [packed] = JSON.parse(
    npm(['pack', '--ignore-scripts', '--json', '--pack-destination', project], here)
  );
  const inside = packed.files.map(({ path }) => path).sort();
  for (const path of inside) {
    assert.match(path, /^(?:dist\/[\w.-]+\.(?:js|d\.ts)|LICENSE|README\.md|package\.json)$/);
  }
  assert.ok(inside.includes('LICENSE') && inside.includes('README.md'));
  await writeFile(join(project, 'package.json'), '{ "private": true, "type": "module" }');
  npm(['install', '--no-audit', '--no-fund', `./${packed.filename}`], project);
  const installed = join(project, 'node_modules/pluvaelia');
  console.log(`installed: ${inside.length} files, ${Math.round(packed.size / 1024)} KB packed`);

  /* ---------- the examples of the README ---------- */

  const readme = await readFile(join(installed, 'README.md'), 'utf8');
  const [, example] = /```js\n(import \{ render \}.*?)```/s.exec(readme);
  await writeFile(
    join(project, 'use.js'),
    `${example}\nif (problems.length || !svg.includes('Looks')) throw new Error(JSON.stringify(problems));`
  );
  const used = node(['use.js']);
  assert.equal(used.status, 0, used.stderr);
  console.log('library: ok');

  /* ---------- types ---------- */

  await writeFile(
    join(project, 'use.ts'),
    `import { render, PluvaeliaError, type Options } from 'pluvaelia';
const options: Options = { theme: 'cerulean', strict: true };
const width: number = render('', options).width;
// @ts-expect-error A theme is no number
render('', { theme: 1 });
export { width, PluvaeliaError };`
  );
  const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'));
  // Without the types of a page, as a project for Node has it
  const typed = ['--noEmit', '--strict', '--target', 'es2022', '--module', 'nodenext', 'use.ts'];
  const checked = node([tsc, ...typed, '--lib', 'es2022']);
  assert.equal(checked.status, 0, checked.stdout);
  console.log('types: ok');

  /* ---------- the command ---------- */

  const cli = (args, input) => node([join(installed, 'dist/cli.js'), ...args], input);
  await writeFile(join(project, 'plan.pluv'), code);
  assert.equal(cli(['plan.pluv']).status, 0);
  assert.match(await readFile(join(project, 'plan.svg'), 'utf8'), /^<svg .*Write/s);
  assert.match(cli(['-t', 'hacker'], code).stdout, /^<svg .*#b5e853/s);
  assert.equal(cli(['--version']).stdout.trim(), packed.version);
  const partly = cli([], 'activity\nstart\nnonsense\n: Write text\nstop');
  assert.equal(partly.status, 0);
  assert.match(partly.stderr, /^input:3:1: /);
  assert.equal(cli(['--strict'], 'activity\nnonsense').status, 1);
  assert.equal(cli(['missing.pluv']).status, 1);
  assert.equal(cli(['-t', 'forest'], code).status, 2);
  assert.equal(cli(['--wrong']).status, 2);
  assert.equal(cli(['plan.svg']).status, 2);
  assert.ok((await readdir(join(project, 'node_modules/.bin'))).includes('pluvaelia'));
  console.log('command: ok');

  /* ---------- a page ---------- */

  const browser = await chromium
    .launch()
    .catch(() => chromium.launch({ channel: 'chrome' }))
    .catch(() => chromium.launch({ channel: 'msedge' }));
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', ({ message }) => errors.push(message));
    page.on('console', (entry) => entry.type() === 'error' && errors.push(entry.text()));
    const script = await readFile(join(installed, 'dist/pluvaelia.min.js'), 'utf8');
    const [, block] = /```html\n(<pre.*?<\/pre>)/s.exec(readme);
    const blocks = `${block}<pre><code class="language-pluvaelia">${code}</code></pre>`;
    const html = (attribute) => `<body>${blocks}<script ${attribute}>${script}</script></body>`;

    await page.setContent(html(''));
    assert.equal(await page.locator('svg').count(), 2);
    assert.equal(await page.locator('pre').count(), 0);
    const ids = await page.locator('svg').evaluateAll((all) => all.map(({ id }) => id));
    assert.equal(new Set(ids).size, 2);
    assert.deepEqual(errors, []);

    await page.setContent(html('data-manual'));
    assert.equal(await page.locator('svg').count(), 0);
    assert.equal(await page.evaluate(() => window.pluvaelia.run({ theme: 'hacker' }).length), 2);

    await page.setContent(`<pre class="pluvaelia">nothing known</pre><script>${script}</script>`);
    assert.equal(await page.locator('pre').textContent(), 'nothing known');
    assert.equal(errors.length, 1);
  } finally {
    await browser.close();
  }
  console.log('page: ok');
} finally {
  await rm(project, { recursive: true, force: true });
}
