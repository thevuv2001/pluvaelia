import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Ask } from './ai.js';
import { chatLimits, chatOf, isClosedIn } from './chat.js';
import type { AccountConfig } from './config.js';
import type { Database } from './database.js';
import { createTables } from './database.js';
import type { DiagramText } from './diagrams.js';
import { diagramsOf, limits } from './diagrams.js';
import { Failure } from './failure.js';
import type { Attempt } from './google.js';
import { googleAddress, newAttempt, personFrom } from './google.js';

export const base = '/api/account';
const studio = '/studio/';
const sessionDays = 30;
const maxBody = 512 * 1024;

const digest = (text: string) => createHash('sha256').update(text).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/* ---------- the request ---------- */

/** The address that the visitor used. Vercel and Nginx stand in front and speak HTTPS for it. */
function siteOf(request: IncomingMessage) {
  const host = request.headers.host ?? 'localhost';
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return { origin: `${local ? 'http' : 'https'}://${host}`, local };
}

function cookieOf(request: IncomingMessage, name: string) {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const at = part.indexOf('=');
    if (part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return '';
}

/** Where a browser allows it, the name itself forbids that another host sets the cookie. */
const cookieName = (request: IncomingMessage, name: string) =>
  `${siteOf(request).local ? '' : '__Host-'}pluvaelia-${name}`;

function setCookie(
  request: IncomingMessage,
  response: ServerResponse,
  name: string,
  value: string,
  seconds: number
) {
  const secure = siteOf(request).local ? '' : '; Secure';
  response.appendHeader(
    'Set-Cookie',
    `${cookieName(request, name)}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure}`
  );
}

async function readJson(request: IncomingMessage) {
  if (!/^application\/json\s*(;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw new Failure('invalid_request');
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    // The rest is still read, so that the caller gets the answer and not a broken connection.
    if (size <= maxBody) chunks.push(chunk);
    else if (size > maxBody * 10) request.destroy();
  }
  if (size > maxBody) throw new Failure('too_large');
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value && typeof value === 'object') return value as Record<string, unknown>;
  } catch {
    /* Answered below. */
  }
  throw new Failure('invalid_request');
}

/** A text that the database takes: Postgres has no place for the character zero. */
function textOf(value: unknown, longest: number) {
  if (typeof value !== 'string' || value.includes('\0')) throw new Failure('invalid_request');
  if (value.length > longest) throw new Failure('too_large');
  return value;
}

const diagramOf = (body: Record<string, unknown>): DiagramText => ({
  title: textOf(body.title, limits.title).trim(),
  code: textOf(body.code, limits.code),
});

/* ---------- the answers ---------- */

