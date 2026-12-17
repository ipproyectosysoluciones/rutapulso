# RUTAPULSO — Fleet Management Platform

> **El latido de tu flota en tiempo real:** Mantenimiento predictivo, control total, cero sorpresas.

Plataforma integral SaaS/PWA para la gestión operativa de flotas de transporte de carga (pesada, liviana, NPRs, estacas) con mantenimiento preventivo/correctivo, telemetría en tiempo real, CRM de talleres/clientes, control de combustible, fletes, neumáticos, repuestos, pagos, automatizaciones y comunicaciones multicanal (WhatsApp, Telegram, Email).

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 20.0.0
- **pnpm** ≥ 9.0.0
- **Go** ≥ 1.22 (for backend services)
- **Docker** + **Docker Compose** (for local infrastructure)
- **PostgreSQL 16+** with TimescaleDB extension
- **Redis 7+**
- **NATS JetStream**
- **Keycloak** (for auth)

### Installation

```bash
# Clone repository
git clone <repository-url>
cd rutapulso

# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env.local
# Edit .env.local with your configuration

# Start local infrastructure (PostgreSQL, TimescaleDB, Redis, NATS, Keycloak, MinIO, Mailhog)
docker compose up -d

# Run database migrations
pnpm db:migrate

# Seed development data
pnpm db:seed

# Start all development servers
pnpm dev
```

### Access Points (Development)

| Service | URL | Credentials |
|---------|-----|-------------|
| Frontend (Angular) | http://localhost:4200 | - |
| API Gateway (Go) | http://localhost:8080 | - |
| API Gateway (TS) | http://localhost:3000 | - |
| Keycloak Admin | http://localhost:8080/admin | admin / admin |
| Grafana | http://localhost:3000 | admin / admin |
| MinIO Console | http://localhost:9001 | minioadmin / minioadmin |
| Mailhog | http://localhost:8025 | - |
| n8n | http://localhost:5678 | admin / admin |
| Prisma Studio | http://localhost:5555 | - |

## 📁 Project Structure

```
rutapulso/
├── .github/                    # GitHub Actions workflows
├── apps/
│   ├── frontend/               # Angular 18 + TanStack Router/Query + PWA
│   ├── backend-go/             # Go microservices (Clean Architecture + DDD)
│   ├── backend-ts/             # TypeScript services (BFF, Gateway, Comms)
│   └── mobile/                 # Capacitor iOS/Android wrapper
├── packages/
│   ├── ui/                     # Shared Angular component library
│   ├── design-tokens/          # Brand tokens (colors, spacing, typography)
│   ├── types/                  # Shared TypeScript types
│   ├── schemas/                # Zod schemas + OpenAPI specs
│   ├── testing/                # Test utilities, factories, fixtures
│   └── eslint-config/          # Shared ESLint configuration
├── infrastructure/
│   ├── terraform/              # IaC (AWS/GCP/Azure/Cloudflare)
│   ├── kubernetes/             # K8s manifests (ArgoCD)
│   ├── docker/                 # Dockerfiles, docker-compose.yml
│   └── helm/                   # Helm charts
├── design/
│   ├── brand/                  # Brand guidelines, logo usage
│   ├── ui/                     # Gentle Design artifacts
│   └── system.md               # Design system specification
├── odd/
│   └── tasks/                  # ODD feature documents
├── docs/
│   ├── PAPER.md                # Project Architecture & Planning Execution Reference
│   ├── PRD.md                  # Product Requirements Document
│   ├── ROADMAP.md              # Release roadmap
│   ├── BRAND_DESIGN.md         # Brand design specification
│   ├── ARCHITECTURE.md         # Detailed architecture decisions
│   ├── API_SPEC.md             # OpenAPI/AsyncAPI contracts
│   ├── DATABASE.md             # Schema, migrations, RLS policies
│   ├── SECURITY.md             # Threat model, data protection per country
│   ├── DEPLOYMENT.md           # Environments, secrets, runbooks
│   └── CONTRIBUTING.md         # Development guidelines
├── pnpm-workspace.yaml         # pnpm workspace config
├── turbo.json                  # Turborepo pipeline config
├── package.json                # Root package.json
├── tsconfig.base.json          # Base TypeScript config
└── .env.example                # Environment variables template
```

## 🛠 Tech Stack

### Frontend
- **Framework:** Angular 18+ (Standalone, Signals, Zoneless)
- **Routing:** TanStack Router (type-safe, file-based)
- **State:** TanStack Query v5 (server state) + Signals/Zustand (UI state)
- **Styling:** Tailwind CSS 4 + Angular Material (headless)
- **PWA:** @angular/service-worker + Workbox (offline-first)
- **Mobile:** Capacitor 6 (iOS/Android)
- **Testing:** Vitest (unit), Playwright (E2E)

### Backend (Go)
- **Architecture:** Clean Architecture + DDD
- **Database:** sqlc + pgx (type-safe SQL)
- **Messaging:** NATS JetStream
- **Observability:** OpenTelemetry (OTLP → Grafana Stack)
- **Config:** Viper + environment variables
- **Testing:** Table-driven, testcontainers

### Backend (TypeScript)
- **Framework:** Fastify + TypeBox (validation)
- **API Gateway:** Routing, Auth, Rate limiting, Aggregation
- **Communications:** WhatsApp (Baileys + Meta), Telegram, Email, Push, SMS
- **Webhooks:** Ingress with signature validation, idempotency

