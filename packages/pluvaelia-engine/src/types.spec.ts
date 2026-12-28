/* cspell:disable */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from './core/diagram.js';
import { readEbnf } from './core/ebnf.js';
import { readRegex } from './core/regex.js';
import { readDate, writeDate } from './core/time.js';
import { render } from './index.js';
import { linkBars } from './layout/barLinks.js';
import { themes } from './render/theme.js';

const folder = path.join(import.meta.dirname, '../samples/types');
const files = ['structure', 'trees', 'boards', 'systems', 'time', 'figures', 'special'];
const samples = files.flatMap((file) =>
  fs
    .readFileSync(path.join(folder, `${file}.txt`), 'utf8')
    .split(/^===.*\r?\n/m)
    .filter((code) => code.trim())
    .map((code, i): [string, string] => [`${file} ${i + 1}`, code])
);

const problemsOf = (...lines: string[]) =>
  render(lines.join('\n')).problems.map(({ line, message }) => `${line} ${message}`);
const svgOf = (...lines: string[]) => render(lines.join('\n'), { strict: true }).svg;
/** The words of a picture, in the order they are drawn. */
const wordsOf = (svg: string) =>
  [...svg.matchAll(/<text[^>]*>(.*?)<\/text>/gs)].map(([, text]) => text.replace(/<[^>]+>/g, ''));

describe('shapes of boxes', () => {
  it.each(['orgChart', 'orgChart LR', 'wbs', 'mindmap'])('draws every kind in %s', (type) => {
    const plain = svgOf(type, 'A', '  B');
    const drawn = ['rounded', 'square', 'pill', 'circle', 'hexagon', 'document', 'database'].map(
      (kind) => {
        const svg = svgOf(type, 'A', `  ${kind}: B #fde68a`);
        expect(wordsOf(svg).sort()).toEqual(['A', 'B']);
        expect(svg).toContain('#fde68a');
        return svg;
      }
    );
    expect(new Set([plain, ...drawn]).size).toBe(8);
  });

  it('sets the shape of all boxes at once, and names the shapes it knows', () => {
    expect(svgOf('wbs', 'shape pill', 'A', '  square: B')).toBe(
      svgOf('wbs', '// a comment', 'pill: A', '  square: B')
    );
    expect(problemsOf('wbs', 'shape star', 'A')).toEqual([
      expect.stringContaining('2 There is no shape "star". Use rounded'),
    ]);
  });

  it('keeps other words before a colon', () => {
    expect(wordsOf(svgOf('mindmap', 'A', '  Note: b'))).toContain('Note: b');
  });
});

describe('network colors', () => {
  it('colors a machine that has only an address', () => {
    expect(svgOf('network', 'network n as N {', 'web1 [10.0.0.11] #ff0000', '}')).toContain(
      '#ff0000'
    );
  });
});

describe('samples', () => {
  it.each(samples)('draws %s in every theme', (_, code) => {
    const own = code.replace(/^!theme .*\n/m, '');
    for (const theme of Object.keys(themes)) {
      const { svg, problems, width, height } = render(own, { theme });
      expect(problems).toEqual([]);
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
      expect(width).toBeGreaterThan(40);
      expect(height).toBeGreaterThan(40);
    }
  });

  it('has one for every type', () => {
    const drawn = new Set(samples.map(([, code]) => parse(code).type));
    let message = '';
    try {
      parse('nothing');
    } catch (error) {
      message = (error as Error).message;
    }
    const known = message.replace(/^.*diagram: |\.$/g, '').split(', ');
    const others = ['activity', 'bpmn', 'chart', 'er'];
    expect(known.filter((id) => !drawn.has(id) && !others.includes(id))).toEqual([]);
  });
});

describe('structure', () => {
  it('takes a label of several words without a kind', () => {
    expect(
      wordsOf(svgOf('network', 'network n as Office {', 'web1 as Web 1 [10.0.0.1]', '}'))
    ).toContain('Web 1');
  });

  it('finds a brace that is never closed', () => {
    expect(problemsOf('class', 'class A {', '+x').length).toBe(1);
  });
});

