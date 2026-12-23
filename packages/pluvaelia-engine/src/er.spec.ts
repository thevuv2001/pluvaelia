import { describe, expect, it } from 'vitest';
import { render } from './index.js';

const draw = (code: string) => render(code, { id: 'er' });
const count = (svg: string, part: string) => svg.split(part).length - 1;

const SHOP = `
CUSTOMER as Buyer #fde68a {
  int id PK
  string email UK "Used to sign in"
  Phone multi
  Age derived
}
ORDER weak {
  int id PK, FK
}
CUSTOMER ||--o{ ORDER : places`;

describe('er', () => {
  it('draws a table for each entity, with a row for each attribute', () => {
    const { svg, problems } = draw(`er${SHOP}`);
    expect(problems).toEqual([]);
    for (const text of ['Buyer', 'email', 'Used to sign in', 'PK, FK', 'places', '/Age']) {
      expect(svg).toContain(text);
    }
    expect(svg).not.toMatch(/NaN|undefined/);
    expect(svg).not.toContain('<ellipse');
  });

  it('draws the same code in the notation of Chen', () => {
    const { svg, problems } = draw(`er chen${SHOP}`);
    expect(problems).toEqual([]);
    // Five attributes, and a second outline for the one with several values.
    expect(count(svg, '<ellipse')).toBe(6);
    expect(svg).toContain('places');
    expect(svg).not.toMatch(/NaN|undefined/);
  });

  it('colors attributes and relations in both notations', () => {
    const code =
      '\nA {\n  Code PK #aabbcc\n  Name {\n    First #bbccdd\n  }\n}\nA ||--o{ B : has #112233';
    const table = draw(`er${code}`);
    expect(table.problems).toEqual([]);
    expect(table.svg).toMatch(/<rect[^>]*fill="#aabbcc"/);
    expect(table.svg).toMatch(/<rect[^>]*fill="#bbccdd"/);
    expect(count(table.svg, 'stroke="#112233"')).toBeGreaterThan(1);
    expect(table.svg).not.toContain('#112233<');
    const chen = draw(`er chen${code}`);
    expect(chen.problems).toEqual([]);
    expect(chen.svg).toMatch(/<ellipse[^>]*fill="#aabbcc"/);
    expect(chen.svg).toMatch(/<path[^>]*z" fill="#112233"/);
    expect(draw('er\nA ||--|| B : ticket #12').svg).toContain('ticket #12');
  });

  it('reads a block on one line', () => {
    const { svg, problems } = draw('er\nA { int id PK, string name }');
    expect(problems).toEqual([]);
    expect(svg).toContain('name');
  });

  it('keeps attributes that look like a part of the frame', () => {
    const { svg, problems } = draw('er\ntitle Books\nBOOK {\n  title\n  string caption\n}');
    expect(problems).toEqual([]);
    expect(svg).toContain('caption');
    expect(svg).toContain('Books');
  });

  it('draws a relation of an entity with itself and one between three', () => {
    for (const option of ['', ' chen', ' LR', ' chen LR']) {
      const { svg, problems } = draw(
        `er${option}\nrelationship TEACHES\nA ||-- TEACHES\nTEACHES --o{ B\nTEACHES --|{ C\nA |o--o{ A : leads`
      );
      expect(problems).toEqual([]);
      expect(svg).toContain('leads');
      expect(svg).not.toMatch(/NaN|undefined/);
    }
  });

  it('names the line that is wrong', () => {
    expect(draw('er\nA {\n  id').problems).toHaveLength(1);
    expect(draw('er\n}').problems[0].line).toBe(2);
    expect(draw('er\nA\nA').problems[0].line).toBe(3);
    expect(draw('er\nA ||==o{ B : x').problems[0].line).toBe(2);
    expect(draw('er round\nA').problems[0].line).toBe(1);
  });
});
