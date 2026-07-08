# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

# Copy root package files
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/

# Install dependencies
RUN npm ci

# Copy source
COPY server/ server/
COPY client/ client/
COPY .env.example .env

# Build client
RUN npm run build -w casa-client

# Build server
RUN npm run build -w casa-server

# Stage 2: Production
FROM node:20-alpine
WORKDIR /app

# Copy package files for production install
COPY package.json package-lock.json ./
COPY server/package.json server/

# Install production deps only
RUN npm ci --workspace=casa-server --omit=dev

# Copy built artifacts
COPY --from=builder /app/server/dist server/dist
COPY --from=builder /app/client/dist client/dist
COPY --from=builder /app/server/src/db/schema.sql server/dist/db/schema.sql

# Create data directory (BD SQLite + sessões)
RUN mkdir -p /data

# Environment
ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/data/casa.db
ENV TZ=Europe/Lisbon

EXPOSE 3000

CMD ["node", "server/dist/index.js"]
