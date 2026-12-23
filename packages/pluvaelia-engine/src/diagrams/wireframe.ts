/* cspell:disable */
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import { Outline, takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawWireframe } from '../render/wireframe.js';

const BLOCKS = ['window', 'group', 'row', 'column', 'tree'] as const;
const LINES = ['menu', 'tabs', 'divider'] as const;
const FIELDS = [
  'heading',
  'text',
  'link',
  'button',
  'input',
  'password',
  'area',
  'select',
  'search',
  'check',
  'radio',
  'switch',
  'slider',
  'progress',
  'image',
] as const;

export interface Widget {
  kind:
    | (typeof BLOCKS)[number]
    | (typeof LINES)[number]
    | (typeof FIELDS)[number]
    | 'table'
    | 'page';
  label: string;
  value?: string;
  color?: string;
  /** Names of a menu and of tabs, or a row of a table. */
  cells: string[];
  rows: { cells: string[]; line: number }[];
  tree?: Outline;
  children: Widget[];
  line: number;
}

interface Sketch {
  root: Widget;
  open: { widget: Widget; line: SourceLine }[];
  problems: Problems;
}

const widgetOf = (kind: Widget['kind'], line: number, label = ''): Widget => ({
  kind,
  label,
  cells: [],
  rows: [],
  children: [],
  line,
});

const cellsOf = (text: string) => text.split('|').map((cell) => unquote(cell.trim()));

/** `Label : value`, where a colon inside quotes does not count. */
const pairOf = (text: string): [string, string | undefined] => {
  const [, label, value] = /^("[^"]*"|.*?)(?:\s*:\s+(.*)|\s*:)?$/s.exec(text) ?? [];
  return [unquote(label ?? ''), value === undefined ? undefined : unquote(value)];
};

defineDiagram<Sketch>({
  id: 'wireframe',
  keywords: ['wireframe'],
  braces: true,
  begin: (_, problems, line) => ({ root: widgetOf('page', line.number), open: [], problems }),
  rules: [
    {
      pattern: '<source:text>',
      run: ({ root, open, problems }, _, line) => {
        const parent = open.at(-1)?.widget ?? root;
        if (line.text === '}') {
          if (!open.pop()) {
            problems.add(line, 'There is no open block.');
          }
          return;
        }
        if (parent.tree) {
          parent.tree.add(line.text, line);
          return;
        }
        if (line.text.startsWith('|')) {
          const last = parent.children.at(-1);
          const table = last?.kind === 'table' ? last : widgetOf('table', line.number);
          if (table !== last) {
            parent.children.push(table);
          }
          table.rows.push({
            cells: cellsOf(line.text.replace(/^\|/, '').replace(/\|$/, '')),
            line: line.number,
          });
          return;
        }
        const { text, color } = takeColor(line.text.replace(/\s*{$/, ''));
        const [, word, rest = ''] = /^(\S+)(?:\s+(.*))?$/s.exec(text)!;
        const kind = word.toLowerCase();
        if (line.text.endsWith('{')) {
          if (!(BLOCKS as readonly string[]).includes(kind)) {
            return false;
          }
          const widget = widgetOf(kind as Widget['kind'], line.number, unquote(rest));
          widget.color = color;
          if (kind === 'tree') {
            widget.tree = new Outline(problems, false);
          }
          parent.children.push(widget);
          open.push({ widget, line });
          return;
        }
        if (![...LINES, ...FIELDS].includes(kind as (typeof LINES)[number])) {
          return false;
        }
        const widget = widgetOf(kind as Widget['kind'], line.number);
        [widget.label, widget.value] = pairOf(rest);
        widget.color = color;
        if (kind === 'menu' || kind === 'tabs') {
          widget.cells = cellsOf(widget.label);
        }
        parent.children.push(widget);
      },
    },
  ],
  explain: () =>
    `A line begins with its kind: ${[...FIELDS, ...LINES].join(', ')}. Blocks end with {: ${BLOCKS.join(', ')}.`,
  end: ({ open, problems }) => {
    for (const { line } of open) {
      problems.add(line, 'This block has no closing }.');
    }
  },
  draw: ({ root }, frame, theme) => drawWireframe(root, frame, theme),
});