describe('trees', () => {
  it('reports a second root', () => {
    expect(problemsOf('orgChart', 'A', '  B', 'C')).toEqual([expect.stringMatching(/^4 /)]);
  });

  it('finds the line of wrong JSON', () => {
    expect(problemsOf('json', '{', '  "a": 1', '  "b": 2', '}')[0]).toMatch(/^[34] /);
  });
});

describe('sequence', () => {
  const turnsOf = (...lines: string[]) => {
    const { problems, type } = parse(['sequence', ...lines].join('\n'));
    expect(type).toBe('sequence');
    expect(problems.list).toEqual([]);
  };

  it('reads messages between ids with a dash', () => {
    expect(wordsOf(svgOf('sequence', 'web-app --> data-base: read'))).toEqual(
      expect.arrayContaining(['web-app', 'data-base', 'read'])
    );
  });

  it('answers whoever called, in every branch', () => {
    turnsOf('A --> B: a', 'B --> C: b', 'C reply: c', 'B reply: d', 'B reply: e');
    turnsOf('A --> B: a', 'if [x]', 'B reply: b', 'else', 'B reply: c', 'endif');
    expect(problemsOf('sequence', 'A --> B: a', 'A reply: b')).toEqual([
      expect.stringMatching(/^3 .*called A/),
    ]);
  });

  it('draws a bar only for a call that is answered', () => {
    const bars = (...lines: string[]) =>
      svgOf('sequence', ...lines).match(/<rect[^>]* width="10"/g)?.length ?? 0;
    expect(bars('A --> B: a')).toBe(0);
    expect(bars('A --> B: a', 'B reply: b')).toBe(1);
    expect(bars('A --> B: a', 'if [x]', 'B reply: b', 'else', 'B reply: c', 'endif')).toBe(1);
  });

  it('draws a bar for whoever begins, from activate to deactivate', () => {
    const bars = (...lines: string[]) =>
      [...svgOf('sequence', ...lines).matchAll(/<rect[^>]* width="10"[^>]*>/g)].map(([bar]) => {
        const [, y, height] = /\by="([\d.]+)"[^>]*height="([\d.]+)"/.exec(bar)!;
        return { top: Number(y), bottom: Number(y) + Number(height) };
      });
    const flow = ['A --> B: a', 'B reply: b'];
    const [called] = bars(...flow);
    const both = bars('activate A', ...flow, 'deactivate A');
    expect(both).toHaveLength(2);
    // It lasts longer than the bar of the one who is called.
    expect(both.some(({ top, bottom }) => top < called.top && bottom > called.bottom)).toBe(true);
    expect(bars('activate A', ...flow)).toHaveLength(2);
    // Written where a bar comes by itself, it does not draw a second one.
    expect(bars('A --> B: a', 'activate B', 'B reply: b', 'deactivate B')).toEqual([called]);
    expect(bars('A --> B send: a', 'activate B', 'B: work', 'deactivate B')).toHaveLength(1);
  });

  it('keeps the name and the conditions of a frame off the bars', () => {
    const svg = svgOf(
      'sequence',
      'activate A',
      'A --> B: a',
      'if [x]',
      'B reply: b',
      'else [y]',
      'B reply: c',
      'endif',
      'deactivate A'
    );
    const left = Math.min(
      ...[...svg.matchAll(/<rect x="(-?[\d.]+)"[^>]* width="10"/g)].map(([, x]) => Number(x))
    );
    const wordAt = (word: string) => {
      const before = svg.slice(0, svg.indexOf(`>${word}</tspan>`));
      return Number(before.slice(before.lastIndexOf('<tspan x="') + 10).split('"')[0]);
    };
    expect(wordAt('alt')).toBeLessThan(left - 20);
    // The lines of the frame go across the bars.
    expect(svg.lastIndexOf(' width="10"')).toBeLessThan(svg.indexOf('stroke-dasharray="6 4"'));
    expect(wordAt('[x]')).toBeGreaterThan(left + 10);
    expect(wordAt('[y]')).toBe(wordAt('[x]'));
  });

  it('names the frames as UML does', () => {
    const names = (...lines: string[]) => wordsOf(svgOf('sequence', 'A --> B: a', ...lines));
    expect(names('if [x]', 'A: b', 'endif')).toContain('opt');
    expect(names('if [x]', 'A: b', 'else', 'A: c', 'endif')).toContain('alt');
    expect(names('switch', 'case [x]', 'A: b', 'case [y]', 'A: c', 'endswitch')).toContain('[y]');
    expect(names('fork', 'A: b', 'and', 'A: c', 'join')).toContain('par');
  });

  it('reports what is not closed or not opened', () => {
    expect(problemsOf('sequence', 'loop [x]', 'A --> B: a')).toEqual([
      expect.stringMatching(/^2 .*no end/),
    ]);
    expect(problemsOf('sequence', 'A --> B: a', 'end').length).toBe(1);
    expect(problemsOf('sequence', 'else', 'A --> B: a').length).toBe(1);
    expect(problemsOf('sequence', 'if [x]', 'A --> B: a', 'end')).toEqual([
      expect.stringMatching(/^4 .*endif/),
    ]);
  });

  it('knows nothing of the way it was written before', () => {
    expect(problemsOf('sequence', 'A->>B: a', 'alt x', 'autonumber', '%% x').length).toBe(4);
  });
});

