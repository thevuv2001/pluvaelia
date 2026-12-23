import type { FlowBox, FlowGroup, NodeShape } from '../core/flow.js';
import type { TextBlock } from './text.js';
import { drawText, layText, round } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

/** What a shape or a frame needs to know about an element. */
export interface Face {
  label: string;
  /** Stands above the name in guillemets. */
  stereotype?: string;
  /** Technology, address or another short remark. */
  remark?: string;
  about?: string;
  color?: string;
  icon?: string;
  /** Lines below the name, in parts that are parted by a line. */
  parts: { text: string; line: number }[][];
  isItalic?: boolean;
  isUnderlined?: boolean;
  /** Drawn in a quieter way, such as a system of somebody else. */
  isOutside?: boolean;
  /** The diagram runs from left to right. */
  isAcross?: boolean;
}

const pen = (theme: Theme, width = 1.25) =>
  `stroke="${theme.border}" stroke-width="${width}" stroke-linejoin="round"`;
const rect = (x: number, y: number, w: number, h: number, fill: string, look: string, rx = 0) =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}" ${look}/>`;
const shapePath = (d: string, fill: string, look: string) =>
  `<path d="${d}" fill="${fill}" ${look}/>`;

const styled = ({ label, isItalic, isUnderlined }: Face) => {
  const text = isItalic ? `<i>${label}</i>` : label;
  return isUnderlined ? `<u>${text}</u>` : text;
};

/** The words of an element: stereotype, name, remark and description. */
const wordsOf = (face: Face, limit = 210): TextBlock[] =>
  [
    face.stereotype ? layText(`«${face.stereotype}»`, { size: 11.5, limit }) : undefined,
    layText(styled(face), { bold: true, limit }),
    face.remark ? layText(`[${face.remark}]`, { size: 11.5, limit }) : undefined,
    face.about ? layText(face.about, { size: 12, limit }) : undefined,
  ].filter((block) => block !== undefined);

const heightOf = (blocks: TextBlock[]) => blocks.reduce((sum, { height }) => sum + height, 0);
const widthOf = (blocks: TextBlock[]) => Math.max(0, ...blocks.map(({ width }) => width));
const drawWords = (
  blocks: TextBlock[],
  x: number,
  top: number,
  color: string,
  halo?: string,
  anchor?: 'start' | 'middle'
) => {
  let y = top;
  return blocks
    .map((block) => {
      const drawn = drawText(block, x, y, color, { halo, anchor });
      y += block.height;
      return drawn;
    })
    .join('');
};

export type ShapeOf = (face: Face) => NodeShape;

