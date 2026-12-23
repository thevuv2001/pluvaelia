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
