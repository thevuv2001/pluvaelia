# Run Pluvaelia with Docker

`Dockerfile` builds two images from public base images:

| Target | What it holds                                                   | Port |
| ------ | --------------------------------------------------------------- | ---- |
| `web`  | Nginx with the site and Pluvaelia Studio, the files of `demos/` | 8080 |
| `api`  | The image API with Chromium and fonts                           | 8090 |

```sh
docker build -f deploy/Dockerfile --target web -t pluvaelia-studio .
docker build -f deploy/Dockerfile --target api -t pluvaelia-api .
```

Studio draws in the browser, so it also works without the API:

```sh
docker run --rm -p 8080:8080 pluvaelia-studio
```

Nginx passes `/api/` to `127.0.0.1:8090`. The two containers therefore have to share one network, as
in a Kubernetes pod or with `--network container:`:

```sh
docker run -d --rm --name pluvaelia -p 8080:8080 pluvaelia-studio
docker run -d --rm --name pluvaelia-api --network container:pluvaelia pluvaelia-api
```

Then open `http://localhost:8080`. `/healthz` answers `ok` as soon as Nginx runs.

The files of `demos/` are built beforehand and committed; the `web` image does not build them again.
After a change in `packages/pluvaelia-studio/`, run `pnpm build:studio` and commit the result.

`NODE_IMAGE` and `NGINX_IMAGE` are build arguments, for a registry of your own. The settings of the
API are in [its guide](../packages/pluvaelia-api/README.md#settings). Without `PLUVAELIA_API_KEYS`
anyone who reaches the server may draw pictures, and the API does not limit how often: set keys, or a
limit in front of it, before you open it to the internet.
