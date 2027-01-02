FROM node:26-alpine AS build
WORKDIR /app
RUN npm install --global pnpm@12.10.1
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/client/package.json packages/client/
COPY packages/contract/package.json packages/contract/
COPY packages/database/package.json packages/database/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @tracker/web build
RUN rm -rf node_modules apps/*/node_modules packages/*/node_modules \
  && pnpm install --frozen-lockfile --prod --filter "@tracker/server..."

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 WEB_FOLDER=/app/apps/web/dist
COPY --from=build --chown=node:node /app/node_modules node_modules
COPY --from=build --chown=node:node /app/packages packages
COPY --from=build --chown=node:node /app/apps/server apps/server
COPY --from=build --chown=node:node /app/apps/web/dist apps/web/dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "apps/server/src/main.ts"]
