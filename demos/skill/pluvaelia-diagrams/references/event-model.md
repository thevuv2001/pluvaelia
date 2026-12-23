# Event modeling (`eventModel`)

An event model shows step by step how information enters a system, is stored and is shown again.

## Steps from left to right

Each line is the next step: a `screen` or a `processor`, then a `command`, an `event` or a `view`. Each step is joined to the one before it. `Basket: Drink added` puts an event into a lane.

```pluvaelia
eventModel
title Cart
screen Menu
command Add to cart | drink, amount
event Cart: Drink added
view Items in the cart
screen Cart
command Order
event Orders: Order placed
```

## New chains and links

`---` starts a new chain that is not joined to the last step. `@name` names a step, and `@a --> @b` links any two. A color goes at the end.

```pluvaelia
eventModel
screen Cart
command Order
event Orders: Order placed @placed #fde68a
---
processor Send to the kitchen @send
command Start
event Kitchen: Drink started
@placed --> @send
```
