import type { Measure, Theme } from '../../../pluvaelia-engine/src/index.js';
import { fontOf, render } from '../../../pluvaelia-engine/src/index.js';
import type { DiagramTheme } from './themes.js';

/** The greys of a black and white theme are too close to paper for a chart. */
const isGrey = (colors: string[]) =>
  colors.every((color) => /^#(..)\1\1$/.test(color.toLowerCase()));

export const colorsOf = ({ fontFamily, series, ...theme }: DiagramTheme): Theme => ({
  paper: theme.paper,
  ink: theme.ink,
  border: theme.border,
  node: theme.node,
  text: theme.text,
  soft: theme.paper,
  font: fontFamily,
  series: isGrey(series) ? undefined : series,
  sketch: theme.sketch,
});

let canvas: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();

/** Asks the browser, so boxes fit the font that it really has. */
export const measureWith =
  (family: string): Measure =>
  (text, size, style) => {
    const font = fontOf(style, size, family);
    const key = `${font} ${text}`;
    let width = widths.get(key);
    if (width === undefined) {
      canvas ??= document.createElement('canvas').getContext('2d')!;
      canvas.font = font;
      width = canvas.measureText(text).width;
      if (widths.size > 20_000) widths.clear();
      widths.set(key, width);
    }
    return width;
  };

/**
 * Draws code, and throws an error that names each line it cannot read. It takes the whole code, with
 * its `!theme` line, so that the line numbers of its messages are right.
 */
export const drawCode = (code: string, id: string, theme: DiagramTheme) =>
  render(code, {
    id,
    theme: colorsOf(theme),
    measure: measureWith(theme.fontFamily),
    paper: false,
    strict: true,
  }).svg;
