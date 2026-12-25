import type { Guide } from './types';

/** Where somebody new begins: the first diagram, then Pluvaelia in a project of their own. */
export const startGuides: Guide[] = [
  {
    id: 'start',
    title: 'Getting started',
    blurb: 'From the first line to a finished picture, in about five minutes.',
    uses: [
      'write your first diagram without installing anything',
      'learn the few rules that every type of diagram shares',
      'save the diagram and put its picture into a document',
    ],
    sections: [
      {
        title: 'Your first diagram',
        text: 'The first line names the type of diagram. Every line below it adds one thing. Choose **Open in editor** to change this example in Pluvaelia Studio: the picture follows while you type, and nothing has to be installed.',
        code: `activity
start
: Write the text
: Look at the diagram
stop`,
      },
      {
        title: 'Give it a choice',
        text: 'In an activity diagram `if:` asks a question, `yes` and `else` begin the two answers, and `endif` brings them back together. A name in front of the colon says who does the step, and each name gets a lane.',
        code: `activity
start
Author: Write the text
Editor: Read it
if: Ready?
yes
Editor: Publish
else
Author: Change it
endif
stop`,
        note: 'When a line cannot be read, the message names the line and says what is missing. The last good picture stays until the code is right again.',
      },
      {
        title: 'Try another type',
        text: 'The way of writing stays the same: the type on the first line, one thing on each line, `-->` for an arrow and a colon in front of its text.',
        code: `sequence
actor Reader
participant Shop
Reader --> Shop: Order a book
Shop reply: Order number`,
      },
      {
        title: 'Add a title and colors',
        text: '`title` stands below the first line. A color at the end of a line paints that one thing, and `!theme` at the very top colors the whole diagram. See [Diagram themes](#themes) for all of them.',
        code: `!theme cerulean
activity LR
title From order to delivery
start
: Order
: Payment #fde68a
: Delivery
stop`,
      },
      {
        title: 'Save it and take it with you',
        text: 'Studio saves your work in the browser that you use. To keep it elsewhere, open **File**:',
        table: {
          head: ['Choose', 'What you get'],
          rows: [
            [
              'Download',
              'The code as a `.pluv` file. **Open** reads it again, and Git can compare it',
            ],
            ['Export PNG', 'A picture for documents, slides and chats'],
            ['Export SVG', 'A picture that stays sharp at every size'],
            ['Copy image', 'The picture on the clipboard, ready to paste'],
            [
              'Image address',
              'A link that shows the picture, for a README or a wiki. It holds the whole code, so anyone who has it can read the diagram',
            ],
          ],
        },
      },
      {
        title: 'What every type shares',
        text: 'Learn these once. Each guide adds the few words that belong to its own type.',
        table: {
          head: ['Syntax', 'Meaning'],
          rows: [
            ['`activity`, `sequence`, `er` and others', 'The type, on the first line'],
            ['`// text`', 'A comment, which is not drawn'],
            ['`title Text`', 'A title. See [Title, header and legend](#guide/frame) for more'],
            ['`#fde68a` at the end of a line', 'The color of that thing'],
            ['`!theme cerulean`', 'The colors of the whole diagram, on the very first line'],
            [
              '`<b>bold</b>`, `<br>`',
              'Words and line breaks. See [Text formatting](#guide/format)',
            ],
          ],
        },
      },
    ],
    related: ['install', 'activity', 'sequence', 'class', 'er', 'gantt'],
  },
  {
    id: 'install',
    title: 'Use in a project',
    blurb:
      'Draw diagrams in Node.js, on a web page or in the terminal, with the package pluvaelia from npm.',
    uses: [
      'draw the diagrams of a website or of documentation when it is built',
      'show diagrams on a page with one script tag',
      'turn files into pictures in a script or in CI',
    ],
    sections: [
      {
        title: 'Text in, SVG out',
        text: 'The package takes the code of a diagram and gives back an SVG. It does so in your program, on your page or in your terminal, without a server and without a browser to install.',
        code: `activity LR
document: plan.pluv
: pluvaelia
document: plan.svg`,
      },
      {
        title: 'Install the package',
        text: 'The package brings the engine and all themes and needs no other package. It runs in Node.js 22 or later and in current browsers.',
        snippets: [
          {
            title: 'Terminal',
            code: 'npm install pluvaelia',
          },
        ],
      },
      {
        title: 'Draw in code',
        text: '`render` takes the code and returns the SVG as text, together with the problems it found. The rest of the diagram is drawn even when a line cannot be read. When nothing can be drawn, `render` throws a `PluvaeliaError` with the same list.',
        snippets: [
          {
            title: 'draw.mjs',
            code: `import { writeFile } from 'node:fs/promises';
import { render } from 'pluvaelia';

const { svg, problems } = render(\`
sequence
actor Reader
participant Shop
Reader --> Shop: Order a book
Shop reply: Order number
\`);

for (const { line, message } of problems) {
  console.warn(\`Line \${line}: \${message}\`);
}
await writeFile('order.svg', svg);`,
          },
        ],
      },
      {
        title: 'Options of render',
        text: 'They are the second argument: `render(code, { theme: "cerulean" })`.',
        table: {
          head: ['Option', 'What it does'],
          rows: [
            ['`theme`', 'The name of a theme, or an object with colors of your own'],
            ['`strict`', '`true` throws at the first problem instead of drawing the rest'],
            ['`id`', 'The id of the SVG. Give each its own when a page holds several'],
            ['`paper`', '`false` leaves the background out'],
            ['`measure`', 'Measures words with a font you have. Without it, widths are estimated'],
          ],
        },
        note: 'A diagram of more than a thousand things can take seconds. Draw code from strangers in a worker or a process that you can stop.',
      },
      {
        title: 'Show diagrams on a web page',
        text: 'One script tag draws every block with the class `pluvaelia`. It also finds what Markdown makes of a code block named `pluvaelia`. Inside HTML, write `<` as `&lt;`.',
        snippets: [
          {
            title: 'index.html',
            code: `<pre class="pluvaelia">
activity LR
start
: Write
: Review
: Release
stop
</pre>
<script src="https://cdn.jsdelivr.net/npm/pluvaelia@0.1"></script>`,
          },
        ],
        note: 'Add `data-manual` to the script tag to choose the moment yourself, then call `pluvaelia.run()`.',
      },
      {
        title: 'With a bundler or a framework',
        text: '`pluvaelia/page` is the part for browsers. `run` draws every block on the page. Its `render` measures words with the real font of the browser, so that boxes fit exactly.',
        snippets: [
          {
            title: 'Every block on the page',
            code: `import { run } from 'pluvaelia/page';

run({ theme: 'cerulean' });`,
          },
          {
            title: 'A React component',
            code: `import { useId } from 'react';
import { render } from 'pluvaelia/page';

export function Diagram({ code }) {
  const { svg } = render(code, { id: useId() });
  return <div dangerouslySetInnerHTML={{ __html: svg }} />;
}`,
          },
        ],
      },
      {
        title: 'Draw files in the terminal',
        text: 'The command writes an SVG beside each file. It ends with 1 when a file could not be drawn, so a build can stop there, and with 2 when it was called wrongly.',
        snippets: [
          {
            title: 'Terminal',
            code: `npx pluvaelia plan.pluv
npx pluvaelia plan.pluv -o out.svg -t cerulean
npx pluvaelia docs/*.pluv
npx pluvaelia < plan.pluv > plan.svg`,
          },
        ],
        table: {
          head: ['Option', 'What it does'],
          rows: [
            ['`-o`, `--output`', 'Where to write the SVG. `-` writes it to the terminal'],
            ['`-t`, `--theme`', 'The name of a theme'],
            ['`--strict`', 'Draws nothing when a line cannot be read'],
            ['`--no-paper`', 'Leaves the background out'],
          ],
        },
      },
    ],
    related: ['start', 'format', 'activity'],
  },
];
