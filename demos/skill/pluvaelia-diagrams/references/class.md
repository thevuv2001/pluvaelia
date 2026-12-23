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