function send(response: ServerResponse, status: number, value: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

function goTo(response: ServerResponse, address: string) {
  response.writeHead(302, { Location: address });
  response.end();
}

const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const diagramPath = new RegExp(`^/diagrams/(${uuid})(/versions|/title|/messages)?$`);

interface Parts {
  config: AccountConfig | undefined;
  database: Database | undefined;
  /** Without it Studio says that drawing with AI is not switched on. */
  ask?: Ask;
  fetcher?: typeof fetch;
}

/** Answers the addresses below /api/account. Returns false for every other address. */
export function createAccounts({ config, database, ask, fetcher = fetch }: Parts) {
  let ready: Promise<unknown> | undefined;
  /** The database, with its tables. A start that failed is tried again by the next request. */
  async function open() {
    if (!config || !database) throw new Failure('unavailable');
    ready ??= createTables(database).catch((error: unknown) => {
      ready = undefined;
      throw error;
    });
    await ready;
    return { config, database };
  }

  async function accountOf(request: IncomingMessage) {
    const token = cookieOf(request, cookieName(request, 'session'));
    if (!token) return undefined;
    const parts = await open();
    const { rows } = await parts.database.query<{ id: string; name: string; email: string }>(
      `select a.id, a.name, a.email from session s join account a on a.id = s.account_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [digest(token)]
    );
    return rows.at(0);
  }

  async function signIn(request: IncomingMessage, response: ServerResponse) {
    const parts = await open();
    const attempt = newAttempt();
    const kept = Buffer.from(JSON.stringify(attempt)).toString('base64url');
    setCookie(request, response, 'sign-in', kept, 600);
    goTo(
      response,
      googleAddress(parts.config, attempt, `${siteOf(request).origin}${base}/callback`)
    );
  }

  /** Google sends the person back to this address, with a code or with the reason why not. */
  async function callback(request: IncomingMessage, response: ServerResponse) {
    const query = new URLSearchParams((request.url ?? '').split('?')[1]);
    const kept = cookieOf(request, cookieName(request, 'sign-in'));
    setCookie(request, response, 'sign-in', '', 0);
    // Someone who pressed Cancel at Google knows it already.
    if (query.get('error') === 'access_denied') return goTo(response, studio);
    try {
      const attempt = JSON.parse(Buffer.from(kept, 'base64url').toString('utf8')) as Attempt;
      const code = query.get('code');
      if (!code || !attempt.state || !same(attempt.state, query.get('state') ?? '')) {
        throw new Error('The sign-in was not started in this browser');
      }
      const parts = await open();
      const address = `${siteOf(request).origin}${base}/callback`;
      const person = await personFrom(parts.config, attempt, code, address, fetcher);
      const token = randomBytes(32).toString('base64url');
      await parts.database.query('delete from session where expires_at < now()');
      await parts.database.query(
        `with person as (
           insert into account (google_id, email, name) values ($1, $2, $3)
           on conflict (google_id) do update set email = excluded.email, name = excluded.name
           returning id
         )
         insert into session (token_hash, account_id, expires_at)
         select $4, id, now() + make_interval(days => $5) from person`,
        [person.googleId, person.email, person.name, digest(token), sessionDays]
      );
      setCookie(request, response, 'session', token, sessionDays * 24 * 60 * 60);
      goTo(response, `${studio}#signed-in`);
    } catch (error) {
      console.error('Sign-in:', error instanceof Error ? error.message : error);
      goTo(response, `${studio}#sign-in-failed`);
    }
  }

  async function answer(path: string, request: IncomingMessage, response: ServerResponse) {
    const { method } = request;
    const asked = `${method} ${path}`;
    if (asked === 'GET /session') {
      if (!config || !database) return send(response, 200, { available: false });
      const account = (await accountOf(request)) ?? null;
      const ai = ask && {
        limit: chatLimits.person,
        left: account ? await chatOf(database, account.id).left() : chatLimits.person,
      };
      return send(response, 200, { available: true, account, ai });
    }
    if (asked === 'GET /sign-in') return signIn(request, response);
    if (asked === 'GET /callback') return callback(request, response);

    // A page of another site cannot make the browser change anything here.
    if (method !== 'GET' && request.headers.origin !== siteOf(request).origin) {
      throw new Failure('other_site');
    }
    const account = await accountOf(request);
    if (asked === 'POST /sign-out') {
      const token = cookieOf(request, cookieName(request, 'session'));
      if (account) {
        await database!.query('delete from session where token_hash = $1', [digest(token)]);
      }
      setCookie(request, response, 'session', '', 0);
      return send(response, 200, {});
    }
    if (!account) throw new Failure('signed_out');
    if (asked === 'DELETE /') {
      await database!.query('delete from account where id = $1', [account.id]);
      setCookie(request, response, 'session', '', 0);
      return send(response, 200, {});
    }

    const diagrams = diagramsOf(database!, account.id);
    if (asked === 'GET /diagrams') {
      return send(response, 200, { diagrams: await diagrams.list() });
    }
    if (asked === 'POST /diagrams') {
      return send(response, 201, await diagrams.create(diagramOf(await readJson(request))));
    }
    const [, id, part = ''] = diagramPath.exec(path) ?? [];
    if (!id) throw new Failure('not_found');
    switch (`${method} ${part}`) {
      case 'GET ':
        return send(response, 200, await diagrams.read(id));
      case 'PUT ': {
        const body = await readJson(request);
        const revision = Number(body.revision);
        if (!Number.isInteger(revision)) throw new Failure('invalid_request');
        return send(response, 200, await diagrams.save(id, revision, diagramOf(body)));
      }
      case 'PUT /title': {
        const { title } = await readJson(request);
        const next = textOf(title, limits.title).trim();
        return send(response, 200, await diagrams.rename(id, next));
      }
      case 'GET /messages':
        return send(response, 200, {
          messages: await chatOf(database!, account.id).messages(id),
        });
      case 'POST /messages': {
        if (!ask) throw new Failure('unavailable');
        if (isClosedIn(request.headers['x-vercel-ip-country'])) {
          throw new Failure('not_in_this_country');
        }
        const body = await readJson(request);
        const asked = {
          words: textOf(body.words, chatLimits.words).trim(),
          item: textOf(body.item, chatLimits.item).trim(),
          code: textOf(body.code, chatLimits.code),
          revision: Number(body.revision),
        };
        if (!asked.words || !Number.isInteger(asked.revision)) {
          throw new Failure('invalid_request');
        }
        return send(response, 200, await chatOf(database!, account.id).send(id, asked, ask));
      }
      case 'DELETE ':
        await diagrams.remove(id);
        return send(response, 200, {});
      case 'GET /versions':
        return send(response, 200, { versions: await diagrams.versions(id) });
      default:
        throw new Failure('not_found');
    }
  }

  return async (request: IncomingMessage, response: ServerResponse) => {
    const path = (request.url ?? '/').split('?')[0];
    if (path !== base && !path.startsWith(`${base}/`)) return false;
    // What one person gets must not be kept for the next one.
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      await answer(path.slice(base.length) || '/', request, response);
    } catch (error) {
      if (response.headersSent || response.destroyed) response.destroy();
      else if (error instanceof Failure) {
        send(response, error.status, { code: error.code, ...error.more });
      } else {
        console.error(error);
        send(response, 500, { code: 'internal_error' });
      }
    }
    return true;
  };
}
