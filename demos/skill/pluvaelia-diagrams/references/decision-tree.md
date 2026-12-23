# Decision tree (`decisionTree`)

A decision tree compares choices whose results depend on chance, and marks the best one.

## Choices and chances

The first line is the question, and the lines below are the choices. A percentage in brackets makes a line a chance. The number after the colon is what it brings or costs. The tree works out the value of each choice and marks the best one.

```pluvaelia
decisionTree
unit k
Where to open?
  City center : -300
    Many guests (60%) : 900
    Few guests (40%) : 200
  Suburb : -100
    Many guests (50%) : 400
    Few guests (50%) : 150
  Wait : 0
```

## Without numbers

Leave out the numbers to draw questions and answers.

```pluvaelia
decisionTree
The app does not open
  Other apps work
    Update the app
    Install it again
  No app works
    Restart the phone
```
