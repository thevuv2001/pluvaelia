# Deployment (`deployment`)

A UML deployment diagram shows which software artifact runs on which machine or environment.

## Nodes, environments and artifacts

`device` is a physical machine, `environment` is software that runs other software, and `node` is any place to run. All three are drawn as cubes and can be nested. An `artifact` is a file that gets deployed.

`--` between two nodes is a communication path, with the protocol after the colon.

```pluvaelia
deployment LR
device Phone as Customer phone {
  artifact App as shop.apk
}
device Server as Application server {
  environment JVM as Java 21 {
    artifact Api as orders.jar
  }
}
Phone -- Server : HTTPS
```

## The deploy relationship

When nesting would hide the picture, keep the artifact outside and connect it to its node with `: deploy`.

```pluvaelia
deployment LR
artifact Api as orders.jar
node Server as Application server #dbeafe
database Db as Order database
Api --> Server : deploy
Server -- Db : TCP/IP
note Server: Two instances behind a load balancer
```

## A complete environment

Nest nodes as deep as the environment requires. A stereotype between `<<` and `>>` tells which technology a node stands for.

| Kind          | Drawn as                                           |
| ------------- | -------------------------------------------------- |
| `node`        | Cube: a machine or a server                        |
| `device`      | Cube marked «device»                               |
| `environment` | Cube marked «executionEnvironment», such as Docker |
| `artifact`    | Sheet of paper: a file that is deployed            |
| `component`   | Component that runs there                          |
| `database`    | Drum                                               |

```pluvaelia
deployment LR
node Cloud as Cloud region {
  node Web as Web tier <<container>> {
    artifact Site as shop-web
  }
  node Service as Service tier <<container>> {
    artifact Orders as orders.jar
  }
  node Db as Database <<PostgreSQL>> {
    artifact Schema as orders.sql
  }
}
device Browser as Customer computer
Browser -- Web : HTTPS
Web -- Service : HTTP
Service -- Db : TCP/IP
```
