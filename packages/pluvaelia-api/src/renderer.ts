import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Browser, CDPSession, LaunchOptions, Page } from 'playwright-core';
import { chromium } from 'playwright-core';
import type { Config } from './config.js';
import type { DrawOptions, DrawResult } from './drawing.js';
import { Problem } from './problem.js';
import type { ImageFormat, ImageRequest } from './request.js';

/** The browser did not answer when asked for a photograph; a new page does. */
class Stuck extends Error {}

/** Fails with `error` where the work is not done in time. */
async function within<T>(work: Promise<T>, ms: number, error: Error): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(error), ms);
  });
  // Afterwards nobody waits for the work any more, and its page goes away under it.
  work.catch(() => undefined);
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

export interface Renderer {
  start: () => Promise<void>;
  ready: () => boolean;
  render: (request: ImageRequest) => Promise<Buffer>;
  close: () => Promise<void>;
}

/* What the browser can still photograph in one piece. */
const maxSide = 16_000;
const maxPixels = 64_000_000;
/** A page is replaced after this many drawings, so that memory it does not give back stays small. */
const drawingsPerPage = 500;

/** A photograph takes a few hundredths of a second; about one in some thousands never comes. */
const photographMs = (pixels: number) => 2000 + pixels / 4000;

const drawingWindow = { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false };

/* No address outside this list exists for the browser, and the page may not load anything else. */
const origin = 'https://pluvaelia.invalid';
const policy =
  "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; font-src data:";
const html =
  '<!doctype html><html lang="en"><meta charset="utf-8"><style>body{margin:0}body>svg{display:block}</style><body></body><script src="/page.js"></script></html>';

const mediaTypes: Record<ImageFormat, string> = {
  png: 'image/png',
  svg: 'image/svg+xml; charset=utf-8',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};
export const mediaType = (format: ImageFormat) => mediaTypes[format];

async function launch({ browser, browserArgs, sandbox }: Config) {
  const options: LaunchOptions = {
    chromiumSandbox: sandbox,
    args: [
      '--host-resolver-rules=MAP * ~NOTFOUND',
      '--force-color-profile=srgb',
      // Nobody watches the page, so a photograph need not wait for the next frame of a screen.
      '--disable-gpu-vsync',
      '--disable-frame-rate-limit',
      ...browserArgs,
    ],
  };
  if (browser) return chromium.launch({ ...options, executablePath: browser });
  const failures: string[] = [];
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ ...options, channel });
    } catch (error) {
      failures.push(String(error).split('\n')[0]);
    }
  }
  throw new Error(
    `No Chrome, Edge or Chromium could be started. Set PLUVAELIA_API_BROWSER to the path of one.\n${failures.join('\n')}`
  );
}

interface Worker {
  page: Page;
  session: CDPSession;
  drawings: number;
}

