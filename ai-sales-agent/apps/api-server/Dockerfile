# ── Stage 1: Install production deps ──────────────────────────
FROM node:20-alpine AS deps
RUN npm install -g pnpm
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api-server/package.json ./apps/api-server/
COPY packages/shared-types/package.json ./packages/shared-types/
RUN pnpm install --frozen-lockfile --prod

# ── Stage 2: Build ────────────────────────────────────────────
FROM node:20-alpine AS builder
RUN npm install -g pnpm
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api-server ./apps/api-server
COPY packages/shared-types ./packages/shared-types
RUN pnpm install --frozen-lockfile
RUN pnpm --filter api-server build

# ── Stage 3: Production runner ────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

RUN npm install -g pnpm

# Copy compiled output and production node_modules
COPY --from=builder /app/apps/api-server/dist ./dist
COPY --from=deps    /app/node_modules ./node_modules
COPY --from=builder /app/apps/api-server/prisma ./prisma

ENV NODE_ENV=production
EXPOSE 4000

# Run migrations then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
