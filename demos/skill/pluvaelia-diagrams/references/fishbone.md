# Fishbone (`fishbone`)

A fishbone diagram groups the possible causes of one problem.

## A problem and its causes

The first line is the problem. The next level names the kinds of causes, and the levels below are the causes themselves. A color goes at the end of a line.

```pluvaelia
fishbone
title Why orders are late
Late delivery
  People
    Too few drivers
    No training
  Process
    Slow approval #fecaca
  Vehicles
    Often broken
      No maintenance
    Too few
  Weather
    Heavy rain
```
