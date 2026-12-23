# Fault tree (`faultTree`)

A fault tree shows which causes together lead to a failure, and works out how likely it is.

## Gates

The first line is the failure, and the indented lines are its causes. `[or]` means that one cause is enough, `[and]` that all have to happen, and `[2/3]` that two of three are enough.

```pluvaelia
faultTree
The server room has no power [and]
  Mains failure
  Backup fails [or]
    Generator does not start
    Both batteries are empty
```

## Probabilities

Write how likely a cause is after the colon, as `0.02` or `2%`. The tree works out the rest.

```pluvaelia
faultTree
title Power of the server room
The server room has no power [and]
  Mains failure : 2%
  Backup fails [or]
    Generator does not start [or]
      No fuel : 1%
      Starter battery is dead : 3% #fecaca
    Batteries fail [2/3]
      Battery 1 : 5%
      Battery 2 : 5%
      Battery 3 : 5%
```
