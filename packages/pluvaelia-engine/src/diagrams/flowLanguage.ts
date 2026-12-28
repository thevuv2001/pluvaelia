/* cspell:disable */
import type { Rule } from '../core/diagram.js';
import { dictionary } from '../core/dictionary.js';
import type { Values } from '../core/grammar.js';
import { compile } from '../core/grammar.js';
import { readColor } from '../core/colors.js';
import type { Flow, FlowEdge, FlowNode } from '../core/flow.js';
import type { Problems, SourceLine } from '../core/source.js';

/** The words a type adds to the language of steps. */
export interface Vocabulary {
  /** Kind of a step without a word for it. */
  step: string;
  /** Words before the colon, and the outline and sign they stand for. */
  kinds: Record<string, { kind: string; icon?: string }>;
  start: { kind: string; icons: Record<string, string> };
  stop: { kind: string; icons: Record<string, string> };
  /** Outline of what splits and joins the flow. */
  decision: { kind: string; icon?: string };
  merge: { kind: string; icon?: string };
  fork: { kind: string; icon?: string };
  /** Pools of BPMN. */
  pools: boolean;
}

/** An open end of the flow that the next step continues. */
interface End {
  node: number;
  label?: string;
  /** Place among the ways out of its node, so that arms keep the order they are written in. */
  order?: number;
}

interface Block {
  type: 'if' | 'switch' | 'fork' | 'group';
  line: SourceLine;
  node: number;
  /** Ends of the arms that are finished. */
  done: End[];
  /** An arm for all other cases was given. */
  hasElse: boolean;
  /** Members of a group. */
  members: number[];
  label: string;
}

const CLOSING = { if: 'endif', switch: 'endswitch', fork: 'join', group: 'end' };

