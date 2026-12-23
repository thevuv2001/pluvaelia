# Kanban (`kanban`)

A Kanban board shows tasks as cards in columns, one column for each stage of the work.

## Columns and cards

A line at the margin is a column, and the indented lines below it are its cards.

```pluvaelia
kanban
To do
  Write the docs
  Add tests
In progress
  Build the search page
Done
  Connect the API
```

## Limits, people and priority

`[2]` behind a column is the most cards it should hold; the head turns red when there are more. A card with more to say is written like a step: `who: card [details]`. A detail of `very high`, `high`, `medium`, `low` or `very low` is the priority.

```pluvaelia
kanban
title Sprint 12
To do
  Ann: Write the docs [WEB-14, low]
In progress [2] #fde68a
  Ben: Search page [WEB-12, high]
  Ann: Fix sign-in [WEB-15, very high]
Done
  Connect the API [WEB-9]
```
