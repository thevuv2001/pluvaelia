/* cspell:disable */
import { dictionary } from '../core/dictionary.js';
import type { Theme } from '../render/theme.js';
import {
  actor,
  ball,
  barShape,
  boxFrame,
  compartments,
  cube,
  cubeFrame,
  diamond,
  documentShape,
  drum,
  folder,
  folderFrame,
  junction,
  openBox,
  oval,
  person,
  pictured,
  plainBox,
  queue,
  regionFrame,
  roundSign,
  slanted,
} from '../render/structure.js';
import type { Kind, Structure, StructureReader } from './structureLanguage.js';
import { defineStructure } from './structureLanguage.js';

/** `*` behind a member makes it abstract, `$` static. A member with brackets is an operation. */
const classMember: Kind['member'] = (text) => {
  const [, body, mark] = /^(.*?)\s*([$*])?$/.exec(text)!;
  const shown = mark === '*' ? `<i>${body}</i>` : mark === '$' ? `<u>${body}</u>` : body;
  return { part: /\(.*\)/.test(body) ? 1 : 0, text: shown };
};
const table: Kind['shape'] = compartments();

defineStructure({
  id: 'class',
  keywords: ['class'],
  fallback: 'class',
  example: 'class Order as Sales order { +total: Money }',
  kinds: {
    class: { shape: table, member: classMember },
    abstract: { shape: table, member: classMember, face: { isItalic: true } },
    interface: { shape: table, member: classMember, stereotype: 'interface' },
    enum: { shape: table, member: classMember, stereotype: 'enumeration' },
    package: { shape: folder, frame: folderFrame },
  },
});

defineStructure({
  id: 'object',
  keywords: ['object'],
  example: 'object an : Customer { name = "An" }',
  kinds: {
    object: {
      shape: table,
      member: (text) => ({ part: 0, text }),
      dress: (face) => ({
        ...face,
        label: face.about ? `${face.label} : ${face.about}` : face.label,
        about: undefined,
        isUnderlined: true,
      }),
    },
  },
});

const importing = { isDashed: true, ends: [undefined, 'open'] as [undefined, 'open'] };
defineStructure({
  id: 'package',
  keywords: ['package'],
  example: 'package Core as Business rules',
  kinds: {
    package: { shape: folder, frame: folderFrame },
    class: { shape: table, member: classMember },
    interface: { shape: table, member: classMember, stereotype: 'interface' },
  },
  labels: {
    import: { ...importing, label: '«import»' },
    access: { ...importing, label: '«access»' },
    merge: { ...importing, label: '«merge»' },
  },
});

defineStructure({
  id: 'component',
  keywords: ['component'],
  example: 'component API as Order service',
  kinds: {
    component: { shape: plainBox('component'), frame: boxFrame({ mark: 'component' }) },
    interface: { shape: ball },
    database: { shape: drum },
    package: { shape: folder, frame: folderFrame },
  },
  verbs: {
    provides: { ends: [undefined, undefined] },
    requires: { ends: [undefined, 'socket'], isUpward: true },
    uses: { ends: [undefined, 'open'], isDashed: true, label: '«use»' },
  },
});

defineStructure({
  id: 'deployment',
  keywords: ['deployment'],
  example: 'node Server as App server { artifact Api as orders.jar }',
  kinds: {
    node: { shape: cube, frame: cubeFrame },
    device: { shape: cube, frame: cubeFrame, stereotype: 'device' },
    environment: { shape: cube, frame: cubeFrame, stereotype: 'executionEnvironment' },
    artifact: { shape: plainBox('artifact') },
    component: { shape: plainBox('component') },
    database: { shape: drum },
  },
  labels: { deploy: { isDashed: true, ends: [undefined, 'open'], label: '«deploy»' } },
});

defineStructure({
  id: 'usecase',
  keywords: ['usecase'],
  direction: 'LR',
  example: 'usecase Pay as Pay the bill',
  kinds: {
    actor: { shape: actor },
    usecase: { shape: oval },
    system: { shape: plainBox(), frame: boxFrame() },
  },
  labels: {
    include: { isDashed: true, ends: [undefined, 'open'], label: '«include»' },
    extend: { isDashed: true, ends: [undefined, 'open'], label: '«extend»', isUpward: true },
  },
});

const dot = roundSign(20, ({ ink }) => `<circle r="9" fill="${ink}"/>`);
const target = roundSign(
  22,
  ({ ink, paper }) =>
    `<circle r="10" fill="${paper}" stroke="${ink}" stroke-width="1.25"/><circle r="5.500" fill="${ink}"/>`
);
const ringed = (inside: (theme: Theme) => string, size = 24) =>
  roundSign(
    size,
    (theme) =>
      `<circle r="${size / 2 - 1}" fill="${theme.paper}" stroke="${theme.ink}" stroke-width="1.25"/>${inside(theme)}`
  );
const letter =
  (words: string) =>
  ({ text }: Theme) =>
    `<text text-anchor="middle" y="4.500" font-size="12" fill="${text}">${words}</text>`;
const crossed = ({ ink }: Theme) =>
  `<path d="M-6 -6l12 12M6 -6l-12 12" stroke="${ink}" stroke-width="1.25"/>`;

