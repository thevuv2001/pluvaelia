/* cspell:disable */
import { diagramKeyword, diagramStart } from './editor-color.js';
import { indentUnit, keepsFrameAtEdge } from './studio-indent.js';

/*
 * The pieces that the Insert tab adds to a diagram, and its direction. Nothing here touches the
 * page: every edit is returned as { start, end, text } for the editor to apply, so undo keeps
 * working.
 */

const lineAt = (code, index) => {
  const start = code.lastIndexOf('\n', index - 1) + 1;
  const stop = code.indexOf('\n', index);
  return { start, end: stop < 0 ? code.length : stop };
};

/* ---------- direction ---------- */

/* The direction each type has when its first line names none. */
const directions = {
  activity: 'TB',
  bpmn: 'TB',
  er: 'TB',
  class: 'TB',
  object: 'TB',
  package: 'TB',
  component: 'TB',
  deployment: 'TB',
  usecase: 'LR',
  state: 'TB',
  requirement: 'TB',
  dataflow: 'TB',
  c4: 'TB',
  architecture: 'LR',
  agentflow: 'TB',
  archimate: 'TB',
  orgchart: 'TB',
  wbs: 'TB',
  decisiontree: 'LR',
  timeline: 'LR',
  pert: 'LR',
  gitgraph: 'LR',
};

/** Whether the diagram can run in this direction. */
export const canTurnTo = (keyword, direction) =>
  keyword in directions && (direction === 'TB' || direction === 'LR');
export const canTurn = (keyword) => canTurnTo(keyword, 'LR');

function directionPlace(code) {
  if (!canTurn(diagramKeyword(code))) return null;
  const { start, end } = lineAt(code, diagramStart(code));
  const head = /^(\s*[\w-]+(?:[ \t]+(?:chen|crow)\b)?)(?:[ \t]+(TB|LR)\b)?/i.exec(
    code.slice(start, end)
  );
  return { start: start + head[1].length, end: start + head[0].length, value: head[2] };
}

/** The direction in which the diagram runs, or an empty string when it has none. */
export const directionOf = (code) =>
  directionPlace(code)?.value?.toUpperCase() ?? directions[diagramKeyword(code)] ?? '';

export function directionEdit(code, direction) {
  const place = directionPlace(code);
  return place && { start: place.start, end: place.end, text: ` ${direction}` };
}

/* ---------- pieces the Insert tab can add ---------- */

/* One line that is typed over at once. */
const oneLine = (icon, label, text, pick, rest = {}) => ({
  icon,
  label,
  add: (at) => ({ lines: [typeof text === 'function' ? text(at) : text], pick }),
  ...rest,
});
const lines = (icon, label, text, pick, rest = {}) => ({
  icon,
  label,
  add: (at) => ({ lines: text(at), pick }),
  ...rest,
});
const atEnd = { place: 'end' };

/* An element of a diagram of parts, written as `kind id as Name`. */
const element = (icon, label, kind, name) =>
  oneLine(
    icon,
    label,
    (at) => `${kind} ${at.fresh(kind.split(' ').at(-1))} as ${name}`,
    name,
    atEnd
  );
const container = (label, kind, name) =>
  lines(
    'group',
    label,
    (at) => [`${kind} ${at.fresh(kind.split(' ').at(-1))} as ${name} {`, '}'],
    name,
    atEnd
  );
/* A link from the element at the caret, or the last one, to a new one. */
const link = (label, kind, name, arrow = '-->', words = '') =>
  lines(
    'arrow',
    label,
    (at) => {
      const to = at.fresh(kind.split(' ').at(-1));
      const from = at.element || at.fresh(kind.split(' ').at(-1));
      return [
        ...(at.element ? [] : [`${kind} ${from} as ${name}`]),
        `${kind} ${to} as ${name}`,
        `${from} ${arrow} ${to}${words && ` : ${words}`}`,
      ];
    },
    name,
    atEnd
  );

