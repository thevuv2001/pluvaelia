# Component (`component`)

A UML component diagram shows the replaceable parts of a system and the interfaces they provide and require.

## Components and interfaces

`component` draws a component and `interface` an interface. `API provides Orders` ends in a full circle, the ball. `Web requires Orders` ends in a half circle, the socket that fits around it.

```pluvaelia
component LR
component Web as Web app
component API as Order service
interface Orders as Order API
API provides Orders
Web requires Orders
```

## Dependencies and connectors

`uses` draws a dependency with «use». `-->` is a call, `-.->` any other dependency and `--` a plain connector. Words after the colon stand on the line. `database` is a component that keeps data.

```pluvaelia
component LR
component API as Order service
component Pay as Payment service <<external>>
database Db as Order database
API uses Pay
API --> Db : JDBC
```

## Nested components, notes and colors

Open an element with `{` to place others inside it. `note Name: words` adds a note, and a color goes behind the name.

| Kind                 | Drawn as                                             |
| -------------------- | ---------------------------------------------------- |
| `component`          | Box with the sign of a component; with `{ }` a frame |
| `interface`          | Circle, for `provides` and `requires`                |
| `database`           | Drum                                                 |
| `package` with `{ }` | Folder around components                             |

```pluvaelia
component
package Shop as Online shop {
  component Web as Web app
  component API as Order service #dbeafe {
    component Cart
    component Pricing
  }
}
component Pay as Payment service
Web uses API
Cart --> Pricing
API uses Pay
note Pay: Owned by another team
```
