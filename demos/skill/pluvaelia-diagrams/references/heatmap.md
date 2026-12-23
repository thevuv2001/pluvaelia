# Heatmap (`heatmap`)

A heatmap is a table of numbers in which a stronger color means a higher value.

## Rows and columns

The first row names the columns and the first cell of each row names the row. The color of a cell follows its number, and an empty cell stays empty. `unit %` stands behind the numbers.

```pluvaelia
heatmap
title Guests by time of day
| | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| Morning | 20 | 25 | 22 | 30 | 45 | 80 | 90 |
| Noon | 60 | 58 | 61 | 63 | 70 | 75 | 72 |
| Evening | 35 | | 38 | 44 | 95 | 120 | 110 |
```
