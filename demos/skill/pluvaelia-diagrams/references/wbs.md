# Work breakdown (`wbs`)

A work breakdown structure cuts a project into smaller and smaller parts.

## Levels

The first line is the project. Each level below it is indented by two more spaces.

```pluvaelia
wbs
Tea shop
  Premises
    Rent
    Renovate
  Menu
    Recipes
    Prices
  Staff
    Hire
    Train
```

## Numbers, details and arrows

`autonumber` counts the parts. Each `|` adds a line below the name. `@name` names a part, `@a --> @b : words` draws an arrow between two, and a color goes at the end.

```pluvaelia
wbs
title Opening a tea shop
autonumber
Tea shop
  Premises | Owner: Ann | Due: 20 March
    Rent @rent
    Renovate @fix
  Menu #fde68a
    Prices
  Staff
    Hire @hire
@rent --> @fix
@fix -.-> @hire : first
```

## Shapes of the boxes

A kind and a colon in front of a line change the shape of its box. `shape rounded` below the first line sets the shape of all the others.

| Kind          | Shape                  | Often used for                 |
| ------------- | ---------------------- | ------------------------------ |
| `square:`     | Box with sharp corners | The usual box                  |
| `rounded:`    | Box with round corners | A softer look                  |
| `pill:`       | Box with round ends    | The top of the chart, a result |
| `circle:`     | Circle                 | A single person, a milestone   |
| `hexagon:`    | Hexagon                | A department, preparation      |
| `document:`   | Sheet of paper         | Something written              |
| `database:`   | Drum                   | Data, stock                    |
| `subprocess:` | Box with double sides  | Something described elsewhere  |

```pluvaelia
wbs
shape rounded
pill: Tea shop
  Premises
    document: Lease
    Renovate
  Menu #fde68a
    document: Recipes
    database: Prices
  Staff
    Hire
    subprocess: Train
```
