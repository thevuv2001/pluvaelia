import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { basename, extname, join, resolve, sep } from 'node:path';

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8',
  '.zip': 'application/zip',
};

const isFolder = async (path: string) => (await stat(path).catch(() => undefined))?.isDirectory();
const isFile = async (path: string) => (await stat(path).catch(() => undefined))?.isFile();

/** Serves Pluvaelia Studio beside the API on a developer's computer. In production Nginx does that. */
export function createStatic(folders: string[]) {
  const roots = folders.map((folder) => resolve(folder));
  return async (url: string, response: ServerResponse) => {
    let path = '';
    try {
      path = decodeURIComponent(url.split('?')[0]);
    } catch {
      // Not an address of any file.
    }
    for (const root of path && !path.includes('\0') ? roots : []) {
      const asked = join(root, path);
      if (asked !== root && !asked.startsWith(root + sep)) continue;
      const file = path.endsWith('/') ? join(asked, 'index.html') : asked;
      if (
        !path.endsWith('/') &&
        (await isFolder(asked)) &&
        (await isFile(join(asked, 'index.html')))
      ) {
        // The links in a page count from its folder, so the slash at the end matters.
        response.writeHead(301, { Location: `./${encodeURIComponent(basename(asked))}/` });
        response.end();
        return;
      }
      if (!(await isFile(file))) continue;
      response.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      createReadStream(file).pipe(response);
      return;
    }
    response.writeHead(404);
    response.end();
  };
}