/** Every part between `--` lines runs at the same time, so it gets a frame of its own. */
const splitRegions = (reader: StructureReader) => {
  for (const element of [...reader.elements.values()]) {
    const cuts = element.children.filter(({ kind }) => kind === 'cut');
    if (cuts.length === 0) {
      continue;
    }
    const parts: (typeof element.children)[] = [[]];
    for (const child of element.children) {
      if (child.kind === 'cut') {
        parts.push([]);
        reader.elements.delete(child.id);
      } else {
        parts.at(-1)!.push(child);
      }
    }
    element.children = [];
    for (const [i, part] of parts.entries()) {
      const region = reader.add('region', `${element.id} region ${i}`, element, {
        number: element.line,
        column: 1,
        text: '',
      });
      region.children = part;
      for (const child of part) {
        child.parent = region;
      }
    }
  }
};

defineStructure({
  id: 'state',
  keywords: ['state'],
  fallback: 'state',
  ends: { start: 'initial', stop: 'final' },
  example: 'state Waiting as Waiting for payment',
  kinds: {
    state: {
      shape: compartments(10),
      frame: boxFrame({ rx: 10, isHeader: true }),
      member: (text) =>
        /^(?:entry|exit|do|[^\s>-][^>]*?)\s*\/\s*\S/.test(text) && !/\s(?:--|-\.-)>?\s/.test(text)
          ? { part: 0, text }
          : undefined,
    },
    initial: { shape: dot, isNameless: true },
    final: { shape: target, isNameless: true },
    choice: { shape: diamond, isNameless: true },
    junction: { shape: junction, isNameless: true },
    fork: { shape: barShape, isNameless: true },
    join: { shape: barShape, isNameless: true },
    history: { shape: ringed(letter('H')), isNameless: true },
    'deep history': { shape: ringed(letter('H*')), isNameless: true },
    'entry point': { shape: ringed(() => '', 18), isNameless: true },
    'exit point': { shape: ringed(crossed, 20), isNameless: true },
    terminate: {
      shape: roundSign(
        20,
        ({ ink }) => `<path d="M-8 -8l16 16M8 -8l-16 16" stroke="${ink}" stroke-width="2"/>`
      ),
      isNameless: true,
    },
    region: { shape: plainBox(), frame: regionFrame, isNameless: true },
    cut: { shape: junction, isNameless: true },
  },
  rules: [
    {
      pattern: 'and',
      run: (reader, _, line) => {
        const owner = reader.inside;
        reader.add('cut', `cut ${line.number}`, owner, line);
      },
    },
  ],
  finish: splitRegions,
});

const FIELDS = dictionary({
  id: 'Id',
  text: 'Text',
  risk: 'Risk',
  verify: 'Verification',
  verifymethod: 'Verification',
  type: 'Type',
  docref: 'Doc ref',
});
const field: Kind['member'] = (text) => {
  const [, name, value] = /^(\w+)\s*:\s*"?(.*?)"?$/.exec(text) ?? [];
  return name && FIELDS[name.toLowerCase()]
    ? { part: 0, text: `<b>${FIELDS[name.toLowerCase()]}:</b> ${value}` }
    : undefined;
};
const requirement = (stereotype: string): Kind => ({ shape: table, member: field, stereotype });
const traced = (label: string) => ({
  label: `«${label}»`,
  isDashed: true,
  ends: [undefined, 'open'] as [undefined, 'open'],
});
defineStructure({
  id: 'requirement',
  keywords: ['requirement'],
  example: 'requirement speed as Order within 2 seconds { id: 1.2 }',
  kinds: {
    requirement: requirement('requirement'),
    functional: requirement('functionalRequirement'),
    interface: requirement('interfaceRequirement'),
    performance: requirement('performanceRequirement'),
    physical: requirement('physicalRequirement'),
    constraint: requirement('designConstraint'),
    element: requirement('element'),
  },
  labels: {
    contains: { label: '', isDashed: false, ends: ['plus', undefined] },
    satisfies: traced('satisfy'),
    verifies: traced('verify'),
    refines: traced('refine'),
    traces: traced('trace'),
    copies: traced('copy'),
    derives: traced('deriveReqt'),
  },
});

defineStructure({
  id: 'dataflow',
  keywords: ['dataflow'],
  example: 'process order as Take the order',
  kinds: {
    external: { shape: plainBox() },
    process: { shape: plainBox(undefined, 18) },
    store: { shape: openBox },
    boundary: { shape: plainBox(), frame: boxFrame({ dash: '6 4', isCentered: false }) },
  },
  rules: [{ pattern: 'autonumber', run: (reader) => void (reader.isNumbered = true) }],
  finish: ({ isNumbered, elements }) => {
    const counts: Record<string, number> = { process: 0, store: 0 };
    for (const element of elements.values()) {
      if (isNumbered && element.kind in counts) {
        const count = ++counts[element.kind];
        element.label = `${element.kind === 'store' ? `D${count}` : `${count}.0`} ${element.label}`;
      }
    }
  },
});

