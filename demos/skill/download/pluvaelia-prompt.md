# Pluvaelia diagrams

Pluvaelia draws diagrams from text. All types share **one syntax of its own**. Follow this skill rather than memory. UML diagrams are drawn with UML 2.5.1 notation. `flowchart` does not exist: write `activity`.

## Steps

1. Pick the type from the table below.
2. **Read its section below before writing.** Each has the exact rules, indentation and a working example to adapt.
3. Write the code and go through the checklist.
4. Answer with one ` ```pluvaelia ` code block per diagram, holding only Pluvaelia code. The user pastes it into the editor of Pluvaelia Studio.

## Pick the type

| The user wants                                                         | First line                 | Reference                                              |
| ---------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------ |
| Process, steps and decisions, approval, flowchart, swimlane            | `activity`                 | section `activity`                     |
| BPMN with task types and pools                                         | `bpmn`                     | section `bpmn`                             |
| Messages between systems or people over time                           | `sequence`                 | section `sequence`                     |
| States of one thing                                                    | `state`                    | section `state`                           |
| States of several parts on one time axis                               | `timing`                   | section `timing`                         |
| User experience with scores                                            | `journey`                  | section `journey`                       |
| Classes                                                                | `class`                    | section `class`                           |
| Instances with real values                                             | `object`                   | section `object`                         |
| Packages and their dependencies                                        | `package`                  | section `package`                       |
| Components and interfaces (UML)                                        | `component`                | section `component`                   |
| Artifacts on machines (UML)                                            | `deployment`               | section `deployment`                 |
| Database tables                                                        | `er`                       | section `er`                                 |
| Entities and relationships in Chen notation (diamonds, ovals)          | `er chen`                  | section `er`                                 |
| Data flow diagram (DFD), trust boundaries                              | `dataflow`                 | section `data-flow`                   |
| Actors and use cases                                                   | `usecase`                  | section `usecase`                       |
| C4 model, only when the user says C4                                   | `c4`                       | section `c4`                                 |
| Cloud services with icons                                              | `architecture`             | section `architecture`             |
| Networks, machines and addresses                                       | `network`                  | section `network`                       |
| Enterprise architecture, when the user says ArchiMate                  | `archimate`                | section `archimate`                   |
| Data of a JSON or YAML file                                            | `json`, `yaml`             | section `json`, section `yaml` |
| Boxes on a grid                                                        | `block`                    | section `block`                           |
| Packet or register fields                                              | `packet`                   | section `packet`                         |
| Requirements                                                           | `requirement`              | section `requirement`               |
| Schedule with durations                                                | `gantt`                    | section `gantt`                           |
| Work breakdown (WBS)                                                   | `wbs`                      | section `wbs`                               |
| Tasks that wait for each other, critical path, PERT                    | `pert`                     | section `pert`                             |
| Who reports to whom                                                    | `orgChart`                 | section `org-chart`                   |
| User stories by step and release                                       | `storyMap`                 | section `story-map`                   |
| Milestones                                                             | `timeline`                 | section `timeline`                     |
| Branches and commits                                                   | `gitGraph`                 | section `gitgraph`                     |
| Task board                                                             | `kanban`                   | section `kanban`                         |
| Numbers: bar, line, area, pie, doughnut, radar, scatter, bubble, mixed | `chart bar`, `chart line`… | section `chart`                           |
| Two-axis priority map                                                  | `quadrantChart`            | section `quadrant`                     |
| Flow of money or quantities                                            | `sankey`                   | section `sankey`                         |
| Shares in nested groups                                                | `treemap`                  | section `treemap`                       |
| What is left after each stage                                          | `funnelChart`              | section `funnel`                         |
| Amounts added and taken away up to a total                             | `waterfallChart`           | section `waterfall`                   |
| Table of numbers shaded by value                                       | `heatmap`                  | section `heatmap`                       |
| Ideas around a topic                                                   | `mindmap`                  | section `mindmap`                       |
| Sketch of a screen or a form                                           | `wireframe`                | section `wireframe`                   |
| Folder tree                                                            | `treeView`                 | section `treeview`                     |
| Overlapping sets                                                       | `venn`                     | section `venn`                             |
| Causes of a problem                                                    | `fishbone`                 | section `fishbone`                     |
| Causes with AND, OR and probabilities                                  | `faultTree`                | section `fault-tree`                 |
| Options with costs and chances, or questions and answers               | `decisionTree`             | section `decision-tree`           |
| RACI, a comparison or another table as an image                        | `table`                    | section `table`                           |
| SWOT                                                                   | `swot`                     | section `swot`                             |
| Business model canvas                                                  | `businessCanvas`           | section `business-canvas`       |
| Work and waiting time of a process (VSM)                               | `valueStream`              | section `value-stream`             |
| Regular expression                                                     | `regex`                    | section `regex`                           |
| Grammar                                                                | `ebnf`                     | section `ebnf`                             |
| Strategy map                                                           | `wardley`                  | section `wardley`                       |
| Sorting problems by complexity                                         | `cynefin`                  | section `cynefin`                       |
| Event modeling                                                         | `eventModel`               | section `event-model`               |
| LLM agents and tools                                                   | `agentflow`                | section `agent-flow`                 |

Any type can have a title, header, footer, caption and legend: read section `frame`. For themes and colors read section `theme-and-color`.

## Format shared by all types

- Line 1 is the name of the type, then `LR` or `TB` where the type has a direction. An optional `!theme name` stands above it.
- Every line after it starts at **column 0**. What belongs to a line above it is **2 spaces** deeper. No tabs.
- `kind id as Name` declares a thing: `actor guest as Customer`. The id is short ASCII, the name is what people see.
- `a --> b : words` joins two things. `-->` is solid, `-.->` dashed. Words come after `:`.
- A thing that holds others opens `{` at the end of its line and closes with `}` on a line of its own.
- A kind decides the shape of a block. `orgChart`, `wbs` and `mindmap` take one before a colon: `pill: Lan | Director`.
- A color such as `#fde68a` stands at the end of the line, before a `{`. There are no `style` or `classDef` lines.
- `note id: words` puts a note beside a thing in the diagrams of boxes and arrows.
- One statement per line. A comment is its own line starting with `//`.
- A piece of work is `who kind: words [details] #color @name` in `activity`, `bpmn`, `sequence`, `gantt`, `pert`, `journey` and on the cards of `kanban`. `who`, the kind, the details, the color and the name can each be left out, but the colon stays: `: Pay`.
- `if` … `else` … `endif` and `fork` … `and` … `join` mean the same in every type that has them.
- In `activity`, `bpmn`, `sequence`, `gantt` and `pert` nothing is indented.
- In `mindmap`, `treeView`, `treemap`, `fishbone`, `kanban`, `orgChart`, `wbs`, `faultTree`, `decisionTree`, `storyMap` and `yaml` the indentation is the structure. The first line below the type is the root or the first group, at column 0.

## Checklist

- The first line is spelled exactly as in the table, including capitals (`gitGraph`, `treeView`, `storyMap`).
- Ids are short ASCII words without spaces or accents (`approve`, `t1`). The text the user sees goes behind `as` or `:`, in the user's language with full accents.
- Every `if`, `switch` and `fork` has its `endif`, `endswitch` and `join`; every `loop`, `box` and `group` has its `end`; every `{` has its `}`.
- There are no arrows between the steps of `activity` and `bpmn`. `gantt` and `pert` have none either: a task follows the one above it, or names others with `after @name`. All others use `-->`, and `sequence` answers with `B reply: words`.
- Every id used in an arrow exists.
- The diagram is readable: about 5 to 20 elements, short labels, split in two when larger.

When the user reports an error from Pluvaelia Studio, it names a line. Compare that line with the reference file of the type, fix it, and return the whole corrected code.

## Example

Request: "Draw how a leave request is approved."

```pluvaelia
activity
title Leave request
start
: Send the request
: Manager reads it
if: Approved?
yes : Record the days off
else : Write the reason
endif
: Receive the answer
stop
```

---

<!-- section activity -->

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

---

<!-- section agent-flow -->

# AI agents (`agentflow`)

An agent flow shows which AI agents work together, their tasks and the tools they use.

## Agents, tasks and tools

`agent` with `{ }` frames what one agent does. The kind in front says what a part is, and `-->` is the next step, with words after the colon.

| Kind                            | Meaning                                   |
| ------------------------------- | ----------------------------------------- |
| `agent`                         | Works on its own with a model             |
| `task`                          | One piece of work                         |
| `tool`                          | Something an agent can call               |
| `input`, `document`, `database` | What goes in, is read or kept             |
| `decision`, `person`            | Where the way splits, or a person decides |
| `action`                        | Something sent or published               |

```pluvaelia
agentflow
person user as User
agent team as Research team {
  agent plan as Planner
  tool search as Web search
  task write as Write the report
  decision ok as Enough?
}
document out as Report
user --> plan : question
plan --> search
search --> ok
ok --> plan : not yet
ok --> write : yes
write --> out
```

---

<!-- section archimate -->

# ArchiMate (`archimate`)

An ArchiMate diagram shows how the business, the applications and the technology of an organization depend on each other.

## Elements and relationships

An element is its layer, its kind, an id and a name. The layer decides the color. A relationship is a verb between two ids.

```pluvaelia
archimate
business actor guest as Customer
business service sell as Sales
business process order as Take an order
application component web as Web shop
technology node server as Server
sell serves guest
order realizes sell
web serves order
server serves web
```

## Groups and motivation

`group` with `{ }` frames elements. The motivation layer tells why something is built. `-->` with words draws any other link.

| Layer            | Kinds                                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `strategy`       | `resource` `capability` `course` `value`                                                                                      |
| `business`       | `actor` `role` `collaboration` `interface` `process` `function` `interaction` `event` `service` `object` `contract` `product` |
| `application`    | `component` `collaboration` `interface` `process` `function` `event` `service` `data`                                         |
| `technology`     | `node` `device` `software` `interface` `process` `function` `event` `service` `artifact` `network` `path`                     |
| `physical`       | `equipment` `facility` `material` `network`                                                                                   |
| `motivation`     | `stakeholder` `driver` `assessment` `goal` `outcome` `principle` `requirement` `constraint` `meaning` `value`                 |
| `implementation` | `work` `deliverable` `event` `plateau` `gap`                                                                                  |
| Verbs            | `composes` `aggregates` `assigned` `realizes` `serves` `accesses` `influences` `triggers` `flows` `specializes` `associates`  |

```pluvaelia
archimate
motivation goal grow as Sell more
group shop as Shop {
  application component web as Web shop
  application service api as Orders
  application data list as Order list
}
api influences grow
web realizes api
api accesses list
```