/* `opener` is the line that a list needs above it. */
const point = (opener) => {
  const text = 'New point';
  return oneLine('snippet', 'Point', `- ${text}`, text, {
    under: /^\s*[a-z]+\s*(?:$|#|as\s)/i,
    opener,
  });
};
const amount = (name) => oneLine('snippet', name, `${name} : 100`, name, atEnd);
const section = (at = {}) => {
  const name = 'New section';
  return oneLine('group', 'Section', `section ${name}`, name, at);
};
/* A line below the caret's line and one beside it. */
const levels = (below, beside, text) => [
  oneLine('indent', below, text, text, { deeper: true }),
  oneLine('snippet', beside, text, text),
];

/* Lines whose box has another shape, for the types where a line can name one. */
const shapes = (text) => [
  oneLine('round', 'Pill', `pill: ${text}`, text, { deeper: true }),
  oneLine('diamond', 'Hexagon', `hexagon: ${text}`, text, { deeper: true }),
  oneLine('circle', 'Circle', `circle: ${text}`, text, { deeper: true }),
  oneLine('snippet', 'Document', `document: ${text}`, text, { deeper: true }),
];

const newName = () => 'New name';
const arrowTo = () => 'Link to new';

/* The names and the text of the pieces. */
const pieces = {
  activity(keyword) {
    const lane = 'New lane';
    const step = 'New step';
    const question = 'Question?';
    const kinds =
      keyword === 'bpmn'
        ? [
            ['round', 'User task', 'user', step],
            ['repeat', 'Service task', 'service', step],
            ['comment', 'Note', 'note', 'Note'],
          ]
        : [
            ['database', 'Database', 'database', 'Database'],
            ['comment', 'Note', 'note', 'Note'],
          ];
    return [
      oneLine('activity', 'Lane', (at) => `lane ${at.fresh('Lane')} as ${lane}`, lane, {
        place: 'lanes',
      }),
      oneLine('box', 'Step', (at) => `${at.lane}: ${step}`, step, { place: 'steps' }),
      ...kinds.map(([icon, label, kind, text]) =>
        oneLine(
          icon,
          label,
          (at) => `${[at.lane, kind].filter(Boolean).join(' ')}: ${text}`,
          text,
          {
            place: 'steps',
          }
        )
      ),
      {
        icon: 'diamond',
        label: 'Decision',
        place: 'steps',
        add: (at) => ({
          lines: [
            `${at.lane} if: ${question}`.trim(),
            'yes',
            `${at.lane}: If yes`,
            `else ${at.lane}: If no`,
            'endif',
          ],
          pick: question,
        }),
      },
      {
        icon: 'split',
        label: 'Parallel',
        place: 'steps',
        add: (at) => ({
          lines: [
            `${at.lane} fork`.trim(),
            `${at.lane}: ${step}`,
            'and',
            `${at.lane}: ${step} 2`,
            'join',
          ],
          pick: step,
        }),
      },
      {
        icon: 'group',
        label: 'Group',
        place: 'steps',
        add: (at) => ({
          lines: [`group New group`, `${at.lane}: ${step}`, 'end'],
          pick: 'New group',
        }),
      },
    ];
  },
  sequence() {
    const who = 'New participant';
    const message = 'Message';
    const reply = 'Result';
    const condition = 'Condition';
    const good = 'Accepted';
    const note = 'Note';
    return [
      oneLine('box', 'Participant', (at) => `participant ${at.fresh('P')} as ${who}`, who),
      oneLine('arrow', 'Message', ({ people: [a, b] }) => `${a} --> ${b}: ${message}`, message),
      lines(
        'reply',
        'Reply',
        // Only someone who was called can answer.
        ({ called, people: [a, b] }) =>
          called
            ? [`${called} reply: ${reply}`]
            : [`${a} --> ${b}: ${message}`, `${b} reply: ${reply}`],
        reply
      ),
      lines(
        'repeat',
        'Loop',
        ({ people: [a, b] }) => [`loop [${condition}]`, `${a} --> ${b}: ${message}`, 'end'],
        condition
      ),
      lines(
        'diamond',
        'Decision',
        ({ people: [a, b] }) => [
          `${a} --> ${b}: ${message}`,
          `if [${good}]`,
          `${b} reply: ${reply}`,
          'else [Declined]',
          `${b} reply: Error`,
          'endif',
        ],
        good
      ),
      lines(
        'split',
        'Parallel',
        ({ people: [a, b] }) => [
          'fork',
          `${a} --> ${b}: ${message}`,
          'and',
          `${a}: Something else`,
          'join',
        ],
        message
      ),
      oneLine('comment', note, ({ people: [a] }) => `note ${a}: ${note}`, note),
    ];
  },
  class() {
    const field = '+name: String';
    return [
      lines(
        'klass',
        'Class',
        (at) => [`class ${at.fresh('Class')} {`, `  ${field}`, '  +save()', '}'],
        field,
        atEnd
      ),
      element('circle', 'Interface', 'interface', 'New interface'),
      link('Subclass', 'class', 'Subclass', '<|--'),
      container('Package', 'package', 'New package'),
    ];
  },
  object() {
    const kind = 'Class';
    return [
      oneLine('box', 'Object', (at) => `object ${at.fresh('object')} : ${kind}`, kind, atEnd),
    ];
  },
  package: () => [
    element('group', 'Package', 'package', 'New package'),
    link('Import', 'package', 'New package', '-->', 'import'),
  ],
  component: () => [
    element('component', 'Component', 'component', 'New component'),
    element('circle', 'Interface', 'interface', 'New interface'),
    element('database', 'Database', 'database', 'Database'),
    link('Dependency', 'component', 'New component', 'uses'),
    container('Package', 'package', 'New package'),
  ],
  deployment: () => [
    element('box', 'Node', 'node', 'New node'),
    element('snippet', 'Artifact', 'artifact', 'New artifact'),
    link(arrowTo(), 'node', 'New node', '--', 'HTTPS'),
  ],
  usecase: () => [
    element('round', 'Use case', 'usecase', 'New use case'),
    element('person', 'Actor', 'actor', 'New actor'),
    container('System', 'system', 'New system'),
  ],
  state() {
    const name = 'New state';
    return [
      lines(
        'state',
        'State',
        (at) => {
          const id = at.fresh('state');
          return [`state ${id} as ${name}`, `${at.element || 'start'} --> ${id} : event`];
        },
        name,
        atEnd
      ),
      oneLine(
        'circle',
        'End',
        (at) => `${at.element || at.fresh('state')} --> stop`,
        'stop',
        atEnd
      ),
      oneLine('diamond', 'Choice', (at) => `choice ${at.fresh('choice')}`, 'choice', atEnd),
    ];
  },
  requirement() {
    const name = 'New requirement';
    return [
      lines(
        'box',
        'Requirement',
        (at) => [`requirement ${at.fresh('requirement')} as ${name} {`, '  id: 1', '}'],
        name,
        atEnd
      ),
      element('component', 'Element', 'element', 'New element'),
      link('Satisfies', 'requirement', name, '-->', 'satisfies'),
    ];
  },
  dataflow: () => [
    element('round', 'Process', 'process', newName()),
    element('database', 'Store', 'store', newName()),
    element('person', 'Outside party', 'external', newName()),
    link('Flow', 'process', newName(), '-->', 'data'),
  ],
  c4: () => [
    element('person', 'Person', 'person', 'New person'),
    element('box', 'Container', 'container', newName()),
    element('database', 'Database', 'database', newName()),
    link(arrowTo(), 'container', newName(), '-->', 'calls'),
    container('Boundary', 'boundary', newName()),
  ],
  architecture: () => [
    oneLine(
      'box',
      'Service',
      (at) => `service ${at.fresh('service')} as ${newName()} [server]`,
      newName(),
      atEnd
    ),
    link(arrowTo(), 'service', newName()),
    container('Group', 'group', newName()),
  ],
  agentflow: () => [
    element('component', 'Agent', 'agent', newName()),
    element('box', 'Task', 'task', newName()),
    element('props', 'Tool', 'tool', newName()),
    element('diamond', 'Decision', 'decision', 'Question?'),
    link('Next step', 'task', newName()),
  ],
  archimate: () => [
    element('round', 'Process', 'business process', newName()),
    element('component', 'Application', 'application component', newName()),
    element('box', 'Node', 'technology node', newName()),
    link('Serves', 'application service', newName(), 'serves'),
  ],
  network: () => [
    lines(
      'group',
      'Network',
      (at) => [
        `network ${at.fresh('network')} as ${newName()} [10.0.1.0/24] {`,
        `  ${at.fresh('pc')} [10.0.1.2]`,
        '}',
      ],
      newName(),
      atEnd
    ),
    element('arrow', 'Internet', 'internet', 'Internet'),
  ],
  block: () => [
    element('box', 'Block', 'block', newName()),
    element('database', 'Database', 'database', newName()),
    element('diamond', 'Decision', 'diamond', 'Question?'),
    oneLine('grid', 'Empty cell', 'space', 'space', atEnd),
    link('Linked block', 'block', newName()),
  ],
  er() {
    const table = 'TABLE';
    return [
      lines(
        'er',
        'Table',
        (at) => [`${at.fresh(table)} {`, '  int id PK', '  string name', '}'],
        'int id PK',
        atEnd
      ),
      lines(
        'arrow',
        'Relationship',
        (at) => [`${at.element || at.fresh('PARENT')} ||--o{ ${at.fresh(table)} : has`],
        'has',
        atEnd
      ),
    ];
  },
  wbs() {
    const part = 'New part';
    return [
      ...levels('Child part', 'Sibling part', part),
      oneLine('props', 'Part with details', `${part} | Owner: Ann | Due: 20 March`, part),
      oneLine('code', 'Numbers', 'autonumber', 'autonumber', {
        place: 'head',
        unique: /^\s*autonumber\b/i,
      }),
      ...shapes(part),
    ];
  },
  orgchart() {
    const name = newName();
    const line = `${name} | Position`;
    return [
      oneLine('indent', 'Report', line, name, { deeper: true }),
      oneLine('person', 'Colleague', line, name),
      ...shapes(name),
    ];
  },
  mindmap: () => [...levels('Child idea', 'Sibling idea', 'New idea'), ...shapes('New idea')],
  treeview: () => levels('Entry below', 'Entry beside', newName()),
  fishbone: () => levels('Cause below', 'Cause beside', 'New cause'),
  faulttree: () => pieces.fishbone(),
  decisiontree() {
    const option = 'New option';
    // The chances beside it add up to 100% already.
    const line = (beside) => (/\(\d[\d.]*%?\)/.test(beside) ? `${option} (0%)` : option);
    return [
      oneLine('indent', 'Branch below', (at) => line(at.child), option, {
        deeper: true,
      }),
      oneLine('split', 'Branch beside', (at) => line(at.line), option),
    ];
  },
  storymap: () => levels('Card below', 'Card beside', 'New card'),
  kanban: () => levels('Card', 'Same level', 'New card'),
  treemap() {
    const name = 'New part';
    return [oneLine('snippet', 'Part', `${name} : 10`, name)];
  },
  table: () => [row()],
  heatmap: () => [row('1')],
  swot: () => [point('strengths')],
  businesscanvas: () => [point('value')],
  cynefin: () => [point('complex')],
  venn: () => [
    point('A'),
    oneLine('circle', 'Set', (at) => `${at.fresh('S')} as ${newName()}`, newName(), atEnd),
  ],
  valuestream() {
    const step = 'New step';
    const detail = '2 people';
    return [
      oneLine('box', 'Step', `step ${step} : 5m`, step),
      oneLine('gantt', 'Waiting', 'wait 1h', '1h'),
      oneLine('props', 'Detail', `- ${detail}`, detail, {
        under: /^\s*step\s/i,
        opener: `step ${step} : 5m`,
      }),
    ];
  },
  packet: () => [oneLine('snippet', 'Field', `+8 : ${newName()}`, newName(), atEnd)],
  eventmodel: () =>
    [
      ['box', 'Screen', 'screen'],
      ['arrow', 'Command', 'command'],
      ['props', 'Event', 'event'],
      ['database', 'View', 'view'],
    ].map(([icon, label, kind]) => oneLine(icon, label, `${kind} ${newName()}`, newName())),
  gantt() {
    const task = 'New task';
    const note = 'Text of the note';
    return [
      section(),
      lines(
        'gantt',
        'Task',
        ({ isFirst }) => [
          ...(isFirst ? [`start ${new Date().toISOString().slice(0, 10)}`] : []),
          `: ${task} [3d]`,
        ],
        task
      ),
      lines(
        'split',
        'Parallel',
        ({ isFirst }) => [
          ...(isFirst ? [`start ${new Date().toISOString().slice(0, 10)}`] : []),
          'fork',
          `: ${task} [3d]`,
          'and',
          `: ${task} 2 [2d]`,
          'join',
        ],
        task
      ),
      lines(
        'grid',
        'Calendar and table',
        () => ['calendar day', 'columns task, start, end, who', 'arrows'],
        'day',
        { place: 'head', unique: /^\s*(?:calendar|columns)\b/i }
      ),
      lines(
        'dayoff',
        'Days off',
        () => ['exclude weekends', `exclude ${new Date().toISOString().slice(0, 10)} : Holiday`],
        'Holiday',
        { place: 'head', unique: /^\s*exclude\b/i }
      ),
      lines('today', 'Today', () => ['today'], 'today', {
        place: 'head',
        unique: /^\s*today\b/i,
      }),
      lines(
        'text',
        'Note',
        // A note needs a task to stand below.
        ({ isFirst }) => [
          ...(isFirst ? [`start ${new Date().toISOString().slice(0, 10)}`, `: ${task} [3d]`] : []),
          `note: ${note}`,
        ],
        note
      ),
    ];
  },
  timeline() {
    const event = 'New event';
    return [section(), oneLine('gantt', 'Period', `2027 : ${event}`, event)];
  },
  journey() {
    const step = 'New step';
    return [section(), oneLine('box', 'Step', `: ${step} [3]`, step)];
  },
  pert() {
    const task = 'New task';
    return [
      oneLine('gantt', 'Task', `: ${task} [3]`, task, atEnd),
      lines(
        'split',
        'Parallel',
        () => ['fork', `: ${task} [3]`, 'and', `: ${task} 2 [2]`, 'join'],
        task,
        atEnd
      ),
    ];
  },
  gitgraph() {
    const text = 'New change';
    return [
      oneLine('circle', 'Commit', `commit ${text}`, text),
      oneLine('split', 'Branch', (at) => `branch ${at.fresh('feature')}`, 'feature', atEnd),
    ];
  },
  quadrantchart: () => [oneLine('circle', 'Point', `New point : (0.5, 0.5)`, 'New point', atEnd)],
  sankey: () => [oneLine('arrow', 'Flow', `From --> To : 10`, 'From', atEnd)],
  funnelchart: () => [amount('New stage')],
  waterfallchart: () => [
    amount('New amount'),
    oneLine('props', 'Total', `total Total`, 'Total', atEnd),
  ],
  wardley: () => [
    oneLine(
      'circle',
      'Part',
      (at) => `component ${at.fresh('part')} as ${newName()} : (0.5, 0.5)`,
      newName(),
      atEnd
    ),
  ],
  timing: () => [oneLine('gantt', 'Time', '@+50', '50', atEnd)],
  ebnf: () => [
    oneLine('code', 'Rule', (at) => `${at.fresh('rule')} = "a" | "b"`, '"a" | "b"', atEnd),
  ],
  wireframe() {
    const text = 'New text';
    return [
      ['text', 'Text', 'text'],
      ['box', 'Input', 'input'],
      ['round', 'Button', 'button'],
      ['props', 'Check box', 'check'],
    ].map(([icon, label, kind]) => oneLine(icon, label, `${kind} ${text}`, text, { inside: true }));
  },
  chart() {
    const series = 'New series';
    return [
      oneLine(
        'bar',
        'Series',
        ({ values, columns }) => {
          const last = /^((?:\w+\s+){0,2})"[^"]*"\s*:\s*([^#]*)/.exec(values);
          const kind = last?.[1] ?? '';
          // Points are written like the ones the chart has; other values are one for each column.
          const point = /\([^)]*\)/.exec(last?.[2] ?? '')?.[0];
          const count = last ? last[2].split(',').length : columns.length;
          const row = Array.from({ length: count }, (_, index) => 10 + index * 5).join(', ');
          return `${kind}"${series}": ${point ?? row}`;
        },
        series,
        { place: 'end' }
      ),
    ];
  },
};
pieces.bpmn = (keyword) => pieces.activity(keyword);

