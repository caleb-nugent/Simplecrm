# ── Stage 1: build the React client ──────────────────────────────────────────
FROM node:20-alpine AS client-builder
WORKDIR /app/client

COPY client/package*.json ./
RUN npm install

COPY client/ ./
RUN npm run build

# ── Stage 2: production server ────────────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY server/ ./server/

# Copy built React app so Express can serve it
COPY --from=client-builder /app/client/dist ./client/dist

ENV NODE_ENV=production

EXPOSE 8080

CMD ["node", "server/index.js"]
