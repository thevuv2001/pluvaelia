# EBNF (`ebnf`)

A railroad diagram drawn from EBNF rules shows what a grammar accepts.

## Rules

A rule is `name = parts`. Words in quotes are drawn round, and names of other rules square. `|` separates choices, and a line that starts with `|` continues the rule.

```pluvaelia
ebnf
sign = "+" | "-"
digit = "0" | "1" | "2"
  | "3" | "4".."9"
number = sign digit
```

## Optional and repeated parts

`[ ]` may be left out, and `{ }` repeats any number of times. `+`, `*` and `?` behind a part work as in a regular expression, `3 * digit` repeats exactly, and `? words ?` is a remark.

| Syntax        | Meaning             |
| ------------- | ------------------- |
| `[ x ]`, `x?` | Zero or one time    |
| `{ x }`, `x*` | Any number of times |
| `x+`          | At least once       |
| `( a \| b )`  | Group               |
| `"a".."f"`    | Range of characters |

```pluvaelia
ebnf
title Decimal number
decimal = [ "-" ] digit+ [ fraction ]
fraction = "." digit { digit }
code = 3 * digit ? capital letter ?
```
