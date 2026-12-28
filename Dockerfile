# ---------- Dependências ----------
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ---------- Build ----------
FROM node:24-bookworm-slim AS builder
WORKDIR /app
# O endereço da API já está em next.config.mjs. API_URL é opcional: só para usar outro, e vale no build.
ARG API_URL=
ENV API_URL=$API_URL \
    NEXT_TELEMETRY_DISABLED=1 \
    TZ=America/Sao_Paulo \
    STANDALONE=sim
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- Execução ----------
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TZ=America/Sao_Paulo
RUN chown node:node /app
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/sw.js').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"

CMD ["node", "server.js"]
