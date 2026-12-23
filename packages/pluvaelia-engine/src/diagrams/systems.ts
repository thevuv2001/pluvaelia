/* cspell:disable */
import { readColor } from '../core/colors.js';
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import type { Item } from '../core/outline.js';
import { readItem, takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import {
  drawBlocks,
  drawEventModel,
  drawNetworks,
  drawPacket,
  drawValueStream,
} from '../render/systems.js';
import { ELEMENT } from './structureLanguage.js';

/* Packet */

export interface Packet {
  fields: { from: number; to: number; text: string; color?: string; line: number }[];
  bits: number;
}

const MOST_BITS = 8192;

defineDiagram<Packet & { problems: Problems }>({
  id: 'packet',
  keywords: ['packet'],
  begin: (_, problems) => ({ fields: [], bits: 32, problems }),
  rules: [
    {
      pattern: 'bits <count>',
      run: (packet, { count }, line) => {
        const bits = Number(count);
        if (!Number.isInteger(bits) || bits < 4 || bits > 128) {
          packet.problems.add(line, 'A row has 4 to 128 bits.');
          return;
        }
        packet.bits = bits;
      },
    },
    {
      pattern: '<range:text> : <text>',
      run: ({ fields, problems }, { range = '', text = '' }, line) => {
        const [, plus, first, last] = /^(\+)?(\d+)(?:\s*-\s*(\d+))?$/.exec(range) ?? [];
        if (first === undefined || (plus && last)) {
          return false;
        }
        const next = (fields.at(-1)?.to ?? -1) + 1;
        const from = plus ? next : Number(first);
        const to = plus ? next + Number(first) - 1 : Number(last ?? first);
        if (from !== next || to < from) {
          problems.add(line, `This field must start at bit ${next}.`);
          return;
        }
        if (to >= MOST_BITS) {
          problems.add(line, `A packet has at most ${MOST_BITS} bits.`);
          return;
        }
        const { text: words, color } = takeColor(text);
        fields.push({ from, to, text: unquote(words), color, line: line.number });
      },
    },
  ],
  explain: () => 'Every line is a range of bits and a name. For example: 0-15 : Source port',
  draw: drawPacket,
});

/* Network */

export interface Machine {
  id: string;
  kind: string;
  label: string;
  color?: string;
  line: number;
  isDeclared: boolean;
  /** Networks it is part of, with its address there. */
  places: { network: number; address?: string; group?: number }[];
}

export interface Networks {
  networks: { label: string; address?: string; color?: string; line: number }[];
  groups: { label: string; color?: string; network: number; line: number }[];
  machines: Map<string, Machine>;
  links: { from: string; to: string; label?: string; isDashed: boolean; line: number }[];
  open: { kind: 'network' | 'group'; index: number; line: SourceLine }[];
  problems: Problems;
}

const MACHINES = [
  'machine',
  'server',
  'database',
  'cloud',
  'person',
  'phone',
  'router',
  'firewall',
  'internet',
  'disk',
];

const machineOf = (networks: Networks, id: string, line: SourceLine): Machine => {
  let machine = networks.machines.get(id);
  if (!machine) {
    machine = { id, kind: 'machine', label: id, line: line.number, isDeclared: false, places: [] };
    networks.machines.set(id, machine);
  }
  return machine;
};

defineDiagram<Networks>({
  id: 'network',
  keywords: ['network'],
  braces: true,
  begin: (_, problems) => ({
    networks: [],
    groups: [],
    machines: new Map(),
    links: [],
    open: [],
    problems,
  }),
  rules: [
    {
      pattern: '}',
      run: ({ open, problems }, _, line) => {
        if (!open.pop()) {
          problems.add(line, 'There is no open { for this.');
        }
      },
    },
    {
      pattern: '<source:text>',
      run: (state, _, line) => {
        const link = /^("[^"]+"|\S+)\s+(--|-\.-)\s+("[^"]+"|\S+?)(?:\s*:\s*(.+))?$/.exec(line.text);
        if (link) {
          const [, from, arrow, to, label] = link;
          machineOf(state, unquote(from), line);
          machineOf(state, unquote(to), line);
          state.links.push({
            from: unquote(from),
            to: unquote(to),
            label,
            isDashed: arrow !== '--',
            line: line.number,
          });
          return;
        }
        const groups = ELEMENT.exec(line.text)?.groups as
          | Record<string, string | undefined>
          | undefined;
        if (!groups) {
          return false;
        }
        const kind = groups.words?.toLowerCase();
        const id = unquote(groups.id!);
        const label = groups.label ? unquote(groups.label) : id;
        const color = groups.color && readColor(groups.color);
        const remark = groups.remark?.trim() || undefined;
        const inside = state.open.at(-1);
        if (kind === 'network' || kind === 'group') {
          if (kind === 'network' ? inside : inside?.kind !== 'network') {
            state.problems.add(
              line,
              kind === 'network'
                ? 'A network does not stand inside another one.'
                : 'A group stands inside the braces of a network.'
            );
          }
          if (kind === 'group' && inside?.kind !== 'network') {
            // Its lines are still read, as machines that are in no network.
            if (groups.brace && !groups.brace.endsWith('}')) {
              state.open.push({ kind, index: -1, line });
            }
            return;
          }
          const network = kind === 'network' ? state.networks.length : (inside?.index ?? 0);
          const list = kind === 'network' ? state.networks : state.groups;
          if (groups.brace && !groups.brace.endsWith('}')) {
            state.open.push({ kind, index: list.length, line });
          }
          if (kind === 'network') {
            state.networks.push({ label, address: remark, color, line: line.number });
          } else {
            state.groups.push({ label, color, network, line: line.number });
          }
          return;
        }
        if (groups.brace || (kind && !MACHINES.includes(kind))) {
          return false;
        }
        const machine = machineOf(state, id, line);
        if (groups.label || kind || color || !machine.isDeclared) {
          machine.label = groups.label ? label : machine.label;
          machine.kind = kind ?? machine.kind;
          machine.color = color ?? machine.color;
          machine.line = line.number;
        }
        machine.isDeclared = true;
        if (inside && inside.index >= 0) {
          const group = inside.kind === 'group' ? inside.index : undefined;
          const network = group === undefined ? inside.index : state.groups[group].network;
          machine.places.push({ network, address: remark, group });
        }
      },
    },
  ],
  explain: () =>
    `This line cannot be read. For example: network office as Office [192.168.0.0/24] {`,
  end: ({ open, problems }) => {
    for (const { line } of open) {
      problems.add(line, 'This { has no }.');
    }
  },
  draw: drawNetworks,
});

/* Block */

export interface Block {
  id: string;
  kind: string;
  label: string;
  span: number;
  color?: string;
  line: number;
  columns: number;
  children: Block[];
}

export interface Blocks {
  root: Block;
  byId: Map<string, Block>;
  open: { block: Block; line: SourceLine }[];
  arrows: {
    from: string;
    to: string;
    body: string;
    right?: string;
    label?: string;
    line: SourceLine;
  }[];
  problems: Problems;
}

/** More than this cannot be told apart on any screen. */
const MOST_COLUMNS = 200;

const SHAPES = ['block', 'round', 'circle', 'database', 'diamond'];
const spanOf = (count = '1'): number =>
  Math.min(MOST_COLUMNS, Math.max(1, Math.floor(Number(count)) || 1));

const newBlock = (id: string, kind: string, line: SourceLine): Block => ({
  id,
  kind,
  label: id,
  span: 1,
  line: line.number,
  columns: 0,
  children: [],
});

defineDiagram<Blocks>({
  id: 'block',
  keywords: ['block'],
  braces: true,
  begin: (_, problems, line) => ({
    root: newBlock('', 'block', line),
    byId: new Map(),
    open: [],
    arrows: [],
    problems,
  }),
  rules: [
    {
      pattern: 'columns <count>',
      run: ({ root, open }, { count }) => {
        const columns = Number(count);
        if (!Number.isInteger(columns) || columns < 1 || columns > MOST_COLUMNS) {
          return false;
        }
        (open.at(-1)?.block ?? root).columns = columns;
      },
    },
    {
      pattern: 'space [<count>]',
      run: ({ root, open }, { count }, line) => {
        const block = newBlock('', 'space', line);
        block.span = spanOf(count);
        (open.at(-1)?.block ?? root).children.push(block);
      },
    },
    {
      pattern: '}',
      run: ({ open, problems }, _, line) => {
        if (!open.pop()) {
          problems.add(line, 'There is no open { for this.');
        }
      },
    },
    {
      pattern: '<source:text>',
      run: (state, _, line) => {
        const arrow = /^("[^"]+"|\S+)\s+(--|-\.-)(>)?\s+("[^"]+"|\S+?)(?:\s*:\s*(.+))?$/.exec(
          line.text
        );
        if (arrow) {
          const [, from, body, right, to, label] = arrow;
          state.arrows.push({
            from: unquote(from),
            to: unquote(to),
            body,
            right,
            label: label && unquote(label),
            line,
          });
          return;
        }
        const match = new RegExp(
          String.raw`^(${SHAPES.join('|')})\s+("[^"]+"|[^\s"{}]+)(?:\s+as\s+("[^"]*"|.+?))?(?:\s+span\s+(\d+))?(?:\s+(#\w+))?\s*(\{)?$`,
          'i'
        ).exec(line.text);
        if (!match) {
          return false;
        }
        const [, kind, id, label, span, color, brace] = match;
        const block = newBlock(unquote(id), kind.toLowerCase(), line);
        block.label = label ? unquote(label) : brace ? '' : block.id;
        block.span = spanOf(span);
        block.color = color ? readColor(color) : undefined;
        if (state.byId.has(block.id)) {
          state.problems.add(line, `${block.id} is there above already.`);
        }
        state.byId.set(block.id, block);
        (state.open.at(-1)?.block ?? state.root).children.push(block);
        if (brace) {
          state.open.push({ block, line });
        }
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: block web as Web app span 2',
  end: ({ open, arrows, byId, problems }) => {
    for (const { line } of open) {
      problems.add(line, 'This { has no }.');
    }
    for (const { from, to, line } of arrows) {
      const missing = [from, to].find((id) => !byId.has(id));
      if (missing) {
        problems.add(line, `There is no block ${missing}.`);
      }
    }
  },
  draw: drawBlocks,
});

/* Event model */

export interface Step {
  item: Item;
  kind: 'screen' | 'processor' | 'command' | 'view' | 'event';
  lane?: string;
  from?: Step;
}

interface EventModel {
  steps: Step[];
  links: { from: string; to: string; line: SourceLine }[];
  isCut: boolean;
  problems: Problems;
}

defineDiagram<EventModel>({
  id: 'eventModel',
  keywords: ['eventModel'],
  begin: (_, problems) => ({ steps: [], links: [], isCut: false, problems }),
  rules: [
    { pattern: '---', run: (model) => void (model.isCut = true) },
    {
      pattern: '@ <from:name> --> @ <to:name>',
      run: ({ links }, { from = '', to = '' }, line) => void links.push({ from, to, line }),
    },
    {
      pattern: 'screen|processor|command|view|event <text>',
      run: (model, { text = '' }, line) => {
        const [, lane, rest] = /^([^:|]+?)\s*:\s+(.+)$/s.exec(text) ?? [];
        model.steps.push({
          item: readItem(rest ?? text, line),
          kind: line.text.split(/\s/)[0].toLowerCase() as Step['kind'],
          lane: lane && unquote(lane),
          from: model.isCut ? undefined : model.steps.at(-1),
        });
        model.isCut = false;
      },
    },
  ],
  explain: () =>
    'Every line begins with screen, command, event, view or processor. For example: command Add to cart',
  end: ({ steps, links, problems }) => {
    const byName = new Map(steps.map((step) => [step.item.name, step]));
    for (const { from, to, line } of links) {
      const [start, goal] = [byName.get(from), byName.get(to)];
      if (start && goal) {
        goal.from = start;
      } else {
        const name = start ? to : from;
        problems.add(line, `No line has the name @${name}.`);
      }
    }
  },
  draw: ({ steps }, frame, theme) => drawEventModel(steps, frame, theme),
});

/* Value stream */

export interface Stage {
  kind: 'step' | 'wait';
  text: string;
  seconds: number;
  details: string[];
  color?: string;
  line: number;
}

export interface ValueStream {
  stages: Stage[];
  supplier?: { text: string; about?: string; line: number };
  customer?: { text: string; about?: string; line: number };
}

const UNITS: Record<string, number> = { w: 604800, d: 86400, h: 3600, m: 60, s: 1 };
const DURATION = /^(?:\d+(?:\.\d+)?\s*[dhmsw]\s*)+$/i;
const readDuration = (text: string) =>
  [...text.matchAll(/(\d+(?:\.\d+)?)\s*([dhmsw])/gi)].reduce(
    (sum, [, value, unit]) => sum + Number(value) * UNITS[unit.toLowerCase()],
    0
  );

defineDiagram<ValueStream & { problems: Problems }>({
  id: 'valueStream',
  keywords: ['valueStream'],
  begin: (_, problems) => ({ stages: [], problems }),
  rules: [
    {
      pattern: 'supplier|customer <text>',
      run: (stream, { text = '' }, line) => {
        const [name, about] = text.split(/\s+:\s+/);
        const who = line.text.split(/\s/)[0].toLowerCase() as 'supplier' | 'customer';
        stream[who] = { text: unquote(name), about, line: line.number };
      },
    },
    {
      pattern: 'step|wait <text>',
      run: ({ stages, problems }, { text = '' }, line) => {
        const kind = line.text.split(/\s/)[0].toLowerCase() as Stage['kind'];
        const { text: rest, color } = takeColor(text);
        const at = rest.lastIndexOf(':');
        const [name, time] =
          at >= 0
            ? [rest.slice(0, at), rest.slice(at + 1)]
            : DURATION.test(rest)
              ? ['', rest]
              : [rest, ''];
        if (time && !DURATION.test(time.trim())) {
          problems.add(line, 'A time is written as 2d, 1h 30m or 45s.');
        }
        stages.push({
          kind,
          text: unquote(name.trim()),
          seconds: readDuration(time),
          details: [],
          color,
          line: line.number,
        });
      },
    },
    {
      pattern: '- <text>',
      run: ({ stages }, { text = '' }) => {
        const last = stages.at(-1);
        if (!last) {
          return false;
        }
        last.details.push(text);
      },
    },
  ],
  explain: () =>
    'Every line begins with supplier, customer, step, wait or -. For example: step Brew : 3m',
  draw: drawValueStream,
});
