# Title, header, footer, caption and legend (all types)

These lines go around the drawing of **any** type. Use them when the user asks for a heading, a version, a source or the meaning of colors.

## Rules

- Single lines go right below the first line of the diagram, or at the very end. Keywords are lowercase, with no colon and no quotes.
- `left`, `center` or `right` behind the keyword moves it: `header left Version 2`.
- They start at **column 0** in every type.
- `json`, `yaml` and `regex` take only the single lines, above the content.

| Line                          | Draws                                |
| ----------------------------- | ------------------------------------ |
| `title Text`                  | Title                                |
| `header Text`                 | Small text, top right                |
| `footer Text`                 | Small text, bottom center            |
| `caption Text`                | Caption below the drawing            |
| `mainframe Text`              | Named border around everything       |
| `legend right` … `end legend` | Legend; also `left`, `center`, `top` |

A legend row `#fde68a Text` shows a colored square. When all rows start with `|` the legend is a table: `|= Heading |` is a heading cell and `|<#fde68a> Text |` a filled one.

```pluvaelia
activity LR
title Order handling
header Version 2
caption Figure 1: from order to delivery
start
: Order
: Payment #fde68a
: Delivery
stop
legend right
  #fde68a Done by accounting
end legend
footer Internal document
```

```pluvaelia
wbs
Tea shop
  Premises
  Menu
legend left
  |= Part |= Budget |
  | Premises | 4,500 |
  |<#fde68a> Menu | 1,200 |
end legend
mainframe Budget 2026
```
