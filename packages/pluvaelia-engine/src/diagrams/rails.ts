/* cspell:disable */
import { defineDiagram } from '../core/diagram.js';
import { readEbnf } from '../core/ebnf.js';
import type { Rail } from '../core/rails.js';
import { RailError } from '../core/rails.js';
import { readRegex } from '../core/regex.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawRails } from '../render/rails.js';

export interface Track {
  name: string;
  rail: Rail;
  line: number;
}

const tryRead = (read: () => Rail, line: SourceLine, start: number, problems: Problems) => {
  try {
    return read();
  } catch (error) {
    if (!(error instanceof RailError)) {
      throw error;
    }
    problems.add({ ...line, column: line.column + start + error.at, text: '?' }, error.message);
    return undefined;
  }
};

interface Grammar {
  drafts: { name: string; source: string; line: SourceLine; start: number }[];
  tracks: Track[];
  problems: Problems;
}

defineDiagram<Grammar>({
  id: 'ebnf',
  keywords: ['ebnf'],
  begin: (_, problems) => ({ drafts: [], tracks: [], problems }),
  rules: [
    {
      pattern: '<source:text>',
      run: ({ drafts }, _, line) => {
        const [head, name] = /^([\p{L}_][\p{L}\p{N}_-]*)\s*=\s*/u.exec(line.text) ?? [];
        if (name) {
          drafts.push({ name, source: line.text.slice(head!.length), line, start: head!.length });
          return;
        }
        const last = drafts.at(-1);
        // A line that begins with | goes on with the rule above it.
        if (!last || !line.text.startsWith('|')) {
          return false;
        }
        last.source += ` ${line.text}`;
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: number = [ "-" ] digit+',
  end: ({ drafts, tracks, problems }) => {
    for (const { name, source, line, start } of drafts) {
      const text = source.replace(/\s*;$/, '');
      const rail = tryRead(() => readEbnf(text), line, start, problems);
      if (rail) {
        tracks.push({ name, rail, line: line.number });
      }
    }
  },
  draw: ({ tracks }, frame, theme) => drawRails(tracks, frame, theme),
});

interface Expressions {
  useWords: boolean;
  tracks: Track[];
  problems: Problems;
}

defineDiagram<Expressions>({
  id: 'regex',
  keywords: ['regex'],
  begin: (_, problems) => ({ useWords: false, tracks: [], problems }),
  rules: [
    {
      pattern: 'words on',
      run: (state) => {
        if (state.tracks.length > 0) {
          return false;
        }
        state.useWords = true;
      },
    },
    {
      pattern: '<source:text>',
      run: ({ useWords, tracks, problems }, _, line) => {
        const rail = tryRead(() => readRegex(line.text, useWords), line, 0, problems);
        if (rail) {
          tracks.push({ name: '', rail, line: line.number });
        }
      },
    },
  ],
  draw: ({ tracks }, frame, theme) => drawRails(tracks, frame, theme),
});
