# ArchiMate (`archimate`)

An ArchiMate diagram shows how the business, the applications and the technology of an organization depend on each other.

## Elements and relationships

An element is its layer, its kind, an id and a name. The layer decides the color. A relationship is a verb between two ids.

```pluvaelia
archimate
business actor guest as Customer
business service sell as Sales
business process order as Take an order
application component web as Web shop
technology node server as Server
sell serves guest
order realizes sell
web serves order
server serves web
```

## Groups and motivation

`group` with `{ }` frames elements. The motivation layer tells why something is built. `-->` with words draws any other link.

| Layer            | Kinds                                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `strategy`       | `resource` `capability` `course` `value`                                                                                      |
| `business`       | `actor` `role` `collaboration` `interface` `process` `function` `interaction` `event` `service` `object` `contract` `product` |
| `application`    | `component` `collaboration` `interface` `process` `function` `event` `service` `data`                                         |
| `technology`     | `node` `device` `software` `interface` `process` `function` `event` `service` `artifact` `network` `path`                     |
| `physical`       | `equipment` `facility` `material` `network`                                                                                   |
| `motivation`     | `stakeholder` `driver` `assessment` `goal` `outcome` `principle` `requirement` `constraint` `meaning` `value`                 |
| `implementation` | `work` `deliverable` `event` `plateau` `gap`                                                                                  |
| Verbs            | `composes` `aggregates` `assigned` `realizes` `serves` `accesses` `influences` `triggers` `flows` `specializes` `associates`  |

```pluvaelia
archimate
motivation goal grow as Sell more
group shop as Shop {
  application component web as Web shop
  application service api as Orders
  application data list as Order list
}
api influences grow
web realizes api
api accesses list
```
