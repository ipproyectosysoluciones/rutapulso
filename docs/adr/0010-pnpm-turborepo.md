---
title: 0010 — pnpm Workspaces + Turborepo para Monorepo
owner: platform-team
sources:
  - package.json
  - pnpm-workspace.yaml
  - turbo.json
  - apps/frontend/package.json
  - packages/**/package.json
verified: 9f56310
status: accepted
---

# 0010. pnpm Workspaces + Turborepo para Monorepo

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, DevOps Engineer
- **Affects:** package.json, pnpm-workspace.yaml, turbo.json, all apps/packages

> **Note:** This ADR originally referenced a TypeScript backend (`apps/backend-ts/`) that was not implemented. The current monorepo contains Go backend (`apps/backend-go/`) and Angular frontend (`apps/frontend/`).

## Context

RUTAPULSO es un monorepo multi-lenguaje con:

- **Frontend:** Angular 18+ (TypeScript)
- **Backend Core:** Go 1.22+ (múltiples servicios en modular monolith)
- **Shared Packages:** Design Tokens, UI Components, Types, Schemas, Testing Utils, ESLint Config
- **Infrastructure:** Docker, Terraform, Helm

Requerimientos:
- **Instalación rápida:** pnpm usa hardlinks + store global, 2-3x más rápido que npm/yarn
- **Disk efficiency:** Un solo store global, hardlinks en node_modules, ahorra 50-70% espacio
- **Build pipeline:** Pipeline DAG con caching inteligente (Turborepo)
- **Affected builds:** Solo rebuild paquetes afectados por cambios
- **Parallel execution:** Tasks paralelas con dependencias respetadas
- **TypeScript project references:** Compilación incremental, type-checking rápido
- **Go Workspaces:** Módulos Go multi-módulo con go.work
- **CI/CD integration:** Turbo Remote Caching (Vercel/GitHub Actions), artifacts sharing

Opciones evaluadas:

1. **pnpm + Turborepo (Elegido):** Native monorepo support, fast, mature, Go integration via custom tasks
2. **npm Workspaces + Nx:** Nx excelente pero más opinado, overhead config, npm más lento
3. **yarn Workspaces + Turborepo:** yarn 3+ PnP problemas con Go/Node native modules, pnpm más compatible
4. **Bazel:** Overkill, curva aprendizaje alta, no necesario para este scale
5. **Rush (Microsoft):** Bueno para TypeScript, pero menos soporte Go, menos adoption

## Decision

**We will use pnpm Workspaces for package management and Turborepo for build orchestration.**

### Estructura Monorepo (Actual)

```
rutapulso/
├── package.json              # Root: scripts, devDependencies (turbo, typescript, eslint)
├── pnpm-workspace.yaml       # Workspace config
├── turbo.json                # Turborepo pipeline
├── tsconfig.base.json        # TypeScript base config
├── .npmrc                    # pnpm config
├── apps/
│   ├── frontend/             # Angular 18+ (package.json, angular.json)
│   └── backend-go/           # Go services (go.work, go.mod per service)
├── packages/
│   ├── design-tokens/        # Design tokens (colors, spacing, typography)
│   ├── ui/                   # Angular component library
│   ├── types/                # Shared TypeScript types (generated from Protobuf)
│   ├── schemas/              # Zod schemas + OpenAPI specs
│   ├── testing/              # Test utilities, factories, fixtures
│   └── eslint-config/        # Shared ESLint config
└── infrastructure/           # Docker, Terraform, Helm (no package.json)
```

### Configuración pnpm (pnpm-workspace.yaml)

```yaml
# pnpm-workspace.yaml
packages:
  - apps/frontend
  - packages/*

# Ignorar apps/backend-go (usa go.work)
# Ignorar infrastructure/

# Configuración pnpm (.npmrc)
# auto-install-peers=true
# prefer-offline=true
# shamefully-hoist=false
# node-linker=hoisted
# package-import-method=auto
# save-workspace-protocol=rolling
```

