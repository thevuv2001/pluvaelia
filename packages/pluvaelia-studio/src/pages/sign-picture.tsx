import type { ReactNode } from 'react';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.25 };
const ink = { fill: 'currentColor' };
const circle = <circle cx={32} cy={14} r={11} {...line} />;

/* The signs of an activity diagram, in the sizes that the engine draws them. */
const pictures: Record<string, ReactNode> = {
  'start-dot': <circle cx={32} cy={14} r={11} {...ink} />,
  'start-ring': circle,
  'start-play': (
    <>
      {circle}
      <path d="M29 9 L38 14 L29 19 Z" {...ink} />
    </>
  ),
  'stop-target': (
    <>
      {circle}
      <circle cx={32} cy={14} r={5.5} {...ink} />
    </>
  ),
  'stop-ring': <circle cx={32} cy={14} r={9.5} {...line} strokeWidth={3} />,
  'stop-square': (
    <>
      {circle}
      <rect x={28} y={10} width={8} height={8} {...ink} />
    </>
  ),
  'stop-check': (
    <>
      {circle}
      <path d="M27 14 L30.5 18 L37 10" {...line} strokeWidth={1.75} />
    </>
  ),
  'flow-final': (
    <>
      {circle}
      <path d="M24.2 6.2 L39.8 21.8 M39.8 6.2 L24.2 21.8" {...line} />
    </>
  ),
  words: (
    <>
      <rect x={1} y={2} width={62} height={24} rx={12} {...line} />
      <text x={32} y={18} textAnchor="middle" fontSize={11} {...ink}>
        Abc
      </text>
    </>
  ),
  'shape-rounded': <rect x={1} y={2} width={62} height={24} rx={7} {...line} />,
  'shape-square': <rect x={1} y={2} width={62} height={24} {...line} />,
  'shape-pill': <rect x={1} y={2} width={62} height={24} rx={12} {...line} />,
  'shape-input': <path d="M9 2 H63 L55 26 H1 Z" {...line} />,
  'shape-document': <path d="M1 2 H63 V22 C47 14 47 19 32 22 S17 30 1 22 Z" {...line} />,
  'shape-database': (
    <>
      <ellipse cx={32} cy={6} rx={31} ry={4} {...line} />
      <path d="M1 6 V22 A31 4 0 0 0 63 22 V6" {...line} />
    </>
  ),
  'shape-subprocess': <path d="M1 2 H63 V26 H1 Z M8 2 V26 M56 2 V26" {...line} />,
  'shape-hexagon': <path d="M9 2 H55 L63 14 L55 26 H9 L1 14 Z" {...line} />,
  'shape-circle': <circle cx={32} cy={14} r={12} {...line} />,
};

/** A small picture of a sign beside its name in a guide. The name says what it is. */
export function SignPicture({ name }: { name: string }) {
  if (!pictures[name]) throw new Error(`There is no picture "${name}"`);
  return (
    <svg viewBox="0 0 64 28" width={64} height={28} aria-hidden className="text-foreground">
      {pictures[name]}
    </svg>
  );
}
