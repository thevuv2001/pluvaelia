/*
 * Every type of diagram is written the same way, so a color always stands at the end of a line.
 * Only a brace that opens the item, and the names of a step such as `@name` or `>>@name`, come
 * behind it.
 */

function stripDiagramPreamble(code) {
  return code
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
    .replace(/^(?:\s|\/\/[^\n]*(?:\n|$)|!theme\s+[A-Za-z0-9-]+\s*(?:\n|$))*/i, '');
}

/** The type of a diagram: its first word in small letters. */
export function diagramKeyword(code) {
  return /^\s*([A-Za-z][\w-]*)/.exec(stripDiagramPreamble(code))?.[1].toLowerCase() ?? '';
}

/** Where the diagram itself starts, after the front matter, the theme and the comments. */
export const diagramStart = (code) => code.length - stripDiagramPreamble(code).length;

const arrow = /\s(?:<?\||[<*ox+])?(?:--|-\.-|\.\.)(?:\|>|[>*ox+])?\s/;
const isItem = (pattern) => (line) => pattern.test(line);
/* `API provides Orders` links two elements by a word. */
const verb =
  /^\s*\S+\s+(?:provides|requires|uses|composes|aggregates|assigned|realizes|serves|accesses|influences|triggers|flows|specializes|associates)\s+\S+/;
const isElement = (line) => !arrow.test(line) && !verb.test(line);
const isAny = () => true;
const isValue = isItem(/:\s*\S/);
const isField = isItem(/^\s*[a-z]/i);
const isStep = isItem(/^\s*(?!@|case\s)(?:(?:lane|pool|start|stop|flowfinal)\b|[^:]*:\s*\S)/i);
const isOutline = isItem(/^\s*[^@|\s]/);

/* Which lines of each type are items with a color of their own. */
const items = {
  activity: isStep,
  bpmn: isStep,
  chart: isValue,
  er: isAny,
  class: isElement,
  object: isElement,
  package: isElement,
  component: isElement,
  deployment: isElement,
  usecase: isElement,
  state: (line) => isElement(line) && !/\s\/\s|^\s*and\s*$/.test(line),
  requirement: isElement,
  dataflow: isElement,
  c4: isElement,
  architecture: isItem(/^\s*(?:group|service)\s/i),
  agentflow: isElement,
  archimate: isElement,
  network: isElement,
  block: isElement,
  orgchart: isOutline,
  wbs: isOutline,
  mindmap: isOutline,
  treeview: isOutline,
  fishbone: isOutline,
  faulttree: isOutline,
  decisiontree: isOutline,
  storymap: isOutline,
  kanban: isOutline,
  treemap: isOutline,
  table: isItem(/^\s*mark\s/i),
  swot: isField,
  businesscanvas: isField,
  cynefin: (line) => isField(line) && !arrow.test(line),
  valuestream: isItem(/^\s*(?:step|wait)\s/i),
  packet: isValue,
  eventmodel: isField,
  sequence: isItem(
    /^\s*(?:(?:actor|participant|database|queue|boundary|control|entity)\s|box\b|note\b)/i
  ),
  timing: isItem(
    /^\s*(?:(?:robust|concise|binary|clock|analog|highlight)\s|\S+\s+is\s+(?!(?:low|high|-|[\d.]+)\s*$))/i
  ),
  gantt: isItem(
    /^\s*(?:section\s|mark\s|line\s|today\b|(?!note\s*:)(?![^:]*\soff\s*:)[^:]*:\s*\S)/i
  ),
  timeline: isItem(/^\s*(?:section\s|[^:\s][^:]*:)/i),
  journey: isItem(/^\s*(?:section\s|[^:]*:)/i),
  pert: isValue,
  gitgraph: isItem(/^\s*(?:commit|branch|merge|cherry-pick|revert)\b/i),
  quadrantchart: isItem(/^\s*(?:(?:top|bottom)-(?:left|right)\s|.*:\s*\()/i),
  sankey: isAny,
  funnelchart: isValue,
  waterfallchart: isItem(/:\s*\S|^\s*total\s/i),
  venn: isItem(/^\s*[^-\s&]+(?:\s+as\s|\s*$|\s+#)/),
  wardley: isItem(/^\s*(?:component|pipeline|note)\s/i),
  json: isItem(/^\s*highlight\s/i),
  yaml: isItem(/^\s*highlight\s/i),
  wireframe: isItem(
    /^\s*(?:heading|text|link|button|input|password|area|select|search|radio|switch|slider|progress|image|group)\s/i
  ),
};

/* Lines that say something about the whole diagram, whatever its type. */
const setting =
  /^\s*(?:\/\/|[}|](?!\S*\w)|---|(?:title|header|footer|caption|legend|mainframe|end|unit|columns|releases|autonumber|numbers|exclude|calendar|dates|arrows|stages|bits|space|times|labels|axis|show|grid|shape|flow|[xy])\b(?!\s+as\s))/;
/* What stands between these braces are the members of one item. */
const hasMembers =
  /^\s*(?:class|abstract|interface|enum|object|requirement|functional|performance|physical|constraint|element)\s/i;

/** Whether the line stands inside an item that lists its members. */
export function isMember(before, keyword) {
  const open = [];
  for (const line of before.split('\n')) {
    if (/^\s*\}/.test(line)) open.pop();
    else if (/\{\s*$/.test(line)) open.push(line);
  }
  const owner = open.at(-1);
  if (owner === undefined) return false;
  if (keyword === 'er') return true;
  return (
    /^(?:class|object|package|requirement)$/.test(keyword) &&
    (hasMembers.test(owner) || (keyword === 'class' && !/^\s*package\s/i.test(owner)))
  );
}

const color = /\s(#\w+)(?=(?:\s+(?:@|>>)[^\s\]]+)*\s*(?:\{(?:[^{}]*\})?)?\s*$)/;
const behind = /((?:\s+(?:@|>>)[^\s\]]+)*)(\s*\{(?:[^{}]*\})?)?\s*$/;
/* A step has its names behind the color, and everything else has them in front of it. */
const namesLast = /^(?:activity|bpmn|gantt|pert)$/;

function write(line, hex, keyword) {
  const bare = line.replace(color, '').trimEnd();
  if (!hex) return bare;
  return bare.replace(behind, (_, names, brace = '') =>
    namesLast.test(keyword) ? ` ${hex}${names}${brace}` : `${names} ${hex}${brace}`
  );
}

export const canColorLines = (keyword) => keyword in items;

/** The colored item on the caret's line, such as a series of a chart, or null. */
export function lineColorAt(code, caret) {
  const keyword = diagramKeyword(code);
  const first = diagramStart(code);
  if (!canColorLines(keyword) || caret < first) return null;
  const start = code.lastIndexOf('\n', caret - 1) + 1;
  const stop = code.indexOf('\n', caret);
  const end = stop < 0 ? code.length : stop;
  const line = code.slice(start, end);
  if (start <= first || !line.trim() || setting.test(line) || !items[keyword](line)) return null;
  // The attributes of an entity have colors of their own.
  if (keyword !== 'er' && isMember(code.slice(first, start), keyword)) return null;
  return {
    value: color.exec(line)?.[1] ?? '',
    edit: (hex) => ({ start, end, text: write(line, hex, keyword) }),
  };
}
