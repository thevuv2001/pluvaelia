import { PluvaeliaError, render, themeNames, typeOf } from './index.js';

const code = 'activity\nstart\n: Write text\nstop';

describe('the package', () => {
  it('draws without a browser', () => {
    const { svg, width, height, problems } = render(code);
    expect(svg).toMatch(/^<svg .*Write.*<\/svg>$/s);
    expect(width).toBeGreaterThan(0);
    expect(height).toBeGreaterThan(0);
    expect(problems).toEqual([]);
    expect(typeOf(code)).toBe('activity');
  });

  it('knows every theme of Studio, in the code and as an option', () => {
    expect(themeNames).toHaveLength(9);
    const drawings = themeNames.map((name) => {
      const { svg, problems } = render(`!theme ${name}\n${code}`);
      expect(problems).toEqual([]);
      return svg.replace(/ data-line="\d+"/g, '');
    });
    expect(new Set(drawings).size).toBe(themeNames.length);
    const asOption = themeNames.map((theme) =>
      render(code, { theme }).svg.replace(/ data-line="\d+"/g, '')
    );
    expect(asOption).toEqual(drawings);
  });

  it('lets the line in the code win over the name of an option', () => {
    expect(render(`!theme hacker\n${code}`, { theme: 'united' }).svg).toContain('#b5e853');
  });

  it('says so when there is no such theme', () => {
    const wrong = `// Plan\n  !theme forest\n${code}`;
    const { svg, problems } = render(wrong);
    expect(svg).toContain('Write');
    expect(problems).toEqual([
      expect.objectContaining({ line: 2, column: 10, length: 6 }) as unknown,
    ]);
    expect(() => render(wrong, { strict: true })).toThrow(PluvaeliaError);
    expect(() => render(code, { theme: 'forest' })).toThrow(/no theme "forest"/);
  });

  it('makes more room for the wider letters of a fixed-width theme', () => {
    const narrow = 'activity\nstart\n: little little little little\nstop';
    const widthIn = (theme: string) => render(narrow, { theme }).width;
    expect(widthIn('hacker')).toBeGreaterThan(widthIn('plain'));
  });
});
