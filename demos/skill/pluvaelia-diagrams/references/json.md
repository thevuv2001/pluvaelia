# JSON (`json`)

A JSON diagram draws data as tables that point to the data inside them.

## Data

Paste JSON below the first line. Every object and list becomes a table, joined to the value it belongs to.

```pluvaelia
json
{
  "number": "A-1001",
  "customer": {
    "name": "Anna",
    "phones": ["0901", "0902"]
  },
  "paid": true,
  "total": 42.5
}
```

## Title and highlights

`title` and `highlight` stand above the data. The way to a value is written with `/`, and a color may follow.

```pluvaelia
json
title Order
highlight customer / name
highlight total #orange
{
  "customer": { "name": "Anna", "city": "Hue" },
  "total": 42.5
}
```
