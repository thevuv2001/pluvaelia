# Activity (`activity`)

A UML activity diagram: one process from start to finish. This is the default choice for a business process, an approval flow, a "swimlane", and for everything that used to be a flowchart. Steps and arrows are laid out automatically. By default there are no lanes.

## Rules

- Line 1: `activity` (top to bottom) or `activity LR` (left to right). No other direction exists.
- **Every line starts at column 0.** Nothing is indented, not even inside `if`.
- Order: `title`, `start`, steps, `stop`.
- Step: `: what is done`. Each line follows the one before it; there are no arrows to write.
- `start` is the filled circle and `stop` the bullseye.
- Leave lanes out unless the user asks who does what, or names several people, teams or systems whose handovers matter. See [With lanes](#with-lanes).
- Comments: a whole line starting with `//`.

| Line                                           | Draws                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| `: text`                                       | Step                                                                       |
| `if: question?` … `endif`                      | Diamond that opens a block                                                 |
| `yes` / `else`                                 | Opens an arm; the lines after it belong to that arm                        |
| `yes : text` / `else : text`                   | Opens an arm and writes its first step                                     |
| `yes [text]` / `else [text]`                   | Words on the arm instead of Yes and No; a step may follow on the same line |
| `switch: question?`, `case text` … `endswitch` | More than two answers; `else` takes the rest                               |
| `fork` … `and` … `join`                        | Steps that happen at the same time                                         |
| `group text` … `end`                           | Frame around the steps between                                             |
| `note: text`                                   | Note beside the step above; the flow goes on without it                    |
| `: text @name`                                 | Gives a step a name                                                        |
| `: text >>@name`                               | Jumps to the named step instead of going on; `goto @name` on its own line  |
| `flowfinal`                                    | Ends one arm only                                                          |
| `#fde68a` at the end of a step                 | Its color. Order at the end of a line: color, `@name`, `>>@name`           |

Text may contain `<b>`, `<i>`, `<u>`, `<s>`, `<code>`, `<font color="#047857">`, `<br>`, and `**bold**`, `*italic*`, `~~strike~~`.

## Basic

```pluvaelia
activity
title Sign up
start
input: Enter email and password @enter
if: Valid?
yes : Send a code
else : Show the error >>@enter
endif
database: Save the account
stop
```

## If / else with a loop

Both arms join at the step after `endif`. Leave out `else` when that side does nothing. An arm that ends with `>>@name` does not join.

```pluvaelia
activity
title Payment request
start
: Write the request @write
if: Manager agrees?
yes : Check the documents
if: More than 5,000?
yes : Director signs
endif
: Transfer the money
else : Correct the request >>@write
endif
: Receive the notice
stop
```

Each `endif` closes the nearest open `if`. Every `if` needs its own `endif`.

## Several answers, parallel steps, groups

```pluvaelia
activity
title Applications
start
document: Receive the application
switch: Which kind?
case New
: Give it a number
case Addition
: Find the old one
note: Search by ID card
case Urgent
: Tell the team lead #fde68a
endswitch
group Send the result
fork
: Send an email
and
: Send a text message
join
end
stop
```

## Shapes and signs

`kind: text` draws another shape. Use them only where the meaning fits.

| Line                                          | Draws                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| `document:`, `database:`, `input:`            | Document, stored data, data in or out                                               |
| `subprocess:`, `hexagon:`, `circle:`          | Step described elsewhere, preparation, connector                                    |
| `object:`, `send:`, `receive:`                | UML object, signal out, signal in                                                   |
| `rounded:`, `square:`, `pill:`                | Corners of one step                                                                 |
| `shape rounded`, `shape square`, `shape pill` | Corners of every step, written once below the first line. `rounded` is the default  |
| `start as dot`, `ring`, `play`                | Filled circle (default), thin circle, circle with a play sign                       |
| `stop as target`, `ring`, `square`, `check`   | Bullseye (default), thick circle, circle with a stop sign, circle with a check mark |
| `start as "Text"`, `stop as "Text"`           | Pill with these words                                                               |

## Free links

For boxes that are not one flow, such as the parts of a system. After `flow off` nothing is joined by itself; name each box and link the names.

```pluvaelia
activity LR
title Parts of the shop
flow off
: Website @web
: API @api
database: Orders @orders
@web --> @api : HTTPS
@api --> @orders
@api -.-> @web : errors
```

## With lanes

Use lanes only to show who does each step. Declare them after `title`, then write the lane's id before the colon.

- Lane: `lane Id as Shown name`. The id is one word. Use short ASCII ids and put the real text after `as`. A color at the end of the line fills the lane.
- Step: `LaneId: what is done`, `LaneId if: question?`, `LaneId document: text`. A step without a lane stays in the lane of the step before.
- `start LaneId`, `stop LaneId` and `flowfinal LaneId` stand in that lane. `>>LaneId` jumps to the first step of a lane.
- Lanes are columns; `LR` turns them into horizontal bands.

```pluvaelia
activity
title Order at the café
lane Guest
lane Staff as Barista
start Guest
Guest: Choose a drink
Staff: Confirm the order and the <b>total</b>
Guest: Pay
Staff: Prepare and serve the drink
stop Guest
```

A branch may move through several lanes:

```pluvaelia
activity
title Payment request
lane Emp as Employee
lane Mgr as Manager
lane Fin as Finance
start Emp
Emp: Write the request @write
Mgr if: Agreed?
yes Fin: Check the documents
Fin: Transfer the money
else Emp: Correct the request >>@write
endif
Emp: Receive the notice
stop Emp
```

## Common mistakes

- Arrows between ids (`A --> B`), `[ ]` shapes, `subgraph` or `style` lines. Steps follow each other without them.
- Lanes that nobody asked for. Start without them.
- `lane Our customer`. Write `lane Guest as Our customer`.
- `gateway:`. Write `if:` and close it with `endif`.
- `>>name` without `@`. `>>` alone jumps to the first step of a lane.
- Question marks and long sentences on the arms. Without `[text]` they are labelled Yes and No, so phrase the question to be answered yes or no.
