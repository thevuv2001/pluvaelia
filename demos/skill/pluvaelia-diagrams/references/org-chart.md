# Organization chart (`orgChart`)

An organization chart shows who reports to whom.

## People and positions

Indentation says who reports to whom. After `|` comes the position, and each further `|` adds a line.

```pluvaelia
orgChart
Lan | Director
  An | Technology
    Ben | Website
    Chi | App
  Dung | Sales
  Mai | Finance
```

## Large teams and colors

A team in which nobody leads others stands in a column, so the chart stays narrow. `LR` in the first line draws from left to right, and a color goes at the end of a line.

```pluvaelia
orgChart
title Green Tea company
Lan | Director | lan@example.com
  An | Technology
    Ben | Website
    Chi | App
  Dung | Sales #fde68a
    Emma | District 1
    Giang | District 3
    Ha | District 5
    Khoa | District 7
```

## Shapes of the boxes

A kind and a colon in front of a line change the shape of its box, as in an activity diagram. `shape rounded` below the first line sets the shape of all the others.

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
orgChart
shape rounded
pill: Lan | Director
  hexagon: Technology #dbeafe
    Ben | Website
    Chi | App
  hexagon: Sales #fde68a
    Emma | District 1
    circle: Open
```
