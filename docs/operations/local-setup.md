---
title: Operaciones — Configuración Local de Desarrollo
owner: platform-team
sources:
  - infrastructure/docker/docker-compose.yml
  - infrastructure/docker/docker-compose.prod.yml
  - apps/frontend/package.json
  - package.json
  - pnpm-workspace.yaml
  - turbo.json
verified: 48099f5
status: current
---

# Configuración Local de Desarrollo

## Prerrequisitos

| Herramienta | Versión Mínima | Instalación |
|-------------|----------------|-------------|
| **Node.js** | 20.0.0 | `nvm install 20` / `fnm install 20` |
| **pnpm** | 9.0.0 | `corepack enable && corepack prepare pnpm@latest --activate` |
| **Go** | 1.22+ | `go install golang.org/dl/go1.22@latest && go1.22 download` |
| **Docker** | 24.0+ | Docker Desktop / Docker Engine + Compose plugin |
| **Docker Compose** | 2.20+ | Incluido en Docker Desktop / `docker compose` plugin |
| **PostgreSQL Client** | 16+ | `psql` para debugging |
| **Redis CLI** | 7+ | `redis-cli` para debugging |
| **NATS CLI** | 0.1.0+ | `nats` para debugging streams |
| **kubectl** | 1.28+ | Para Kind/local K8s |
| **kind** | 0.22+ | Cluster K8s local |
| **Helm** | 3.12+ | Para charts locales |
| **Tilt** | 0.33+ | (Opcional) Live reload K8s local |
| **Direnv** | 2.32+ | (Recomendado) Auto-load .envrc |

## Inicio Rápido (5 minutos)

```bash
# 1. Clonar repositorio
git clone https://github.com/ipproyectosysoluciones/rutapulso.git
cd rutapulso

# 2. Instalar dependencias
pnpm install

# 3. Copiar plantilla de entorno
cp .env.example .env.local
# Editar .env.local con tu configuración (ver variables abajo)

# 4. Iniciar infraestructura local
docker compose up -d

# 5. Verificar servicios saludables
docker compose ps
# Todos deben mostrar "healthy" o "running"

# 6. Ejecutar migraciones de base de datos
pnpm db:migrate

# 7. Seed de datos de desarrollo
pnpm db:seed

# 8. Iniciar todos los servidores de desarrollo
pnpm dev
```

## Variables de Entorno (`.env.local`)

```bash
# ============================================
# APP CONFIG
# ============================================
APP_ENV=local
APP_LOG_LEVEL=debug
APP_LOG_FORMAT=console
APP_TENANT_MODE=single          # single tenant para desarrollo local
APP_DEFAULT_TENANT=dev-tenant   # tenant por defecto

# ============================================
# DATABASE (PostgreSQL + TimescaleDB)
# ============================================
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=rutapulso
DATABASE_USER=rutapulso
DATABASE_PASSWORD=rutapulso_dev
DATABASE_SSL_MODE=disable
DATABASE_MAX_CONNS=20
DATABASE_MIN_CONNS=5

# TimescaleDB (misma instancia, schema timeseries)
TIMESCALE_HOST=localhost
TIMESCALE_PORT=5432
TIMESCALE_NAME=rutapulso
TIMESCALE_USER=rutapulso
TIMESCALE_PASSWORD=rutapulso_dev

# ============================================
# REDIS
# ============================================
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev
REDIS_DB=0
REDIS_TLS=false

# ============================================
# NATS JetStream
# ============================================
NATS_SERVERS=nats://localhost:4222
NATS_JETSTREAM_DOMAIN=rutapulso-local
NATS_USER=nats
NATS_PASSWORD=nats_dev

# ============================================
# KEYCLOAK
# ============================================
KEYCLOAK_HOST=localhost
KEYCLOAK_PORT=8080
KEYCLOAK_ADMIN_USER=admin
KEYCLOAK_ADMIN_PASSWORD=admin
KEYCLOAK_REALM=rutapulso
KEYCLOAK_CLIENT_ID=rutapulso-frontend
KEYCLOAK_CLIENT_SECRET=  # Público, no requerido para PKCE

# OIDC Config (Frontend)
OIDC_ISSUER=http://localhost:8080/realms/rutapulso
OIDC_CLIENT_ID=rutapulso-frontend
OIDC_REDIRECT_URI=http://localhost:4200/auth/callback
OIDC_SCOPES=openid profile email offline_access

# ============================================
# VAULT (Dev mode)
# ============================================
VAULT_ADDR=http://localhost:8200
VAULT_TOKEN=root-dev-token
VAULT_NAMESPACE=

# ============================================
# MINIO / S3 (Local)
# ============================================
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=rutapulso-local
S3_REGION=us-east-1
S3_USE_SSL=false

# ============================================
# FRONTEND (Angular)
# ============================================
FRONTEND_PORT=4200
FRONTEND_API_URL=http://localhost:8080
FRONTEND_WS_URL=ws://localhost:8080

# ============================================
# BACKEND GO
# ============================================
GO_API_PORT=8080
GO_GRPC_PORT=9090

# ============================================
# COMMS PROVIDERS (Mock/Dev)
# ============================================
WHATSAPP_BAILEYS_ENABLED=true
WHATSAPP_META_ENABLED=false
TELEGRAM_BOT_TOKEN=dev_token
EMAIL_PROVIDER=mock
PUSH_VAPID_PUBLIC_KEY=dev_key
PUSH_VAPID_PRIVATE_KEY=dev_key

# ============================================
# OBSERVABILITY (Local)
# ============================================
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
OTEL_SERVICE_NAME=rutapulso-local
GRAFANA_PORT=3001
PROMETHEUS_PORT=9090
LOKI_PORT=3100
TEMPO_PORT=3200
```

