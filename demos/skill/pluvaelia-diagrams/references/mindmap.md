# Mind map (`mindmap`)

A mind map arranges ideas around one central topic.

## Root and branches

The first line is the topic. Each level below it is indented by two more spaces. The branches share out both sides.

```pluvaelia
mindmap
Product launch
  Product
    Features
    Price
  Marketing
    Website
    Newsletter
  Support
    Help center
```

## Details, colors and links

`|` adds a smaller line below the words. A color at the end paints the whole branch. `@name` names a point, and `@a --> @b : words` links two branches.

```pluvaelia
mindmap
Tea shop
  Drinks #15803d
    Green tea | from our garden
    Milk tea
  Place #orange
    Near the school @near
  Guests
    Students @young
@near -.-> @young : bring
```

## Shapes of the ideas

A kind and a colon in front of a line put the idea in a box of that shape, on any level. `shape rounded` below the first line gives every idea a box.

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
mindmap
hexagon: Product launch
  database: Product
    circle: Price
    Features
  Marketing #fde68a
    document: Press text
    pill: Website
  Support
    Help center
```
