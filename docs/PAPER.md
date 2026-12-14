# PAPER — Project Architecture & Planning Execution Reference
**Proyecto:** RUTAPULSO — Plataforma de Gestión de Flotas y Mantenimiento
**Versión:** 1.0.0
**Fecha:** 2025-01-13
**Estado:** Borrador inicial — Pendiente de aprobación

---

## 1. Visión General

### 1.1 Propósito
Plataforma integral SaaS/PWA para la gestión operativa de flotas de transporte de carga (pesada, liviana, NPRs, estacas) con mantenimiento preventivo/correctivo, telemetría en tiempo real, CRM de talleres/clientes, control de combustible, fletes, neumáticos, repuestos, pagos, automatizaciones y comunicaciones multicanal (WhatsApp, Telegram, Email).

### 1.2 Alcance Geográfico y Monetario
| País | Moneda Principal | Moneda Secundaria | Regulación de Datos |
|------|------------------|-------------------|---------------------|
| Colombia | COP | USD | Ley 1581/2012 (Habeas Data) |
| Chile | CLP | USD | Ley 19.628 (Protección de Vida Privada) |
| México | MXN | USD | LFPDPPP + GDPR-like |
| Argentina | ARS | USD | Ley 25.326 (Protección Datos Personales) |

### 1.3 Actores Principales
- **Fleet Owner / Admin** — Dueño de flota, toma decisiones estratégicas
- **Operations Manager** — Gestión diaria, asignación de rutas, control de mantenimiento
- **Driver / Conductor** — App móvil PWA, reportes de novedades, checklists
- **Mechanic / Talleres** — Órdenes de trabajo, historial de mantenimiento, repuestos
- **Support Workshop (CRM)** — Gestión de clientes, cotizaciones, facturación
- **Accounting / Finanzas** — Pagos, facturación, conciliación, reportes contables
- **System Admin** — Configuración, roles, auditoría, seguridad

---

## 2. Arquitectura de Referencia

### 2.1 Patrón Arquitectónico
**Clean Architecture + DDD (Domain-Driven Design) + Modular Monolith**

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Angular    │  │  PWA/SPA    │  │  Mobile     │              │
│  │  + TanStack │  │  (Offline)  │  │  Capacitor  │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Use Cases  │  │  DTOs/      │  │  Ports      │              │
│  │  (Commands/ │  │  Validators │  │  (Interfaces)│             │
│  │   Queries)  │  │             │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        DOMAIN LAYER                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ Fleet    │ │ Maint.   │ │ Telemetry│ │ CRM/     │            │
│  │ Domain   │ │ Domain   │ │ Domain   │ │ Finance  │            │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ Parts/   │ │ Fuel     │ │ Comms    │ │ Auth/    │            │
│  │ Inventory│ │ Domain   │ │ Domain   │ │ Security │            │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      INFRASTRUCTURE LAYER                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ PostgreSQL│ │ Redis    │ │ Message  │ │ External │            │
│  │ (Multi-  │ │ (Cache/  │ │ Broker   │ │ APIs     │            │
│  │  tenant) │ │  Sessions)│ │ (NATS/   │ │ (Baileys,│            │
│  │          │ │          │ │  Kafka)  │ │  Meta,   │            │
│  └──────────┘ └──────────┘ └──────────┘ │  n8n)    │            │
│                                          └──────────┘            │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Stack Tecnológico Decidido

