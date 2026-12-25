import { diagramKeyword } from '@/core/editor-color.js';
import type { Guide } from '@/guides';
import { guides } from '@/guides';
import type { Texts } from '@/texts';

export type { Guide, GuideSection, GuideTable } from '@/guides';

/** Names that guides had before. */
const aliases: Record<string, string> = {
  swimlane: 'activity',
  lanes: 'activity',
  flowchart: 'activity',
  pie: 'chart-pie',
  xy: 'chart-axis',
  radar: 'chart-radar',
  chen: 'er',
};

export const guideById = (id: string) => guides.find((guide) => guide.id === (aliases[id] ?? id));

const firstGuide = 'format';
/** Guides about every type, whose examples say nothing about their own. */
const general = ['start', 'install', firstGuide, 'blocks', 'frame'];
export const starterCode = () => guideById(firstGuide)!.sections[0].code;

/** Whether the code is still the sample that Studio opens with. */
export const isStarter = (code: string) => code === starterCode();

/** Whether the code is an example of a guide that nobody has changed, so nothing is lost with it. */
export const isExample = (code: string) =>
  guides.some((guide) => guide.sections.some((section) => section.code?.trim() === code.trim()));

const groups: { id: keyof Texts['groups']; ids: string[] }[] = [
  {
    id: 'structure',
    ids: ['class', 'object', 'package', 'component', 'deployment'],
  },
  { id: 'behavior', ids: ['usecase', 'activity', 'state', 'sequence', 'timing'] },
  { id: 'flow', ids: ['bpmn-workflow', 'journey', 'agentflow'] },
  {
    id: 'data',
    ids: [
      'er',
      'dfd',
      'c4',
      'architecture',
      'archimate',
      'network',
      'block',
      'packet',
      'json',
      'yaml',
      'requirement',
      'eventmodeling',
    ],
  },
  { id: 'planning', ids: ['gantt', 'pert', 'wbs', 'org', 'storymap', 'timeline', 'git', 'kanban'] },
  {
    id: 'analysis',
    ids: [
      'swot',
      'canvas',
      'table',
      'decisiontree',
      'fishbone',
      'faulttree',
      'valuestream',
      'wardley',
      'cynefin',
    ],
  },
  {
    id: 'charts',
    ids: [
      'chart-bar',
      'chart-horizontal-bar',
      'chart-stacked-bar',
      'chart-line',
      'chart-area',
      'chart-mixed',
      'chart-pie',
      'chart-doughnut',
      'chart-polar',
      'chart-radar',
      'chart-scatter',
      'chart-bubble',
      'chart-axis',
      'chart-color',
      'quadrant',
      'sankey',
      'funnel',
      'waterfall',
      'heatmap',
      'treemap',
    ],
  },
  { id: 'more', ids: ['mindmap', 'wireframe', 'tree', 'venn', 'ebnf', 'regex'] },
];

export const menuGroups = () =>
  groups.map(({ id, ids }) => ({
    id,
    guides: ids.map(guideById).filter((guide): guide is Guide => Boolean(guide)),
  }));

/** The guide page of the diagram being written. */
export function guideFor(code: string): Guide {
  const keyword = diagramKeyword(code);
  const chart = /^\s*chart\s+([a-z]+)(?:\s+([a-z]+))?/im.exec(code);
  if (keyword === 'chart' && chart) {
    return (guideById(`chart-${chart[1]}-${chart[2]}`.toLowerCase()) ??
      guideById(`chart-${chart[1]}`.toLowerCase()) ??
      guideById('chart-bar'))!;
  }
  return (guideById(aliases[keyword] ?? '') ??
    guides.find(
      (guide) =>
        !general.includes(guide.id) &&
        guide.sections.some((section) => section.code && diagramKeyword(section.code) === keyword)
    ) ??
    guideById(firstGuide))!;
}
