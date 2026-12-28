import { describe, expect, it } from 'vitest';
import { openVersion, versionsOf } from './versions';

const talk = (...codes: (string | null)[]) =>
  versionsOf(codes.map((code, index) => ({ id: String(index + 1), code })));

describe('versions in the chat', () => {
  it('counts only what changed the diagram', () => {
    expect(talk('A', null, 'A\n', '  A\n\n', 'B').map(({ message }) => message)).toEqual([
      '1',
      '5',
    ]);
    expect(versionsOf(null)).toEqual([]);
  });

  it('knows which version is open, also when an older one has the same code', () => {
    const versions = talk('A', 'B', 'A');
    expect(openVersion(versions, 'A')).toBe(2);
    expect(openVersion(versions, 'A', '1')).toBe(0);
    expect(openVersion(versions, 'B', '1')).toBe(1);
    expect(openVersion(versions, 'C', '1')).toBe(-1);
  });
});
