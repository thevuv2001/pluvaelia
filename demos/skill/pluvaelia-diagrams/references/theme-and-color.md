# Themes and colors

## `!theme`

One line at the very top of the code sets the colors of the whole diagram:

```pluvaelia
!theme cerulean
activity LR
start
: Receive the order
: Deliver
stop
```

| Theme                 | Look                                                       |
| --------------------- | ---------------------------------------------------------- |
| `plain`               | Black on white. The default when there is no `!theme` line |
| `cerulean`, `materia` | Blue on white                                              |
| `united`              | Orange on white                                            |
| `sandstone`           | Warm paper with serif text                                 |
| `sketchy`             | Black and white, hand drawn                                |
| `blueprint`           | Light lines on dark blue                                   |
| `superhero`           | Dark with orange                                           |
| `hacker`              | Green on black                                             |

No other name works.

Every type is readable in every theme. In `plain`, series, branches and layers differ only by shades of gray, so give `chart`, `gitGraph` and `archimate` a color theme when there are more than three.

`!theme` is the first line, above the name of the type. There is no `---` settings block.

## Coloring one element

The color stands at the end of the line, in every type. No `style`, `classDef` or `rect` lines.

| What                         | How                                    |
| ---------------------------- | -------------------------------------- |
| Any item                     | `class Order #fde68a`                  |
| An item that opens a brace   | `package Sales #fde68a {`              |
| A step with a name or a jump | `Shop: Pack #fde68a @pack`             |
| A branch of a mind map       | `Plan #fde68a`, also for what it holds |
| A cell of a table            | `\| Best #bbf7d0 \|`                   |
| `json`, `yaml`               | `highlight customer / name #fde68a`    |

```pluvaelia
class
class Order as Sales order #fde68a {
  +total: Money
}
class Customer
Customer --> Order : places
```

Good fills: amber `#fde68a`, green `#bbf7d0`, blue `#dbeafe`, red `#fecaca`, orange `#ffedd5`. The words on them stay readable by themselves.

Color a few elements that matter, not every one.
