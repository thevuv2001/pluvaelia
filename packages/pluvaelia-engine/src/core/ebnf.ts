/* cspell:disable */
import type { Rail } from './rails.js';
import { loopOf, RailError, rowOf } from './rails.js';

const TOKEN =
  /\s+|"[^"]*"|'[^']*'|(?<=^|[\s([{|])\?[^?]+\?|\.\.|\d+(?=\s*\*)|[\p{L}_][\p{L}\p{N}_-]*|[()*+,=?[\]{|}]/uy;

/**
 * `sign digit+ [ "." digit+ ] ( "a" | "b" ) { name } 3 * digit ? any letter ?`
 */
export const readEbnf = (source: string): Rail => {
  const tokens: { text: string; at: number }[] = [];
  for (let at = 0; at < source.length; ) {
    TOKEN.lastIndex = at;
    const [text] = TOKEN.exec(source) ?? [];
    if (text === undefined) {
      throw new RailError(`The sign ${source[at]} is not known.`, at);
    }
    if (text.trim() && text !== ',') {
      tokens.push({ text, at });
    }
    at += text.length;
  }
  let i = 0;
  const peek = () => tokens[i]?.text ?? '';
  const close = (sign: string, open: number) => {
    if (peek() !== sign) {
      throw new RailError(`A closing ${sign} is missing.`, open);
    }
    i++;
  };
  const choice = (): Rail => {
    const parts = [row()];
    while (peek() === '|') {
      i++;
      parts.push(row());
    }
    return parts.length === 1 ? parts[0] : { type: 'choice', parts };
  };
  const row = (): Rail => {
    const parts: Rail[] = [];
    while (peek() && !'|)]}'.includes(peek())) {
      parts.push(repeated());
    }
    return rowOf(parts);
  };
  const repeated = (): Rail => {
    let count: number | undefined;
    if (/^\d+$/.test(peek())) {
      count = Number(peek());
      i += 2;
    }
    let part = atom();
    while (/^[*+?]$/.test(peek())) {
      const sign = tokens[i++].text;
      part = loopOf(part, sign === '+' ? 1 : 0, sign === '?' ? 1 : Infinity);
    }
    return count === undefined ? part : loopOf(part, count, count);
  };
  const atom = (): Rail => {
    const { text, at } = tokens[i++] ?? { text: '', at: source.length };
    if (text === '(') {
      const part = choice();
      close(')', at);
      return part;
    }
    if (text === '[') {
      const part = choice();
      close(']', at);
      return { type: 'maybe', part };
    }
    if (text === '{') {
      const part = choice();
      close('}', at);
      return loopOf(part, 0, Infinity);
    }
    if (/^["']/.test(text)) {
      const word = text.slice(1, -1);
      const next = tokens[i + 1]?.text;
      if (peek() === '..' && next && /^["']/.test(next)) {
        i += 2;
        return { type: 'word', text: `${word} … ${next.slice(1, -1)}` };
      }
      return { type: 'word', text: word };
    }
    if (/^\?./.test(text)) {
      return { type: 'remark', text: text.slice(1, -1).trim() };
    }
    if (/^[\p{L}_]/u.test(text)) {
      return { type: 'name', text };
    }
    throw new RailError(
      text ? `The sign ${text} is in the wrong place.` : 'The rule ends too early.',
      at
    );
  };
  const rail = choice();
  if (i < tokens.length) {
    throw new RailError(`The sign ${peek()} has no opening sign.`, tokens[i].at);
  }
  return rail;
};
