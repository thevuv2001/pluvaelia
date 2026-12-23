import {
  canColorLines,
  diagramKeyword,
  diagramStart,
  isMember,
  lineColorAt,
} from './editor-color.js';

/*
 * What the tools can do at the caret. Words of a diagram can hold marks, colors and line breaks.
 * Ids, amounts, dates and settings cannot, so the tools stay off there.
 */

/* What closes a line behind its words: a color, names, a jump or a brace. */
const end = String.raw`(?:\s+(?:#\w+|@[^\s\]]+|>>\S+))*\s*\{?\s*$`;
const frame = new RegExp(String.raw`^\s*(?:title|header|footer|caption)\s+(.+?)${end}`, 'dg');
const label = new RegExp(
  String.raw`\sas\s+"?([^"[\]<>{}#:|]*[^"[\]<>{}#:|\s])"?(?=\s*(?:[[,:#{]|<<|\sspan\s|$))`,
  'dg'
);
const words = new RegExp(String.raw`^[^:]*?:\s+(.+?)${end}`, 'dg');
const point = new RegExp(String.raw`^\s*-\s+(.+?)${end}`, 'dg');
const wholeLine = new RegExp(
  String.raw`^\s*(?!(?:title|header|footer|caption|mainframe|section|top|bottom|total|note|mark|axis|stages)\b)([^|:#@[(]*[^|:#@[(\s])`,
  'dg'
);
const detail = /\|\s*([^|#@]*[^|#@\s])/dg;
const behindWord = (names) =>
  new RegExp(String.raw`^\s*(?:${names})\s+([^|:#@[(]*[^|:#@[(\s])`, 'dg');

/* `who: words [details]`, as in a plan. */
const work = /^(?!\s*(?:note|mark|section)\b)[^:]*:\s*([^[#@]*[^[#@\s])/dg;

const outline = [wholeLine, detail];
/* A line may name the shape of its box: `pill: words`. */
const boxed = [
  /^\s*(?!(?:shape|autonumber|title|header|footer|caption|mainframe)\b)(?:(?:rounded|square|pill|circle|hexagon|document|database|subprocess)\s*:\s*)?([^|:#@[(]*[^|:#@[(\s])/dg,
  detail,
];
const named = [label, words];
const listed = [label, point];

/* Where words stand in each type of diagram. The first place that holds the caret counts. */
const places = {
  activity: [
    label,
    behindWord('group|case'),
    new RegExp(String.raw`^(?!\s*(?:lane|pool)\b)[^:]*:\s*(.+?)${end}`, 'dg'),
  ],
  class: named,
  object: [words],
  package: named,
  component: named,
  deployment: named,
  usecase: named,
  state: named,
  requirement: named,
  dataflow: named,
  c4: named,
  architecture: named,
  agentflow: named,
  archimate: named,
  network: named,
  block: named,
  er: [label, words, /"([^"]*)"/dg],
  orgchart: boxed,
  wbs: boxed,
  mindmap: boxed,
  treeview: [wholeLine, words],
  fishbone: outline,
  faulttree: outline,
  decisiontree: outline,
  storymap: outline,
  kanban: [work, /^\s*([^:[#@]*[^:[#@\s])(?=\s*(?:[[#@]|$))/dg],
  treemap: [wholeLine],
  table: [detail, words],
  heatmap: [/\|\s*(?!\s|[\d.,%-]+\s*(?:\||$))([^|#@]*[^|#@\s])/dg],
  swot: listed,
  businesscanvas: listed,
  cynefin: [...listed, words],
  venn: listed,
  valuestream: [
    behindWord('step|wait|supplier|customer'),
    /^\s*(?:supplier|customer)\s[^:]*:\s*(.*\S)/dg,
    point,
  ],
  packet: [words],
  eventmodel: [behindWord('screen|processor|command|view|event'), words, detail],
  sequence: [
    label,
    behindWord('section|box'),
    /^\s*(?:if|else|case|loop|break|critical|group)\s*\[\s*([^\]]*[^\]\s])/dg,
    new RegExp(String.raw`^[^:]*:\s*(.+?)${end}`, 'dg'),
  ],
  timing: [label, /\sis\s+(?![\d.-]+\s*(?:[:#]|$))([^:#]*[^:#\s])/dg, words],
  gantt: [work, behindWord('section'), new RegExp(String.raw`^\s*note\s*:\s*(.+?)${end}`, 'dg')],
  timeline: [wholeLine, behindWord('section'), /:\s*([^:#]*[^:#\s])/dg],
  journey: [behindWord('section'), work],
  pert: [work],
  gitgraph: [behindWord('commit')],
  quadrantchart: [
    label,
    /^\s*[xy]\s+(.*?\S)\s*-->/dg,
    /^\s*[xy]\s.*-->\s*(.*\S)/dg,
    /^\s*([^:(]*[^:(\s])\s*:/dg,
  ],
  sankey: [],
  funnelchart: [wholeLine],
  waterfallchart: [wholeLine, behindWord('total')],
  wardley: [label],
  wireframe: [behindWord('heading|text|link|button|check|radio|switch|group')],
  chart: [/"([^"]*)"/dg],
  ebnf: [],
  regex: [],
  json: [],
  yaml: [],
};
places.bpmn = places.activity;

/* Lines that are settings, whatever the diagram. */
const setting =
  /^\s*(?:\/\/|!theme\b|(?:unit|releases|columns|exclude|calendar|dates|arrows|autonumber|numbers|accTitle|accDescr|highlight|stages|bits|legend|end)\b)/;

const placesOn = (line, keyword) =>
  [frame, ...(places[keyword] ?? [])].flatMap((pattern) =>
    [...line.matchAll(pattern)].map(({ indices }) => ({ from: indices[1][0], to: indices[1][1] }))
  );

/* A mark around half of another one, or inside a tag, would break both. */
const balanced = (text) => {
  const open = [];
  for (const [, close, name] of text.matchAll(/<(\/?)([a-z]+)\b[^>]*>/gi)) {
    if (name.toLowerCase() === 'br') continue;
    if (!close) open.push(name);
    else if (open.pop() !== name) return false;
  }
  return !open.length;
};

/** Whether the selection stands in one piece of text that can be formatted. */
function isInWords(code, start, stop) {
  const first = diagramStart(code);
  if (start < first) return false;
  const keyword = diagramKeyword(code);
  const from = code.lastIndexOf('\n', start - 1) + 1;
  const close = code.indexOf('\n', start);
  // The color in a tag is no color of the line.
  const line = code.slice(from, close < 0 ? code.length : close);
  const plain = line.replace(/<[^<>]*>/g, (tag) => '~'.repeat(tag.length));
  if (from <= first || stop > from + line.length || setting.test(line)) return false;
  if (isMember(code.slice(first, from), keyword)) return false;
  const here = [start - from, stop - from];
  const place = placesOn(plain, keyword).find((item) => here[0] >= item.from && here[1] <= item.to);
  if (!place) return false;
  const inTag = here.some((at) => /<\/?[a-z][^<>]*$/i.test(line.slice(place.from, at)));
  return !inTag && balanced(line.slice(...here));
}

/** For each tool: 'yes', 'move' when it works elsewhere in this diagram, or 'never'. */
export function abilitiesAt(code, start, stop) {
  const keyword = diagramKeyword(code);
  const words = isInWords(code, start, stop) ? 'yes' : keyword in places ? 'move' : 'never';
  const line = lineColorAt(code, start);
  return {
    marks: words,
    textColor: words,
    lineBreak: words,
    emoji: words,
    fill: line ? 'yes' : canColorLines(keyword) ? 'move' : 'never',
    color: line?.value ?? '',
  };
}
