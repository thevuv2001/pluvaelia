import { estimate } from '../../pluvaelia-engine/src/index.js';
import type { Render } from './render.js';
import { renderWith } from './render.js';

export type { Measure, Options, Picture, Problem, TextStyle, Theme } from './render.js';
export { PluvaeliaError, themeNames, typeOf } from './render.js';

/**
 * Turns code into an SVG. Needs no browser. Throws a `PluvaeliaError` when nothing can be drawn,
 * for example because the first line names no type.
 */
export const render: Render = renderWith(({ font }) => {
  // The estimate knows the letters of a sans-serif font. Those of the other two are wider.
  if (font.endsWith('monospace')) return (text, size) => [...text].length * size * 0.6;
  if (font.endsWith('cursive')) return (...words) => estimate(...words) * 1.15;
  return estimate;
});
