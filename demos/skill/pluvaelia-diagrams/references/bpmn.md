# BPMN (`bpmn`)

BPMN events, tasks and gateways, written like an activity diagram. Use it when the user says BPMN, or wants task types (manual, user, service…).

Read [activity](activity.md) first: `lane`, `start`, `stop`, `if`, `switch`, `fork`, `group`, `note`, `@name`, `>>@name`, colors and column 0 all work the same here.

## What BPMN adds

- Line 1: `bpmn` or `bpmn LR`.
- A step is `Lane type: text`. Without a type it is a plain task.
- `pool Id as "Name"` stands above the lanes of one participant. A pool without lanes is used like a lane. A line between two pools becomes a dashed message flow.

| Type                                                   | Meaning                                             |
| ------------------------------------------------------ | --------------------------------------------------- |
| `manual`                                               | By hand, without a system                           |
| `user`                                                 | A person in the system, such as an approval         |
| `service`, `script`                                    | Done by a system, by an automatic script            |
| `send`, `receive`                                      | Sends a message, waits for one                      |
| `rule`                                                 | Business rule                                       |
| `subprocess`, `call`                                   | Process described elsewhere, process that is reused |
| `message`, `timer`, `signal`, `error`                  | Event in the middle of the flow                     |
| `data`, `database`                                     | Data object, data store                             |
| `start Lane as message`, `timer`, `signal`             | Start event with a sign                             |
| `stop Lane as message`, `error`, `signal`, `terminate` | End event with a sign                               |
| `start Lane as "Text"`, `stop Lane as "Text"`          | Words beside the event                              |

```pluvaelia
bpmn
title Invoice approval
lane Acc as Accounting
lane Lead as Manager
start Acc as message
Acc user: Enter the invoice @enter
Acc rule: Check the limit
Acc if: Over the limit?
yes Lead user: Read the invoice
Lead if: Agreed?
yes
else Acc manual: Correct the invoice >>@enter
endif
endif
Acc service: Book the invoice
stop Acc
```

## Pools and messages

```pluvaelia
bpmn LR
title Online order
pool Cus as "Customer"
pool Shop as "Shop"
lane Sales as "Sales"
lane Stock as "Warehouse"
start Cus
Cus user: Place the order @order
Sales receive: Receive the order
Sales if: In stock?
yes Stock manual: Pack
Stock send: Hand over to the carrier
else Sales send: Say that it is sold out
endif
Cus message: Receive the notice @notice
stop Cus
@order --> @notice
```

## Common mistakes

- The older words `bpmn LR`, `task id type "…"`, `gateway`, `finish` and `a -> b`. Write `bpmn` and the lines above.
- `pool` … `end`. A pool has no end.
- Arrows between steps that already follow each other.
