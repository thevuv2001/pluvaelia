/* cspell:disable */
import { dictionary } from '../core/dictionary.js';
import { readColor } from '../core/colors.js';
import type { DiagramType } from '../core/diagram.js';
import { defineDiagram } from '../core/diagram.js';
import type { Flow, FlowEdge, FlowGroup, FlowNode, LineEnd } from '../core/flow.js';
import { unquote } from '../core/grammar.js';
import type { Problems, SourceLine } from '../core/source.js';
import type { NestEdge, NestItem } from '../layout/nest.js';
import { placeNested } from '../layout/nest.js';
import { drawFlow } from '../render/flow.js';
import type { Face, FrameOf, ShapeOf } from '../render/structure.js';
import { noteShape } from '../render/structure.js';

/*
 * The language of every type that shows parts and how they are linked:
 *
 *     kind id as Name [remark] : description #color { … }
 *     a --> b : words
 *     note a: words
 */
export interface Kind {
  shape: ShapeOf;
  /** Set when other elements can stand inside. */
  frame?: FrameOf;
  /** Written above the name. */
  stereotype?: string;
  /** Lines between the braces that belong to the element itself. Returns the part they stand in. */
  member?: (text: string) => { part: number; text: string } | undefined;
  /** The remark names a picture. */
  hasIcon?: boolean;
  face?: Partial<Face>;
  /** Shown without the id as its name. */
  isNameless?: boolean;
  /** Changes how the words of the element are shown. */
  dress?: (face: Face, element: Element) => Face;
}

/** A word between two names that stands for an arrow, such as `provides`. */
export interface Verb {
  ends: [LineEnd | undefined, LineEnd | undefined];
  isDashed?: boolean;
  label?: string;
  /** Turns the layout around, so that the second element stands first. */
  isUpward?: boolean;
}

export interface Element extends Face {
  id: string;
  kind: string;
  line: number;
  isDeclared: boolean;
  parent?: Element;
  children: Element[];
  notes: { text: string; line: number; color?: string }[];
  /** Its number, for types that count their elements. */
  number?: number;
}

export interface Relation {
  from: Element;
  to: Element;
  ends: [LineEnd | undefined, LineEnd | undefined];
  marks: [string | undefined, string | undefined];
  isDashed: boolean;
  isUpward: boolean;
  label?: string;
  line: number;
}

export interface Structure {
  id: string;
  keywords: string[];
  direction?: Flow['direction'];
  kinds: Record<string, Kind>;
  /** The kind of a name that no line declares. Without it that is a problem. */
  fallback?: string;
  verbs?: Record<string, Verb>;
  /** Words behind the colon that change the line, such as `include`. */
  labels?: Record<string, Partial<Verb>>;
  /** Kinds that `start` and `stop` stand for in an arrow. Each part of the diagram has its own. */
  ends?: Record<string, string>;
  /** Lines that belong to one type only. */
  rules?: DiagramType<StructureReader>['rules'];
  /** The arrowhead of `-->`. */
  arrow?: LineEnd;
  finish?: (reader: StructureReader) => void;
  example: string;
}

const NAME = String.raw`"[^"]+"|[^\s"{}:\[\]]+`;
export const ELEMENT = new RegExp(
  String.raw`^(?:(?<words>(?:(?!\sas\s).)+?)\s+)?(?<id>(?!#)(?:${NAME}))(?:\s+as\s+(?<label>"[^"]*"|.+?))?(?:\s*\[(?<remark>[^\]]*)\])?(?:\s*<<(?<stereotype>[^>]+)>>)?(?:\s*:\s+(?<about>"[^"]*"|.*?))?(?:\s+(?<color>#\w+))?\s*(?<brace>\{\s*\}?)?$`,
  'u'
);
const ARROW = String.raw`(?<left><\||[<*ox+])?(?<body>--|-\.-|\.\.)(?<right>\|>|[>*ox+])?`;
const RELATION = new RegExp(
  String.raw`^(?<from>${NAME})(?:\s+"(?<first>[^"]*)")?\s+(?:${ARROW}|(?<verb>\p{L}+))(?:\s+"(?<second>[^"]*)")?\s+(?<to>${NAME})(?:\s*:\s*(?<label>.*?))?$`,
  'u'
);
const ENDS: Record<string, LineEnd> = {
  '<|': 'triangle',
  '|>': 'triangle',
  '*': 'fullDiamond',
  o: 'diamond',
  '+': 'plus',
  x: 'cross',
};

