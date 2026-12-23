# Block (`block`)

A block diagram places boxes on a grid that you control.

## Columns and blocks

`columns 3` sets the width of the grid. Blocks fill it from left to right, one per line. `span 2` makes a block two columns wide, and `space` leaves a cell empty.

| Kind       | Shape               |
| ---------- | ------------------- |
| `block`    | Box                 |
| `round`    | Box with round ends |
| `circle`   | Circle              |
| `database` | Drum                |
| `diamond`  | Diamond             |

```pluvaelia
block
columns 3
block web as Web app span 3
block orders as Orders
block pay as Payments
block log as Logs #fde68a
space
database db as Data
```

## Arrows

`a --> b : words` links two blocks and `-.->` is dashed. Leave a column empty with `space` when the words need room.

```pluvaelia
block
columns 5
block order as Order
space
block pay as Payment
space
block ship as Shipping
order --> pay : calls
pay -.-> ship : later
```

## Blocks inside a block

A block opens with `{` and has columns of its own.

```pluvaelia
block
columns 3
block services as Services span 2 {
  columns 2
  block orders as Orders
  round pay as Payments
}
database db as Data
pay --> db : save
```
