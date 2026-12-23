# Cynefin (`cynefin`)

Cynefin sorts situations by how clear the link between cause and effect is.

## Five domains

`clear`, `complicated`, `complex`, `chaotic` and `confusion` open a domain, and lines with `-` stand in it. `a --> b : words` shows how something moves between two. `as` renames a domain, and a color may follow.

```pluvaelia
cynefin
title Handling incidents
complex
- Find the root cause
complicated #dbeafe
- Study the speed
- Tune the queries
clear
- Restart the service
chaotic
- Call the person on duty
chaotic --> complex : It is stable
complex --> complicated : We understand it
```
