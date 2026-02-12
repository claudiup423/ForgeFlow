FROM node:18-alpine AS base

FROM base AS deps
WORKDIR /app
# Copy root workspace config + lockfile
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/
COPY packages/schemas/package.json ./packages/schemas/
RUN npm ci --workspace=apps/web --workspace=packages/schemas

FROM base AS dev
WORKDIR /app
# npm workspaces hoists all deps to root node_modules
COPY --from=deps /app/node_modules ./node_modules
COPY packages/schemas ./packages/schemas
COPY apps/web ./apps/web
COPY package.json tsconfig.base.json ./
WORKDIR /app/apps/web
EXPOSE 3000
CMD ["npx", "next", "dev"]
