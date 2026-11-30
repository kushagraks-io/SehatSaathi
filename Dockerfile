# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/db ./db
COPY --from=build /app/scripts ./scripts
EXPOSE 3000

# The database may still be starting. Wait for it, create the tables, load the
# demo data (idempotent), then serve. Without DATABASE_URL this would point at
# localhost and fail; docker compose always provides one.
CMD ["sh", "-c", "i=0; until node scripts/db-setup.mjs; do i=$((i+1)); if [ \"$i\" -ge 30 ]; then echo 'database unreachable'; exit 1; fi; sleep 2; done; node scripts/db-seed.mjs && ./node_modules/.bin/next start -H 0.0.0.0 -p \"$PORT\""]