const COLOR = /\s+(#[\p{L}\d]+)$/u;
const NAME = /\s+@([\p{L}_][\p{L}\p{N}_-]*)$/u;
const JUMP = /\s+>>\s*(@?)("[^"]+"|[\p{L}\p{N}_-]+)$/u;

const STEP = [
  compile('<lane> <kind> : <label:text>'),
  compile('<lane> : <label:text>'),
  compile(': <label:text>'),
];
const DECISION = compile('[<lane>] if : <label:text>');
const SWITCH = compile('[<lane>] switch : <label:text>');
const FORK = compile('[<lane>] fork');
const ENDPOINT = compile('start|stop|flowfinal');

const NOTES = new Set(['note', 'annotation']);

interface Suffix {
  color?: string;
  name?: string;
  jump?: { toStep: boolean; target: string };
}

export class FlowReader {
  readonly flow: Flow;
  private ends: End[] = [];
  private blocks: Block[] = [];
  private lane?: string;
  private pool?: string;
  private shape?: string;
  private links = true;
  private readonly order = new Map<FlowEdge, number>();
  private count = 0;
  private readonly names = new Map<string, number>();
  private readonly later: { run: () => void }[] = [];
  /** The decision or fork that the last block belonged to. */
  private closed?: number;
  private closing?: SourceLine;

  constructor(
    readonly words: Vocabulary,
    options: string,
    readonly problems: Problems,
    line: SourceLine
  ) {
    const direction = options.toUpperCase() || 'TB';
    if (!['TB', 'LR'].includes(direction)) {
      problems.add(line, `The direction is TB or LR, not "${options}".`);
    }
    this.flow = {
      direction: direction === 'LR' ? 'LR' : 'TB',
      nodes: [],
      edges: [],
      lanes: [],
      pools: [],
      groups: [],
    };
  }

  setShape(shape: string, line: SourceLine): void {
    if (this.words.kinds[shape.toLowerCase()]) {
      this.shape = shape.toLowerCase();
    } else {
      this.problems.add(line, `There is no shape "${shape}".` + ` ${this.kindList()}`);
    }
  }

  kindList(): string {
    const kinds = Object.keys(this.words.kinds).join(', ');
    return `Use ${kinds}.`;
  }

  setLinks(on: boolean): void {
    this.links = on;
    this.ends = [];
  }

  declarePool(id: string, label: string | undefined, line: SourceLine): void {
    const suffix = this.suffix(label ?? id);
    if (!this.words.pools) {
      this.problems.add(line, 'Pools belong to bpmn. Use lane here.');
    }
    this.pool = id;
    this.flow.pools.push({ id, label: suffix.text, color: suffix.color });
  }

  declareLane(id: string, label: string | undefined, idSuffix?: string): void {
    const suffix = this.suffix(label ?? id);
    const color = suffix.color ?? idSuffix;
    const known = this.flow.lanes.find((lane) => lane.id === id);
    if (known) {
      known.label = suffix.text;
      known.color = color ?? known.color;
      return;
    }
    this.flow.lanes.push({ id, label: suffix.text, color, pool: this.pool });
  }

  private suffix(source: string): Suffix & { text: string } {
    const found: Suffix = {};
    let text = source;
    for (;;) {
      const color = COLOR.exec(text);
      const css = color && readColor(color[1]);
      const name = NAME.exec(text);
      const jump = JUMP.exec(text);
      if (css && !found.color) {
        found.color = css;
        text = text.slice(0, color.index);
      } else if (name && !found.name) {
        found.name = name[1];
        text = text.slice(0, name.index);
      } else if (jump && !found.jump) {
        found.jump = { toStep: jump[1] === '@', target: jump[2].replaceAll('"', '') };
        text = text.slice(0, jump.index);
      } else {
        return { ...found, text: text.trim().replace(/^"([^"]*)"$/, '$1') };
      }
    }
  }

  /** The lane a step names, or the one of the step before it. */
  private enter(lane: string | undefined): string | undefined {
    if (!lane) {
      return this.lane ?? this.flow.lanes[0]?.id;
    }
    if (!this.flow.lanes.some(({ id }) => id === lane)) {
      const pool = this.flow.pools.find(({ id }) => id === lane);
      this.flow.lanes.push({
        id: lane,
        label: pool?.label ?? lane,
        color: pool?.color,
        pool: pool?.id ?? this.pool,
      });
    }
    this.lane = lane;
    return lane;
  }

  private add(
    node: Omit<FlowNode, 'id' | 'line' | 'lane'>,
    lane: string | undefined,
    line: SourceLine,
    suffix: Suffix = {}
  ): number {
    const at = this.enter(lane);
    const id = this.flow.nodes.length;
    this.flow.nodes.push({ id, ...node, lane: at, line: line.number, color: suffix.color });
    if (suffix.name) {
      if (this.names.has(suffix.name)) {
        this.problems.add(line, `Two steps have the name @${suffix.name}.`);
      }
      this.names.set(suffix.name, id);
    }
    for (const block of this.blocks) {
      if (block.type === 'group') {
        block.members.push(id);
      }
    }
    return id;
  }

  private poolOf(node: number): string | undefined {
    const { lane } = this.flow.nodes[node];
    return this.flow.lanes.find(({ id }) => id === lane)?.pool;
  }

  private connect(from: End, to: number, style: 'solid' | 'dashed' = 'solid'): void {
    const edge = { from: from.node, to, label: from.label, style };
    this.order.set(edge, from.order ?? this.count++);
    this.flow.edges.push(edge);
  }

  /** Leads all open ends to a node, through a merge when there are several. */
  private continueTo(to: number, line: SourceLine): void {
    if (!this.links) {
      return;
    }
    // A message from another pool goes straight to its reader, because it is not a part of the flow.
    const isMessage = ({ node }: End) => this.poolOf(node) !== this.poolOf(to);
    const messages = this.ends.filter(isMessage);
    let ends = this.ends.filter((end) => !isMessage(end));
    if (ends.length > 1) {
      const target = this.flow.nodes[to];
      const merge = this.add(
        { ...this.words.merge, label: '', closes: this.closed },
        target.lane,
        this.closing ?? line
      );
      for (const end of ends) {
        this.connect(end, merge);
      }
      ends = [{ node: merge }];
    }
    for (const end of [...ends, ...messages]) {
      this.connect(end, to);
    }
    this.ends = [];
  }

  /** A note stands beside the step before it, and the flow goes on without it. */
  private note(
    node: Omit<FlowNode, 'id' | 'line' | 'lane'>,
    lane: string | undefined,
    line: SourceLine,
    suffix: Suffix
  ): void {
    const about = this.links
      ? this.flow.nodes.findLast(
          ({ kind }) =>
            (!NOTES.has(kind) && kind !== this.words.merge.kind) ||
            kind === this.words.decision.kind
        )
      : undefined;
    const current = this.lane;
    const id = this.add({ ...node, beside: about?.id }, lane ?? about?.lane, line, suffix);
    this.lane = current;
    if (about) {
      const edge: FlowEdge = { from: about.id, to: id, style: 'note' };
      this.order.set(edge, this.count++);
      this.flow.edges.push(edge);
    }
  }

  /** Adds a node that takes the flow in and hands it on. */
  private step(
    node: Omit<FlowNode, 'id' | 'line' | 'lane'>,
    lane: string | undefined,
    line: SourceLine,
    suffix: Suffix = {}
  ): number {
    const id = this.add(node, lane, line, suffix);
    this.continueTo(id, line);
    this.ends = [{ node: id }];
    if (suffix.jump) {
      this.jump(suffix.jump, line);
    }
    return id;
  }

  jump({ toStep, target }: { toStep: boolean; target: string }, line: SourceLine): void {
    const { ends } = this;
    this.ends = [];
    this.later.push({
      run: () => {
        const to = toStep
          ? this.names.get(target)
          : this.flow.nodes.find(
              ({ lane, kind }) =>
                lane === target && kind !== this.words.start.kind && kind !== this.words.merge.kind
            )?.id;
        if (to === undefined) {
          this.problems.add(
            line,
            toStep ? `No step has the name @${target}.` : `The lane ${target} has no step.`
          );
          return;
        }
        for (const end of ends) {
          this.connect(end, to);
        }
      },
    });
  }

  readEndpoint(word: string, rest: string | undefined, line: SourceLine): void {
    const isStart = word === 'start';
    const type = isStart ? this.words.start : this.words.stop;
    const suffix = this.suffix(` ${rest ?? ''}`);
    const look = /^(.*?)\s*\bas\s+("[^"]+"|\S+)$/u.exec(suffix.text) ?? [
      '',
      suffix.text,
      undefined,
    ];
    const lane = look[1]?.replaceAll('"', '').trim() || undefined;
    let kind = word === 'flowfinal' ? 'flowfinal' : type.kind;
    let icon: string | undefined;
    let label = '';
    if (look[2]?.startsWith('"')) {
      // An event of BPMN keeps its circle and has the words beside it.
      kind = kind.endsWith('Event') ? kind : 'pill';
      label = look[2].slice(1, -1);
    } else if (look[2]) {
      icon = dictionary(type.icons)[look[2].toLowerCase()];
      if (icon === undefined) {
        this.problems.add(
          line,
          `There is no sign "${look[2]}". Use ${Object.keys(type.icons).join(', ')}, or words in quotes.`
        );
      }
    }
    if (isStart) {
      // A second start opens a flow of its own.
      this.ends = [];
    }
    this.step({ kind, icon, label }, lane, line, suffix);
    if (!isStart) {
      this.ends = [];
    }
  }

  /** Reads a step, a decision or a fork. False when the line is none of them. */
  readStep(source: string, line: SourceLine): boolean {
    const decision = DECISION(source);
    const choice = decision ?? SWITCH(source);
    if (choice) {
      const suffix = this.suffix(choice.label ?? '');
      const node = this.step(
        { ...this.words.decision, label: suffix.text },
        choice.lane,
        line,
        suffix
      );
      this.open(decision ? 'if' : 'switch', node, line);
      this.ends = decision ? [{ node, label: 'Yes', order: this.count++ }] : [];
      return true;
    }
    const fork = FORK(source);
    if (fork) {
      this.open('fork', this.step({ ...this.words.fork, label: '' }, fork.lane, line), line);
      return true;
    }
    for (const match of STEP) {
      const values: Values | undefined = match(source);
      if (!values) {
        continue;
      }
      let { lane, kind } = values;
      if (!kind && lane && this.words.kinds[lane.toLowerCase()] && !this.isLane(lane)) {
        [kind, lane] = [lane, undefined];
      }
      const known = this.words.kinds[(kind ?? this.shape ?? '').toLowerCase()];
      if (kind && !known) {
        this.problems.add(line, `There is no kind of step "${kind}".` + ` ${this.kindList()}`);
      }
      const suffix = this.suffix(values.label ?? '');
      if (known && NOTES.has(known.kind)) {
        this.note({ ...known, label: suffix.text }, lane, line, suffix);
        return true;
      }
      this.step(
        { ...(known ?? { kind: this.words.step }), label: suffix.text },
        lane,
        line,
        suffix
      );
      return true;
    }
    return false;
  }

  private isLane(id: string): boolean {
    return this.flow.lanes.some((lane) => lane.id === id);
  }

  private open(type: Block['type'], node: number, line: SourceLine, label = ''): void {
    this.blocks.push({ type, node, line, done: [], hasElse: false, members: [], label });
  }

  openGroup(label: string, line: SourceLine): void {
    this.open('group', -1, line, label);
  }

  private top(types: Block['type'][], line: SourceLine): Block | undefined {
    const block = this.blocks.at(-1);
    if (block && types.includes(block.type)) {
      return block;
    }
    this.problems.add(
      line,
      block
        ? `Close the ${block.type} of line ${block.line.number} with ${CLOSING[block.type]} first.`
        : `Nothing is open here that "${line.text.split(/\s/)[0]}" could belong to.`
    );
    return undefined;
  }

  /** `yes`, `else`, `case` and `and` start the next arm. */
  arm(word: string, guard: string | undefined, rest: string | undefined, line: SourceLine): void {
    const isCase = word === 'case';
    const isElse = word === 'else' || word === 'no';
    const block = this.top(
      isCase ? ['switch'] : word === 'and' ? ['fork'] : isElse ? ['if', 'switch'] : ['if'],
      line
    );
    if (!block) {
      return;
    }
    // Right behind the question an arm for no needs no arm for yes before it.
    if (word !== 'yes') {
      block.done.push(...this.ends);
    }
    block.hasElse ||= isElse;
    const usual =
      word === 'yes' ? 'Yes' : isElse ? (block.type === 'if' ? 'No' : 'Else') : undefined;
    this.ends = [{ node: block.node, label: guard ?? usual, order: this.count++ }];
    this.lane = this.flow.nodes[block.node].lane;
    if (rest && !this.readStep(rest, line)) {
      this.problems.add(line, `Pluvaelia cannot read "${rest}" as a step.`);
    }
  }

  close(word: string, line: SourceLine): void {
    const type = (Object.keys(CLOSING) as Block['type'][]).find((key) => CLOSING[key] === word)!;
    const block = this.top([type], line);
    if (!block) {
      return;
    }
    this.blocks.pop();
    if (type === 'group') {
      this.flow.groups.push({ label: block.label, nodes: block.members });
      return;
    }
    const ends = [...block.done, ...this.ends];
    if (type === 'if' && !block.hasElse) {
      ends.push({ node: block.node, label: 'No', order: this.count++ });
    }
    this.closed = block.node;
    this.closing = line;
    if (type !== 'fork') {
      this.ends = ends;
      return;
    }
    if (ends.length === 0) {
      return;
    }
    const lane = this.flow.nodes[block.node].lane;
    const join = this.add({ ...this.words.fork, label: '', closes: block.node }, lane, line);
    for (const end of ends) {
      this.connect(end, join);
    }
    this.ends = [{ node: join }];
  }

  link(values: Values, style: 'solid' | 'dashed', line: SourceLine): void {
    this.later.push({
      run: () => {
        const [from, to] = [values.from!, values.to!].map((name) => {
          const id = this.names.get(name);
          if (id === undefined) {
            this.problems.add(line, `No step has the name @${name}.`);
          }
          return id;
        });
        if (from !== undefined && to !== undefined) {
          this.connect({ node: from, label: values.label }, to, style);
        }
      },
    });
  }

  finish(): Flow {
    for (const block of this.blocks) {
      this.problems.add(block.line, `This ${block.type} has no ${CLOSING[block.type]}.`);
      if (block.type === 'group') {
        this.flow.groups.push({ label: block.label, nodes: block.members });
      }
    }
    for (const { run } of this.later) {
      run();
    }
    this.flow.edges.sort((a, b) => this.order.get(a)! - this.order.get(b)!);
    if (this.flow.pools.length > 0) {
      const place = ({ pool }: { pool?: string }) =>
        this.flow.pools.findIndex(({ id }) => id === pool);
      this.flow.lanes.sort((a, b) => place(a) - place(b));
      for (const edge of this.flow.edges) {
        const [from, to] = [this.poolOf(edge.from), this.poolOf(edge.to)];
        if (from && to && from !== to) {
          edge.style = 'message';
        }
      }
    }
    return this.flow;
  }
}

