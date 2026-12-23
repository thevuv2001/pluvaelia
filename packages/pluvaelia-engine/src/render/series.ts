import { blend, contrast } from '../core/colors.js';
import type { Theme } from './theme.js';

/** Strength of the greys of a theme without colors, so that neighbors stay apart. */
const GREYS = [0.75, 0.35, 0.6, 0.2, 0.48, 0.1];

/** The full color of a series, for shapes that carry a quantity. */
export const seriesColor = ({ series, ink, paper }: Theme, index: number): string => {
  if (!series?.length) {
    return blend(ink, paper, GREYS[index % GREYS.length]);
  }
  const color = series[index % series.length];
  // A color that vanishes on the paper is no use for a bar.
  return contrast(color, paper) < 1.7 ? ink : color;
};
