# Network (`network`)

A network diagram shows networks as bars, with the machines connected to them.

## Networks and machines

`network` with `{ }` is one network, with its address in `[ ]`. The same machine can stand in several networks; it is drawn once and joined to each, with the address it has there.

```pluvaelia
network
title Office
network office as Office [192.168.0.0/24] {
  web1 as Web 1 [192.168.0.11]
  web2 as Web 2 [192.168.0.12]
}
network data as Data [10.0.0.0/24] {
  web1 [10.0.0.11]
  web2 [10.0.0.12]
  database db as Orders [10.0.0.20]
}
```

## Kinds, groups and links

A kind in front of the id gives the machine a shape, and the table below has them all. A machine without a kind is a plain box. `group` frames machines that do the same job, `a -- b` joins two machines directly, and a color goes at the end.

| Kind                | Machine                           |
| ------------------- | --------------------------------- |
| `machine`           | Any machine. The usual box        |
| `server`            | Server                            |
| `database`          | Database                          |
| `disk`              | Storage                           |
| `router`            | Router                            |
| `firewall`          | Firewall                          |
| `internet`, `cloud` | What lies outside                 |
| `person`, `phone`   | Someone, or a phone in their hand |

```pluvaelia
network
internet net as Internet
net -- router
network office as Office [192.168.0.0/24] #dbeafe {
  router router as Router [192.168.0.1]
  person staff as Staff
  group web as Web servers {
    web1 as Web 1 [192.168.0.11]
    web2 as Web 2 [192.168.0.12] #fde68a
  }
}
```
