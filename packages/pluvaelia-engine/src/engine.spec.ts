/* cspell:disable */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from './core/diagram.js';
import type { Flow } from './core/flow.js';
import { readColor } from './core/colors.js';
import { activityWords } from './diagrams/activity.js';
import { bpmnWords } from './diagrams/bpmn.js';
import { FlowReader, flowRules } from './diagrams/flowLanguage.js';
import { Problems, readLines } from './core/source.js';
import { compile } from './core/grammar.js';
import { render } from './index.js';
import { place } from './layout/place.js';
import { route } from './layout/route.js';

const flowOf = (body: string, words = activityWords): { flow: Flow; problems: Problems } => {
  const problems = new Problems();
  const reader = new FlowReader(words, '', problems, { text: '', number: 1, column: 1 });
  const rules = flowRules.map(({ pattern, run }) => ({ match: compile(pattern), run }));
  for (const line of readLines(body)) {
    const isRead = rules.some(({ match, run }) => {
      const values = match(line.text);
      return values && run(reader, values, line) !== false;
    });
    if (!isRead) {
      problems.add(line, 'unknown');
    }
  }
  return { flow: reader.finish(), problems };
};

/** Edges as `label->label`, with the kind for nodes without words. */
const edgesOf = ({ nodes, edges }: Flow) =>
  edges.map(({ from, to, label }) => {
    const name = (id: number) => nodes[id].label || nodes[id].kind;
    return `${name(from)}->${name(to)}${label ? ` ${label}` : ''}`;
  });

describe('activity', () => {
  it('joins the arms of a decision in one merge', () => {
    const { flow, problems } = flowOf(`
      start
      if: OK?
      yes : A
      else [never] : B
      endif
      : C
      stop`);
    expect(problems.list).toEqual([]);
    expect(edgesOf(flow).sort()).toEqual(
      [
        'initial->OK?',
        'OK?->A Yes',
        'OK?->B never',
        'A->merge',
        'B->merge',
        'merge->C',
        'C->final',
      ].sort()
    );
  });

  it('needs no merge when only one arm goes on', () => {
    const { flow } = flowOf(`
      : A @a
      if: OK?
      else : B >>@a
      endif
      : C`);
    expect(edgesOf(flow).sort()).toEqual(['A->OK?', 'OK?->B No', 'B->A', 'OK?->C Yes'].sort());
  });

  it('writes the usual guards', () => {
    const { flow } = flowOf(`
      if: Papers complete?
      yes : Approve
      endif
      : Done`);
    expect(flow.edges.map(({ label }) => label).filter(Boolean)).toEqual(['Yes', 'No']);
  });

  it('forks, and joins what does not end', () => {
    const { flow } = flowOf(`
      : A
      fork
      : B
      and
      : C
      join
      : D`);
    expect(edgesOf(flow).sort()).toEqual(
      ['A->bar', 'bar->B', 'bar->C', 'B->bar', 'C->bar', 'bar->D'].sort()
    );
  });

  it('takes a step without a lane into the lane of the step before', () => {
    const { flow } = flowOf(`
      lane A
      lane B
      B: one
      : two
      square: three
      A send: four`);
    expect(flow.nodes.map(({ lane, kind }) => `${lane} ${kind}`)).toEqual([
      'B rounded',
      'B rounded',
      'B square',
      'A send',
    ]);
  });

  it('reads color, name and jump at the end of a step in any order', () => {
    const { flow, problems } = flowOf(`
      : one @a #fde68a
      : two #orange >>@a
      : costs #12 and a@b.c`);
    expect(problems.list).toEqual([]);
    expect(flow.nodes.map(({ label, color }) => [label, color])).toEqual([
      ['one', '#fde68a'],
      ['two', 'orange'],
      ['costs #12 and a@b.c', undefined],
    ]);
    expect(edgesOf(flow)).toContain('two->one');
  });

  it('links named steps freely', () => {
    const { flow } = flowOf(`
      flow off
      : A @a
      : B @b
      @b -.-> @a : back`);
    expect(flow.edges).toEqual([{ from: 1, to: 0, label: 'back', style: 'dashed' }]);
  });

  it('has none of the task types of BPMN', () => {
    expect(flowOf('A user: one').problems.list[0].message).toContain('no kind of step "user"');
    expect(flowOf('A user: one', bpmnWords).flow.nodes[0].icon).toBe('user');
  });
});

