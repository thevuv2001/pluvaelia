import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { startAccounts } from '../../pluvaelia-account/src/start.js';
import { createApi } from './app.js';
import { readConfig } from './config.js';
import { withMemory } from './memory.js';
import { createRenderer } from './renderer.js';
import { createStatic } from './static.js';

/* --static <folder>, once or more: also serve the files of these folders, the first one first. */
const { values } = parseArgs({ options: { static: { type: 'string', multiple: true } } });

const config = readConfig();
const renderer = withMemory(createRenderer(config), config.memoryMb * 1024 * 1024);
const api = createApi(config, renderer);
const accounts = startAccounts();
const files = createStatic(values.static ?? []);

const server = createServer((request, response) => {
  void (async () => {
    if (await accounts(request, response)) return;
    if (await api(request, response)) return;
    await files(request.url ?? '/', response);
  })();
});

await renderer.start();
server.listen(config.port, config.host, () => {
  const address = `http://${config.host === '127.0.0.1' ? 'localhost' : config.host}:${config.port}`;
  console.log(`Pluvaelia API: ${address}/api/v1`);
  if (values.static) console.log(`Pluvaelia Studio: ${address}/docs/api/`);
  if (!config.apiKeys.length) console.log('PLUVAELIA_API_KEYS is empty: anyone may call the API.');
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close();
    void renderer.close().finally(() => process.exit());
  });
}
