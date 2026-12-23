import { isDark } from '../core/colors.js';
import { dictionary } from '../core/dictionary.js';

export interface Theme {
  paper: string;
  /** Lines and solid marks. */
  ink: string;
  border: string;
  node: string;
  text: string;
  /** Fill of headers and notes. */
  soft: string;
  font: string;
  /** Colors of the series of a chart, in order. Without them a chart is drawn in greys. */
  series?: string[];
  /** Lines waver as if drawn by hand. */
  sketch?: boolean;
}

const FONT = "'Be Vietnam Pro', 'Segoe UI', sans-serif";

const plain: Theme = {
  paper: '#ffffff',
  ink: '#111111',
  border: '#111111',
  node: '#ffffff',
  text: '#111111',
  soft: '#ffffff',
  font: FONT,
};

export const themes = dictionary<Theme>({
  plain,
  cerulean: {
    paper: '#ffffff',
    ink: '#033c73',
    border: '#2fa4e7',
    node: '#e7f5fd',
    text: '#033c73',
    soft: '#f4fafe',
    series: ['#2fa4e7', '#dd5600', '#73a839', '#033c73', '#c71c22', '#8e44ad'],
    font: FONT,
  },
  night: {
    paper: '#16181d',
    ink: '#c9ced8',
    border: '#7f8899',
    node: '#232730',
    text: '#f1f3f7',
    soft: '#1d2027',
    series: ['#6ea8fe', '#f6ad55', '#7bd88f', '#f783ac', '#b197fc', '#66d9e8'],
    font: FONT,
  },
});

export const themeOf = (name: string | undefined): Theme =>
  themes[name?.toLowerCase() ?? ''] ?? plain;

/** Color of words on a fill that the author chose. */
export const textOn = (fill: string | undefined, theme: Theme): string =>
  fill ? (isDark(fill) ? '#ffffff' : '#111111') : theme.text;
