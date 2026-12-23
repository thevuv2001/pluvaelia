ARG NODE_IMAGE=node:24.21.0-alpine
ARG NGINX_IMAGE=nginxinc/nginx-unprivileged:stable-alpine

FROM ${NODE_IMAGE} AS build

WORKDIR /app
ENV NODE_OPTIONS="--max_old_space_size=8192"
ENV HUSKY=0
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile --ignore-scripts \
    && pnpm rebuild esbuild \
    && pnpm build:api \
    && test -s demos/index.html \
    && test -s demos/studio/studio.js \
    && mkdir -p /api/node_modules \
    && cp -r packages/pluvaelia-api/dist /api/dist \
    && cp -rL packages/pluvaelia-api/node_modules/playwright-core /api/node_modules/playwright-core

# The image API: docker build --target api
FROM ${NODE_IMAGE} AS api
# Diagrams bring their own fonts; these are for other scripts and emoji.
RUN apk add --no-cache chromium font-noto font-noto-cjk font-noto-emoji
WORKDIR /api
COPY --from=build /api/ ./
ENV NODE_ENV=production \
    PLUVAELIA_API_HOST=0.0.0.0 \
    PLUVAELIA_API_BROWSER=/usr/bin/chromium-browser \
    PLUVAELIA_API_BROWSER_SANDBOX=off
USER 1000
EXPOSE 8090
CMD ["node", "dist/server.mjs"]

# Pluvaelia Studio: docker build --target web
FROM ${NGINX_IMAGE} AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/demos/ /usr/share/nginx/html/
EXPOSE 8080
