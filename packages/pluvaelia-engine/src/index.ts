import './diagrams/activity.js';
import './diagrams/bpmn.js';
import './diagrams/boards.js';
import './diagrams/chart.js';
import './diagrams/data.js';
import './diagrams/er.js';
import './diagrams/figures.js';
import './diagrams/git.js';
import './diagrams/rails.js';
import './diagrams/schedule.js';
import './diagrams/sequence.js';
import './diagrams/structures.js';
import './diagrams/systems.js';
import './diagrams/timing.js';
import './diagrams/trees.js';
import './diagrams/wireframe.js';

import { parse, PluvaeliaError } from './core/diagram.js';
import type { Problem } from './core/source.js';
import { finish } from './render/svg.js';
import type { Measure } from './render/text.js';
import { setMeasure } from './render/text.js';
import type { Theme } from './render/theme.js';
import { themeOf } from './render/theme.js';

export { defineDiagram, describe, PluvaeliaError, typeOf } from './core/diagram.js';
export type { Problem } from './core/source.js';
export type { Measure, TextStyle } from './render/text.js';
export { estimate, fontOf } from './render/text.js';
export type { Theme } from './render/theme.js';

export interface Picture {
  svg: string;
  width: number;
  height: number;
  /** Lines that were left out, with the reason. */
  problems: Problem[];
}

export interface Options {
  /** A theme of the engine by name, or colors of your own. A `!theme` line wins over a name. */
  theme?: string | Theme;
  /** Throw when there is a problem, instead of drawing the rest. */
  strict?: boolean;
  /** Id of the SVG, for a page that holds several. */
  id?: string;
  /** Set to false to leave the background out. */
  paper?: boolean;
  /** Measures words with real fonts. Without it their width is estimated. */
  measure?: Measure;
}

/** Turns code into an SVG. Needs no browser. */
export const render = (code: string, options: Options = {}): Picture => {
  const { theme, strict = false, id = 'pluvaelia', paper = true } = options;
  setMeasure(options.measure);
  try {
    const parsed = parse(code);
    /** Some types notice what is missing only when they are drawn, so this is asked twice. */
    const check = () => {
      const problems = parsed.problems.list.sort((a, b) => a.line - b.line);
      if (strict && problems.length > 0) {
        throw new PluvaeliaError(problems);
      }
      return problems;
    };
    check();
    const colors = typeof theme === 'object' ? theme : themeOf(parsed.themeName ?? theme);
    const content = parsed.draw(colors);
    const drawing = finish(content, parsed.frame, colors, { id, paper, type: parsed.type });
    return { ...drawing, problems: check() };
  } catch (error) {
    // The readers call themselves for what stands inside something else, and so run out of room.
    if (error instanceof RangeError) {
      const message = 'This diagram is too large, or too much stands inside each other in it.';
      throw new PluvaeliaError([{ line: 1, column: 1, length: 1, message }]);
    }
    throw error;
  }
};
