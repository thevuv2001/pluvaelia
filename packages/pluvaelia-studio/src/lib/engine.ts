import { drawCode } from '@/core/pluvaelia';
import { texts } from '@/texts';
import { splitTheme as splitThemeLine, withTheme } from '@/core/theme-line.js';
import type { DiagramTheme } from '@/core/themes.js';
import { themes } from '@/core/themes.js';

export type { DiagramTheme };

export const diagramThemes = themes;
export const plainTheme = diagramThemes[0];

export const splitTheme = (code: string) =>
  splitThemeLine(code) as {
    code: string;
    theme: DiagramTheme | null;
    unknown: string | null;
  };

export const themeOf = (code: string) => splitTheme(code).theme ?? plainTheme;

export { withTheme };

export interface Drawing {
  svg: string;
  paper: string;
}

let serial = 0;

/** Draws one diagram. The error of code that cannot be read names its lines. */
export function drawDiagram(code: string): Drawing {
  const chosen = splitTheme(code.trim());
  if (chosen.unknown) {
    const names = diagramThemes.map((item) => item.id).join(', ');
    throw new Error(texts.drawing.unknownTheme(chosen.unknown, names));
  }
  const theme = chosen.theme ?? plainTheme;
  return { svg: drawCode(code, `studio-${++serial}`, theme), paper: theme.paper };
}

/** Puts a drawing on its paper. At its own size, so the zoom percentage is the real one. */
export function placeDrawing(host: HTMLElement, drawing: Drawing, trueSize = false) {
  host.innerHTML = drawing.svg;
  host.dataset.paper = drawing.paper;
  host.style.setProperty('--paper', drawing.paper);
  const svg = host.querySelector('svg');
  const width = svg?.viewBox?.baseVal?.width;
  if (trueSize && svg && width) svg.style.width = `${width}px`;
}
