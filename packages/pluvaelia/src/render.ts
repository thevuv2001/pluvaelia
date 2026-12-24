import type { Measure, Picture, Problem, Theme } from '../../pluvaelia-engine/src/index.js';
import { PluvaeliaError, render as draw, typeOf } from '../../pluvaelia-engine/src/index.js';
import { colorsOf } from '../../pluvaelia-studio/src/core/pluvaelia.js';
import { splitTheme } from '../../pluvaelia-studio/src/core/theme-line.js';
import { themeById, themes } from '../../pluvaelia-studio/src/core/themes.js';

export type { Measure, Picture, Problem, Theme };
export type { TextStyle } from '../../pluvaelia-engine/src/index.js';
export { PluvaeliaError, typeOf };

export interface Options {
  /** One of `themeNames`, or colors of your own. A `!theme` line in the code wins over a name. */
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

/** The names that `theme` and a `!theme` line take. */
export const themeNames: readonly string[] = themes.map(({ id }) => id);

const namedTheme = (name: string) => {
  const theme = themeById(name);
  if (!theme) {
    throw new RangeError(`There is no theme "${name}". The themes are ${themeNames.join(', ')}.`);
  }
  return theme;
};

/** What is wrong with a `!theme` line that names no theme. */
const unknownTheme = (code: string, name: string): Problem => {
  const lines = code.split(/\r\n|\r|\n/);
  const line = lines.findIndex((text) => /^\s*!theme\b/i.test(text));
  const message = `There is no theme "${name}". The themes are ${themeNames.join(', ')}.`;
  return { line: line + 1, column: lines[line].indexOf(name) + 1, length: name.length, message };
};

export type Render = (code: string, options?: Options) => Picture;

/** A `render` that measures words in its own way, unless `options` names another. */
export const renderWith =
  (measureOf: (theme: Theme) => Measure): Render =>
  (code, { theme = 'plain', ...rest } = {}) => {
    const { theme: written, unknown } = splitTheme(code);
    const colors = typeof theme === 'object' ? theme : colorsOf(written ?? namedTheme(theme));
    const problems = unknown ? [unknownTheme(code, unknown)] : [];
    if (rest.strict && problems.length > 0) throw new PluvaeliaError(problems);
    const picture = draw(code, { measure: measureOf(colors), ...rest, theme: colors });
    return { ...picture, problems: [...problems, ...picture.problems] };
  };
