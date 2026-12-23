import { defineDiagram } from '../core/diagram.js';
import { dictionary } from '../core/dictionary.js';
import { drawFlow } from '../render/flow.js';
import type { Vocabulary } from './flowLanguage.js';
import { explainStep, flowRules, FlowReader } from './flowLanguage.js';

const task = (icon?: string) => ({ kind: 'rounded', icon });
const event = (icon: string) => ({ kind: 'event', icon });

/** BPMN 2.0.2 with the language of the activity diagram: only the words for steps are its own. */
export const bpmnWords: Vocabulary = {
  step: 'rounded',
  kinds: dictionary({
    task: task(),
    user: task('user'),
    manual: task('manual'),
    service: task('service'),
    script: task('script'),
    rule: task('rule'),
    send: task('send'),
    receive: task('receive'),
    subprocess: { kind: 'rounded', icon: 'plus' },
    call: { kind: 'call' },
    message: event('message'),
    timer: event('timer'),
    signal: event('signal'),
    error: event('error'),
    data: { kind: 'data' },
    database: { kind: 'database' },
    note: { kind: 'annotation' },
  }),
  start: {
    kind: 'startEvent',
    icons: { plain: '', message: 'message', timer: 'timer', signal: 'signal' },
  },
  stop: {
    kind: 'endEvent',
    icons: {
      plain: '',
      message: 'messageThrown',
      error: 'error',
      signal: 'signalThrown',
      terminate: 'terminate',
    },
  },
  decision: { kind: 'gateway', icon: 'exclusive' },
  merge: { kind: 'gateway', icon: 'exclusive' },
  fork: { kind: 'gateway', icon: 'parallel' },
  pools: true,
};

defineDiagram<FlowReader>({
  id: 'bpmn',
  keywords: ['bpmn'],
  begin: (options, problems, line) => new FlowReader(bpmnWords, options, problems, line),
  rules: flowRules,
  explain: explainStep,
  draw: (reader, frame, theme) =>
    drawFlow(reader.finish(), frame, theme, { arrow: 'solid', brackets: false }),
});