---

<!-- section architecture -->

# Architecture (`architecture`)

An architecture diagram shows services with icons and the connections between them.

## Groups, services and links

`service` draws a picture with a name below, and the picture is named in `[ ]`. `group` with `{ }` frames services that run in one place. `-->` links two services.

| Picture      | Meaning  |
| ------------ | -------- |
| `[server]`   | Server   |
| `[database]` | Database |
| `[disk]`     | Files    |
| `[cloud]`    | Cloud    |
| `[internet]` | Internet |

```pluvaelia
architecture
service net as Internet [internet]
group cloud as Cloud {
  service api as API [server]
  service db as Database [database]
  service disk as Files [disk]
}
net --> api
api --> db
api --> disk
```

## Direction, words and junctions

`TB` in the first line draws from top to bottom. Words after the colon stand on the link. `junction` is a point where several links meet, and a color goes at the end of a line.

```pluvaelia
architecture TB
service web as Web [server]
service app as Mobile app [internet]
junction meet
group back as Services #dbeafe {
  service api as Orders [server]
  service db as Data [database]
}
web --> meet
app --> meet
meet --> api : HTTPS
api --> db
```

---

<!-- section block -->

# Block (`block`)

A block diagram places boxes on a grid that you control.

## Columns and blocks

`columns 3` sets the width of the grid. Blocks fill it from left to right, one per line. `span 2` makes a block two columns wide, and `space` leaves a cell empty.

| Kind       | Shape               |
| ---------- | ------------------- |
| `block`    | Box                 |
| `round`    | Box with round ends |
| `circle`   | Circle              |
| `database` | Drum                |
| `diamond`  | Diamond             |

```pluvaelia
block
columns 3
block web as Web app span 3
block orders as Orders
block pay as Payments
block log as Logs #fde68a
space
database db as Data
```

## Arrows

`a --> b : words` links two blocks and `-.->` is dashed. Leave a column empty with `space` when the words need room.

```pluvaelia
block
columns 5
block order as Order
space
block pay as Payment
space
block ship as Shipping
order --> pay : calls
pay -.-> ship : later
```

## Blocks inside a block

A block opens with `{` and has columns of its own.

```pluvaelia
block
columns 3
block services as Services span 2 {
  columns 2
  block orders as Orders
  round pay as Payments
}
database db as Data
pay --> db : save
```

---

<!-- section bpmn -->

# BPMN (`bpmn`)

BPMN events, tasks and gateways, written like an activity diagram. Use it when the user says BPMN, or wants task types (manual, user, service…).

Read [activity](section `activity`) first: `lane`, `start`, `stop`, `if`, `switch`, `fork`, `group`, `note`, `@name`, `>>@name`, colors and column 0 all work the same here.

## What BPMN adds

- Line 1: `bpmn` or `bpmn LR`.
- A step is `Lane type: text`. Without a type it is a plain task.
- `pool Id as "Name"` stands above the lanes of one participant. A pool without lanes is used like a lane. A line between two pools becomes a dashed message flow.

| Type                                                   | Meaning                                             |
| ------------------------------------------------------ | --------------------------------------------------- |
| `manual`                                               | By hand, without a system                           |
| `user`                                                 | A person in the system, such as an approval         |
| `service`, `script`                                    | Done by a system, by an automatic script            |
| `send`, `receive`                                      | Sends a message, waits for one                      |
| `rule`                                                 | Business rule                                       |
| `subprocess`, `call`                                   | Process described elsewhere, process that is reused |
| `message`, `timer`, `signal`, `error`                  | Event in the middle of the flow                     |
| `data`, `database`                                     | Data object, data store                             |
| `start Lane as message`, `timer`, `signal`             | Start event with a sign                             |
| `stop Lane as message`, `error`, `signal`, `terminate` | End event with a sign                               |
| `start Lane as "Text"`, `stop Lane as "Text"`          | Words beside the event                              |

```pluvaelia
bpmn
title Invoice approval
lane Acc as Accounting
lane Lead as Manager
start Acc as message
Acc user: Enter the invoice @enter
Acc rule: Check the limit
Acc if: Over the limit?
yes Lead user: Read the invoice
Lead if: Agreed?
yes
else Acc manual: Correct the invoice >>@enter
endif
endif
Acc service: Book the invoice
stop Acc
```

## Pools and messages

```pluvaelia
bpmn LR
title Online order
pool Cus as "Customer"
pool Shop as "Shop"
lane Sales as "Sales"
lane Stock as "Warehouse"
start Cus
Cus user: Place the order @order
Sales receive: Receive the order
Sales if: In stock?
yes Stock manual: Pack
Stock send: Hand over to the carrier
else Sales send: Say that it is sold out
endif
Cus message: Receive the notice @notice
stop Cus
@order --> @notice
```

## Common mistakes

- The older words `bpmn LR`, `task id type "…"`, `gateway`, `finish` and `a -> b`. Write `bpmn` and the lines above.
- `pool` … `end`. A pool has no end.
- Arrows between steps that already follow each other.

---

<!-- section business-canvas -->

# Business model canvas (`businessCanvas`)

A business model canvas fits on one page how a business works and earns money.

## Nine fields

Each field opens with its word, and lines with `-` stand in it. `as` changes the name of a field, and a color may follow. A field you leave out stays empty.

```pluvaelia
businessCanvas
title Tea shop
partners
- Tea garden
activities
- Making drinks
resources
- Recipes
value #fde68a
- Fresh tea in five minutes
- A quiet place to work
relationships
- Card for regular guests
channels
- The shop
segments
- Students
costs
- Rent and wages
revenue
- Drinks
```

---

<!-- section c4 -->

# C4 (`c4`)

C4 diagrams describe software architecture at four levels of zoom: context, container, component and deployment.

## System context

`person` is a user and `system` a whole system. `external` in front means that somebody else runs it. The words behind the colon say what each is for, and `-->` with words says who uses what.

```pluvaelia
c4
title Online shop
person guest as Customer : Buys products on the web
system shop as Online shop : Sells and ships products
external system bank as Bank : Takes payments
guest --> shop : orders
shop --> bank : charges cards
```

## Containers

A container is an application or a store that runs on its own. Its technology stands in `[ ]`. `boundary` with `{ }` frames one system. `database` and `queue` have shapes of their own.

```pluvaelia
c4
title Containers of the shop
person guest as Customer
boundary shop as Online shop {
  container web as Web app [React] : Catalog and cart
  container api as Order service [Java] : Handles orders
  database db as Orders [PostgreSQL] : Keeps orders
  queue jobs as Jobs [RabbitMQ]
}
external system bank as Bank
guest --> web : uses [HTTPS]
web --> api : calls
api --> db : reads and writes
api --> jobs
api --> bank : charges cards
```

## Components and deployment

`component` is a part inside a container. `node` is a machine or a platform that runs containers, and nodes can be nested. A color goes behind the name, and `note id: words` adds a note.

| Kind                          | Drawn as                            |
| ----------------------------- | ----------------------------------- |
| `person`                      | User                                |
| `system`                      | Box, or a frame with `{ }`          |
| `container`                   | Application or service              |
| `component`                   | Part of a container                 |
| `database`                    | Drum                                |
| `queue`                       | Drum on its side                    |
| `node`                        | Machine or platform, as a frame     |
| `boundary` with `{ }`         | Dashed frame                        |
| `external` before any of them | Dashed border: run by somebody else |

```pluvaelia
c4
node cloud as Cloud region [Kubernetes] {
  container api as Order service [Java] {
    component cart as Cart : Adds up the prices
    component pay as Payment : Talks to the bank #fde68a
  }
  database db as Orders [PostgreSQL]
}
cart --> pay
pay --> db
note pay: Two instances
```

---

<!-- section chart -->

# Chart (`chart`)

Bar, line, area, pie and other charts. This is the default choice for numeric data in Pluvaelia.

## Rules

- Line 1: `chart` plus the type. All lines start at **column 0**.
- `title Name of the chart`, without quotes.
- `x: Jan, Feb, Mar` lists the categories. Every series needs exactly as many numbers as `x:` has labels.
- `x "Quarter": …` names the axis. `y "Million USD": 0 to 100 step 25` names and fixes the value axis; the name, the range and `step` may each be left out. Numbers outside the range are an error.
- `show values` prints the numbers. `show percent` prints shares in a pie or doughnut, and `show percent, values` prints both.
- Series: `"Name": 42, 55, 48`, with an optional color at the end: `"Name": 42, 55, 48 #6f4e37`. Hex with 3 or 6 digits, or a name such as `#orange`.
- Leave the colors out unless the user asks for them: a chart starts black, white and gray. For color, add one to each series, or a color `!theme`.
- Numbers are plain: `1250.5`. No thousands separator, `%` or currency. Put the unit in the title.

| First line                                                                     | Data                                                                                                                                                         |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `chart bar`, `chart stacked bar`, with `horizontal` before the type to turn it | `x:` and series                                                                                                                                              |
| `chart line`, `chart area`                                                     | `x:` and series                                                                                                                                              |
| `chart radar`                                                                  | `x:` is the spokes, plus series. `y: 0 to 5 step 1` fixes the scale, `grid round` draws circles                                                              |
| `chart mixed`                                                                  | `x:`, then `bar "Name": …` and `line "Name": …`. Lines use the right axis (`y right "Visitors": 0 to 60`); `line left "Name": …` shares the axis of the bars |
| `chart pie`, `chart doughnut`, `chart polar area`                              | No `x:`. One number per line: `"Name": 40`                                                                                                                   |
| `chart scatter`                                                                | No `x:`. Points `(x, y)`                                                                                                                                     |
| `chart bubble`                                                                 | No `x:`. Points `(x, y, r)`                                                                                                                                  |

```pluvaelia
chart bar
title Revenue (thousand USD)
x: Jan, Feb, Mar, Apr
"Coffee": 42, 55, 48, 63 #6f4e37
"Tea": 18, 22, 30, 26 #2f6f4e
```

```pluvaelia
chart horizontal bar
title Orders by district
x: North, West, South
"Orders": 120, 80, 64
```

```pluvaelia
chart stacked bar
title Orders this week
x: Mon, Tue, Wed, Thu, Fri
"In the café": 20, 24, 18, 30, 28
"To go": 12, 15, 20, 14, 16
```

```pluvaelia
chart line
title Visits to the café
x: Mon, Tue, Wed, Thu, Fri
"Visitors": 30, 42, 38, 55, 49
```

```pluvaelia
chart area
title Visits to the café
x: Mon, Tue, Wed, Thu, Fri
"Visitors": 30, 42, 38, 55, 49
```

