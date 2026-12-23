/* The API as a function of Vercel. "pnpm build:vercel" puts it beside the files of Studio. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import chromium from '@sparticuz/chromium';
import { createApi } from './app.js';
import { readConfig } from './config.js';
import { withMemory } from './memory.js';
import { createRenderer } from './renderer.js';

const ready = (async () => {
  const config = readConfig();
  // Vercel has no browser, so one comes with the function and is unpacked at the first start.
  config.browser ??= await chromium.executablePath();
  // The function is a sandbox itself, and allows the browser none of its own.
  config.sandbox = false;
  config.browserArgs = ['--no-zygote', '--disable-gpu', '--disable-dev-shm-usage'];
  const renderer = withMemory(createRenderer(config), config.memoryMb * 1024 * 1024);
  await renderer.start();
  return createApi(config, renderer);
})();
// The first request reports the error; without this line it would end the process before.
ready.catch(() => undefined);

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  const api = await ready;
  if (await api(request, response)) return;
  response.writeHead(404);
  response.end();
}
