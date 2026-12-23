# Treemap (`treemap`)

A treemap shows the parts of a whole as rectangles, in groups.

## Groups and values

A line without a number is a group, and the indented lines below it are its parts. The area of each box follows its number. `unit` stands behind the numbers, and a color at the end paints a group or a part.

```pluvaelia
treemap
title Budget
unit k
Operations
  Wages : 70
  Equipment : 20
Marketing #fde68a
  Ads : 40
  Events : 10
```
