/* cspell:disable */
/* Writes the reference files of the skill from the guides of the Studio, and packs
 * demos/skill/pluvaelia-diagrams into the downloads of demos/skill/index.html.
 * Usage: node scripts/build-pluvaelia-skill.mjs (run it after every change to the skill or the guides) */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';
import { build } from 'esbuild';
import { format, resolveConfig } from 'prettier';

const home = fileURLToPath(new URL('../demos/skill/', import.meta.url));
const source = join(home, 'pluvaelia-diagrams');
const out = join(home, 'download');
const read = (path) => readFileSync(join(source, path), 'utf8').replace(/\r\n/g, '\n');

/* The guide of each reference. The other references are written by hand. */
const fromGuides = {
  'agent-flow': 'agentflow',
  archimate: 'archimate',
  architecture: 'architecture',
  block: 'block',
  'business-canvas': 'canvas',
  c4: 'c4',
  class: 'class',
  component: 'component',
  cynefin: 'cynefin',
  'data-flow': 'dfd',
  'decision-tree': 'decisiontree',
  deployment: 'deployment',
  ebnf: 'ebnf',
  'event-model': 'eventmodeling',
  'fault-tree': 'faulttree',
  fishbone: 'fishbone',
  funnel: 'funnel',
  gantt: 'gantt',
  gitgraph: 'git',
  heatmap: 'heatmap',
  journey: 'journey',
  json: 'json',
  kanban: 'kanban',
  mindmap: 'mindmap',
  network: 'network',
  object: 'object',
  'org-chart': 'org',
  package: 'package',
  packet: 'packet',
  pert: 'pert',
  quadrant: 'quadrant',
  regex: 'regex',
  requirement: 'requirement',
  sankey: 'sankey',
  sequence: 'sequence',
  state: 'state',
  'story-map': 'storymap',
  swot: 'swot',
  table: 'table',
  timeline: 'timeline',
  timing: 'timing',
  treemap: 'treemap',
  treeview: 'tree',
  usecase: 'usecase',
  'value-stream': 'valuestream',
  venn: 'venn',
  wardley: 'wardley',
  waterfall: 'waterfall',
  wbs: 'wbs',
  wireframe: 'wireframe',
  yaml: 'yaml',
};

const bundle = await build({
  entryPoints: [
    fileURLToPath(new URL('../packages/pluvaelia-studio/src/guides/index.ts', import.meta.url)),
  ],
  bundle: true,
  format: 'esm',
  write: false,
});
const { guides } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
);
const plain = (text) =>
  text
    .replace(/\[([^\]]+)]\(#[^)]+\)/g, '$1')
    .replace(/{{[\w-]+}}/g, '')
    .trim();
const cell = (text) => plain(text).replace(/\\?\|/g, '\\|');
const rowOf = (cells) => `| ${cells.join(' | ')} |`;

function reference(id) {
  const guide = guides.find((item) => item.id === id);
  const keyword = guide.sections[0].code
    .split('\n')
    .find((line) => !/^(?:!theme|\/\/)/.test(line))
    .split(' ')[0];
  const parts = [`# ${guide.title} (\`${keyword}\`)`, plain(guide.blurb)];
  for (const { title, text, table, note, code } of guide.sections) {
    parts.push(`## ${title}`, plain(text));
    // A picture of a sign says nothing in a text file, so its column goes.
    const kept = table?.head.map((_, at) => table.rows.some((row) => plain(row[at])));
    const shown = (cells) => rowOf(cells.filter((_, at) => kept[at]).map(cell));
    if (table) {
      const line = rowOf(kept.filter(Boolean).map(() => '---'));
      parts.push([shown(table.head), line, ...table.rows.map(shown)].join('\n'));
    }
    if (code) {
      parts.push(`\`\`\`pluvaelia\n${code}\n\`\`\``);
    }
    if (note) {
      parts.push(plain(note));
    }
  }
  return `${parts.join('\n\n')}\n`;
}

for (const [name, id] of Object.entries(fromGuides)) {
  const path = join(source, 'references', `${name}.md`);
  const options = {
    ...(await resolveConfig(path)),
    filepath: path,
    embeddedLanguageFormatting: 'off',
  };
  writeFileSync(path, await format(reference(id), options));
}

const skill = read('SKILL.md');
const body = skill.replace(/^---\n[\S\s]*?\n---\n+/, '');
const description = /^description: (.+)$/m.exec(skill)[1];
const references = readdirSync(join(source, 'references')).filter((name) => name.endsWith('.md'));
const files = [
  ['SKILL.md', skill],
  ...references.map((name) => [`references/${name}`, read(`references/${name}`)]),
];

/* One file for chats that cannot open a folder: every reference becomes a section. */
const prompt = [
  body
    .replace(
      '**Read its reference file before writing.**',
      '**Read its section below before writing.**'
    )
    .replace(/\[([\w-]+)]\(references\/([\w-]+)\.md\)/g, 'section `$2`'),
  ...references.map(
    (name) => `---\n\n<!-- section ${name.slice(0, -3)} -->\n\n${read(`references/${name}`)}`
  ),
]
  .join('\n')
  .replace(/\b([a-z]+(?:-[a-z]+)*)\.md\b/g, (text, name) =>
    references.includes(`${name}.md`) ? `section \`${name}\`` : text
  );

const pointer = `When asked to draw, fix or convert a diagram for Pluvaelia or Pluvaelia Studio ("vẽ sơ đồ", "vẽ quy trình", "vẽ biểu đồ"), read \`.agents/skills/pluvaelia-diagrams/SKILL.md\` first, then the reference file it names for that diagram type. Pluvaelia has its own syntax (one syntax for all types: \`activity\`, \`bpmn\`, \`chart\`, \`!theme\`), so do not write it from memory.\n`;

const inFolder = (folder) => files.map(([name, text]) => [`${folder}/${name}`, text]);
const kit = [
  ...inFolder('.claude/skills/pluvaelia-diagrams'),
  ...inFolder('.agents/skills/pluvaelia-diagrams'),
  ['AGENTS.md', `# Pluvaelia diagrams\n\n${pointer}`],
  [
    '.cursor/rules/pluvaelia-diagrams.mdc',
    `---\ndescription: ${description}\nglobs:\nalwaysApply: false\n---\n\n${pointer}`,
  ],
  [
    '.github/instructions/pluvaelia-diagrams.instructions.md',
    `---\ndescription: ${description}\napplyTo: '**'\n---\n\n${pointer}`,
  ],
];

/* A fixed date keeps the archives identical while the skill does not change. */
function zip(entries) {
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [name, text] of entries) {
    const path = Buffer.from(name);
    const raw = Buffer.from(text);
    const data = deflateRawSync(raw, { level: 9 });
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(0x0800, 2);
    common.writeUInt16LE(8, 4);
    common.writeUInt16LE(date, 8);
    common.writeUInt32LE(crc32(raw), 10);
    common.writeUInt32LE(data.length, 14);
    common.writeUInt32LE(raw.length, 18);
    common.writeUInt16LE(path.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    directory.push(Buffer.from('PK\u0001\u0002\u0014\0', 'latin1'), common, tail, path);
    parts.push(Buffer.from('PK\u0003\u0004', 'latin1'), common, path, data);
    offset += 30 + path.length + data.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, central, end]);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'pluvaelia-diagrams.zip'), zip(inFolder('pluvaelia-diagrams')));
writeFileSync(join(out, 'pluvaelia-ai-kit.zip'), zip(kit));
writeFileSync(join(out, 'pluvaelia-prompt.md'), prompt);
console.log(`Packed ${files.length} files into ${out}`);
