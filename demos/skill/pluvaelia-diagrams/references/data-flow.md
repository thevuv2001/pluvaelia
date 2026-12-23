# Data flow (`dataflow`)

A data flow diagram shows where data comes from, what is done with it and where it is kept.

## Parties, processes and stores

`external` is someone outside the system, `process` does something with data and `store` keeps it. `a --> b : words` is a flow of data.

```pluvaelia
dataflow LR
external guest as Guest
process order as Take the order
process make as Make the drink
store orders as Orders
guest --> order : drink
order --> orders : new order
orders --> make : next order
make --> guest : cup
```

## Boundaries and numbers

`boundary` with `{ }` frames what belongs together. `autonumber` numbers the processes and the stores. `<-->` goes both ways, and a color goes at the end.

```pluvaelia
dataflow LR
title Tea shop
autonumber
external guest as Guest
external bank as Bank
boundary shop as Shop {
  process order as Take the order
  process pay as Take the payment
  store orders as Orders #fde68a
}
guest --> order : drink
order --> orders : new order
order --> pay : amount
pay <--> bank : transaction
```
