# Quadrant (`quadrantChart`)

A quadrant chart places items on two axes and divides them into four areas.

## Axes, quadrants and points

`x` and `y` name both ends of an axis. A quadrant is named by its corner, such as `top-left as …`. A point is `Name : (x, y)` with numbers from 0 to 1.

```pluvaelia
quadrantChart
title Value and effort
x Little effort --> Much effort
y Low value --> High value
top-left as Do first
top-right as Plan
bottom-left as Do when free
bottom-right as Avoid
Fix sign-in : (0.2, 0.85)
New home page : (0.75, 0.7)
Rename settings : (0.25, 0.25)
```

## Colors

A color at the end of a line paints that point or that quadrant.

```pluvaelia
quadrantChart
x Low risk --> High risk
y Low profit --> High profit
top-left as Start now #bbf7d0
bottom-right as Leave #fecaca
Tea shop : (0.25, 0.8) #15803d
Export : (0.8, 0.3) #b91c1c
```