```pluvaelia
chart mixed
title Revenue and visitors
x: Jan, Feb, Mar, Apr
bar "Revenue": 42, 55, 48, 63
line "Visitors": 30, 42, 38, 55
```

```pluvaelia
chart mixed
title Revenue by quarter
x "Quarter": Q1, Q2, Q3, Q4
y "Million USD": 0 to 100 step 25
bar "Actual": 30, 48, 62, 80 #93c5fd
line left "Plan": 35, 45, 60, 75 #dc2626
```

```pluvaelia
chart pie
title Where visitors come from
"Direct": 45
"Ads": 30
"Friends": 25
show percent, values
```

```pluvaelia
chart doughnut
title Work this week
"Done": 40
"In progress": 35
"To do": 25
```

```pluvaelia
chart polar area
title Skills of a barista
"Espresso": 80
"Latte": 65
"Tea": 55
```

```pluvaelia
chart radar
title Rating of the drinks
x: Taste, Price, Look, Speed
"Coffee": 8, 6, 7, 9
"Milk tea": 7, 8, 6, 7
y: 0 to 10 step 2
```

```pluvaelia
chart scatter
title Price and rating
"Coffee": (25, 8), (40, 9), (18, 6)
"Tea": (15, 7), (22, 8), (30, 6)
```

```pluvaelia
chart bubble
title Size of the cafés
"North": (20, 80, 12), (28, 70, 6)
"South": (50, 40, 18)
```

---

<!-- section class -->

# Class (`class`)

A UML class diagram shows the classes of a system, their attributes and operations, and how they relate.

## Classes and members

Open a class with `class Name {` and write one member per line. An attribute is `name: Type`. A member with parentheses is an operation, and its return type follows the colon. The sign in front is the visibility. `as` gives a class a name to show.

| Sign | Visibility |
| ---- | ---------- |
| `+`  | Public     |
| `-`  | Private    |
| `#`  | Protected  |
| `~`  | Package    |

```pluvaelia
class
class Order {
  -id: String
  +createdAt: Date
  +addLine(product: Product, quantity: int)
  +total(): Money
}
class Customer {
  +name: String
  +email: String
}
Customer --> Order : places
```

## Relationships

The ends of the line carry the meaning. The triangle of a generalization points at the general class, and the diamond of a composition or an aggregation sits at the whole. `LR` in the first line draws from left to right.

| Syntax      | Relationship          | Read as                               |
| ----------- | --------------------- | ------------------------------------- |
| `A <\|-- B` | Generalization        | B is a kind of A                      |
| `A <\|.. B` | Interface realization | B implements A                        |
| `A *-- B`   | Composition           | B is part of A and is deleted with it |
| `A o-- B`   | Aggregation           | A groups B, and B lives on its own    |
| `A --> B`   | Navigable association | A knows B                             |
| `A -- B`    | Association           | A and B know each other               |
| `A -.-> B`  | Dependency            | A uses B                              |

```pluvaelia
class LR
interface Payable
Payment <|-- CardPayment
Payable <|.. Order
Order *-- OrderLine
Category o-- Product
OrderLine --> Product
Order -.-> PriceList
```

## Multiplicity and labels

Put the multiplicity in quotes beside each class, and the name of the association after a colon. The example reads: one customer places any number of orders, and an order has at least one line.

```pluvaelia
class LR
Customer "1" --> "*" Order : places
Order "1" *-- "1..*" OrderLine : contains
OrderLine "*" --> "1" Product : refers to
```

## Interfaces, abstract classes and enumerations

`interface`, `abstract` and `enum` stand in place of `class`. End a member with `*` to make it abstract, drawn in italics, or with `$` to make it static, drawn underlined.

| Kind                 | Drawn as                             |
| -------------------- | ------------------------------------ |
| `class`              | Class with its members               |
| `abstract`           | Class with its name in italics       |
| `interface`          | Class marked «interface»             |
| `enum`               | List of values, marked «enumeration» |
| `package` with `{ }` | Frame around classes                 |

```pluvaelia
class
interface PaymentMethod {
  +pay(amount: Money): Receipt
}
abstract BasePayment {
  #log(message: String)
  +validate(): bool*
}
class CardPayment {
  +fromToken(token: String): CardPayment$
}
enum Status {
  PENDING
  PAID
  REFUNDED
}
PaymentMethod <|.. BasePayment
BasePayment <|-- CardPayment
CardPayment --> Status
```

## Packages, notes and colors

`package` with `{ }` groups classes. `note Name: words` puts a note beside a class. A color such as `#dbeafe` goes behind the name.

```pluvaelia
class
package Sales {
  class Order #dbeafe
  class OrderLine
}
class Product
Order *-- OrderLine
OrderLine --> Product
note Order: Read-only once it is paid
```

---

<!-- section component -->

# Component (`component`)

A UML component diagram shows the replaceable parts of a system and the interfaces they provide and require.

## Components and interfaces

`component` draws a component and `interface` an interface. `API provides Orders` ends in a full circle, the ball. `Web requires Orders` ends in a half circle, the socket that fits around it.

```pluvaelia
component LR
component Web as Web app
component API as Order service
interface Orders as Order API
API provides Orders
Web requires Orders
```

## Dependencies and connectors

`uses` draws a dependency with «use». `-->` is a call, `-.->` any other dependency and `--` a plain connector. Words after the colon stand on the line. `database` is a component that keeps data.

```pluvaelia
component LR
component API as Order service
component Pay as Payment service <<external>>
database Db as Order database
API uses Pay
API --> Db : JDBC
```

## Nested components, notes and colors

Open an element with `{` to place others inside it. `note Name: words` adds a note, and a color goes behind the name.

| Kind                 | Drawn as                                             |
| -------------------- | ---------------------------------------------------- |
| `component`          | Box with the sign of a component; with `{ }` a frame |
| `interface`          | Circle, for `provides` and `requires`                |
| `database`           | Drum                                                 |
| `package` with `{ }` | Folder around components                             |

```pluvaelia
component
package Shop as Online shop {
  component Web as Web app
  component API as Order service #dbeafe {
    component Cart
    component Pricing
  }
}
component Pay as Payment service
Web uses API
Cart --> Pricing
API uses Pay
note Pay: Owned by another team
```

---

<!-- section cynefin -->

# Cynefin (`cynefin`)

Cynefin sorts situations by how clear the link between cause and effect is.

## Five domains

`clear`, `complicated`, `complex`, `chaotic` and `confusion` open a domain, and lines with `-` stand in it. `a --> b : words` shows how something moves between two. `as` renames a domain, and a color may follow.

```pluvaelia
cynefin
title Handling incidents
complex
- Find the root cause
complicated #dbeafe
- Study the speed
- Tune the queries
clear
- Restart the service
chaotic
- Call the person on duty
chaotic --> complex : It is stable
complex --> complicated : We understand it
```

---

<!-- section data-flow -->

# Data flow (`dataflow`)

A data flow diagram shows where data comes from, what is done with it and where it is kept.

## Parties, processes and stores

`external` is someone outside the system, `process` does something with data and `store` keeps it. `a --> b : words` is a flow of data.

```pluvaelia
dataflow LR
external guest as Guest
process order as Take the order
process make as Make the drink
store orders as Orders
guest --> order : drink
order --> orders : new order
orders --> make : next order
make --> guest : cup
```

## Boundaries and numbers

`boundary` with `{ }` frames what belongs together. `autonumber` numbers the processes and the stores. `<-->` goes both ways, and a color goes at the end.

```pluvaelia
dataflow LR
title Tea shop
autonumber
external guest as Guest
external bank as Bank
boundary shop as Shop {
  process order as Take the order
  process pay as Take the payment
  store orders as Orders #fde68a
}
guest --> order : drink
order --> orders : new order
order --> pay : amount
pay <--> bank : transaction
```

---

<!-- section decision-tree -->

# Decision tree (`decisionTree`)

A decision tree compares choices whose results depend on chance, and marks the best one.

## Choices and chances

The first line is the question, and the lines below are the choices. A percentage in brackets makes a line a chance. The number after the colon is what it brings or costs. The tree works out the value of each choice and marks the best one.

```pluvaelia
decisionTree
unit k
Where to open?
  City center : -300
    Many guests (60%) : 900
    Few guests (40%) : 200
  Suburb : -100
    Many guests (50%) : 400
    Few guests (50%) : 150
  Wait : 0
```

## Without numbers

Leave out the numbers to draw questions and answers.

```pluvaelia
decisionTree
The app does not open
  Other apps work
    Update the app
    Install it again
  No app works
    Restart the phone
```

---

<!-- section deployment -->

# Deployment (`deployment`)

A UML deployment diagram shows which software artifact runs on which machine or environment.

## Nodes, environments and artifacts

`device` is a physical machine, `environment` is software that runs other software, and `node` is any place to run. All three are drawn as cubes and can be nested. An `artifact` is a file that gets deployed.

`--` between two nodes is a communication path, with the protocol after the colon.

```pluvaelia
deployment LR
device Phone as Customer phone {
  artifact App as shop.apk
}
device Server as Application server {
  environment JVM as Java 21 {
    artifact Api as orders.jar
  }
}
Phone -- Server : HTTPS
```

## The deploy relationship

When nesting would hide the picture, keep the artifact outside and connect it to its node with `: deploy`.

```pluvaelia
deployment LR
artifact Api as orders.jar
node Server as Application server #dbeafe
database Db as Order database
Api --> Server : deploy
Server -- Db : TCP/IP
note Server: Two instances behind a load balancer
```

## A complete environment

Nest nodes as deep as the environment requires. A stereotype between `<<` and `>>` tells which technology a node stands for.

| Kind          | Drawn as                                           |
| ------------- | -------------------------------------------------- |
| `node`        | Cube: a machine or a server                        |
| `device`      | Cube marked «device»                               |
| `environment` | Cube marked «executionEnvironment», such as Docker |
| `artifact`    | Sheet of paper: a file that is deployed            |
| `component`   | Component that runs there                          |
| `database`    | Drum                                               |

```pluvaelia
deployment LR
node Cloud as Cloud region {
  node Web as Web tier <<container>> {
    artifact Site as shop-web
  }
  node Service as Service tier <<container>> {
    artifact Orders as orders.jar
  }
  node Db as Database <<PostgreSQL>> {
    artifact Schema as orders.sql
  }
}
device Browser as Customer computer
Browser -- Web : HTTPS
Web -- Service : HTTP
Service -- Db : TCP/IP
```

---

<!-- section ebnf -->

# EBNF (`ebnf`)

A railroad diagram drawn from EBNF rules shows what a grammar accepts.

## Rules

