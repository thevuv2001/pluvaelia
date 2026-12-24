# Pluvaelia engine

One reader, one model, shared layouts and one drawing standard for every type of diagram. It has no
dependencies, needs no browser, and turns code into an SVG:

```ts
import { render } from '@pluvaelia/engine';

const { svg, problems } = render(code, { theme: 'cerulean' });
```

`problems` holds the lines that could not be read, with line, column and reason. The rest of the
diagram is drawn anyway, unless `strict` is set.

It draws every type of the project, and all of them share one syntax. The first line names the type
and may turn it with `LR` or `TB`. `kind id as Name #color` declares a thing, `a --> b : words` joins
two, braces or indentation say what belongs to what, and `!theme`, `title`, `legend` and the other
lines around a drawing are the same everywhere. `activity` took over from the flowchart,
`chart` holds every chart, and `er` draws one code as tables or in the notation of Chen.

Studio and the image API use it through `packages/pluvaelia-studio/src/core/pluvaelia.ts`. Other
projects get it from npm as `pluvaelia`, built in `packages/pluvaelia`.

## Files

Code is saved as plain UTF-8 text in a `.pluv` file. There is one ending for every type, because the
first line already names the type. In Markdown the code stands in a block named `pluvaelia`. Studio
also opens `.txt` and `.md`.

## How it is organized

| Folder         | Job                                                                       |
| -------------- | ------------------------------------------------------------------------- |
| `src/core`     | Lines, patterns, problems, and the registry of types                      |
| `src/diagrams` | The words of each type. Activity and BPMN share `flowLanguage.ts`         |
| `src/layout`   | Places nodes on a grid, finds the way of each line, and parts those lines |
| `src/render`   | Shapes, text, themes and the SVG                                          |

A type is a call of `defineDiagram` with its keywords, its lines as patterns, and a function that
draws. A pattern such as `[<lane>] if : <label:text>` stands in for a regular expression.

## The language of steps

```
activity LR
title Leave request
lane Emp as Employee #dbeafe
lane Lead as "Team lead"

start Emp
Emp: Send the request @send
Lead if: Approve?
yes : Update the plan
else [wrong dates] Emp: Change them >>@send
endif
stop Emp as check
```

- A step is `lane kind: words`. Without a lane it stays in the lane of the step before.
- Behind the words stand `#color`, `@name` and `>>@name`, a jump to a named step.
- `if` / `yes` / `else` / `endif`, `switch` / `case` / `else` / `endswitch`, `fork` / `and` / `join`
  and `group words` / `end` enclose steps. Guards other than yes and no stand in square brackets.
- `note: words` stands beside the step above it, outside the flow.
- `@a --> @b : words` and `@a -.-> @b` link named steps. After `flow off` nothing else is linked.
- Kinds in an activity: rounded, square, pill, object, send, receive, document, database, input,
  subprocess, circle, hexagon, note.
- Kinds in BPMN: task, user, manual, service, script, rule, send, receive, subprocess, call, message,
  timer, signal, error, data, database, note. `pool` stands around lanes, and lines between pools
  become messages.

See `samples` for more.