/** A figure in a corner of a box. */
type Mark = (x: number, y: number, ink: string, paper: string) => string;
const line = (ink: string) =>
  `fill="none" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;
const at = (x: number, y: number) => `transform="translate(${round(x)} ${round(y)})"`;

export const marks: Record<string, Mark> = {
  component: (x, y, ink, paper) =>
    `<g ${at(x, y)} fill="${paper}" stroke="${ink}" stroke-width="1.1"><path d="M-4 -7h11v14h-11z"/><path d="M-7 -4.500h6v3.500h-6zM-7 1h6v3.500h-6z"/></g>`,
  artifact: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M-5 -7h6.500l3.500 3.500v10.500h-10zM1.500 -7v3.500h3.500"/>`,
  actor: (x, y, ink) =>
    `<g ${at(x, y)} ${line(ink)}><circle cy="-4.500" r="2.500"/><path d="M0 -2v5M-4 0h8M0 3l-3.500 4.500M0 3l3.500 4.500"/></g>`,
  role: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M4 -3.500h-8a2 3.500 0 0 0 0 7h8M4 -3.500a2 3.500 0 0 1 0 7a2 3.500 0 0 1 0 -7"/>`,
  process: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M-7 -2.500h8v-3l6 5.500l-6 5.500v-3h-8z"/>`,
  function: (x, y, ink) => `<path ${at(x, y)} ${line(ink)} d="M-5 7v-10l5 -4l5 4v10l-5 -4z"/>`,
  service: (x, y, ink) =>
    `<rect ${at(x, y)} ${line(ink)} x="-7" y="-4" width="14" height="8" rx="4"/>`,
  event: (x, y, ink) => `<path ${at(x, y)} ${line(ink)} d="M-7 -4h10a4 4 0 0 1 0 8h-10l3 -4z"/>`,
  object: (x, y, ink) => `<path ${at(x, y)} ${line(ink)} d="M-7 -5h14v10h-14zM-7 -2h14"/>`,
  interface: (x, y, ink) =>
    `<g ${at(x, y)} ${line(ink)}><circle cx="3" r="4"/><path d="M-7 0h6"/></g>`,
  node: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M-6 -3h9v9h-9zM-6 -3l3 -3h9v9l-3 3M3 -3l3 -3"/>`,
  device: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M-6 -6h12v8h-12zM-6 2l-1.500 4h15l-1.500 -4"/>`,
  software: (x, y, ink) =>
    `<g ${at(x, y)} ${line(ink)}><circle cx="-1" cy="1" r="5"/><path d="M1 -4a5 5 0 0 1 3 8"/></g>`,
  goal: (x, y, ink) =>
    `<g ${at(x, y)} ${line(ink)}><circle r="6.500"/><circle r="4"/><circle r="1.200"/></g>`,
  requirement: (x, y, ink) => `<path ${at(x, y)} ${line(ink)} d="M-4 -4.500h11l-3 9h-11z"/>`,
  driver: (x, y, ink) =>
    `<g ${at(x, y)} ${line(ink)}><circle r="5"/><path d="M-7.500 0h15M0 -7.500v15M-5 -5l10 10M5 -5l-10 10"/></g>`,
  capability: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M-6 2h4v4h-4zM-2 -2h4v8h-4zM2 -6h4v12h-4z"/>`,
  package: (x, y, ink) => `<path ${at(x, y)} ${line(ink)} d="M-7 -5h6v3h8v8h-14zM-7 -2h6"/>`,
  tool: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M5.500 -6.500a4 4 0 0 0 -5 5l-7 7l2 2l7 -7a4 4 0 0 0 5 -5l-2.500 2.500l-2 -2z"/>`,
  task: (x, y, ink) =>
    `<path ${at(x, y)} ${line(ink)} d="M-6 -6h12v12h-12zM-3 0l2.500 2.500l4 -5"/>`,
  agent: (x, y, ink) =>
    `<g ${at(x, y)} ${line(ink)}><rect x="-6" y="-3.500" width="12" height="9.500" rx="2"/><path d="M0 -3.500v-3M-2.500 0v1.500M2.500 0v1.500"/></g>`,
  action: (x, y, ink) => `<path ${at(x, y)} ${line(ink)} d="M1 -7l-6 8h4l-1 6l6 -8h-4z"/>`,
};