A rule is `name = parts`. Words in quotes are drawn round, and names of other rules square. `|` separates choices, and a line that starts with `|` continues the rule.

```pluvaelia
ebnf
sign = "+" | "-"
digit = "0" | "1" | "2"
  | "3" | "4".."9"
number = sign digit
```

## Optional and repeated parts

`[ ]` may be left out, and `{ }` repeats any number of times. `+`, `*` and `?` behind a part work as in a regular expression, `3 * digit` repeats exactly, and `? words ?` is a remark.

| Syntax        | Meaning             |
| ------------- | ------------------- |
| `[ x ]`, `x?` | Zero or one time    |
| `{ x }`, `x*` | Any number of times |
| `x+`          | At least once       |
| `( a \| b )`  | Group               |
| `"a".."f"`    | Range of characters |

```pluvaelia
ebnf
title Decimal number
decimal = [ "-" ] digit+ [ fraction ]
fraction = "." digit { digit }
code = 3 * digit ? capital letter ?
```

---

<!-- section er -->

# Entity relationship (`er`)

What data there is and how it relates. One code, two notations: tables with crow's feet, or `er chen` with boxes, diamonds and ovals. Use `chen` only when the user asks for Chen notation, or for diamonds and ovals.

## Rules

- Line 1: `er`, then `chen` for that notation, then `LR` to draw from left to right. The other lines start at **column 0**, attributes 2 spaces.
- Relation: `A ||--o{ B : label`. The label may have spaces without quotes. `--` is a solid line (the child cannot exist alone), `..` a dashed one.
- Entity: `GUEST as Customer {` … `}`. The id is one ASCII word, the name behind `as` is what people see. Behind it may come `weak` (cannot exist alone) and then a color such as `#fde68a`, both before the `{`.
- Attribute: `type name` or only the name, then `PK`, `FK`, `UK` (joined by commas), `multi` (several values), `derived` (worked out), then an optional `"comment"`. An attribute with parts opens its own `{ }`. A name alone starts with a capital when it has more than one word: `Card number PK`.
- Colors: a hex color ends the line of an entity, an attribute or a relation, before a `{`: `int id PK #fef9c3`, `A ||--o{ B : places #2563eb`. With `chen` they fill box, oval and diamond. In tables they fill the head and the row, and color the line of the relation.
- A relation with attributes of its own opens `{ }` behind its label.
- Three or more entities in one relation: `relationship TEACH as Teaches`, then `TEACHER ||-- TEACH` and `TEACH --o{ COURSE`, with symbols on the side of the entity only.
- No `style`, `direction` or `X["name"]` lines.

| Left   | Right  | Meaning      |
| ------ | ------ | ------------ |
| `\|\|` | `\|\|` | Exactly one  |
| `\|o`  | `o\|`  | Zero or one  |
| `}o`   | `o{`   | Zero or more |
| `}\|`  | `\|{`  | One or more  |

```pluvaelia
er LR
title Online shop
CUSTOMER as Customer #fde68a {
  int id PK
  string email UK "Used to sign in"
  string? phone
}
ORDER as Order {
  int id PK
  int customer_id FK
  date created_at
}
ORDER_LINE as Order line {
  int order_id PK, FK
  int product_id PK, FK
  int quantity
}
CUSTOMER ||--o{ ORDER : places
ORDER ||--|{ ORDER_LINE : contains
PRODUCT ||..o{ ORDER_LINE : is in
```

## Notation of Chen

```pluvaelia
er chen
title Film rental
FILM as Film {
  Code PK
  Title
  Genre multi
}
COPY as Copy weak {
  Copy number PK
}
GUEST as Customer {
  Card number PK
  Name {
    First name
    Last name
  }
  Age derived
}
FILM ||--|{ COPY : Has
GUEST |o..o{ COPY : Rents {
  Date
}
```

---

<!-- section event-model -->

# Event modeling (`eventModel`)

An event model shows step by step how information enters a system, is stored and is shown again.

## Steps from left to right

Each line is the next step: a `screen` or a `processor`, then a `command`, an `event` or a `view`. Each step is joined to the one before it. `Basket: Drink added` puts an event into a lane.

```pluvaelia
eventModel
title Cart
screen Menu
command Add to cart | drink, amount
event Cart: Drink added
view Items in the cart
screen Cart
command Order
event Orders: Order placed
```

## New chains and links

`---` starts a new chain that is not joined to the last step. `@name` names a step, and `@a --> @b` links any two. A color goes at the end.

```pluvaelia
eventModel
screen Cart
command Order
event Orders: Order placed @placed #fde68a
---
processor Send to the kitchen @send
command Start
event Kitchen: Drink started
@placed --> @send
```

---

<!-- section fault-tree -->

# Fault tree (`faultTree`)

A fault tree shows which causes together lead to a failure, and works out how likely it is.

## Gates

The first line is the failure, and the indented lines are its causes. `[or]` means that one cause is enough, `[and]` that all have to happen, and `[2/3]` that two of three are enough.

```pluvaelia
faultTree
The server room has no power [and]
  Mains failure
  Backup fails [or]
    Generator does not start
    Both batteries are empty
```

## Probabilities

Write how likely a cause is after the colon, as `0.02` or `2%`. The tree works out the rest.

```pluvaelia
faultTree
title Power of the server room
The server room has no power [and]
  Mains failure : 2%
  Backup fails [or]
    Generator does not start [or]
      No fuel : 1%
      Starter battery is dead : 3% #fecaca
    Batteries fail [2/3]
      Battery 1 : 5%
      Battery 2 : 5%
      Battery 3 : 5%
```

---

<!-- section fishbone -->

# Fishbone (`fishbone`)

A fishbone diagram groups the possible causes of one problem.

## A problem and its causes

The first line is the problem. The next level names the kinds of causes, and the levels below are the causes themselves. A color goes at the end of a line.

```pluvaelia
fishbone
title Why orders are late
Late delivery
  People
    Too few drivers
    No training
  Process
    Slow approval #fecaca
  Vehicles
    Often broken
      No maintenance
    Too few
  Weather
    Heavy rain
```

---

<!-- section frame -->

# Title, header, footer, caption and legend (all types)

These lines go around the drawing of **any** type. Use them when the user asks for a heading, a version, a source or the meaning of colors.

## Rules

- Single lines go right below the first line of the diagram, or at the very end. Keywords are lowercase, with no colon and no quotes.
- `left`, `center` or `right` behind the keyword moves it: `header left Version 2`.
- They start at **column 0** in every type.
- `json`, `yaml` and `regex` take only the single lines, above the content.

| Line                          | Draws                                |
| ----------------------------- | ------------------------------------ |
| `title Text`                  | Title                                |
| `header Text`                 | Small text, top right                |
| `footer Text`                 | Small text, bottom center            |
| `caption Text`                | Caption below the drawing            |
| `mainframe Text`              | Named border around everything       |
| `legend right` … `end legend` | Legend; also `left`, `center`, `top` |

A legend row `#fde68a Text` shows a colored square. When all rows start with `|` the legend is a table: `|= Heading |` is a heading cell and `|<#fde68a> Text |` a filled one.

```pluvaelia
activity LR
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
footer Internal document
```

```pluvaelia
wbs
Tea shop
  Premises
  Menu
legend left
  |= Part |= Budget |
  | Premises | 4,500 |
  |<#fde68a> Menu | 1,200 |
end legend
mainframe Budget 2026
```

---

<!-- section funnel -->

# Funnel (`funnelChart`)

A funnel shows how many are left after each stage.

## Stages

Each line is a stage and its number. The percentages compare it with the first stage and with the one before. `unit` stands behind the numbers, and a color goes at the end.

```pluvaelia
funnelChart
title From visit to payment
unit people
See the page : 12000
Create an account : 7400
Draw a diagram : 4100 #fde68a
Pay : 900
```

---

<!-- section gantt -->

# Gantt (`gantt`)

A Gantt chart shows the tasks of a project on a calendar, with their order and length.

## Tasks and dates

A task is written like a step of an activity: `who: task [length]`. Leave `who` out when nobody is named yet. A task follows the one above it, so only the plan needs a date, in the line `start`. Lengths are `5d`, `2w` or `3h`. `section` groups tasks.

```pluvaelia
gantt
title Website launch
start 2026-03-02
section Prepare
Ann: Write the content [5d]
Ben: Design the pages [4d]
section Build
Ben: Develop the pages [6d]
: Connect the shop [3d]
```

## Status, progress and milestones

More details stand between the brackets, in any order: `done`, `active` or `critical`, and a percentage. A color comes behind them. `milestone:` marks a moment. `arrows` draws a line from each task to the ones that wait for it.

```pluvaelia
gantt
title Website launch
start 2026-03-02
arrows
section Prepare
Ann: Design the pages [4d, done]
section Build
Ben: Develop the pages [6d, active, 40%] #dbeafe
Ann, Ben: Test payments [3d, critical]
milestone: Go live
```

## Work at the same time

`fork`, `and` and `join` are those of an activity: every row starts together, and the task behind `join` waits for all of them. For any other order give a task a name with `@name` at the end, and write `after @name` in the task that waits. `from` sets a day by hand.

| Detail                                    | Meaning                                                    |
| ----------------------------------------- | ---------------------------------------------------------- |
| `5d`, `2w`, `3h`                          | Length                                                     |
| `after @a @b`                             | Waits for these tasks                                      |
| `before @c`                               | Ends when this task starts, counted back by its length     |
| `with @a`                                 | Starts together with this task                             |
| `+2d`, `-1d`                              | Starts later or earlier than it would                      |
| `from 2026-03-09`                         | Starts on this day                                         |
| `to 2026-03-13`                           | Ends on this day. With a length, the start is counted back |
| `pause 2026-03-10`                        | Rests on these days                                        |
| `row @a`                                  | Stands in the row of this task                             |
| `done`, `active`, `critical`, `cancelled` | Status                                                     |
| `40%`                                     | Progress                                                   |

```pluvaelia
gantt
title Website launch
start 2026-03-02
arrows
Ann: Design the pages [4d] @design
fork
Ben: Develop the pages [6d]
Ben: Connect the shop [2d]
and
Ann: Write the content [5d]
join
: Test everything [3d]
Dan: Train the staff [2d, after @design]
milestone: Go live [from 2026-03-20]
```

## Days off

`exclude` names the days on which nobody works, and tasks go on behind them. It takes `weekends`, days of the week, dates, and stretches with `to`. Words behind a colon name a holiday. `include` opens a day again. `Ann off:` holds for one person: a task rests when everybody on it is off, and its bar is pale there. `pause` rests a single task.

