import type { Guide } from './types';

export const umlStructureGuides: Guide[] = [
  {
    id: 'class',
    title: 'Class',
    blurb:
      'A UML class diagram shows the classes of a system, their attributes and operations, and how they relate.',
    uses: [
      'design a domain model before writing code',
      'document the public interface of a module',
      'explain inheritance, ownership and multiplicity',
    ],
    sections: [
      {
        title: 'Classes and members',
        text: 'Open a class with `class Name {` and write one member per line. An attribute is `name: Type`. A member with parentheses is an operation, and its return type follows the colon. The sign in front is the visibility. `as` gives a class a name to show.',
        code: `class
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
Customer --> Order : places`,
        table: {
          head: ['Sign', 'Visibility'],
          rows: [
            ['`+`', 'Public'],
            ['`-`', 'Private'],
            ['`#`', 'Protected'],
            ['`~`', 'Package'],
          ],
        },
      },
      {
        title: 'Relationships',
        text: 'The ends of the line carry the meaning. The triangle of a generalization points at the general class, and the diamond of a composition or an aggregation sits at the whole. `LR` in the first line draws from left to right.',
        code: `class LR
interface Payable
Payment <|-- CardPayment
Payable <|.. Order
Order *-- OrderLine
Category o-- Product
OrderLine --> Product
Order -.-> PriceList`,
        table: {
          head: ['Syntax', 'Relationship', 'Read as'],
          rows: [
            ['`A <|-- B`', 'Generalization', 'B is a kind of A'],
            ['`A <|.. B`', 'Interface realization', 'B implements A'],
            ['`A *-- B`', 'Composition', 'B is part of A and is deleted with it'],
            ['`A o-- B`', 'Aggregation', 'A groups B, and B lives on its own'],
            ['`A --> B`', 'Navigable association', 'A knows B'],
            ['`A -- B`', 'Association', 'A and B know each other'],
            ['`A -.-> B`', 'Dependency', 'A uses B'],
          ],
        },
      },
      {
        title: 'Multiplicity and labels',
        wide: true,
        text: 'Put the multiplicity in quotes beside each class, and the name of the association after a colon. The example reads: one customer places any number of orders, and an order has at least one line.',
        code: `class LR
Customer "1" --> "*" Order : places
Order "1" *-- "1..*" OrderLine : contains
OrderLine "*" --> "1" Product : refers to`,
      },
      {
        title: 'Interfaces, abstract classes and enumerations',
        text: '`interface`, `abstract` and `enum` stand in place of `class`. End a member with `*` to make it abstract, drawn in italics, or with `$` to make it static, drawn underlined.',
        code: `class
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
CardPayment --> Status`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`class`', 'Class with its members'],
            ['`abstract`', 'Class with its name in italics'],
            ['`interface`', 'Class marked «interface»'],
            ['`enum`', 'List of values, marked «enumeration»'],
            ['`package` with `{ }`', 'Frame around classes'],
          ],
        },
      },
      {
        title: 'Packages, notes and colors',
        text: '`package` with `{ }` groups classes. `note Name: words` puts a note beside a class. A color such as `#dbeafe` goes behind the name.',
        code: `class
package Sales {
  class Order #dbeafe
  class OrderLine
}
class Product
Order *-- OrderLine
OrderLine --> Product
note Order: Read-only once it is paid`,
      },
    ],
    related: ['object', 'package', 'er'],
  },
  {
    id: 'object',
    title: 'Object',
    blurb: 'A UML object diagram shows real instances and their values at one moment in time.',
    uses: [
      'check a class diagram against a concrete case',
      'explain test data or a bug report',
      'show how a recursive structure looks once it is filled in',
    ],
    sections: [
      {
        title: 'Objects and values',
        text: '`object name : Class` declares an instance. UML underlines its name. Each line between the braces is a slot, written as `name = value`. A link between two objects is `--`, with an optional name after the colon.',
        code: `object LR
object anna : Customer {
  name = "Anna"
}
object order1 : Order {
  number = "A-1001"
  total = 42.50
}
anna -- order1 : places`,
      },
      {
        title: 'Several instances of one class',
        text: 'This is what an object diagram shows better than a class diagram: the same class can appear many times, each time with its own values. Leave out the braces when the values do not matter.',
        code: `object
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
line2 -- mug`,
      },
      {
        title: 'Colors and notes',
        text: '`note name: words` attaches a note. A color goes behind the class.',
        code: `object LR
object anna : Customer
object order1 : Order #bbf7d0 {
  status = "PAID"
}
anna -- order1 : places
note order1: State after the payment`,
      },
    ],
    related: ['class', 'package'],
  },
  {
    id: 'package',
    title: 'Package',
    blurb:
      'A UML package diagram shows how a model or a code base is divided and which parts depend on which.',
    uses: [
      'plan the layers of an application',
      'spot dependencies that point the wrong way',
      'give newcomers a map of the code',
    ],
    sections: [
      {
        title: 'Packages and dependencies',
        text: '`package Id as Name` draws a package. `A -.-> B` means that A depends on B: a change in B may require a change in A.',
        code: `package
package Web as User interface
package Core as Business rules
package Data as Data access
Web -.-> Core
Core -.-> Data`,
      },
      {
        title: 'Import, access and merge',
        wide: true,
        text: 'The words `import`, `access` and `merge` after the colon say what kind of dependency it is.',
        code: `package LR
package Web as User interface
package Core as Business rules
package Util as Utilities
Web --> Core : import
Core --> Util : access`,
        table: {
          head: ['Word', 'Meaning'],
          rows: [
            ['`import`', 'Public import: the names are visible to others as well'],
            ['`access`', 'Private import: the names are visible only inside the package'],
            ['`merge`', 'The contents of the target are merged into the source'],
          ],
        },
      },
      {
        title: 'Nested packages and classes',
        text: 'Open a package with `{` to place other packages or classes inside it.',
        code: `package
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
note Catalog: No dependency on a framework`,
      },
    ],
    related: ['class', 'component'],
  },
  {
    id: 'component',
    title: 'Component',
    blurb:
      'A UML component diagram shows the replaceable parts of a system and the interfaces they provide and require.',
    uses: [
      'describe the architecture of an application or a set of services',
      'define the contract between two teams',
      'see what is affected when a part is replaced',
    ],
    sections: [
      {
        title: 'Components and interfaces',
        text: '`component` draws a component and `interface` an interface. `API provides Orders` ends in a full circle, the ball. `Web requires Orders` ends in a half circle, the socket that fits around it.',
        code: `component LR
component Web as Web app
component API as Order service
interface Orders as Order API
API provides Orders
Web requires Orders`,
      },
      {
        title: 'Dependencies and connectors',
        text: '`uses` draws a dependency with «use». `-->` is a call, `-.->` any other dependency and `--` a plain connector. Words after the colon stand on the line. `database` is a component that keeps data.',
        code: `component LR
component API as Order service
component Pay as Payment service <<external>>
database Db as Order database
API uses Pay
API --> Db : JDBC`,
      },
      {
        title: 'Nested components, notes and colors',
        text: 'Open an element with `{` to place others inside it. `note Name: words` adds a note, and a color goes behind the name.',
        code: `component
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
note Pay: Owned by another team`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`component`', 'Box with the sign of a component; with `{ }` a frame'],
            ['`interface`', 'Circle, for `provides` and `requires`'],
            ['`database`', 'Drum'],
            ['`package` with `{ }`', 'Folder around components'],
          ],
        },
      },
    ],
    related: ['deployment', 'package', 'c4'],
  },
  {
    id: 'deployment',
    title: 'Deployment',
    blurb:
      'A UML deployment diagram shows which software artifact runs on which machine or environment.',
    uses: [
      'document a production environment',
      'plan a migration to new servers or to containers',
      'show the protocols between machines',
    ],
    sections: [
      {
        title: 'Nodes, environments and artifacts',
        text: '`device` is a physical machine, `environment` is software that runs other software, and `node` is any place to run. All three are drawn as cubes and can be nested. An `artifact` is a file that gets deployed.\n\n`--` between two nodes is a communication path, with the protocol after the colon.',
        code: `deployment LR
device Phone as Customer phone {
  artifact App as shop.apk
}
device Server as Application server {
  environment JVM as Java 21 {
    artifact Api as orders.jar
  }
}
Phone -- Server : HTTPS`,
      },
      {
        title: 'The deploy relationship',
        wide: true,
        text: 'When nesting would hide the picture, keep the artifact outside and connect it to its node with `: deploy`.',
        code: `deployment LR
artifact Api as orders.jar
node Server as Application server #dbeafe
database Db as Order database
Api --> Server : deploy
Server -- Db : TCP/IP
note Server: Two instances behind a load balancer`,
      },
      {
        title: 'A complete environment',
        wide: true,
        text: 'Nest nodes as deep as the environment requires. A stereotype between `<<` and `>>` tells which technology a node stands for.',
        code: `deployment LR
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
Service -- Db : TCP/IP`,
        table: {
          head: ['Kind', 'Drawn as'],
          rows: [
            ['`node`', 'Cube: a machine or a server'],
            ['`device`', 'Cube marked «device»'],
            ['`environment`', 'Cube marked «executionEnvironment», such as Docker'],
            ['`artifact`', 'Sheet of paper: a file that is deployed'],
            ['`component`', 'Component that runs there'],
            ['`database`', 'Drum'],
          ],
        },
      },
    ],
    related: ['component', 'architecture', 'c4'],
  },
];
