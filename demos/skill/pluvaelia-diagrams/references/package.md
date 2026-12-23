# Package (`package`)

A UML package diagram shows how a model or a code base is divided and which parts depend on which.

## Packages and dependencies

`package Id as Name` draws a package. `A -.-> B` means that A depends on B: a change in B may require a change in A.

```pluvaelia
package
package Web as User interface
package Core as Business rules
package Data as Data access
Web -.-> Core
Core -.-> Data
```

## Import, access and merge

The words `import`, `access` and `merge` after the colon say what kind of dependency it is.

| Word     | Meaning                                                       |
| -------- | ------------------------------------------------------------- |
| `import` | Public import: the names are visible to others as well        |
| `access` | Private import: the names are visible only inside the package |
| `merge`  | The contents of the target are merged into the source         |

```pluvaelia
package LR
package Web as User interface
package Core as Business rules
package Util as Utilities
Web --> Core : import
Core --> Util : access
```

## Nested packages and classes

Open a package with `{` to place other packages or classes inside it.

```pluvaelia
package
package Shop as Online shop {
  package Sales {
    class Order
    class Customer
  }
  package Catalog #dbeafe {
    class Product
  }
}
Sales --> Catalog : import
note Catalog: No dependency on a framework
```