| Line                                         | Meaning                                            |
| -------------------------------------------- | -------------------------------------------------- |
| `exclude weekends`                           | No work on Saturdays and Sundays                   |
| `exclude friday, saturday`                   | No work on these days of every week                |
| `exclude 2026-04-30, 2026-05-04`             | No work on these dates                             |
| `exclude 2026-04-30 to 2026-05-03 : Holiday` | A stretch of days, with its name                   |
| `include 2026-05-09`                         | Work on a day that is excluded                     |
| `Ann, Ben off: 2026-04-22`                   | Days off of these people                           |
| `Ann 50%: Task [2d]`                         | Ann has half of the time, so the task takes 4 days |

```pluvaelia
gantt
title Spring release
start 2026-04-20
day names
exclude weekends
exclude 2026-04-30 to 2026-05-01 : Holiday
include 2026-05-09
Ann off: 2026-04-22 to 2026-04-23
Ann: Write the content [5d]
Ben: Design the pages [4d, pause 2026-05-05]
Ann, Ben: Build the site [6d]
milestone: Go live
```

## Calendar and lines

`calendar` sets the scale, and `show` cuts the chart to some days. `today` draws a line at the current day, or at the date behind it. `line` draws one at a date or at the end of a task.

| Line                                         | Meaning                                            |
| -------------------------------------------- | -------------------------------------------------- |
| `calendar week`                              | Scale: `day`, `week`, `month`, `quarter` or `year` |
| `zoom 1.5`                                   | Makes the calendar wider or narrower               |
| `show 2026-03-04 to 2026-03-24`              | Shows only these days                              |
| `day names`                                  | Mo, Tu, We above the days                          |
| `week numbers`, `week numbers from 1`        | Weeks of the year, or of the project               |
| `week begins sunday`                         | First day of a week                                |
| `today`, `today #2563eb`                     | Line at the current day                            |
| `line 2026-03-12 : words`, `line @a : words` | Line at a date or behind a task                    |
| `@a --> @b`, `@a -.-> @b #dc2626`            | Arrow of its own, and `b` waits for `a`            |

```pluvaelia
gantt
title Website launch
start 2026-03-02
show 2026-03-04 to 2026-03-24
week numbers
arrows
today 2026-03-11
line @design : Approved #2563eb
: Design the pages [6d] @design
: Develop the pages [6d, +1d] @build
: Second language [3d, cancelled]
: Test everything [4d] @test
: Write the manual [3d, before @live]
milestone: Go live [from 2026-03-23] @live
@build -.-> @live #dc2626
```

## A detailed plan

`columns` puts a table beside the bars, `mark` colors a stretch of days, and `note:` stands below the task above it. Each line works without the others.

| Line                                        | Meaning               |
| ------------------------------------------- | --------------------- |
| `dates DD/MM`                               | How dates are shown   |
| `columns task, start, end, days, who, done` | Table beside the bars |
| `mark … to … : words`                       | Highlighted days      |

```pluvaelia
gantt
title Opening a tea shop
start 2026-03-02
exclude weekends
calendar day
columns task as Work, start, end, who, done
arrows
mark 2026-03-12 to 2026-03-13 : Fair #fde68a
section Prepare
Ann: Rent the premises [4d, done, 100%] @place
Ben: Design the shop [5d, active, 60%]
note: Waits for the owner
section Build #dbeafe
Dan: Renovate [6d, critical, 10%] @build
Ann: Hire staff [8d, after @place] #bbf7d0 @hire
milestone: Opening [after @build @hire]
```

---

<!-- section gitgraph -->

# Git graph (`gitGraph`)

A Git graph shows commits, branches and merges.

## Commits, branches and merges

The graph starts on `main`. `commit` adds a commit to the current branch. `branch` creates a branch and moves to it, `checkout` moves to an existing one, and `merge` brings a branch into the current one.

```pluvaelia
gitGraph
commit
commit
branch feature
commit
commit
checkout main
merge feature
commit
```

## Messages, tags and colors

The message stands behind `commit`, a tag in `[ ]` and a color at the end. A color behind `branch` paints the whole branch. `TB` in the first line draws downwards.

```pluvaelia
gitGraph
commit First version
branch develop #7c3aed
commit Add search
commit Fix paging
checkout main
merge develop [v1.0]
commit Hotfix [v1.0.1] #orange
```

## Cherry-pick and revert

Give a commit a name with `@name`. `cherry-pick @name` copies it into the current branch, and `revert @name` takes it back.

```pluvaelia
gitGraph
commit Release 1.0
branch develop
commit New layout @layout
commit Security fix @fix
checkout main
cherry-pick @fix
commit Release 1.0.1
checkout develop
revert @layout
```

---

<!-- section heatmap -->

# Heatmap (`heatmap`)

A heatmap is a table of numbers in which a stronger color means a higher value.

## Rows and columns

The first row names the columns and the first cell of each row names the row. The color of a cell follows its number, and an empty cell stays empty. `unit %` stands behind the numbers.

```pluvaelia
heatmap
title Guests by time of day
| | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| Morning | 20 | 25 | 22 | 30 | 45 | 80 | 90 |
| Noon | 60 | 58 | 61 | 63 | 70 | 75 | 72 |
| Evening | 35 | | 38 | 44 | 95 | 120 | 110 |
```

---

<!-- section journey -->

# User journey (`journey`)

A user journey lists the steps a person goes through and how satisfied they are at each one.

## Sections, steps and scores

A step is `who: step [score]`. The score goes from 1, bad, to 5, good. `section` groups the steps that belong together.

```pluvaelia
journey
title Visit to the doctor
section Before
Patient: Book a time [3]
Patient: Fill in the form [2]
section At the clinic
Patient: Check in [4]
Patient: See the doctor [5]
```

## Several people

Separate people with commas; each gets a color of their own. A color at the end of a section or a step paints that one.

```pluvaelia
journey
title Hiring
section Apply #dbeafe
Applicant: Send the letter [3]
Recruiter: Read it [4]
section Talk
Applicant, Recruiter: First call [4]
Applicant, Recruiter, Team: Interview [3]
section Decide
Applicant: Wait for an answer [1] #fecaca
Applicant, Recruiter: Sign [5]
```

---

<!-- section json -->

# JSON (`json`)

A JSON diagram draws data as tables that point to the data inside them.

## Data

Paste JSON below the first line. Every object and list becomes a table, joined to the value it belongs to.

```pluvaelia
json
{
  "number": "A-1001",
  "customer": {
    "name": "Anna",
    "phones": ["0901", "0902"]
  },
  "paid": true,
  "total": 42.5
}
```

## Title and highlights

`title` and `highlight` stand above the data. The way to a value is written with `/`, and a color may follow.

```pluvaelia
json
title Order
highlight customer / name
highlight total #orange
{
  "customer": { "name": "Anna", "city": "Hue" },
  "total": 42.5
}
```

---

<!-- section kanban -->

# Kanban (`kanban`)

A Kanban board shows tasks as cards in columns, one column for each stage of the work.

## Columns and cards

A line at the margin is a column, and the indented lines below it are its cards.

```pluvaelia
kanban
To do
  Write the docs
  Add tests
In progress
  Build the search page
Done
  Connect the API
```

## Limits, people and priority

`[2]` behind a column is the most cards it should hold; the head turns red when there are more. A card with more to say is written like a step: `who: card [details]`. A detail of `very high`, `high`, `medium`, `low` or `very low` is the priority.

```pluvaelia
kanban
title Sprint 12
To do
  Ann: Write the docs [WEB-14, low]
In progress [2] #fde68a
  Ben: Search page [WEB-12, high]
  Ann: Fix sign-in [WEB-15, very high]
Done
  Connect the API [WEB-9]
```

---

<!-- section mindmap -->

# Mind map (`mindmap`)

A mind map arranges ideas around one central topic.

## Root and branches

The first line is the topic. Each level below it is indented by two more spaces. The branches share out both sides.

```pluvaelia
mindmap
Product launch
  Product
    Features
    Price
  Marketing
    Website
    Newsletter
  Support
    Help center
```

## Details, colors and links

`|` adds a smaller line below the words. A color at the end paints the whole branch. `@name` names a point, and `@a --> @b : words` links two branches.

```pluvaelia
mindmap
Tea shop
  Drinks #15803d
    Green tea | from our garden
    Milk tea
  Place #orange
    Near the school @near
  Guests
    Students @young
@near -.-> @young : bring
```

## Shapes of the ideas

A kind and a colon in front of a line put the idea in a box of that shape, on any level. `shape rounded` below the first line gives every idea a box.

| Kind          | Shape                  | Often used for                 |
| ------------- | ---------------------- | ------------------------------ |
| `square:`     | Box with sharp corners | The usual box                  |
| `rounded:`    | Box with round corners | A softer look                  |
| `pill:`       | Box with round ends    | The top of the chart, a result |
| `circle:`     | Circle                 | A single person, a milestone   |
| `hexagon:`    | Hexagon                | A department, preparation      |
| `document:`   | Sheet of paper         | Something written              |
| `database:`   | Drum                   | Data, stock                    |
| `subprocess:` | Box with double sides  | Something described elsewhere  |

```pluvaelia
mindmap
hexagon: Product launch
  database: Product
    circle: Price
    Features
  Marketing #fde68a
    document: Press text
    pill: Website
  Support
    Help center
```

---

<!-- section network -->

# Network (`network`)

A network diagram shows networks as bars, with the machines connected to them.

## Networks and machines

`network` with `{ }` is one network, with its address in `[ ]`. The same machine can stand in several networks; it is drawn once and joined to each, with the address it has there.

```pluvaelia
network
title Office
network office as Office [192.168.0.0/24] {
  web1 as Web 1 [192.168.0.11]
  web2 as Web 2 [192.168.0.12]
}
network data as Data [10.0.0.0/24] {
  web1 [10.0.0.11]
  web2 [10.0.0.12]
  database db as Orders [10.0.0.20]
}
```

## Kinds, groups and links

A kind in front of the id gives the machine a shape, and the table below has them all. A machine without a kind is a plain box. `group` frames machines that do the same job, `a -- b` joins two machines directly, and a color goes at the end.

| Kind                | Machine                           |
| ------------------- | --------------------------------- |
| `machine`           | Any machine. The usual box        |
| `server`            | Server                            |
| `database`          | Database                          |
| `disk`              | Storage                           |
| `router`            | Router                            |
| `firewall`          | Firewall                          |
| `internet`, `cloud` | What lies outside                 |
| `person`, `phone`   | Someone, or a phone in their hand |