## Infraestructura Local (Docker Compose)

### Servicios Incluidos

| Servicio | Puerto | Health Check | Datos Persistidos |
|----------|--------|--------------|-------------------|
| **PostgreSQL 16 + TimescaleDB** | 5432 | `pg_isready` | `./data/postgres` |
| **Redis 7** | 6379 | `redis-cli ping` | `./data/redis` |
| **NATS JetStream** | 4222, 8222 | `/healthz` | `./data/nats` |
| **Keycloak** | 8080 | `/health/ready` | `./data/keycloak` |
| **HashiCorp Vault** | 8200 | `/v1/sys/health` | `./data/vault` |
| **MinIO (S3)** | 9000 (API), 9001 (Console) | `/minio/health/live` | `./data/minio` |
| **Grafana** | 3001 | `/api/health` | `./data/grafana` |
| **Prometheus** | 9090 | `/-/healthy` | `./data/prometheus` |
| **Loki** | 3100 | `/ready` | `./data/loki` |
| **Tempo** | 3200 | `/ready` | `./data/tempo` |
| **Otel Collector** | 4317 (OTLP), 8888 (Prometheus) | `/health` | - |
| **Mailhog** | 8025 (SMTP), 8025 (UI) | - | - |
| **n8n** | 5678 | `/healthz` | `./data/n8n` |

### Docker Compose Override (Opcional)

Crear `docker-compose.override.yml` para personalizar:

```yaml
services:
  postgres:
    environment:
      POSTGRES_MAX_CONNECTIONS: 200
    deploy:
      resources:
        limits:
          memory: 2G
  
  keycloak:
    environment:
      KEYCLOAK_LOGLEVEL: DEBUG
  
  vault:
    cap_add:
      - IPC_LOCK
    environment:
      VAULT_DEV_ROOT_TOKEN_ID: root-dev-token
      VAULT_DEV_LISTEN_ADDRESS: 0.0.0.0:8200
```

## Comandos de Desarrollo

### Monorepo (pnpm + Turborepo)

```bash
# Instalar dependencias (respeta lockfile)
pnpm install

# Instalar con cache limpio
pnpm install --frozen-lockfile

# Build todo el monorepo
pnpm build

# Build solo paquetes afectados (desde último commit)
pnpm build --filter=...[origin/main]

# Lint todo
pnpm lint

# Lint + fix
pnpm lint:fix

# Typecheck todo
pnpm typecheck

# Format (Prettier)
pnpm format

# Format check (CI)
pnpm format:check

# Tests unitarios todo
pnpm test

# Tests con watch
pnpm test:watch

# Tests con coverage
pnpm test:coverage

# Limpiar cache Turborepo
pnpm turbo run clean
```

### Frontend (Angular)

```bash
cd apps/frontend

# Dev server (con HMR)
pnpm start

# Build producción
pnpm build

# Build + analyze bundle
pnpm build --stats-json && npx webpack-bundle-analyzer dist/stats.json

# Unit tests (Vitest)
pnpm test

# E2E tests (Playwright)
pnpm test:e2e

# E2E tests headed (ver navegador)
pnpm test:e2e:headed

# Lint
pnpm lint

# Typecheck
pnpm typecheck
```

### Backend Go

```bash
cd apps/backend-go

# Descargar dependencias
go mod download

# Build todo el workspace
go build ./...

# Run específico servicio
go run ./cmd/api-gateway
go run ./cmd/fleet-service
go run ./cmd/maintenance-service
go run ./cmd/telemetry-service
go run ./cmd/worker

# Tests
go test -race -coverprofile=coverage.out -covermode=atomic ./...

# Tests con verbose
go test -v ./internal/fleet/...

# Generate mocks (si usas mockery)
go generate ./...

# SQLC generate (después de cambiar queries)
sqlc generate

# Migrations (golang-migrate)
migrate -path ./internal/fleet/infrastructure/migrations -database "$DATABASE_URL" up
migrate -path ./internal/fleet/infrastructure/migrations -database "$DATABASE_URL" down 1
```

### Base de Datos

