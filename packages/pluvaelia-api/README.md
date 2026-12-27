# Pluvaelia image API

Takes diagram code and returns a picture. The contract is [`openapi.json`](./openapi.json)
(OpenAPI 3.1). Requests are checked against that file and the documentation page in Studio
(`docs/api/`) is drawn from it, so a change there changes both.

```sh
curl --fail-with-body http://localhost:8090/api/v1/images \
  -H 'Content-Type: application/json' \
  -o diagram.png \
  -d '{"code": "activity\nstart\n: Pay\nstop", "format": "png"}'
```

A picture also has an address of its own, for an `<img>` tag, a README or a wiki. It holds the code,
deflated and in base64url:

```js
import { deflateRawSync } from 'node:zlib';

const code = deflateRawSync('activity\nstart\n: Pay\nstop', { level: 9 }).toString('base64url');
const address = `http://localhost:8090/api/v1/images/${code}.svg?theme=cerulean`;
```

## How pictures come back fast

1. The same address is always the same picture, so browsers and CDNs keep it. A caller that has it
   gets 304 and nothing is drawn.
2. The API keeps the latest pictures in memory (`PLUVAELIA_API_MEMORY_MB`), and draws a picture once when
   several callers ask for it at the same time.
3. Only a new picture is drawn, in a page that is already open. SVG is quickest, because the browser
   has no pixels to make.

The code and the engine name a picture together, so a new version of the engine makes new pictures.

## Run it on Vercel

`vercel.json` in the root tells Vercel what to run: `pnpm build:vercel` writes `.vercel/output`, with
Studio as static files and the API as one function that brings its own Chromium
(`@sparticuz/chromium`). Import the repository in Vercel and deploy; no other setting is needed.
Sign-in is a second function, and is on when [its settings](../pluvaelia-account/README.md#settings)
are there.

- The first request after a quiet time unpacks Chromium and takes some seconds. Pictures that the CDN
  has are not affected.
- A request or a response has at most 4.5 MB there.
- The free Hobby plan is for personal or non-commercial use only
  ([terms](https://vercel.com/legal/terms), section 4). A product of a company needs Pro.
- Hobby includes 4 hours of CPU time a month. A new picture takes about 0.09 s of it on a desktop
  computer; a picture that the CDN has takes none.
- Vercel has no font for Chinese, Japanese or Korean text and for emoji.
- A key set in `PLUVAELIA_API_KEYS` keeps the pictures out of the CDN, because each caller must show it.

## Run it

Needs Chrome, Edge or another Chromium-based browser on the computer: the engine measures text
with a real browser.

```sh
pnpm install
pnpm build:api
pnpm start:api       # API and Studio on http://localhost:8090
```

While the API runs, `pnpm dev:studio` passes `/api` on to it.
`pnpm --filter @pluvaelia/api smoke` draws every sample of the guides in every format.

## Settings

| Variable                        | Default           | Meaning                                                          |
| ------------------------------- | ----------------- | ---------------------------------------------------------------- |
| `PLUVAELIA_API_KEYS`            | empty             | Keys that may call the API, separated by commas. Empty: anyone   |
| `PLUVAELIA_API_CORS_ORIGINS`    | `*`               | Web pages that may call it from a browser, separated by commas   |
| `PLUVAELIA_API_HOST`            | `127.0.0.1`       | Address to listen on; `0.0.0.0` for other computers              |
| `PLUVAELIA_API_PORT`            | `8090`            |                                                                  |
| `PLUVAELIA_API_WORKERS`         | `2`               | Diagrams drawn at the same time                                  |
| `PLUVAELIA_API_QUEUE`           | `20`              | Requests that may wait before the API answers 503                |
| `PLUVAELIA_API_TIMEOUT_MS`      | `15000`           | Time limit for one drawing                                       |
| `PLUVAELIA_API_MEMORY_MB`       | `64`              | Memory for the latest pictures                                   |
| `PLUVAELIA_API_BROWSER`         | installed browser | Path of the browser                                              |
| `PLUVAELIA_API_BROWSER_SANDBOX` | on                | `off` only inside a container, which isolates the browser itself |

## How code from strangers is handled

- The page that draws has a Content Security Policy and no network: code cannot make the server
  load an address.
- The engine writes the words of the code as plain text, so SVG files carry no scripts.
- Code length, image size, drawing time and the number of waiting requests are limited.

## Fonts

The themes name Windows fonts. The API draws with open fonts in their place (Be Vietnam Pro, Noto
Serif, JetBrains Mono, Patrick Hand; SIL Open Font License) and puts them into SVG files. Text in
an image can therefore look a little different from Studio on Windows, but is the same everywhere.
