# Chart (`chart`)

Bar, line, area, pie and other charts. This is the default choice for numeric data in Pluvaelia.

## Rules

- Line 1: `chart` plus the type. All lines start at **column 0**.
- `title Name of the chart`, without quotes.
- `x: Jan, Feb, Mar` lists the categories. Every series needs exactly as many numbers as `x:` has labels.
- `x "Quarter": …` names the axis. `y "Million USD": 0 to 100 step 25` names and fixes the value axis; the name, the range and `step` may each be left out. Numbers outside the range are an error.
- `show values` prints the numbers. `show percent` prints shares in a pie or doughnut, and `show percent, values` prints both.
- Series: `"Name": 42, 55, 48`, with an optional color at the end: `"Name": 42, 55, 48 #6f4e37`. Hex with 3 or 6 digits, or a name such as `#orange`.
- Leave the colors out unless the user asks for them: a chart starts black, white and gray. For color, add one to each series, or a color `!theme`.
- Numbers are plain: `1250.5`. No thousands separator, `%` or currency. Put the unit in the title.

| First line                                                                     | Data                                                                                                                                                         |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `chart bar`, `chart stacked bar`, with `horizontal` before the type to turn it | `x:` and series                                                                                                                                              |
| `chart line`, `chart area`                                                     | `x:` and series                                                                                                                                              |
| `chart radar`                                                                  | `x:` is the spokes, plus series. `y: 0 to 5 step 1` fixes the scale, `grid round` draws circles                                                              |
| `chart mixed`                                                                  | `x:`, then `bar "Name": …` and `line "Name": …`. Lines use the right axis (`y right "Visitors": 0 to 60`); `line left "Name": …` shares the axis of the bars |
| `chart pie`, `chart doughnut`, `chart polar area`                              | No `x:`. One number per line: `"Name": 40`                                                                                                                   |
| `chart scatter`                                                                | No `x:`. Points `(x, y)`                                                                                                                                     |
| `chart bubble`                                                                 | No `x:`. Points `(x, y, r)`                                                                                                                                  |

```pluvaelia
chart bar
title Revenue (thousand USD)
x: Jan, Feb, Mar, Apr
"Coffee": 42, 55, 48, 63 #6f4e37
"Tea": 18, 22, 30, 26 #2f6f4e
```

```pluvaelia
chart horizontal bar
title Orders by district
x: North, West, South
"Orders": 120, 80, 64
```

```pluvaelia
chart stacked bar
title Orders this week
x: Mon, Tue, Wed, Thu, Fri
"In the café": 20, 24, 18, 30, 28
"To go": 12, 15, 20, 14, 16
```

```pluvaelia
chart line
title Visits to the café
x: Mon, Tue, Wed, Thu, Fri
"Visitors": 30, 42, 38, 55, 49
```

```pluvaelia
chart area
title Visits to the café
x: Mon, Tue, Wed, Thu, Fri
"Visitors": 30, 42, 38, 55, 49
```

```pluvaelia
chart mixed
title Revenue and visitors
x: Jan, Feb, Mar, Apr
bar "Revenue": 42, 55, 48, 63
line "Visitors": 30, 42, 38, 55
```

```pluvaelia
chart mixed
title Revenue by quarter
x "Quarter": Q1, Q2, Q3, Q4
y "Million USD": 0 to 100 step 25
bar "Actual": 30, 48, 62, 80 #93c5fd
line left "Plan": 35, 45, 60, 75 #dc2626
```

```pluvaelia
chart pie
title Where visitors come from
"Direct": 45
"Ads": 30
"Friends": 25
show percent, values
```

```pluvaelia
chart doughnut
title Work this week
"Done": 40
"In progress": 35
"To do": 25
```

```pluvaelia
chart polar area
title Skills of a barista
"Espresso": 80
"Latte": 65
"Tea": 55
```

```pluvaelia
chart radar
title Rating of the drinks
x: Taste, Price, Look, Speed
"Coffee": 8, 6, 7, 9
"Milk tea": 7, 8, 6, 7
y: 0 to 10 step 2
```

```pluvaelia
chart scatter
title Price and rating
"Coffee": (25, 8), (40, 9), (18, 6)
"Tea": (15, 7), (22, 8), (30, 6)
```

```pluvaelia
chart bubble
title Size of the cafés
"North": (20, 80, 12), (28, 70, 6)
"South": (50, 40, 18)
```
