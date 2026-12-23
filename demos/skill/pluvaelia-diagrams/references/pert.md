# PERT and critical path (`pert`)

A PERT diagram shows which tasks wait for which, and finds the critical path by itself.

## Tasks

A task is `who: task [length]`, and `who` can be left out. A task follows the one above it, and `fork`, `and`, `join` let several rows run at the same time. The top row of a box is the earliest start, the length and the earliest finish; the bottom row is the latest start, the slack and the latest finish. The thick path has no slack.

```pluvaelia
pert
title Opening a tea shop
unit days
: Find a place [5]
fork
: Design [4]
: Renovate [7]
and
: Get the permit [10]
join
: Open [1]
```

## Three estimates and other orders

`3/4/8` stands for the best, the most likely and the worst case. The diagram uses their weighted mean: (best + 4 × likely + worst) / 6. For an order that `fork` cannot show, name a task with `@name` and write `after @name` in the ones that wait for it.

```pluvaelia
pert
title New website
unit weeks
Ann: Interviews [1/2/3] @talk
Ben: Design [2/3/7]
Ben: Build [4/5/9] @build
Ann: Texts [1/2/6, after @talk] @texts
: Launch [1, after @build @texts] #fde68a
```
