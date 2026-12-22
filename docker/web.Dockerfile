# Web: the Vite build served by Caddy, which also proxies /api and /health to the api service.
FROM node:24-alpine AS build
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/web/dist /srv
COPY docker/Caddyfile /etc/caddy/Caddyfile
