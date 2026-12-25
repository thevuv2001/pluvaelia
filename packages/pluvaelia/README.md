# Pluvaelia

Write a few lines of text and get a clean diagram: UML, BPMN, C4, ER, Gantt, WBS, charts, planning
boards and more. One syntax for all of them, no dependencies, and no browser needed.

```sh
npm install pluvaelia
```

## In code

```js
import { render } from 'pluvaelia';

const { svg, problems } = render(`
activity LR
start
: Write text @write
if: Looks right?
yes : Export it
else : Change a line >>@write
endif
stop
`);
```

`problems` lists the lines that could not be read, with `line`, `column` and `message`. The rest of
the diagram is drawn anyway. When nothing can be drawn, `render` throws a `PluvaeliaError` that
carries the same list.

| Option    | What it does                                                          |
| --------- | --------------------------------------------------------------------- |
| `theme`   | A name from `themeNames`, or an object with colors of your own        |
| `strict`  | `true` throws at the first problem instead of drawing the rest        |
| `id`      | Id of the SVG. Give each one its own when a page holds several        |
| `paper`   | `false` leaves the background out                                     |
| `measure` | Measures words with a font you have. Without it, widths are estimated |

The themes are plain, cerulean, materia, sandstone, blueprint, superhero, hacker, united and sketchy.
A line `!theme cerulean` at the top of the code picks one too.

A diagram of more than a thousand things can take seconds. Draw code from strangers in a
worker or a process that you can stop.

## On a page

One tag draws every block of code on the page:

```html
<pre class="pluvaelia">
sequence
actor Customer
participant Shop
Customer --> Shop: Place order
Shop reply: Order number
</pre>
<script src="https://cdn.jsdelivr.net/npm/pluvaelia@0.1"></script>
```

It also finds what Markdown makes of a block named `pluvaelia`. Inside HTML, write `<` as `&lt;`. Add
`data-manual` to the tag to call `pluvaelia.run()` yourself.

With a bundler:

```js
import { run } from 'pluvaelia/page';

run({ theme: 'cerulean' });
```

`pluvaelia/page` also has a `render` that asks the browser how wide words are, so boxes fit the font
exactly.

## In the terminal

```sh
npx pluvaelia plan.pluv                # writes plan.svg
npx pluvaelia plan.pluv -o out.svg -t cerulean
npx pluvaelia < plan.pluv > plan.svg
```

`npx pluvaelia --help` lists the rest. The command ends with 1 when a file could not be drawn, and
with 2 when it was called wrongly.

## More

The syntax of every type, an editor and an image API are part of
[the project on GitHub](https://github.com/thevuv2001/pluvaelia).

Released under the [MIT License](https://github.com/thevuv2001/pluvaelia/blob/main/LICENSE).
