/* cspell:disable */
import { readAmount } from '../core/amount.js';
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import { Outline, takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import {
  drawCynefin,
  drawFunnel,
  drawQuadrant,
  drawSankey,
  drawTreemap,
  drawVenn,
  drawWardley,
  drawWaterfall,
} from '../render/figures.js';

const NUMBER = String.raw`[+-]?\d+(?:\.\d+)?`;
const POINT = String.raw`\(\s*(${NUMBER})\s*,\s*(${NUMBER})\s*\)`;

const isShare = (value: number) => value >= 0 && value <= 1;

const needShares = (values: number[], problems: Problems, line: SourceLine) => {
  if (!values.every(isShare)) {
    problems.add(line, 'Both numbers in the brackets are from 0 to 1.');
  }
};
const share = (text: string) => Math.min(1, Math.max(0, Number(text)));

/* Quadrants */

const CORNERS = ['top-right', 'top-left', 'bottom-left', 'bottom-right'] as const;

export interface Quadrant {
  x: string[];
  y: string[];
  corners: Partial<
    Record<(typeof CORNERS)[number], { text: string; color?: string; line: number }>
  >;
  points: { text: string; x: number; y: number; color?: string; line: number }[];
  problems: Problems;
}

defineDiagram<Quadrant>({
  id: 'quadrantChart',
  keywords: ['quadrantChart'],
  begin: (_, problems) => ({ x: [], y: [], corners: {}, points: [], problems }),
  rules: [
    {
      pattern: 'x|y <low:text> --> <high:text>',
      run: (chart, { low = '', high = '' }, line) => {
        chart[line.text[0].toLowerCase() as 'x' | 'y'] = [unquote(low), unquote(high)];
      },
    },
    {
      pattern: `${CORNERS.join('|')} <label:text>`,
      run: ({ corners }, { label = '' }, line) => {
        const name = line.text.split(/\s/)[0].toLowerCase() as (typeof CORNERS)[number];
        const { text, color } = takeColor(` ${label}`);
        corners[name] = {
          text: unquote(text.trim().replace(/^as\s+/i, '')),
          color,
          line: line.number,
        };
      },
    },
    {
      pattern: '<source:text>',
      run: ({ points, problems }, _, line) => {
        const { text, color } = takeColor(line.text);
        const match = new RegExp(`^(.+?)\\s*:\\s*${POINT}$`, 's').exec(text);
        if (!match) {
          return false;
        }
        needShares([Number(match[2]), Number(match[3])], problems, line);
        points.push({
          text: unquote(match[1]),
          x: share(match[2]),
          y: share(match[3]),
          color,
          line: line.number,
        });
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: Fix the bug : (0.2, 0.85)',
  draw: drawQuadrant,
});

/* Flows of an amount */

export interface Sankey {
  unit?: string;
  nodes: Map<string, { name: string; color?: string; line: number }>;
  flows: { from: string; to: string; value: number; color?: string; line: number }[];
  problems: Problems;
}

defineDiagram<Sankey>({
  id: 'sankey',
  keywords: ['sankey'],
  begin: (_, problems) => ({ nodes: new Map(), flows: [], problems }),
  rules: [
    { pattern: 'unit <text>', run: (chart, { text }) => void (chart.unit = text) },
    {
      pattern: '<from:text> --> <to:text> : <amount:text>',
      run: ({ nodes, flows, problems }, { from = '', to = '', amount = '' }, line) => {
        const { text, color } = takeColor(amount);
        const value = readAmount(text);
        if (!(value > 0)) {
          problems.add(line, 'An amount is a number above 0.');
          return;
        }
        const names = [unquote(from), unquote(to)];
        const reached = new Set([names[1]]);
        for (const name of reached) {
          for (const flow of flows) {
            if (flow.from === name) {
              reached.add(flow.to);
            }
          }
        }
        if (reached.has(names[0])) {
          problems.add(line, 'A flow cannot come back to where it was.');
          return;
        }
        for (const name of names) {
          if (!nodes.has(name)) {
            nodes.set(name, { name, line: line.number });
          }
        }
        flows.push({ from: names[0], to: names[1], value, color, line: line.number });
      },
    },
    {
      pattern: '<source:text>',
      run: ({ nodes }, _, line) => {
        const { text, color } = takeColor(line.text);
        if (!color) {
          return false;
        }
        nodes.set(unquote(text), { name: unquote(text), color, line: line.number });
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: Revenue --> Costs : 60',
  draw: drawSankey,
});

/* Amounts one after another */

export interface Amounts {
  unit?: string;
  items: { text: string; value: number; isTotal: boolean; color?: string; line: number }[];
  problems: Problems;
}

const defineAmounts = (id: string, canFall: boolean, draw: typeof drawFunnel) =>
  defineDiagram<Amounts>({
    id,
    keywords: [id],
    begin: (_, problems) => ({ items: [], problems }),
    rules: [
      { pattern: 'unit <text>', run: (chart, { text }) => void (chart.unit = text) },
      {
        pattern: '<name:text> : <amount:text>',
        run: ({ items, problems }, _, line) => {
          const { text, color } = takeColor(line.text);
          const match = new RegExp(String.raw`^(.+?)\s*:\s*([+-]?[\d,]+(?:\.\d+)?)$`, 's').exec(
            text
          );
          if (!match) {
            return false;
          }
          const value = readAmount(match[2]);
          if (Number.isNaN(value)) {
            problems.add(line, `${match[2]} is too large to draw.`);
            return;
          }
          if (!canFall && value < 0) {
            problems.add(line, 'The number of a stage is not negative.');
            return;
          }
          items.push({
            text: unquote(match[1]),
            value,
            isTotal: false,
            color,
            line: line.number,
          });
        },
      },
      {
        pattern: 'total <text>',
        run: ({ items }, { text = '' }, line) => {
          if (!canFall) {
            return false;
          }
          const { text: words, color } = takeColor(text);
          const value = items.reduce((sum, item) => sum + (item.isTotal ? 0 : item.value), 0);
          items.push({ text: unquote(words), value, isTotal: true, color, line: line.number });
        },
      },
    ],
    explain: () => 'A line has a name, a colon and a number. For example: Revenue : 900',
    draw,
  });

defineAmounts('funnelChart', false, drawFunnel);
defineAmounts('waterfallChart', true, drawWaterfall);

/* Treemap */

export interface Piece {
  text: string;
  value: number;
  color?: string;
  line: number;
  children: Piece[];
}

defineDiagram<{ outline: Outline; unit?: string; opening: SourceLine; roots: Piece[] }>({
  id: 'treemap',
  keywords: ['treemap'],
  begin: (_, problems, opening) => ({ outline: new Outline(problems, false), opening, roots: [] }),
  rules: [
    { pattern: 'unit <text>', run: (state, { text }) => void (state.unit = text) },
    { pattern: '<source:text>', run: ({ outline }, _, line) => void outline.add(line.text, line) },
  ],
  end: (state) => {
    const { outline, opening } = state;
    outline.finish(opening);
    const pieceOf = (item: (typeof outline.items)[number]): Piece => {
      const children = item.children.map(pieceOf);
      const [, text, amount] = /^(.+?)\s*:\s*([\d,]+(?:\.\d+)?)$/s.exec(item.text) ?? [];
      if (children.length === 0 && Number.isNaN(readAmount(amount ?? 'none'))) {
        outline.problems.add(
          { text: item.text, number: item.line, column: 1 },
          'This line needs a number, or lines that are moved in below it.'
        );
      }
      return {
        text: unquote(text ?? item.text),
        value:
          children.length > 0
            ? children.reduce((sum, { value }) => sum + value, 0)
            : readAmount(amount ?? '0') || 0,
        color: item.color,
        line: item.line,
        children,
      };
    };
    state.roots = outline.roots.map(pieceOf);
  },
  draw: ({ roots, unit }, frame, theme) => drawTreemap(roots, unit, frame, theme),
});

/* Venn */

export interface Circle {
  id: string;
  label: string;
  color?: string;
  items: { text: string; line: number }[];
  line: number;
}

export interface Venn {
  sets: Circle[];
  shared: (Circle & { ids: string[] })[];
  last?: Circle;
  problems: Problems;
}

defineDiagram<Venn>({
  id: 'venn',
  keywords: ['venn'],
  begin: (_, problems) => ({ sets: [], shared: [], problems }),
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
      pattern: '<source:text>',
      run: (venn, _, line) => {
        const { text, color } = takeColor(line.text);
        const [ids, label] = text.split(/\s+as\s+(.+)$/is);
        const names = ids.split(/\s*&\s*/).map(unquote);
        const words = label ? unquote(label) : undefined;
        const base = { id: names[0], color, items: [], line: line.number };
        if (names.length === 1) {
          if (venn.sets.length === 4) {
            venn.problems.add(line, 'A Venn diagram has four sets at most.');
            return;
          }
          const set = { ...base, label: words ?? names[0] };
          venn.sets.push(set);
          venn.last = set;
          return;
        }
        const missing = names.find((name) => !venn.sets.some(({ id }) => id === name));
        if (missing !== undefined) {
          venn.problems.add(line, `There is no set ${missing}. Write it on a line above.`);
          return;
        }
        const shared = { ...base, ids: names, label: words ?? '' };
        venn.shared.push(shared);
        venn.last = shared;
      },
    },
  ],
  draw: drawVenn,
});

/* Wardley */

export interface Need {
  id: string;
  label: string;
  kind: 'anchor' | 'component' | 'pipeline';
  remark?: string;
  x: number;
  y: number;
  to?: number;
  hasInertia: boolean;
  color?: string;
  line: number;
}

export interface Wardley {
  stages: string[];
  parts: Map<string, Need>;
  links: { from: string; to: string; text: string; isDashed: boolean; line: number }[];
  notes: { text: string; x: number; y: number; color?: string; line: number }[];
  problems: Problems;
}

defineDiagram<Wardley>({
  id: 'wardley',
  keywords: ['wardley'],
  begin: (_, problems) => ({ stages: [], parts: new Map(), links: [], notes: [], problems }),
  rules: [
    {
      pattern: 'stages <names:text>',
      run: (map, { names = '' }) => void (map.stages = names.split(/\s*,\s*/).map(unquote)),
    },
    {
      pattern: 'anchor|component|pipeline <rest:text>',
      run: ({ parts, problems }, _, line) => {
        const { text, color } = takeColor(line.text);
        const match = new RegExp(
          String.raw`^(\w+)\s+("[^"]+"|\S+)(?:\s+as\s+("[^"]*"|.+?))?(?:\s*\[([^\]]*)\])?\s*:\s*${POINT}(?:\s+to\s+(${NUMBER}))?(\s+inertia)?$`,
          'is'
        ).exec(text);
        if (!match) {
          return false;
        }
        const [, kind, id, label, remark, x, y, to, inertia] = match;
        needShares([x, y, to ?? 0].map(Number), problems, line);
        parts.set(unquote(id), {
          id: unquote(id),
          kind: kind.toLowerCase() as Need['kind'],
          label: unquote(label ?? id),
          remark,
          x: share(x),
          y: share(y),
          to: to === undefined ? undefined : share(to),
          hasInertia: inertia !== undefined,
          color,
          line: line.number,
        });
      },
    },
    {
      pattern: 'note <rest:text>',
      run: ({ notes, problems }, { rest = '' }, line) => {
        const { text, color } = takeColor(rest);
        const match = new RegExp(`^${POINT}\\s*:\\s*(.+)$`, 's').exec(text);
        if (!match) {
          return false;
        }
        needShares([Number(match[1]), Number(match[2])], problems, line);
        notes.push({
          text: unquote(match[3]),
          x: share(match[1]),
          y: share(match[2]),
          color,
          line: line.number,
        });
      },
    },
    {
      pattern: '<source:text>',
      run: ({ links, parts, problems }, _, line) => {
        const match = /^("[^"]+"|\S+)\s+(-->|-\.->)\s+("[^"]+"|\S+)(?:\s+:\s+(.+))?$/s.exec(
          line.text
        );
        if (!match) {
          return false;
        }
        const [from, to] = [unquote(match[1]), unquote(match[3])];
        const missing = [from, to].find((id) => !parts.has(id));
        if (missing !== undefined) {
          problems.add(
            line,
            `There is no part ${missing}. For example: component ${missing} as Name : (0.5, 0.5)`
          );
          return;
        }
        links.push({
          from,
          to,
          text: unquote(match[4] ?? ''),
          isDashed: match[2] !== '-->',
          line: line.number,
        });
      },
    },
  ],
  explain: () =>
    'This line cannot be read. For example: component cup as Cup of tea : (0.61, 0.79)',
  draw: drawWardley,
});

/* Cynefin */

export const DOMAINS = ['complex', 'complicated', 'chaotic', 'clear', 'confusion'] as const;
export type Domain = (typeof DOMAINS)[number];

export interface Cynefin {
  domains: Partial<Record<Domain, Circle>>;
  moves: { from: Domain; to: Domain; text: string; isDashed: boolean; line: number }[];
  last?: Circle;
}

defineDiagram<Cynefin>({
  id: 'cynefin',
  keywords: ['cynefin'],
  begin: () => ({ domains: {}, moves: [] }),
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
      pattern: '<source:text>',
      run: (state, _, line) => {
        const names = DOMAINS.join('|');
        const move = new RegExp(
          `^(${names})\\s+(-->|-\\.->)\\s+(${names})(?:\\s*:\\s*(.+))?$`,
          'is'
        ).exec(line.text);
        if (move) {
          state.moves.push({
            from: move[1].toLowerCase() as Domain,
            to: move[3].toLowerCase() as Domain,
            isDashed: move[2] !== '-->',
            text: unquote(move[4] ?? ''),
            line: line.number,
          });
          return;
        }
        const { text, color } = takeColor(line.text);
        const match = new RegExp(`^(${names})(?:\\s+as\\s+(.+))?$`, 'is').exec(text);
        if (!match) {
          return false;
        }
        const id = match[1].toLowerCase() as Domain;
        state.last = {
          id,
          label: match[2] ? unquote(match[2]) : '',
          color,
          items: [],
          line: line.number,
        };
        state.domains[id] = state.last;
      },
    },
  ],
  explain: () => `A domain begins with ${DOMAINS.join(', ')}. The lines below it begin with -.`,
  draw: drawCynefin,
});
