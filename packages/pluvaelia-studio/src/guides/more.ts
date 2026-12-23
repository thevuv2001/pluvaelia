import { boxShapes } from './shapes';
import type { Guide } from './types';

export const moreGuides: Guide[] = [
  {
    id: 'mindmap',
    title: 'Mind map',
    blurb: 'A mind map arranges ideas around one central topic.',
    uses: [
      'collect ideas in a workshop',
      'outline a document or a talk',
      'break a large topic into parts',
    ],
    sections: [
      {
        title: 'Root and branches',
        wide: true,
        text: 'The first line is the topic. Each level below it is indented by two more spaces. The branches share out both sides.',
        code: `mindmap
Product launch
  Product
    Features
    Price
  Marketing
    Website
    Newsletter
  Support
    Help center`,
      },
      {
        title: 'Details, colors and links',
        wide: true,
        text: '`|` adds a smaller line below the words. A color at the end paints the whole branch. `@name` names a point, and `@a --> @b : words` links two branches.',
        code: `mindmap
Tea shop
  Drinks #15803d
    Green tea | from our garden
    Milk tea
  Place #orange
    Near the school @near
  Guests
    Students @young
@near -.-> @young : bring`,
      },
      {
        title: 'Shapes of the ideas',
        wide: true,
        text: 'A kind and a colon in front of a line put the idea in a box of that shape, on any level. `shape rounded` below the first line gives every idea a box.',
        code: `mindmap
hexagon: Product launch
  database: Product
    circle: Price
    Features
  Marketing #fde68a
    document: Press text
    pill: Website
  Support
    Help center`,
        table: boxShapes,
      },
    ],
    related: ['tree', 'activity'],
  },
  {
    id: 'tree',
    title: 'Tree view',
    blurb: 'A tree view shows folders and files, or any other hierarchy, as an indented list.',
    uses: ['document the structure of a project', 'show a menu or a table of contents'],
    sections: [
      {
        title: 'Levels',
        text: 'Indent each level by two more spaces. A name that ends in `/` is a folder.',
        code: `treeView
shop/
  src/
    index.ts
    orders.ts
  docs/
    start.md
  package.json`,
      },
      {
        title: 'Descriptions and highlights',
        text: 'Words after the colon describe an entry, and a color at the end highlights it.',
        code: `treeView
shop/ : The project
  src/
    index.ts : Starts the app #fde68a
    orders.ts : Rules for orders
  package.json`,
      },
    ],
    related: ['mindmap', 'package'],
  },
  {
    id: 'venn',
    title: 'Venn',
    blurb: 'A Venn diagram shows sets and what they have in common.',
    uses: ['compare two or three groups', 'show what two products share', 'explain set logic'],
    sections: [
      {
        title: 'Sets and overlaps',
        text: 'Each line is a set, with `as` for its name. `A & B as …` names what two sets share. Two to four sets fit in one diagram.',
        code: `venn
A as Fast
B as Cheap
C as Good
A & B as Poor quality
B & C as Slow
A & C as Expensive
A & B & C as A dream`,
      },
      {
        title: 'Items and colors',
        text: 'Lines with `-` below a set stand inside it. A color goes behind the name.',
        code: `venn
title Building a product
A as Design #fde68a
- Interviews
- Sketches
B as Engineering #93c5fd
- Tests
A & B as Prototype`,
      },
    ],
    related: ['quadrant', 'mindmap'],
  },
  {
    id: 'ebnf',
    title: 'EBNF',
    blurb: 'A railroad diagram drawn from EBNF rules shows what a grammar accepts.',
    uses: [
      'document a file format or a query language',
      'explain the format of an identifier or a number',
    ],
    sections: [
      {
        title: 'Rules',
        wide: true,
        text: 'A rule is `name = parts`. Words in quotes are drawn round, and names of other rules square. `|` separates choices, and a line that starts with `|` continues the rule.',
        code: `ebnf
sign = "+" | "-"
digit = "0" | "1" | "2"
  | "3" | "4".."9"
number = sign digit`,
      },
      {
        title: 'Optional and repeated parts',
        wide: true,
        text: '`[ ]` may be left out, and `{ }` repeats any number of times. `+`, `*` and `?` behind a part work as in a regular expression, `3 * digit` repeats exactly, and `? words ?` is a remark.',
        code: `ebnf
title Decimal number
decimal = [ "-" ] digit+ [ fraction ]
fraction = "." digit { digit }
code = 3 * digit ? capital letter ?`,
        table: {
          head: ['Syntax', 'Meaning'],
          rows: [
            ['`[ x ]`, `x?`', 'Zero or one time'],
            ['`{ x }`, `x*`', 'Any number of times'],
            ['`x+`', 'At least once'],
            ['`( a | b )`', 'Group'],
            ['`"a".."f"`', 'Range of characters'],
          ],
        },
      },
    ],
    related: ['regex', 'packet'],
  },
  {
    id: 'regex',
    title: 'Regular expression',
    blurb: 'A regular expression drawn as tracks shows which texts it accepts.',
    uses: ['explain a regular expression', 'check what a pattern accepts', 'document a parser'],
    sections: [
      {
        title: 'Regular expressions',
        wide: true,
        text: 'Each line below the first one is an expression, drawn as a track that is read from left to right.',
        code: `regex
title Phone number
(\\+84|0)[35789]\\d{8}`,
      },
      {
        title: 'Plain words',
        wide: true,
        text: '`words on` replaces signs such as `\\d` with words. More lines draw more expressions.',
        code: `regex
words on
\\d{4}-\\d{2}-\\d{2}
^[a-z_]\\w*$`,
      },
    ],
    related: ['ebnf', 'activity'],
  },
];