```pluvaelia
network
internet net as Internet
net -- router
network office as Office [192.168.0.0/24] #dbeafe {
  router router as Router [192.168.0.1]
  person staff as Staff
  group web as Web servers {
    web1 as Web 1 [192.168.0.11]
    web2 as Web 2 [192.168.0.12] #fde68a
  }
}
```

---

<!-- section object -->

# Object (`object`)

A UML object diagram shows real instances and their values at one moment in time.

## Objects and values

`object name : Class` declares an instance. UML underlines its name. Each line between the braces is a slot, written as `name = value`. A link between two objects is `--`, with an optional name after the colon.

```pluvaelia
object LR
object anna : Customer {
  name = "Anna"
}
object order1 : Order {
  number = "A-1001"
  total = 42.50
}
anna -- order1 : places
```

## Several instances of one class

This is what an object diagram shows better than a class diagram: the same class can appear many times, each time with its own values. Leave out the braces when the values do not matter.

```pluvaelia
object
object order1 : Order {
  number = "A-1001"
}
object line1 : OrderLine {
  quantity = 2
}
object line2 : OrderLine {
  quantity = 1
}
object coffee : Product
object mug : Product
order1 -- line1
order1 -- line2
line1 -- coffee
line2 -- mug
```

## Colors and notes

`note name: words` attaches a note. A color goes behind the class.

```pluvaelia
object LR
object anna : Customer
object order1 : Order #bbf7d0 {
  status = "PAID"
}
anna -- order1 : places
note order1: State after the payment
```

---

<!-- section org-chart -->

# Organization chart (`orgChart`)

An organization chart shows who reports to whom.

## People and positions

Indentation says who reports to whom. After `|` comes the position, and each further `|` adds a line.

```pluvaelia
orgChart
Lan | Director
  An | Technology
    Ben | Website
    Chi | App
  Dung | Sales
  Mai | Finance
```

## Large teams and colors

A team in which nobody leads others stands in a column, so the chart stays narrow. `LR` in the first line draws from left to right, and a color goes at the end of a line.

```pluvaelia
orgChart
title Green Tea company
Lan | Director | lan@example.com
  An | Technology
    Ben | Website
    Chi | App
  Dung | Sales #fde68a
    Emma | District 1
    Giang | District 3
    Ha | District 5
    Khoa | District 7
```

## Shapes of the boxes

A kind and a colon in front of a line change the shape of its box, as in an activity diagram. `shape rounded` below the first line sets the shape of all the others.

| Kind          | Shape                  | Often used for                 |
| ------------- | ---------------------- | ------------------------------ |
| `square:`     | Box with sharp corners | The usual box                  |
| `rounded:`    | Box with round corners | A softer look                  |
| `pill:`       | Box with round ends    | The top of the chart, a result |
| `circle:`     | Circle                 | A single person, a milestone   |
| `hexagon:`    | Hexagon                | A department, preparation      |
| `document:`   | Sheet of paper         | Something written              |
| `database:`   | Drum                   | Data, stock                    |
| `subprocess:` | Box with double sides  | Something described elsewhere  |

```pluvaelia
orgChart
shape rounded
pill: Lan | Director
  hexagon: Technology #dbeafe
    Ben | Website
    Chi | App
  hexagon: Sales #fde68a
    Emma | District 1
    circle: Open
```

---

<!-- section package -->

# Package (`package`)

A UML package diagram shows how a model or a code base is divided and which parts depend on which.

## Packages and dependencies

`package Id as Name` draws a package. `A -.-> B` means that A depends on B: a change in B may require a change in A.

```pluvaelia
package
package Web as User interface
package Core as Business rules
package Data as Data access
Web -.-> Core
Core -.-> Data
```

## Import, access and merge

The words `import`, `access` and `merge` after the colon say what kind of dependency it is.

| Word     | Meaning                                                       |
| -------- | ------------------------------------------------------------- |
| `import` | Public import: the names are visible to others as well        |
| `access` | Private import: the names are visible only inside the package |
| `merge`  | The contents of the target are merged into the source         |

```pluvaelia
package LR
package Web as User interface
package Core as Business rules
package Util as Utilities
Web --> Core : import
Core --> Util : access
```

## Nested packages and classes

Open a package with `{` to place other packages or classes inside it.

```pluvaelia
package
package Shop as Online shop {
  package Sales {
    class Order
    class Customer
  }
  package Catalog #dbeafe {
    class Product
  }
}
Sales --> Catalog : import
note Catalog: No dependency on a framework
```

---

<!-- section packet -->

# Packet (`packet`)

A packet diagram shows the fields of a network packet or a register, bit by bit.

## Bit ranges

Each line is a range of bits, a colon and the name of the field. One row holds 32 bits.

```pluvaelia
packet
title Start of a TCP header
0-15 : Source port
16-31 : Destination port
32-63 : Sequence number
```

## Field lengths

`+4` takes the next 4 bits, so you do not have to count. `bits 16` changes how many bits stand in a row. A color goes at the end of the line.

```pluvaelia
packet
title DNS header
bits 16
+16 : Transaction id
+1 : QR
+4 : Opcode
+1 : AA
+1 : TC
+1 : RD
+1 : RA
+3 : Zero
+4 : Answer code #fde68a
```

---

<!-- section pert -->

# PERT and critical path (`pert`)

A PERT diagram shows which tasks wait for which, and finds the critical path by itself.

## Tasks

A task is `who: task [length]`, and `who` can be left out. A task follows the one above it, and `fork`, `and`, `join` let several rows run at the same time. The top row of a box is the earliest start, the length and the earliest finish; the bottom row is the latest start, the slack and the latest finish. The thick path has no slack.

```pluvaelia
pert
title Opening a tea shop
unit days
: Find a place [5]
fork
: Design [4]
: Renovate [7]
and
: Get the permit [10]
join
: Open [1]
```

## Three estimates and other orders

`3/4/8` stands for the best, the most likely and the worst case. The diagram uses their weighted mean: (best + 4 × likely + worst) / 6. For an order that `fork` cannot show, name a task with `@name` and write `after @name` in the ones that wait for it.

```pluvaelia
pert
title New website
unit weeks
Ann: Interviews [1/2/3] @talk
Ben: Design [2/3/7]
Ben: Build [4/5/9] @build
Ann: Texts [1/2/6, after @talk] @texts
: Launch [1, after @build @texts] #fde68a
```

---

<!-- section quadrant -->

# Quadrant (`quadrantChart`)

A quadrant chart places items on two axes and divides them into four areas.

## Axes, quadrants and points

`x` and `y` name both ends of an axis. A quadrant is named by its corner, such as `top-left as …`. A point is `Name : (x, y)` with numbers from 0 to 1.

```pluvaelia
quadrantChart
title Value and effort
x Little effort --> Much effort
y Low value --> High value
top-left as Do first
top-right as Plan
bottom-left as Do when free
bottom-right as Avoid
Fix sign-in : (0.2, 0.85)
New home page : (0.75, 0.7)
Rename settings : (0.25, 0.25)
```

## Colors

A color at the end of a line paints that point or that quadrant.

```pluvaelia
quadrantChart
x Low risk --> High risk
y Low profit --> High profit
top-left as Start now #bbf7d0
bottom-right as Leave #fecaca
Tea shop : (0.25, 0.8) #15803d
Export : (0.8, 0.3) #b91c1c
```

---

<!-- section regex -->

# Regular expression (`regex`)

A regular expression drawn as tracks shows which texts it accepts.

## Regular expressions

Each line below the first one is an expression, drawn as a track that is read from left to right.

```pluvaelia
regex
title Phone number
(\+84|0)[35789]\d{8}
```

## Plain words

`words on` replaces signs such as `\d` with words. More lines draw more expressions.

```pluvaelia
regex
words on
\d{4}-\d{2}-\d{2}
^[a-z_]\w*$
```

---

<!-- section requirement -->

# Requirement (`requirement`)

A requirement diagram links requirements to each other and to the parts of the system that satisfy them.

## Requirements and elements

`requirement` is what the system must do, and `element` is something that exists, such as a module or a test. Between the braces stand `id`, `text`, `risk`, `verify` and, for an element, `type`.

```pluvaelia
requirement
requirement speed as Orders within 2 seconds {
  id: 1.2
  text: "The page answers quickly"
  risk: high
  verify: test
}
element load as Load test {
  type: test
}
load --> speed : verifies
```

## Kinds and links

The kind of requirement stands in front of its id, and the word after the colon says how two of them relate. A color goes behind the name.

| Word                                                                              | Meaning                  |
| --------------------------------------------------------------------------------- | ------------------------ |
| `requirement`, `functional`, `interface`, `performance`, `physical`, `constraint` | Kinds of requirement     |
| `contains`                                                                        | Is made of               |
| `satisfies`                                                                       | Fulfills the requirement |
| `verifies`                                                                        | Checks the requirement   |
| `refines`, `derives`, `traces`, `copies`                                          | Other links of SysML     |

```pluvaelia
requirement
requirement shop as Sell online {
  id: 1
}
functional pay as Pay by card #dbeafe {
  id: 1.1
}
performance speed as Answer in 2 seconds {
  id: 1.2
}
element api as Order service {
  type: service
}
shop --> pay : contains
shop --> speed : contains
api --> pay : satisfies
api --> speed : satisfies
```

---

<!-- section sankey -->

# Sankey (`sankey`)

A Sankey diagram shows how a quantity flows from sources to targets.

## Flows

A flow is `From --> To : amount`. The width of each band follows its amount. `unit` stands behind every number.

```pluvaelia
sankey
unit k
Revenue --> Costs : 60
Revenue --> Profit : 40
Costs --> Wages : 35
Costs --> Rent : 25
```

## Several stages and colors

Use a name again to continue the flow. A color behind a flow paints the band, and `Name #color` on its own line paints the bar.

```pluvaelia
sankey
title Visitors of the shop
Visitors --> Product page : 70
Visitors --> Leave : 30
Product page --> Cart : 30
Product page --> Leave : 40
Cart --> Order : 22 #bbf7d0
Cart --> Leave : 8
Order #22c55e
```

---

<!-- section sequence -->

# Sequence (`sequence`)

A UML sequence diagram shows the messages that participants exchange, in the order they happen.

## Messages

`actor` draws a person and `participant` a system, from left to right in the order they are written. `A --> B: words` is a call, and `B reply: words` answers whoever called B last. A line such as `App: words` is work that App does by itself, as a step of an activity.

| Line                  | Meaning                       |
| --------------------- | ----------------------------- |
| `A --> B: words`      | Call that waits for an answer |
| `B reply: words`      | Answer to the caller          |
| `A: words`            | A does something by itself    |
| `A --> B send: words` | Message without waiting       |
| `A --> B lost: words` | Message that gets lost        |
| `A -.-> B: words`     | Message with a dashed line    |

