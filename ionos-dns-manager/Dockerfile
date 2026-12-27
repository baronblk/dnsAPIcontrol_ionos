# Stage 1: Build frontend + compile server TypeScript
FROM node:22-alpine AS builder
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Install production dependencies only (native addons compiled for target)
FROM node:22-alpine AS prod-deps
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 3: Minimal production image
FROM node:22-alpine

# su-exec: lightweight helper to drop from root → app user in the entrypoint.
# Create a non-root user that the app process will run as after the entrypoint.
# npm/npx/corepack are not needed at runtime and bundle their own vulnerable deps.
RUN apk upgrade --no-cache \
 && apk add --no-cache su-exec \
 && addgroup -g 1001 -S app \
 && adduser -u 1001 -S app -G app \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
          /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server
COPY package.json ./

# Entrypoint fixes /data ownership at runtime (handles pre-existing root-owned volumes),
# then drops to the unprivileged app user via su-exec before starting the server.
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh && mkdir -p /data

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "dist-server/index.js"]
