import { render } from './index.js';

const problemsOf = (...lines: string[]) =>
  render(lines.join('\n')).problems.map(({ line, message }) => `${line} ${message}`);

/** Code that somebody else wrote may be wrong on purpose. It must not stop the page that draws it. */
describe('code that is made to do harm', () => {
  it.each([
    ['activity', 'start', ': X', 'stop'],
    ['component', 'component a as X'],
    ['mindmap', 'X'],
    ['gantt', 'title X', 'start 2026-03-02', ': X [2d]'],
    ['heatmap', '| | X |', '| X | 1 |'],
  ])('writes the words of %s as words', (...lines) => {
    const words = '"><script>alert(1)</script><image href=x onerror=alert(1)>';
    const { svg } = render(lines.join('\n').replaceAll('X', words));
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).not.toMatch(/<(?:script|image)/);
  });

  it('leaves out signs that no XML file may hold', () => {
    expect(render('activity\nstart\n: a\u0000\u0001\uFFFE\uD800b 😀').svg).toContain('>ab 😀<');
  });

  it.each([
    [2, ['gantt', ': A [999999999d]', 'start 2026-03-02']],
    [3, ['gantt', 'start 2026-03-02', ': A [from 0101-01-01, to 9999-01-01]']],
    [2, ['packet', '0-999999999 : A']],
    [2, ['block', 'columns 999999999', 'block a']],
    [2, ['treemap', 'A : 999999999999999999999']],
    [2, ['funnelChart', 'A : 999999999999999999999']],
    [3, ['chart bar', 'x: a', 'A: 1e300']],
    [3, ['timing', 'analog v as V', 'v is much']],
  ])('reports a number in line %i that is too large to draw', (line, code) => {
    const { svg } = render(code.join('\n'));
    expect(svg).not.toMatch(/NaN|Infinity/);
    expect(problemsOf(...code).some((problem) => problem.startsWith(`${line} `))).toBe(true);
  });

  it('takes a coarser calendar when there are too many days', () => {
    const { svg } = render(
      'gantt\ncalendar day\nstart 1000-01-01\n: A [1d]\n: B [from 3000-01-01, 1d]'
    );
    expect(svg.length).toBeLessThan(1_000_000);
  });

  it.each(['constructor', '__proto__', 'toString'])('takes %s as a word like any other', (word) => {
    for (const code of [
      `state\nstart --> ${word}\n${word} --> stop`,
      `activity\nstart\n${word}: A\nstop`,
      `wbs\n${word}\n  A`,
      `component\n${word} a as A`,
      `!theme ${word}\nactivity\nstart`,
      `chart ${word}\nA: 1`,
    ]) {
      expect(render(code).svg).not.toMatch(/undefined|NaN|\[native/);
    }
  });

  it.each([
    ['json', '[', ']'],
    ['regex', '(', ')'],
  ])('explains %s with too much inside each other', (type, open, close) => {
    const code = `${type}\n${open.repeat(20_000)}1${close.repeat(20_000)}`;
    expect(() => render(code)).toThrow('too much stands inside each other');
  });

  it('reports a group outside a network and draws the rest', () => {
    const code = ['network', 'group g as G {', 'a as A', '}'];
    expect(problemsOf(...code)).toEqual(['2 A group stands inside the braces of a network.']);
    expect(render(code.join('\n')).svg).not.toContain('NaN');
  });
});
