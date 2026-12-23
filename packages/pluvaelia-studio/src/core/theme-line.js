/* cspell:disable */
import { themeById } from './themes.js';

const themeLine = /^((?:\s|\/\/[^\n]*\n)*)!theme\s+([A-Za-z0-9-]+)\s*\n?/i;

/** Takes the !theme line off the code. `unknown` holds a theme name that Pluvaelia does not have. */
export function splitTheme(code) {
  const match = themeLine.exec(code);
  if (!match) return { code, theme: null, unknown: null };
  const theme = themeById(match[2]) ?? null;
  if (!theme) return { code, theme: null, unknown: match[2] };
  return { code: code.slice(match[0].length), theme, unknown: null };
}

/** The code with its !theme line set, and every other line kept. */
export function withTheme(code, themeId) {
  const without = code.replace(themeLine, '$1');
  return `!theme ${themeId}\n${without.replace(/^\n/, '')}`;
}
