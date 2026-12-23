# Venn (`venn`)

A Venn diagram shows sets and what they have in common.

## Sets and overlaps

Each line is a set, with `as` for its name. `A & B as …` names what two sets share. Two to four sets fit in one diagram.

```pluvaelia
venn
A as Fast
B as Cheap
C as Good
A & B as Poor quality
B & C as Slow
A & C as Expensive
A & B & C as A dream
```

## Items and colors

Lines with `-` below a set stand inside it. A color goes behind the name.

```pluvaelia
venn
title Building a product
A as Design #fde68a
- Interviews
- Sketches
B as Engineering #93c5fd
- Tests
A & B as Prototype
```