### Infrastructure
- **Database:** PostgreSQL 16 + TimescaleDB (multi-tenant schema-per-tenant)
- **Cache:** Redis 7 (Cluster mode)
- **Message Broker:** NATS JetStream (HA)
- **Auth:** Keycloak (OIDC, MFA, SSO)
- **Automation:** n8n self-hosted (K8s, Queue mode, Vault)
- **Object Storage:** MinIO (S3 compatible)
- **Observability:** Grafana Stack (Tempo, Mimir, Loki)
- **CI/CD:** GitHub Actions + ArgoCD (GitOps)
- **IaC:** Terraform/OpenTofu

## 🌍 Multi-Country Support

| Country | Currency | Data Residency | E-Invoicing |
|---------|----------|----------------|-------------|
| Colombia | COP / USD | AWS Bogotá | DIAN |
| Chile | CLP / USD | AWS Santiago | SII |
| México | MXN / USD | AWS Querétaro | SAT (CFDI 4.0) |
| Argentina | ARS / USD | AWS Buenos Aires | AFIP |

## 📋 Development Workflow

### Git Flow (Gentle AI / Gentle Shell)

```bash
# 1. Create issue first (GitHub Issues)
# 2. Create feature branch from dev
git checkout dev
git pull origin dev
git checkout -b feature/ISSUE-123-short-description

# 3. Develop with conventional commits
git commit -m "feat(fleet): add vehicle import validation"
git commit -m "fix(maintenance): correct odometer calculation"

# 4. Push and create PR (≤400 lines, chained PRs for larger work)
git push origin feature/ISSUE-123-short-description
# Create PR via GitHub targeting dev branch

# 5. CI must pass: lint + typecheck + test + build
# 6. Code review (1 approval minimum, 2 for high-risk)
# 7. Merge commit (no squash) to dev
# 8. Release to main via PR (dev → main)
```

### Commit Convention (Conventional Commits)

```
<type>(<scope>): <description>

[optional body]

[optional footer: Closes #123]
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`, `security`, `build`, `ci`

Scopes: `fleet`, `maintenance`, `telemetry`, `fuel`, `tires`, `inventory`, `crm`, `finance`, `comms`, `automation`, `auth`, `infra`, `ui`, `shared`

### ODD (Organic Driven Development)

All work follows ODD phases:
1. **Authorize** — Clarify intent, confirm authorization
2. **Explore** — Read existing code, understand boundaries
3. **Resolve Uncertainty** — Scoped research only for named uncertainties
4. **Classify** — Small vs Large (resume test)
5. **Track** — Large tasks → `odd/tasks/<feature>.md` + Engram + todo
6. **Implement** — Task by task, handoff by reference
7. **Close** — Verified outcome, failed/skipped/pending checks, next step

## 🧪 Testing

```bash
# Unit tests
pnpm test

# Unit tests with watch
pnpm test:watch

# E2E tests (Playwright)
pnpm test:e2e

# Type checking
pnpm typecheck

# Linting
pnpm lint
pnpm lint:fix

# Format check
pnpm format:check
pnpm format
```

## 🐳 Docker

```bash
# Build all images
pnpm docker:build

# Build specific app
cd apps/frontend && docker build -t rutapulso/frontend:dev .
cd apps/backend-go && docker build -t rutapulso/backend-go:dev .

# Run with docker-compose (production-like)
docker compose -f infrastructure/docker/docker-compose.prod.yml up -d
```

## ☸️ Kubernetes Deployment

```bash
# Deploy to dev cluster
kubectl apply -k infrastructure/kubernetes/overlays/dev

# Deploy to staging
kubectl apply -k infrastructure/kubernetes/overlays/staging

# Deploy to production (ArgoCD GitOps)
# Push to main branch → ArgoCD auto-sync (dev) / manual promote (staging→prod)
```

## 📚 Documentation

- [PAPER - Architecture & Planning](docs/PAPER.md)
- [PRD - Product Requirements](docs/PRD.md)
- [ROADMAP - Release Plan](docs/ROADMAP.md)
- [BRAND DESIGN - Visual Identity](docs/BRAND_DESIGN.md)
- [Architecture Decisions](docs/ARCHITECTURE.md)
- [API Specification](docs/API_SPEC.md)
- [Database Schema](docs/DATABASE.md)
- [Security & Compliance](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Contributing Guidelines](docs/CONTRIBUTING.md)

## 🔒 Security

- **Secrets:** HashiCorp Vault / AWS Secrets Manager (never in code)
- **Auth:** OAuth2/OIDC + JWT + MFA (TOTP, WebAuthn)
- **Multi-tenancy:** Schema-per-tenant + RLS
- **Encryption:** AES-256 at rest, TLS 1.3 in transit, mTLS service-to-service
- **Audit:** Immutable audit logs (7 years retention)
- **Compliance:** Ley 1581 (CO), Ley 19.628 (CL), LFPDPPP (MX), Ley 25.326 (AR)

## 📄 License

Proprietary — All rights reserved. RUTAPULSO® is a registered trademark.

## 🤝 Contributing

See [CONTRIBUTING.md](docs/CONTRIBUTING.md) for development guidelines, code style, and review process.

---

**Built with** ❤️ **using Gentle AI / Gentle Shell discipline**
- Organic Driven Development (ODD)
- Clean Architecture + DDD
- Conventional Commits
- Chained PRs (≤400 lines)
- Test-first by default
- Independent verification for high-risk items# Update
# Update