### Configuración Turborepo (turbo.json)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [
        "dist/**",
        "build/**",
        ".next/**",
        "!.angular/**"
      ],
      "cache": true
    },
    "build:go": {
      "dependsOn": [],
      "outputs": ["bin/**", "dist/**"],
      "cache": true
    },
    "lint": {
      "dependsOn": [],
      "outputs": [],
      "cache": true
    },
    "typecheck": {
      "dependsOn": [],
      "outputs": [],
      "cache": true
    },
    "test": {
      "dependsOn": [],
      "outputs": ["coverage/**"],
      "cache": true
    },
    "test:watch": {
      "cache": false,
      "persistent": true
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "db:migrate": {
      "dependsOn": [],
      "cache": false
    },
    "db:seed": {
      "dependsOn": ["db:migrate"],
      "cache": false
    },
    "docker:build": {
      "dependsOn": ["build"],
      "outputs": ["docker-image.tar"],
      "cache": true
    },
    "clean": {
      "cache": false
    }
  },
  "globalDependencies": [".env*"],
  "globalEnv": ["NODE_ENV", "APP_ENV", "DATABASE_URL", "REDIS_URL", "NATS_URL"]
}
```

### Root package.json

```json
{
  "name": "rutapulso",
  "version": "0.0.0",
  "private": true,
  "workspaces": [
    "apps/frontend",
    "packages/*"
  ],
  "scripts": {
    "build": "turbo run build",
    "build:go": "turbo run build:go --filter=backend-go...",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "test:watch": "turbo run test:watch",
    "test:coverage": "turbo run test -- --coverage",
    "dev": "turbo run dev --parallel",
    "dev:frontend": "turbo run dev --filter=frontend",
    "db:migrate": "turbo run db:migrate",
    "db:seed": "turbo run db:seed",
    "docker:build": "turbo run docker:build",
    "clean": "turbo run clean && rm -rf node_modules .turbo",
    "format": "prettier --write \"**/*.{ts,tsx,json,md,yaml,yml}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,json,md,yaml,yml}\"",
    "prepare": "husky install",
    "changeset": "changeset",
    "version": "changeset version && pnpm install",
    "release": "changeset publish"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.5.0",
    "eslint": "^8.57.0",
    "prettier": "^3.3.0",
    "husky": "^9.0.0",
    "lint-staged": "^15.0.0",
    "changesets": "^2.0.0",
    "@commitlint/cli": "^19.0.0",
    "@commitlint/config-conventional": "^19.0.0"
  },
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=9.0.0"
  },
  "packageManager": "pnpm@9.6.0"
}
```

### Go Workspace (apps/backend-go/go.work)

```go
// apps/backend-go/go.work
go 1.22

use (
    ./cmd/api-gateway
    ./cmd/fleet-service
    ./cmd/maintenance-service
    ./cmd/telemetry-service
    ./cmd/fuel-service
    ./cmd/tires-service
    ./cmd/inventory-service
    ./cmd/crm-service
    ./cmd/finance-service
    ./cmd/auth-service
    ./cmd/worker
    ./internal/fleet
    ./internal/maintenance
    ./internal/telemetry
    ./internal/fuel
    ./internal/tires
    ./internal/inventory
    ./internal/crm
    ./internal/finance
    ./internal/auth
    ./internal/shared
    ./internal/platform
)
```

### Turbo Pipeline para Go (apps/backend-go/package.json - virtual)

```json
{
  "name": "@rutapulso/backend-go",
  "private": true,
  "scripts": {
    "build": "go build ./cmd/...",
    "build:go": "go build -o bin/ ./cmd/...",
    "test": "go test -race -coverprofile=coverage.out -covermode=atomic ./...",
    "test:coverage": "go test -race -coverprofile=coverage.out -covermode=atomic ./... && go tool cover -html=coverage.out",
    "lint": "golangci-lint run ./...",
    "vet": "go vet ./...",
    "generate": "go generate ./...",
    "sqlc": "sqlc generate ./...",
    "migrate": "migrate -path ./internal/fleet/infrastructure/migrations -database $DATABASE_URL up",
    "dev": "air -c .air.toml"
  }
}
```

### TypeScript Project References (packages/types/tsconfig.json)

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true,
    "declaration": true,
    "declarationMap": true,
    "outDir": "dist",
    "rootDir": "src",
    "tsBuildInfoFile": "dist/tsconfig.tsbuildinfo"
  },
  "include": ["src/**/*"],
  "references": []
}
```

```json
// apps/frontend/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true,
    "outDir": "dist",
    "rootDir": "src",
    "tsBuildInfoFile": "dist/tsconfig.tsbuildinfo"
  },
  "references": [
    { "path": "../../packages/types" },
    { "path": "../../packages/schemas" },
    { "path": "../../packages/ui" }
  ]
}
```

### CI/CD con Turbo Remote Caching