describe('dates', () => {
  it('reads both ways to write a day, and no day that does not exist', () => {
    expect(readDate('2026-03-02')).toBe(Date.UTC(2026, 2, 2));
    expect(readDate('02/03/2026')).toBe(Date.UTC(2026, 2, 2));
    expect(readDate('31/02/2026')).toBeUndefined();
    expect(writeDate(Date.UTC(2026, 2, 2), 'D/M DD/MM/YYYY')).toBe('2/M 02/03/2026');
  });
});

describe('gantt', () => {
  const cells = (...lines: string[]) =>
    wordsOf(svgOf('gantt', 'dates DD/MM', 'columns task, start, end, days', ...lines)).slice(0, 8);

  it('leads an arrow around the bars between two tasks', () => {
    const bar = (x: number, row: number, width: number) => ({ x, y: row * 30, width, height: 18 });
    const bars = [bar(100, 0, 100), bar(200, 1, 150), bar(200, 2, 120), bar(200, 3, 50)];
    const links = bars.slice(1).map((to) => ({ from: bars[0], to }));
    for (const points of linkBars(links, bars, 0)) {
      expect(points.at(-1)![0]).toBe(200);
      expect(points.slice(0, -1).every(([x]) => x < 200)).toBe(true);
    }
  });

  it('works around days without work', () => {
    // 6 March 2026 is a Friday.
    expect(cells('exclude weekends', 'start 2026-03-06', ': A [2d]', ': B [1d]')).toEqual(
      'A 06/03 09/03 2 B 10/03 10/03 1'.split(' ')
    );
  });

  it('closes and opens days', () => {
    expect(
      cells('start 2026-03-06', 'exclude sat, 2026-03-08 to 2026-03-09', ': A [2d]', ': B [1d]')
    ).toEqual('A 06/03 10/03 2 B 11/03 11/03 1'.split(' '));
    expect(
      cells('start 2026-03-06', 'exclude weekends', 'include 2026-03-07', ': A [2d]', ': B [1d]')
    ).toEqual('A 06/03 07/03 2 B 09/03 09/03 1'.split(' '));
    expect(problemsOf('gantt', 'exclude weekends : Rest', 'exclude foo')).toEqual([
      expect.stringMatching(/^2 Only dates/),
      expect.stringMatching(/^3 foo is no day/),
    ]);
    const all = 'exclude monday, tuesday, wednesday, thursday, friday, weekends';
    expect(problemsOf('gantt', 'start 2026-03-06', all, ': A [2d]')).toEqual([
      expect.stringMatching(/^4 There is no day left/),
    ]);
  });

  it('is not stretched by a holiday outside the plan', () => {
    const plan = ['gantt', 'start 2026-03-02', ': A [5d]'];
    const words = wordsOf(svgOf(...plan, 'exclude 2026-12-25 : Holiday'));
    expect(words).toEqual(wordsOf(svgOf(...plan)));
    expect(wordsOf(svgOf(...plan, 'exclude 2026-03-04 : Holiday'))).toContain('Holiday');
  });

  it('knows days off and part of the time of a person', () => {
    expect(
      cells(
        'start 2026-03-02',
        'Ann off: 2026-03-03',
        'Ann: A [2d]',
        'Ann, Ben: B [1d, from 2026-03-03]'
      )
    ).toEqual('A 02/03 04/03 2 B 03/03 03/03 1'.split(' '));
    expect(cells('start 2026-03-02', 'Ann 50%: A [2d]', ': B [2d, pause 2026-03-07]')).toEqual(
      'A 02/03 05/03 4 B 06/03 08/03 2'.split(' ')
    );
  });

  it('counts back from an end, and moves a start', () => {
    expect(
      cells(
        'exclude weekends',
        ': A [2d, to 2026-03-09]',
        ': B [1d, before @c, -1d]',
        'milestone: C [from 2026-03-12] @c'
      )
    ).toEqual('A 06/03 09/03 2 B 10/03 10/03 1'.split(' '));
    expect(cells('start 2026-03-02', ': A [4d] @a', ': B [1d, with @a, +1d]')).toEqual(
      'A 02/03 05/03 4 B 03/03 03/03 1'.split(' ')
    );
  });

  it('does not wait for work that was cancelled', () => {
    expect(cells('start 2026-03-02', ': A [2d]', ': X [5d, cancelled]', ': B [1d]')).toEqual(
      'A 02/03 03/03 2 X 04/03 08/03 5'.split(' ')
    );
    const words = wordsOf(
      svgOf(
        'gantt',
        'dates DD/MM',
        'columns task, start',
        'start 2026-03-02',
        ': A [2d]',
        ': X [5d, cancelled]',
        ': B [1d]'
      )
    );
    expect(words.slice(words.indexOf('B'), words.indexOf('B') + 2)).toEqual(['B', '04/03']);
  });

  it('numbers weeks as ISO 8601 does', () => {
    const words = wordsOf(
      svgOf('gantt', 'week numbers', 'calendar week', 'start 2026-12-21', ': A [21d]')
    );
    expect(words).toEqual(expect.arrayContaining(['W52', 'W53', 'W1']));
  });

  it('takes the last of several tasks, also from below', () => {
    expect(
      cells(': C [1d, after @a @b]', ': A [1d, from 2026-03-02] @a', ': B [3d, from 2026-03-02] @b')
    ).toEqual('C 05/03 05/03 1 A 02/03 02/03 1'.split(' '));
  });

  it('reports a circle, a missing start and an unknown name', () => {
    expect(problemsOf('gantt', ': A [after @b] @a', ': B [after @a] @b').join()).toMatch(/circle/);
    expect(problemsOf('gantt', ': A [3d]')).toEqual([expect.stringMatching(/^2 .*date/)]);
    expect(problemsOf('gantt', 'start 2026-03-02', ': A', ': B [after @x]')).toEqual([
      expect.stringMatching(/^4 .*@x/),
    ]);
  });
});

