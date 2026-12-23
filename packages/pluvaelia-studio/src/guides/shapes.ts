import type { GuideTable } from './types';

/** The shapes that a box can have in an organization chart, a work breakdown and a mind map. */
export const boxShapes: GuideTable = {
  head: ['Kind', 'Shape', 'Often used for'],
  rows: [
    ['`square:`', 'Box with sharp corners', 'The usual box'],
    ['`rounded:`', 'Box with round corners', 'A softer look'],
    ['`pill:`', 'Box with round ends', 'The top of the chart, a result'],
    ['`circle:`', 'Circle', 'A single person, a milestone'],
    ['`hexagon:`', 'Hexagon', 'A department, preparation'],
    ['`document:`', 'Sheet of paper', 'Something written'],
    ['`database:`', 'Drum', 'Data, stock'],
    ['`subprocess:`', 'Box with double sides', 'Something described elsewhere'],
  ],
};