| Capa | Tecnología | Versión | Justificación |
|------|------------|---------|---------------|
| **Frontend Framework** | Angular | 18+ | Enterprise-ready, DI nativo, señales, zoneless |
| **State/Server State** | TanStack Query + TanStack Router | 5+ | Cache inteligente, optimistic updates, type-safe routing |
| **UI Components** | Angular Material + Tailwind CSS 4 | Latest | Design system coherente, utilidad-first |
| **PWA/Offline** | @angular/service-worker + Workbox | Native | Background sync, push notifications |
| **Mobile** | Capacitor | 6+ | Acceso nativo, iOS/Android desde mismo codebase |
| **Backend Language** | Go | 1.22+ | Performance, concurrencia nativa, deploy simple |
| **Alt. Backend** | TypeScript (NestJS/Fastify) | 20+ | Equipo full-stack, shared types con frontend |
| **Database** | PostgreSQL | 16+ | Multi-tenant, JSONB, PostGIS (geo), extensiones |
| **ORM/Query Builder** | sqlc + pgx (Go) / Prisma (TS) | Latest | Type-safe SQL, migraciones versionadas |
| **Cache/Sessions** | Redis | 7+ | Cluster-ready, pub/sub, streams |
| **Message Broker** | NATS JetStream | Latest | Ligero, persistente, multi-tenant nativo |
| **Real-time** | Socket.io + NATS | 4+ | Fallback WebSocket, rooms, acknowledgments |
| **Auth** | OAuth2/OIDC + JWT (Keycloak/Authentik) | Standard | SSO, MFA, RBAC, delegación |
| **Automation** | n8n (self-hosted) | Latest | Visual workflows, 400+ integraciones |
| **WhatsApp** | Baileys (TypeScript) + Meta Business API | Multi-provider | Fallback automático, sesiones persistentes |
| **Telegram** | Telegram Bot API + TDLib | Native | Bots, canales, grupos, webhooks |
| **Email** | Resend / SendGrid / SMTP | Provider-agnostic | Templates, tracking, deliverability |
| **Observability** | OpenTelemetry + Grafana + Loki + Tempo | Vendor-neutral | Traces, logs, métricas unificadas |
| **Package Manager** | pnpm | 9+ | Workspace support, disk-efficient, fast |
| **Monorepo Tool** | Turborepo | 2+ | Caching, affected builds, pipeline DAG |
| **CI/CD** | GitHub Actions + ArgoCD | Native | GitOps, progressive delivery |
| **IaC** | Terraform / OpenTofu | Latest | Multi-cloud, state management |

### 2.3 Decisiones Arquitectónicas Clave (ADR)

| ADR | Decisión | Estado |
|-----|----------|--------|
| ADR-001 | Modular Monolith sobre Microservicios | ✅ Aprobado |
| ADR-002 | Go para backend core, TS para API Gateway/BFF | ✅ Aprobado |
| ADR-003 | Multi-tenancy por schema (PostgreSQL) | ✅ Aprobado |
| ADR-004 | Event Sourcing para telemetría y auditoría | 🟡 En evaluación |
| ADR-005 | CQRS en dominios complejos (Mantenimiento, Finanzas) | ✅ Aprobado |
| ADR-006 | Offline-first con TanStack Query + IndexedDB | ✅ Aprobado |
| ADR-007 | Baileys + Meta Business API como dual provider WhatsApp | ✅ Aprobado |
| ADR-008 | n8n self-hosted para automatizaciones | ✅ Aprobado |
| ADR-009 | Angular 18+ con señales y zoneless | ✅ Aprobado |
| ADR-010 | pnpm workspaces + Turborepo para monorepo | ✅ Aprobado |

---

## 3. Dominios del Negocio (Bounded Contexts)

### 3.1 Fleet Management Domain
- **Entidades:** Vehicle, VehicleType (Heavy, Light, NPR, Stake), Fleet, Assignment, Driver
- **Value Objects:** VIN, LicensePlate, GPSLocation, OdometerReading, VehicleStatus
- **Agregados:** Vehicle (root), Fleet (root)
- **Eventos:** VehicleRegistered, VehicleAssigned, VehicleStatusChanged, OdometerUpdated

### 3.2 Maintenance Domain
- **Entidades:** MaintenancePlan, MaintenanceOrder, MaintenanceTask, Checklist, Part
- **Value Objects:** MaintenanceType (Preventive/Corrective/Predictive), Interval (Time/Mileage/EngineHours), Priority, PartNumber
- **Agregados:** MaintenancePlan (root), MaintenanceOrder (root)
- **Eventos:** MaintenanceScheduled, MaintenanceStarted, MaintenanceCompleted, PartConsumed, AlertTriggered

