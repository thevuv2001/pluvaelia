# Timeline (`timeline`)

A timeline lists events in the order they happened or will happen.

## Periods and events

A line is `period : event`. More events follow after more colons, or on lines that start with a colon.

```pluvaelia
timeline
title History of the product
2023 : First sketch
2024 : Prototype : First ten users
2025 : Launch
  : Mobile app
```

## Sections and direction

`section` groups periods, with a color at the end if you like. `TB` in the first line lets the time run from top to bottom.

```pluvaelia
timeline TB
title Roadmap
section Explore
Q3 2024 : Interviews
Q4 2024 : First prototype
section Grow #dbeafe
Q1 2025 : Launch
Q3 2025 : Mobile app : API for partners
```
