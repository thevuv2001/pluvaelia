/* cspell:ignore Không */
import type { Guide } from './types';

export const umlBehaviorGuides: Guide[] = [
  {
    id: 'usecase',
    title: 'Use case',
    blurb:
      'A UML use case diagram shows who uses a system and what each of them can achieve with it.',
    uses: [
      'agree on the scope of a system before designing it',
      'show which actor takes part in which function',
      'separate what every run includes from what is optional',
    ],
    sections: [
      {
        title: 'Actors and use cases',
        text: '`actor` is someone who uses the system and `usecase` is what they do with it. `system` with `{ }` frames what belongs to the system. `--` links an actor with a use case.',
        code: `usecase
actor Guest
actor Bank
system Shop as Online shop {
  usecase Browse as Browse products
  usecase Pay as Pay for an order
}
Guest -- Browse
Guest -- Pay
Pay -- Bank`,
      },
      {
        title: 'Include and extend',
        text: '`: include` means that the first case always runs the second one. `: extend` means that the first case sometimes adds to the second one.',
        code: `usecase
actor Guest
system Shop as Online shop {
  usecase Pay as Pay for an order
  usecase Login as Sign in
  usecase Coupon as Use a coupon
}
Guest -- Pay
Pay --> Login : include
Coupon --> Pay : extend`,
      },
      {
        title: 'Generalization, notes and colors',
        text: '`A <|-- B` means that B is a kind of A, for actors as well as for use cases. `note Name: words` adds a note, and a color goes behind the name.',
        code: `usecase
actor User
actor Member
usecase Pay as Pay #fde68a
usecase Card as Pay by card
User <|-- Member
Pay <|-- Card
Member -- Pay
note Pay: Needs a filled basket`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`actor`', 'Stick figure'],
            ['`usecase`', 'Oval'],
            ['`system` with `{ }`', 'Frame around what belongs to the system'],
          ],
        },
      },
    ],
    related: ['activity', 'sequence', 'requirement'],
  },
  {
    id: 'activity',
    title: 'Activity',
    blurb:
      'A UML activity diagram follows one process from start to finish, with its branches, loops and parallel work. It also does the work of a flowchart. Lanes can show who carries out each action.',
    uses: [
      'document a business process or an approval flow',
      'describe decisions, parallel work and loops',
      'show where work is handed from one team to another',
    ],
    sections: [
      {
        title: 'Actions',
        text: 'Write one action per line, after a colon. Each action follows the previous one, so there are no arrows to write. `start` and `stop` mark where the activity begins and ends.',
        code: `activity
title Order a drink
start
: Choose a drink
: Confirm the order and the total
: Pay
: Prepare and serve the drink
stop`,
      },
      {
        title: 'Direction',
        wide: true,
        text: 'The activity runs from top to bottom. Add `LR` to the first line to run it from left to right. The rest of the code stays the same.',
        code: `activity LR
title Order a drink
start
: Choose a drink
: Confirm the order
: Pay
: Serve the drink
stop`,
      },
      {
        title: 'Decisions with if and else',
        text: '`if: question?` draws a decision and opens a block that runs until `endif`. Lines after `yes` belong to the first branch and lines after `else` to the second. Both branches join again at the step after `endif`.\n\nWrite the guard of a branch in square brackets, as UML does: `yes [approved]`.',
        code: `activity
title Leave request
start
: Submit the request
if: Enough days left?
yes [enough]
: Record the days off
: Confirm the leave
else [not enough]
: Decline the request
endif
: Receive the answer
stop`,
        note: 'Without a guard, the branches are labelled `[Yes]` and `[No]`.',
      },
      {
        title: 'Optional steps',
        text: 'A branch may be empty. It then runs straight to the step after `endif`. Write `else` with a guard but no action, as here, only to label the empty branch.',
        code: `activity
title Return an item
start
: Request a return
if: Inspection needed?
yes [needed] : Inspect the item
else [not needed]
endif
: Refund the payment
stop`,
      },
      {
        title: 'Nested decisions',
        wide: true,
        text: 'A branch can hold another `if`. Each `endif` closes the nearest open `if`. The first action of a branch may be written on the same line as `yes` or `else`.',
        code: `activity
title Order handling
start
: Place the order
if: Order valid?
yes [valid] : Check the stock
if: In stock?
yes [in stock] : Issue the invoice
: Pack and ship
else [sold out] : Offer a replacement
endif
else [invalid] : Cancel the order
endif
: Receive the result
stop`,
      },
      {
        title: 'Several answers with switch',
        wide: true,
        text: '`switch` asks a question with more than two answers. Each `case` opens the branch of one answer, `else` takes everything that is left, and `endswitch` joins them again.',
        code: `activity
title Support request
start
: Send the request
switch: What is it about?
case Invoice
: Send a copy
case Fault
: Open a ticket
: Call back within a day
case Feature
: Add it to the wish list
endswitch
: Rate the answer
stop`,
      },
      {
        title: 'Parallel work with fork and join',
        text: '`fork` splits the flow into actions that happen at the same time. Put `and` between the parallel flows and close them with `join`. The next step starts only when every flow has finished.',
        code: `activity
title Prepare an order
start
: Confirm the order
fork
: Pick and pack
and
: Issue the invoice
join
: Hand over to the courier
stop`,
      },
      {
        title: 'Loops and names',
        text: 'A name such as `@search` at the end of a step marks that step. `>>@search` at the end of another step jumps back to it, and `goto @search` on its own line jumps from an empty branch.',
        code: `activity
title Product search
start
: Enter a keyword @search
: Look through the catalog
if: Any results?
yes : Show the results
else [none] : Suggest other keywords >>@search
endif
stop`,
      },
      {
        title: 'Objects, signals and flow final',
        text: '`object` draws the data passed between actions. `send` and `receive` draw a signal that leaves or enters the process. `flowfinal` ends one branch while the rest of the activity goes on.',
        code: `activity
title Pay for an order
start
: Create the invoice
object: Invoice
send: Payment request
receive: Payment result
if: Payment accepted?
yes [accepted] : Ship the order
else [declined] : Release the stock
flowfinal
endif
stop`,
      },
      {
        title: 'Groups and notes',
        text: '`group words` … `end` draws a frame around the steps between them. `note` writes a remark beside the step above it, and the flow goes on without it.',
        code: `activity
title Publish an article
start
: Write the draft
group Review
: Check the facts
note: Two sources for every number
: Check the language
end
: Publish
stop`,
      },
      {
        title: 'Shapes',
        text: '`shape` below the first line sets the corners of every action. To change one action only, write the shape before its colon, as in `pill: text`. Other shapes tell what kind of step it is, such as `document: text`.',
        code: `activity
shape square
title Repair a phone
start
: Bring the phone
: Find the fault
pill: Repair it
rounded: Collect the phone
stop`,
        table: {
          head: ['Picture', 'Code', 'Meaning'],
          rows: [
            [
              '{{shape-rounded}}',
              '`shape rounded`, `rounded: text`',
              'Round corners, the default and the sign of an action in UML',
            ],
            ['{{shape-square}}', '`shape square`, `square: text`', 'Square corners'],
            ['{{shape-pill}}', '`shape pill`, `pill: text`', 'Fully round ends'],
            ['{{shape-input}}', '`input: text`', 'Data that goes in or out'],
            ['{{shape-document}}', '`document: text`', 'Document'],
            ['{{shape-database}}', '`database: text`', 'Stored data'],
            ['{{shape-subprocess}}', '`subprocess: text`', 'Step described elsewhere'],
            ['{{shape-hexagon}}', '`hexagon: text`', 'Preparation'],
            ['{{shape-circle}}', '`circle: text`', 'Connector'],
          ],
        },
        note: 'UML draws an object as a box with square corners. In a diagram that has `object` lines, keep the actions rounded so that readers can tell them apart.',
      },
      {
        title: 'Signs for start and stop',
        text: 'Add `as` and the name of a sign to a `start` or `stop` line. Words in quotes draw a pill with these words instead of a circle.',
        code: `activity
title Order online
start as play
: Place the order
: Pack and ship
stop as "Order shipped"`,
        table: {
          head: ['Picture', 'Code', 'Meaning'],
          rows: [
            ['{{start-dot}}', '`start`', 'Filled circle, the default and the initial node of UML'],
            ['{{start-ring}}', '`start as ring`', 'Thin circle, like a start event of BPMN'],
            ['{{start-play}}', '`start as play`', 'Circle with a play sign'],
            ['{{stop-target}}', '`stop`', 'Bullseye, the default and the final node of UML'],
            ['{{stop-ring}}', '`stop as ring`', 'Thick circle, like an end event of BPMN'],
            ['{{stop-square}}', '`stop as square`', 'Circle with a stop sign'],
            [
              '{{stop-check}}',
              '`stop as check`',
              'Circle with a check mark, for a result that was reached',
            ],
            [
              '{{words}}',
              '`start as "Words"`, `stop as "Words"`',
              'Pill with your own words, as in many flowcharts',
            ],
            ['{{flow-final}}', '`flowfinal`', 'Ends one branch only. This sign is always the same'],
          ],
        },
        note: 'For a document that has to follow UML, keep the two default signs. `end` takes the same signs as `stop`.',
      },
      {
        title: 'Colors',
        text: 'End an action with a color. Use a hex code such as `#dbeafe` or a CSS name such as `#orange`. Text turns white on a dark fill.',
        code: `activity
title Approve a proposal
start
: Submit the proposal #fde68a
: Check the documents
: Send the decision #bbf7d0
stop`,
      },
      {
        title: 'Free links',
        wide: true,
        text: 'After `flow off` the steps are no longer joined in the order they are written. Give each one a name and join them yourself: `@a --> @b : words` is a solid arrow and `@a -.-> @b` a dashed one.',
        code: `activity LR
title Parts of a web shop
flow off
: Website @web
: API @api
database: Orders @orders
: Mail service @mail
@web --> @api : HTTPS
@api --> @orders
@api --> @mail
@mail -.-> @web : reports errors`,
      },
      {
        title: 'Lanes: who does what',
        text: 'Add lanes when readers need to see who does each step. Declare a `lane` for each person, team or system, then write its id before the colon: `Staff: Confirm the order`. `start` and `stop` take a lane too. A step without a lane stays in the lane of the step before.\n\nUse `as` to give a lane a longer header while keeping a short id, and end the line with a color to fill the lane. Lanes are columns, and `LR` turns them into horizontal bands.',
        code: `activity
title Order a drink
lane Guest
lane Staff as Barista
start Guest
Guest: Choose a drink
Staff: Confirm the order and the total
Guest: Pay
Staff: Prepare and serve the drink
stop Guest`,
      },
      {
        title: 'Decisions across lanes',
        wide: true,
        text: 'The lane stands before every kind of step, so `Sales if: question?` puts the decision in the lane of Sales. Branches, `switch` and `fork` can move through several lanes.',
        code: `activity
title Order handling
lane Customer
lane Sales
lane Stock as Warehouse
lane Acc as Accounting
start Customer
Customer: Place the order
Sales if: Order valid?
yes [valid] Stock: Check the stock
Stock if: In stock?
yes [in stock] Acc: Issue the invoice
Stock: Pack and ship
else [sold out] Sales: Offer a replacement
endif
else [invalid] Sales: Cancel the order
endif
Customer: Receive the result
stop Customer`,
      },
      {
        title: 'Syntax reference',
        text: 'Spaces at the start of a line do not matter. The last rows are for diagrams with lanes.',
        table: {
          head: ['Syntax', 'Meaning'],
          rows: [
            ['`activity` or `activity LR`', 'Top to bottom, or left to right'],
            ['`start`', 'Initial node'],
            ['`stop` or `end`', 'Activity final node'],
            ['`start as sign`, `stop as sign`', 'Another sign for start or stop'],
            ['`shape rounded`, `shape square`, `shape pill`', 'Corners of every action'],
            ['`flowfinal`', 'Flow final node, inside a branch'],
            ['`: text`', 'Action'],
            ['`object: text`', 'Object node'],
            ['`send: text`', 'Send signal action'],
            ['`receive: text`', 'Accept event action'],
            ['`if: question?` … `endif`', 'Decision and merge'],
            ['`yes [guard]`, `else [guard]`', 'Branches of a decision'],
            ['`switch: question?`, `case answer` … `endswitch`', 'Several answers'],
            ['`fork` … `and` … `join`', 'Parallel flows'],
            ['`group words` … `end`', 'Frame around steps'],
            ['`note: text`', 'Note beside the step above'],
            ['`: text @name`', 'Name of a step'],
            ['`: text >>@name`, `goto @name`', 'Jump to a named step'],
            ['`@a --> @b : words`, `@a -.-> @b`', 'Link between two named steps'],
            ['`flow off`, `flow on`', 'Whether steps are joined in the order they are written'],
            ['`// text`', 'Comment'],
            [
              '`lane Id as Label`',
              'Lane (UML activity partition). Quote an id that contains spaces',
            ],
            ['`Lane: text`, `Lane if: question?`', 'Any step, in that lane'],
            ['`start Lane`, `stop Lane`, `flowfinal Lane`', 'Start or end in that lane'],
            ['`Lane: text >>Other`', 'Jump to the first action of the lane `Other`'],
          ],
        },
      },
    ],
    related: ['format', 'bpmn-workflow', 'state'],
  },
  {
    id: 'state',
    title: 'State machine',
    blurb:
      'A UML state machine diagram shows the states of one object and the events that move it from one state to another.',
    uses: [
      'define the life cycle of an order, a document or a device',
      'find transitions that the requirements forgot',
      'describe what happens on entering or leaving a state',
    ],
    sections: [
      {
        title: 'States and transitions',
        text: '`start` and `stop` are the two ends, as in an activity. `A --> B : event` changes from A to B. `state Id as Name` gives a state a longer name.',
        code: `state
state Waiting as Waiting for payment
start --> Waiting
Waiting --> Paid : pay
Waiting --> Canceled : cancel
Paid --> Shipped : ship
Shipped --> stop
Canceled --> stop`,
      },
      {
        title: 'Guards and actions',
        text: 'UML writes `event [guard] / action` on an arrow. Between the braces of a state stand its own actions: `entry / …`, `do / …`, `exit / …`. `choice` is a diamond that splits the way.',
        code: `state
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
Failed --> stop`,
      },
      {
        title: 'States inside a state',
        text: 'A state holds others between its braces. A line with `and` splits it into regions that run at the same time.',
        code: `state
state Order as Preparing the order {
  start --> Pack
  Pack --> Ready
  and
  start --> Invoice
  Invoice --> Sent
}
start --> Order
Order --> stop`,
      },
      {
        title: 'Other signs of UML',
        wide: true,
        text: 'Declare a sign with its kind and an id, then use the id in arrows. `note Name: words` and a color behind the name work here too.',
        code: `state LR
fork split
join meet
start --> split
split --> Pack
split --> Invoice
Pack --> meet
Invoice --> meet
meet --> Ship
state Ship #bbf7d0
Ship --> stop`,
        table: {
          head: ['Kind', 'Meaning'],
          rows: [
            ['`choice`', 'Splits by a guard'],
            ['`fork` / `join`', 'Starts and ends ways that run at the same time'],
            ['`junction`', 'Joins several arrows'],
            ['`history` / `deep history`', 'Goes back to the last state inside'],
            ['`entry point` / `exit point`', 'Way into and out of a state'],
            ['`terminate`', 'Everything ends'],
          ],
        },
      },
    ],
    related: ['activity', 'sequence', 'class'],
  },
  {
    id: 'sequence',
    title: 'Sequence',
    blurb:
      'A UML sequence diagram shows the messages that participants exchange, in the order they happen.',
    uses: [
      'explain an API call from the first request to the response',
      'specify a protocol between services',
      'discuss error handling and time limits',
    ],
    sections: [
      {
        title: 'Messages',
        text: '`actor` draws a person and `participant` a system, from left to right in the order they are written. `A --> B: words` is a call, and `B reply: words` answers whoever called B last. A line such as `App: words` is work that App does by itself, as a step of an activity.',
        code: `sequence
actor User
participant App as Web app
participant API as Order service
activate User
User --> App: Open the cart
App: Check the sign-in
App --> API: Get prices
API reply: Price list
App reply: Show the total
deactivate User`,
        table: {
          head: ['Line', 'Meaning'],
          rows: [
            ['`A --> B: words`', 'Call that waits for an answer'],
            ['`B reply: words`', 'Answer to the caller'],
            ['`A: words`', 'A does something by itself'],
            ['`A --> B send: words`', 'Message without waiting'],
            ['`A --> B lost: words`', 'Message that gets lost'],
            ['`A -.-> B: words`', 'Message with a dashed line'],
          ],
        },
      },
      {
        title: 'Activation and numbers',
        text: '`numbers` counts the messages. The bar on a lifeline shows who is at work. It needs no line of its own where a `reply` comes, because it runs from the call to the `reply`. Nobody calls the one who begins, so write `activate User` before the first message and `deactivate User` after the last one to give that lifeline a bar too.',
        code: `sequence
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
deactivate User`,
        table: {
          head: ['Line', 'Meaning'],
          rows: [
            ['`activate A`', 'The bar of A begins here'],
            ['`deactivate A`', 'The bar of A ends here'],
          ],
        },
      },
      {
        title: 'Decisions, loops and parallel work',
        text: 'The words are those of an activity. A condition stands in `[ ]`. Each branch can have a `reply` of its own to the same call. In the picture the frames carry the names UML gives them, such as `alt`, `opt` and `par`.',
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
loop [up to 3 times]
App -.-> User: Try another card
end
endif`,
        table: {
          head: ['Lines', 'Meaning'],
          rows: [
            ['`if [ ]` … `else [ ]` … `endif`', 'One of two ways'],
            ['`if [ ]` … `endif`', 'Only sometimes'],
            ['`switch` … `case [ ]` … `endswitch`', 'One of several ways'],
            ['`loop [ ]` … `end`', 'Repeated'],
            ['`fork` … `and` … `join`', 'At the same time'],
            ['`break [ ]` … `end`', 'Ends the rest'],
            ['`critical` … `end`', 'Must not be interrupted'],
            [
              '`neg`, `assert`, `strict`, `seq`, `ignore`, `consider`',
              'Other frames of UML, closed with `end`',
            ],
          ],
        },
      },
      {
        title: 'Notes, references and breaks',
        text: '`note: words` belongs to the message above it, `note A: words` stands beside a lifeline, and `note A, B: words` across several. `note left A:` puts it on the left. `ref A, B: words` points at another diagram. `section` begins a new part, and `wait: words` skips time.',
        code: `sequence
actor User
participant App
participant API
ref User, App: Sign in
section Order
User --> App: Place the order
App --> API: Save
note API: Kept for 10 years #fde68a
wait: two days later
API --> User send: Parcel is on its way`,
      },
      {
        title: 'Groups, new and ended participants',
        wide: true,
        text: '`box` with `end` frames participants that belong together. `A --> B create: words` draws B where this message reaches it, and `stop B` ends its line. Kinds are `actor`, `participant`, `database`, `queue`, `boundary`, `control` and `entity`.',
        code: `sequence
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
App reply: Show the link`,
      },
    ],
    related: ['usecase', 'component', 'state'],
  },
];
