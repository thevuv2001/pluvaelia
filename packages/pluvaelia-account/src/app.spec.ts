import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import type { AddressInfo } from 'node:net';
import type { IncomingHttpHeaders } from 'node:http';
import { createServer, get } from 'node:http';
import { createAccounts } from './app.js';
import type { Database } from './database.js';
import { limits } from './diagrams.js';

const config = { databaseUrl: '', googleId: 'client', googleSecret: 'secret' };
const google = vi.fn<typeof fetch>();
const postgres = new PGlite();
const database: Database = { query: (text, values) => postgres.query(text, values) };
const accounts = createAccounts({ config, database, fetcher: google });
const server = createServer((request, response) => {
  void accounts(request, response);
});
let site = '';

beforeAll(async () => {
  // Postgres itself starts here, which takes long on a busy computer.
  await postgres.waitReady;
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  site = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);
afterAll(() => server.close());

/** The answer of Google for a person, as its token endpoint gives it. */
const token = (claims: object) =>
  Response.json({
    id_token: `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.x`,
  });

const cookies = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((line) => line.split(';')[0])
    .filter((pair) => !pair.endsWith('='))
    .join('; ');

/** Goes through the whole sign-in; `change` spoils a part of what Google answers. */
async function signIn(sub: string, change: object = {}) {
  const start = await fetch(`${site}/api/account/sign-in`, { redirect: 'manual' });
  const address = new URL(start.headers.get('location')!);
  google.mockResolvedValueOnce(
    token({
      iss: 'https://accounts.google.com',
      aud: 'client',
      sub,
      email: `${sub}@example.com`,
      name: sub,
      nonce: address.searchParams.get('nonce'),
      exp: Date.now() / 1000 + 60,
      ...change,
    })
  );
  const end = await fetch(
    `${site}/api/account/callback?code=c&state=${address.searchParams.get('state')}`,
    { redirect: 'manual', headers: { cookie: cookies(start) } }
  );
  return { address, end, cookie: cookies(end) };
}

interface Answer {
  id: string;
  code: string;
  revision: number;
  account: object | null;
  diagrams: object[];
  versions: { revision: number }[];
}

const caller =
  (cookie: string, origin = site) =>
  async (method: string, path: string, body?: object) => {
    const response = await fetch(`${site}/api/account${path}`, {
      method,
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as Answer };
  };

describe('sign-in', () => {
  it('sends the person to Google and knows them when they come back', async () => {
    const { address, end, cookie } = await signIn('ann');
    expect(address.origin).toBe('https://accounts.google.com');
    expect(address.searchParams.get('redirect_uri')).toBe(`${site}/api/account/callback`);
    expect(end.headers.get('location')).toBe('/studio/#signed-in');
    expect(end.headers.getSetCookie().at(-1)).toMatch(/HttpOnly; SameSite=Lax/);
    const { body } = await caller(cookie)('GET', '/session');
    expect(body).toMatchObject({ available: true, account: { email: 'ann@example.com' } });
  });

  it.each([
    ['for another program', { aud: 'other' }],
    ['of another issuer', { iss: 'https://example.com' }],
    ['of another sign-in', { nonce: 'other' }],
    ['that is too old', { exp: 1 }],
  ])('refuses an answer %s', async (_, change) => {
    const { end, cookie } = await signIn('ann', change);
    expect(end.headers.get('location')).toBe('/studio/#sign-in-failed');
    expect(cookie).toBe('');
  });

  it('brings the person back to the domain they came from, with cookies for HTTPS only', async () => {
    const headers = await new Promise<IncomingHttpHeaders>((done) => {
      get(`${site}/api/account/sign-in`, { headers: { host: 'www.example.com' } }, (response) => {
        response.resume();
        done(response.headers);
      });
    });
    expect(new URL(headers.location!).searchParams.get('redirect_uri')).toBe(
      'https://www.example.com/api/account/callback'
    );
    expect(headers['set-cookie']![0]).toMatch(/^__Host-pluvaelia-sign-in=.*; Path=\/; .*; Secure$/);
  });

  it('refuses a sign-in that another browser started', async () => {
    const end = await fetch(`${site}/api/account/callback?code=c&state=s`, { redirect: 'manual' });
    expect(end.headers.get('location')).toBe('/studio/#sign-in-failed');
    expect(google).not.toHaveBeenCalled();
  });

  it('ends with sign-out, also for a cookie that was copied', async () => {
    const { cookie } = await signIn('ann');
    await caller(cookie)('POST', '/sign-out');
    expect((await caller(cookie)('GET', '/session')).body.account).toBeNull();
    expect((await caller(cookie)('GET', '/diagrams')).status).toBe(401);
  });

  it('is not available without settings', async () => {
    const closed = createAccounts({ config: undefined, database: undefined });
    const other = createServer((request, response) => void closed(request, response));
    await new Promise<void>((done) => other.listen(0, '127.0.0.1', done));
    const address = `http://127.0.0.1:${(other.address() as AddressInfo).port}/api/account`;
    expect(await (await fetch(`${address}/session`)).json()).toEqual({ available: false });
    expect((await fetch(`${address}/diagrams`)).status).toBe(401);
    expect((await fetch(`${address}/sign-in`)).status).toBe(503);
    other.close();
  });
});

describe('diagrams', () => {
  const text = { title: 'Leave', code: 'activity\nstart\nstop' };

  it('keeps a diagram, and the code that was there before', async () => {
    const call = caller((await signIn('ben')).cookie);
    const made = (await call('POST', '/diagrams', text)).body;
    const path = `/diagrams/${made.id}`;
    const saved = await call('PUT', path, { ...text, code: 'activity', revision: made.revision });
    expect(saved.body).toMatchObject({ revision: 2, code: 'activity' });
    const { versions } = (await call('GET', `${path}/versions`)).body;
    expect(versions).toMatchObject([{ revision: 1, code: text.code }]);
    // Soon after, no second version is kept.
    await call('PUT', path, { ...text, code: 'state', revision: 2 });
    expect((await call('GET', `${path}/versions`)).body.versions).toHaveLength(1);
    await call('PUT', `${path}/title`, { title: 'Holiday' });
    expect((await call('GET', '/diagrams')).body.diagrams).toMatchObject([
      { id: made.id, title: 'Holiday', start: 'state', revision: 4 },
    ]);
    await call('DELETE', path);
    expect((await call('GET', path)).status).toBe(404);
  });

  it('keeps no more than the last versions', async () => {
    const call = caller((await signIn('gus')).cookie);
    const { id } = (await call('POST', '/diagrams', text)).body;
    for (let revision = 1; revision <= limits.versions + 3; revision += 1) {
      await database.query(`update diagram_version set kept_at = now() - interval '1 day'`);
      await call('PUT', `/diagrams/${id}`, { title: '', code: `v${revision}`, revision });
    }
    const { versions } = (await call('GET', `/diagrams/${id}/versions`)).body;
    expect(versions).toHaveLength(limits.versions);
    expect(versions[0].revision).toBe(limits.versions + 3);
  });

  it('does not write over what another device saved', async () => {
    const call = caller((await signIn('cat')).cookie);
    const { id } = (await call('POST', '/diagrams', text)).body;
    await call('PUT', `/diagrams/${id}`, { ...text, code: 'phone', revision: 1 });
    const late = await call('PUT', `/diagrams/${id}`, { ...text, code: 'laptop', revision: 1 });
    expect(late.status).toBe(409);
    expect(late.body).toMatchObject({ code: 'changed_elsewhere', diagram: { code: 'phone' } });
  });

  it('shows and changes nothing of another account', async () => {
    const { id } = (await caller((await signIn('dan')).cookie)('POST', '/diagrams', text)).body;
    const eve = caller((await signIn('eve')).cookie);
    expect((await eve('GET', '/diagrams')).body.diagrams).toEqual([]);
    for (const [method, path, body] of [
      ['GET', '', undefined],
      ['GET', '/versions', undefined],
      ['PUT', '', { ...text, code: 'mine', revision: 1 }],
      ['PUT', '/title', { title: 'mine' }],
    ] as const) {
      expect((await eve(method, `/diagrams/${id}${path}`, body)).status).toBe(404);
    }
    await eve('DELETE', `/diagrams/${id}`);
    const { rows } = await database.query('select code, title from diagram where id = $1', [id]);
    expect(rows).toEqual([text]);
  });

  it('refuses a change that a page of another site asks for', async () => {
    const { cookie } = await signIn('fay');
    const call = caller(cookie, 'https://example.com');
    expect((await call('POST', '/diagrams', text)).status).toBe(403);
    expect((await call('DELETE', '')).status).toBe(403);
  });

  it('limits the length and the number', async () => {
    const call = caller((await signIn('hal')).cookie);
    const long = { title: '', code: 'x'.repeat(limits.code + 1) };
    expect((await call('POST', '/diagrams', long)).status).toBe(413);
    expect((await call('POST', '/diagrams', { title: '', code: 'a\0' })).status).toBe(400);
    for (let count = 0; count < limits.diagrams; count += 1) await call('POST', '/diagrams', text);
    expect((await call('POST', '/diagrams', text)).body.code).toBe('too_many');
  });

  it('goes with the account when that is deleted', async () => {
    const { cookie } = await signIn('ida');
    const call = caller(cookie);
    const { id } = (await call('POST', '/diagrams', text)).body;
    expect((await call('DELETE', '')).status).toBe(200);
    const { rows } = await database.query('select 1 from diagram where id = $1', [id]);
    expect(rows).toEqual([]);
    expect((await call('GET', '/diagrams')).status).toBe(401);
  });
});
