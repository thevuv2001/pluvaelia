# Regular expression (`regex`)

A regular expression drawn as tracks shows which texts it accepts.

## Regular expressions

Each line below the first one is an expression, drawn as a track that is read from left to right.

```pluvaelia
regex
title Phone number
(\+84|0)[35789]\d{8}
```

## Plain words

`words on` replaces signs such as `\d` with words. More lines draw more expressions.

```pluvaelia
regex
words on
\d{4}-\d{2}-\d{2}
^[a-z_]\w*$
```
