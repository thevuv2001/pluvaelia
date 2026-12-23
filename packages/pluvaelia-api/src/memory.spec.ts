// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { withMemory } from './memory.js';
import type { ImageRequest } from './request.js';

const request = (code: string, more: Partial<ImageRequest> = {}): ImageRequest => ({
  code,
  format: 'png',
  scale: 2,
  ...more,
});

const memoryOf = (maxBytes: number) => {
  const render = vi.fn(({ code }: ImageRequest) => Promise.resolve(Buffer.from(code)));
  const { render: draw } = withMemory(
    { render, ready: () => true, start: () => Promise.resolve(), close: () => Promise.resolve() },
    maxBytes
  );
  return { render, draw };
};

describe('withMemory', () => {
  it('draws the same picture once, also while it is being drawn', async () => {
    const { render, draw } = memoryOf(1000);
    const both = await Promise.all([draw(request('a')), draw(request('a'))]);
    await draw(request('a'));
    expect(both.map(String)).toEqual(['a', 'a']);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('tells pictures apart by all that changes them', async () => {
    const { render, draw } = memoryOf(1000);
    await draw(request('a'));
    await draw(request('a', { theme: 'sketchy' }));
    await draw(request('a', { scale: 3 }));
    await draw(request('a', { format: 'svg', scale: 1 }));
    await draw(request('a', { format: 'svg', scale: 2 }));
    expect(render).toHaveBeenCalledTimes(4);
  });

  it('forgets the picture that was asked for longest ago', async () => {
    const { render, draw } = memoryOf(8);
    for (const code of ['aa', 'bb', 'cc', 'dd', 'aa', 'ee']) await draw(request(code));
    render.mockClear();
    await draw(request('aa'));
    expect(render).not.toHaveBeenCalled();
    await draw(request('bb'));
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('tries again after an error', async () => {
    const { render, draw } = memoryOf(1000);
    render.mockRejectedValueOnce(new Error('busy'));
    await expect(draw(request('a'))).rejects.toThrow('busy');
    expect(String(await draw(request('a')))).toBe('a');
  });
});