describe('bpmn', () => {
  it('sends messages between pools and never merges them', () => {
    const { flow } = flowOf(
      `
      pool P
      pool Q
      lane Q1
      P user: ask
      Q1 if: free?
      yes Q1 send: book
      else Q1 send: refuse
      endif
      P receive: answer`,
      bpmnWords
    );
    expect(flow.lanes.map(({ id }) => id)).toEqual(['P', 'Q1']);
    expect(flow.edges.filter(({ style }) => style === 'message')).toHaveLength(3);
    expect(flow.nodes.filter(({ kind }) => kind === 'gateway')).toHaveLength(1);
  });
});

describe('problems', () => {
  it('tells the line and draws the rest', () => {
    const { svg, problems } = render('activity\n: one\n  one --> two\n: three\nif: open?');
    expect(problems.map(({ line, column, length }) => [line, column, length])).toEqual([
      [3, 3, 11],
      [5, 1, 9],
    ]);
    expect(svg).toContain('three');
  });

  it('throws in strict mode, and always for an unknown type', () => {
    expect(() => render('activity\nendif', { strict: true })).toThrow('Line 2');
    expect(() => parse('flowchart TD\nA --> B')).toThrow('activity, bpmn');
    expect(() => render('')).toThrow('Line 1');
  });

  it('draws a diagram with nothing in it', () => {
    expect(render('activity').svg).toContain('<svg');
  });
});

describe('drawing', () => {
  it('escapes the words of the author', () => {
    const { svg } = render('activity\ntitle a <b> & "c"\n: <script>x</script>');
    expect(svg).not.toContain('<script');
    expect(svg).toContain('&lt;script&gt;');
  });

  it('knows colors by number and by name', () => {
    expect(readColor('#ABC')).toBe('#abc');
    expect(readColor('#orange')).toBe('orange');
    expect(readColor('#12')).toBeUndefined();
  });

  const folder = path.resolve(__dirname, '../samples');
  it.each(fs.readdirSync(folder).filter((name) => name.endsWith('.txt')))(
    'draws %s without a problem',
    (file) => {
      const { svg, problems } = render(fs.readFileSync(path.join(folder, file), 'utf8'));
      expect(problems).toEqual([]);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  );
});

/** Diagrams nobody would think of, the same ones in every run. */
const randomDiagram = (seed: number, words = activityWords): Flow => {
  let state = seed * 7919 + 1;
  const random = (count: number) => {
    state = (state * 48271) % 2147483647;
    return state % count;
  };
  const lines = ['lane A', 'lane B', 'lane C', 'A: first @n0'];
  let names = 1;
  const block = (depth: number) => {
    for (let i = 0; i <= random(3); i++) {
      const lane = 'ABC'[random(3)];
      const kind = depth > 2 ? 0 : random(6);
      if (kind === 1) {
        lines.push(`${lane} if: q?`, 'yes');
        block(depth + 1);
        lines.push('else');
        block(depth + 1);
        lines.push('endif');
      } else if (kind === 2) {
        lines.push(`${lane} switch: q?`);
        for (let arm = 0; arm < 3; arm++) {
          lines.push(`case ${arm}`);
          block(depth + 1);
        }
        lines.push('endswitch');
      } else if (kind === 3) {
        lines.push(`${lane} fork`);
        block(depth + 1);
        lines.push('and');
        block(depth + 1);
        lines.push('join');
      } else {
        lines.push(`${lane}: step @n${names++}`);
      }
    }
  };
  block(0);
  block(0);
  for (let i = 0; i < random(4); i++) {
    lines.push(`@n${random(names)} --> @n${random(names)}`);
  }
  return flowOf(lines.join('\n'), words).flow;
};

describe.each([
  ['activity', activityWords],
  ['bpmn', bpmnWords],
])('layout of any %s', (_, words) => {
  it('gives each node a cell of its own, and leads every line around the others', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const flow = randomDiagram(seed, words);
      const placed = place(flow);
      const cells = new Map<string, number>();
      for (const { id } of flow.nodes) {
        for (let c = placed.span[id][0]; c <= placed.span[id][1]; c++) {
          const cell = `${2 * placed.row[id] + 1}:${2 * c + 1}`;
          expect(cells.has(cell), `seed ${seed}`).toBe(false);
          cells.set(cell, id);
        }
      }
      for (const [i, points] of route(flow, placed).entries()) {
        const { from, to } = flow.edges[i];
        if (from === to) {
          continue;
        }
        expect(points.length, `seed ${seed}`).toBeGreaterThan(1);
        for (let k = 1; k < points.length; k++) {
          const [x1, y1] = points[k - 1];
          const [x2, y2] = points[k];
          const steps = Math.abs(x2 - x1) + Math.abs(y2 - y1);
          for (let s = 0; s <= steps; s++) {
            const x = x1 + Math.sign(x2 - x1) * s;
            const y = y1 + Math.sign(y2 - y1) * s;
            const met = cells.get(`${y}:${x}`);
            // An expectation for each step would take most of the time of the test.
            if (met !== undefined && met !== from && met !== to) {
              expect.fail(`seed ${seed}: line ${i} runs through node ${met}`);
            }
          }
        }
      }
    }
  });
});

