/* cspell:disable */
import { readColor } from '../core/colors.js';
import { defineDiagram } from '../core/diagram.js';
import type { Flow, FlowNode, LineEnd } from '../core/flow.js';
import { unquote } from '../core/grammar.js';
import type { Problems, SourceLine } from '../core/source.js';
import type { Attribute, Entity } from '../render/er.js';
import { chenShape, crowShape, relationLabel } from '../render/er.js';
import { drawFlow } from '../render/flow.js';

interface Relation {
  from: string;
  to: string;
  /** How many of each side take part. Undefined next to a relationship that stands alone. */
  left?: LineEnd;
  right?: LineEnd;
  /** Dashed: the two can exist without each other. */
  isLoose: boolean;
  label: string;
  attributes: Attribute[];
  color?: string;
  line: SourceLine;
}

const ENDS: Record<string, LineEnd> = {
  '||': 'one',
  '|o': 'maybe',
  'o|': 'maybe',
  '}|': 'some',
  '|{': 'some',
  '}o': 'any',
  'o{': 'any',
};

const NAME = String.raw`"[^"]+"|[^\s"{}:|]+`;
const RELATION = new RegExp(
  String.raw`^(${NAME})\s*(\|\||\|o|\}o|\}\|)?(--|\.\.)(\|\||o\||o\{|\|\{)?\s*(${NAME})\s*(?::\s*(.*?))?(?:\s*(#\w+))?\s*(\{\s*\}?)?$`,
  'u'
);
const DECLARED = new RegExp(
  String.raw`^(?:(entity|relationship)\s+)?(${NAME})(?:\s+as\s+("[^"]*"|.*?))?(\s+weak)?(?:\s+(#\w+))?\s*(\{\s*\}?)?$`,
  'iu'
);
/** `int`, `varchar(50)`, `TEXT`, `String`. Another word with a capital starts a name. */
const TYPE =
  /^(?:[a-z][\w().<>?[\]-]*|[A-Z][\d()?A-Z[\]_]*|String|Integer|Int|Long|Double|Float|Decimal|Boolean|Date|DateTime|Text|Uuid)$/;
const KEYS = new Set(['PK', 'FK', 'UK']);

const isMany = (end: LineEnd | undefined) => end === 'some' || end === 'any';
/** Every one of the other side has at least one here. */
const isSure = (end: LineEnd | undefined) => end === 'one' || end === 'some';

class ErReader {
  private readonly direction: Flow['direction'];
  private readonly isChen: boolean;
  private readonly entities = new Map<string, Entity>();
  private readonly relations: Relation[] = [];
  private readonly open: { attributes: Attribute[]; line: SourceLine }[] = [];

  constructor(
    options: string,
    private readonly problems: Problems,
    opening: SourceLine
  ) {
    const words = options.toLowerCase().split(/\s+/).filter(Boolean);
    this.isChen = words.includes('chen');
    this.direction = words.includes('lr') ? 'LR' : 'TB';
    if (words.some((word) => !['chen', 'crow', 'lr', 'tb'].includes(word))) {
      problems.add(opening, 'After er comes chen or crow, and the direction TB or LR.');
    }
  }

  read(line: SourceLine): void {
    // A whole block on one line is read as if each part had a line of its own.
    const [, head, inside] = /^(.*\S)\s*{\s*([^{}]*[^\s{}])\s*}$/.exec(line.text) ?? [];
    if (inside) {
      const parts = inside.split(/,\s*(?![fpu]k\b)/i).map((part) => part.trim());
      for (const text of [`${head} {`, ...parts, '}']) {
        this.readPart({ ...line, text });
      }
      return;
    }
    this.readPart(line);
  }

