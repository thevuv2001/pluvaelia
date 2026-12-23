# YAML (`yaml`)

A YAML diagram draws a YAML file as tables that point to the data inside them.

## Data

Paste YAML below the first line. Every level becomes a table, joined to the value it belongs to.

```pluvaelia
yaml
services:
  web:
    image: nginx
    ports: [80, 443]
  db:
    image: postgres:15
```

## Title and highlights

`title` and `highlight` stand above the data. The way to a value is written with `/`, and a color may follow.

```pluvaelia
yaml
title Settings
highlight services / web / image #fde68a
services:
  web:
    image: nginx
    env:
      - name: MODE
        value: live
  db:
    image: postgres:15
```
