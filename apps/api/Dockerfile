# Imagem de produção da API (VPS). Construir a partir da raiz do monorepo:
#   docker build -f apps/api/Dockerfile -t rainbound-api .
# As variáveis (DATABASE_URL, BETTER_AUTH_SECRET, R2_*, ...) vêm do ambiente
# do contêiner, nunca da imagem.
# Espelho oficial no ECR Public (a mesma imagem do Docker Hub, sem o limite de downloads).
FROM public.ecr.aws/docker/library/node:24-alpine

# Necessário para o Prisma no Alpine
RUN apk add --no-cache libc6-compat openssl

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages/db/package.json packages/db/
COPY packages/core/package.json packages/core/
COPY packages/contracts/package.json packages/contracts/
RUN npm ci --workspace @rainbound/api --workspace @rainbound/db --workspace @rainbound/core --workspace @rainbound/contracts

COPY tsconfig.base.json ./
COPY packages packages
COPY apps/api apps/api

# O prisma.config.ts exige DIRECT_URL; o generate não conecta no banco.
RUN DIRECT_URL=postgresql://build:build@localhost:5432/build npm run generate -w @rainbound/db

ENV NODE_ENV=production
ENV PORT=4000
USER node
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://localhost:4000/health || exit 1

WORKDIR /app/apps/api
CMD ["node", "--import", "tsx", "src/index.ts"]