  private readPart(line: SourceLine): void {
    const { text } = line;
    if (text.startsWith('}')) {
      if (text !== '}' || !this.open.pop()) {
        this.problems.add(line, 'There is no open { for this.');
      }
      return;
    }
    const block = this.open.at(-1);
    if (block) {
      const attribute = this.attribute(line);
      if (attribute) {
        block.attributes.push(attribute);
        if (text.endsWith('{')) {
          this.open.push({ attributes: attribute.parts, line });
        }
      }
      return;
    }
    if (this.relation(line) || this.entity(line)) {
      return;
    }
    this.problems.add(
      line,
      'Write an entity as CUSTOMER { … }, or a relation as CUSTOMER ||--o{ ORDER : places.'
    );
  }

  finish(): Flow {
    for (const { line } of this.open) {
      this.problems.add(line, 'This { has no }.');
    }
    return this.isChen ? this.chen() : this.crow();
  }

  private entity(line: SourceLine): boolean {
    const match = DECLARED.exec(line.text);
    if (!match) {
      return false;
    }
    const [, word, source, label, weak, ending, brace] = match;
    const name = unquote(source);
    const entity = this.get(name, line);
    if (entity.isDeclared) {
      this.problems.add(line, `${name} is declared above already.`);
    }
    entity.isDeclared = true;
    entity.line = line.number;
    entity.label = label ? unquote(label) : name;
    entity.isWeak = Boolean(weak);
    entity.isRelationship = word?.toLowerCase() === 'relationship';
    entity.color = this.color(ending, line);
    if (brace && !brace.endsWith('}')) {
      this.open.push({ attributes: entity.attributes, line });
    }
    return true;
  }

  private color(source: string | undefined, line: SourceLine): string | undefined {
    const color = source && readColor(source);
    if (source && !color) {
      this.problems.add(line, `There is no color ${source}.`);
    }
    return color || undefined;
  }

  private relation(line: SourceLine): boolean {
    const match = RELATION.exec(line.text);
    if (!match) {
      return false;
    }
    const [, from, left, dash, right, to, label, ending, brace] = match;
    // `#12` may also be a word of the label.
    const color = ending && readColor(ending);
    const words = [label, color ? undefined : ending].filter(Boolean).join(' ');
    const relation: Relation = {
      from: unquote(from),
      to: unquote(to),
      left: left ? ENDS[left] : undefined,
      right: right ? ENDS[right] : undefined,
      isLoose: dash === '..',
      label: unquote(words),
      attributes: [],
      color: color || undefined,
      line,
    };
    this.get(relation.from, line);
    this.get(relation.to, line);
    this.relations.push(relation);
    if (brace && !brace.endsWith('}')) {
      this.open.push({ attributes: relation.attributes, line });
    }
    return true;
  }

