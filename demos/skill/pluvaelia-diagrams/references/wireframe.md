# Wireframe (`wireframe`)

A wireframe is a rough sketch of a screen, with its fields and buttons.

## Fields and buttons

Each line is a kind and its words. What stands in a field or how it is set comes after the colon. `window` with `{ }` is the screen, and `row` puts things side by side.

| Kind                                            | Drawn as                 |
| ----------------------------------------------- | ------------------------ |
| `heading`, `text`, `link`                       | Words                    |
| `input`, `password`, `area`, `search`, `select` | Fields                   |
| `check`, `radio`, `switch`                      | Choices, set with `: on` |
| `slider`, `progress`                            | Amounts, such as `: 40%` |
| `image`, `divider`                              | Picture and line         |

```pluvaelia
wireframe
window Sign in {
  input Email : ann@example.com
  password Password : 123456
  select Role : Staff
  check Remember me : on
  row {
    button Cancel
    button Sign in #dbeafe
    link Forgot the password
  }
}
```

## Menus, tabs, tables and trees

Separate the entries of `menu` and `tabs` with `|`; the one that is open follows the colon. Lines between `|` are a table. `tree` holds an indented list, and `group` and `column` arrange the rest.

```pluvaelia
wireframe
window Project {
  menu File | Edit | Help : Edit
  tabs Files | Settings
  row {
    group Folders {
      tree {
        Project
          Documents
          Pictures
      }
    }
    column {
      search Find a file
      | Name | Size |
      | contract.pdf | 1.2 MB |
      | logo.png | 80 KB |
      progress Space used : 40%
    }
  }
}
```
