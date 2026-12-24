import { measureWith } from '../../pluvaelia-studio/src/core/pluvaelia.js';
import type { Options, Problem, Render } from './render.js';
import { renderWith } from './render.js';

export type { Measure, Options, Picture, Problem, TextStyle, Theme } from './render.js';
export { PluvaeliaError, themeNames, typeOf } from './render.js';

export interface RunOptions extends Omit<Options, 'id'> {
  /** Where to look for code. The whole page, unless this names a part of it. */
  root?: ParentNode;
  /** The elements that hold code. */
  selector?: string;
}

export interface Drawn {
  /** Holds the drawing. When nothing could be drawn, this is the element with the code. */
  element: Element;
  problems: Problem[];
  /** Why nothing could be drawn. */
  error?: Error;
}

/** `<pre class="pluvaelia">`, and what Markdown makes of a block named `pluvaelia`. */
const usual = 'pre.pluvaelia, div.pluvaelia, code.language-pluvaelia';

/** Turns code into an SVG, and asks the browser how wide words are. */
export const render: Render = renderWith(({ font }) => measureWith(font));

let count = 0;

/** Draws every block of code on the page in the place where it stands. */
export const run = (options: RunOptions = {}): Drawn[] => {
  const { root = document, selector = usual, ...rest } = options;
  return [...root.querySelectorAll(selector)].map((element) => {
    try {
      const { svg, problems } = render(element.textContent ?? '', {
        ...rest,
        id: `pluvaelia-${++count}`,
      });
      const figure = document.createElement('div');
      figure.dataset.pluvaelia = 'drawn';
      figure.innerHTML = svg;
      // A drawing wider than its place shrinks, and keeps its shape.
      figure.firstElementChild?.setAttribute('style', 'max-width:100%;height:auto');
      const block = element.matches('pre > code') ? element.parentElement! : element;
      block.replaceWith(figure);
      return { element: figure, problems };
    } catch (error) {
      return { element, problems: [], error: error as Error };
    }
  });
};
