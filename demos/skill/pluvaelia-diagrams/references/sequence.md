# Sequence (`sequence`)

A UML sequence diagram shows the messages that participants exchange, in the order they happen.

## Messages

`actor` draws a person and `participant` a system, from left to right in the order they are written. `A --> B: words` is a call, and `B reply: words` answers whoever called B last. A line such as `App: words` is work that App does by itself, as a step of an activity.

| Line                  | Meaning                       |
| --------------------- | ----------------------------- |
| `A --> B: words`      | Call that waits for an answer |
| `B reply: words`      | Answer to the caller          |
| `A: words`            | A does something by itself    |
| `A --> B send: words` | Message without waiting       |
| `A --> B lost: words` | Message that gets lost        |
| `A -.-> B: words`     | Message with a dashed line    |

```pluvaelia
sequence
actor User
participant App as Web app
participant API as Order service
activate User
User --> App: Open the cart
App: Check the sign-in
App --> API: Get prices
API reply: Price list
App reply: Show the total
deactivate User
```

## Activation and numbers

`numbers` counts the messages. The bar on a lifeline shows who is at work. It needs no line of its own where a `reply` comes, because it runs from the call to the `reply`. Nobody calls the one who begins, so write `activate User` before the first message and `deactivate User` after the last one to give that lifeline a bar too.

| Line           | Meaning                  |
| -------------- | ------------------------ |
| `activate A`   | The bar of A begins here |
| `deactivate A` | The bar of A ends here   |

```pluvaelia
sequence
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
deactivate User
```

## Decisions, loops and parallel work

The words are those of an activity. A condition stands in `[ ]`. Each branch can have a `reply` of its own to the same call. In the picture the frames carry the names UML gives them, such as `alt`, `opt` and `par`.

| Lines                                                  | Meaning                                |
| ------------------------------------------------------ | -------------------------------------- |
| `if [ ]` … `else [ ]` … `endif`                        | One of two ways                        |
| `if [ ]` … `endif`                                     | Only sometimes                         |
| `switch` … `case [ ]` … `endswitch`                    | One of several ways                    |
| `loop [ ]` … `end`                                     | Repeated                               |
| `fork` … `and` … `join`                                | At the same time                       |
| `break [ ]` … `end`                                    | Ends the rest                          |
| `critical` … `end`                                     | Must not be interrupted                |
| `neg`, `assert`, `strict`, `seq`, `ignore`, `consider` | Other frames of UML, closed with `end` |

```pluvaelia
sequence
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
endif
```

## Notes, references and breaks

`note: words` belongs to the message above it, `note A: words` stands beside a lifeline, and `note A, B: words` across several. `note left A:` puts it on the left. `ref A, B: words` points at another diagram. `section` begins a new part, and `wait: words` skips time.

```pluvaelia
sequence
actor User
participant App
participant API
ref User, App: Sign in
section Order
User --> App: Place the order
App --> API: Save
note API: Kept for 10 years #fde68a
wait: two days later
API --> User send: Parcel is on its way
```

## Groups, new and ended participants

`box` with `end` frames participants that belong together. `A --> B create: words` draws B where this message reaches it, and `stop B` ends its line. Kinds are `actor`, `participant`, `database`, `queue`, `boundary`, `control` and `entity`.

```pluvaelia
sequence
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
App reply: Show the link
```
