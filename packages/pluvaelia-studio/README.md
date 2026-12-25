# Pluvaelia Studio

The diagram editor and its guide pages, built with React 19, Tailwind CSS 4 and
[ReUI](https://github.com/keenthemes/reui) components.

## Run it

The built page is committed in `demos/studio/`, so Studio needs no build to run: serve
`demos/`.

To change the interface:

```sh
pnpm install
pnpm dev:studio     # opens a development server that shows every saved change
pnpm build:studio   # writes demos/studio/; commit the result
```

## Where things are

| Folder                   | What it holds                                                      |
| ------------------------ | ------------------------------------------------------------------ |
| `src/components/reui`    | ReUI components, copied from ReUI                                  |
| `src/components/ui`      | shadcn/ui components in the ReUI style, copied from ReUI           |
| `src/editor`             | The editor: toolbar, code pane, drawing pane, side panels          |
| `src/pages`, `src/shell` | The documentation: its pages, the menu and the top bar             |
| `src/site`               | The front page, privacy and terms, and the facts of the company    |
| `src/guides`             | The text and examples of the guide pages, one file per group       |
| `src/core`               | Diagram code tools without any interface: themes, samples, tidying |
| `src/lib`                | Drawing, export, saved settings, highlighting                      |

To add a component, run `npx shadcn@latest add @reui/<name>` in this folder.

## The pages of the site

| Address                | What it is                                    |
| ---------------------- | --------------------------------------------- |
| `/`                    | The front page                                |
| `/docs/`, `/docs/er/`  | The documentation, with a page for each guide |
| `/studio/`             | The editor, without a menu                    |
| `/privacy/`, `/terms/` | The legal pages                               |

`pnpm build:studio` writes all of them into `demos/`, from `src/site/render.tsx`. The front page and
the legal pages are plain HTML that needs no script. The documentation and the editor load the same
script: `data-page` on `#app` tells which of the two to show, and `data-root` how far away the root
of the site is. In development, `docs.html` and `studio.html` in this folder stand for them, at the
same addresses. The former addresses `/docs.html#guide/er` and `/studio.html` lead to the new ones.

Fill in `src/site/company.json` before you publish the site, then build again. A page leaves out
what is empty, and the build lists it:

| Field      | What it is for                                                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `website`  | `https://…` of the site: preview pictures, `sitemap.xml` and canonical links. On Vercel it can stay empty: the build there asks Vercel for the address |
| `source`   | The page of the source code, linked at the top and the bottom of the site                                                                              |
| `npm`      | The page of the package on npm, linked in the same places                                                                                              |
| `name`     | The name of the person or company behind the site                                                                                                      |
| `address`  | Their registered address                                                                                                                               |
| `email`    | The address for questions, best on the domain of the site                                                                                              |
| `law`      | The country whose law the terms follow                                                                                                                 |
| `profiles` | A list of their pages, such as LinkedIn                                                                                                                |

The texts describe what the software does. When it starts to do more with data, such as accounts or
analytics, change `src/site/texts.ts` and the date in it.

## Texts

Studio is in English. The texts of the interface are in `src/texts.ts`, those of the front page and
the legal pages in `src/site/texts.ts`, and the guides in `src/guides`.

The first example of a guide is also what **New** opens for that diagram type, so keep it short.
Every example has to draw without an error.

## Licenses

ReUI is under the MIT license, see `src/components/LICENSE-ReUI.md`. Its components build on
shadcn/ui (MIT). Be Vietnam Pro is under the SIL Open Font License, see `src/fonts/`.
