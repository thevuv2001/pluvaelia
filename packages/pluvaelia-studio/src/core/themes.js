/* cspell:disable */
/** Studio themes. plain is black on white. The others follow PlantUML's theme names. */

const SANS = '"Segoe UI", sans-serif';
/* Georgia of Windows has no Vietnamese letters with two marks, and Palatino Linotype does. */
const SERIF = '"Palatino Linotype", Georgia, Palatino, serif';
const MONO = 'Consolas, "Cascadia Code", "Courier New", monospace';
const PRINT = '"Segoe Print", "Comic Sans MS", cursive';

/**
 * @typedef {object} DiagramTheme
 * @property {string} id
 * @property {string} blurb
 * @property {boolean} [sketch] Drawn by hand.
 * @property {string} fontFamily
 * @property {string} paper
 * @property {string} ink
 * @property {string} text
 * @property {string} node
 * @property {string} border
 * @property {string[]} series
 */

export const themes = [
  theme('plain', {
    blurb: 'Black and white on paper. This is the default theme.',
    fontFamily: SANS,
    paper: '#ffffff',
    ink: '#111111',
    text: '#111111',
    node: '#ffffff',
    border: '#111111',
    series: [
      '#ffffff',
      '#f1f1f1',
      '#e3e3e3',
      '#d5d5d5',
      '#c7c7c7',
      '#b9b9b9',
      '#ababab',
      '#9d9d9d',
      '#ececec',
      '#dedede',
      '#d0d0d0',
      '#c2c2c2',
    ],
  }),
  theme('cerulean', {
    blurb: 'Blue on white.',
    fontFamily: SANS,
    paper: '#ffffff',
    ink: '#033C73',
    text: '#033C73',
    node: '#E7F5FD',
    border: '#2FA4E7',
    series: [
      '#2FA4E7',
      '#73A839',
      '#FD7E14',
      '#033C73',
      '#C71C22',
      '#6610F2',
      '#20C997',
      '#E83E8C',
      '#868E96',
      '#DD5600',
      '#35638F',
      '#5C862E',
    ],
  }),
  theme('materia', {
    blurb: 'Material blue on white.',
    fontFamily: SANS,
    paper: '#ffffff',
    ink: '#222222',
    text: '#222222',
    node: '#E3F2FD',
    border: '#2196F3',
    series: [
      '#2196F3',
      '#4CAF50',
      '#ff9800',
      '#e51c23',
      '#9C27B0',
      '#009688',
      '#3F51B5',
      '#795548',
      '#607D8B',
      '#CDDC39',
      '#00BCD4',
      '#FF5722',
    ],
  }),
  theme('sandstone', {
    blurb: 'Warm paper, serif text and dark green borders.',
    fontFamily: SERIF,
    paper: '#f8f5f0',
    ink: '#3e3f3a',
    text: '#3e3f3a',
    node: '#fffdf8',
    border: '#325d88',
    series: [
      '#325d88',
      '#93c54b',
      '#f47c3c',
      '#df691a',
      '#29abe0',
      '#8e8c84',
      '#3e3f3a',
      '#d9534f',
      '#ffc107',
      '#6f42c1',
      '#20c997',
      '#007bff',
    ],
  }),
  theme('blueprint', {
    blurb: 'Light lines on blueprint blue.',
    fontFamily: SANS,
    paper: '#003153',
    ink: '#D9D3D0',
    text: '#D9D3D0',
    node: '#003153',
    border: '#D9D3D0',
    series: [
      '#D9D3D0',
      '#8ecae6',
      '#ffffff',
      '#6aa8c9',
      '#c5d5de',
      '#4f89a8',
      '#e8e4e1',
      '#9bbccc',
      '#f4f1ef',
      '#5d9ab8',
      '#b7c9d4',
      '#7eb6d6',
    ],
  }),
  theme('superhero', {
    blurb: 'Dark background with orange accents.',
    fontFamily: SANS,
    paper: '#2B3E50',
    ink: '#DF691A',
    text: '#ffffff',
    node: '#4E5D6C',
    border: '#DF691A',
    series: [
      '#DF691A',
      '#5cb85c',
      '#5bc0de',
      '#f0ad4e',
      '#d9534f',
      '#abb6c2',
      '#ffffff',
      '#20c997',
      '#e83e8c',
      '#6f42c1',
      '#4E5D6C',
      '#ffd166',
    ],
  }),
  theme('hacker', {
    blurb: 'Green lines and text on black.',
    fontFamily: MONO,
    paper: '#151515',
    ink: '#b5e853',
    text: '#b5e853',
    node: '#151515',
    border: '#b5e853',
    series: [
      '#b5e853',
      '#6a9fb5',
      '#f4bf75',
      '#aa759f',
      '#90a959',
      '#ac4142',
      '#d28445',
      '#75b5aa',
      '#d3f198',
      '#88b2c4',
      '#f6cc91',
      '#bb91b2',
    ],
  }),
  theme('united', {
    blurb: 'Orange on white.',
    fontFamily: SANS,
    paper: '#ffffff',
    ink: '#333333',
    text: '#333333',
    node: '#fde8e2',
    border: '#e95420',
    series: [
      '#e95420',
      '#38b44a',
      '#efb73e',
      '#772953',
      '#007bff',
      '#17a2b8',
      '#aea79f',
      '#df382c',
      '#333333',
      '#20c997',
      '#e83e8c',
      '#6610f2',
    ],
  }),
  theme('sketchy', {
    blurb: 'Black and white, drawn by hand.',
    fontFamily: PRINT,
    sketch: true,
    paper: '#ffffff',
    ink: '#111111',
    text: '#111111',
    node: '#ffffff',
    border: '#111111',
    series: [
      '#ffffff',
      '#f1f1f1',
      '#e3e3e3',
      '#d5d5d5',
      '#c7c7c7',
      '#b9b9b9',
      '#ababab',
      '#9d9d9d',
      '#ececec',
      '#dedede',
      '#d0d0d0',
      '#c2c2c2',
    ],
  }),
];

/** @returns {DiagramTheme | undefined} */
export function themeById(id) {
  if (!id) return undefined;
  return themes.find((item) => item.id === String(id).toLowerCase());
}

/** @returns {DiagramTheme} */
function theme(id, rest) {
  return { ...rest, id };
}
