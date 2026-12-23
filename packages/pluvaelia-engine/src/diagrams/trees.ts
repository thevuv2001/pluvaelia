/* cspell:disable */
import { readAmount } from '../core/amount.js';
import { dictionary } from '../core/dictionary.js';
import { defineDiagram } from '../core/diagram.js';
import type { Frame } from '../core/frame.js';
import type { Item } from '../core/outline.js';
import { Outline, readDirection } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawBoxTree, drawFileTree, drawFishbone, drawMindmap } from '../render/tree.js';
import { drawDecisionTree, drawFaultTree } from '../render/gates.js';
import type { Content } from '../render/svg.js';
import type { Theme } from '../render/theme.js';

export interface Tree {
  outline: Outline;
  direction: 'TB' | 'LR';
  opening: SourceLine;
  isNumbered: boolean;
  /** Parts from the third level on hang below their phase. */
  isBreakdown: boolean;
  unit?: string;
  /** The shape of every box that names none itself. */
  shape?: string;
}

/** The shapes of a box, by the words that an activity diagram has for them. */
const SHAPES = [
  'rounded',
  'square',
  'pill',
  'circle',
  'hexagon',
  'document',
  'database',
  'subprocess',
];
const SHAPED = new RegExp(`^(${SHAPES.join('|')})\\s*:\\s*(\\S.*)$`, 'is');

interface TreeType {
  id: string;
  keywords: string[];
  direction?: 'TB' | 'LR';
  isSingle?: boolean;
  isBreakdown?: boolean;
  /** Whether a line can say which shape its box has. */
  hasShapes?: boolean;
  /** Settings of this type, by their first word. */
  settings?: Record<string, (tree: Tree, value: string) => void>;
  finish?: (tree: Tree) => void;
  draw: (tree: Tree, frame: Frame, theme: Theme) => Content;
}

const defineTree = ({
  direction = 'TB',
  isSingle,
  isBreakdown = false,
  hasShapes,
  settings: known = {},
  finish,
  draw,
  ...type
}: TreeType): void => {
  const settings = dictionary(known);
  defineDiagram<Tree>({
    ...type,
    begin: (options: string, problems: Problems, opening) => ({
      outline: new Outline(problems, isSingle),
      direction: readDirection(options, direction, problems, opening),
      opening,
      isNumbered: false,
      isBreakdown,
      shape: undefined,
    }),
    rules: [
      {
        pattern: '<source:text>',
        run: (tree, { source = '' }, line) => {
          const [word, ...rest] = line.text.split(/\s+/);
          const setting = settings[word.toLowerCase()];
          // Only above the tree. Below it the same word is a text like any other.
          if (setting && tree.outline.items.length === 0) {
            setting(tree, rest.join(' '));
            return;
          }
          if (hasShapes && word.toLowerCase() === 'shape' && tree.outline.items.length === 0) {
            const name = rest.join(' ').toLowerCase();
            if (SHAPES.includes(name)) {
              tree.shape = name;
            } else {
              tree.outline.problems.add(
                line,
                `There is no shape "${name}".` + ` Use ${SHAPES.join(', ')}.`
              );
            }
            return;
          }
          const [, shape, words] = (hasShapes && SHAPED.exec(line.text)) || [];
          const item = tree.outline.add(words ?? (line.text || source), line);
          if (item) {
            item.shape = shape?.toLowerCase() ?? tree.shape;
          }
        },
      },
    ],
    end: (tree) => {
      tree.outline.finish(tree.opening);
      finish?.(tree);
    },
    draw,
  });
};

defineTree({ id: 'orgChart', keywords: ['orgChart'], hasShapes: true, draw: drawBoxTree });

const autonumber = (tree: Tree) => {
  tree.isNumbered = true;
};
defineTree({
  id: 'wbs',
  keywords: ['wbs'],
  isBreakdown: true,
  hasShapes: true,
  settings: { autonumber },
  finish: ({ isNumbered, outline }) => {
    const count = (items: Item[], before: string) => {
      for (const [i, item] of items.entries()) {
        const number = `${before}${i + 1}`;
        item.text = `${number} ${item.text}`;
        count(item.children, `${number}.`);
      }
    };
    if (isNumbered) {
      count(outline.roots[0]?.children ?? [], '');
    }
  },
  draw: drawBoxTree,
});

defineTree({
  id: 'mindmap',
  keywords: ['mindmap'],
  direction: 'LR',
  hasShapes: true,
  draw: drawMindmap,
});
defineTree({
  id: 'treeView',
  keywords: ['treeView'],
  isSingle: false,
  finish: ({ outline }) => {
    for (const item of outline.items) {
      const [, name, about] = /^(.*?)\s+:\s+(.*)$/s.exec(item.text) ?? [];
      if (about) {
        item.text = name.replace(/^"(.*)"$/, '$1');
        item.details = [about.replace(/^"(.*)"$/, '$1'), ...item.details];
      }
    }
  },
  draw: drawFileTree,
});
defineTree({ id: 'fishbone', keywords: ['fishbone'], draw: drawFishbone });

