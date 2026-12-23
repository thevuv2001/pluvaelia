const setting = (name: string) => process.env[name];

function count(name: string, fallback: number) {
  const text = setting(name);
  if (!text) return fallback;
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a whole number from 1, not "${text}"`);
  }
  return value;
}

const list = (name: string, fallback = '') =>
  (setting(name) ?? fallback)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export const readConfig = () => ({
  host: setting('PLUVAELIA_API_HOST') ?? '127.0.0.1',
  port: count('PLUVAELIA_API_PORT', 8090),
  /** Keys that may call the API. None: anyone may. */
  apiKeys: list('PLUVAELIA_API_KEYS'),
  /** Web pages that may call the API from a browser. */
  corsOrigins: list('PLUVAELIA_API_CORS_ORIGINS', '*'),
  /** Diagrams drawn at the same time, each in a browser page of its own. */
  workers: count('PLUVAELIA_API_WORKERS', 2),
  /** Requests that may wait for their turn before the API answers "busy". */
  queue: count('PLUVAELIA_API_QUEUE', 20),
  /** Memory for the last pictures, so that the same one is not drawn again. */
  memoryMb: count('PLUVAELIA_API_MEMORY_MB', 64),
  timeoutMs: count('PLUVAELIA_API_TIMEOUT_MS', 15_000),
  /** Path of a Chromium-based browser. Empty: the Chrome or Edge installed on this computer. */
  browser: setting('PLUVAELIA_API_BROWSER'),
  /** "off" where the container already isolates the browser and forbids it to build its sandbox. */
  sandbox: setting('PLUVAELIA_API_BROWSER_SANDBOX') !== 'off',
  /** More arguments for the browser, where it runs in a place that needs them. */
  browserArgs: [] as string[],
});

export type Config = ReturnType<typeof readConfig>;
