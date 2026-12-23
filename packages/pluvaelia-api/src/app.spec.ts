// @vitest-environment node
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { deflateRawSync } from 'node:zlib';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { themes } from '../../pluvaelia-studio/src/core/themes.js';
import openapi from '../openapi.json';
import { createApi } from './app.js';
import { readConfig } from './config.js';
import { documentedCodes, Problem, problemCodes } from './problem.js';

const render = vi.fn();
const config = { ...readConfig(), apiKeys: [] as string[] };
const api = createApi(config, {
  render,
  ready: () => true,
  start: () => Promise.resolve(),
  close: () => Promise.resolve(),
});
const server = createServer((request, response) => void api(request, response));
let base = '';

const post = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}/images`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});
afterAll(() => server.close());
beforeEach(() => {
  config.apiKeys = [];
  render.mockResolvedValue(Buffer.from('image'));
});

describe('the image API', () => {
  it('documents the themes and the error codes that exist', () => {
    const { theme } = openapi.components.schemas.ImageRequest.properties;
    expect(theme.enum).toEqual(themes.map(({ id }) => id));
    expect(documentedCodes).toEqual(problemCodes);
  });

  it('fills in the documented defaults', async () => {
    const response = await post({ code: 'flowchart LR' });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(await response.text()).toBe('image');
    expect(render).toHaveBeenCalledWith({ code: 'flowchart LR', format: 'png', scale: 2 });
  });

  it('draws every documented example', async () => {
    const { examples } = openapi.paths['/images'].post.requestBody.content['application/json'];
    for (const { value } of Object.values(examples)) {
      expect((await post(value)).status).toBe(200);
    }
  });

  it('names every wrong field', async () => {
    const response = await post({ format: 'gif', scale: 9, extra: 1 });
    expect(response.status).toBe(400);
    expect(response.headers.get('content-type')).toContain('application/problem+json');
    const { code, errors } = await response.json();
    expect(code).toBe('invalid_request');
    expect(errors.map(({ field }: { field: string }) => field).sort()).toEqual([
      'code',
      'extra',
      'format',
      'scale',
    ]);
    expect(render).not.toHaveBeenCalled();
  });

  it.each([
    ['broken JSON', '{', {}, 400],
    ['another content type', '{}', { 'Content-Type': 'text/plain' }, 415],
    ['a body that is too large', 'a'.repeat(300_000), {}, 413],
  ])('refuses %s', async (_, body, headers, status) => {
    expect((await post(body, headers)).status).toBe(status);
  });

  it('asks for a key only when keys are set', async () => {
    config.apiKeys = ['one', 'two'];
    const body = { code: 'pie' };
    expect((await post(body)).status).toBe(401);
    expect((await post(body, { Authorization: 'Bearer three' })).status).toBe(401);
    expect((await post(body, { Authorization: 'Bearer two' })).status).toBe(200);
  });

  it('passes on drawing errors and hides unexpected ones', async () => {
    render.mockRejectedValueOnce(new Problem('diagram_error', 'line 2'));
    expect(await (await post({ code: 'x' })).json()).toMatchObject({
      status: 422,
      detail: 'line 2',
    });
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined);
    render.mockRejectedValueOnce(new Error('secret path'));
    const response = await post({ code: 'x' });
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });

  const addressOf = (code: string, rest = '.svg') =>
    `${base}/images/${deflateRawSync(code).toString('base64url')}${rest}`;

  it('shows a picture by its address, which any cache may keep', async () => {
    const response = await fetch(addressOf('pie\n"Đỏ" : 1', '.webp?scale=3&theme=sketchy'));
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/webp');
    expect(response.headers.get('cache-control')).toMatch(/^public, max-age=\d+$/);
    expect(response.headers.get('vary')).toBeNull();
    expect(render).toHaveBeenLastCalledWith({
      code: 'pie\n"Đỏ" : 1',
      format: 'webp',
      scale: 3,
      theme: 'sketchy',
    });
  });

  it('draws nothing for a caller that has the picture', async () => {
    const address = addressOf('flowchart LR');
    const tag = (await fetch(address)).headers.get('etag')!;
    render.mockClear();
    const again = await fetch(address, { headers: { 'If-None-Match': tag } });
    expect(again.status).toBe(304);
    expect(render).not.toHaveBeenCalled();
    const other = await fetch(`${address}?theme=sketchy`, { headers: { 'If-None-Match': tag } });
    expect(other.status).toBe(200);
  });

  it('refuses a wrong address, and lets no cache keep an error', async () => {
    const wrong = [`${base}/images/!!.png`, addressOf('pie', '.gif'), addressOf('pie', '.png?x=1')];
    wrong.push(addressOf('a'.repeat(300_000), '.png'), addressOf('pie', '.png?scale=big'));
    for (const address of wrong) {
      const response = await fetch(address);
      expect(response.status, address.slice(0, 80)).toBe(400);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('keeps a picture that needs a key out of shared caches', async () => {
    config.apiKeys = ['one'];
    expect((await fetch(addressOf('pie'))).status).toBe(401);
    const response = await fetch(addressOf('pie'), { headers: { Authorization: 'Bearer one' } });
    expect(response.headers.get('cache-control')).toMatch(/^private/);
    expect(response.headers.get('vercel-cdn-cache-control')).toBeNull();
  });

  it('answers a browser that asks first, and unknown addresses', async () => {
    const asked = await fetch(`${base}/images`, { method: 'OPTIONS' });
    expect(asked.status).toBe(204);
    expect(asked.headers.get('access-control-allow-origin')).toBe('*');
    expect((await fetch(`${base}/images`)).status).toBe(405);
    expect((await fetch(`${base}/nothing`)).status).toBe(404);
    expect(await (await fetch(`${base}/openapi.json`)).json()).toEqual(openapi);
  });

  it('says what a field may hold', async () => {
    expect(await (await post({ format: 'gif' })).text()).toContain('must be one of');
  });
});