/* A row with as many cells as the row at the caret. */
function row(cell = 'New cell') {
  return oneLine(
    'grid',
    'Row',
    ({ cells }) => `| ${['New row', ...Array(Math.max(1, cells - 1)).fill(cell)].join(' | ')} |`,
    'New row',
    { under: /^\s*\|/ }
  );
}

const headOnly = /^(?:json|yaml|regex)$/;

/** What can stand around any diagram: title, header, footer, caption and legend. */
export function framePiecesFor(keyword) {
  if (!keyword) return [];
  const part = (icon, kind, label, text) => ({
    ...oneLine(icon, label, `${kind} ${text}`, text),
    place: 'head',
    unique: new RegExp(`^\\s*${kind}\\b`),
  });
  const note = 'In progress';
  return [
    part('text', 'title', 'Title', 'New title'),
    part('up', 'header', 'Header', 'Draft 1'),
    part('down', 'footer', 'Footer', 'Internal'),
    part('comment', 'caption', 'Caption', 'Figure 1'),
    ...(headOnly.test(keyword)
      ? []
      : [
          {
            icon: 'fill',
            label: 'Legend',
            place: 'end',
            frame: true,
            unique: /^\s*legend\b/,
            add: () => ({
              lines: ['legend right', `  #fde68a ${note}`, 'end legend'],
              pick: note,
            }),
          },
        ]),
  ];
}

