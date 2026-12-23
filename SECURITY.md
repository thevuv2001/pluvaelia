# Security

## Report a hole

Please do not open a public issue. On the page of this repository, open **Security** and choose
**Report a vulnerability**. Only the maintainers see the report.

Say which part it is (the engine, Studio or the image API), what an attacker could do, and the
smallest diagram code or request that shows it.

## Which versions

Fixes go into the newest version only.

## What counts

- Diagram code that runs a script, in Studio or in an SVG file that Pluvaelia made.
- A request that lets the image API read files, reach a network address, or run code.
- A way around the limits on size, time or waiting requests that stops the image API.

A server without `PLUVAELIA_API_KEYS` lets anyone draw pictures. That is how it is meant to work.