/** The big pictures of an architecture. */
export const pictures: Record<string, (ink: string, paper: string) => string> = {
  cloud: (ink, paper) =>
    `<path d="M-13 9a7 7 0 0 1 -1 -14a10 10 0 0 1 19 -3a8.500 8.500 0 0 1 8 17z" fill="${paper}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`,
  database: (ink, paper) =>
    `<path d="M-12 -10v20a12 4.500 0 0 0 24 0v-20" fill="${paper}" stroke="${ink}" stroke-width="1.6"/><path d="M-12 0a12 4.500 0 0 0 24 0" fill="none" stroke="${ink}" stroke-width="1.6"/><ellipse cy="-10" rx="12" ry="4.500" fill="${paper}" stroke="${ink}" stroke-width="1.6"/>`,
  disk: (ink, paper) =>
    `<rect x="-11" y="-15" width="22" height="30" rx="2.500" fill="${paper}" stroke="${ink}" stroke-width="1.6"/><circle cy="-4" r="7.500" fill="none" stroke="${ink}" stroke-width="1.6"/><circle cy="-4" r="1.600" fill="${ink}"/><path d="M-6 10h7" stroke="${ink}" stroke-width="1.6"/>`,
  internet: (ink, paper) =>
    `<circle r="14" fill="${paper}" stroke="${ink}" stroke-width="1.6"/><path d="M-14 0h28M0 -14a18 18 0 0 1 0 28a18 18 0 0 1 0 -28M-12 -7h24M-12 7h24" fill="none" stroke="${ink}" stroke-width="1.3"/>`,
  server: (ink, paper) =>
    `<path d="M-14 -13h28v8h-28zM-14 -4h28v8h-28zM-14 5h28v8h-28z" fill="${paper}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-10 -9h2M-10 0h2M-10 9h2M-4 -9h13M-4 0h13M-4 9h13" stroke="${ink}" stroke-width="1.5"/>`,
  person: (ink, paper) =>
    `<circle cy="-7" r="6.500" fill="${paper}" stroke="${ink}" stroke-width="1.6"/><path d="M-13 14v-3a9 8 0 0 1 9 -8h8a9 8 0 0 1 9 8v3z" fill="${paper}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`,
  phone: (ink, paper) =>
    `<rect x="-9" y="-15" width="18" height="30" rx="3" fill="${paper}" stroke="${ink}" stroke-width="1.6"/><path d="M-9 -10h18M-9 9h18M-1.500 12h3" stroke="${ink}" stroke-width="1.5" fill="none"/>`,
  queue: (ink, paper) =>
    `<path d="M-15 -7h30v14h-30zM-7 -7v14M0 -7v14M7 -7v14" fill="${paper}" stroke="${ink}" stroke-width="1.6"/>`,
  router: (ink, paper) =>
    `<ellipse rx="15" ry="9" fill="${paper}" stroke="${ink}" stroke-width="1.6"/><path d="M-9 0h6M3 0h6M0 -6v4M0 2v4M-6 -2.500l-3 2.500l3 2.500M6 -2.500l3 2.500l-3 2.500" fill="none" stroke="${ink}" stroke-width="1.4"/>`,
  firewall: (ink, paper) =>
    `<path d="M-14 -11h28v22h-28zM-14 -4h28M-14 3h28M-5 -11v7M5 -11v7M0 -4v7M-9 -4v7M9 -4v7M-5 3v8M5 3v8" fill="${paper}" stroke="${ink}" stroke-width="1.4"/>`,
};

interface BoxLook {
  /** Room around the words. */
  padX?: number;
  padY?: number;
  minWidth?: number;
  minHeight?: number;
  mark?: Mark;
  /** Draws the outline into the box. */
  draw: (x: number, y: number, w: number, h: number, fill: string, look: string) => string;
  /** Moves the words down. */
  shiftY?: number;
  outline?: NodeShape['outline'];
}

const box =
  ({
    padX = 17,
    padY = 11,
    minWidth = 96,
    minHeight = 42,
    mark,
    draw,
    shiftY = 0,
    outline,
  }: BoxLook): ShapeOf =>
  (face) => {
    const words = wordsOf(face);
    const width = Math.max(minWidth, widthOf(words) + padX * 2 + (mark ? 26 : 0));
    const height = Math.max(minHeight, heightOf(words) + padY * 2 + Math.abs(shiftY));
    return {
      width,
      height,
      outline,
      draw: (x, y, theme) => {
        const fill = face.color ?? (face.isOutside ? theme.paper : theme.node);
        const ink = textOn(face.color, theme);
        const look = pen(theme) + (face.isOutside ? ' stroke-dasharray="6 3"' : '');
        return (
          draw(x - width / 2, y - height / 2, width, height, fill, look) +
          (mark?.(x + width / 2 - 14, y - height / 2 + 13, ink, fill) ?? '') +
          drawWords(words, x, y - heightOf(words) / 2 + shiftY, ink)
        );
      },
    };
  };