const within = boxFrame({ dash: '6 4', isCentered: false, rx: 6 });
defineStructure({
  id: 'c4',
  keywords: ['c4'],
  arrow: 'solid',
  example: 'container api as Order service [Java] : Handles orders',
  kinds: {
    person: { shape: person },
    system: { shape: plainBox(undefined, 6), frame: within },
    container: { shape: plainBox(undefined, 6), frame: within },
    component: { shape: plainBox('component', 6), frame: within },
    database: { shape: drum },
    queue: { shape: queue },
    node: {
      shape: plainBox('node', 6),
      frame: boxFrame({ rx: 6, mark: 'node', isCentered: false }),
    },
    boundary: { shape: plainBox(undefined, 6), frame: within },
  },
});

defineStructure({
  id: 'architecture',
  keywords: ['architecture'],
  direction: 'LR',
  example: 'service api as API [server]',
  kinds: {
    group: {
      shape: plainBox(undefined, 8),
      frame: boxFrame({ rx: 8, dash: '6 4', isCentered: false }),
      hasIcon: true,
    },
    service: { shape: pictured, hasIcon: true },
    junction: { shape: junction, isNameless: true },
  },
});

defineStructure({
  id: 'agentflow',
  keywords: ['agentflow'],
  example: 'tool search as Search the web',
  kinds: {
    agent: {
      shape: plainBox('agent', 8),
      frame: boxFrame({ rx: 8, mark: 'agent', isCentered: false }),
    },
    task: { shape: plainBox('task', 8) },
    tool: { shape: plainBox('tool') },
    input: { shape: slanted },
    person: { shape: actor },
    decision: { shape: diamond },
    document: { shape: documentShape },
    database: { shape: drum },
    action: { shape: plainBox('action', 20) },
  },
});

/* ArchiMate: the layer decides the color, and the kind the sign in the corner. */
const LAYERS: Record<string, [string, Record<string, string>]> = {
  strategy: [
    '#f5deaa',
    { resource: 'capability', capability: 'capability', course: 'goal', value: 'process' },
  ],
  business: [
    '#fff7b0',
    {
      actor: 'actor',
      role: 'role',
      collaboration: 'software',
      interface: 'interface',
      process: 'process',
      function: 'function',
      interaction: 'software',
      event: 'event',
      service: 'service',
      object: 'object',
      contract: 'object',
      product: 'package',
    },
  ],
  application: [
    '#c5f0f7',
    {
      component: 'component',
      collaboration: 'software',
      interface: 'interface',
      process: 'process',
      function: 'function',
      event: 'event',
      service: 'service',
      data: 'object',
    },
  ],
  technology: [
    '#cdeebb',
    {
      node: 'node',
      device: 'device',
      software: 'software',
      interface: 'interface',
      process: 'process',
      function: 'function',
      event: 'event',
      service: 'service',
      artifact: 'artifact',
      network: 'interface',
      path: 'interface',
    },
  ],
  physical: [
    '#cdeebb',
    { equipment: 'driver', facility: 'capability', material: 'object', network: 'interface' },
  ],
  motivation: [
    '#dcd3f5',
    {
      stakeholder: 'role',
      driver: 'driver',
      assessment: 'goal',
      goal: 'goal',
      outcome: 'goal',
      principle: 'object',
      requirement: 'requirement',
      constraint: 'requirement',
      meaning: 'object',
      value: 'service',
    },
  ],
  implementation: [
    '#ffd9cf',
    {
      work: 'process',
      deliverable: 'artifact',
      event: 'event',
      plateau: 'capability',
      gap: 'goal',
    },
  ],
};
const archimate: Structure['kinds'] = {
  group: { shape: plainBox(), frame: boxFrame({ dash: '6 4', isCentered: false }) },
  junction: { shape: junction, isNameless: true },
};
for (const [layer, [color, kinds]] of Object.entries(LAYERS)) {
  for (const [kind, mark] of Object.entries(kinds)) {
    const isActive = /process|function|service|event|interaction|capability|course|work/.test(kind);
    archimate[`${layer} ${kind}`] = {
      shape: plainBox(mark, isActive ? 9 : 0),
      frame: boxFrame({ mark, isCentered: false, rx: isActive ? 9 : 0 }),
      dress: (face) => ({ ...face, color: face.color ?? color }),
    };
  }
}
defineStructure({
  id: 'archimate',
  keywords: ['archimate'],
  example: 'business process order as Take the order',
  kinds: archimate,
  verbs: {
    composes: { ends: ['fullDiamond', undefined] },
    aggregates: { ends: ['diamond', undefined] },
    assigned: { ends: ['dot', 'solid'] },
    realizes: { ends: [undefined, 'triangle'], isDashed: true, isUpward: true },
    serves: { ends: [undefined, 'open'], isUpward: true },
    accesses: { ends: [undefined, 'open'], isDashed: true },
    influences: { ends: [undefined, 'open'], isDashed: true },
    triggers: { ends: [undefined, 'solid'] },
    flows: { ends: [undefined, 'solid'], isDashed: true },
    specializes: { ends: [undefined, 'triangle'], isUpward: true },
    associates: { ends: [undefined, undefined] },
  },
});