/** Draws in the pages of one headless browser, because the engine measures text with a real browser. */
export function createRenderer(config: Config): Renderer {
  let browser: Promise<Browser> | undefined;
  let running = false;
  let closed = false;
  let active = 0;
  const idle: Worker[] = [];
  const waiting: (() => void)[] = [];

  function openBrowser() {
    browser ??= launch(config).then(
      (started) => {
        running = true;
        started.on('disconnected', () => {
          running = false;
          browser = undefined;
          idle.length = 0;
          if (!closed) console.error('The browser stopped; the next request starts it again.');
        });
        return started;
      },
      (error: unknown) => {
        browser = undefined;
        throw error;
      }
    );
    return browser;
  }

  let script: Promise<Buffer> | undefined;

  async function openWorker(): Promise<Worker> {
    script ??= readFile(new URL('./page.js', import.meta.url));
    const body = await script;
    // A context of its own gives the page a process of its own, which can be stopped alone.
    const context = await (await openBrowser()).newContext({ serviceWorkers: 'block' });
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url === `${origin}/`) {
        return route.fulfill({
          contentType: 'text/html',
          headers: { 'content-security-policy': policy },
          body: html,
        });
      }
      if (url === `${origin}/page.js`) {
        return route.fulfill({ contentType: 'text/javascript; charset=utf-8', body });
      }
      return route.abort();
    });
    const page = await context.newPage();
    await page.goto(origin);
    await page.evaluate(() => window.pluvaelia.ready);
    return { page, session: await context.newCDPSession(page), drawings: 0 };
  }

  async function takeTurn() {
    if (active < config.workers) {
      active += 1;
      return;
    }
    if (waiting.length >= config.queue) throw new Problem('busy');
    await new Promise<void>((resolve) => waiting.push(resolve));
  }

  function endTurn() {
    const next = waiting.shift();
    if (next) next();
    else active -= 1;
  }

  const discard = ({ page }: Worker) =>
    void page
      .context()
      .close()
      .catch(() => undefined);

  async function draw({ page, session }: Worker, request: ImageRequest): Promise<Buffer> {
    const { format, scale, code, theme, background } = request;
    const id = `pluvaelia-${createHash('sha256').update(JSON.stringify(request)).digest('hex').slice(0, 12)}`;
    const options: DrawOptions = {
      id,
      code,
      theme,
      background,
      file: format === 'svg',
      opaque: format === 'jpeg',
    };
    // The photograph of the drawing before left its own size, and some diagrams fill the window.
    await session.send('Emulation.setDeviceMetricsOverride', drawingWindow);
    const drawn: DrawResult = await page.evaluate((value) => window.pluvaelia.draw(value), options);
    if ('error' in drawn) throw new Problem('diagram_error', drawn.error);
    if (drawn.svg !== undefined) return Buffer.from(drawn.svg);

    const { width, height } = drawn;
    const size = [Math.round(width * scale), Math.round(height * scale)];
    if (Math.max(...size) > maxSide || size[0] * size[1] > maxPixels) {
      throw new Problem(
        'image_too_large',
        `The image would be ${size.join(' x ')} pixels, over the limit of ${maxSide} per side or ${maxPixels / 1e6} million pixels. Use a smaller scale or SVG.`
      );
    }
    await session.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: scale,
      mobile: false,
    });
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(drawn.background.slice(at, at + 2), 16));
    await session.send('Emulation.setDefaultBackgroundColorOverride', {
      color: drawn.background === 'transparent' ? { r: 0, g: 0, b: 0, a: 0 } : { r, g, b, a: 1 },
    });
    const { data } = await within(
      session.send('Page.captureScreenshot', {
        format: format as Exclude<ImageFormat, 'svg'>,
        quality: format === 'png' ? undefined : 90,
      }),
      photographMs(size[0] * size[1]),
      new Stuck()
    );
    return Buffer.from(data, 'base64');
  }

  /** Draws in a page of its own. The time limit is for drawing alone, not for opening the page. */
  async function drawOnce(request: ImageRequest) {
    const worker = idle.pop() ?? (await openWorker());
    let healthy = true;
    try {
      return await within(draw(worker, request), config.timeoutMs, new Problem('timeout'));
    } catch (error) {
      healthy = error instanceof Problem && error.code !== 'timeout';
      throw error;
    } finally {
      worker.drawings += 1;
      if (healthy && running && worker.drawings < drawingsPerPage) idle.push(worker);
      else discard(worker);
    }
  }

  async function render(request: ImageRequest) {
    await takeTurn();
    try {
      return await drawOnce(request).catch((error: unknown) => {
        if (error instanceof Stuck) return drawOnce(request);
        throw error;
      });
    } catch (error) {
      throw error instanceof Stuck ? new Problem('timeout') : error;
    } finally {
      endTurn();
    }
  }

  return {
    render,
    ready: () => running,
    async start() {
      idle.push(...(await Promise.all(Array.from({ length: config.workers }, openWorker))));
    },
    async close() {
      closed = true;
      await (await browser)?.close();
    },
  };
}