/** The lines of the language. A type may put rules of its own before them. */
export const flowRules: Rule<FlowReader>[] = [
  { pattern: 'pool <id>', run: (r, v, l) => r.declarePool(v.id!, undefined, l) },
  { pattern: 'pool <id> as <label:text>', run: (r, v, l) => r.declarePool(v.id!, v.label, l) },
  { pattern: 'lane|participant|partition <id>', run: (r, v) => r.declareLane(v.id!, undefined) },
  {
    pattern: 'lane|participant|partition <id> as <label:text>',
    run: (r, v) => r.declareLane(v.id!, v.label),
  },
  {
    pattern: 'lane|participant|partition <id> #<color:id>',
    run: (r, v) => r.declareLane(v.id!, undefined, readColor(`#${v.color}`)),
  },
  { pattern: 'shape <id>', run: (r, v, l) => r.setShape(v.id!, l) },
  { pattern: 'flow off', run: (r) => r.setLinks(false) },
  { pattern: 'flow on', run: (r) => r.setLinks(true) },
  { pattern: 'group <label:text>', run: (r, v, l) => r.openGroup(v.label!, l) },
  {
    pattern: 'endif|endswitch|join|endfork|end',
    run: (r, _, l) => {
      const word = l.text.toLowerCase();
      r.close(word === 'endfork' ? 'join' : word, l);
    },
  },
  {
    pattern: 'start|stop|flowfinal|end',
    run: (r, _, l) => r.readEndpoint(l.text.toLowerCase(), undefined, l),
  },
  { pattern: 'and', run: (r, _, l) => r.arm('and', undefined, undefined, l) },
  { pattern: 'case <label:text>', run: (r, v, l) => r.arm('case', v.label, undefined, l) },
  {
    pattern: 'goto @<target:name>',
    run: (r, v, l) => r.jump({ toStep: true, target: v.target! }, l),
  },
  { pattern: '@<from:name> --> @<to:name>', run: (r, v, l) => r.link(v, 'solid', l) },
  { pattern: '@<from:name> -.-> @<to:name>', run: (r, v, l) => r.link(v, 'dashed', l) },
  {
    pattern: '@<from:name> --> @<to:name> : <label:text>',
    run: (r, v, l) => r.link(v, 'solid', l),
  },
  {
    pattern: '@<from:name> -.-> @<to:name> : <label:text>',
    run: (r, v, l) => r.link(v, 'dashed', l),
  },
  {
    pattern: '<word> <rest:text>',
    run: (r, v, l) => {
      const word = v.word!.toLowerCase();
      if (ENDPOINT(word) || word === 'end') {
        // `start: text` is a step in a lane of that name.
        return /^\S+\s*:/.test(l.text)
          ? false
          : r.readEndpoint(word === 'end' ? 'stop' : word, v.rest, l);
      }
      return false;
    },
  },
  {
    pattern: '<rest:text>',
    run: (r, _, l) => {
      const arm = /^(yes|no|else)(?:\s*\[([^\]]+)])?(?:\s+(.+))?$/i.exec(l.text);
      if (arm) {
        return r.arm(arm[1].toLowerCase(), arm[2], arm[3], l);
      }
      return r.readStep(l.text, l) ? undefined : false;
    },
  },
];

export const explainStep = (reader: FlowReader, { text }: SourceLine): string => {
  if (/--?>|==>/.test(text)) {
    return 'An arrow joins two named steps: @first --> @second. A name stands at the end of a step, as in "User: Pay @first".';
  }
  if (/^\S+\s+(?:gateway|decision)\b/i.test(text)) {
    return 'A decision is written "lane if: question?" and closed with endif.';
  }
  return `A step is written "lane: words" or "lane kind: words". ${reader.kindList()}`;
};
