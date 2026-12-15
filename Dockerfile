# The ShipSEO web checker API (web/server.ts). Runs on Google Cloud Run or any container host.
# Build: docker build -t shipseo-check .   Run: docker run -p 8080:8080 -e TURNSTILE_SECRET=... shipseo-check
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json tsconfig.web.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY src ./src
COPY web ./web
RUN npx tsc -p tsconfig.web.json && npm prune --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:26-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
USER node
EXPOSE 8080
CMD ["node", "build/web/server.js"]