describe('work side by side', () => {
  const days = (...lines: string[]) =>
    wordsOf(svgOf('gantt', 'dates D', 'columns task, start', 'start 2026-03-02', ...lines))
      .slice(0, 10)
      .join(' ');

  it('starts together behind a fork, and goes on when all of it is done', () => {
    expect(
      days(': A [2d]', 'fork', ': B [1d]', 'and', ': C [3d]', ': D [1d]', 'join', ': E [1d]')
    ).toBe('A 2 B 4 C 4 D 7 E 8');
  });

  it('reports a fork without a join, and a join without a fork', () => {
    expect(problemsOf('gantt', 'start 2026-03-02', 'fork', ': A')).toEqual([
      expect.stringMatching(/^3 .*join/),
    ]);
    expect(problemsOf('pert', ': A [1]', 'join')).toEqual([expect.stringMatching(/^3 .*fork/)]);
  });
});

describe('pert', () => {
  it('computes dates and slack', () => {
    const words = wordsOf(
      svgOf(
        'pert',
        ': A [5] @a',
        ': B [4]',
        ': D [5/7/12] @d',
        ': C [10, after @a] @c',
        ': E [1, after @c @d]'
      )
    );
    // C: early 5 to 15, late 6.5 to 16.5
    expect(words.join(' ')).toContain('5 10 15 6.5 1.5 16.5 C');
  });

  it('reports a circle and a missing task', () => {
    expect(problemsOf('pert', ': A [1, after @b] @a', ': B [1, after @a] @b').length).toBe(1);
    expect(problemsOf('pert', ': A [1, after @x]').length).toBe(1);
  });
});