export const plainBox = (mark?: string, rx = 0): ShapeOf =>
  box({
    mark: mark ? marks[mark] : undefined,
    draw: (x, y, w, h, fill, look) => rect(x, y, w, h, fill, look, rx),
  });

export const drum: ShapeOf = box({
  shiftY: 6,
  draw: (x, y, w, h, fill, look) =>
    shapePath(
      `M${round(x)} ${round(y + 7)}v${round(h - 14)}a${round(w / 2)} 7 0 0 0 ${round(w)} 0v${round(14 - h)}a${round(w / 2)} 7 0 0 0 ${round(-w)} 0a${round(w / 2)} 7 0 0 0 ${round(w)} 0`,
      fill,
      look
    ),
});

/** A drum that lies on its side. */
export const queue: ShapeOf = box({
  padX: 24,
  draw: (x, y, w, h, fill, look) =>
    shapePath(
      `M${round(x + 8)} ${round(y)}h${round(w - 16)}a8 ${round(h / 2)} 0 0 1 0 ${round(h)}h${round(16 - w)}a8 ${round(h / 2)} 0 0 1 0 ${round(-h)}M${round(x + w - 8)} ${round(y)}a8 ${round(h / 2)} 0 0 0 0 ${round(h)}`,
      fill,
      look
    ),
});

/** Open at both sides, for a store of data. */
export const openBox: ShapeOf = box({
  draw: (x, y, w, h, fill, look) =>
    rect(x, y, w, h, fill, 'stroke="none"') +
    `<path d="M${round(x)} ${round(y)}h${round(w)}M${round(x)} ${round(y + h)}h${round(w)}" fill="none" ${look}/>`,
});

export const cube: ShapeOf = (face) => {
  const flat = plainBox()(face);
  const width = flat.width + 10;
  const height = flat.height + 10;
  return {
    width,
    height,
    draw: (x, y, theme) =>
      drawCube(x - width / 2, y - height / 2, width, height, face, theme) +
      drawWords(
        wordsOf(face),
        x - 5,
        y + 5 - heightOf(wordsOf(face)) / 2,
        textOn(face.color, theme)
      ),
  };
};

const drawCube = (x: number, y: number, w: number, h: number, face: Face, theme: Theme) => {
  const fill = face.color ?? theme.node;
  const [W, H] = [round(w - 10), round(h - 10)];
  return shapePath(
    `M${round(x)} ${round(y + 10)}l10 -10h${W}v${H}l-10 10h${-W}zM${round(x)} ${round(y + 10)}h${W}v${H}M${round(x + W)} ${round(y + 10)}l10 -10`,
    fill,
    pen(theme)
  );
};

export const oval: ShapeOf = (face) => {
  const words = wordsOf(face, 150);
  const width = Math.max(110, widthOf(words) * 1.2 + 40);
  const height = Math.max(48, heightOf(words) * 1.35 + 22);
  return {
    width,
    height,
    outline: 'oval',
    draw: (x, y, theme) =>
      `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(width / 2)}" ry="${round(height / 2)}" fill="${face.color ?? theme.node}" ${pen(theme)}/>` +
      drawWords(words, x, y - heightOf(words) / 2, textOn(face.color, theme)),
  };
};

/** Something drawn above its name. */
const figure =
  (
    tall: number,
    wide: number,
    draw: (x: number, y: number, face: Face, theme: Theme) => string
  ): ShapeOf =>
  (face) => {
    const words = wordsOf(face, 150);
    const width = Math.max(wide, widthOf(words) + 8);
    const height = tall + heightOf(words) + 4;
    return {
      width,
      height,
      inner: { width: wide, height },
      draw: (x, y, theme) =>
        draw(x, y - height / 2, face, theme) +
        drawWords(words, x, y - height / 2 + tall + 4, theme.text),
    };
  };

