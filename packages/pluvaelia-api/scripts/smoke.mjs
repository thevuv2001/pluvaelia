/* Draws every sample of the Studio guides through a running API: node scripts/smoke.mjs [address] [folder] */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// The guides are TypeScript, so they are bundled in memory first.
const bundle = await build({
  entryPoints: [
    fileURLToPath(new URL('../../pluvaelia-studio/src/guides/index.ts', import.meta.url)),
  ],
  bundle: true,
  format: 'esm',
  write: false,
});
const { guides } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`
);

const [address = 'http://localhost:8090/api/v1', folder] = process.argv.slice(2);
const starts = {
  png: (image) => image.subarray(1, 4).toString() === 'PNG',
  jpeg: (image) => image.readUInt16BE(0) === 0xffd8,
  webp: (image) => image.subarray(8, 12).toString() === 'WEBP',
  svg: (image) => image.toString().startsWith('<svg'),
};
const formats = Object.keys(starts);
const headers = { 'Content-Type': 'application/json' };
if (process.env.PLUVAELIA_API_KEY)
  headers.Authorization = `Bearer ${process.env.PLUVAELIA_API_KEY}`;

const jobs = guides.flatMap(({ id, sections }) =>
  sections
    .filter(({ code }) => code)
    .flatMap(({ code }, index) =>
      formats.map((format) => ({ name: `${id}-${index + 1}.${format}`, code, format }))
    )
);
if (folder) await mkdir(folder, { recursive: true });

let failed = 0;
const total = jobs.length;
async function work() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { name, code, format } = job;
    const response = await fetch(`${address}/images`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ code, format }),
    });
    const image = Buffer.from(await response.arrayBuffer());
    if (!response.ok || !starts[format](image)) {
      failed += 1;
      console.error(`${name}: ${response.status} ${image.toString().slice(0, 300)}`);
    } else if (folder) {
      await writeFile(join(folder, name), image);
    }
  }
}
await Promise.all([work(), work(), work(), work()]);
console.log(`${total - failed} of ${total} images drawn`);
process.exitCode = failed ? 1 : 0;
