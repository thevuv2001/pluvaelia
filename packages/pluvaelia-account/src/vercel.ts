/* The accounts as a function of Vercel, apart from the image API, so that nobody waits for a browser
   to start before they can sign in. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { startAccounts } from './start.js';

const accounts = startAccounts();

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  if (await accounts(request, response)) return;
  response.writeHead(404);
  response.end();
}