export const actor = figure(50, 40, (x, y, face, theme) => {
  const look = `fill="${face.color ?? theme.paper}" stroke="${theme.ink}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"`;
  return `<g ${at(x, y)} ${look}><circle cy="9" r="8"/><path fill="none" d="M0 17v16M-14 23h28M0 33l-11 15M0 33l11 15"/></g>`;
});

export const ball = figure(24, 30, (x, y, face, theme) => {
  return `<circle cx="${round(x)}" cy="${round(y + 12)}" r="11" fill="${face.color ?? theme.paper}" stroke="${theme.ink}" stroke-width="1.25"/>`;
});

/** The picture named by the remark, or a plain box when there is none. */
export const pictured: ShapeOf = (face) => {
  const picture = pictures[face.icon ?? ''];
  return picture
    ? figure(
        40,
        64,
        (x, y, _, theme) =>
          `<g ${at(x, y + 20)}>${picture(theme.ink, face.color ?? theme.node)}</g>`
      )(face)
    : plainBox(undefined, 6)(face);
};

export const person: ShapeOf = (face) => {
  const words = wordsOf(face);
  const width = Math.max(120, widthOf(words) + 34);
  const height = heightOf(words) + 48;
  return {
    width,
    height,
    draw: (x, y, theme) => {
      const fill = face.color ?? (face.isOutside ? theme.paper : theme.node);
      const top = y - height / 2;
      const look = pen(theme) + (face.isOutside ? ' stroke-dasharray="6 3"' : '');
      return (
        rect(x - width / 2, top + 24, width, height - 24, fill, look, 12) +
        `<circle cx="${round(x)}" cy="${round(top + 16)}" r="15" fill="${fill}" ${look}/>` +
        drawWords(words, x, top + 39, textOn(face.color, theme))
      );
    },
  };
};

export const junction: ShapeOf = () => ({
  width: 12,
  height: 12,
  outline: 'diamond',
  draw: (x, y, theme) => `<circle cx="${round(x)}" cy="${round(y)}" r="5" fill="${theme.ink}"/>`,
});

/** A small round sign without words, such as the start of a state machine. */
export const roundSign =
  (size: number, draw: (theme: Theme, face: Face) => string): ShapeOf =>
  (face) => ({
    width: size,
    height: size,
    outline: 'diamond',
    draw: (x, y, theme) => `<g ${at(x, y)}>${draw(theme, face)}</g>`,
  });

export const barShape: ShapeOf = (face) => {
  const [width, height] = face.isAcross ? [6, 90] : [90, 6];
  return {
    width,
    height,
    draw: (x, y, theme) =>
      rect(
        x - width / 2,
        y - height / 2,
        width,
        height,
        face.color ?? theme.ink,
        'stroke="none"',
        2
      ),
  };
};

export const diamond: ShapeOf = (face) => {
  const words = face.label ? wordsOf(face, 130) : [];
  const [w, h] = [widthOf(words), heightOf(words)];
  const width = Math.max(34, w > 0 ? (w + h) * 1.3 + 14 : 0);
  const height = Math.max(34, w > 0 ? h * 2.1 + 24 : 0);
  return {
    width,
    height,
    outline: 'diamond',
    draw: (x, y, theme) =>
      shapePath(
        `M${round(x)} ${round(y - height / 2)}l${round(width / 2)} ${round(height / 2)}l${round(-width / 2)} ${round(height / 2)}l${round(-width / 2)} ${round(-height / 2)}z`,
        face.color ?? theme.node,
        pen(theme)
      ) + drawWords(words, x, y - h / 2, textOn(face.color, theme)),
  };
};

export const documentShape: ShapeOf = box({
  shiftY: -4,
  draw: (x, y, w, h, fill, look) =>
    shapePath(
      `M${round(x)} ${round(y)}h${round(w)}v${round(h - 6)}c${round(-w / 4)} -10 ${round(-w / 4)} -4 ${round(-w / 2)} 0s${round(-w / 4)} 10 ${round(-w / 2)} 0z`,
      fill,
      look
    ),
});

