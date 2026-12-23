import type { Guide } from './types';

export const dataGuides: Guide[] = [
  {
    id: 'er',
    title: 'Entity relationship',
    blurb:
      'An entity relationship diagram shows what data there is and how it relates, as the tables of a database or in the notation of Chen.',
    uses: [
      'design a database schema',
      'document an existing database',
      'follow a database course, which mostly uses the notation of Chen',
    ],
    sections: [
      {
        title: 'Entities and relationships',
        text: 'A relationship is `LEFT ||--o{ RIGHT : label`. The two symbols beside each entity give its cardinality. The example reads: a customer has zero or more orders, and an order has one or more lines.',
        code: `er
CUSTOMER ||--o{ ORDER : places
ORDER ||--|{ ORDER_LINE : contains
PRODUCT ||--o{ ORDER_LINE : appears in`,
        table: {
          head: ['Left', 'Right', 'Cardinality'],
          rows: [
            ['`||`', '`||`', 'Exactly one'],
            ['`|o`', '`o|`', 'Zero or one'],
            ['`}o`', '`o{`', 'Zero or more'],
            ['`}|`', '`|{`', 'One or more'],
          ],
        },
      },
      {
        title: 'Columns and keys',
        text: 'List the columns between braces as `type name`, or only the name. Add `PK`, `FK` or `UK` for a primary, foreign or unique key, and a comment in quotes. `as` gives an entity a name to show.',
        code: `er
title Orders
CUSTOMER as Customer {
  int id PK
  string email UK "Used to sign in"
  string full_name
}
ORDER as Order {
  int id PK
  int customer_id FK
  date created_at
}
CUSTOMER ||--o{ ORDER : places`,
      },
      {
        title: 'Identifying and non-identifying relationships',
        text: 'A solid line `--` means that the child cannot exist without its parent. A dashed line `..` means that it can. `LR` in the first line draws from left to right.',
        code: `er LR
ORDER ||--|{ ORDER_LINE : contains
EMPLOYEE |o..o{ ORDER : handles`,
      },
      {
        title: 'The notation of Chen',
        text: 'Write `chen` in the first line and the same code is drawn with boxes, diamonds and ovals. A relationship can have attributes between its own `{ }`. A double line means that every member takes part.',
        code: `er chen
GUEST as Guest {
  Phone PK
  Name
}
DRINK as Drink {
  Code PK
  Price
}
GUEST }o--o{ DRINK : Orders {
  Date
}`,
      },
      {
        title: 'Weak entities and kinds of attributes',
        text: '`weak` marks an entity that cannot exist alone. `multi` is an attribute with several values and `derived` one that is worked out. An attribute can have parts in its own `{ }`. Both notations draw them.',
        code: `er chen
title Film rental
FILM as Film {
  Code PK
  Title
  Genre multi
}
COPY as Copy weak {
  Number PK
}
GUEST as Guest {
  Card PK
  Name {
    First
    Last
  }
  Age derived
}
FILM ||--|{ COPY : Has
GUEST |o..o{ COPY : Rents {
  Date
}`,
      },
      {
        title: 'A relationship between three entities',
        text: '`relationship` declares a diamond of its own. Join each entity to it, with the symbols on the side of the entity only.',
        code: `er chen
relationship TEACHES as Teaches {
  Term
}
TEACHER as Teacher
COURSE as Course
ROOM as Room
TEACHER ||-- TEACHES
TEACHES --o{ COURSE
TEACHES --o{ ROOM`,
      },
      {
        title: 'Colors',
        text: 'Every part takes a color at the end of its line, before the brace if there is one: an entity, an attribute and a relationship. In tables the color of an attribute fills its row, and the color of a relationship is that of its line.',
        code: `er LR
CUSTOMER #dbeafe
ORDER #fde68a {
  int id PK
  int customer_id FK #fef9c3
  date created_at
}
CUSTOMER ||--o{ ORDER : places #2563eb`,
      },
      {
        title: 'Colors in the notation of Chen',
        text: 'The same colors fill the boxes, the ovals and the diamonds.',
        code: `er chen
GUEST as Guest #dbeafe {
  Phone PK #bbf7d0
  Name
}
DRINK as Drink #dbeafe {
  Code PK #bbf7d0
  Price
}
GUEST }o--o{ DRINK : Orders #fde68a {
  Date #fee2e2
}`,
      },
    ],
    related: ['class', 'requirement'],
  },
  {
    id: 'c4',
    title: 'C4',
    blurb:
      'C4 diagrams describe software architecture at four levels of zoom: context, container, component and deployment.',
    uses: [
      'introduce a system to readers without a technical background',
      'document services, databases and the technology behind them',
      'zoom from the big picture into one part',
    ],
    sections: [
      {
        title: 'System context',
        text: '`person` is a user and `system` a whole system. `external` in front means that somebody else runs it. The words behind the colon say what each is for, and `-->` with words says who uses what.',
        code: `c4
title Online shop
person guest as Customer : Buys products on the web
system shop as Online shop : Sells and ships products
external system bank as Bank : Takes payments
guest --> shop : orders
shop --> bank : charges cards`,
      },
      {
        title: 'Containers',
        wide: true,
        text: 'A container is an application or a store that runs on its own. Its technology stands in `[ ]`. `boundary` with `{ }` frames one system. `database` and `queue` have shapes of their own.',
        code: `c4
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
api --> bank : charges cards`,
      },
      {
        title: 'Components and deployment',
        text: '`component` is a part inside a container. `node` is a machine or a platform that runs containers, and nodes can be nested. A color goes behind the name, and `note id: words` adds a note.',
        code: `c4
node cloud as Cloud region [Kubernetes] {
  container api as Order service [Java] {
    component cart as Cart : Adds up the prices
    component pay as Payment : Talks to the bank #fde68a
  }
  database db as Orders [PostgreSQL]
}
cart --> pay
pay --> db
note pay: Two instances`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`person`', 'User'],
            ['`system`', 'Box, or a frame with `{ }`'],
            ['`container`', 'Application or service'],
            ['`component`', 'Part of a container'],
            ['`database`', 'Drum'],
            ['`queue`', 'Drum on its side'],
            ['`node`', 'Machine or platform, as a frame'],
            ['`boundary` with `{ }`', 'Dashed frame'],
            ['`external` before any of them', 'Dashed border: run by somebody else'],
          ],
        },
      },
    ],
    related: ['component', 'deployment', 'architecture'],
  },
  {
    id: 'architecture',
    title: 'Architecture',
    blurb: 'An architecture diagram shows services with icons and the connections between them.',
    uses: [
      'draw a cloud or server layout',
      'show which services belong to one network or account',
      'add a quick overview to a README',
    ],
    sections: [
      {
        title: 'Groups, services and links',
        text: '`service` draws a picture with a name below, and the picture is named in `[ ]`. `group` with `{ }` frames services that run in one place. `-->` links two services.',
        code: `architecture
service net as Internet [internet]
group cloud as Cloud {
  service api as API [server]
  service db as Database [database]
  service disk as Files [disk]
}
net --> api
api --> db
api --> disk`,
        table: {
          head: ['Picture', 'Meaning'],
          rows: [
            ['`[server]`', 'Server'],
            ['`[database]`', 'Database'],
            ['`[disk]`', 'Files'],
            ['`[cloud]`', 'Cloud'],
            ['`[internet]`', 'Internet'],
          ],
        },
      },
      {
        title: 'Direction, words and junctions',
        text: '`TB` in the first line draws from top to bottom. Words after the colon stand on the link. `junction` is a point where several links meet, and a color goes at the end of a line.',
        code: `architecture TB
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
api --> db`,
      },
    ],
    related: ['deployment', 'c4', 'block'],
  },
  {
    id: 'block',
    title: 'Block',
    blurb: 'A block diagram places boxes on a grid that you control.',
    uses: [
      'draw the layers of a system',
      'keep every box exactly where you put it',
      'combine boxes of different widths',
    ],
    sections: [
      {
        title: 'Columns and blocks',
        text: '`columns 3` sets the width of the grid. Blocks fill it from left to right, one per line. `span 2` makes a block two columns wide, and `space` leaves a cell empty.',
        code: `block
columns 3
block web as Web app span 3
block orders as Orders
block pay as Payments
block log as Logs #fde68a
space
database db as Data`,
        table: {
          head: ['Kind', 'Shape'],
          rows: [
            ['`block`', 'Box'],
            ['`round`', 'Box with round ends'],
            ['`circle`', 'Circle'],
            ['`database`', 'Drum'],
            ['`diamond`', 'Diamond'],
          ],
        },
      },
      {
        title: 'Arrows',
        wide: true,
        text: '`a --> b : words` links two blocks and `-.->` is dashed. Leave a column empty with `space` when the words need room.',
        code: `block
columns 5
block order as Order
space
block pay as Payment
space
block ship as Shipping
order --> pay : calls
pay -.-> ship : later`,
      },
      {
        title: 'Blocks inside a block',
        text: 'A block opens with `{` and has columns of its own.',
        code: `block
columns 3
block services as Services span 2 {
  columns 2
  block orders as Orders
  round pay as Payments
}
database db as Data
pay --> db : save`,
      },
    ],
    related: ['architecture', 'activity'],
  },
  {
    id: 'packet',
    title: 'Packet',
    blurb: 'A packet diagram shows the fields of a network packet or a register, bit by bit.',
    uses: [
      'document a network protocol',
      'describe a binary file format',
      'explain the layout of a hardware register',
    ],
    sections: [
      {
        title: 'Bit ranges',
        wide: true,
        text: 'Each line is a range of bits, a colon and the name of the field. One row holds 32 bits.',
        code: `packet
title Start of a TCP header
0-15 : Source port
16-31 : Destination port
32-63 : Sequence number`,
      },
      {
        title: 'Field lengths',
        wide: true,
        text: '`+4` takes the next 4 bits, so you do not have to count. `bits 16` changes how many bits stand in a row. A color goes at the end of the line.',
        code: `packet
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
+4 : Answer code #fde68a`,
      },
    ],
    related: ['ebnf', 'block'],
  },
  {
    id: 'requirement',
    title: 'Requirement',
    blurb:
      'A requirement diagram links requirements to each other and to the parts of the system that satisfy them.',
    uses: [
      'trace a requirement to the component that covers it',
      'record the risk and the verification method of each requirement',
      'prepare a review or an audit',
    ],
    sections: [
      {
        title: 'Requirements and elements',
        text: '`requirement` is what the system must do, and `element` is something that exists, such as a module or a test. Between the braces stand `id`, `text`, `risk`, `verify` and, for an element, `type`.',
        code: `requirement
requirement speed as Orders within 2 seconds {
  id: 1.2
  text: "The page answers quickly"
  risk: high
  verify: test
}
element load as Load test {
  type: test
}
load --> speed : verifies`,
      },
      {
        title: 'Kinds and links',
        text: 'The kind of requirement stands in front of its id, and the word after the colon says how two of them relate. A color goes behind the name.',
        code: `requirement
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
api --> speed : satisfies`,
        table: {
          head: ['Word', 'Meaning'],
          rows: [
            [
              '`requirement`, `functional`, `interface`, `performance`, `physical`, `constraint`',
              'Kinds of requirement',
            ],
            ['`contains`', 'Is made of'],
            ['`satisfies`', 'Fulfills the requirement'],
            ['`verifies`', 'Checks the requirement'],
            ['`refines`, `derives`, `traces`, `copies`', 'Other links of SysML'],
          ],
        },
      },
    ],
    related: ['usecase', 'component'],
  },
];