```pluvaelia
sequence
actor User
participant App as Web app
participant API as Order service
activate User
User --> App: Open the cart
App: Check the sign-in
App --> API: Get prices
API reply: Price list
App reply: Show the total
deactivate User
```

## Activation and numbers

`numbers` counts the messages. The bar on a lifeline shows who is at work. It needs no line of its own where a `reply` comes, because it runs from the call to the `reply`. Nobody calls the one who begins, so write `activate User` before the first message and `deactivate User` after the last one to give that lifeline a bar too.

| Line           | Meaning                  |
| -------------- | ------------------------ |
| `activate A`   | The bar of A begins here |
| `deactivate A` | The bar of A ends here   |

```pluvaelia
sequence
numbers
actor User
participant API
database DB as Orders
activate User
User --> API: Place the order
API: Check the stock
API --> DB: Save
DB reply: Saved
API reply: Order number
deactivate User
```

## Decisions, loops and parallel work

The words are those of an activity. A condition stands in `[ ]`. Each branch can have a `reply` of its own to the same call. In the picture the frames carry the names UML gives them, such as `alt`, `opt` and `par`.

| Lines                                                  | Meaning                                |
| ------------------------------------------------------ | -------------------------------------- |
| `if [ ]` … `else [ ]` … `endif`                        | One of two ways                        |
| `if [ ]` … `endif`                                     | Only sometimes                         |
| `switch` … `case [ ]` … `endswitch`                    | One of several ways                    |
| `loop [ ]` … `end`                                     | Repeated                               |
| `fork` … `and` … `join`                                | At the same time                       |
| `break [ ]` … `end`                                    | Ends the rest                          |
| `critical` … `end`                                     | Must not be interrupted                |
| `neg`, `assert`, `strict`, `seq`, `ignore`, `consider` | Other frames of UML, closed with `end` |

```pluvaelia
sequence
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
loop [up to 3 times]
App -.-> User: Try another card
end
endif
```

## Notes, references and breaks

`note: words` belongs to the message above it, `note A: words` stands beside a lifeline, and `note A, B: words` across several. `note left A:` puts it on the left. `ref A, B: words` points at another diagram. `section` begins a new part, and `wait: words` skips time.

```pluvaelia
sequence
actor User
participant App
participant API
ref User, App: Sign in
section Order
User --> App: Place the order
App --> API: Save
note API: Kept for 10 years #fde68a
wait: two days later
API --> User send: Parcel is on its way
```

## Groups, new and ended participants

`box` with `end` frames participants that belong together. `A --> B create: words` draws B where this message reaches it, and `stop B` ends its line. Kinds are `actor`, `participant`, `database`, `queue`, `boundary`, `control` and `entity`.

```pluvaelia
sequence
actor User
box Shop #dbeafe
participant App
participant API
end
participant Job as Export job
User --> App: Export the orders
App --> API: Start
API --> Job create: Run
Job reply: File is ready
stop Job
API reply: Link to the file
App reply: Show the link
```

---

<!-- section state -->

# State machine (`state`)

A UML state machine diagram shows the states of one object and the events that move it from one state to another.

## States and transitions

`start` and `stop` are the two ends, as in an activity. `A --> B : event` changes from A to B. `state Id as Name` gives a state a longer name.

```pluvaelia
state
state Waiting as Waiting for payment
start --> Waiting
Waiting --> Paid : pay
Waiting --> Canceled : cancel
Paid --> Shipped : ship
Shipped --> stop
Canceled --> stop
```

## Guards and actions

UML writes `event [guard] / action` on an arrow. Between the braces of a state stand its own actions: `entry / …`, `do / …`, `exit / …`. `choice` is a diamond that splits the way.

```pluvaelia
state
state Check as Check the card {
  entry / show a spinner
  exit / hide the spinner
}
choice c
start --> Check
Check --> c : answer
c --> Paid : [accepted] / print receipt
c --> Failed : [refused]
Paid --> stop
Failed --> stop
```

## States inside a state

A state holds others between its braces. A line with `and` splits it into regions that run at the same time.

```pluvaelia
state
state Order as Preparing the order {
  start --> Pack
  Pack --> Ready
  and
  start --> Invoice
  Invoice --> Sent
}
start --> Order
Order --> stop
```

## Other signs of UML

Declare a sign with its kind and an id, then use the id in arrows. `note Name: words` and a color behind the name work here too.

| Kind                         | Meaning                                        |
| ---------------------------- | ---------------------------------------------- |
| `choice`                     | Splits by a guard                              |
| `fork` / `join`              | Starts and ends ways that run at the same time |
| `junction`                   | Joins several arrows                           |
| `history` / `deep history`   | Goes back to the last state inside             |
| `entry point` / `exit point` | Way into and out of a state                    |
| `terminate`                  | Everything ends                                |

```pluvaelia
state LR
fork split
join meet
start --> split
split --> Pack
split --> Invoice
Pack --> meet
Invoice --> meet
meet --> Ship
state Ship #bbf7d0
Ship --> stop
```

---

<!-- section story-map -->

# User story map (`storyMap`)

A story map puts the stories of a product below the steps of its users, release by release.

## Activities, steps and stories

The first level is an activity, the second a step and the third a story. `[First]` puts a story into a release, and `releases` sets their order.

```pluvaelia
storyMap
title App for ordering tea
releases First, Next
Find a drink
  See the menu
    List of drinks [First]
    Pictures [First]
    Filter by price [Next]
  Search
    By name [Next]
Order
  Cart
    Add a drink [First]
  Pay
    By QR code [Next] #fde68a
```

---

<!-- section swot -->

# SWOT (`swot`)

A SWOT diagram sorts what helps and what harms a plan, inside and outside the team.

## Four fields

`strengths`, `weaknesses`, `opportunities` and `threats` open a field, and lines with `-` stand in it. `as` changes the name of a field, and a color may follow.

```pluvaelia
swot
title Tea shop
strengths
- Tea from our own garden
- Many regular guests
weaknesses
- Small premises
opportunities
- New offices next door
threats #fecaca
- A large chain opens nearby
```

---

<!-- section table -->

# Table and RACI (`table`)

A table compares things row by row. With marks it becomes a RACI matrix or a checklist.

## Who does what

Put the cells between `|`. The first row is the head. `mark R : words` explains a letter below the table and gives it a color.

```pluvaelia
table
title Who does what
| Task | Ann | Ben | Chi |
| Design | R | A | C |
| Build | A | R | C |
| Test | I | C | R |
mark R : Does the work
mark A : Answers for it
mark C : Is asked
mark I : Is told
```

## Alignment and colors

A row of `:--`, `:-:` or `--:` below the head aligns the columns. A color inside a cell paints it, and `**words**` are bold.

```pluvaelia
table
| Place | Size | Rent | Remark |
| :-- | --: | --: | :-: |
| Center | 40 | 2000 | Too small |
| Riverside | 85 | 1600 | **Best** #bbf7d0 |
| Station | 60 | 2400 | Too expensive #fecaca |
```

---

<!-- section theme-and-color -->

# Themes and colors

## `!theme`

One line at the very top of the code sets the colors of the whole diagram:

```pluvaelia
!theme cerulean
activity LR
start
: Receive the order
: Deliver
stop
```

| Theme                 | Look                                                       |
| --------------------- | ---------------------------------------------------------- |
| `plain`               | Black on white. The default when there is no `!theme` line |
| `cerulean`, `materia` | Blue on white                                              |
| `united`              | Orange on white                                            |
| `sandstone`           | Warm paper with serif text                                 |
| `sketchy`             | Black and white, hand drawn                                |
| `blueprint`           | Light lines on dark blue                                   |
| `superhero`           | Dark with orange                                           |
| `hacker`              | Green on black                                             |

No other name works.

Every type is readable in every theme. In `plain`, series, branches and layers differ only by shades of gray, so give `chart`, `gitGraph` and `archimate` a color theme when there are more than three.

`!theme` is the first line, above the name of the type. There is no `---` settings block.

## Coloring one element

The color stands at the end of the line, in every type. No `style`, `classDef` or `rect` lines.

| What                         | How                                    |
| ---------------------------- | -------------------------------------- |
| Any item                     | `class Order #fde68a`                  |
| An item that opens a brace   | `package Sales #fde68a {`              |
| A step with a name or a jump | `Shop: Pack #fde68a @pack`             |
| A branch of a mind map       | `Plan #fde68a`, also for what it holds |
| A cell of a table            | `\| Best #bbf7d0 \|`                   |
| `json`, `yaml`               | `highlight customer / name #fde68a`    |

```pluvaelia
class
class Order as Sales order #fde68a {
  +total: Money
}
class Customer
Customer --> Order : places
```

Good fills: amber `#fde68a`, green `#bbf7d0`, blue `#dbeafe`, red `#fecaca`, orange `#ffedd5`. The words on them stay readable by themselves.

Color a few elements that matter, not every one.

---

<!-- section timeline -->

# Timeline (`timeline`)

A timeline lists events in the order they happened or will happen.

## Periods and events

A line is `period : event`. More events follow after more colons, or on lines that start with a colon.

```pluvaelia
timeline
title History of the product
2023 : First sketch
2024 : Prototype : First ten users
2025 : Launch
  : Mobile app
```

## Sections and direction

`section` groups periods, with a color at the end if you like. `TB` in the first line lets the time run from top to bottom.

```pluvaelia
timeline TB
title Roadmap
section Explore
Q3 2024 : Interviews
Q4 2024 : First prototype
section Grow #dbeafe
Q1 2025 : Launch
Q3 2025 : Mobile app : API for partners
```

---

<!-- section timing -->

# Timing (`timing`)

A timing diagram shows how the states of several parts change along one time axis.

## States over time

Declare each part with its kind, id and name. `@100` moves to that time, and `Web is Waiting` changes a state from there on. States in `[ ]` fix their order from below to above.

| Kind                   | Drawn as                         |
| ---------------------- | -------------------------------- |
| `robust`               | A line that steps between states |
| `concise`              | A band with the names inside     |
| `binary`               | High and low: `En is high`       |
| `clock … every 50`     | A regular pulse                  |
| `analog … from 0 to 5` | A curve of numbers               |

```pluvaelia
timing
robust Web as Browser [Idle, Waiting, Done]
concise User
@0
Web is Idle
User is Idle
@100
Web is Waiting
User is Waiting
@300
Web is Done
User is Reading
```

## Messages, spans and highlights

`User --> Web : words` is an arrow at the current time, and `@+30` lets it arrive later. `Web @100 <-> @300 : words` measures a span. `highlight 100 to 300 : words` colors a stretch of time.

