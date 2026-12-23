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