```yaml
# .github/workflows/ci.yml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0  # Required for turbo to detect changed files
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 9
          run_install: false
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      
      - name: Setup Go
        uses: actions/setup-go@v5
        with:
          go-version: '1.22'
          cache: true
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Turbo Remote Cache
        uses: actions/setup-turbo@v2
        with:
          token: ${{ secrets.TURBO_TOKEN }}
          team: ${{ secrets.TURBO_TEAM }}
      
      - name: Build
        run: pnpm build
        env:
          TURBO_TEAM: ${{ secrets.TURBO_TEAM }}
          TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
      
      - name: Lint
        run: pnpm lint
      
      - name: Typecheck
        run: pnpm typecheck
      
      - name: Test
        run: pnpm test
        env:
          DATABASE_URL: postgresql://...
          REDIS_URL: redis://...
          NATS_URL: nats://...
```

### Affected Builds (Solo paquetes cambiados)

```bash
# Build solo paquetes afectados desde main
pnpm build --filter=...[origin/main]

# Test solo paquetes afectados
pnpm test --filter=...[origin/main]

# Lint solo paquetes afectados
pnpm lint --filter=...[origin/main]

# Typecheck solo paquetes afectados
pnpm typecheck --filter=...[origin/main]
```

### Versionado y Releases (Changesets)

```bash
# 1. Crear changeset (interactivo)
pnpm changeset

# 2. Version bump + changelog
pnpm version

# 3. Publish (npm registry)
pnpm release
```

```markdown
# .changeset/config.json
{
  "$schema": "@changesets/config",
  "changelog": "@changesets/cli/changelog",
  "commit": false,
  "fixed": [],
  "linked": [],
  "access": "restricted",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": ["@rutapulso/backend-go"]
}
```

## Alternatives Consideradas

| Option | Why Not |
|--------|---------|
| **npm Workspaces + Nx** | Nx excelente pero más opinado; pnpm más rápido, store global, mejor disk efficiency |
| **yarn Workspaces + Turborepo** | yarn 3+ PnP (Plug'n'Play) problemas con Go modules, native addons, Docker; pnpm más compatible |
| **Bazel** | Overkill para este scale; curva aprendizaje alta; build files verbosos; no necesario |
| **Rush (Microsoft)** | Bueno para TS grande, pero menos soporte Go, menos adoption, config compleja |
| **Lerna (legacy)** | En mantenimiento; pnpm + Turborepo es evolución natural |

## Consequences

### Good
- **Velocidad:** pnpm install 2-3x más rápido que npm; Turborepo caching evita rebuilds innecesarios
- **Disk Efficiency:** Hardlinks + global store = 50-70% menos espacio en disco
- **Affected Builds:** Solo rebuild/test/lint paquetes tocados por PR (critical para CI rápido)
- **Parallel Execution:** Turborepo ejecuta tasks en paralelo respetando DAG de dependencias
- **Remote Caching:** Turbo Remote Cache (Vercel) comparte cache entre CI runs y developers
- **Go Integration:** Custom tasks en turbo.json para `go build`, `go test`, `sqlc generate`
- **TypeScript Project References:** Compilación incremental, type-checking rápido
- **Changesets:** Versionado automático, changelog, releases coordinados

### Bad
- **Curva aprendizaje:** Turborepo pipeline syntax, pnpm workspace protocol, changesets
- **Go no nativo en Turbo:** Go tasks como custom scripts, no cache nativo de go build (workaround: outputs)
- **Config overhead:** turbo.json, pnpm-workspace.yaml, tsconfig.base.json, .npmrc
- **CI complexity:** Remote cache tokens, fetch-depth: 0, Go cache separate

### Follow-ups
- [ ] Configurar **Turbo Remote Cache** (Vercel account + team + token)
- [ ] Implementar **Go Build Cache** en CI (actions/cache para go build cache)
- [ ] Configurar **Dependency Updates** (Renovate bot para pnpm + Go modules)
- [ ] Documentar **Monorepo Best Practices** para equipo (workspace protocol, internal dependencies)
- [ ] Evaluar **pnpm Catalogs** para dependencias compartidas (React, Angular, testing libs)

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [ADR-0002](0002-go-ts-backend.md): Go backend (legacy ADR - current is Go-only)
- [ADR-0009](0009-angular-signals-zoneless.md): Angular 18+ Stack
- [Architecture - Deployment](../architecture/deployment.md)