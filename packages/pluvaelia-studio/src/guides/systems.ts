/* cspell:ignore macbook */
import { boxShapes } from './shapes';
import type { Guide } from './types';

export const systemGuides: Guide[] = [
  {
    id: 'timing',
    title: 'Timing',
    blurb: 'A timing diagram shows how the states of several parts change along one time axis.',
    uses: [
      'explain how long each step of a request takes',
      'describe signals and clocks of a device',
      'compare what several systems do at the same moment',
    ],
    sections: [
      {
        title: 'States over time',
        wide: true,
        text: 'Declare each part with its kind, id and name. `@100` moves to that time, and `Web is Waiting` changes a state from there on. States in `[ ]` fix their order from below to above.',
        code: `timing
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
User is Reading`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`robust`', 'A line that steps between states'],
            ['`concise`', 'A band with the names inside'],
            ['`binary`', 'High and low: `En is high`'],
            ['`clock … every 50`', 'A regular pulse'],
            ['`analog … from 0 to 5`', 'A curve of numbers'],
          ],
        },
      },
      {
        title: 'Messages, spans and highlights',
        wide: true,
        text: '`User --> Web : words` is an arrow at the current time, and `@+30` lets it arrive later. `Web @100 <-> @300 : words` measures a span. `highlight 100 to 300 : words` colors a stretch of time.',
        code: `timing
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
highlight 100 to 300 : Loading #dbeafe`,
      },
      {
        title: 'Signals of electronics',
        wide: true,
        text: 'Times are numbers, `@+50` counts from the last one, and `1:30:00` and dates work too. A state of `-` means that nothing is known. `Web is Idle : words` puts a note below. `times off` hides the axis.',
        code: `timing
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
V is 1`,
      },
    ],
    related: ['sequence', 'state'],
  },
  {
    id: 'network',
    title: 'Network',
    blurb: 'A network diagram shows networks as bars, with the machines connected to them.',
    uses: [
      'document the network of an office or a data center',
      'show which machines are in more than one network',
      'plan addresses',
    ],
    sections: [
      {
        title: 'Networks and machines',
        wide: true,
        text: '`network` with `{ }` is one network, with its address in `[ ]`. The same machine can stand in several networks; it is drawn once and joined to each, with the address it has there.',
        code: `network
title Office
network office as Office [192.168.0.0/24] {
  web1 as Web 1 [192.168.0.11]
  web2 as Web 2 [192.168.0.12]
}
network data as Data [10.0.0.0/24] {
  web1 [10.0.0.11]
  web2 [10.0.0.12]
  database db as Orders [10.0.0.20]
}`,
      },
      {
        title: 'Kinds, groups and links',
        wide: true,
        text: 'A kind in front of the id gives the machine a shape, and the table below has them all. A machine without a kind is a plain box. `group` frames machines that do the same job, `a -- b` joins two machines directly, and a color goes at the end.',
        code: `network
internet net as Internet
net -- router
network office as Office [192.168.0.0/24] #dbeafe {
  router router as Router [192.168.0.1]
  person staff as Staff
  group web as Web servers {
    web1 as Web 1 [192.168.0.11]
    web2 as Web 2 [192.168.0.12] #fde68a
  }
}`,
        table: {
          head: ['Kind', 'Machine'],
          rows: [
            ['`machine`', 'Any machine. The usual box'],
            ['`server`', 'Server'],
            ['`database`', 'Database'],
            ['`disk`', 'Storage'],
            ['`router`', 'Router'],
            ['`firewall`', 'Firewall'],
            ['`internet`, `cloud`', 'What lies outside'],
            ['`person`, `phone`', 'Someone, or a phone in their hand'],
          ],
        },
      },
    ],
    related: ['deployment', 'architecture'],
  },
  {
    id: 'archimate',
    title: 'ArchiMate',
    blurb:
      'An ArchiMate diagram shows how the business, the applications and the technology of an organization depend on each other.',
    uses: [
      'show which applications support a business process',
      'document an enterprise architecture',
      'explain the effect of replacing a system',
    ],
    sections: [
      {
        title: 'Elements and relationships',
        text: 'An element is its layer, its kind, an id and a name. The layer decides the color. A relationship is a verb between two ids.',
        code: `archimate
business actor guest as Customer
business service sell as Sales
business process order as Take an order
application component web as Web shop
technology node server as Server
sell serves guest
order realizes sell
web serves order
server serves web`,
      },
      {
        title: 'Groups and motivation',
        text: '`group` with `{ }` frames elements. The motivation layer tells why something is built. `-->` with words draws any other link.',
        code: `archimate
motivation goal grow as Sell more
group shop as Shop {
  application component web as Web shop
  application service api as Orders
  application data list as Order list
}
api influences grow
web realizes api
api accesses list`,
        table: {
          head: ['Layer', 'Kinds'],
          rows: [
            ['`strategy`', '`resource` `capability` `course` `value`'],
            [
              '`business`',
              '`actor` `role` `collaboration` `interface` `process` `function` `interaction` `event` `service` `object` `contract` `product`',
            ],
            [
              '`application`',
              '`component` `collaboration` `interface` `process` `function` `event` `service` `data`',
            ],
            [
              '`technology`',
              '`node` `device` `software` `interface` `process` `function` `event` `service` `artifact` `network` `path`',
            ],
            ['`physical`', '`equipment` `facility` `material` `network`'],
            [
              '`motivation`',
              '`stakeholder` `driver` `assessment` `goal` `outcome` `principle` `requirement` `constraint` `meaning` `value`',
            ],
            ['`implementation`', '`work` `deliverable` `event` `plateau` `gap`'],
            [
              'Verbs',
              '`composes` `aggregates` `assigned` `realizes` `serves` `accesses` `influences` `triggers` `flows` `specializes` `associates`',
            ],
          ],
        },
      },
    ],
    related: ['c4', 'architecture'],
  },
  {
    id: 'json',
    title: 'JSON',
    blurb: 'A JSON diagram draws data as tables that point to the data inside them.',
    uses: ['explain the answer of an API', 'show the structure of a config file'],
    sections: [
      {
        title: 'Data',
        text: 'Paste JSON below the first line. Every object and list becomes a table, joined to the value it belongs to.',
        code: `json
{
  "number": "A-1001",
  "customer": {
    "name": "Anna",
    "phones": ["0901", "0902"]
  },
  "paid": true,
  "total": 42.5
}`,
      },
      {
        title: 'Title and highlights',
        text: '`title` and `highlight` stand above the data. The way to a value is written with `/`, and a color may follow.',
        code: `json
title Order
highlight customer / name
highlight total #orange
{
  "customer": { "name": "Anna", "city": "Hue" },
  "total": 42.5
}`,
      },
    ],
    related: ['yaml', 'er'],
  },
  {
    id: 'yaml',
    title: 'YAML',
    blurb: 'A YAML diagram draws a YAML file as tables that point to the data inside them.',
    uses: ['explain a deployment file', 'review the settings of a service'],
    sections: [
      {
        title: 'Data',
        text: 'Paste YAML below the first line. Every level becomes a table, joined to the value it belongs to.',
        code: `yaml
services:
  web:
    image: nginx
    ports: [80, 443]
  db:
    image: postgres:15`,
      },
      {
        title: 'Title and highlights',
        text: '`title` and `highlight` stand above the data. The way to a value is written with `/`, and a color may follow.',
        code: `yaml
title Settings
highlight services / web / image #fde68a
services:
  web:
    image: nginx
    env:
      - name: MODE
        value: live
  db:
    image: postgres:15`,
      },
    ],
    related: ['json', 'deployment'],
  },
  {
    id: 'wbs',
    title: 'Work breakdown',
    blurb: 'A work breakdown structure cuts a project into smaller and smaller parts.',
    uses: [
      'list everything that a project has to deliver',
      'prepare an estimate or a schedule',
      'show the structure of an organization or a product',
    ],
    sections: [
      {
        title: 'Levels',
        wide: true,
        text: 'The first line is the project. Each level below it is indented by two more spaces.',
        code: `wbs
Tea shop
  Premises
    Rent
    Renovate
  Menu
    Recipes
    Prices
  Staff
    Hire
    Train`,
      },
      {
        title: 'Numbers, details and arrows',
        wide: true,
        text: '`autonumber` counts the parts. Each `|` adds a line below the name. `@name` names a part, `@a --> @b : words` draws an arrow between two, and a color goes at the end.',
        code: `wbs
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
@fix -.-> @hire : first`,
      },
      {
        title: 'Shapes of the boxes',
        wide: true,
        text: 'A kind and a colon in front of a line change the shape of its box. `shape rounded` below the first line sets the shape of all the others.',
        code: `wbs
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
    subprocess: Train`,
        table: boxShapes,
      },
    ],
    related: ['gantt', 'mindmap'],
  },
  {
    id: 'wireframe',
    title: 'Wireframe',
    blurb: 'A wireframe is a rough sketch of a screen, with its fields and buttons.',
    uses: [
      'agree on a screen before it is designed',
      'describe a form in a specification',
      'compare two layouts',
    ],
    sections: [
      {
        title: 'Fields and buttons',
        text: 'Each line is a kind and its words. What stands in a field or how it is set comes after the colon. `window` with `{ }` is the screen, and `row` puts things side by side.',
        code: `wireframe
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
}`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`heading`, `text`, `link`', 'Words'],
            ['`input`, `password`, `area`, `search`, `select`', 'Fields'],
            ['`check`, `radio`, `switch`', 'Choices, set with `: on`'],
            ['`slider`, `progress`', 'Amounts, such as `: 40%`'],
            ['`image`, `divider`', 'Picture and line'],
          ],
        },
      },
      {
        title: 'Menus, tabs, tables and trees',
        text: 'Separate the entries of `menu` and `tabs` with `|`; the one that is open follows the colon. Lines between `|` are a table. `tree` holds an indented list, and `group` and `column` arrange the rest.',
        code: `wireframe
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
}`,
      },
    ],
    related: ['journey', 'usecase'],
  },
];
