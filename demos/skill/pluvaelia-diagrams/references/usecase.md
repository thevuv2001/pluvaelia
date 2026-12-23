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