### 3.3 Telemetry Domain
- **Entidades:** TelemetryDevice, TelemetryReading, Geofence, Route, Trip
- **Value Objects:** Coordinates, Speed, FuelLevel, TirePressure, EngineTemp, BatteryVoltage
- **Agregados:** TelemetryDevice (root), Trip (root)
- **Eventos:** ReadingReceived, GeofenceBreached, AnomalyDetected, TripStarted, TripEnded

### 3.4 Fuel Management Domain
- **Entidades:** FuelTransaction, FuelStation, FuelCard, TankLevel
- **Value Objects:** FuelType, Volume, PricePerUnit, Currency, TransactionMethod
- **Agregados:** FuelCard (root), FuelTransaction (root)
- **Eventos:** FuelPurchased, TankLevelLow, ConsumptionAnomaly

### 3.5 Tire Management Domain
- **Entidades:** Tire, TirePosition, PressureReading, TireRotation, TireReplacement
- **Value Objects:** TireSize, Pressure (PSI/Bar), TreadDepth, Temperature, Position
- **Agregados:** Tire (root)
- **Eventos:** PressureChecked, PressureLow, RotationDue, ReplacementNeeded

### 3.6 Parts & Inventory Domain
- **Entidades:** Part, Supplier, PurchaseOrder, StockMovement, Warehouse
- **Value Objects:** PartNumber, Quantity, UnitCost, ReorderPoint, LeadTime
- **Agregados:** Part (root), PurchaseOrder (root), Warehouse (root)
- **Eventos:** StockReceived, StockConsumed, ReorderTriggered, SupplierEvaluated

### 3.7 CRM & Workshops Domain
- **Entidades:** Customer, Workshop, ServiceContract, Quote, Invoice, Contact
- **Value Objects:** Email, Phone, Address, TaxID, PaymentTerms, CreditLimit
- **Agregados:** Customer (root), Workshop (root), ServiceContract (root)
- **Eventos:** CustomerRegistered, QuoteRequested, QuoteAccepted, InvoiceIssued, PaymentReceived

### 3.8 Finance & Payments Domain
- **Entidades:** Account, Transaction, Invoice, Payment, Expense, Budget
- **Value Objects:** Money (amount + currency), AccountType, TransactionCategory, TaxRate
- **Agregados:** Account (root), Invoice (root), Budget (root)
- **Eventos:** PaymentProcessed, InvoiceGenerated, ExpenseRecorded, BudgetAlert

### 3.9 Communications Domain
- **Entidades:** Conversation, Message, Template, Channel, Contact
- **Value Objects:** ChannelType (WhatsApp/Telegram/Email/SMS/Push), MessageStatus, TemplateVariables
- **Agregados:** Conversation (root), Template (root)
- **Eventos:** MessageSent, MessageDelivered, MessageRead, TemplateApproved

### 3.10 Automation Domain
- **Entidades:** Workflow, Execution, Trigger, Action, Condition
- **Value Objects:** WorkflowStatus, TriggerType, ExecutionLog, RetryPolicy
- **Agregados:** Workflow (root), Execution (root)
- **Eventos:** WorkflowTriggered, ExecutionStarted, ExecutionCompleted, ExecutionFailed

### 3.11 Auth & Security Domain
- **Entidades:** User, Role, Permission, Session, AuditLog, ApiKey
- **Value Objects:** UserId, RoleName, PermissionScope, TokenClaims, MfaMethod
- **Agregados:** User (root), Role (root)
- **Eventos:** UserRegistered, RoleAssigned, PermissionGranted, LoginAttempt, SecurityAlert

---

## 4. Reglas de Ingeniería (Gentle AI / Gentle Shell)

