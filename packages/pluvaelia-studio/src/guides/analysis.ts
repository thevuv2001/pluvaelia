/* cspell:ignore ishikawa cynefin wardley */
import { boxShapes } from './shapes';
import type { Guide } from './types';

export const analysisGuides: Guide[] = [
  {
    id: 'dfd',
    title: 'Data flow',
    blurb:
      'A data flow diagram shows where data comes from, what is done with it and where it is kept.',
    uses: [
      'describe a system before it is built',
      'find where personal data goes',
      'draw trust boundaries for a security review',
    ],
    sections: [
      {
        title: 'Parties, processes and stores',
        wide: true,
        text: '`external` is someone outside the system, `process` does something with data and `store` keeps it. `a --> b : words` is a flow of data.',
        code: `dataflow LR
external guest as Guest
process order as Take the order
process make as Make the drink
store orders as Orders
guest --> order : drink
order --> orders : new order
orders --> make : next order
make --> guest : cup`,
      },
      {
        title: 'Boundaries and numbers',
        wide: true,
        text: '`boundary` with `{ }` frames what belongs together. `autonumber` numbers the processes and the stores. `<-->` goes both ways, and a color goes at the end.',
        code: `dataflow LR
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
pay <--> bank : transaction`,
      },
    ],
    related: ['c4', 'activity'],
  },
  {
    id: 'pert',
    title: 'PERT and critical path',
    blurb:
      'A PERT diagram shows which tasks wait for which, and finds the critical path by itself.',
    uses: [
      'find the earliest day a project can end',
      'see which tasks can wait and for how long',
      'plan with estimates that are not certain',
    ],
    sections: [
      {
        title: 'Tasks',
        wide: true,
        text: 'A task is `who: task [length]`, and `who` can be left out. A task follows the one above it, and `fork`, `and`, `join` let several rows run at the same time. The top row of a box is the earliest start, the length and the earliest finish; the bottom row is the latest start, the slack and the latest finish. The thick path has no slack.',
        code: `pert
title Opening a tea shop
unit days
: Find a place [5]
fork
: Design [4]
: Renovate [7]
and
: Get the permit [10]
join
: Open [1]`,
      },
      {
        title: 'Three estimates and other orders',
        wide: true,
        text: '`3/4/8` stands for the best, the most likely and the worst case. The diagram uses their weighted mean: (best + 4 × likely + worst) / 6. For an order that `fork` cannot show, name a task with `@name` and write `after @name` in the ones that wait for it.',
        code: `pert
title New website
unit weeks
Ann: Interviews [1/2/3] @talk
Ben: Design [2/3/7]
Ben: Build [4/5/9] @build
Ann: Texts [1/2/6, after @talk] @texts
: Launch [1, after @build @texts] #fde68a`,
      },
    ],
    related: ['gantt', 'wbs'],
  },
  {
    id: 'org',
    title: 'Organization chart',
    blurb: 'An organization chart shows who reports to whom.',
    uses: [
      'introduce a team to new people',
      'plan how departments are divided',
      'show the owners and parts of a company',
    ],
    sections: [
      {
        title: 'People and positions',
        wide: true,
        text: 'Indentation says who reports to whom. After `|` comes the position, and each further `|` adds a line.',
        code: `orgChart
Lan | Director
  An | Technology
    Ben | Website
    Chi | App
  Dung | Sales
  Mai | Finance`,
      },
      {
        title: 'Large teams and colors',
        wide: true,
        text: 'A team in which nobody leads others stands in a column, so the chart stays narrow. `LR` in the first line draws from left to right, and a color goes at the end of a line.',
        code: `orgChart
title Green Tea company
Lan | Director | lan@example.com
  An | Technology
    Ben | Website
    Chi | App
  Dung | Sales #fde68a
    Emma | District 1
    Giang | District 3
    Ha | District 5
    Khoa | District 7`,
      },
      {
        title: 'Shapes of the boxes',
        wide: true,
        text: 'A kind and a colon in front of a line change the shape of its box, as in an activity diagram. `shape rounded` below the first line sets the shape of all the others.',
        code: `orgChart
shape rounded
pill: Lan | Director
  hexagon: Technology #dbeafe
    Ben | Website
    Chi | App
  hexagon: Sales #fde68a
    Emma | District 1
    circle: Open`,
        table: boxShapes,
      },
    ],
    related: ['wbs', 'mindmap'],
  },
  {
    id: 'faulttree',
    title: 'Fault tree',
    blurb:
      'A fault tree shows which causes together lead to a failure, and works out how likely it is.',
    uses: [
      'analyze the safety of a machine or a system',
      'find the one cause that is enough for a failure',
      'compare what a spare part or a backup brings',
    ],
    sections: [
      {
        title: 'Gates',
        text: 'The first line is the failure, and the indented lines are its causes. `[or]` means that one cause is enough, `[and]` that all have to happen, and `[2/3]` that two of three are enough.',
        code: `faultTree
The server room has no power [and]
  Mains failure
  Backup fails [or]
    Generator does not start
    Both batteries are empty`,
      },
      {
        title: 'Probabilities',
        wide: true,
        text: 'Write how likely a cause is after the colon, as `0.02` or `2%`. The tree works out the rest.',
        code: `faultTree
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
      Battery 3 : 5%`,
      },
    ],
    related: ['fishbone', 'decisiontree'],
  },
  {
    id: 'decisiontree',
    title: 'Decision tree',
    blurb:
      'A decision tree compares choices whose results depend on chance, and marks the best one.',
    uses: [
      'choose between options with costs and risks',
      'explain why an option was chosen',
      'see how much a better estimate is worth',
    ],
    sections: [
      {
        title: 'Choices and chances',
        wide: true,
        text: 'The first line is the question, and the lines below are the choices. A percentage in brackets makes a line a chance. The number after the colon is what it brings or costs. The tree works out the value of each choice and marks the best one.',
        code: `decisionTree
unit k
Where to open?
  City center : -300
    Many guests (60%) : 900
    Few guests (40%) : 200
  Suburb : -100
    Many guests (50%) : 400
    Few guests (50%) : 150
  Wait : 0`,
      },
      {
        title: 'Without numbers',
        wide: true,
        text: 'Leave out the numbers to draw questions and answers.',
        code: `decisionTree
The app does not open
  Other apps work
    Update the app
    Install it again
  No app works
    Restart the phone`,
      },
    ],
    related: ['activity', 'faulttree'],
  },
  {
    id: 'table',
    title: 'Table and RACI',
    blurb:
      'A table compares things row by row. With marks it becomes a RACI matrix or a checklist.',
    uses: [
      'say who is responsible for what',
      'compare products or options',
      'put a small table into a document as an image',
    ],
    sections: [
      {
        title: 'Who does what',
        text: 'Put the cells between `|`. The first row is the head. `mark R : words` explains a letter below the table and gives it a color.',
        code: `table
title Who does what
| Task | Ann | Ben | Chi |
| Design | R | A | C |
| Build | A | R | C |
| Test | I | C | R |
mark R : Does the work
mark A : Answers for it
mark C : Is asked
mark I : Is told`,
      },
      {
        title: 'Alignment and colors',
        text: 'A row of `:--`, `:-:` or `--:` below the head aligns the columns. A color inside a cell paints it, and `**words**` are bold.',
        code: `table
| Place | Size | Rent | Remark |
| :-- | --: | --: | :-: |
| Center | 40 | 2000 | Too small |
| Riverside | 85 | 1600 | **Best** #bbf7d0 |
| Station | 60 | 2400 | Too expensive #fecaca |`,
      },
    ],
    related: ['swot', 'heatmap'],
  },
  {
    id: 'heatmap',
    title: 'Heatmap',
    blurb: 'A heatmap is a table of numbers in which a stronger color means a higher value.',
    uses: [
      'see the busiest hours of a week',
      'compare many products over many months',
      'show how likely and how serious risks are',
    ],
    sections: [
      {
        title: 'Rows and columns',
        wide: true,
        text: 'The first row names the columns and the first cell of each row names the row. The color of a cell follows its number, and an empty cell stays empty. `unit %` stands behind the numbers.',
        code: `heatmap
title Guests by time of day
| | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| Morning | 20 | 25 | 22 | 30 | 45 | 80 | 90 |
| Noon | 60 | 58 | 61 | 63 | 70 | 75 | 72 |
| Evening | 35 | | 38 | 44 | 95 | 120 | 110 |`,
      },
    ],
    related: ['table', 'chart-bar'],
  },
  {
    id: 'swot',
    title: 'SWOT',
    blurb: 'A SWOT diagram sorts what helps and what harms a plan, inside and outside the team.',
    uses: [
      'prepare a strategy meeting',
      'judge a new product or a new place',
      'write that part of a business plan',
    ],
    sections: [
      {
        title: 'Four fields',
        text: '`strengths`, `weaknesses`, `opportunities` and `threats` open a field, and lines with `-` stand in it. `as` changes the name of a field, and a color may follow.',
        code: `swot
title Tea shop
strengths
- Tea from our own garden
- Many regular guests
weaknesses
- Small premises
opportunities
- New offices next door
threats #fecaca
- A large chain opens nearby`,
      },
    ],
    related: ['canvas', 'quadrant'],
  },
  {
    id: 'canvas',
    title: 'Business model canvas',
    blurb: 'A business model canvas fits on one page how a business works and earns money.',
    uses: [
      'explain a startup in one page',
      'compare several business ideas',
      'find what is still unknown',
    ],
    sections: [
      {
        title: 'Nine fields',
        wide: true,
        text: 'Each field opens with its word, and lines with `-` stand in it. `as` changes the name of a field, and a color may follow. A field you leave out stays empty.',
        code: `businessCanvas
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
- Drinks`,
      },
    ],
    related: ['swot', 'wardley'],
  },
  {
    id: 'storymap',
    title: 'User story map',
    blurb:
      'A story map puts the stories of a product below the steps of its users, release by release.',
    uses: [
      'decide what belongs in the first release',
      'see gaps in a product from the view of its users',
      'plan the releases after it',
    ],
    sections: [
      {
        title: 'Activities, steps and stories',
        wide: true,
        text: 'The first level is an activity, the second a step and the third a story. `[First]` puts a story into a release, and `releases` sets their order.',
        code: `storyMap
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
    By QR code [Next] #fde68a`,
      },
    ],
    related: ['journey', 'kanban'],
  },
  {
    id: 'valuestream',
    title: 'Value stream map',
    blurb:
      'A value stream map shows the steps from an order to the customer, and how long things wait in between.',
    uses: [
      'find where work waits the longest',
      'improve a production line or a software team',
      'compare before and after a change',
    ],
    sections: [
      {
        title: 'Steps and waiting',
        wide: true,
        text: '`step` is work and `wait` is waiting, each with a time such as `30s`, `5m`, `3h` or `2d`. Lines with `-` add details. `supplier` and `customer` stand at both ends. The sum below shows how much of the time is work.',
        code: `valueStream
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
step Serve : 30s`,
      },
    ],
    related: ['activity', 'gantt'],
  },
  {
    id: 'funnel',
    title: 'Funnel',
    blurb: 'A funnel shows how many are left after each stage.',
    uses: [
      'follow visitors until they buy',
      'see at which stage most people leave',
      'report on hiring or sales',
    ],
    sections: [
      {
        title: 'Stages',
        text: 'Each line is a stage and its number. The percentages compare it with the first stage and with the one before. `unit` stands behind the numbers, and a color goes at the end.',
        code: `funnelChart
title From visit to payment
unit people
See the page : 12000
Create an account : 7400
Draw a diagram : 4100 #fde68a
Pay : 900`,
      },
    ],
    related: ['chart-bar', 'sankey'],
  },
  {
    id: 'waterfall',
    title: 'Waterfall chart',
    blurb: 'A waterfall chart shows how amounts that are added and taken away lead to a sum.',
    uses: [
      'explain a profit from revenue and costs',
      'show what changed between two years',
      'report on a budget',
    ],
    sections: [
      {
        title: 'Amounts and totals',
        wide: true,
        text: 'Each line adds an amount or takes it away. `total Name` shows the sum up to there. `unit` stands behind the numbers.',
        code: `waterfallChart
title Profit of the quarter
unit k
Revenue : 900
Ingredients : -280
Wages : -310
total Before rent
Rent : -120
Support : 40
total Profit #22c55e`,
      },
    ],
    related: ['chart-bar', 'funnel'],
  },
  {
    id: 'fishbone',
    title: 'Fishbone',
    blurb: 'A fishbone diagram groups the possible causes of one problem.',
    uses: [
      'look for the cause of a mistake together',
      'make sure no kind of cause is forgotten',
      'write a report on an incident',
    ],
    sections: [
      {
        title: 'A problem and its causes',
        wide: true,
        text: 'The first line is the problem. The next level names the kinds of causes, and the levels below are the causes themselves. A color goes at the end of a line.',
        code: `fishbone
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
    Heavy rain`,
      },
    ],
    related: ['faulttree', 'mindmap'],
  },
  {
    id: 'treemap',
    title: 'Treemap',
    blurb: 'A treemap shows the parts of a whole as rectangles, in groups.',
    uses: [
      'see what takes most of a budget',
      'compare many shares at once',
      'show how disk space is used',
    ],
    sections: [
      {
        title: 'Groups and values',
        text: 'A line without a number is a group, and the indented lines below it are its parts. The area of each box follows its number. `unit` stands behind the numbers, and a color at the end paints a group or a part.',
        code: `treemap
title Budget
unit k
Operations
  Wages : 70
  Equipment : 20
Marketing #fde68a
  Ads : 40
  Events : 10`,
      },
    ],
    related: ['chart-pie', 'sankey'],
  },
  {
    id: 'wardley',
    title: 'Wardley map',
    blurb:
      'A Wardley map shows what a customer needs, what that depends on, and how mature each part is.',
    uses: [
      'decide what to build and what to buy',
      'discuss where a market is going',
      'find parts that will soon be common',
    ],
    sections: [
      {
        title: 'Parts on the map',
        wide: true,
        text: '`anchor` is who needs it and `component` is a part. The two numbers go from 0 to 1: first how mature the part is, then how close it is to the user. `-->` says what a part needs.',
        code: `wardley
title Tea shop
anchor guest as Guest : (0.63, 0.95)
component cup as Cup of tea : (0.61, 0.79)
component water as Hot water : (0.80, 0.52)
component kettle as Kettle : (0.35, 0.43)
component power as Power : (0.70, 0.10)
guest --> cup
cup --> water
water --> kettle
kettle --> power`,
      },
      {
        title: 'Changes, stages and notes',
        wide: true,
        text: '`to 0.62` shows where a part moves, and `inertia` that something holds it back. `[buy]` is a remark. `stages` renames the four stages, and `note (x, y) : words` stands anywhere.',
        code: `wardley
stages New, Known, Product, Everyday
anchor guest as Guest : (0.63, 0.95)
component cup as Cup of tea : (0.61, 0.75)
component kettle as Kettle [buy] : (0.35, 0.43) to 0.62 inertia
component power as Power : (0.85, 0.15) #fde68a
guest --> cup
cup --> kettle : needs
kettle --> power
note (0.05, 0.9) : Buy a finished kettle`,
      },
    ],
    related: ['canvas', 'quadrant'],
  },
  {
    id: 'cynefin',
    title: 'Cynefin',
    blurb: 'Cynefin sorts situations by how clear the link between cause and effect is.',
    uses: [
      'choose how to handle a problem',
      'agree on which incidents need experts',
      'prepare a team for surprises',
    ],
    sections: [
      {
        title: 'Five domains',
        text: '`clear`, `complicated`, `complex`, `chaotic` and `confusion` open a domain, and lines with `-` stand in it. `a --> b : words` shows how something moves between two. `as` renames a domain, and a color may follow.',
        code: `cynefin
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
complex --> complicated : We understand it`,
      },
    ],
    related: ['wardley', 'swot'],
  },
  {
    id: 'eventmodeling',
    title: 'Event modeling',
    blurb:
      'An event model shows step by step how information enters a system, is stored and is shown again.',
    uses: [
      'design a system together with people who do not write code',
      'cut a system into parts that can be built one by one',
      'agree on the names of events',
    ],
    sections: [
      {
        title: 'Steps from left to right',
        wide: true,
        text: 'Each line is the next step: a `screen` or a `processor`, then a `command`, an `event` or a `view`. Each step is joined to the one before it. `Basket: Drink added` puts an event into a lane.',
        code: `eventModel
title Cart
screen Menu
command Add to cart | drink, amount
event Cart: Drink added
view Items in the cart
screen Cart
command Order
event Orders: Order placed`,
      },
      {
        title: 'New chains and links',
        wide: true,
        text: '`---` starts a new chain that is not joined to the last step. `@name` names a step, and `@a --> @b` links any two. A color goes at the end.',
        code: `eventModel
screen Cart
command Order
event Orders: Order placed @placed #fde68a
---
processor Send to the kitchen @send
command Start
event Kitchen: Drink started
@placed --> @send`,
      },
    ],
    related: ['dfd', 'sequence'],
  },
  {
    id: 'agentflow',
    title: 'AI agents',
    blurb: 'An agent flow shows which AI agents work together, their tasks and the tools they use.',
    uses: [
      'plan a system of several agents',
      'show where a person has to decide',
      'document which tools an agent may use',
    ],
    sections: [
      {
        title: 'Agents, tasks and tools',
        wide: true,
        text: '`agent` with `{ }` frames what one agent does. The kind in front says what a part is, and `-->` is the next step, with words after the colon.',
        code: `agentflow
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
write --> out`,
        table: {
          head: ['Kind', 'Meaning'],
          rows: [
            ['`agent`', 'Works on its own with a model'],
            ['`task`', 'One piece of work'],
            ['`tool`', 'Something an agent can call'],
            ['`input`, `document`, `database`', 'What goes in, is read or kept'],
            ['`decision`, `person`', 'Where the way splits, or a person decides'],
            ['`action`', 'Something sent or published'],
          ],
        },
      },
    ],
    related: ['activity', 'sequence'],
  },
];