describe('notes', () => {
  it('stand beside the step above, outside the flow', () => {
    const { flow } = flowOf(`
      start
      : A
      note: Remember
      : B`);
    expect(edgesOf(flow)).toEqual(['initial->A', 'A->Remember', 'A->B']);
    const { row, column } = place(flow);
    expect(row[2]).toBe(row[1]);
    expect(column[2]).not.toBe(column[1]);
  });
});

describe('words', () => {
  const draw = (words: string) => render(`activity\n: ${words}`).svg;

  it('reads HTML and Markdown marks, also inside each other', () => {
    expect(draw('<b>one <i>two</i></b>')).toContain(
      '<tspan font-weight="600">one </tspan><tspan font-weight="600" font-style="italic">two</tspan>'
    );
    expect(draw('**one** ~~two~~')).toContain('<tspan text-decoration="line-through">two</tspan>');
    expect(draw('<font color="#047857">one</font> two')).toMatch(/fill="#047857">one<\/tspan> two/);
  });

  it('shows any other tag as text', () => {
    expect(draw('<script>x</script>')).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(draw('<font color="red&quot; onload=x">y</font>')).not.toMatch(/<[^>]*onload/);
  });

  it('measures with the fonts of the page when it is given a way to', () => {
    const wide = render('activity\n: word', { measure: (text) => text.length * 50 });
    expect(wide.width).toBeGreaterThan(render('activity\n: word').width);
  });
});

describe('frame', () => {
  it('reads single lines, blocks and the rows of a legend', () => {
    const { frame, problems } = parse(`activity
      title "Orders"
      header left Draft
      : A
      footer
        One
        Two
      end footer
      legend right
        #fde68a Late
        plain
      end legend`);
    expect(problems.list).toEqual([]);
    expect(frame).toEqual({
      title: 'Orders',
      header: { text: 'Draft', side: 'left' },
      footer: { text: 'One<br>Two', side: 'center' },
      legend: {
        side: 'right',
        top: false,
        table: false,
        rows: [[{ text: 'Late', color: '#fde68a' }], [{ text: 'plain' }]],
      },
    });
  });

  it('reads a legend that is a table', () => {
    const { frame } = parse('activity\nlegend\n|= Part |<#fff> 5 |\nend legend');
    expect(frame.legend?.rows).toEqual([
      [
        { text: 'Part', bold: true, color: undefined },
        { text: '5', bold: false, color: '#fff' },
      ],
    ]);
  });
});

describe('problems and themes', () => {
  it('explains problems with the line in the whole code', () => {
    const code = '!theme plain\nactivity\nif: A?';
    expect(() => render(code, { strict: true })).toThrow('Line 3: This if has no endif.');
  });

  it('takes colors of its own', () => {
    const theme = {
      paper: '#010101',
      ink: '#020202',
      border: '#030303',
      node: '#040404',
      text: '#050505',
      soft: '#060606',
      font: 'serif',
    };
    const { svg } = render('activity\nstart\n: A', { theme });
    for (const color of ['#010101', '#020202', '#030303', '#040404', '#050505']) {
      expect(svg).toContain(color);
    }
  });
});
