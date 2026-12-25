/** A table of syntax and what it means. Cells may hold `code`, **bold** and pictures of signs such as `{{start-dot}}`. */
export interface GuideTable {
  head: string[];
  rows: string[][];
}

/**
 * One topic of a guide. `text` and `note` may hold `code`, **bold** and [links](#guide/class);
 * an empty line in `text` starts a new paragraph.
 */
export interface GuideSection {
  title: string;
  text: string;
  code?: string;
  /** Text that is no diagram, such as JavaScript or a command. It is shown, not drawn. */
  snippets?: { title: string; code: string }[];
  /** The drawing is wide, so it gets the full width below the code. */
  wide?: boolean;
  table?: GuideTable;
  note?: string;
}

export interface Guide {
  id: string;
  title: string;
  /** One sentence that defines the diagram. */
  blurb: string;
  /** What the diagram is good for, each written to follow "Use it to". */
  uses: string[];
  /** The first section has the shortest useful example. A new diagram starts from it. */
  sections: [GuideSection & { code: string }, ...GuideSection[]];
  /** Ids of the guides to read next. */
  related: string[];
}
