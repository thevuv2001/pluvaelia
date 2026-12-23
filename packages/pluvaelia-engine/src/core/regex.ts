/* cspell:disable */
import type { Rail } from './rails.js';
import { loopOf, RailError, rowOf } from './rails.js';

const MOST = 12;

/** Plain words for the signs of a regular expression. */
const wordsFor = (sign: string): string | undefined =>
  ({
    '.': 'any character',
    '^': 'start of line',
    $: 'end of line',
    '\\d': 'digit',
    '\\D': 'not a digit',
    '\\w': 'letter, digit or _',
    '\\W': 'not a letter or digit',
    '\\s': 'white space',
    '\\S': 'not white space',
    '\\b': 'edge of a word',
    '\\B': 'not at the edge of a word',
    '\\n': 'new line',
    '\\t': 'tab',
    '\\r': 'carriage return',
  })[sign];

const lookFor = (sign: string): string =>
  ({
    '?=': 'followed by',
    '?!': 'not followed by',
    '?<=': 'preceded by',
    '?<!': 'not preceded by',
  })[sign]!;

/** Reads a regular expression as tracks. `useWords` writes "digit" for `\d`. */
export const readRegex = (source: string, useWords: boolean): Rail => {
  let at = 0;
  const match = (pattern: RegExp): RegExpExecArray | undefined => {
    const found = new RegExp(pattern.source, 'uy');
    found.lastIndex = at;
    const result = found.exec(source) ?? undefined;
    at += result?.[0].length ?? 0;
    return result;
  };
  const sign = (text: string): Rail => ({
    type: 'name',
    text: (useWords ? wordsFor(text) : undefined) ?? text,
  });
  const escaped = (text: string): Rail =>
    // An escaped sign stands for itself.
    /^\\[^\dA-Za-z]/.test(text) ? { type: 'word', text: text.slice(1) } : sign(text);

  const choice = (): Rail => {
    const parts = [row()];
    while (match(/\|/u)) {
      parts.push(row());
    }
    return parts.length === 1 ? parts[0] : { type: 'choice', parts };
  };
  const row = (): Rail => {
    const parts: Rail[] = [];
    let isText = false;
    while (at < source.length && !/[)|]/.test(source[at])) {
      // An escaped sign such as \+ stands for itself, so it belongs to the text too.
      const letter = match(/\\([^\dA-Za-z])|[^$()*+.?[\\\]^{|}]|[\]{}](?!\d+,?\d*\})/u);
      const own = letter?.[1] ?? letter?.[0] ?? '';
      const part: Rail = letter ? { type: 'word', text: own } : atom();
      const whole = repeated(part);
      const last = parts.at(-1);
      if (letter && whole === part && isText && last?.type === 'word') {
        last.text += own;
        continue;
      }
      isText = letter !== undefined && whole === part;
      parts.push(whole);
    }
    return rowOf(parts);
  };
  const repeated = (part: Rail): Rail => {
    const [, mark, from, comma, to] = match(/([*+?]|\{(\d+)(,?)(\d*)\})[+?]?/u) ?? [];
    if (!mark) {
      return part;
    }
    if (from === undefined) {
      return loopOf(part, mark === '+' ? 1 : 0, mark === '?' ? 1 : Infinity);
    }
    const min = Number(from);
    const max = to ? Number(to) : comma ? Infinity : min;
    if (max < min) {
      throw new RailError(`${mark} counts down.`, at);
    }
    return loopOf(part, min, max);
  };
  const atom = (): Rail => {
    const start = at;
    if (match(/\(/u)) {
      const look = match(/\?<?[!=]/u)?.[0];
      if (!look) {
        match(/\?(?:[:>]|P?<([^>]*)>|'([^']*)'|[a-z]+:)/u);
      }
      const inner = choice();
      if (!match(/\)/u)) {
        throw new RailError('A ( is never closed with ).', start);
      }
      return look
        ? { type: 'row', parts: [{ type: 'remark', text: lookFor(look) }, inner] }
        : inner;
    }
    if (match(/\[/u)) {
      return letters(start);
    }
    const escape = match(/\\(?:[Pp]\{[^}]*\}|k<[^>]*>|u[\dA-Fa-f]{4}|x[\dA-Fa-f]{2}|\d+|.)/u);
    if (escape) {
      return escaped(escape[0]);
    }
    const plain = match(/[$.^]/u);
    if (!plain) {
      throw new RailError(`There is nothing to repeat before ${source[at]}.`, at);
    }
    return sign(plain[0]);
  };
  const letters = (start: number): Rail => {
    const isNot = match(/\^/u) !== undefined;
    const parts: Rail[] = [];
    // A ] right after the opening is an ordinary letter.
    while (parts.length === 0 || !match(/\]/u)) {
      const [, from, to] =
        match(
          /(\\(?:[Pp]\{[^}]*\}|u[\dA-Fa-f]{4}|x[\dA-Fa-f]{2}|.)|\[:\^?\w+:\]|[^\\])(?:-(\\.|[^\\\]]))?/u
        ) ?? [];
      if (from === undefined) {
        throw new RailError('A [ is never closed with ].', start);
      }
      parts.push(
        to
          ? { type: 'word', text: `${from.replace(/^\\/, '')} … ${to.replace(/^\\/, '')}` }
          : from.startsWith('\\')
            ? escaped(from)
            : { type: 'word', text: from }
      );
    }
    if (isNot) {
      const inside = source.slice(start + 2, at - 1);
      return {
        type: 'name',
        text: useWords ? `any except ${inside}` : `[^${inside}]`,
      };
    }
    if (parts.length > MOST) {
      return { type: 'name', text: source.slice(start, at) };
    }
    return parts.length === 1 ? parts[0] : { type: 'choice', parts };
  };

  const rail = choice();
  if (at < source.length) {
    throw new RailError('A ) has no opening (.', at);
  }
  return rail;
};
