/* cspell:disable */
import { readAmount } from '../core/amount.js';
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import type { Item } from '../core/outline.js';
import { Outline, takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { readWork } from '../core/work.js';
import {
  drawCanvas,
  drawHeatmap,
  drawKanban,
  drawStoryMap,
  drawSwot,
  drawTable,
} from '../render/boards.js';

export interface Cell {
  text: string;
  color?: string;
}

export interface Grid {
  rows: { cells: Cell[]; line: number }[];
  aligns: ('start' | 'middle' | 'end')[];
  marks: { sign: string; text: string; color?: string; line: number }[];
  unit?: string;
  problems: Problems;
  opening: SourceLine;
}

const beginGrid = (_: string, problems: Problems, opening: SourceLine): Grid => ({
  rows: [],
  aligns: [],
  marks: [],
  problems,
  opening,
});

const addRow = (grid: Grid, line: SourceLine) => {
  const texts = line.text.replace(/^\|/, '').replace(/\|$/, '').split('|');
  if (
    grid.rows.length === 1 &&
    grid.aligns.length === 0 &&
    texts.every((text) => /^\s*:?-+:?\s*$/.test(text))
  ) {
    grid.aligns = texts.map((text) => {
      const [left, right] = [text.trim().startsWith(':'), text.trim().endsWith(':')];
      return left && right ? 'middle' : right ? 'end' : 'start';
    });
    return;
  }
  const cells = texts.map((text) => takeColor(text.trim()));
  const first = grid.rows[0]?.cells.length;
  if (first !== undefined && cells.length !== first) {
    grid.problems.add(line, `This row has ${cells.length} cells, the first one ${first}.`);
  }
  grid.rows.push({ cells, line: line.number });
};

const needRows = ({ rows, problems, opening }: Grid) => {
  if (rows.length === 0) {
    problems.add(opening, 'There is no row yet. For example: | Task | Ann |');
  }
};

defineDiagram<Grid>({
  id: 'table',
  keywords: ['table'],
  begin: beginGrid,
  rules: [
    { pattern: '| <source:text>', run: (grid, _, line) => addRow(grid, line) },
    {
      pattern: 'mark <sign> : <text>',
      run: (grid, { sign = '', text = '' }, line) => {
        const { text: words, color } = takeColor(text);
        grid.marks.push({ sign, text: words, color, line: line.number });
      },
    },
  ],
  explain: () => 'Every row of a table stands between | signs.',
  end: needRows,
  draw: drawTable,
});

defineDiagram<Grid>({
  id: 'heatmap',
  keywords: ['heatmap'],
  begin: beginGrid,
  rules: [
    { pattern: '| <source:text>', run: (grid, _, line) => addRow(grid, line) },
    { pattern: 'unit <text>', run: (grid, { text }) => void (grid.unit = text) },
  ],
  explain: () => 'Every row of a table stands between | signs.',
  end: (grid) => {
    needRows(grid);
    for (const { cells, line } of grid.rows.slice(1)) {
      const wrong = cells.slice(1).find(({ text }) => text && Number.isNaN(readAmount(text)));
      if (wrong) {
        grid.problems.add(
          { text: wrong.text, number: line, column: 1 },
          `${wrong.text} is not a number.`
        );
      }
    }
  },
  draw: drawHeatmap,
});

export interface Part {
  title?: string;
  color?: string;
  items: { text: string; line: number }[];
  line: number;
}

export type Parts = Map<string, Part>;

/** Sheets with a fixed number of named fields. */
const defineSheet = (id: string, names: string[], draw: typeof drawSwot) =>
  defineDiagram<{ parts: Parts; last?: Part }>({
    id,
    keywords: [id],
    begin: () => ({ parts: new Map() }),
    rules: [
      {
        pattern: '- <text>',
        run: ({ last }, { text = '' }, line) => {
          if (!last) {
            return false;
          }
          last.items.push({ text, line: line.number });
        },
      },
      {
        pattern: `${names.join('|')} [as <label:text>]`,
        run: (state, { label = '' }, line) => {
          const name = line.text.split(/\s/)[0].toLowerCase();
          const { text, color } = takeColor(label);
          const own = /^\S+\s+(#\w+)$/.exec(line.text);
          state.last = {
            title: unquote(text) || undefined,
            color: color ?? (own ? takeColor(own[0]).color : undefined),
            items: [],
            line: line.number,
          };
          state.parts.set(name, state.last);
        },
      },
      {
        pattern: `${names.join('|')} <color:text>`,
        run: (state, { color = '' }, line) => {
          const found = takeColor(` ${color}`);
          if (found.text.trim() || !found.color) {
            return false;
          }
          state.last = { color: found.color, items: [], line: line.number };
          state.parts.set(line.text.split(/\s/)[0].toLowerCase(), state.last);
        },
      },
    ],
    explain: () => `A field begins with ${names.join(', ')}. The lines below it begin with -.`,
    draw: ({ parts }, frame, theme) => draw(parts, frame, theme),
  });

defineSheet('swot', ['strengths', 'weaknesses', 'opportunities', 'threats'], drawSwot);
defineSheet(
  'businessCanvas',
  [
    'partners',
    'activities',
    'resources',
    'value',
    'relationships',
    'channels',
    'segments',
    'costs',
    'revenue',
  ],
  drawCanvas
);

export interface Story extends Item {
  release?: string;
  children: Story[];
}

export interface StoryMap {
  outline: Outline;
  releases: string[];
  opening: SourceLine;
}

/** `Text [remark]` */
export const takeRemark = (text: string): { text: string; remark?: string } => {
  const [, rest, remark] = /^(.*?)\s*\[([^\]]*)]$/s.exec(text) ?? [];
  return remark === undefined ? { text } : { text: rest, remark: remark.trim() };
};

defineDiagram<StoryMap>({
  id: 'storyMap',
  keywords: ['storyMap'],
  begin: (_, problems, opening) => ({
    outline: new Outline(problems, false),
    releases: [],
    opening,
  }),
  rules: [
    {
      pattern: 'releases <names:text>',
      run: (map, _, line) => {
        if (map.outline.items.length > 0) {
          return false;
        }
        map.releases = line.text
          .replace(/^releases\s+/i, '')
          .split(/\s*,\s*/)
          .map(unquote);
      },
    },
    { pattern: '<source:text>', run: ({ outline }, _, line) => void outline.add(line.text, line) },
  ],
  end: ({ outline, releases, opening }) => {
    outline.finish(opening);
    for (const item of outline.items as Story[]) {
      const { text, remark } = takeRemark(item.text);
      if (item.level === 2 && remark) {
        item.text = text;
        item.release = remark;
        if (!releases.includes(remark)) {
          releases.push(remark);
        }
      }
      if (item.level > 2) {
        outline.problems.add(
          { text: item.text, number: item.line, column: 1 },
          'A story map has three levels: activity, step and story.'
        );
      }
    }
  },
  draw: drawStoryMap,
});

export interface Card extends Item {
  priority?: number;
  /** The most cards a column may hold. */
  limit?: number;
  children: Card[];
}

const PRIORITIES = ['very high', 'high', 'medium', 'low', 'very low'];

defineDiagram<{ outline: Outline; opening: SourceLine }>({
  id: 'kanban',
  keywords: ['kanban'],
  begin: (_, problems, opening) => ({ outline: new Outline(problems, false), opening }),
  rules: [
    { pattern: '<source:text>', run: ({ outline }, _, line) => void outline.add(line.text, line) },
  ],
  end: ({ outline, opening }) => {
    outline.finish(opening);
    for (const item of outline.items as Card[]) {
      if (item.level === 0) {
        const { text, remark } = takeRemark(item.text);
        if (remark && /^\d+$/.test(remark)) {
          item.text = text;
          item.limit = Number(remark);
        }
      } else if (item.level > 1) {
        outline.problems.add(
          { text: item.text, number: item.line, column: 1 },
          'A kanban board has two levels: columns and cards.'
        );
      }
      if (item.level > 0) {
        const { text, who, details } = readWork(item.text) ?? readWork(`: ${item.text}`)!;
        if (item.details.length > 0) {
          outline.problems.add(
            { text: item.text, number: item.line, column: 1 },
            'The details of a card stand between brackets. For example: Ann: Write the docs [WEB-14, low]'
          );
        }
        item.text = text;
        item.details = [...details, ...who];
      }
      const at = item.details.findIndex((text) => PRIORITIES.includes(text.toLowerCase()));
      if (at >= 0) {
        item.priority = PRIORITIES.indexOf(item.details[at].toLowerCase());
        item.details.splice(at, 1);
      }
    }
  },
  draw: ({ outline }, frame, theme) => drawKanban(outline.roots, frame, theme),
});