export const piecesFor = (keyword) => pieces[keyword]?.(keyword) ?? [];

/* A decision and a branch written on one line take no step right behind them. */
function afterBranch(lines, index) {
  if (!/^[^:]*\s(?:if|gateway|decision)\s*:|^\s*(?:yes|no|else)\b.*:/i.test(lines[index]))
    return index;
  // A gateway has one line for each answer and ends with the second.
  const asked = lines
    .slice(0, index + 1)
    .findLast((line) => /\s(?:if|gateway|decision)\s*:/i.test(line));
  if (/\sgateway\s*:/i.test(asked ?? ''))
    return lines.findIndex((line, at) => at >= index && /^\s*(?:no|else)\b/i.test(line));
  let depth = /^\s*(?:yes|no|else)\b/i.test(lines[index]) ? 1 : 0;
  for (let at = index; at < lines.length; at += 1) {
    if (/^[^:]*\s(?:if|gateway|decision)\s*:/i.test(lines[at])) depth += 1;
    else if (/^\s*endif\b/i.test(lines[at]) && --depth === 0) return at;
  }
  return index;
}

/* A box holds participants only, so anything else goes behind it. */
function afterBox(lines, index) {
  const open = lines.slice(0, index + 1).findLastIndex((line) => /^\s*box\b/i.test(line));
  if (open < 0) return index;
  const close = lines.findIndex((line, at) => at > open && /^\s*end\s*$/i.test(line));
  return Math.max(index, close);
}

