# Timing (`timing`)

A timing diagram shows how the states of several parts change along one time axis.

## States over time

Declare each part with its kind, id and name. `@100` moves to that time, and `Web is Waiting` changes a state from there on. States in `[ ]` fix their order from below to above.

| Kind                   | Drawn as                         |
| ---------------------- | -------------------------------- |
| `robust`               | A line that steps between states |
| `concise`              | A band with the names inside     |
| `binary`               | High and low: `En is high`       |
| `clock … every 50`     | A regular pulse                  |
| `analog … from 0 to 5` | A curve of numbers               |

```pluvaelia
timing
robust Web as Browser [Idle, Waiting, Done]
concise User
@0
Web is Idle
User is Idle
@100
Web is Waiting
User is Waiting
@300
Web is Done
User is Reading
```

## Messages, spans and highlights

`User --> Web : words` is an arrow at the current time, and `@+30` lets it arrive later. `Web @100 <-> @300 : words` measures a span. `highlight 100 to 300 : words` colors a stretch of time.

```pluvaelia
timing
title Opening a page
robust Web as Browser [Idle, Waiting, Done]
concise User
@0
Web is Idle
User is Idle
@100
User --> Web : open
Web is Waiting #fde68a
User is Waiting
@300
Web --> User @+30 : page
Web is Done
@330
User is Reading
Web @100 <-> @300 : 200 ms
highlight 100 to 300 : Loading #dbeafe
```

## Signals of electronics

Times are numbers, `@+50` counts from the last one, and `1:30:00` and dates work too. A state of `-` means that nothing is known. `Web is Idle : words` puts a note below. `times off` hides the axis.

```pluvaelia
timing
clock Clk as Clock every 50
binary En as Enable
concise Bus as Data
analog V as Voltage from 0 to 5
@0
En is low
Bus is -
V is 0
@100
En is high
Bus is 0x1F
V is 4
@+100
En is low
Bus is 0x20
V is 1
```
