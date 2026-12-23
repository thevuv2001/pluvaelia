/* Runs in the browser page of a renderer, not in Node. Bundled into dist/page.js. */
import { drawCode } from '../../../pluvaelia-studio/src/core/pluvaelia.js';
import { splitTheme } from '../../../pluvaelia-studio/src/core/theme-line.js';
import { themeById, themes } from '../../../pluvaelia-studio/src/core/themes.js';
import type { DrawOptions, DrawResult } from '../drawing.js';
import { fontRules, loadFonts } from './fonts.js';

const namespace = 'http://www.w3.org/2000/svg';

function boxOf(svg: SVGSVGElement) {
  const { x, y, width, height } = svg.viewBox.baseVal;
  if (width && height) return { x, y, width: Math.ceil(width), height: Math.ceil(height) };
  const drawn = svg.getBoundingClientRect();
  return { x: 0, y: 0, width: Math.ceil(drawn.width), height: Math.ceil(drawn.height) };
}

function draw(options: DrawOptions): DrawResult {
  document.body.replaceChildren();
  const chosen = splitTheme(options.code.trim());
  if (chosen.unknown) {
    const names = themes.map((item) => item.id).join(', ');
    return {
      error: `There is no theme "${chosen.unknown}". Use ${names}.`,
    };
  }
  const theme = themeById(options.theme) ?? chosen.theme ?? themes[0];
  try {
    document.body.innerHTML = drawCode(options.code, options.id, theme);
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  const svg = document.body.querySelector('svg');
  if (!svg) return { error: 'The diagram has nothing to draw.' };

  const { x, y, width, height } = boxOf(svg);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.style.maxWidth = '';
  const wanted = options.background ?? theme.paper;
  const background = wanted === 'transparent' && options.opaque ? theme.paper : wanted;
  if (!options.file) return { width, height, background };

  const style = document.createElementNS(namespace, 'style');
  style.textContent = fontRules(svg);
  svg.prepend(style);
  if (background !== 'transparent') {
    const paper = document.createElementNS(namespace, 'rect');
    for (const [name, value] of Object.entries({ x, y, width, height })) {
      paper.setAttribute(name, String(value));
    }
    // As a style, because the rules of a diagram may color every rect in it.
    paper.setAttribute('style', `fill:${background};stroke:none`);
    style.after(paper);
  }
  return { width, height, background, svg: new XMLSerializer().serializeToString(svg) };
}

window.pluvaelia = { ready: loadFonts(), draw };
