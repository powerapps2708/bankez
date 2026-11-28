# WonderRank API — free hosts (Render) + Neon Postgres
FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Copy full monorepo first so workspace prepare scripts can find tsconfig/src.
COPY package.json package-lock.json ./
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared-schemas/package.json packages/shared-schemas/
COPY packages/shared-types/package.json packages/shared-types/
COPY services/api/package.json services/api/
COPY . .

RUN npm ci --ignore-scripts \
  && npm run build --workspace=@wonderrank/shared-types \
  && npm run build --workspace=@wonderrank/shared-schemas \
  && npm run db:generate --workspace=@wonderrank/api \
  && npm run build --workspace=@wonderrank/api

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Schema sync on boot. Full question seed is heavy for free RAM — set SEED_ON_BOOT=1 once.
CMD ["sh", "-c", "npm run db:push --workspace=@wonderrank/api && if [ \"$SEED_ON_BOOT\" = \"1\" ]; then npm run db:seed --workspace=@wonderrank/api || true; fi; npm run start --workspace=@wonderrank/api"]
