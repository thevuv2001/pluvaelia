/* One indent width for the Tab key, the ribbon, inserted pieces and "Tidy code". */
import { diagramKeyword } from './editor-color.js';

const defaultUnit = 2;

/** Spaces of one nesting level in this code, so pasted four-space code keeps its own step. */
export function indentUnit(code) {
  const counts = new Map();
  let last = 0;
  for (const line of code.split('\n')) {
    if (!line.trim()) continue;
    const width = /^ */.exec(line)[0].length;
    const step = width - last;
    if (step >= 2 && step <= 8) counts.set(step, (counts.get(step) ?? 0) + 1);
    last = width;
  }
  let unit = defaultUnit;
  let most = 0;
  for (const [step, count] of [...counts].sort((a, b) => a[0] - b[0])) {
    if (count > most) {
      unit = step;
      most = count;
    }
  }
  return unit;
}

/* What opens and closes a level. Every line below the name of a diagram starts at the edge. */
const braces = { open: /\{$/, close: /^\}/ };
const flat = { open: /(?!)/, close: /(?!)/ };
const withBraces =
  /^(?:class|object|package|component|deployment|usecase|state|requirement|dataflow|c4|architecture|agentflow|archimate|network|block|er)$/;
/* These hold their levels in the indentation, so a line of the frame must stand at the edge. */
const outlines =
  /^(?:mindmap|kanban|treemap|treeview|fishbone|orgchart|wbs|faulttree|decisiontree|storymap)$/;
/* These are kept as they were written. */
const written = /^(?:json|yaml|regex)$/;

export const keepsFrameAtEdge = (keyword) => outlines.test(keyword);

const framePart = /^(title|header|footer|caption|mainframe)\s+[^\s"&()*+,./:;<=>@[\]{|}~-]/;
const frameBlock = /^(header|footer|caption|legend)(\s+(left|center|right|top|bottom))*$/;

/* The levels of the lines that belong to the frame, by their place in `body`. */
function frameLines(keyword, body) {
  const found = new Map();
  const edge = keepsFrameAtEdge(keyword);
  for (let index = 0; index < body.length; index += 1) {
    const text = body[index].trim();
    if (edge && widthOf(body[index]) === 0 && framePart.test(text)) found.set(index, 0);
    const kind = frameBlock.exec(text)?.[1];
    if (!kind) continue;
    const end = new RegExp(`^end\\s*${kind}$`, 'i');
    const last = body.findIndex((line, at) => at > index && end.test(line.trim()));
    if (last < 0) continue;
    found.set(index, 0);
    for (index += 1; index < last; index += 1) found.set(index, 1);
    found.set(last, 0);
  }
  return found;
}

/* A type without a rule keeps the nesting it was written with. */
function ruleFor(keyword) {
  if (withBraces.test(keyword)) return braces;
  return /^(?:activity|bpmn|sequence|pert)$/.test(keyword) ? flat : null;
}

const widthOf = (line) => /^\s*/.exec(line)[0].replace(/\t/g, '    ').length;

/** The code with every level indented by the same two spaces. */
export function formatCode(code) {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  const keyword = diagramKeyword(code);
  /* trees drawn with line characters hold their levels in those characters */
  if (!keyword || written.test(keyword) || /^\s*[│├└┃┣┗]/m.test(code)) return code;
  const rule = ruleFor(keyword);
  const out = [];
  const pad = (level) => ' '.repeat(defaultUnit * level);
  let index = 0;

  /* settings above the diagram stay as they are */
  const copy = () => out.push(lines[index++].trimEnd());
  while (index < lines.length) {
    const text = lines[index].trim();
    if (text === '---') {
      copy();
      while (index < lines.length && lines[index].trim() !== '---') copy();
      if (index < lines.length) copy();
    } else if (!text || /^(\/\/|!theme\b)/i.test(text)) copy();
    else break;
  }
  out.push(lines[index++].trim());

  const body = lines.slice(index);
  const frame = frameLines(keyword, body);
  const parents = [];
  let level = 0;
  let quoted = false;
  for (const [at, line] of body.entries()) {
    const text = line.trim();
    if (frame.has(at)) {
      out.push(text && pad(frame.get(at)) + text);
      continue;
    }
    /* a text in quotes may run over several lines, and its spaces may be shown */
    const oddQuotes = (line.match(/"/g) ?? []).length % 2 === 1;
    if (quoted) {
      out.push(line);
      if (oddQuotes) quoted = false;
      continue;
    }
    if (!text) {
      out.push('');
      continue;
    }
    let depth;
    if (rule) {
      if (rule.close.test(text)) level = Math.max(0, level - 1);
      depth = level;
      if (rule.open.test(text)) level += 1;
    } else {
      const width = widthOf(line);
      while (parents.length && parents.at(-1) >= width) parents.pop();
      depth = parents.length;
      if (!text.startsWith('//')) parents.push(width);
    }
    out.push(pad(depth) + text);
    quoted = oddQuotes;
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
