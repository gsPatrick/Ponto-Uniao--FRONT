# ---------- Dependências ----------
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ---------- Build ----------
FROM node:24-bookworm-slim AS builder
WORKDIR /app
# O Next grava estes dois valores no build: mudou algum, publique de novo.
ARG API_URL=https://eternizagestao-ponto-uniao-api.0yjn0n.easypanel.host
ARG NEXT_PUBLIC_API=sim
ENV API_URL=$API_URL \
    NEXT_PUBLIC_API=$NEXT_PUBLIC_API \
    NEXT_TELEMETRY_DISABLED=1 \
    TZ=America/Sao_Paulo \
    STANDALONE=sim
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN test "$NEXT_PUBLIC_API" != "sim" || test -n "$API_URL" || { echo "Falta API_URL: o endereço interno da API, por exemplo http://ponto-uniao_api:3333"; exit 1; }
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