export const slanted: ShapeOf = box({
  padX: 26,
  draw: (x, y, w, h, fill, look) =>
    shapePath(
      `M${round(x + 12)} ${round(y)}h${round(w - 12)}l-12 ${round(h)}h${round(12 - w)}z`,
      fill,
      look
    ),
});

export const noteShape: ShapeOf = (face) => {
  const text = layText(face.label, { size: 12.5, limit: 190 });
  const width = text.width + 28;
  const height = text.height + 16;
  return {
    width,
    height,
    draw: (x, y, theme) => {
      const [l, t] = [round(x - width / 2), round(y - height / 2)];
      return (
        shapePath(
          `M${l} ${t}h${round(width - 9)}l9 9v${round(height - 9)}h${round(-width)}zM${round(l + width - 9)} ${t}v9h9`,
          face.color ?? theme.soft,
          pen(theme, 1)
        ) + drawText(text, l + 11, t + 8, textOn(face.color, theme), { anchor: 'start' })
      );
    },
  };
};

/** A name with compartments below it, as for a class. Empty ones are left out. */
export const compartments =
  (rx = 0, mark?: string): ShapeOf =>
  (face) => {
    const words = wordsOf(face, 260);
    const parts = face.parts
      .filter((part) => part.length > 0)
      .map((part) =>
        part.map(({ text, line: number }) => ({
          number,
          text: layText(text, { size: 12.5, limit: 300 }),
        }))
      );
    const rows = parts.flat();
    const head = heightOf(words) + 18;
    const tallOf = (part: (typeof parts)[number]) =>
      part.reduce((sum, { text }) => sum + text.height + 2, 10);
    const sign = mark ? marks[mark] : undefined;
    const width = Math.max(
      110,
      widthOf(words) + 32 + (sign ? 24 : 0),
      ...rows.map(({ text }) => text.width + 24)
    );
    const height = Math.max(42, head + parts.reduce((sum, part) => sum + tallOf(part), 0));
    return {
      width,
      height,
      draw: (x, y, theme) => {
        const [left, top] = [x - width / 2, y - height / 2];
        const ink = textOn(face.color, theme);
        const isTinted = parts.length > 0;
        const headFill = face.color ?? theme.node;
        const drawn = [
          rect(left, top, width, height, isTinted ? theme.paper : headFill, pen(theme), rx),
        ];
        if (isTinted) {
          const r = rx;
          drawn.push(
            shapePath(
              `M${round(left)} ${round(top + head)}v${round(r - head)}a${r} ${r} 0 0 1 ${r} ${-r}h${round(width - r * 2)}a${r} ${r} 0 0 1 ${r} ${r}v${round(head - r)}z`,
              headFill,
              pen(theme)
            )
          );
        }
        const middle = parts.length > 0 ? top + 9 : y - heightOf(words) / 2;
        drawn.push(
          sign?.(left + width - 14, top + 13, ink, headFill) ?? '',
          drawWords(words, x, middle, ink)
        );
        let rowTop = top + head;
        for (const [p, part] of parts.entries()) {
          if (p > 0) {
            drawn.push(
              `<path d="M${round(left)} ${round(rowTop)}h${round(width)}" ${pen(theme)}/>`
            );
          }
          let lineTop = rowTop + 5;
          for (const { text, number } of part) {
            drawn.push(
              `<g data-line="${number}">${drawText(text, left + 12, lineTop + 1, theme.text, { anchor: 'start' })}</g>`
            );
            lineTop += text.height + 2;
          }
          rowTop += tallOf(part);
        }
        return drawn.join('');
      },
    };
  };

export type FrameOf = (face: Face) => NonNullable<FlowGroup['frame']>;

