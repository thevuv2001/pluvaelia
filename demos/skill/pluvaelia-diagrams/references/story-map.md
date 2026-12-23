# User story map (`storyMap`)

A story map puts the stories of a product below the steps of its users, release by release.

## Activities, steps and stories

The first level is an activity, the second a step and the third a story. `[First]` puts a story into a release, and `releases` sets their order.

```pluvaelia
storyMap
title App for ordering tea
releases First, Next
Find a drink
  See the menu
    List of drinks [First]
    Pictures [First]
    Filter by price [Next]
  Search
    By name [Next]
Order
  Cart
    Add a drink [First]
  Pay
    By QR code [Next] #fde68a
```
