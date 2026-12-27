# Contributing to Pluvaelia

Thank you for helping. You do not have to write code: a diagram that looks wrong, an unclear guide or
a missing type of diagram is worth an issue.

## Report a problem

Open an issue and pick a form. For a diagram that is drawn wrong, the code of the diagram matters
most, because it lets others see the same thing. Holes in security do not go into an issue: see
[SECURITY.md](./SECURITY.md).

## Set up

You need Node.js 22.12 or later, [pnpm](https://pnpm.io), and Chrome, Edge or another Chromium-based
browser.

```sh
pnpm install
pnpm build           # Studio, the site pages, the image API and the npm package
pnpm start:api       # all of it on http://localhost:8090
```

While you work on Studio, `pnpm dev:studio` shows each change at once.

## Find your way

| You want to change                       | Look in                                                                |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| How code is read, or how a type is drawn | [`packages/pluvaelia-engine`](./packages/pluvaelia-engine/README.md)   |
| What npm gets: library, script, command  | [`packages/pluvaelia`](./packages/pluvaelia/README.md)                 |
| The editor, the guides or the site pages | [`packages/pluvaelia-studio`](./packages/pluvaelia-studio/README.md)   |
| The image API                            | [`packages/pluvaelia-api`](./packages/pluvaelia-api/README.md)         |
| Sign-in and saved diagrams               | [`packages/pluvaelia-account`](./packages/pluvaelia-account/README.md) |
| What AI assistants learn                 | [`demos/skill`](./demos/skill), and `scripts/`                         |

For a larger change, such as a new type of diagram or new syntax, open an issue first, so that we can
agree on it before you spend time.

## Before you send a change

1. Add a test when you change how code is read or drawn. Tests stand beside the code, in `*.spec.ts`.
2. Build what is committed with the code:
   - after a change in the engine or in Studio, run `pnpm build:studio`;
   - after a change in the guides or the skill, run `pnpm build:skill`.
3. Run the checks. A pull request runs the same ones.

```sh
pnpm test
pnpm typecheck
pnpm lint            # pnpm lint:fix repairs what it can
pnpm check:skill     # draws every example of the AI skill
pnpm check:npm       # installs the npm package into an empty project and uses it
```

If `check:skill` finds no browser, run `pnpm exec playwright install chromium`.

Keep a pull request to one subject, and say what a person who uses Pluvaelia will notice. By sending
it you agree that your work is released under the [MIT License](./LICENSE).
