<p align="center">
  <img src="./demos/site/cover.png" alt="Pluvaelia: diagrams as code" width="720" />
</p>

# Pluvaelia

Write a few lines of text and get a clean diagram: UML, BPMN, C4, ER, Gantt, WBS, charts, planning
boards and more. Pluvaelia runs in the browser and works without an account.

```
activity LR
start
: Write text @write
if: Looks right?
yes : Export SVG or PNG
else : Change a line >>@write
endif
stop
```

## What is in this repository

| Part             | Folder                                                     | What it does                                                         |
| ---------------- | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| Pluvaelia engine | [`packages/pluvaelia-engine`](./packages/pluvaelia-engine) | Reads the code and draws every diagram type                          |
| Package for npm  | [`packages/pluvaelia`](./packages/pluvaelia)               | The engine for other projects: a library, a `<script>` and a command |
| Pluvaelia Studio | [`packages/pluvaelia-studio`](./packages/pluvaelia-studio) | The editor, with a guide and examples for every diagram type         |
| Image API        | [`packages/pluvaelia-api`](./packages/pluvaelia-api)       | Takes text, returns SVG, PNG, JPEG or WebP                           |
| AI skill         | [`demos/skill`](./demos/skill)                             | Teaches an AI assistant to write diagrams that Pluvaelia can draw    |

## What Pluvaelia does

- **More types.** UML with UML 2.5.1 notation, BPMN, ArchiMate, network, timing, WBS, wireframes,
  data flow, Chen ER, PERT, organization charts, fault trees, decision trees, story maps, value
  streams, SWOT, business canvases, tables, heatmaps and others.
- **One look.** Every type takes its colors, line width, arrows and text sizes from the same theme.
  There are nine themes, and `!theme cerulean` in the first line picks one.
- **Header, footer, title, legend and caption** around any diagram.
- **Pictures with an address.** `/api/v1/images/<code>.svg` can stand in an `<img>` tag, and is drawn
  only once.
- **One syntax.** Every type is written the same way and saved in a `.pluv` file.

## Run it

Needs Node.js, [pnpm](https://pnpm.io), and Chrome, Edge or another Chromium-based browser for the
image API.

```sh
pnpm install
pnpm build:studio    # Studio and the site pages
pnpm build:api       # the image API
pnpm start:api       # Studio and API on http://localhost:8090
```

To put it on the web, import the repository in Vercel: `vercel.json` has every setting. The
[API guide](./packages/pluvaelia-api/README.md#run-it-on-vercel) lists the limits there. The
[Studio guide](./packages/pluvaelia-studio/README.md) tells where the facts of the company go.

With Docker, see [`deploy`](./deploy/README.md).

## Take part

[CONTRIBUTING.md](./CONTRIBUTING.md) tells how to report a problem and how to send a change.
[SECURITY.md](./SECURITY.md) tells how to report a hole in security, and
[CHANGELOG.md](./CHANGELOG.md) what has changed. Everyone here follows the
[Code of Conduct](./CODE_OF_CONDUCT.md).

## License

Released under the [MIT License](./LICENSE).

The licenses of the packages and fonts inside Studio are in
[`demos/studio/licenses.txt`](./demos/studio/licenses.txt), which `pnpm build:studio` writes. The
build of the image API writes such a file into its `dist` folder.