/** An event of a fault tree. */
export interface Cause extends Item {
  gate?: { need: number; name: 'or' | 'and' | 'vote' };
  chance?: number;
  isOpen?: boolean;
  children: Cause[];
}

const readChance = (text: string): number | undefined => {
  const [, value, percent] = /^(\d+(?:\.\d+)?(?:e-?\d+)?)\s*(%)?$/i.exec(text) ?? [];
  return value === undefined ? undefined : Number(value) / (percent ? 100 : 1);
};

/** The chance that at least `need` of independent causes happen. */
const atLeast = (chances: number[], need: number): number => {
  let counts = [1];
  for (const chance of chances) {
    counts = [...counts, 0].map(
      (value, i) => value * (1 - chance) + (i > 0 ? counts[i - 1] * chance : 0)
    );
  }
  return counts.slice(need).reduce((sum, value) => sum + value, 0);
};

defineTree({
  id: 'faultTree',
  keywords: ['faultTree'],
  finish: ({ outline }) => {
    const items = outline.items as Cause[];
    for (const item of items) {
      const at = { text: item.text, number: item.line, column: 1 };
      const [, chanceless, chance] = /^(.*?)\s*:\s*([\d%.e-]+)$/i.exec(item.text) ?? [];
      if (chance) {
        item.text = chanceless;
        item.chance = readChance(chance);
        if (item.chance === undefined || item.chance > 1) {
          item.chance = undefined;
          outline.problems.add(at, 'A chance is from 0 to 1, or 0% to 100%.');
        }
      }
      const [, gateless, gate, need, total] =
        /^(.*?)\s*\[\s*(or|and|(\d+)\s*\/\s*(\d+))\s*]$/i.exec(item.text) ?? [];
      const size = item.children.length;
      if (gate) {
        item.text = gateless;
        if (total && Number(total) !== size) {
          outline.problems.add(
            at,
            `The gate names ${total} causes, but there are ${size} below it.`
          );
        }
      }
      if (size > 0) {
        const name = need ? 'vote' : gate?.toLowerCase() === 'and' ? 'and' : 'or';
        item.gate = { name, need: need ? Number(need) : name === 'and' ? size : 1 };
      } else if (/\s\?$/.test(item.text)) {
        item.isOpen = true;
        item.text = item.text.replace(/\s+\?$/, '');
      }
    }
    for (const item of [...items].reverse()) {
      const chances = item.children.flatMap((child) => child.chance ?? []);
      if (item.gate && chances.length === item.children.length) {
        item.chance = atLeast(chances, item.gate.need);
      }
    }
  },
  draw: drawFaultTree,
});

/** A branch of a decision tree. */
export interface Branch extends Item {
  amount?: number;
  chance?: number;
  kind?: 'choice' | 'chance' | 'end';
  /** What can be expected behind this point, with the amount of the branch itself. */
  value?: number;
  isBest?: boolean;
  children: Branch[];
}

defineTree({
  id: 'decisionTree',
  keywords: ['decisionTree'],
  direction: 'LR',
  settings: {
    unit: (tree, value) => {
      tree.unit = value;
    },
  },
  finish: ({ outline }) => {
    const items = outline.items as Branch[];
    for (const item of items) {
      const [, before, amount] = /^(.*?)\s*:\s*([+-]?[\d,.]+)$/.exec(item.text) ?? [];
      if (amount) {
        item.text = before;
        item.amount = readAmount(amount) || 0;
      }
      const [, rest, chance] = /^(.*?)\s*\(\s*([\d.]+\s*%?)\s*\)$/.exec(item.text) ?? [];
      if (chance) {
        item.text = rest;
        item.chance = readChance(chance.replaceAll(' ', ''));
      }
    }
    if (items.every(({ amount, chance }) => amount === undefined && chance === undefined)) {
      return;
    }
    for (const item of [...items].reverse()) {
      const chances = item.children.filter(({ chance }) => chance !== undefined);
      item.kind = item.children.length === 0 ? 'end' : chances.length > 0 ? 'chance' : 'choice';
      let behind = 0;
      if (item.kind === 'chance') {
        const sum = chances.reduce((total, { chance }) => total + chance!, 0);
        if (Math.abs(sum - 1) > 0.001 || chances.length < item.children.length) {
          outline.problems.add(
            { text: item.text, number: item.line, column: 1 },
            `The chances below must add up to 100%, and are ${Math.round(sum * 1000) / 10}% now.`
          );
        }
        behind = item.children.reduce(
          (total, { chance = 0, value = 0 }) => total + chance * value,
          0
        );
      } else if (item.kind === 'choice') {
        behind = Math.max(...item.children.map(({ value = 0 }) => value));
        for (const child of item.children) {
          child.isBest = child.value === behind;
        }
      }
      item.value = behind + (item.amount ?? 0);
    }
  },
  draw: drawDecisionTree,
});