const frameWords = (face: Face) => [
  ...wordsOf({ ...face, about: undefined }, 360),
  ...(face.about ? [layText(face.about, { size: 12, limit: 360 })] : []),
];

/** The name stands inside, at the top. */
export const boxFrame =
  ({
    rx = 0,
    dash = '',
    isCentered = true,
    mark,
    isHeader = false,
  }: {
    rx?: number;
    dash?: string;
    isCentered?: boolean;
    mark?: string;
    isHeader?: boolean;
  } = {}): FrameOf =>
  (face) => {
    const words = frameWords(face);
    const head = heightOf(words) + (isHeader ? 12 : 4);
    return {
      head,
      width: widthOf(words) + 32 + (mark ? 26 : 0),
      draw: ({ x, y, width, height }, theme) => {
        const look = pen(theme) + (dash ? ` stroke-dasharray="${dash}"` : '');
        const ink = textOn(face.color, theme);
        const parts = [rect(x, y, width, height, face.color ?? 'none', look, rx)];
        if (isHeader) {
          parts.push(`<path d="M${round(x)} ${round(y + head)}h${round(width)}" ${pen(theme)}/>`);
        }
        parts.push(
          marks[mark ?? '']?.(x + width - 14, y + 13, ink, face.color ?? theme.paper) ?? ''
        );
        return parts.join('');
      },
      name: ({ x, y, width }, theme) =>
        drawWords(
          words,
          isCentered ? x + width / 2 : x + 12,
          y + 6,
          textOn(face.color, theme),
          face.color ?? theme.paper,
          isCentered ? 'middle' : 'start'
        ),
    };
  };

/** A folder with its name on the tab. */
export const folderFrame: FrameOf = (face) => {
  const words = frameWords(face);
  const tab = widthOf(words) + 24;
  const head = heightOf(words) + 8;
  return {
    head: head + 2,
    width: tab + 24,
    tab: { width: tab, height: head },
    draw: ({ x, y, width, height }, theme) =>
      shapePath(
        `M${round(x)} ${round(y)}h${round(tab)}v${round(head)}h${round(width - tab)}v${round(height - head)}h${round(-width)}zM${round(x)} ${round(y + head)}h${round(tab)}`,
        face.color ?? 'none',
        pen(theme)
      ) + drawWords(words, x + tab / 2, y + 4, textOn(face.color, theme)),
  };
};

/** A folder without anything in it. */
export const folder: ShapeOf = (face) => {
  const words = wordsOf(face);
  const width = Math.max(110, widthOf(words) + 36);
  const height = heightOf(words) + 36;
  return {
    width,
    height,
    draw: (x, y, theme) => {
      const [l, t] = [round(x - width / 2), round(y - height / 2)];
      return (
        shapePath(
          `M${l} ${t}h${round(width * 0.4)}v12h${round(width * 0.6)}v${round(height - 12)}h${round(-width)}zM${l} ${round(t + 12)}h${round(width * 0.4)}`,
          face.color ?? theme.node,
          pen(theme)
        ) + drawWords(words, x, y + 6 - heightOf(words) / 2, textOn(face.color, theme))
      );
    },
  };
};

export const cubeFrame: FrameOf = (face) => {
  const words = frameWords(face);
  return {
    head: heightOf(words) + 14,
    width: widthOf(words) + 40,
    draw: ({ x, y, width, height }: FlowBox, theme) =>
      drawCube(x, y, width + 10, height, { ...face, color: face.color ?? 'none' }, theme),
    name: ({ x, y, width }, theme) =>
      drawWords(words, x + width / 2, y + 15, textOn(face.color, theme), face.color ?? theme.paper),
  };
};

/** Regions of a state stand beside each other, parted by a dashed line. */
export const regionFrame: FrameOf = () => ({
  head: 0,
  width: 0,
  draw: ({ x, y, width, height }, theme) =>
    rect(x, y, width, height, 'none', `${pen(theme, 1)} stroke-dasharray="5 4"`, 6),
});