```bash
# Migraciones (todos los servicios)
pnpm db:migrate

# Migración específica servicio
pnpm --filter=@rutapulso/fleet db:migrate

# Seed desarrollo
pnpm db:seed

# Reset BD (CUIDADO: borra datos)
pnpm db:reset

# Backup local
pg_dump -h localhost -U rutapulso rutapulso > backup_$(date +%Y%m%d).sql

# Restore local
psql -h localhost -U rutapulso rutapulso < backup_20241214.sql
```

### Keycloak (Configuración Local)

```bash
# 1. Acceder a Admin Console: http://localhost:8080/admin
#    User: admin / Pass: admin

# 2. Importar realm (si existe export)
#    Admin Console → Create Realm → Select file → realm-export.json

# 3. O crear manualmente:
#    - Realm: rutapulso
#    - Client: rutapulso-frontend (public, PKCE, redirect http://localhost:4200/auth/callback)
#    - Client: rutapulso-api-gateway (bearer-only, service account enabled)
#    - Roles: super-admin, tenant-admin, fleet-manager, operations, driver, mechanic, accountant, workshop, viewer
#    - Groups: por tenant (opcional)
#    - Required Actions: UPDATE_PASSWORD, CONFIGURE_TOTP, CONFIGURE_WEBAUTHN

# 4. Usuarios de prueba:
#    - admin@rutapulso.local / Admin123! (super-admin)
#    - demo@tenant.local / Demo123! (tenant-admin)
#    - driver@tenant.local / Driver123! (driver)
```

### Vault (Dev Mode)

```bash
# 1. Acceder UI: http://localhost:8200 (token: root-dev-token)

# 2. Habilitar engines:
vault secrets enable -path=secret kv-v2
vault secrets enable -path=database database
vault secrets enable -path=pki pki
vault secrets enable -path=transit transit

# 3. Configurar Transit para field encryption
vault write -f transit/keys/tenant-dev-pii type=aes256-gcm96

# 4. Configurar Database dynamic credentials
vault write database/config/rutapulso \
    plugin_name=postgresql-database-plugin \
    connection_url="postgresql://{{username}}:{{password}}@host.docker.internal:5432/rutapulso?sslmode=disable" \
    allowed_roles="fleet-service,maintenance-service,telemetry-service" \
    username="rutapulso" \
    password="rutapulso_dev"

vault write database/roles/fleet-service \
    db_name=rutapulso \
    creation_statements="CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}'; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA tenant_dev TO \"{{name}}\";" \
    default_ttl="1h" \
    max_ttl="24h"
```

## Troubleshooting Común

### Puerto ya en uso
```bash
# Ver qué usa el puerto
lsof -i :4200  # Frontend
lsof -i :8080  # Keycloak / Go API

# Matar proceso
kill -9 <PID>

# O cambiar puerto en .env.local
```

### Base de datos no conecta
```bash
# Ver logs
docker compose logs postgres

# Verificar health
docker compose exec postgres pg_isready -U rutapulso

# Resetear BD
docker compose down -v
docker compose up -d
pnpm db:migrate
pnpm db:seed
```

### Keycloak no inicia
```bash
# Ver logs
docker compose logs keycloak

# Aumentar memoria (docker-compose.override.yml)
services:
  keycloak:
    deploy:
      resources:
        limits:
          memory: 2G
```

### Tests fallan por BD sucia
```bash
# Reset completo
docker compose down -v
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm test
```

### Frontend no conecta a API
```bash
# Verificar .env.local
# FRONTEND_API_URL=http://localhost:8080
# Verificar CORS en Go API
```

## Accesos Útiles (Local)

| Servicio | URL | Credenciales |
|----------|-----|--------------|
| **Frontend (Angular)** | http://localhost:4200 | - |
| **API Gateway (Go)** | http://localhost:8080/health | - |
| **Keycloak Admin** | http://localhost:8080/admin | admin / admin |
| **Keycloak Realm** | http://localhost:8080/realms/rutapulso | - |
| **Grafana** | http://localhost:3001 | admin / admin |
| **Prometheus** | http://localhost:9090 | - |
| **Loki** | http://localhost:3100 | - |
| **Tempo** | http://localhost:3200 | - |
| **MinIO Console** | http://localhost:9001 | minioadmin / minioadmin |
| **Mailhog** | http://localhost:8025 | - |
| **n8n** | http://localhost:5678 | admin / admin (setup first) |
| **Vault UI** | http://localhost:8200 | root-dev-token |

## Desarrollo con Kind (K8s Local)

```bash
# 1. Crear cluster
kind create cluster --name rutapulso-dev

# 2. Cargar imágenes locales
kind load docker-image ghcr.io/rutapulso/fleet-service:dev --name rutapulso-dev
# ... repetir para cada imagen

# 3. Instalar ArgoCD
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# 4. Port-forward para acceso
kubectl port-forward -n argocd svc/argocd-server 8080:443
# ArgoCD UI: https://localhost:8080 (admin / <password from secret>)
```

## Decisiones Relacionadas

- [ADR-0010](../adr/0010-pnpm-turborepo.md): pnpm + Turborepo
- [Architecture - Deployment](../architecture/deployment.md)
- [Architecture - C4 Containers](../architecture/c4-containers.md)