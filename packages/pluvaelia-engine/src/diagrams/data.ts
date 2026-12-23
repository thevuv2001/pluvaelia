/* cspell:disable */
import type { Value } from '../core/data.js';
import { DataError, readJson, readYaml } from '../core/data.js';
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import { takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawData } from '../render/data.js';

export interface Highlight {
  path: string[];
  color?: string;
  line: SourceLine;
}

interface Data {
  lines: SourceLine[];
  highlights: Highlight[];
  value?: Value;
  problems: Problems;
  opening: SourceLine;
}

const find = (value: Value | undefined, path: string[]): boolean =>
  path.length === 0 ||
  Boolean(
    value?.entries?.some(({ key, value: inner }) => key === path[0] && find(inner, path.slice(1)))
  );

const defineData = (id: string, read: (lines: SourceLine[]) => Value) =>
  defineDiagram<Data>({
    id,
    keywords: [id],
    braces: true,
    begin: (_, problems, opening) => ({ lines: [], highlights: [], problems, opening }),
    rules: [
      {
        pattern: 'highlight <path:text>',
        run: (data, _, line) => {
          // Below the first line of data it could be data as well.
          if (data.lines.length > 0) {
            return false;
          }
          const { text, color } = takeColor(line.text.replace(/^highlight\s+/i, ''));
          data.highlights.push({ path: text.split(/\s+\/\s+/).map(unquote), color, line });
        },
      },
      { pattern: '<source:text>', run: (data, _, line) => void data.lines.push(line) },
    ],
    end: (data) => {
      if (data.lines.length === 0) {
        data.problems.add(data.opening, 'Paste the data below this line.');
        return;
      }
      try {
        data.value = read(data.lines);
      } catch (error) {
        if (!(error instanceof DataError)) {
          throw error;
        }
        const line = data.lines.find(({ number }) => number === error.line) ?? data.lines[0];
        data.problems.add(line, error.message);
        return;
      }
      for (const { path, line } of data.highlights) {
        if (!find(data.value, path)) {
          data.problems.add(line, `There is no ${path.join(' / ')} in the data.`);
        }
      }
    },
    draw: ({ value, highlights }, frame, theme) => drawData(value, highlights, frame, theme),
  });

defineData('json', readJson);
defineData('yaml', readYaml);
