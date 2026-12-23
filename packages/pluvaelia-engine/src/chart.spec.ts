/* cspell:disable */
import { render } from './index.js';

const messages = (code: string) =>
  render(code).problems.map(({ line, message }) => `${line}: ${message}`);
const count = (svg: string, part: string) => svg.split(part).length - 1;

describe('chart', () => {
  it.each([
    ['bar', 'x: A, B\n"One": 1, 2'],
    ['horizontal bar', 'x: A, B\n"One": 1, 2'],
    ['stacked bar', 'x: A, B\n"One": 1, -2\n"Two": 3, 4'],
    ['horizontal stacked bar', 'x: A, B\n"One": 1, -2'],
    ['line', '"One": 0.001, 0.002'],
    ['area', '"One": 5, 5'],
    ['mixed', 'x: A, B\nbar "One": 1, 2\nline "Two": 300, 400'],
    ['horizontal mixed', 'x: A, B\nbar "One": 1, 2\nline "Two": 300, 400'],
    ['pie', '"One": 1\n"Two": 0'],
    ['doughnut', '"One": 1'],
    ['polar area', '"One": 1\n"Two": 3'],
    ['radar', 'x: A, B, C\n"One": 1, 2, 3'],
    ['scatter', '"One": (1, 2), (-3, 4)'],
    ['bubble', '"One": (1, 2, 3), (4, 5, 0)'],
  ])('draws %s', (kind, data) => {
    const { svg, problems } = render(`chart ${kind}\ntitle T\n${data}\nshow values`);
    expect(problems).toEqual([]);
    expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    expect(svg).toContain('data-line="');
  });

  it('draws a chart where all numbers are zero', () => {
    for (const kind of ['bar', 'line', 'pie', 'polar area']) {
      const { svg, problems } = render(`chart ${kind}\n"One": 0`);
      expect(problems).toEqual([]);
      expect(svg).not.toMatch(/NaN|Infinity/);
    }
  });

  it('keeps the range and the names of the axes', () => {
    const { svg, problems } = render(
      'chart bar\nx "Quarter": Q1, Q2\ny "Million": 0 to 100 step 25\n"Actual": 30, 48'
    );
    expect(problems).toEqual([]);
    for (const word of ['Quarter', 'Million', '>25<', '>75<', '>100<']) {
      expect(svg).toContain(word);
    }
    expect(svg).not.toContain('>20<');
  });

  it('gives lines an axis of their own, unless they ask for the one of the bars', () => {
    const chart = (side: string) =>
      render(`chart mixed\nbar "A": 1, 2\nline ${side} "B": 100, 200`).svg;
    expect(chart('')).toContain('>160<');
    expect(chart('')).toContain('>0.5<');
    expect(chart('left')).not.toContain('>0.5<');
  });

  it('writes shares in a pie, and the numbers in its legend', () => {
    const { svg } = render('chart pie\n"A": 1\n"B": 3\nshow percent, values');
    for (const word of ['>25%<', '>75%<', '>A: 1<', '>B: 3<']) {
      expect(svg).toContain(word);
    }
  });

  it('uses the colors of the author, then those of the theme, then greys', () => {
    expect(render('chart bar\n"A": 1 #orange').svg).toContain('fill="orange"');
    expect(render('!theme cerulean\nchart bar\n"A": 1').svg).toContain('fill="#2fa4e7"');
    expect(count(render('chart bar\n"A": 1\n"B": 2').svg, 'fill="#4d4d4d"')).toBeGreaterThan(0);
  });

  it('explains what is wrong, with the line', () => {
    expect(messages('chart cake\n"A": 1')[0]).toMatch(/^1: .*kind of chart/);
    expect(messages('chart bar\nx: A, B\n"One": 1')).toEqual([
      '3: "One" has 1 numbers, but the chart has 2 categories.',
    ]);
    expect(messages('chart bar\n"One": 1, 2k')[0]).toMatch(/^2: "2k" is not a number/);
    expect(messages('chart bar\ny: 0 to 10\n"One": 12')[0]).toMatch(/^3: 12 is outside/);
    expect(messages('chart bubble\n"One": (1, 2)')[0]).toMatch(/must look like \(x, y, r\)/);
    expect(messages('chart pie\nx: A\n"One": 1')[0]).toMatch(/^2: .*no x line/);
    expect(messages('chart bar')[0]).toMatch(/^1: .*no data/);
    expect(messages('chart bar\nbla')[0]).toMatch(/^2: A series is written/);
  });
});
