# Requirement (`requirement`)

A requirement diagram links requirements to each other and to the parts of the system that satisfy them.

## Requirements and elements

`requirement` is what the system must do, and `element` is something that exists, such as a module or a test. Between the braces stand `id`, `text`, `risk`, `verify` and, for an element, `type`.

```pluvaelia
requirement
requirement speed as Orders within 2 seconds {
  id: 1.2
  text: "The page answers quickly"
  risk: high
  verify: test
}
element load as Load test {
  type: test
}
load --> speed : verifies
```

## Kinds and links

The kind of requirement stands in front of its id, and the word after the colon says how two of them relate. A color goes behind the name.

| Word                                                                              | Meaning                  |
| --------------------------------------------------------------------------------- | ------------------------ |
| `requirement`, `functional`, `interface`, `performance`, `physical`, `constraint` | Kinds of requirement     |
| `contains`                                                                        | Is made of               |
| `satisfies`                                                                       | Fulfills the requirement |
| `verifies`                                                                        | Checks the requirement   |
| `refines`, `derives`, `traces`, `copies`                                          | Other links of SysML     |

```pluvaelia
requirement
requirement shop as Sell online {
  id: 1
}
functional pay as Pay by card #dbeafe {
  id: 1.1
}
performance speed as Answer in 2 seconds {
  id: 1.2
}
element api as Order service {
  type: service
}
shop --> pay : contains
shop --> speed : contains
api --> pay : satisfies
api --> speed : satisfies
```