export class StructureReader {
  readonly root: Element;
  readonly elements = new Map<string, Element>();
  readonly relations: Relation[] = [];
  readonly direction: Flow['direction'];
  /** Counts elements when `autonumber` is on. */
  isNumbered = false;
  private readonly open: { element: Element; line: SourceLine }[] = [];
  private last: Element | undefined;
  private count = 0;

  constructor(
    readonly structure: Structure,
    options: string,
    readonly problems: Problems,
    opening: SourceLine
  ) {
    this.root = this.create('', '', opening);
    const direction = options.trim().toUpperCase();
    if (direction && direction !== 'LR' && direction !== 'TB') {
      problems.add(
        opening,
        `Only the direction TB or LR comes after the type, not ${options.trim()}.`
      );
    }
    this.direction =
      direction === 'LR' || direction === 'TB' ? direction : (structure.direction ?? 'TB');
  }

  get inside(): Element {
    return this.open.at(-1)?.element ?? this.root;
  }

  read(line: SourceLine): boolean {
    const { text } = line;
    if (text === '}') {
      if (!this.open.pop()) {
        this.problems.add(line, 'There is no open { for this.');
      }
      return true;
    }
    const owner = this.inside;
    const kind = this.kind(owner);
    const note =
      /^note(?:\s+(?:for\s+)?("[^"]+"|[^\s":]+))?\s*(?::\s*(.*?)|\s"([^"]*)")(?:\s+(#\w+))?$/iu.exec(
        text
      );
    if (note && !kind?.member?.(text)) {
      this.note(note, line);
      return true;
    }
    if (owner !== this.root) {
      const member = kind?.member?.(text);
      if (member) {
        (owner.parts[member.part] ??= []).push({ text: member.text, line: line.number });
        return true;
      }
      if (!kind?.frame) {
        return false;
      }
    }
    return this.relation(line) || this.element(line);
  }

  finish(): void {
    for (const { line } of this.open) {
      this.problems.add(line, 'This { has no }.');
    }
    const { fallback } = this.structure;
    for (const element of this.elements.values()) {
      if (!element.isDeclared && !fallback) {
        this.problems.add(
          { number: element.line, column: 1, text: element.id },
          `${element.id} is not declared. For example: ${this.structure.example}`
        );
      }
      for (let i = 0; i < element.parts.length; i++) {
        element.parts[i] ??= [];
      }
    }
    this.structure.finish?.(this);
  }

  kind(element: Element): Kind | undefined {
    return this.structure.kinds[element.kind];
  }

  private create(id: string, kind: string, line: SourceLine): Element {
    return {
      id,
      kind,
      label: id,
      line: line.number,
      isDeclared: false,
      children: [],
      notes: [],
      parts: [],
    };
  }

  /** Puts an element without a line of its own into the diagram. */
  add(kind: string, id: string, parent: Element, line: SourceLine): Element {
    const element = this.create(id, kind, line);
    element.label = this.structure.kinds[kind].isNameless ? '' : id;
    element.isDeclared = true;
    element.parent = parent;
    parent.children.push(element);
    this.elements.set(id, element);
    return element;
  }

  /** Finds an element by its name, and takes a new one for declared below when there is none. */
  get(source: string, line: SourceLine): Element {
    const { ends, fallback = '' } = this.structure;
    const owner = this.inside;
    const kind = ends?.[source.toLowerCase()];
    if (kind) {
      // Behind an `and` line a new region begins, with a start of its own.
      const region = owner.children.filter((child) => child.kind === 'cut').length;
      const id = `${source.toLowerCase()} of ${owner.id} ${region}`;
      return this.elements.get(id) ?? this.add(kind, id, owner, line);
    }
    const id = unquote(source);
    let element = this.elements.get(id);
    if (!element) {
      element = this.create(id, fallback, line);
      element.parent = owner;
      owner.children.push(element);
      this.elements.set(id, element);
    }
    return element;
  }

  private element(line: SourceLine): boolean {
    const { kinds, fallback } = this.structure;
    const groups = ELEMENT.exec(line.text)?.groups;
    if (!groups) {
      return false;
    }
    const { words, id, label, remark, stereotype, about, color, brace } = groups as Record<
      string,
      string | undefined
    >;
    const parts = (words ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const isOutside = parts[0] === 'external' && parts.length > 1 && !kinds[parts.join(' ')];
    const kindName = (isOutside ? parts.slice(1) : parts).join(' ') || fallback;
    if (
      !kindName ||
      !kinds[kindName] ||
      (!words && !brace && !label && !color && !stereotype && !about)
    ) {
      return false;
    }
    const element = this.get(id!, line);
    const name = unquote(id!);
    if (element.isDeclared) {
      this.problems.add(line, `${name} is declared above already.`);
      if (brace && !brace.endsWith('}')) {
        this.open.push({ element, line });
      }
      return true;
    }
    if (element.parent !== this.inside) {
      element.parent?.children.splice(element.parent.children.indexOf(element), 1);
      element.parent = this.inside;
      this.inside.children.push(element);
    }
    element.isDeclared = true;
    element.kind = kindName;
    element.line = line.number;
    element.label = label ? unquote(label) : kinds[kindName].isNameless ? '' : name;
    element.isOutside = isOutside;
    element.stereotype = stereotype ?? kinds[kindName].stereotype;
    element.about = about ? unquote(about) : undefined;
    if (kinds[kindName].hasIcon) {
      element.icon = remark?.trim().toLowerCase();
    } else {
      element.remark = remark?.trim();
    }
    Object.assign(element, kinds[kindName].face);
    if (color) {
      element.color = readColor(color);
      if (!element.color) {
        this.problems.add(line, `There is no color ${color}.`);
      }
    }
    element.number = ++this.count;
    this.last = element;
    if (brace && !brace.endsWith('}')) {
      if (!kinds[kindName].frame && !kinds[kindName].member) {
        this.problems.add(line, `Nothing can stand inside ${kindName}.`);
      }
      this.open.push({ element, line });
    }
    return true;
  }

  private relation(line: SourceLine): boolean {
    const groups = RELATION.exec(line.text)?.groups as
      | Record<string, string | undefined>
      | undefined;
    if (!groups) {
      return false;
    }
    const { arrow = 'open', labels, verbs } = this.structure;
    const { from, first, left, body, right, verb, second, to, label } = groups;
    const known = verb ? verbs?.[verb.toLowerCase()] : undefined;
    if (verb && !known) {
      return false;
    }
    const start = this.get(from!, line);
    const goal = this.get(to!, line);
    const sign = (end: string | undefined) => (end ? (ENDS[end] ?? arrow) : undefined);
    const words = label ? unquote(label) : undefined;
    const special = labels?.[words?.toLowerCase().replace(/^<<\s*|\s*>>$/g, '') ?? ''];
    this.relations.push({
      from: start,
      to: goal,
      ends: known?.ends ?? special?.ends ?? [sign(left), sign(right)],
      marks: [first, second],
      isDashed: known ? Boolean(known.isDashed) : (special?.isDashed ?? body !== '--'),
      isUpward:
        Boolean(known?.isUpward ?? special?.isUpward) ||
        /<\||[*o]/.test(right ?? '') ||
        right === '|>',
      label:
        special?.label ??
        (known?.label && words
          ? `${words}`
          : (known?.label ?? words?.replace(/<<\s*(.+?)\s*>>/g, '«$1»'))),
      line: line.number,
    });
    return true;
  }

  private note([, of, text, quoted, ending]: RegExpExecArray, line: SourceLine): void {
    const owner = of ? this.get(of, line) : (this.last ?? undefined);
    if (!owner) {
      this.problems.add(line, 'A note stands behind the element it is about.');
      return;
    }
    owner.notes.push({
      text: quoted ?? unquote(text ?? ''),
      line: line.number,
      color: ending ? readColor(ending) : undefined,
    });
  }

  toFlow(): Flow {
    const nodes: FlowNode[] = [];
    const groups: FlowGroup[] = [];
    const edges: FlowEdge[] = [];
    const items = new Map<Element, NestItem>();
    const groupOf = new Map<Element, number>();
    const leaves = new Map<Element, number[]>();
    const addNode = (shape: FlowNode['shape'], kind: string, line: number) => {
      nodes.push({ id: nodes.length, kind, label: '', line, shape });
      return nodes.length - 1;
    };
    const visit = (element: Element, parent?: NestItem): NestItem => {
      const item: NestItem = { children: [], beside: [], parent };
      items.set(element, item);
      const own: number[] = [];
      const kind = this.kind(element);
      element.isAcross = this.direction === 'LR';
      const face: Face = kind?.dress?.(element, element) ?? element;
      if (element.children.length > 0 || element === this.root) {
        const group: FlowGroup = {
          label: element.label,
          nodes: own,
          line: element.line,
          frame: kind?.frame?.(face),
        };
        if (element !== this.root) {
          groupOf.set(element, groups.length);
          groups.push(group);
        }
        for (const child of element.children) {
          item.children.push(visit(child, item));
          own.push(...leaves.get(child)!);
        }
      } else {
        item.node = addNode((kind?.shape ?? noteShape)(face), 'part', element.line);
        own.push(item.node);
      }
      leaves.set(element, own);
      for (const { text, line, color } of element.notes) {
        const note = addNode(noteShape({ label: text, parts: [], color }), 'note', line);
        item.beside.push(note);
        const from = item.node ?? own[0];
        edges.push({
          from: note,
          to: from,
          style: 'looseLink',
          frames: [undefined, groupOf.get(element)],
          line,
        });
        if (parent) {
          // The frame around the element holds its notes too.
          (element as { noteNodes?: number[] }).noteNodes = [
            ...((element as { noteNodes?: number[] }).noteNodes ?? []),
            note,
          ];
        }
      }
      return item;
    };
    const root = visit(this.root);
    // Notes stand beside their element, inside the frame around it.
    for (const element of this.elements.values()) {
      const notes = (element as { noteNodes?: number[] }).noteNodes;
      for (let at = element.parent; notes && at; at = at.parent) {
        const group = groupOf.get(at);
        if (group !== undefined) {
          groups[group].nodes.push(...notes);
        }
      }
    }
    const nest: NestEdge[] = this.relations.flatMap(({ from, to, isUpward }) => {
      const [a, b] = [items.get(from), items.get(to)];
      return a && b ? [isUpward ? { from: b, to: a } : { from: a, to: b }] : [];
    });
    const placed = placeNested(root, nest, nodes.length);
    const distance = (a: number, b: number) =>
      Math.abs(placed.row[a] - placed.row[b]) * 1.5 + Math.abs(placed.column[a] - placed.column[b]);
    for (const { from, to, ends, marks, isDashed, label, line } of this.relations) {
      const [starts, goals] = [leaves.get(from) ?? [], leaves.get(to) ?? []];
      let best: [number, number] | undefined;
      let least = Number.POSITIVE_INFINITY;
      for (const a of starts) {
        for (const b of goals) {
          const far = distance(a, b);
          if (far < least && (a !== b || from === to)) {
            [best, least] = [[a, b], far];
          }
        }
      }
      if (best) {
        const edge: FlowEdge = {
          from: best[0],
          to: best[1],
          label,
          style: isDashed ? 'looseLink' : 'link',
          ends,
          marks: marks.some(Boolean) ? marks : undefined,
          frames: [groupOf.get(from), groupOf.get(to)],
          line,
        };
        // Drawn from the first row on, so that a line to the row above goes there straight.
        if (placed.row[edge.from] === placed.row[edge.to] + 1) {
          [edge.from, edge.to] = [edge.to, edge.from];
          edge.ends = [ends[1], ends[0]];
          edge.marks = edge.marks && [marks[1], marks[0]];
          edge.frames = [groupOf.get(to), groupOf.get(from)];
        }
        edges.push(edge);
      }
    }
    return {
      direction: this.direction,
      nodes,
      edges,
      lanes: [],
      pools: [],
      groups,
      isApart: true,
      placed,
    };
  }
}

export const defineStructure = (source: Structure): void => {
  const structure: Structure = {
    ...source,
    kinds: dictionary(source.kinds),
    verbs: source.verbs && dictionary(source.verbs),
    labels: source.labels && dictionary(source.labels),
    ends: source.ends && dictionary(source.ends),
  };
  defineDiagram<StructureReader>({
    id: structure.id,
    keywords: structure.keywords,
    braces: true,
    begin: (options, problems, line) => new StructureReader(structure, options, problems, line),
    rules: [
      ...(structure.rules ?? []),
      {
        pattern: '<source:text>',
        run: (reader, _, line) => (reader.read(line) ? undefined : false),
      },
    ],
    explain: () => `This line cannot be read. For example: ${structure.example}`,
    end: (reader) => reader.finish(),
    draw: (reader, frame, theme) => drawFlow(reader.toFlow(), frame, theme),
  });
};
