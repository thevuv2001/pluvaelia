/* Collects the licenses of the packages that a build takes in, because their code is passed on with it. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

/** Code and fonts that are copied into this repository, and so are in no package. */
const copied = [
  {
    name: 'ReUI',
    license: 'MIT',
    file: 'packages/pluvaelia-studio/src/components/LICENSE-ReUI.md',
  },
  {
    name: 'Be Vietnam Pro',
    license: 'OFL-1.1',
    file: 'packages/pluvaelia-studio/src/fonts/BeVietnamPro-OFL.txt',
  },
];

/** The folder of the package that a file belongs to: the nearest one whose package.json has a name and a version. */
function packageOf(file) {
  let folder = dirname(file);
  while (folder !== dirname(folder)) {
    const manifest = join(folder, 'package.json');
    if (existsSync(manifest)) {
      const { name, version, license } = JSON.parse(readFileSync(manifest, 'utf8'));
      if (name && version) {
        return { folder, name, version, license };
      }
    }
    folder = dirname(folder);
  }
}

/**
 * The text of all licenses, for the packages that these files come from.
 *
 * @param files - paths of the files that went into a build; those outside node_modules are left out
 * @param options - `copied`: names of the entries of the list above that the build holds
 */
export function licenseText(files, options = {}) {
  const packages = new Map();
  for (const file of files) {
    // Vite marks some files with a leading zero byte and a query behind the path.
    const path = resolve(root, file.replace(/^\0/, '').split('?')[0]);
    if (!/[/\\]node_modules[/\\]/.test(path) || !existsSync(path)) {
      continue;
    }
    const found = packageOf(path);
    if (found) {
      packages.set(`${found.name}@${found.version}`, found);
    }
  }
  const parts = [...packages.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([title, { folder, license }]) => {
      const names = readdirSync(folder);
      const name = names.find((entry) => /^licen[cs]e/i.test(entry));
      if (name) return { title, license, text: readFileSync(join(folder, name), 'utf8') };
      // Some packages have it at the end of their README only.
      const readme = names.find((entry) => /^readme/i.test(entry));
      const [, text] =
        /^#+ licen[cs]e\s+([^]+)$/im.exec(
          readme ? readFileSync(join(folder, readme), 'utf8') : ''
        ) ?? [];
      if (!text?.includes('Copyright')) {
        throw new Error(`${title} has no license file, so its license has to be added by hand`);
      }
      return { title, license, text };
    });
  for (const { name, license, file } of copied) {
    if (options.copied?.includes(name)) {
      parts.push({ title: name, license, text: readFileSync(join(root, file), 'utf8') });
    }
  }
  const line = '-'.repeat(80);
  return [
    'Pluvaelia contains the following third-party software and fonts.',
    ...parts.map(
      ({ title, license, text }) =>
        `${line}\n${title} (${license})\n${line}\n\n${text.replace(/\r\n/g, '\n').trim()}`
    ),
  ]
    .join('\n\n')
    .concat('\n');
}
