/** The examples that a visitor can change on the front page. Each is short enough to be read at once. */
export const samples = [
  {
    id: 'activity',
    title: 'Activity',
    code: `activity
title Order a drink
start
Guest: Choose a drink
Staff: Check the stock
if: In stock?
yes
Staff: Make the drink
else
Guest: Choose another drink
endif
Guest: Pay
stop`,
  },
  {
    id: 'sequence',
    title: 'Sequence',
    code: `sequence
actor User
participant App
participant Pay as Payments
User --> App: Pay
App --> Pay: Charge the card
if [accepted]
Pay reply: Receipt
App reply: Order confirmed
else [refused]
Pay reply: Reason
App reply: Try another card
endif`,
  },
  {
    id: 'er',
    title: 'Entity relationship',
    code: `er
CUSTOMER ||--o{ ORDER : places
ORDER ||--|{ ORDER_LINE : contains
PRODUCT ||--o{ ORDER_LINE : appears in`,
  },
  {
    id: 'gantt',
    title: 'Gantt',
    code: `gantt
title Website launch
start 2026-03-02
section Prepare
Ann: Write the content [5d]
Ben: Design the pages [4d]
section Build
Ben: Develop the pages [6d]
: Connect the shop [3d]`,
  },
  {
    id: 'chart',
    title: 'Chart',
    code: `chart stacked bar
title Orders per day
x: Mon, Tue, Wed, Thu, Fri
"In store": 20, 24, 18, 30, 28
"Takeaway": 12, 15, 20, 14, 16`,
  },
];

/** What the package on npm is used with, for the front page. */
export const ways = {
  code: `import { render } from 'pluvaelia';

const { svg } = render(\`
sequence
User --> App: Pay
App reply: Receipt
\`);`,
  page: `<pre class="pluvaelia">
sequence
User --> App: Pay
App reply: Receipt
</pre>
<script
  src="https://cdn.jsdelivr.net/npm/pluvaelia@0.1"
></script>`,
  terminal: `npx pluvaelia plan.pluv
npx pluvaelia plan.pluv -t cerulean
npx pluvaelia docs/*.pluv`,
};

/** A guide of each group whose first example is the picture of the group. */
export const covers: Record<string, string> = {
  structure: 'class',
  behavior: 'state',
  flow: 'bpmn-workflow',
  data: 'er',
  planning: 'gantt',
  analysis: 'swot',
  charts: 'chart-line',
  more: 'mindmap',
};

/** The diagram that shows what an address is. */
export const addressed = `!theme cerulean
activity LR
start
: Write
: Review
: Release
stop`;

/** The theme of those pictures. */
export const coverTheme = 'cerulean';

/** Code with a mistake in it, for the part about messages. */
export const mistake = `activity
start
: Check the order
if: Paid?
yes
: Send the parcel
stop`;
