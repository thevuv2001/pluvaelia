import sansUnicode from '@fontsource/be-vietnam-pro/unicode.json';
import monoUnicode from '@fontsource/jetbrains-mono/unicode.json';
import serifUnicode from '@fontsource/noto-serif/unicode.json';
import handUnicode from '@fontsource/patrick-hand/unicode.json';
import sans400 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-400-normal.woff2';
import sans400x from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-ext-400-normal.woff2';
import sans400v from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-400-normal.woff2';
import sans700 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-700-normal.woff2';
import sans700x from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-ext-700-normal.woff2';
import sans700v from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-700-normal.woff2';
import mono400 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2';
import mono400x from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-400-normal.woff2';
import mono400v from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-400-normal.woff2';
import mono700 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2';
import mono700x from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-700-normal.woff2';
import mono700v from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-700-normal.woff2';
import serif400 from '@fontsource/noto-serif/files/noto-serif-latin-400-normal.woff2';
import serif400x from '@fontsource/noto-serif/files/noto-serif-latin-ext-400-normal.woff2';
import serif400v from '@fontsource/noto-serif/files/noto-serif-vietnamese-400-normal.woff2';
import serif700 from '@fontsource/noto-serif/files/noto-serif-latin-700-normal.woff2';
import serif700x from '@fontsource/noto-serif/files/noto-serif-latin-ext-700-normal.woff2';
import serif700v from '@fontsource/noto-serif/files/noto-serif-vietnamese-700-normal.woff2';
import hand400 from '@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2';
import hand400x from '@fontsource/patrick-hand/files/patrick-hand-latin-ext-400-normal.woff2';
import hand400v from '@fontsource/patrick-hand/files/patrick-hand-vietnamese-400-normal.woff2';

interface Face {
  family: string;
  weight: string;
  range: string;
  url: string;
}

type Ranges = Record<'latin' | 'latin-ext' | 'vietnamese', string>;

function faces(family: string, weight: string, ranges: Ranges, urls: [string, string, string]) {
  const [latin, extended, vietnamese] = urls;
  // Where two ranges share a letter the later face wins, so the smaller files come last.
  return [
    { family, weight, range: ranges['latin-ext'], url: extended },
    { family, weight, range: ranges.vietnamese, url: vietnamese },
    { family, weight, range: ranges.latin, url: latin },
  ];
}

/**
 * The themes name fonts of Windows, which a server does not have. Open fonts take those names here,
 * so an image is the same on every server, and an SVG that carries them the same on every screen.
 */
const all: Face[] = [
  ...faces('Segoe UI', '400', sansUnicode, [sans400, sans400x, sans400v]),
  ...faces('Segoe UI', '700', sansUnicode, [sans700, sans700x, sans700v]),
  ...faces('Consolas', '400', monoUnicode, [mono400, mono400x, mono400v]),
  ...faces('Consolas', '700', monoUnicode, [mono700, mono700x, mono700v]),
  ...faces('Georgia', '400', serifUnicode, [serif400, serif400x, serif400v]),
  ...faces('Georgia', '700', serifUnicode, [serif700, serif700x, serif700v]),
  ...faces('Segoe Print', '400', handUnicode, [hand400, hand400x, hand400v]),
];

export async function loadFonts() {
  await Promise.all(
    all.map(async ({ family, weight, range, url }) => {
      const face = new FontFace(family, `url(${url})`, { weight, unicodeRange: range });
      document.fonts.add(await face.load());
    })
  );
}

function covers(range: string, points: Set<number>) {
  const spans = range.split(',').map((part) => {
    const [from, to = from] = part.trim().slice(2).split('-');
    return [parseInt(from, 16), parseInt(to, 16)];
  });
  return [...points].some((point) => spans.some(([from, to]) => point >= from && point <= to));
}

/** The letters that a drawing writes, for each font and weight. */
function lettersOf(svg: SVGSVGElement) {
  const letters = new Map<string, { stack: string; weight: string; points: Set<number> }>();
  const walker = document.createTreeWalker(svg, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    const text = walker.currentNode.nodeValue ?? '';
    if (!parent || !text.trim() || parent.closest('style')) continue;
    const { fontFamily: stack, fontWeight } = getComputedStyle(parent);
    const weight = Number(fontWeight) >= 600 ? '700' : '400';
    const key = `${weight} ${stack}`;
    const entry = letters.get(key) ?? { stack, weight, points: new Set<number>() };
    for (const letter of text) entry.points.add(letter.codePointAt(0)!);
    letters.set(key, entry);
  }
  return letters.values();
}

/** The font rules that the text of a drawing needs. */
export function fontRules(svg: SVGSVGElement) {
  const needed = new Set<Face>();
  for (const { stack, weight, points } of lettersOf(svg)) {
    const family = all.find((face) => stack.includes(face.family))?.family;
    const own = all.filter((face) => face.family === family);
    const sameWeight = own.filter((face) => face.weight === weight);
    for (const face of sameWeight.length ? sameWeight : own) {
      if (covers(face.range, points)) needed.add(face);
    }
  }
  return [...needed]
    .map(
      ({ family, weight, range, url }) =>
        `@font-face{font-family:"${family}";font-weight:${weight};unicode-range:${range};src:url(${url}) format("woff2")}`
    )
    .join('');
}
