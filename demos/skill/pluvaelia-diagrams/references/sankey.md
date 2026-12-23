# Sankey (`sankey`)

A Sankey diagram shows how a quantity flows from sources to targets.

## Flows

A flow is `From --> To : amount`. The width of each band follows its amount. `unit` stands behind every number.

```pluvaelia
sankey
unit k
Revenue --> Costs : 60
Revenue --> Profit : 40
Costs --> Wages : 35
Costs --> Rent : 25
```

## Several stages and colors

Use a name again to continue the flow. A color behind a flow paints the band, and `Name #color` on its own line paints the bar.

```pluvaelia
sankey
title Visitors of the shop
Visitors --> Product page : 70
Visitors --> Leave : 30
Product page --> Cart : 30
Product page --> Leave : 40
Cart --> Order : 22 #bbf7d0
Cart --> Leave : 8
Order #22c55e
```
