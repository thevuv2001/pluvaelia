/**
 * Lines of a diagram language are declared as patterns instead of written as regular expressions:
 *
 * `lane <id> [as <label:text>]`
 *
 * A plain word stands for itself in any case, `a|b` for one of several words, `<name:type>` for a
 * value, and `[...]` for a part that may be left out.
 */
const VALUE: Record<string, string> = {
  /** A short name, or any words in double quotes. */
  id: String.raw`"[^"]+"|[^\s:"@#>]+`,
  /** The name of a step, behind an at sign. */
  name: String.raw`[\p{L}_][\p{L}\p{N}_-]*`,
  text: String.raw`\S(?:.*?\S)?`,
  /** Words that must stand in double quotes. */
  quoted: String.raw`"[^"]*"`,
  side: 'left|right',
};

const WORD = /^[\p{L}\p{N}]/u;
const TOKEN = /\[|\]|<(\w+)(?::(\w+))?>|[^\s<[\]]+/gu;

const escape = (text: string) => text.replace(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);

export type Values = Record<string, string | undefined>;
export type Matcher = (text: string) => Values | undefined;

/** `"Billing team"` without its quotes. */
export const unquote = (text: string): string => text.trim().replace(/^"(.*)"$/s, '$1');

export const compile = (pattern: string): Matcher => {
  const names: string[] = [];
  let source = '';
  /** Whether the last piece ends in a letter, so that the next one needs a space. */
  let solid: boolean | undefined;
  /** An optional part at the start carries the space behind it, not the one before it. */
  let leading = false;
  const gap = (next: boolean) =>
    solid === undefined ? '' : solid && next ? String.raw`\s+` : String.raw`\s*`;
  for (const token of pattern.matchAll(TOKEN)) {
    const [text, name, type] = token;
    if (text === '[') {
      leading = solid === undefined;
      source += '(?:';
      continue;
    }
    if (text === ']') {
      source += leading ? String.raw`\s+)?` : ')?';
      if (leading) {
        solid = undefined;
      }
      leading = false;
      continue;
    }
    if (name) {
      names.push(name);
      source += `${gap(true)}(${VALUE[type ?? name] ?? VALUE.id})`;
      solid = true;
      continue;
    }
    const isWord = WORD.test(text);
    source += `${gap(isWord)}(?:${isWord ? text.split('|').map(escape).join('|') : escape(text)})`;
    solid = isWord;
  }
  const regex = new RegExp(`^${source}$`, 'iu');
  return (text) => {
    const match = regex.exec(text);
    if (!match) {
      return undefined;
    }
    return Object.fromEntries(
      names.map((name, i) => [name, match[i + 1] && unquote(match[i + 1])])
    );
  };
};