### 4.1 Flujo de Trabajo (ODD - Organic Driven Development)
1. **Authorize** — Clarificar intención, confirmar autorización de cambio
2. **Explore** — Leer código existente, entender límites antes de proponer
3. **Resolve Uncertainty** — Investigación acotada solo para incertidumbres nombradas
4. **Classify** — Small vs Large (resume test: ¿alguien podría terminar desde `git diff`?)
5. **Track** — Large tasks → `odd/tasks/<feature>.md` + Engram mirror + `todo`
6. **Implement** — Task by task, handoff by reference (`Spec: odd/tasks/feature.md, T2, S3-S4`)
7. **Close** — Verified outcome, failed/skipped/pending checks, next step

### 4.2 Task Size Criteria
**Small** (inline): Entendido + Contained risk + Resumable from diff
**Large** (ODD tracking): Resume test fails

### 4.3 High-Risk Items (requieren verificación independiente + RDD review)
1. Data/irreversible effects (migraciones, borrado datos, format changes)
2. Security (auth, permissions, credentials, guards, sandbox)
3. Contract changes others consume (public API, CLI, config, exports)
4. Concurrency
5. Delivery/environment (installers, CI, deploy, deps)
6. No test would catch regression

### 4.4 Git Workflow
- **Branches:** `main` (protected), `dev` (development), `feature/*`, `fix/*`, `chore/*`
- **Desarrollo siempre en `dev`** → Release a `main` via PR
- **PRs ≤ ~400 líneas** → Chained PRs para trabajo mayor
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`)
- **Cada PR cierra issue(s) documentado(s)** — Issue first, then PR
- **No squash-merge** cuando docs referencian SHAs de fase — Preservar historia (merge commits)

### 4.5 Delegation Triggers (Mecanismos)
1. **Ask** — Decisión de producto/diseño abierta
2. **Evidence-budget** — >1 read batch o >5 búsquedas secuenciales → `gentle-ai-explore`
3. **Verification** — High-risk item nombrado → `gentle-ai-verify` independiente
4. **Track** — Large task → Feature doc + Engram + todo
5. **Writer** — 2+ unidades independientes ~100+ líneas cada una, lanzadas juntas
6. **Incident** — Diagnóstico cwd/worktree/git/tooling separado
7. **Context backstop** — Runtime signal → delegate next unit

---

## 5. Estructura del Monorepo

```
rutapulso/
├── .github/
│   ├── workflows/           # CI/CD pipelines
│   ├── ISSUE_TEMPLATE/      # Issue templates
│   └── PULL_REQUEST_TEMPLATE/
├── .husky/                  # Git hooks
├── .vscode/                 # Editor config
├── apps/
│   ├── frontend/            # Angular + TanStack PWA
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── core/           # Auth, guards, interceptors
│   │   │   │   ├── shared/         # Components, pipes, directives
│   │   │   │   ├── features/       # Feature modules (lazy-loaded)
│   │   │   │   │   ├── fleet/
│   │   │   │   │   ├── maintenance/
│   │   │   │   │   ├── telemetry/
│   │   │   │   │   ├── fuel/
│   │   │   │   │   ├── tires/
│   │   │   │   │   ├── inventory/
│   │   │   │   │   ├── crm/
│   │   │   │   │   ├── finance/
│   │   │   │   │   ├── communications/
│   │   │   │   │   ├── automation/
│   │   │   │   │   └── admin/
│   │   │   │   ├── layout/         # Shell, navigation, sidebar
│   │   │   │   └── routing/        # TanStack Router config
│   │   │   ├── assets/             # Brand assets, fonts
│   │   │   ├── environments/
│   │   │   └── styles/             # Tailwind, global styles
│   │   ├── tests/                  # E2E (Playwright), unit
│   │   ├── angular.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── backend-go/          # Go services (core domains)
│   │   ├── cmd/
│   │   │   ├── api-gateway/      # Entry point, routing, auth
│   │   │   ├── fleet-service/
│   │   │   ├── maintenance-service/
│   │   │   ├── telemetry-service/
│   │   │   └── worker/           # Background jobs
│   │   ├── internal/
│   │   │   ├── fleet/
│   │   │   ├── maintenance/
│   │   │   ├── telemetry/
│   │   │   ├── fuel/
│   │   │   ├── tires/
│   │   │   ├── inventory/
│   │   │   ├── crm/
│   │   │   ├── finance/
│   │   │   ├── communications/
│   │   │   ├── automation/
│   │   │   ├── auth/
│   │   │   ├── platform/         # Build tags (linux/darwin/windows)
│   │   │   └── shared/           # Kernel, events, errors
│   │   ├── pkg/                  # Public contracts
│   │   ├── go.mod
│   │   └── go.work
│   │
│   ├── backend-ts/          # TypeScript services (BFF, Gateway, Comms)
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── communications/
│   │   │   │   ├── automation/
│   │   │   │   ├── api-gateway/
│   │   │   │   └── webhooks/
│   │   │   ├── shared/
│   │   │   └── main.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── mobile/              # Capacitor wrapper (iOS/Android)
│       ├── ios/
│       ├── android/
│       └── capacitor.config.ts
│
├── packages/
│   ├── ui/                  # Shared UI components (Angular library)
│   ├── design-tokens/       # Brand tokens (colors, spacing, typography)
│   ├── types/               # Shared TypeScript types (frontend + backend-ts)
│   ├── schemas/             # Zod schemas + OpenAPI specs
│   ├── testing/             # Test utilities, factories, fixtures
│   └── eslint-config/       # Shared ESLint config
│
├── infrastructure/
│   ├── terraform/           # IaC (AWS/GCP/Azure/Cloudflare)
│   ├── kubernetes/          # K8s manifests (ArgoCD)
│   ├── docker/              # Dockerfiles, docker-compose.yml
│   └── helm/                # Helm charts
│
├── design/
│   ├── brand/               # Brand guidelines, logo usage
│   ├── ui/                  # Gentle Design artifacts (design/<slug>/)
│   ├── prototypes/          # Figma/Excalidraw references
│   └── system.md            # Design system specification
│
├── odd/
│   └── tasks/               # ODD feature documents
│
├── docs/
│   ├── PAPER.md             # This file
│   ├── PRD.md               # Product Requirements Document
│   ├── ROADMAP.md           # Release roadmap
│   ├── BRAND_DESIGN.md      # Brand design specification
│   ├── ARCHITECTURE.md      # Detailed architecture decisions
│   ├── API_SPEC.md          # OpenAPI/AsyncAPI contracts
│   ├── DATABASE.md          # Schema, migrations, RLS policies
│   ├── SECURITY.md          # Threat model, data protection per country
│   ├── DEPLOYMENT.md        # Environments, secrets, runbooks
│   └── CONTRIBUTING.md      # Development guidelines
│
├── turbo.json               # Turborepo pipeline config
├── pnpm-workspace.yaml      # pnpm workspace config
├── package.json             # Root package.json
├── tsconfig.base.json       # Base TypeScript config
├── .gitignore
├── .env.example
├── README.md
└── LICENSE
```

---

## 6. Convenciones de Código por Lenguaje

### 6.1 TypeScript / Angular (desde playbook)
- **Arquitectura:** Angular 18+ con señales, zoneless, standalone components
- **State:** TanStack Query (server), Signals + Zustand (UI global)
- **Styling:** Tailwind CSS 4 + Angular Material (headless)
- **Prohibido:** `any`, `document.querySelector`, `element.style`, `innerHTML`, `style={{}}` para layout
- **Accesibilidad:** aria-labels obligatorios, focus trap en modals, roles en dialogs
- **Testing:** Co-location, Playwright E2E, Vitest unit

### 6.2 Go (desde playbook)
- **Topology:** Layered packages con build tags (`_linux.go`, `_darwin.go`, `_windows.go`)
- **Errores:** `fmt.Errorf("op: %w", err)` — NUNCA `if err != nil { return err }`
- **Contexto:** `context.Context` primer parámetro en I/O, syscalls, blocking
- **Crypto:** Solo `crypto/sha256` y `crypto/rand`
- **Tests:** Table-driven con `t.Run`, determinísticos, `t.TempDir()` only
- **Prohibido:** `init()` excepto drivers, `time.Sleep` en asserts, `math/rand` para secrets

### 6.3 Python (desde playbook - para scripts/ML)
- **Estructura:** Modular monolith (`apps/backend/app/modules/*`)
- **Multi-tenant:** Obligatorio (RLS, filtrado por `tenant_id`)
- **Contratos:** Pydantic para todo
- **Auth:** RBAC en cada ruta
- **Prohibido:** SQL concatenado, secrets hardcodeados, Redis sin justificación

---

## 7. Seguridad y Cumplimiento Normativo

### 7.1 Protección de Datos por País
| País | Ley | Requisitos Clave |
|------|-----|------------------|
| Colombia | Ley 1581/2012 + Dec. 1377/2013 | Consentimiento explícito, derechos ARCO, oficial de privacidad |
| Chile | Ley 19.628 + Ley 21.719 (2024) | Consentimiento informado, portabilidad, notificación brechas 24h |
| México | LFPDPPP + GDPR-like | Aviso de privacidad, derechos ARCO, transferencias internacionales |
| Argentina | Ley 25.326 + Res. 47/2018 | Consentimiento libre, acceso, rectificación, supresión, AAIP |

### 7.2 Medidas Técnicas Obligatorias
- **Cifrado en reposo:** AES-256 (PostgreSQL TDE, R2/S3 SSE)
- **Cifrado en tránsito:** TLS 1.3 mínimo, mTLS inter-servicios
- **Gestión de secretos:** HashiCorp Vault / AWS Secrets Manager / 1Password CLI
- **Auditoría:** Log inmutable (append-only) para accesos a datos sensibles
- **Retención:** Políticas configurables por tipo de dato y jurisdicción
- **Derecho al olvido:** API de anonimización/borrado con trazabilidad

### 7.3 Modelo de Amenazas (STRIDE)
- **Spoofing:** MFA obligatorio, certificados cliente, device fingerprinting
- **Tampering:** Firma de requests (HMAC), WAF, validación estricta entrada
- **Repudiation:** Audit log inmutable, non-repudiation tokens
- **Information Disclosure:** Field-level encryption, data minimization, RBAC
- **DoS:** Rate limiting adaptativo, circuit breakers, auto-scaling
- **Elevation:** Principle of least privilege, just-in-time access, PAM

---

## 8. Observabilidad y SLA

### 8.1 Métricas Clave (SLI/SLO)
| Métrica | SLO | Ventana |
|---------|-----|---------|
| Availability (API) | 99.9% | 30 días |
| Latency P99 (API) | < 500ms | 5 min |
| Latency P99 (Telemetry ingest) | < 200ms | 5 min |
| WebSocket delivery | 99.95% | 1 hora |
| Push notification delivery | 99% | 24 horas |
| Background job success | 99.5% | 24 horas |
| Data durability | 99.999999999% | Continua |

### 8.2 Alerting
- **P1 (Page):** API down, DB unavailable, telemetry ingestion stopped
- **P2 (Ticket):** Latency degradation, job queue backup, cert expiration < 30d
- **P3 (Log):** Failed login spikes, validation errors, deprecated API usage

---

## 9. Estimación de Costos de Desarrollo (Simulación)

### 9.1 Fases y Esfuerzo (Personas-Mes)

| Fase | Duración | Frontend | Backend (Go) | Backend (TS) | DevOps | QA | PM/Design | Total PM |
|------|----------|----------|--------------|--------------|--------|----|-----------|----------|
| **Fase 0: Foundation** | 4 sem | 1 | 1 | 0.5 | 1 | 0.5 | 0.5 | **4.5** |
| **Fase 1: Core Domains** | 12 sem | 2 | 3 | 1 | 1 | 1 | 1 | **9** |
| **Fase 2: Telemetry + Real-time** | 8 sem | 1.5 | 2 | 1 | 1 | 1 | 0.5 | **7** |
| **Fase 3: Comms + Automation** | 8 sem | 1 | 1 | 2 | 0.5 | 1 | 0.5 | **6** |
| **Fase 4: CRM + Finance** | 8 sem | 1.5 | 1.5 | 1 | 0.5 | 1 | 1 | **6.5** |
| **Fase 5: Mobile + PWA Hardening** | 6 sem | 2 | 0.5 | 0.5 | 1 | 1.5 | 0.5 | **6** |
| **Fase 6: Multi-country + Compliance** | 6 sem | 1 | 1.5 | 1 | 1 | 1 | 1 | **6.5** |
| **Fase 7: Hardening + Launch** | 4 sem | 1 | 1 | 0.5 | 1.5 | 2 | 1 | **7** |
| **TOTAL** | **56 sem (~14 meses)** | **11** | **11.5** | **7.5** | **7.5** | **9** | **6** | **52.5 PM** |

### 9.2 Costos de Infraestructura (Mensual - Estimado Producción)

| Componente | Estimado USD/mes | Notas |
|------------|------------------|-------|
| Kubernetes (EKS/GKE) - 3 AZs | $3,500 | 20 nodes mixed, auto-scaling |
| PostgreSQL (RDS/Cloud SQL) - Multi-AZ | $1,200 | db.r6g.2xlarge, read replicas |
| Redis (ElastiCache) - Cluster | $800 | cache.r6g.xlarge x 3 |
| NATS JetStream (self-managed) | $400 | 3 nodes, persistence |
| Object Storage (R2/S3) | $200 | Telemetry, documents, backups |
| CDN (Cloudflare) | $100 | Static assets, WAF |
| Observability (Grafana Cloud) | $600 | Logs, metrics, traces |
| Email (Resend) | $150 | 500k emails/mes |
| WhatsApp (Meta Business API) | $500 | Conversation-based pricing |
| n8n (self-hosted on K8s) | Incluido en K8s | |
| **TOTAL INFRA/MES** | **~$7,450** | ~$89,400/año |

### 9.3 Costos de Desarrollo (Estimado)
- **Senior Engineer:** $8,000-12,000/mes (LATAM) / $15,000-25,000/mes (US/EU)
- **Total Dev Cost (52.5 PM × $10k avg):** ~$525,000
- **Infra Year 1:** ~$90,000
- **Licencias/Tools:** ~$15,000
- **Contingencia (20%):** ~$126,000
- **TOTAL PROYECTO YEAR 1:** ~$756,000 USD

---

## 10. Próximos Pasos Inmediatos

1. ✅ Crear PAPER (este documento)
2. ⏳ Crear PRD detallado con specs por feature
3. ⏳ Crear ROADMAP con hitos y fechas
4. ⏳ Crear BRAND_DESIGN con tokens, componentes, guidelines
5. ⏳ Inicializar repositorio Git con ramas `main` y `dev`
6. ⏳ Configurar pnpm workspace + Turborepo
7. ⏳ Scaffold Angular frontend + Go backend structure
8. ⏳ Configurar CI/CD básico (lint, typecheck, test, build)
9. ⏳ Crear primer Issue: "Foundation: Project setup & tooling"
10. ⏳ Crear primer PR encadenado para foundation

---

## 11. Referencias y Enlaces

- **Gentle AI Skills:** `gentle-ai`, `gentle-ai-branch-pr`, `gentle-ai-chained-pr`, `gentle-ai-work-unit-commits`
- **Playbooks:** TypeScript, Go, Python (consultados vía `playbook_consult`)
- **Brand Assets:** `/home/bladimir/Descargas/Gemini_Generated_Image_vukayxvukayxvuka.jpeg`
- **Design System:** `design/system.md` (por crear con `gentle_design`)

---

*Documento vivo — Actualizar en cada cambio arquitectónico significativo. Versionar con Conventional Commits.*