describe('git', () => {
  it('knows its branches and names', () => {
    expect(problemsOf('gitGraph', 'commit', 'checkout dev')).toEqual([
      expect.stringMatching(/^3 .*dev/),
    ]);
    expect(problemsOf('gitGraph', 'commit', 'cherry-pick @x').length).toBe(1);
    expect(problemsOf('gitGraph', 'commit', 'merge main').length).toBe(1);
  });
});

describe('figures', () => {
  it('sums up a waterfall', () => {
    expect(wordsOf(svgOf('waterfallChart', 'A : 900', 'B : -280', 'total C', 'D : 5'))).toContain(
      '620'
    );
  });

  it('refuses a flow that comes back', () => {
    expect(problemsOf('sankey', 'A --> B : 1', 'B --> C : 1', 'C --> A : 1')).toEqual([
      expect.stringMatching(/^4 /),
    ]);
  });

  it('keeps points within 0 and 1', () => {
    expect(problemsOf('quadrantChart', 'A : (2, 0.5)').length).toBe(1);
    expect(problemsOf('wardley', 'component a : (0.5, 3)').length).toBe(1);
  });

  it('sums up the groups of a treemap', () => {
    expect(wordsOf(svgOf('treemap', 'A', '  B : 10', '  C : 20', 'D : 5'))).toContain('30');
    expect(problemsOf('treemap', 'A', 'B : 1')).toEqual([expect.stringMatching(/^2 /)]);
  });

  it('knows the sets of a Venn diagram', () => {
    expect(problemsOf('venn', 'A', 'A & B as x')).toEqual([expect.stringMatching(/^3 .*B/)]);
  });
});

describe('rails', () => {
  const word = (text: string) => ({ type: 'word', text });
  const name = (text: string) => ({ type: 'name', text });

  it('reads EBNF', () => {
    expect(readEbnf('[ "-" ] digit+ | ( a, b )?')).toEqual({
      type: 'choice',
      parts: [
        {
          type: 'row',
          parts: [
            { type: 'maybe', part: word('-') },
            { type: 'loop', part: name('digit'), min: 1, max: Infinity },
          ],
        },
        { type: 'maybe', part: { type: 'row', parts: [name('a'), name('b')] } },
      ],
    });
    expect(readEbnf('3 * x ? any letter ?')).toEqual({
      type: 'row',
      parts: [
        { type: 'loop', part: name('x'), min: 3, max: 3 },
        { type: 'remark', text: 'any letter' },
      ],
    });
  });

  it('reads regular expressions', () => {
    expect(readRegex(String.raw`\+84a?[a-c_]{2,}`, false)).toEqual({
      type: 'row',
      parts: [
        word('+84'),
        { type: 'maybe', part: word('a') },
        {
          type: 'loop',
          part: { type: 'choice', parts: [word('a … c'), word('_')] },
          min: 2,
          max: Infinity,
        },
      ],
    });
  });

  it.each(['(a', 'a)', '[a', '*a', 'a{3,1}'])('refuses the expression %s', (code) => {
    expect(problemsOf('regex', code).length).toBe(1);
  });

  it.each(['( a', 'a )', '[ a', '{ a', '| *', 'a §'])('refuses the rule %s', (code) => {
    expect(problemsOf('ebnf', `x = ${code}`).length).toBe(1);
  });
});

describe('wireframe', () => {
  it('keeps the words of a tree, whatever they begin with', () => {
    expect(
      wordsOf(svgOf('wireframe', 'tree {', 'button', '  row of seats', '}', 'button OK'))
    ).toEqual(['button', 'row of seats', 'OK']);
  });

  it('reports unknown kinds and open blocks', () => {
    expect(problemsOf('wireframe', 'window A {', 'knob B').length).toBe(2);
  });
});
