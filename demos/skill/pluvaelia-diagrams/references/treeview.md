# Tree view (`treeView`)

A tree view shows folders and files, or any other hierarchy, as an indented list.

## Levels

Indent each level by two more spaces. A name that ends in `/` is a folder.

```pluvaelia
treeView
shop/
  src/
    index.ts
    orders.ts
  docs/
    start.md
  package.json
```

## Descriptions and highlights

Words after the colon describe an entry, and a color at the end highlights it.

```pluvaelia
treeView
shop/ : The project
  src/
    index.ts : Starts the app #fde68a
    orders.ts : Rules for orders
  package.json
```
