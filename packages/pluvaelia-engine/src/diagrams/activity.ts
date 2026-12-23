import { defineDiagram } from '../core/diagram.js';
import { dictionary } from '../core/dictionary.js';
import { drawFlow } from '../render/flow.js';
import type { Vocabulary } from './flowLanguage.js';
import { explainStep, flowRules, FlowReader } from './flowLanguage.js';

export const activityWords: Vocabulary = {
  step: 'rounded',
  kinds: dictionary({
    rounded: { kind: 'rounded' },
    square: { kind: 'square' },
    pill: { kind: 'pill' },
    object: { kind: 'square' },
    send: { kind: 'send' },
    receive: { kind: 'receive' },
    document: { kind: 'document' },
    database: { kind: 'database' },
    input: { kind: 'input' },
    subprocess: { kind: 'subprocess' },
    circle: { kind: 'circle' },
    hexagon: { kind: 'hexagon' },
    note: { kind: 'note' },
  }),
  start: { kind: 'initial', icons: { dot: 'dot', ring: 'ring', play: 'play' } },
  stop: {
    kind: 'final',
    icons: { target: 'target', ring: 'ring', square: 'square', check: 'check' },
  },
  decision: { kind: 'decision' },
  merge: { kind: 'merge' },
  fork: { kind: 'bar' },
  pools: false,
};

defineDiagram<FlowReader>({
  id: 'activity',
  keywords: ['activity'],
  begin: (options, problems, line) => new FlowReader(activityWords, options, problems, line),
  rules: flowRules,
  explain: explainStep,
  draw: (reader, frame, theme) => drawFlow(reader.finish(), frame, theme),
});
