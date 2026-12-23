import { createHash, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Config } from './config.js';
import openapi from '../openapi.json';
import { Problem } from './problem.js';
import type { Renderer } from './renderer.js';
import { mediaType } from './renderer.js';
import { pictureKey } from './memory.js';
import { readImageAddress, readImageRequest } from './request.js';

const base = openapi.servers[0].url;
const maxBody = 256 * 1024;

/** Names the engine, so that a new one makes every picture new. Written by the build. */
declare const PLUVAELIA_ENGINE: string | undefined;
const engine = typeof PLUVAELIA_ENGINE === 'string' ? PLUVAELIA_ENGINE : 'development';

const day = 24 * 60 * 60;

const digest = (text: string) => createHash('sha256').update(text).digest();

function checkKey(request: IncomingMessage, keys: string[]) {
  if (!keys.length) return;
  const [, given = ''] = /^Bearer\s+(.+)$/i.exec(request.headers.authorization ?? '') ?? [];
  // Every key is compared in full, so the time taken tells nothing about them.
  const matches = keys.map((key) => timingSafeEqual(digest(key), digest(given)));
  if (!matches.includes(true)) throw new Problem('unauthorized');
}

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    // The rest is still read, so that the caller gets the answer and not a broken connection.
    if (size <= maxBody) chunks.push(chunk);
    else if (size > maxBody * 20) request.destroy();
  }
  if (size > maxBody) throw new Problem('body_too_large');
  return Buffer.concat(chunks).toString('utf8');
}

function allowOrigin(request: IncomingMessage, response: ServerResponse, origins: string[]) {
  const { origin } = request.headers;
  if (origins.includes('*')) {
    response.setHeader('Access-Control-Allow-Origin', '*');
  } else {
    response.appendHeader('Vary', 'Origin');
    if (origin && origins.includes(origin)) {
      response.setHeader('Access-Control-Allow-Origin', origin);
    }
  }
}

function sendJson(response: ServerResponse, value: unknown) {
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

/** Answers the addresses of the API. Returns false for every other address. */
export function createApi(config: Config, renderer: Renderer) {
  interface Route {
    method: string;
    answer: (request: IncomingMessage, response: ServerResponse) => unknown;
  }

  /** `/images/<code>.<format>`: a picture that a page or a README can show by its address. */
  const picture = (name: string): Route => ({
    method: 'GET',
    async answer(request, response) {
      checkKey(request, config.apiKeys);
      const query = new URLSearchParams((request.url ?? '').split('?')[1]);
      const wanted = readImageAddress(name, query);
      const tag = `"${createHash('sha256')
        .update(`${engine} ${pictureKey(wanted)}`)
        .digest('base64url')
        .slice(0, 27)}"`;
      const isOpen = !config.apiKeys.length;
      const headers = {
        ETag: tag,
        'Cache-Control': isOpen ? `public, max-age=${day}` : `private, max-age=${day}`,
        // Vercel starts with an empty cache at every deployment, so it may keep a picture for long.
        ...(isOpen && { 'Vercel-CDN-Cache-Control': `max-age=${365 * day}` }),
      };
      // The caller has this very picture, so there is nothing to draw.
      if (request.headers['if-none-match']?.includes(tag)) {
        response.writeHead(304, headers);
        response.end();
        return;
      }
      const image = await renderer.render(wanted);
      response.writeHead(200, {
        ...headers,
        'Content-Type': mediaType(wanted.format),
        'Content-Length': image.length,
        // An SVG that is opened on its own is a page; it may not run or load anything.
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; sandbox",
      });
      response.end(image);
    },
  });

  const routes: Record<string, Route> = {
    '/images': {
      method: 'POST',
      async answer(request, response) {
        checkKey(request, config.apiKeys);
        if (!/^application\/json\s*(;|$)/i.test(request.headers['content-type'] ?? '')) {
          throw new Problem('unsupported_media_type');
        }
        const wanted = readImageRequest(await readBody(request));
        const image = await renderer.render(wanted);
        response.writeHead(200, {
          'Content-Type': mediaType(wanted.format),
          'Content-Length': image.length,
          'Cache-Control': 'no-store',
        });
        response.end(image);
      },
    },
    '/health': {
      method: 'GET',
      answer(_, response) {
        if (!renderer.ready()) throw new Problem('busy', 'The browser that draws is not ready.');
        sendJson(response, { status: 'ok' });
      },
    },
    '/openapi.json': {
      method: 'GET',
      answer(_, response) {
        sendJson(response, openapi);
      },
    },
  };

  async function answer(path: string, request: IncomingMessage, response: ServerResponse) {
    const own = path.startsWith(base) ? path.slice(base.length) : '';
    const [, name] = /^\/images\/([^/]+)$/.exec(own) ?? [];
    allowOrigin(request, response, config.corsOrigins);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const route = name ? picture(name) : routes[own];
      if (!route) throw new Problem('not_found');
      if (request.method === 'OPTIONS') {
        response.writeHead(204, {
          'Access-Control-Allow-Methods': route.method,
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '86400',
        });
        response.end();
      } else if (request.method !== route.method) {
        response.setHeader('Allow', route.method);
        throw new Problem('method_not_allowed');
      } else {
        await route.answer(request, response);
      }
    } catch (error) {
      if (!(error instanceof Problem)) console.error(error);
      if (response.headersSent || response.destroyed) response.destroy();
      else (error instanceof Problem ? error : new Problem('internal_error')).send(response);
    }
  }

  return async (request: IncomingMessage, response: ServerResponse) => {
    const path = (request.url ?? '/').split('?')[0];
    if (!path.startsWith('/api/')) return false;
    await answer(path, request, response);
    return true;
  };
}
