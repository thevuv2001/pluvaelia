import type { FlowNode } from '../core/flow.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';
import type { TextBlock } from './text.js';
import { drawText, layText, round } from './text.js';

export interface Shape {
  width: number;
  height: number;
  /** Words that stand outside of the outline, with the room they take. */
  outside?: TextBlock;
  text?: TextBlock;
  inner?: { width: number; height: number };
  outline?: 'oval' | 'diamond';
}

const isRound = (kind: string) => /event|initial|final/i.test(kind);

/** Size of a node on the screen, whatever the direction is. */
export const measure = (node: FlowNode): Shape => {
  const { kind, label } = node;
  if (node.shape) {
    return node.shape;
  }
  if (kind === 'initial' || kind === 'final' || kind === 'flowfinal') {
    return { width: 22, height: 22 };
  }
  if (isRound(kind)) {
    return {
      width: 34,
      height: 34,
      outside: label ? layText(label, { limit: 130, size: 12.5 }) : undefined,
    };
  }
  if (kind === 'gateway') {
    return {
      width: 44,
      height: 44,
      outside: label ? layText(label, { limit: 150, size: 12.5 }) : undefined,
    };
  }
  if (kind === 'merge') {
    return { width: 26, height: 26 };
  }
  if (kind === 'bar') {
    return { width: 90, height: 6 };
  }
  if (kind === 'decision') {
    const text = layText(label, { limit: 130 });
    // The words stay inside of the slanted sides.
    const width = Math.max(110, text.width * 1.35 + text.height * 1.35);
    return { width, height: Math.max(64, (text.height * width) / (width - text.width) + 14), text };
  }
  const text = layText(label, { limit: 200 });
  const extra: Record<string, [number, number]> = {
    input: [24, 0],
    send: [18, 0],
    receive: [18, 0],
    hexagon: [24, 0],
    subprocess: [16, 0],
    database: [0, 16],
    document: [0, 12],
    data: [0, 10],
    circle: [0, 0],
  };
  const [moreWidth, moreHeight] = extra[kind] ?? [0, 0];
  const hasSign = node.icon && node.icon !== 'plus';
  const width = Math.max(84, text.width + 34 + moreWidth + (hasSign ? 12 : 0));
  const height = Math.max(
    40,
    text.height + 21 + moreHeight + (node.icon === 'plus' ? 16 : hasSign ? 10 : 0)
  );
  if (kind === 'circle') {
    const size = Math.max(56, Math.hypot(text.width, text.height) + 14);
    return { width: size, height: size, text };
  }
  return { width, height, text };
};

/** How far a line reaches into the box to meet the outline, by side: down, right, up, left. */
export const inset = (kind: string, side: number): number => {
  if (kind === 'input' && side % 2 === 1) {
    return 6;
  }
  if (kind === 'receive' && side === 3) {
    return 12;
  }
  if (kind === 'document' && side === 0) {
    return 6;
  }
  return 0;
};

