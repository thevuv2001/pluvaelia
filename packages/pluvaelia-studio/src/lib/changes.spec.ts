import { describe, expect, it } from 'vitest';
import { changesOf } from './changes';

/** Every line that starts with a colon draws something. */
const draw = (code: string) =>
  code
    .split('\n')
    .map((line, index) => (line.trim().startsWith(':') ? `<g data-line="${index + 1}">` : ''))
    .join('');
const changes = (before: string, after: string) => changesOf(before, after, draw);

const before = 'activity\nstart\n: One\n: Two\nstop';

describe('what changed between two versions', () => {
  it('finds a step that was added', () => {
    expect(changes(before, 'activity\nstart\n: One\n: New\n: Two\nstop')).toEqual({
      added: [4],
      changed: [],
      removed: 0,
      other: false,
    });
  });

  it('tells a step written anew from one that is gone', () => {
    expect(changes(before, 'activity\nstart\n: One\n: Second\nstop').changed).toEqual([4]);
    expect(changes(before, 'activity\nstart\n: Two\nstop')).toMatchObject({
      added: [],
      removed: 1,
    });
  });

  it('does not mind the indent or lines that draw nothing', () => {
    expect(changes(before, 'activity\ntitle T\nstart\n  : One\n  : Two\nstop\n')).toEqual({
      added: [],
      changed: [],
      removed: 0,
      other: false,
    });
  });

  it('does not compare different types', () => {
    expect(changes(before, 'state\n: One').other).toBe(true);
  });
});
