# Table and RACI (`table`)

A table compares things row by row. With marks it becomes a RACI matrix or a checklist.

## Who does what

Put the cells between `|`. The first row is the head. `mark R : words` explains a letter below the table and gives it a color.

```pluvaelia
table
title Who does what
| Task | Ann | Ben | Chi |
| Design | R | A | C |
| Build | A | R | C |
| Test | I | C | R |
mark R : Does the work
mark A : Answers for it
mark C : Is asked
mark I : Is told
```

## Alignment and colors

A row of `:--`, `:-:` or `--:` below the head aligns the columns. A color inside a cell paints it, and `**words**` are bold.

```pluvaelia
table
| Place | Size | Rent | Remark |
| :-- | --: | --: | :-: |
| Center | 40 | 2000 | Too small |
| Riverside | 85 | 1600 | **Best** #bbf7d0 |
| Station | 60 | 2400 | Too expensive #fecaca |
```
