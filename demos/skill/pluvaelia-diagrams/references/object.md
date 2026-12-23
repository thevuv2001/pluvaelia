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
