# ==========================================================
# Stage 1 — Dépendances et génération du client Prisma
# ==========================================================
FROM node:22-alpine AS builder

WORKDIR /app

RUN apk add --no-cache openssl

COPY package.json package-lock.json* ./
COPY prisma ./prisma

RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
  && npm install --no-save prisma@6.19.3 \
  && npx --no-install prisma generate

# ==========================================================
# Stage 2 — Image de production légère et non-root
# ==========================================================
FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    PORT=5000

RUN apk add --no-cache openssl \
  && addgroup -g 1001 -S smarttask \
  && adduser -u 1001 -S smarttask -G smarttask

COPY --from=builder --chown=smarttask:smarttask /app/node_modules ./node_modules
COPY --chown=smarttask:smarttask package.json ./
COPY --chown=smarttask:smarttask prisma ./prisma
COPY --chown=smarttask:smarttask src ./src

USER smarttask

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:5000/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