const frameLine = /^\s*(?:title|header|footer|caption|mainframe)\s+[^\s"&()*+,./:;<=>@[\]{|}~-]/;
const frameStart = /^\s*(header|footer|caption|legend)(?:\s+(?:left|center|right|top|bottom))*\s*$/;

/* The last line of the content, above the footer and the legend that close the code. */
function lastContent(lines, head) {
  let last = lines.length - 1;
  while (last > head) {
    const kind = /^\s*end\s*(header|footer|caption|legend)\s*$/i.exec(lines[last])?.[1];
    if (kind) {
      const open = lines
        .slice(0, last)
        .findLastIndex((line) => frameStart.exec(line)?.[1] === kind.toLowerCase());
      if (open <= head) break;
      last = open - 1;
    } else if (!lines[last].trim() || frameLine.test(lines[last])) last -= 1;
    else break;
  }
  return Math.max(last, head);
}

/* Types whose levels are their indentation. Those with one root take nothing beside it. */
const oneRoot = /^(?:mindmap|orgchart|wbs|fishbone|faulttree|decisiontree)$/;
const depthOf = (line) => /^\s*/.exec(line)[0].length;

/* Where a new line goes, so that every line keeps the parent it has. */
function placeInOutline(lines, head, index, deeper, keyword) {
  const isItem = (line, at) =>
    at > head &&
    line.trim() &&
    !/^\s*(?:\/\/|@|(?:unit|releases|autonumber|legend|shape)\b)/i.test(line) &&
    !frameLine.test(line);
  const root = lines.findIndex(isItem);
  if (root < 0) return { index, deeper: false, depth: 0 };
  if (oneRoot.test(keyword) && index <= root) return { index: root, deeper: true, depth: 0 };
  if (index < root) return { index: root - 1, deeper: false, depth: 0 };
  let below = deeper;
  // An arrow between two items stands below them all.
  while (index > root && !isItem(lines[index], index)) index -= 1;
  const depth = depthOf(lines[index]);
  // Cards have no cards below them.
  const steps = { storymap: 4, kanban: 2 }[keyword];
  if (depth >= depthOf(lines[root]) + steps) below = false;
  if (!below) {
    // Beside a line means behind all that belongs to it.
    while (lines[index + 1]?.trim() && depthOf(lines[index + 1]) > depth) index += 1;
    return { index, deeper: false, depth };
  }
  return { index, deeper: true, depth };
}

/* `API provides Orders` and `A --> B` begin with the element that the line is about. */
const linked =
  /^\s*(\S+)\s+(?:"[^"]*"\s+)?(?:\S*(?:--|-\.-|\.\.)\S*|provides|requires|uses|realizes|serves|assigned|accesses|influences|triggers|flows|composes|aggregates|specializes|associates)\s/;
const kindOf =
  /^\s*(?:external\s+)?(?:(?:business|application|technology|motivation|strategy|physical|implementation)\s+)?(?:class|abstract|interface|enum|object|package|component|database|node|device|environment|artifact|actor|usecase|system|state|choice|fork|join|requirement|functional|performance|physical|constraint|element|external|process|store|person|container|queue|service|junction|agent|task|tool|input|decision|document|action|block|round|circle|diamond|entity|role|function|event|goal|driver)\s+([\p{L}_][\p{L}\p{N}_-]*)/u;

/* The id of the element on a line, or an empty string. */
function elementOn(line, keyword) {
  if (/^\s*(?:\/\/|\}|note\s|title\s)/.test(line)) return '';
  const from = linked.exec(line)?.[1] ?? kindOf.exec(line)?.[1];
  if (from) return keyword === 'state' && /^(?:start|stop)$/i.test(from) ? '' : from;
  if (keyword === 'er') return /^([\p{L}_][\p{L}\p{N}_]*)(?:\s+as\s|\s*\{)/u.exec(line)?.[1] ?? '';
  return '';
}

/* `A --> B: words` of a sequence, and the dates of a plan. */
const message = /^\s*([^\s:,"]+)\s*(?:-->|-\.->)\s*([^\s:,"]+)(?:\s+\w+)?\s*:/;
/* Settings of a Gantt chart that other types do not have. */
const ganttSetting =
  /^\s*(?:include|today|zoom|show|line|week (?:numbers|begins)|day names)\b|^[^:]*\soff\s*:/i;
const startOf = /^\s*start\s+\d/im;
const fromOf = /[[,]\s*from\s+\d/i;

export function pieceEdit(code, caret, piece) {
  const keyword = diagramKeyword(code);
  const lines = code.replace(/\n+$/, '').split('\n');
  const head = code.slice(0, diagramStart(code)).split('\n').length - 1;
  const caretLine = Math.min(code.slice(0, caret).split('\n').length - 1, lines.length - 1);
  let index = caretLine;
  const laneNames = lines.map((line) => /^\s*lane\s+([^\s#]+)/i.exec(line)?.[1]).filter(Boolean);
  const isStep = (line) =>
    /^\s*(start\b|yes\b|no\b|else\b|endif\b)/i.test(line) ||
    (/:/.test(line) && !/^\s*(title|lane)\b/i.test(line));

  const present = piece.unique ? lines.findIndex((line) => piece.unique.test(line)) : -1;
  if (present >= 0) {
    // There is one already, so it is shown instead of written twice.
    const from = lines.slice(0, present).join('\n').length + (present ? 1 : 0);
    const selEnd = from + lines[present].length;
    return { start: from, end: from, text: '', selStart: from, selEnd };
  }

  if (piece.place === 'end') index = lines.length - 1;
  else if (piece.place === 'head') {
    // Behind the lines that are there already, so that they stay in the order they came.
    index = head;
    while (index < lines.length - 1 && frameLine.test(lines[index + 1])) index += 1;
  } else if (piece.place === 'lanes')
    index = Math.max(
      head,
      lines.findLastIndex((line) => /^\s*lane\b/i.test(line))
    );
  else if (piece.place === 'steps') {
    if (!isStep(lines[index]) || index <= head) {
      const stop = lines.findLastIndex((line) => /^\s*(stop|end)\b/i.test(line));
      index = stop > head ? stop - 1 : lines.length - 1;
    }
    index = afterBranch(lines, index);
  } else index = Math.max(index, head);
  // Content goes above a footer or a legend at the end, which closes the code.
  const isContent = !piece.frame && piece.place !== 'head';
  if (isContent) index = Math.min(index, lastContent(lines, head));
  if (keyword === 'sequence') {
    index = afterBox(lines, index);
  }
  if (/^(?:gantt|timeline|journey|eventmodel|valuestream|wireframe)$/.test(keyword) && isContent) {
    // The lines at the top are settings, so the first item stands behind them.
    const isSetting = (line) =>
      frameLine.test(line) ||
      (keyword === 'gantt' && ganttSetting.test(line)) ||
      /^\s*(?:start|exclude|calendar|dates|arrows|columns|mark|supplier|customer|unit)\b/i.test(
        line
      );
    const last = lines.findLastIndex(isSetting);
    const first = lines.findIndex((line, at) => at > head && line.trim() && !isSetting(line));
    if (index < first) index = first - 1;
    else if (first < 0) index = Math.max(last, head);
  }
  if (keyword === 'gantt' && isContent) {
    // Without a start for the whole plan, a task needs one with a date before it.
    const task = startOf.test(code) ? -1 : lines.findIndex((line) => fromOf.test(line));
    if (index < task) index = lastContent(lines, head);
  }
  let { deeper } = piece;
  const current = lines[index];
  let depth;
  if (keepsFrameAtEdge(keyword) && isContent) {
    ({ index, deeper, depth } = placeInOutline(lines, head, index, deeper, keyword));
  }
  if (piece.under) {
    // The piece belongs to a line above it that opens a list.
    const opens = (line, at) => at > head && piece.under.test(line) && !frameLine.test(line);
    const above = lines.findLastIndex((line, at) => at <= index && opens(line, at));
    const isListed = above >= 0 && /^\s*-\s/.test(lines[index]);
    index = isListed ? index : above >= 0 ? above : Math.max(index, lines.findIndex(opens));
    // A row of dashes below the head of a table belongs to the head.
    if (/^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(lines[index + 1] ?? '')) index += 1;
  } else if (keyword === 'valuestream' && isContent) {
    while (/^\s*-\s/.test(lines[index + 1] ?? '')) index += 1;
  } else if (piece.inside && /\{\s*$/.test(lines[index])) deeper = true;

  const used = new Set(code.match(/[\p{L}_][\p{L}\p{N}_]*/gu) ?? []);
  const people = [];
  // Someone created halfway takes no part before that.
  const made = lines.map((line) => /-->\s*(\S+?)\s+create\s*:/i.exec(line)?.[1]).filter(Boolean);
  for (const line of lines) {
    const named = /^\s*(?:participant|actor)\s+([^\s]+)/i.exec(line)?.[1];
    const pair = message.exec(line);
    for (const who of named ? [named] : pair ? [pair[1], pair[2]] : [])
      if (!people.includes(who) && !made.includes(who)) people.push(who);
  }
  const nearLane = lines
    .slice(0, index + 1)
    .map(
      (line) =>
        /^\s*(?:(?:yes|no|else|start)\s+)?([^\s:]+?)(?:\s+(?:if|gateway|decision))?\s*(?::|$)/i.exec(
          line
        )?.[1]
    )
    .findLast((name) => laneNames.includes(name));
  // The element at the caret, else the last one, is what a new element is linked to.
  const element =
    (caretLine > head && elementOn(lines[caretLine], keyword)) ||
    (lines
      .slice(head + 1)
      .map((line) => elementOn(line, keyword))
      .findLast(Boolean) ??
      '');
  const at = {
    element,
    isFirst: !startOf.test(code) && !fromOf.test(code),
    called: lines
      .slice(0, index + 1)
      .map((line) => message.exec(line))
      .findLast((found) => found && found[1] !== found[2])?.[2],
    line: current,
    child: depthOf(lines[index + 1] ?? '') > depthOf(lines[index]) ? lines[index + 1] : '',
    cells: lines[index].split('|').length - 2,
    lane: nearLane ?? laneNames[0] ?? '',
    people: [people[0] ?? 'A', people[1] ?? people[0] ?? 'B'],
    values:
      lines.findLast((line) => /^\s*(?![xy]\s)(?:\w+\s+){0,2}"[^"]*"\s*:/.test(line))?.trim() ?? '',
    columns: (/^\s*x\s*:(.*)$/im.exec(code)?.[1] ?? '').split(','),
    fresh: (prefix) => {
      let number = 1;
      while (used.has(`${prefix}${number}`)) number += 1;
      used.add(`${prefix}${number}`);
      return `${prefix}${number}`;
    },
  };
  const added = piece.add(at);
  if (piece.opener && !lines.some((line, i) => i > head && piece.under.test(line)))
    added.lines.unshift(piece.opener);
  const step = ' '.repeat(indentUnit(code));
  // Pieces at the end or below the first line stand at the edge, others beside the caret's line.
  const isAtEdge = !isContent || piece.place === 'end' || index <= head;
  let indent = isAtEdge && depth === undefined ? '' : ' '.repeat(depth ?? depthOf(lines[index]));
  if (deeper) indent += step;
  const inStep = (line) => line.replace(/^(?: {2})+/, (gap) => step.repeat(gap.length / 2));
  const text = `\n${added.lines.map((line) => indent + inStep(line)).join('\n')}`;
  const start = lines.slice(0, index + 1).join('\n').length;
  const pick = text.indexOf(added.pick);
  return {
    start,
    end: start,
    text,
    selStart: start + pick,
    selEnd: start + pick + added.pick.length,
  };
}
