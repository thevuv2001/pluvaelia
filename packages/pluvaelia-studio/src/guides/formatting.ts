import type { Guide } from './types';

export const formattingGuides: Guide[] = [
  {
    id: 'format',
    title: 'Text formatting',
    blurb:
      'Bold, italic, line breaks and color inside labels, and how each diagram type accepts them.',
    uses: [
      'emphasize a word or an amount inside a label',
      'break a long label over several lines',
      'highlight the few elements that readers should notice first',
    ],
    sections: [
      {
        title: 'Format a label',
        text: 'Select text in the editor and use the **B**, **I**, **U** and color buttons, or write the tags yourself. Activity diagrams accept formatting in the title, in lane headers and in every action.',
        code: `activity
title Order a drink at the <i>café</i>
start
: Choose a <b>drink</b><br><u>Less sugar</u>
: Confirm the order and the <b>total</b>
: Pay with <code>QR</code>
: Prepare and serve the drink
stop`,
      },
      {
        title: 'Supported markup',
        text: 'Labels in an activity diagram accept Markdown and a small set of HTML tags. Formats can be nested. Any other tag is drawn as plain text.',
        table: {
          head: ['Format', 'Markdown', 'HTML'],
          rows: [
            ['Bold', '`**text**`', '`<b>text</b>`'],
            ['Italic', '`*text*`', '`<i>text</i>`'],
            ['Underline', '', '`<u>text</u>`'],
            ['Strikethrough', '`~~text~~`', '`<s>text</s>`'],
            ['Monospace', '', '`<code>text</code>`'],
            ['Text color', '', '`<font color="#047857">text</font>`'],
            ['Line break', '', '`<br>`'],
          ],
        },
      },
      {
        title: 'Color a whole element',
        text: 'A color such as `#dbeafe` or `#orange` stands at the end of a line, in every type of diagram. The color button in the editor writes it for the line that holds the cursor.',
        code: `activity LR
: Order received
: Payment confirmed #dbeafe
: Order shipped`,
        note: 'Color two or three elements that matter. When everything is colored, nothing stands out.',
      },
      {
        title: 'Where the color goes',
        text: 'Everything has its color at the end of the line. A few lines carry something more behind it, and the parts of a table have colors of their own.',
        table: {
          head: ['What', 'How to set a color'],
          rows: [
            ['Any item', '`class Order #fde68a`, `Design : 4 after A #fde68a`'],
            ['An item that opens with a brace', '`package Sales #fde68a {`'],
            ['A step with a name or a jump', '`Shop: Pack #fde68a @pack`'],
            [
              'A group of a tree',
              'The color of a line in a mind map or a treemap paints all that belongs to it',
            ],
            ['A cell of a table', '`| Best #bbf7d0 |`'],
            ['JSON and YAML', '`highlight customer / name #fde68a`'],
            ['The whole diagram', '`!theme cerulean` on top'],
          ],
        },
      },
      {
        title: 'Apply a theme',
        text: 'A `!theme` line at the very top sets the colors of the whole diagram. Colors written on single elements still win over the theme. Available themes are `plain`, `cerulean`, `materia`, `sandstone`, `blueprint`, `superhero`, `hacker`, `united` and `sketchy`.',
        code: `!theme cerulean
activity LR
: Order received
: Payment confirmed
: Order shipped`,
      },
    ],
    related: ['activity', 'chart-color'],
  },
  {
    id: 'blocks',
    title: 'Kinds of blocks',
    blurb:
      'The word in front of a line decides how its block is drawn. Here are the words of every type.',
    uses: [
      'find a shape for a step, a box or a machine',
      'see which types have shapes and which have only colors',
    ],
    sections: [
      {
        title: 'The kind comes first',
        text: 'A kind stands in front of the text, in every type that has kinds. A color goes at the end of the same line, so a block can have both.',
        code: `activity LR
start
input: Order
if: In stock?
yes subprocess: Pack #fde68a
else send: Tell the customer
endif
database: Save
stop`,
      },
      {
        title: 'Kinds with a colon',
        text: 'In types whose lines are steps, messages or levels, the kind ends with a colon: `document: Invoice`.',
        table: {
          head: ['Type', 'Kinds'],
          rows: [
            [
              '[Activity](#guide/activity)',
              '`rounded` `square` `pill` `object` `send` `receive` `document` `database` `input` `subprocess` `hexagon` `circle`. `shape pill` sets all steps',
            ],
            [
              '[BPMN](#guide/bpmn-workflow)',
              '`manual` `user` `service` `script` `send` `receive` `rule` `subprocess` `call` `message` `timer` `signal` `error` `data` `database`',
            ],
            [
              '[Organization chart](#guide/org), [work breakdown](#guide/wbs), [mind map](#guide/mindmap)',
              '`square` `rounded` `pill` `circle` `hexagon` `document` `database` `subprocess`. `shape pill` sets all boxes',
            ],
            ['[Gantt](#guide/gantt)', '`milestone`'],
          ],
        },
      },
      {
        title: 'Kinds that declare a thing',
        text: 'In diagrams of boxes and arrows the kind declares the thing, without a colon: `database db as Orders`.',
        code: `component
component shop as Shop
interface pay as Payment
database db as Orders #fde68a
shop --> db
shop requires pay`,
        table: {
          head: ['Type', 'Kinds'],
          rows: [
            ['[Class](#guide/class)', '`class` `abstract` `interface` `enum` `package`'],
            ['[Package](#guide/package)', '`package` `class` `interface`'],
            ['[Component](#guide/component)', '`component` `interface` `database` `package`'],
            [
              '[Deployment](#guide/deployment)',
              '`node` `device` `environment` `artifact` `component` `database`',
            ],
            ['[Use case](#guide/usecase)', '`actor` `usecase` `system`'],
            [
              '[State machine](#guide/state)',
              '`state` `choice` `junction` `fork` `join` `history` `deep history` `entry point` `exit point` `terminate`',
            ],
            [
              '[Sequence](#guide/sequence)',
              '`participant` `actor` `boundary` `control` `entity` `database` `queue`',
            ],
            [
              '[Requirement](#guide/requirement)',
              '`requirement` `functional` `interface` `performance` `physical` `constraint` `element`',
            ],
            ['[Data flow](#guide/dfd)', '`external` `process` `store` `boundary`'],
            [
              '[C4](#guide/c4)',
              '`person` `system` `container` `component` `database` `queue` `node` `boundary`',
            ],
            [
              '[Architecture](#guide/architecture)',
              '`service` with a picture in `[ ]`, `group` `junction`',
            ],
            [
              '[Network](#guide/network)',
              '`machine` `server` `database` `disk` `router` `firewall` `internet` `cloud` `person` `phone`',
            ],
            ['[Block](#guide/block)', '`block` `round` `circle` `database` `diamond`'],
            [
              '[AI agents](#guide/agentflow)',
              '`agent` `task` `tool` `input` `person` `decision` `document` `database` `action`',
            ],
            ['[ArchiMate](#guide/archimate)', 'A layer and a kind, such as `business process`'],
            [
              '[Event model](#guide/eventmodeling)',
              '`screen` `command` `event` `view` `processor`',
            ],
            ['[Timing](#guide/timing)', '`robust` `concise` `binary` `clock` `analog`'],
            [
              '[Wireframe](#guide/wireframe)',
              'The parts of a screen, such as `button` and `input`',
            ],
          ],
        },
      },
      {
        title: 'Types where only the color changes',
        text: 'In these types the shape already has a meaning, or its size shows a number, so a line can have a color but no other shape.',
        table: {
          head: ['Group', 'Types'],
          rows: [
            [
              'The shape has a meaning',
              '[Entity relationship](#guide/er), [fault tree](#guide/faulttree), [decision tree](#guide/decisiontree), [PERT](#guide/pert), [Git graph](#guide/git), [value stream](#guide/valuestream), [Wardley map](#guide/wardley)',
            ],
            [
              'The size shows a number',
              'All charts, [Sankey](#guide/sankey), [funnel](#guide/funnel), [waterfall](#guide/waterfall), [heatmap](#guide/heatmap), [treemap](#guide/treemap), [quadrant](#guide/quadrant)',
            ],
            [
              'Cards, cells and lists',
              '[Kanban](#guide/kanban), [story map](#guide/storymap), [timeline](#guide/timeline), [user journey](#guide/journey), [table](#guide/table), [SWOT](#guide/swot), [business canvas](#guide/canvas), [Cynefin](#guide/cynefin), [tree view](#guide/tree), [fishbone](#guide/fishbone), [Venn](#guide/venn), [packet](#guide/packet)',
            ],
          ],
        },
      },
    ],
    related: ['format', 'activity', 'org'],
  },
  {
    id: 'frame',
    title: 'Title, header and legend',
    blurb: 'A title, header, footer, caption, legend and border around any type of diagram.',
    uses: [
      'say which version a diagram is and who made it',
      'explain what the colors mean',
      'number the figures of a document',
    ],
    sections: [
      {
        title: 'Around the drawing',
        text: 'These lines work in every type of diagram. Write them right below the first line, or at the very end. `left`, `center` or `right` behind the word moves a part, as in `header left Version 2`. The buttons under **Insert** write them for you.',
        code: `activity LR
title Order handling
header Version 2
caption Figure 1: from order to delivery
start
: Order
: Payment #fde68a
: Delivery
stop
legend right
  #fde68a Done by accounting
end legend
footer Internal document`,
      },
      {
        title: 'A table as legend',
        text: 'When every row of the legend starts with `|` it becomes a table. `|=` makes a heading and `<#fde68a>` fills a cell. `mainframe` draws a named border around everything.',
        code: `wbs
Tea shop
  Premises
  Menu
legend left
  |= Part |= Budget |
  | Premises | 4,500 |
  |<#fde68a> Menu | 1,200 |
end legend
mainframe Budget 2026`,
      },
      {
        title: 'Syntax reference',
        text: 'All of these are optional.',
        table: {
          head: ['Syntax', 'Meaning'],
          rows: [
            ['`title Text`', 'Title above the drawing'],
            ['`header Text`', 'Small text at the top right'],
            ['`footer Text`', 'Small text at the bottom'],
            ['`caption Text`', 'Caption below the drawing'],
            ['`mainframe Text`', 'Border with a name'],
            ['`legend right` to `end legend`', 'Legend. Also `left`, `center` and `top`'],
            ['`#fde68a Text` in a legend', 'Colored square with its meaning'],
            [
              '`header` to `end header`',
              'Header of several lines. The same works for `footer` and `caption`',
            ],
          ],
        },
      },
    ],
    related: ['format', 'gantt', 'wbs'],
  },
];