  /** `[type] name [PK, FK] [multi] [derived] ["comment"] [#color]`. The words of a name need no quotes. */
  private attribute(line: SourceLine): Attribute | undefined {
    const source = line.text.replace(/\s*{$/, '');
    const words = source.match(/"[^"]*"|[^\s,]+/g) ?? [];
    const found: Attribute = {
      name: '',
      keys: [],
      isMulti: false,
      isDerived: false,
      parts: [],
      line: line.number,
    };
    const names: string[] = [];
    for (const word of words) {
      const upper = word.toUpperCase();
      if (names.length > 0 && word.startsWith('#')) {
        found.color = this.color(word, line);
      } else if (names.length > 0 && KEYS.has(upper)) {
        found.keys.push(upper);
      } else if (names.length > 0 && /^(multi|derived)$/i.test(word)) {
        found[word.toLowerCase() === 'multi' ? 'isMulti' : 'isDerived'] = true;
      } else if (word.startsWith('"') && (names.length > 1 || (names[0] && !TYPE.test(names[0])))) {
        found.comment = unquote(word);
      } else {
        names.push(word);
      }
    }
    if (names.length === 0) {
      this.problems.add(line, 'This attribute has no name.');
      return undefined;
    }
    if (names.length > 1 && TYPE.test(names[0])) {
      found.type = names.shift();
    }
    found.name = names.map(unquote).join(' ');
    return found;
  }

  private get(name: string, { number }: SourceLine): Entity {
    let entity = this.entities.get(name);
    if (!entity) {
      entity = {
        id: this.entities.size,
        label: name,
        attributes: [],
        isWeak: false,
        isRelationship: false,
        isDeclared: false,
        line: number,
      };
      this.entities.set(name, entity);
    }
    return entity;
  }

  private flow(nodes: FlowNode[], edges: Flow['edges']): Flow {
    return {
      direction: this.direction,
      nodes,
      edges,
      lanes: [],
      pools: [],
      groups: [],
      isApart: true,
    };
  }

  private crow(): Flow {
    const nodes = [...this.entities.values()].map(
      (entity): FlowNode => ({
        id: entity.id,
        kind: entity.isRelationship ? 'relationship' : 'entity',
        label: entity.label,
        line: entity.line,
        shape: entity.isRelationship ? chenShape(entity) : crowShape(entity),
      })
    );
    const edges = this.relations.map(
      ({ from, to, left, right, isLoose, label, attributes, color }): Flow['edges'][number] => ({
        from: this.entities.get(from)!.id,
        to: this.entities.get(to)!.id,
        label: relationLabel(label, attributes),
        style: isLoose ? 'looseLink' : 'link',
        ends: [left, right],
        color,
      })
    );
    return this.flow(nodes, edges);
  }

  /** Every relation becomes a diamond between the two entities, with the counts on its lines. */
  private chen(): Flow {
    const entities = [...this.entities.values()];
    const nodes = entities.map(
      (entity): FlowNode => ({
        id: entity.id,
        kind: entity.isRelationship ? 'relationship' : 'entity',
        label: entity.label,
        line: entity.line,
        shape: chenShape(entity),
      })
    );
    const edges: Flow['edges'] = [];
    const join = (
      from: number,
      to: number,
      label: string | undefined,
      isTotal: boolean,
      color?: string
    ) => edges.push({ from, to, label, style: isTotal ? 'doubleLink' : 'link', color });
    for (const relation of this.relations) {
      const { left, right, isLoose } = relation;
      const [a, b] = [this.entities.get(relation.from)!, this.entities.get(relation.to)!];
      if (a.isRelationship || b.isRelationship) {
        const end = left ?? right;
        join(a.id, b.id, end && (isMany(end) ? 'N' : '1'), isSure(end), relation.color);
        const diamond = a.isRelationship ? a : b;
        const other = a.isRelationship ? b : a;
        if (other.isWeak && !isLoose && !diamond.isWeak) {
          diamond.isWeak = true;
          nodes[diamond.id].shape = chenShape(diamond);
        }
        continue;
      }
      const id = nodes.length;
      nodes.push({
        id,
        kind: 'relationship',
        label: relation.label,
        line: relation.line.number,
        shape: chenShape({
          id,
          label: relation.label,
          attributes: relation.attributes,
          color: relation.color,
          isWeak: !isLoose && (a.isWeak || b.isWeak),
          isRelationship: true,
          isDeclared: true,
          line: relation.line.number,
        }),
      });
      const both = isMany(left) && isMany(right);
      // Whether all of one side take part is told by the smallest count on the other side.
      join(a.id, id, left && (isMany(left) ? (both ? 'M' : 'N') : '1'), isSure(right));
      join(id, b.id, right && (isMany(right) ? 'N' : '1'), isSure(left));
    }
    return this.flow(nodes, edges);
  }
}

defineDiagram<ErReader>({
  id: 'er',
  keywords: ['er'],
  braces: true,
  begin: (options, problems, line) => new ErReader(options, problems, line),
  rules: [{ pattern: '<source:text>', run: (reader, _, line) => reader.read(line) }],
  draw: (reader, frame, theme) => drawFlow(reader.finish(), frame, theme),
});
