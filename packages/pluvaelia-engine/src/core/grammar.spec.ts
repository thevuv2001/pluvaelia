import { compile } from './grammar.js';

describe('patterns', () => {
  it('reads values, quotes and parts that may be left out', () => {
    const match = compile('[<lane>] if : <label:text>');
    expect(match('Sales if: In stock?')).toEqual({ lane: 'Sales', label: 'In stock?' });
    expect(match('"Sales team" IF : In stock?')).toEqual({
      lane: 'Sales team',
      label: 'In stock?',
    });
    expect(match('if: In stock?')).toEqual({ lane: undefined, label: 'In stock?' });
    expect(match('iffy: In stock?')).toBeUndefined();
  });

  it('takes one of several words, and signs without spaces', () => {
    expect(compile('lane|partition <id>')('partition A')).toEqual({ id: 'A' });
    expect(compile('@<from:name> --> @<to:name>')('@a-->@b')).toEqual({ from: 'a', to: 'b' });
  });
});
