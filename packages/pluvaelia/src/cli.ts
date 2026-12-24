import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { text } from 'node:stream/consumers';
import { parseArgs } from 'node:util';
import { PluvaeliaError, render, themeNames } from './index.js';

/** Written in by build.mjs. */
declare const PLUVAELIA_VERSION: string;

const help = `Draws diagrams from text.

  pluvaelia plan.pluv                 writes plan.svg beside it
  pluvaelia plan.pluv -o out.svg      writes out.svg
  pluvaelia *.pluv                    writes one SVG for each file
  pluvaelia < plan.pluv > plan.svg    reads and writes streams

  -o, --output <file>   Where to write the SVG. A dash writes it to the terminal.
  -t, --theme <name>    ${themeNames.slice(0, 5).join(', ')},
                        ${themeNames.slice(5).join(', ')}
      --strict          Draw nothing when a line cannot be read
      --no-paper        Leave the background out
  -v, --version
  -h, --help
`;

/** A mistake in how the command was called. */
class Misuse extends Error {}

const options = {
  output: { type: 'string', short: 'o' },
  theme: { type: 'string', short: 't' },
  strict: { type: 'boolean' },
  paper: { type: 'boolean' },
  version: { type: 'boolean', short: 'v' },
  help: { type: 'boolean', short: 'h' },
} as const;

const read = () => {
  try {
    return parseArgs({ options, allowPositionals: true, allowNegative: true });
  } catch (error) {
    throw new Misuse((error as Error).message);
  }
};

const besides = (file: string) =>
  `${extname(file) === '' ? file : file.slice(0, -extname(file).length)}.svg`;

async function main() {
  const { values, positionals } = read();
  if (values.help) return void process.stdout.write(help);
  if (values.version) return void process.stdout.write(`${PLUVAELIA_VERSION}\n`);
  const { output, theme, strict, paper } = values;
  if (theme !== undefined && !themeNames.includes(theme.toLowerCase())) {
    throw new Misuse(`There is no theme "${theme}". The themes are ${themeNames.join(', ')}.`);
  }
  if (positionals.length === 0 && process.stdin.isTTY) return void process.stdout.write(help);
  const files = positionals.length > 0 ? positionals : ['-'];
  if (output !== undefined && files.length > 1) {
    throw new Misuse('With several files, leave --output out: each SVG goes beside its file.');
  }

  for (const file of files) {
    const target = output ?? (file === '-' ? '-' : besides(file));
    if (target === file && file !== '-') {
      throw new Misuse(`${file} would be written over. Name another file with --output.`);
    }
    const name = file === '-' ? 'input' : basename(file);
    try {
      const code = file === '-' ? await text(process.stdin) : await readFile(file, 'utf8');
      const { svg, problems } = render(code, { theme, strict, paper });
      for (const { line, column, message } of problems) {
        console.error(`${name}:${line}:${column}: ${message}`);
      }
      if (target === '-') process.stdout.write(`${svg}\n`);
      else await writeFile(target, `${svg}\n`);
    } catch (error) {
      process.exitCode = 1;
      if (error instanceof PluvaeliaError) {
        for (const { line, column, message } of error.problems) {
          console.error(`${name}:${line}:${column}: ${message}`);
        }
      } else console.error(`${name}: ${(error as Error).message}`);
    }
  }
}

try {
  await main();
} catch (error) {
  if (!(error instanceof Misuse)) throw error;
  console.error(`${error.message}\nSee pluvaelia --help.`);
  process.exitCode = 2;
}
