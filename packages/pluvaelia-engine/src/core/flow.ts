import type { Placement } from '../layout/place.js';
import type { Theme } from '../render/theme.js';

/** A node that draws itself, for types with shapes of their own. */
export interface NodeShape {
  width: number;
  height: number;
  /** The part in the middle that lines lead to, when the shape has more around it. */
  inner?: { width: number; height: number };
  /** Lines meet the curve of an oval, and only the corners of a diamond. */
  outline?: 'oval' | 'diamond';
  draw: (x: number, y: number, theme: Theme) => string;
}

/**
 * The sign at one end of a line. The first four say how many take part: 1, 0 to 1, 1 or more, 0 or
 * more. The others are those of UML, SysML and ArchiMate.
 */
export type LineEnd =
  | 'one'
  | 'maybe'
  | 'some'
  | 'any'
  | 'open'
  | 'solid'
  | 'triangle'
  | 'diamond'
  | 'fullDiamond'
  | 'plus'
  | 'dot'
  | 'socket'
  | 'cross';

/** What activity and BPMN have in common, and all that the layout and the drawing know. */
export interface FlowNode {
  id: number;
  /** Decides the outline, see render/shapes.ts. */
  kind: string;
  /** A sign inside or beside the outline, such as the envelope of a message. */
  icon?: string;
  label: string;
  lane?: string;
  color?: string;
  line: number;
  /** The decision or fork that a merge or join closes. */
  closes?: number;
  /** Stands beside this node and not in the flow, such as a note. */
  beside?: number;
  shape?: NodeShape;
}

export interface FlowEdge {
  from: number;
  to: number;
  label?: string;
  /** `message` runs between two pools. `note` and the links have no arrowhead. */
  style: 'solid' | 'dashed' | 'message' | 'note' | 'link' | 'looseLink' | 'doubleLink';
  /** Signs at both ends of a relation. */
  ends?: [LineEnd | undefined, LineEnd | undefined];
  /** Short words at both ends, such as how many take part. */
  marks?: [string | undefined, string | undefined];
  /** Groups at whose frame the line starts or ends, instead of at the node inside. */
  frames?: [number | undefined, number | undefined];
  /** Drawn bold, such as the critical path of a plan. */
  isStrong?: boolean;
  color?: string;
  line?: number;
}

export interface FlowLane {
  id: string;
  label: string;
  color?: string;
  pool?: string;
}

/** Nodes whose ways out share one rail, because they have more of them than free sides. */
export const fansOf = ({ nodes, edges }: Pick<Flow, 'nodes' | 'edges'>): Set<number> => {
  const count = new Map<number, number>();
  for (const { from, style } of edges) {
    count.set(from, (count.get(from) ?? 0) + (style === 'note' ? 0 : 1));
  }
  return new Set(
    nodes.flatMap(({ id, kind }) =>
      (kind === 'decision' || kind === 'gateway') && count.get(id)! > 2 ? [id] : []
    )
  );
};

export interface FlowBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FlowGroup {
  label: string;
  nodes: number[];
  line?: number;
  /** A frame of its own look. `head` is the room for its words above, and `width` what they need. */
  frame?: {
    head: number;
    width: number;
    draw: (box: FlowBox, theme: Theme) => string;
    /** The words, which stand above lines that run through them. */
    name?: (box: FlowBox, theme: Theme) => string;
    /** The tab of a folder. Beside it the frame begins lower. */
    tab?: { width: number; height: number };
  };
}

export interface Flow {
  direction: 'TB' | 'LR';
  nodes: FlowNode[];
  edges: FlowEdge[];
  lanes: FlowLane[];
  /** Pools stand around lanes. A pool without lanes is a lane itself. */
  pools: { id: string; label: string; color?: string }[];
  groups: FlowGroup[];
  /** Every line keeps its own way to the end, because its ends carry signs. */
  isApart?: boolean;
  /** Where the nodes stand, when the type knows better than the usual layout. */
  placed?: Placement;
}
