# Value stream map (`valueStream`)

A value stream map shows the steps from an order to the customer, and how long things wait in between.

## Steps and waiting

`step` is work and `wait` is waiting, each with a time such as `30s`, `5m`, `3h` or `2d`. Lines with `-` add details. `supplier` and `customer` stand at both ends. The sum below shows how much of the time is work.

```pluvaelia
valueStream
title From order to cup
supplier Tea garden : delivers weekly
customer Guest : 120 cups a day
wait Tea in stock : 2d
step Take the order : 1m
- 1 person
wait Queue : 5m
step Make the drink : 3m #fde68a
- 2 people
- 2% go wrong
wait 2m
step Serve : 30s
```