```pluvaelia
timing
title Opening a page
robust Web as Browser [Idle, Waiting, Done]
concise User
@0
Web is Idle
User is Idle
@100
User --> Web : open
Web is Waiting #fde68a
User is Waiting
@300
Web --> User @+30 : page
Web is Done
@330
User is Reading
Web @100 <-> @300 : 200 ms
highlight 100 to 300 : Loading #dbeafe
```

## Signals of electronics

Times are numbers, `@+50` counts from the last one, and `1:30:00` and dates work too. A state of `-` means that nothing is known. `Web is Idle : words` puts a note below. `times off` hides the axis.

```pluvaelia
timing
clock Clk as Clock every 50
binary En as Enable
concise Bus as Data
analog V as Voltage from 0 to 5
@0
En is low
Bus is -
V is 0
@100
En is high
Bus is 0x1F
V is 4
@+100
En is low
Bus is 0x20
V is 1
```

---

<!-- section treemap -->

# Treemap (`treemap`)

A treemap shows the parts of a whole as rectangles, in groups.

## Groups and values

A line without a number is a group, and the indented lines below it are its parts. The area of each box follows its number. `unit` stands behind the numbers, and a color at the end paints a group or a part.

```pluvaelia
treemap
title Budget
unit k
Operations
  Wages : 70
  Equipment : 20
Marketing #fde68a
  Ads : 40
  Events : 10
```

---

<!-- section treeview -->

# Tree view (`treeView`)

A tree view shows folders and files, or any other hierarchy, as an indented list.

## Levels

Indent each level by two more spaces. A name that ends in `/` is a folder.

```pluvaelia
treeView
shop/
  src/
    index.ts
    orders.ts
  docs/
    start.md
  package.json
```

## Descriptions and highlights

Words after the colon describe an entry, and a color at the end highlights it.

```pluvaelia
treeView
shop/ : The project
  src/
    index.ts : Starts the app #fde68a
    orders.ts : Rules for orders
  package.json
```

---

<!-- section usecase -->

# Use case (`usecase`)

A UML use case diagram shows who uses a system and what each of them can achieve with it.

## Actors and use cases

`actor` is someone who uses the system and `usecase` is what they do with it. `system` with `{ }` frames what belongs to the system. `--` links an actor with a use case.

```pluvaelia
usecase
actor Guest
actor Bank
system Shop as Online shop {
  usecase Browse as Browse products
  usecase Pay as Pay for an order
}
Guest -- Browse
Guest -- Pay
Pay -- Bank
```

## Include and extend

`: include` means that the first case always runs the second one. `: extend` means that the first case sometimes adds to the second one.

```pluvaelia
usecase
actor Guest
system Shop as Online shop {
  usecase Pay as Pay for an order
  usecase Login as Sign in
  usecase Coupon as Use a coupon
}
Guest -- Pay
Pay --> Login : include
Coupon --> Pay : extend
```

## Generalization, notes and colors

`A <|-- B` means that B is a kind of A, for actors as well as for use cases. `note Name: words` adds a note, and a color goes behind the name.

| Kind                | Drawn as                                |
| ------------------- | --------------------------------------- |
| `actor`             | Stick figure                            |
| `usecase`           | Oval                                    |
| `system` with `{ }` | Frame around what belongs to the system |

```pluvaelia
usecase
actor User
actor Member
usecase Pay as Pay #fde68a
usecase Card as Pay by card
User <|-- Member
Pay <|-- Card
Member -- Pay
note Pay: Needs a filled basket
```

---

<!-- section value-stream -->

# Value stream map (`valueStream`)

A value stream map shows the steps from an order to the customer, and how long things wait in between.

## Steps and waiting

`step` is work and `wait` is waiting, each with a time such as `30s`, `5m`, `3h` or `2d`. Lines with `-` add details. `supplier` and `customer` stand at both ends. The sum below shows how much of the time is work.

```pluvaelia
valueStream
title From order to cup
supplier Tea garden : delivers weekly
customer Guest : 120 cups a day
wait Tea in stock : 2d
step Take the order : 1m
- 1 person
wait Queue : 5m
step Make the drink : 3m #fde68a
- 2 people
- 2% go wrong
wait 2m
step Serve : 30s
```

---

<!-- section venn -->

# Venn (`venn`)

A Venn diagram shows sets and what they have in common.

## Sets and overlaps

Each line is a set, with `as` for its name. `A & B as …` names what two sets share. Two to four sets fit in one diagram.

```pluvaelia
venn
A as Fast
B as Cheap
C as Good
A & B as Poor quality
B & C as Slow
A & C as Expensive
A & B & C as A dream
```

## Items and colors

Lines with `-` below a set stand inside it. A color goes behind the name.

```pluvaelia
venn
title Building a product
A as Design #fde68a
- Interviews
- Sketches
B as Engineering #93c5fd
- Tests
A & B as Prototype
```

---

<!-- section wardley -->

# Wardley map (`wardley`)

A Wardley map shows what a customer needs, what that depends on, and how mature each part is.

## Parts on the map

`anchor` is who needs it and `component` is a part. The two numbers go from 0 to 1: first how mature the part is, then how close it is to the user. `-->` says what a part needs.

```pluvaelia
wardley
title Tea shop
anchor guest as Guest : (0.63, 0.95)
component cup as Cup of tea : (0.61, 0.79)
component water as Hot water : (0.80, 0.52)
component kettle as Kettle : (0.35, 0.43)
component power as Power : (0.70, 0.10)
guest --> cup
cup --> water
water --> kettle
kettle --> power
```

## Changes, stages and notes

`to 0.62` shows where a part moves, and `inertia` that something holds it back. `[buy]` is a remark. `stages` renames the four stages, and `note (x, y) : words` stands anywhere.

```pluvaelia
wardley
stages New, Known, Product, Everyday
anchor guest as Guest : (0.63, 0.95)
component cup as Cup of tea : (0.61, 0.75)
component kettle as Kettle [buy] : (0.35, 0.43) to 0.62 inertia
component power as Power : (0.85, 0.15) #fde68a
guest --> cup
cup --> kettle : needs
kettle --> power
note (0.05, 0.9) : Buy a finished kettle
```

---

<!-- section waterfall -->

# Waterfall chart (`waterfallChart`)

A waterfall chart shows how amounts that are added and taken away lead to a sum.

## Amounts and totals

Each line adds an amount or takes it away. `total Name` shows the sum up to there. `unit` stands behind the numbers.

```pluvaelia
waterfallChart
title Profit of the quarter
unit k
Revenue : 900
Ingredients : -280
Wages : -310
total Before rent
Rent : -120
Support : 40
total Profit #22c55e
```

---

<!-- section wbs -->

# Work breakdown (`wbs`)

A work breakdown structure cuts a project into smaller and smaller parts.

## Levels

The first line is the project. Each level below it is indented by two more spaces.

```pluvaelia
wbs
Tea shop
  Premises
    Rent
    Renovate
  Menu
    Recipes
    Prices
  Staff
    Hire
    Train
```

## Numbers, details and arrows

`autonumber` counts the parts. Each `|` adds a line below the name. `@name` names a part, `@a --> @b : words` draws an arrow between two, and a color goes at the end.

```pluvaelia
wbs
title Opening a tea shop
autonumber
Tea shop
  Premises | Owner: Ann | Due: 20 March
    Rent @rent
    Renovate @fix
  Menu #fde68a
    Prices
  Staff
    Hire @hire
@rent --> @fix
@fix -.-> @hire : first
```

## Shapes of the boxes

A kind and a colon in front of a line change the shape of its box. `shape rounded` below the first line sets the shape of all the others.

| Kind          | Shape                  | Often used for                 |
| ------------- | ---------------------- | ------------------------------ |
| `square:`     | Box with sharp corners | The usual box                  |
| `rounded:`    | Box with round corners | A softer look                  |
| `pill:`       | Box with round ends    | The top of the chart, a result |
| `circle:`     | Circle                 | A single person, a milestone   |
| `hexagon:`    | Hexagon                | A department, preparation      |
| `document:`   | Sheet of paper         | Something written              |
| `database:`   | Drum                   | Data, stock                    |
| `subprocess:` | Box with double sides  | Something described elsewhere  |

```pluvaelia
wbs
shape rounded
pill: Tea shop
  Premises
    document: Lease
    Renovate
  Menu #fde68a
    document: Recipes
    database: Prices
  Staff
    Hire
    subprocess: Train
```

---

<!-- section wireframe -->

# Wireframe (`wireframe`)

A wireframe is a rough sketch of a screen, with its fields and buttons.

## Fields and buttons

Each line is a kind and its words. What stands in a field or how it is set comes after the colon. `window` with `{ }` is the screen, and `row` puts things side by side.

| Kind                                            | Drawn as                 |
| ----------------------------------------------- | ------------------------ |
| `heading`, `text`, `link`                       | Words                    |
| `input`, `password`, `area`, `search`, `select` | Fields                   |
| `check`, `radio`, `switch`                      | Choices, set with `: on` |
| `slider`, `progress`                            | Amounts, such as `: 40%` |
| `image`, `divider`                              | Picture and line         |

```pluvaelia
wireframe
window Sign in {
  input Email : ann@example.com
  password Password : 123456
  select Role : Staff
  check Remember me : on
  row {
    button Cancel
    button Sign in #dbeafe
    link Forgot the password
  }
}
```

## Menus, tabs, tables and trees

Separate the entries of `menu` and `tabs` with `|`; the one that is open follows the colon. Lines between `|` are a table. `tree` holds an indented list, and `group` and `column` arrange the rest.

```pluvaelia
wireframe
window Project {
  menu File | Edit | Help : Edit
  tabs Files | Settings
  row {
    group Folders {
      tree {
        Project
          Documents
          Pictures
      }
    }
    column {
      search Find a file
      | Name | Size |
      | contract.pdf | 1.2 MB |
      | logo.png | 80 KB |
      progress Space used : 40%
    }
  }
}
```

---

<!-- section yaml -->

# YAML (`yaml`)

A YAML diagram draws a YAML file as tables that point to the data inside them.

## Data

Paste YAML below the first line. Every level becomes a table, joined to the value it belongs to.

```pluvaelia
yaml
services:
  web:
    image: nginx
    ports: [80, 443]
  db:
    image: postgres:15
```

## Title and highlights

`title` and `highlight` stand above the data. The way to a value is written with `/`, and a color may follow.

```pluvaelia
yaml
title Settings
highlight services / web / image #fde68a
services:
  web:
    image: nginx
    env:
      - name: MODE
        value: live
  db:
    image: postgres:15
```
