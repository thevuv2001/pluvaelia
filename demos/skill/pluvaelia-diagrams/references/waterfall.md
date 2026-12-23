# Waterfall chart (`waterfallChart`)

A waterfall chart shows how amounts that are added and taken away lead to a sum.

## Amounts and totals

Each line adds an amount or takes it away. `total Name` shows the sum up to there. `unit` stands behind the numbers.

```pluvaelia
waterfallChart
title Profit of the quarter
unit k
Revenue : 900
Ingredients : -280
Wages : -310
total Before rent
Rent : -120
Support : 40
total Profit #22c55e
```
