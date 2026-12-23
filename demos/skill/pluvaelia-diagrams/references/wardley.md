# Wardley map (`wardley`)

A Wardley map shows what a customer needs, what that depends on, and how mature each part is.

## Parts on the map

`anchor` is who needs it and `component` is a part. The two numbers go from 0 to 1: first how mature the part is, then how close it is to the user. `-->` says what a part needs.

```pluvaelia
wardley
title Tea shop
anchor guest as Guest : (0.63, 0.95)
component cup as Cup of tea : (0.61, 0.79)
component water as Hot water : (0.80, 0.52)
component kettle as Kettle : (0.35, 0.43)
component power as Power : (0.70, 0.10)
guest --> cup
cup --> water
water --> kettle
kettle --> power
```

## Changes, stages and notes

`to 0.62` shows where a part moves, and `inertia` that something holds it back. `[buy]` is a remark. `stages` renames the four stages, and `note (x, y) : words` stands anywhere.

```pluvaelia
wardley
stages New, Known, Product, Everyday
anchor guest as Guest : (0.63, 0.95)
component cup as Cup of tea : (0.61, 0.75)
component kettle as Kettle [buy] : (0.35, 0.43) to 0.62 inertia
component power as Power : (0.85, 0.15) #fde68a
guest --> cup
cup --> kettle : needs
kettle --> power
note (0.05, 0.9) : Buy a finished kettle
```