const sign = (icon: string, x: number, y: number, color: string, paper: string): string => {
  const line = `fill="none" stroke="${color}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;
  const solid = `fill="${color}" stroke="${color}" stroke-width="1" stroke-linejoin="round"`;
  const at = `transform="translate(${round(x)} ${round(y)})"`;
  const envelope = 'M-7 -5h14v10h-14z';
  switch (icon) {
    case 'user':
      return `<g ${at} ${line}><circle cy="-3" r="3"/><path d="M-6 6v-1.5a4 4 0 0 1 4 -3.5h4a4 4 0 0 1 4 3.5v1.5z"/></g>`;
    case 'manual':
      return `<path ${at} ${line} d="M-7 -1l4 -4.5h4.5M-3 -2.5h9.5a1 1 0 0 1 0 2.5h-6M1 0h5.5a1 1 0 0 1 0 2.5h-6M1 2.5h4.5a1 1 0 0 1 0 2.5h-8.500a4 4 0 0 1 -4 -3.500v-2.500"/>`;
    case 'service':
      return `<g ${at} ${line}><circle r="2.2"/><circle r="4.8"/><path d="M0 -4.800v-2M0 4.800v2M-4.800 0h-2M4.800 0h2M-3.400 -3.400l-1.400 -1.400M3.400 3.400l1.400 1.400M-3.400 3.400l-1.400 1.400M3.400 -3.400l1.400 -1.400"/></g>`;
    case 'script':
      return `<path ${at} ${line} d="M-4 -6.500h9c-3 2.500 -3 4 -1 6.500s2 4 -1 6.500h-9c3 -2.500 3 -4 1 -6.500s-2 -4 1 -6.500zM-2.500 -3.300h4.500M-2 0h4.500M-1.500 3.300h4.500"/>`;
    case 'rule':
      return `<path ${at} ${line} d="M-7 -5.500h14v11h-14zM-7 -2h14M-7 1.700h14M-2.500 -2v7.500"/>`;
    case 'send':
    case 'messageThrown':
      return `<g ${at}><path ${solid} d="${envelope}"/><path d="M-7 -5l7 5.500l7 -5.500" fill="none" stroke="${paper}" stroke-width="1.2"/></g>`;
    case 'receive':
    case 'message':
      return `<path ${at} ${line} d="${envelope}M-7 -5l7 5.500l7 -5.500"/>`;
    case 'timer':
      return `<g ${at} ${line}><circle r="8"/><path d="M0 -5v5l3.500 2M0 -8v1.500M0 8v-1.500M-8 0h1.500M8 0h-1.500"/></g>`;
    case 'signal':
      return `<path ${at} ${line} d="M0 -7l7 11.500h-14z"/>`;
    case 'signalThrown':
      return `<path ${at} ${solid} d="M0 -7l7 11.500h-14z"/>`;
    case 'error':
      return `<path ${at} ${solid} d="M-7 6l3.500 -11l4.500 6l5 -8l-3.500 12l-4.500 -6z"/>`;
    case 'terminate':
      return `<circle ${at} r="10" fill="${color}"/>`;
    case 'exclusive':
      return `<path ${at} d="M-6 -7l12 14M6 -7l-12 14" stroke="${color}" stroke-width="2.6" fill="none"/>`;
    case 'parallel':
      return `<path ${at} d="M0 -10v20M-10 0h20" stroke="${color}" stroke-width="2.6" fill="none"/>`;
    case 'plus':
      return `<path ${at} ${line} d="M-6 -6h12v12h-12zM0 -3.500v7M-3.500 0h7"/>`;
    default:
      return '';
  }
};

export const outline = (kind: string, x: number, y: number, w: number, h: number): string => {
  const [l, t] = [round(x - w / 2), round(y - h / 2)];
  const [W, H] = [round(w), round(h)];
  switch (kind) {
    case 'square':
      return `<rect x="${l}" y="${t}" width="${W}" height="${H}"/>`;
    case 'pill':
      return `<rect x="${l}" y="${t}" width="${W}" height="${H}" rx="${H / 2}"/>`;
    case 'decision':
    case 'gateway':
    case 'merge':
      return `<path d="M${round(x)} ${t}l${W / 2} ${H / 2}l${-W / 2} ${H / 2}l${-W / 2} ${-H / 2}z"/>`;
    case 'circle':
      return `<circle cx="${round(x)}" cy="${round(y)}" r="${W / 2}"/>`;
    case 'input':
      return `<path d="M${l + 12} ${t}h${W - 12}l-12 ${H}h${12 - W}z"/>`;
    case 'hexagon':
      return `<path d="M${l + 12} ${t}h${W - 24}l12 ${H / 2}l-12 ${H / 2}h${24 - W}l-12 ${-H / 2}z"/>`;
    case 'send':
      return `<path d="M${l} ${t}h${W - 14}l14 ${H / 2}l-14 ${H / 2}h${14 - W}z"/>`;
    case 'receive':
      return `<path d="M${l} ${t}h${W}v${H}h${-W}l12 ${-H / 2}z"/>`;
    case 'subprocess':
      return `<rect x="${l}" y="${t}" width="${W}" height="${H}"/><path fill="none" d="M${l + 8} ${t}v${H}M${l + W - 8} ${t}v${H}"/>`;
    case 'document':
      return `<path d="M${l} ${t}h${W}v${H - 6}c${-W / 4} -10 ${-W / 4} -4 ${-W / 2} 0s${-W / 4} 10 ${-W / 2} 0z"/>`;
    case 'database':
      return `<path d="M${l} ${t + 7}v${H - 14}a${W / 2} 7 0 0 0 ${W} 0v${14 - H}"/><ellipse cx="${round(x)}" cy="${t + 7}" rx="${W / 2}" ry="7"/>`;
    case 'data':
      return `<path d="M${l} ${t}h${W - 12}l12 12v${H - 12}h${-W}zM${l + W - 12} ${t}v12h12"/>`;
    case 'note':
      return `<path d="M${l} ${t}h${W - 10}l10 10v${H - 10}h${-W}zM${l + W - 10} ${t}v10h10"/>`;
    default:
      return `<rect x="${l}" y="${t}" width="${W}" height="${H}" rx="10"/>`;
  }
};

export const drawNode = (
  node: FlowNode,
  shape: Shape,
  x: number,
  y: number,
  theme: Theme,
  direction: 'TB' | 'LR',
  /** Sides with words of a line on them. */
  taken: ReadonlySet<number> = new Set()
): string => {
  if (node.shape) {
    return node.shape.draw(x, y, theme);
  }
  const { kind, icon, color } = node;
  const { width: w, height: h, text, outside } = shape;
  const fill = color ?? theme.node;
  const at = `cx="${round(x)}" cy="${round(y)}"`;
  const thin = `stroke="${theme.border}" stroke-width="1.25"`;
  const ink = color ?? theme.ink;
  if (kind === 'bar') {
    return `<rect x="${round(x - w / 2)}" y="${round(y - h / 2)}" width="${round(w)}" height="${round(h)}" rx="2" fill="${ink}"/>`;
  }
  if (kind === 'initial') {
    if (icon === 'ring' || icon === 'play') {
      const play =
        icon === 'play'
          ? `<path d="M${round(x - 3)} ${round(y - 5)}l9 5l-9 5z" fill="${ink}"/>`
          : '';
      return `<circle ${at} r="10.500" fill="${theme.paper}" stroke="${ink}" stroke-width="1.25"/>${play}`;
    }
    return `<circle ${at} r="11" fill="${ink}"/>`;
  }
  if (kind === 'final' || kind === 'flowfinal') {
    const inner =
      kind === 'flowfinal'
        ? `<path d="M${round(x - 7)} ${round(y - 7)}l14 14m0 -14l-14 14" stroke="${ink}" stroke-width="1.25"/>`
        : icon === 'ring'
          ? ''
          : icon === 'square'
            ? `<rect x="${round(x - 4)}" y="${round(y - 4)}" width="8" height="8" fill="${ink}"/>`
            : icon === 'check'
              ? `<path d="M${round(x - 5)} ${round(y)}l3.500 4l6.500 -8" fill="none" stroke="${ink}" stroke-width="2"/>`
              : `<circle ${at} r="5.500" fill="${ink}"/>`;
    return `<circle ${at} r="${icon === 'ring' ? 10 : 10.5}" fill="${theme.paper}" stroke="${ink}" stroke-width="${icon === 'ring' ? 3 : 1.25}"/>${inner}`;
  }
  const words: string[] = [];
  if (outside) {
    const isEvent = kind !== 'gateway';
    if (direction === 'LR') {
      words.push(
        drawText(outside, x, isEvent ? y + h / 2 + 3 : y - h / 2 - outside.height - 2, theme.text, {
          halo: theme.paper,
        })
      );
    } else if (isEvent) {
      words.push(
        drawText(outside, x + w / 2 + 7, y - outside.height / 2, theme.text, {
          anchor: 'start',
          halo: theme.paper,
        })
      );
    } else {
      const side = taken.has(-1) && !taken.has(1) ? 1 : -1;
      const top = y - h / 2 - outside.height + (taken.has(side) ? 2 : 12);
      const anchor = side > 0 ? 'start' : 'end';
      words.push(drawText(outside, x + side * 13, top, theme.text, { anchor, halo: theme.paper }));
    }
  }
  if (isRound(kind)) {
    const ring = kind === 'endEvent' ? 3 : 1.25;
    const inner = kind === 'event' ? `<circle ${at} r="13.500" fill="none" ${thin}/>` : '';
    return `<circle ${at} r="16.500" fill="${fill}" stroke="${theme.border}" stroke-width="${ring}"/>${inner}${sign(icon ?? '', x, y, textOn(color, theme), fill)}${words.join('')}`;
  }
  if (kind === 'annotation') {
    const left = round(x - w / 2);
    const top = round(y - h / 2);
    return `<path d="M${left + 10} ${top}h-10v${round(h)}h10" fill="none" ${thin}/>${text ? drawText(text, x, y - text.height / 2, theme.text) : ''}`;
  }
  const line = kind === 'call' ? `stroke="${theme.border}" stroke-width="3"` : thin;
  const body = `<g fill="${fill}" ${line} stroke-linejoin="round">${outline(kind, x, y, w, h)}</g>`;
  const inkOn = textOn(color, theme);
  let marks = '';
  let shift = 0;
  if (kind === 'gateway') {
    marks = sign(icon ?? '', x, y, inkOn, fill);
  } else if (icon === 'plus') {
    marks = sign('plus', x, y + h / 2 - 9, inkOn, fill);
    shift = -8;
  } else if (icon) {
    marks = sign(icon, x - w / 2 + 14, y - h / 2 + 12, inkOn, fill);
    shift = 5;
  } else if (kind === 'database') {
    shift = 6;
  } else if (kind === 'document') {
    shift = -5;
  }
  return `${body}${marks}${text ? drawText(text, x, y - text.height / 2 + shift, inkOn) : ''}${words.join('')}`;
};
