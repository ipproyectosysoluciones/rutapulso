# ROADMAP — RUTAPULSO
**Versión:** 1.0.0
**Fecha:** 2026-12-14
**Metodología:** ODD (Organic Driven Development) + GitFlow + Chained PRs

---

## Visión General de Fases

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                                    ROADMAP RUTAPULSO v1.0                                    │
├─────────────┬─────────────┬─────────────┬─────────────┬─────────────┬─────────────┬─────────┤
│   FASE 0    │   FASE 1    │   FASE 2    │   FASE 3    │   FASE 4    │   FASE 5    │ FASE 6  │
│ Foundation  │ Core Domains│  Telemetry  │ Comms +     │ CRM +       │ Mobile +    │Multi-   │
│  (4 sem)    │  (12 sem)   │  + Real-time│ Automation  │ Finance     │ PWA Harden  │ country │
│             │             │  (8 sem)    │  (8 sem)    │  (8 sem)    │  (6 sem)    │ (6 sem) │
├─────────────┼─────────────┼─────────────┼─────────────┼─────────────┼─────────────┼─────────┤
│  Ene-Feb    │  Mar-May    │  Jun-Jul    │  Ago-Sep    │  Oct-Nov    │  Dic-Ene    │ Feb-Mar │
│   2025      │   2025      │   2025      │   2025      │   2025      │   2026      │  2026   │
└─────────────┴─────────────┴─────────────┴─────────────┴─────────────┴─────────────┴─────────┘
                                                    │
                                                    ▼
                                          ┌─────────────────┐
                                          │   FASE 7        │
                                          │ Hardening +     │
                                          │ Launch (4 sem)  │
                                          │  Abr-May 2026   │
                                          └─────────────────┘
```

**Total: ~56 semanas (~14 meses) — Target Launch: Mayo 2026**

---

## FASE 0: Foundation (Semanas 1-4)
**Objetivo:** Infraestructura base, tooling, CI/CD, arquitectura, design system, auth scaffold

### Hitos de Entrega (Milestones)
| Semana | Hito | Criterio de Éxito | Estado |
|--------|------|-------------------|--------|
| 1 | Repo init + pnpm workspace + Turborepo | `pnpm install` && `pnpm build` ✓ en CI | ✅ Done |
| 1 | Angular 18 + TanStack Router/Query scaffold | App shell carga, routing funciona, PWA manifest | ✅ Done |
| 2 | Go workspace + sqlc + pgx + NATS client | `go build ./...` ✓, migración test pasa | ✅ Done |
| 2 | PostgreSQL + TimescaleDB + Redis + NATS (Docker Compose) | `docker compose up` → todos healthy | ✅ Done |
| 2 | Design System tokens (colors, typography, spacing) | `design/system.md` + tokens en `packages/design-tokens` | ✅ Done |
| 3 | Auth scaffold: Keycloak + OIDC + JWT + RBAC base | Login/logout, roles, multi-tenant context middleware | ⏳ Pending |
| 3 | CI/CD: GitHub Actions (lint, typecheck, test, build, docker) | Pipeline verde en PR test | ⏳ Pending |
| 4 | ArgoCD + Kubernetes (Kind local + dev cluster) | Deploy `dev` automático desde `dev` branch | ⏳ Pending |
| 4 | Observabilidad: Otel + Tempo + Mimir + Loki + Grafana | Traces, metrics, logs visibles en dashboard | ⏳ Pending |

### Issues Principales (se crean al inicio)
- `INFRA-001`: Initialize monorepo with pnpm + Turborepo ✅
- `INFRA-002`: Scaffold Angular 18 + TanStack + PWA ✅
- `INFRA-003`: Scaffold Go workspace + sqlc + NATS ✅
- `INFRA-004`: Docker Compose local stack (PG, Timescale, Redis, NATS, Keycloak) ✅
- `INFRA-005`: Design system tokens + Tailwind 4 config ✅
- `INFRA-006`: Auth: Keycloak setup + OIDC client + JWT validation + RBAC middleware
- `INFRA-007`: CI/CD pipeline (GitHub Actions + ArgoCD)
- `INFRA-008`: Observability stack (Otel collector, Tempo, Mimir, Loki, Grafana)
- `INFRA-009`: Multi-tenancy middleware (schema-per-tenant, RLS)
- `INFRA-010`: Shared types package (protobuf → TS/Go)

### PRs Encadenadas Estimadas
| PR | Líneas ~ | Descripción | Estado |
|----|----------|-------------|--------|
| #1 | ~200 | Repo structure, pnpm workspace, turbo.json, .github | ✅ |
| #2 | ~300 | Angular scaffold, routing, PWA, Tailwind, design tokens | ✅ |
| #3 | ~250 | Go workspace, sqlc, pgx, NATS client, shared kernel | ✅ |
| #4 | ~200 | Docker Compose, local stack, env management | ✅ |
| #5 | ~300 | Auth integration, Keycloak realm, middleware, RBAC | ⏳ |
| #6 | ~350 | CI/CD pipeline, ArgoCD apps, K8s manifests base | ⏳ |
| #7 | ~250 | Observability, Otel instrumentation, dashboards | ⏳ |
| #8 | ~200 | Multi-tenancy, RLS policies, tenant context | ⏳ |

---

## FASE 1: Core Domains (Semanas 5-16)
**Objetivo:** Fleet, Maintenance, Parts/Inventory, Fuel, Tires — CRUD completos + reglas de negocio base

### Sprint 1-2 (Sem 5-6): Fleet Management
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-101` | S1.1, S1.2 | Vehicle CRUD + Import CSV + Document tracker + Vencimientos | ✅ Done |
| `FEAT-102` | S1.3 | Driver CRUD + Asignaciones + Scorecard base | ✅ Done |
| `FEAT-103` | S1.2 | Fleet hierarchy + Cost centers + Policies | ✅ Done |

**PRs:** Fleet domain (Go) + Fleet feature (Angular) — ~2 PRs encadenadas c/u ✅

### Sprint 3-4 (Sem 7-8): Maintenance Core
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-201` | S2.1 | Maintenance Plans (templates por tipo vehículo, versionado) | ✅ Done |
| `FEAT-202` | S2.2 | Maintenance Orders (auto + manual, estados, asignación taller) | ✅ Done |
| `FEAT-203` | S2.3 | Alertas próximos servicios + Escalación + Dashboard cumplimiento | ✅ Done |

**PRs:** Maintenance domain (Go) + Maintenance feature (Angular) — ~3 PRs encadenadas ✅

### Sprint 5-6 (Sem 9-10): Parts & Inventory
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-301` | S6.1, S6.2 | Parts catalog + Cross-references + Multi-warehouse stock | ⏳ Next |
| `FEAT-302` | S6.3 | Stock movements (entry/exit/transfer/adjustment) + Traceability | ⏳ Next |
| `FEAT-303` | S6.4 | Purchase workflow (Reorder → Quote → PO → Receive → 3-way match) | ⏳ Next |

**PRs:** Inventory domain (Go) + Inventory feature (Angular) — ~3 PRs encadenadas

### Sprint 7-8 (Sem 11-12): Fuel Management
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-401` | S4.1 | Fuel transactions (manual + card API + sensor) + Validaciones | ⏳ Pending |
| `FEAT-402` | S4.2 | Efficiency calculation + Benchmarks + Anomaly alerts | ⏳ Pending |
| `FEAT-403` | S4.3 | Fuel cards management + Provider integrations (Terpel, Primax, etc) | ⏳ Pending |

**PRs:** Fuel domain (Go) + Fuel feature (Angular) — ~2 PRs encadenadas

### Sprint 9-10 (Sem 13-14): Tire Management
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-501` | S5.1 | Tire inventory + Lifecycle (New → Retread → Scrap) + History | ⏳ Pending |
| `FEAT-502` | S5.2 | Pressure readings (TPMS + manual) + Targets by position/load + Alerts | ⏳ Pending |
| `FEAT-503` | S5.3 | Rotation planner + Tread depth tracking + Cost per km analytics | ⏳ Pending |

**PRs:** Tires domain (Go) + Tires feature (Angular) — ~2 PRs encadenadas

### Sprint 11-12 (Sem 15-16): Integration & Hardening Core
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-601` | Cross-domain | Integration tests: Maintenance consumes Parts, Fuel updates Efficiency | ⏳ Pending |
| `FEAT-602` | Cross-domain | Unified dashboard (KPIs fleet, maintenance, fuel, tires) | ⏳ Pending |
| `FEAT-603` | Non-func | Performance: <200ms P99 API, <100ms P99 queries, Load test 1k vehicles | ⏳ Pending |
| `FEAT-604` | Non-func | Security audit: OWASP Top 10, Pen test básico, Secrets scan | ⏳ Pending |

**Hito Fase 1:** **Demo Day** — Flota 100 vehículos simulados, ciclo completo mantenimiento preventivo + correctivo + repuestos + combustible + neumáticos

---

## FASE 2: Telemetry & Real-Time (Semanas 17-24) — **EN PROGRESO**
**Objetivo:** Ingesta telemetría, procesamiento tiempo real, mapas, alertas, geocercas

### Sprint 13-14 (Sem 17-18): Device Management & Ingestion
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-701` | S3.1 | Device registry + Installation wizard + OTA config/firmware | ✅ Done |
| `FEAT-702` | S3.2 | Ingestion pipeline: TCP/UDP/MQTT/HTTP → NATS → TimescaleDB | 🔄 In Progress |
| `FEAT-703` | S3.2 | Protocol adapters: J1939, OBDII, TPMS, Propietarios (Concox, Queclink, Coban) | 🔄 Next |

### Sprint 15-16 (Sem 19-20): Processing & Alerts
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-801` | S3.3 | Geofences (polygon/circle/route) + Entry/Exit/Time alerts | ✅ Done |
| `FEAT-802` | S3.3 | Driving events (harsh brake/accel/corner/speed/idle) + Scoring | ✅ Done |
| `FEAT-803` | S3.3 | Anomaly rules engine (DSL) + Fuel theft detection + DTC alerts | 🔄 In Progress |

### Sprint 17-18 (Sem 21-22): Visualization & Maps
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-901` | S3.4 | Live map (MapLibre GL) + Clustering + Vehicle status icons | ⏳ Pending |
| `FEAT-902` | S3.4 | Trip replay + History (24h/7d/30d) + Heatmaps | ⏳ Pending |
| `FEAT-903` | S3.4 | Operational dashboard: Fleet online, Active alerts, Real-time KPIs | ⏳ Pending |

### Sprint 19-20 (Sem 23-24): Integration & Scale
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1001` | Cross | Telemetry → Maintenance (DTC → OT automática, Odómetro → Plan trigger) | ⏳ Pending |
| `FEAT-1002` | Cross | Telemetry → Fuel (Tank level → Transaction validation, Consumption calc) | ⏳ Pending |
| `FEAT-1003` | Cross | Telemetry → Tires (TPMS → Pressure alerts, Rotation triggers) | ⏳ Pending |
| `FEAT-1004` | Non-func | Scale test: 10k devices, 1M readings/min, <200ms ingestion latency | ⏳ Pending |

**Hito Fase 2:** **Telemetry Live** — 500 dispositivos simulados reportando cada 30s, mapa tiempo real, alertas funcionando, integración con dominios core

---

## FASE 3: Communications & Automation (Semanas 25-32)
**Objetivo:** WhatsApp/Telegram/Email/Push unificado, n8n self-hosted, workflows core

### Sprint 21-22 (Sem 25-26): Communications Platform
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1101` | S9.1 | WhatsApp Dual Provider (Baileys + Meta) + Failover + Session persistence | ⏳ Pending |
| `FEAT-1102` | S9.1 | Template management (HSM) + Approval workflow + Multi-language | ⏳ Pending |
| `FEAT-1103` | S9.2 | Telegram Bot + Channels/Groups + Mini Apps (checklists) | ⏳ Pending |
| `FEAT-1104` | S9.3 | Email (Resend + fallback) + MJML templates + Tracking + Queue | ⏳ Pending |
| `FEAT-1105` | S9.4 | Push (VAPID + FCM + APNs) + Segmentation + Actions | ⏳ Pending |

### Sprint 23-24 (Sem 27-28): Unified Inbox & Routing
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1201` | S9.1-9.5 | Unified Inbox (WA/Telegram/Email/Push/SMS) + Thread view + Assignment | ⏳ Pending |
| `FEAT-1202` | S9.1 | Chatbot/IVR: Keyword routing, AI classification (opcional v1), Quick replies | ⏳ Pending |
| `FEAT-1203` | S9.1 | Conversation history + Search + Export + GDPR compliance | ⏳ Pending |

### Sprint 25-26 (Sem 29-30): n8n Platform
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1301` | S10.1 | n8n K8s deployment (HA, Queue mode, Vault creds, OIDC SSO) | ⏳ Pending |
| `FEAT-1302` | S10.1 | Custom nodes: `rutapulso-create-ot`, `rutapulso-send-wa`, `rutapulso-query-telemetry` | ⏳ Pending |
| `FEAT-1303` | S10.2 | Workflow templates pre-built (ver tabla S10.2 en PRD) | ⏳ Pending |

### Sprint 27-28 (Sem 31-32): Automation Integration
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1401` | S10.3 | Workflow builder UI (embedded n8n editor) + Versioning + Sandbox test | ⏳ Pending |
| `FEAT-1402` | S10.3 | Execution observability + Alerts on failure + Retry policies | ⏳ Pending |
| `FEAT-1403` | Cross | Trigger workflows from domain events (Maintenance, Telemetry, Fuel, Tires) | ⏳ Pending |

**Hito Fase 3:** **Comms & Automation Live** — WhatsApp/Telegram/Email operativos, n8n con 10 workflows core corriendo, inbox unificado funcional

---

## FASE 4: CRM + Finance (Semanas 33-40)
**Objetivo:** CRM talleres/clientes, facturación electrónica multi-país, contabilidad, tesorería

### Sprint 29-30 (Sem 33-34): CRM Workshops & Customers
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1501` | S7.1, S7.2 | Customers + Workshops CRUD + Rating + Contracts + Credit management | ⏳ Pending |
| `FEAT-1502` | S7.3 | Quotes → Comparative → Approval → Service Order conversion | ⏳ Pending |
| `FEAT-1503` | S7.4 | Invoicing (electrónica CO/CL/MX/AR) + Payments + Collections + Aging | ⏳ Pending |

### Sprint 31-32 (Sem 35-36): Finance Core
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1601` | S8.1 | Chart of accounts (multi-country) + Multi-currency + Exchange rates API | ⏳ Pending |
| `FEAT-1602` | S8.2 | Accounts Payable: 3-way match + Payment scheduling + Retentions | ⏳ Pending |
| `FEAT-1603` | S8.3 | Accounts Receivable: Invoicing integration + Collections workflow + Credit risk | ⏳ Pending |

### Sprint 33-34 (Sem 37-38): Treasury & Budgeting
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1701` | S8.4 | Bank reconciliation (MT940/OFX/API) + Rules + Multi-bank/multi-currency | ⏳ Pending |
| `FEAT-1702` | S8.4 | Cash flow projection (13 weeks) + Scenarios + Gap alerts | ⏳ Pending |
| `FEAT-1703` | S8.1 | Budgeting (annual/monthly) + Cost centers + Variance analysis + Alerts | ⏳ Pending |

### Sprint 35-36 (Sem 39-40): Reporting & Compliance
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1801` | Cross | Financial reports: P&L, Balance, Cash Flow, AR/AP Aging, Tax reports | ⏳ Pending |
| `FEAT-1802` | S11.4 | Audit logs immutable + Compliance reports (Ley 1581, 19.628, LFPDPPP, 25.326) | ⏳ Pending |
| `FEAT-1803` | Non-func | Month-end close automation + Audit trail + Role segregation (maker/checker) | ⏳ Pending |

**Hito Fase 4:** **Finance & CRM Live** — Facturación electrónica 4 países, conciliación bancaria, presupuestos, CRM talleres con pipeline comercial

---

## FASE 5: Mobile + PWA Hardening (Semanas 41-46)
**Objetivo:** Capacitor iOS/Android, Offline-first robusto, Performance, Accesibilidad

### Sprint 37-38 (Sem 41-42): Capacitor + Native Features
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-1901` | S12.5 | Capacitor 6 config + iOS/Android projects + Build pipelines | ⏳ Pending |
| `FEAT-1902` | S12.5 | Plugins: Camera, Geolocation, Filesystem, Push, Biometric, Haptics, Deep links | ⏳ Pending |
| `FEAT-1903` | S12.5 | App Store Connect / Play Console setup + TestFlight / Internal Testing | ⏳ Pending |

### Sprint 39-40 (Sem 43-44): Offline-First Robusto
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2001` | S12.2 | IndexedDB (Dexie) schema + Sync queue + Conflict resolution (LWW + manual) | ⏳ Pending |
| `FEAT-2002` | S12.2 | Background Sync + Periodic Sync + Offline indicator UI + Retry exponential | ⏳ Pending |
| `FEAT-2003` | S12.2 | Critical offline flows: Checklist OT, Fuel entry, Tire pressure, Incident report | ⏳ Pending |

### Sprint 41-42 (Sem 45-46): Performance & A11y
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2101` | Non-func | Bundle analysis + Code splitting + Lazy loading optimization + Lighthouse ≥90 | ⏳ Pending |
| `FEAT-2102` | Non-func | WCAG 2.1 AA audit + Focus management + Screen reader testing + Color contrast | ⏳ Pending |
| `FEAT-2103` | Non-func | Core Web Vitals: LCP <2.5s, INP <200ms, CLS <0.1 — Real user monitoring (RUM) | ⏳ Pending |

**Hito Fase 5:** **Mobile Ready** — Apps en TestFlight/Play Internal, Offline flows probados en campo (simulado), Lighthouse ≥90, WCAG AA

---

## FASE 6: Multi-Country & Compliance (Semanas 47-52)
**Objetivo:** Configuración por país, localización, regulaciones, facturación, datos

### Sprint 43-44 (Sem 47-48): Country Configuration
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2201` | S1.1, S7.1 | Country config: Monedas, Impuestos, Documentos obligatorios, Formatos placa | ⏳ Pending |
| `FEAT-2202` | S8.1 | Chart of accounts por país (Col: NIIF, Chi: IFRS, Mx: NIF, Ar: RT) | ⏳ Pending |
| `FEAT-2203` | S11.2 | Tenant onboarding wizard: País → Config automática → Validación legal | ⏳ Pending |

### Sprint 45-46 (Sem 49-50): Localización & Regulaciones
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2301` | S11.3 | Data residency: Datos CO en AWS Bogotá, CL en Santiago, MX en Querétaro, AR en Buenos Aires | ⏳ Pending |
| `FEAT-2302` | S7.4 | Facturación electrónica: DIAN (CO), SII (CL), SAT (MX), AFIP (AR) — Proveedor certificado | ⏳ Pending |
| `FEAT-2303` | S11.3 | Derecho al olvido API + Retención configurable + Anonimización logs | ⏳ Pending |

### Sprint 47-48 (Sem 51-52): Testing & Documentation
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2401` | Non-func | E2E tests multi-country: Tenant CO, CL, MX, AR — Flujos completos | ⏳ Pending |
| `FEAT-2402` | Docs | User guides (ES) + API docs (OpenAPI) + Admin guides + Runbooks | ⏳ Pending |
| `FEAT-2403` | Non-func | Penetration test (3rd party) + Security audit + Compliance review legal | ⏳ Pending |

**Hito Fase 6:** **Multi-Country Ready** — 4 tenants demo (uno por país), facturación electrónica certificada, data residency, compliance docs

---

## FASE 7: Hardening + Launch (Semanas 53-56)
**Objetivo:** Estabilización, carga, documentación final, go-live

### Sprint 49-50 (Sem 53-54): Hardening
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2501` | Non-func | Load test: 10k vehicles, 500 concurrent users, 1M readings/hr — SLOs met | ⏳ Pending |
| `FEAT-2502` | Non-func | Chaos engineering: Pod kills, Network partitions, DB failover — RTO <5min, RPO <1min | ⏳ Pending |
| `FEAT-2503` | Non-func | Bug bash + Regression suite completa + Performance baselines documented | ⏳ Pending |

### Sprint 51-52 (Sem 55-56): Launch Preparation
| Issue | Specs (PRD) | Entregable | Estado |
|-------|-------------|------------|--------|
| `FEAT-2601` | Docs | Runbooks operativos + Incident response + On-call rotation + Escalation matrix | ⏳ Pending |
| `FEAT-2602` | Ops | Production deploy (Canary 10% → 100%) + Monitoring dashboards + Alert tuning | ⏳ Pending |
| `FEAT-2603` | Launch | **GO-LIVE** — Primeros 3 clientes piloto en producción + Soporte 24/7 primera semana | ⏳ Pending |

---

## Métricas de Progreso (Tracking)

### Por Fase
| Fase | Semanas | Issues Planificados | PRs Estimadas | Líneas Código ~ | Estado |
|------|---------|---------------------|---------------|-----------------|--------|
| 0: Foundation | 4 | 10 | 8 | 15,000 | 🟢 60% |
| 1: Core Domains | 12 | 24 | 18 | 85,000 | 🟢 40% |
| 2: Telemetry | 8 | 16 | 12 | 55,000 | 🟢 40% |
| 3: Comms + Auto | 8 | 14 | 11 | 45,000 | ⏳ 0% |
| 4: CRM + Finance | 8 | 15 | 12 | 50,000 | ⏳ 0% |
| 5: Mobile + PWA | 6 | 9 | 7 | 25,000 | ⏳ 0% |
| 6: Multi-Country | 6 | 9 | 7 | 20,000 | ⏳ 0% |
| 7: Hardening + Launch | 4 | 6 | 5 | 10,000 | ⏳ 0% |
| **TOTAL** | **56** | **103** | **80** | **~305,000** | |

### Velocidad Objetivo
- **PRs/semana:** ~1.5 (promedio, considerando chained PRs)
- **Issues/sprint (2 sem):** ~6-8
- **Code review turnaround:** <24h
- **CI pipeline time:** <15min (target)

### Riesgos de Cronograma
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Facturación electrónica certificaciones | Alta | Alto (bloquea Fase 4) | Iniciar trámites Semana 1, proveedor especializado |
| n8n breaking changes / licencia | Media | Medio | Pin version, fork si necesario, tests regresión |
| Baileys inestabilidad | Alta | Medio | Wrapper robusto, fallback Meta prioritario, health checks |
| Integración proveedores combustible | Media | Medio | Normalizador genérico, parsing archivos fallback |
| Certificación dispositivos telemetría | Baja | Alto | Dispositivos certificados preferidos, adapter pattern |
| Contratación equipo senior | Media | Alto | Iniciar recruiting Fase 0, freelancers especializados |

---

## Dependencias Críticas (Critical Path)

```
INFRA-001 → INFRA-002/003 → INFRA-004 → INFRA-005/006/007/008/009/010
    │
    └──→ FEAT-101 → FEAT-201 → FEAT-301 → FEAT-401 → FEAT-501 → FEAT-601/602
                                                          │
                                                          └──→ FEAT-701 → FEAT-801 → FEAT-901 → FEAT-1001
                                                                                   │
                                                                                   └──→ FEAT-1101 → FEAT-1301 → FEAT-1401
                                                                                                   │
                                                                                                   └──→ FEAT-1501 → FEAT-1601 → FEAT-1701 → FEAT-1801
                                                                                                                       │
                                                                                                                       └──→ FEAT-1901 → FEAT-2001 → FEAT-2101
                                                                                                                                           │
                                                                                                                                           └──→ FEAT-2201 → FEAT-2301 → FEAT-2401
                                                                                                                                                           │
                                                                                                                                                           └──→ FEAT-2501 → FEAT-2601 → GO-LIVE
```

---

## Próximos Pasos Inmediatos (Esta Semana)

1. [ ] **Crear repositorio Git** con ramas `main` y `dev` protegidas
2. [ ] **Crear Issues** `INFRA-001` a `INFRA-010` en GitHub con specs vinculadas (S# del PRD)
3. [ ] **Configurar pnpm workspace** + `turbo.json` + estructura carpetas
4. [ ] **Scaffold Angular 18** + TanStack Router/Query + Tailwind 4 + PWA
5. [ ] **Scaffold Go workspace** + sqlc + pgx + NATS client
6. [ ] **Docker Compose** stack completo local
7. [ ] **Design tokens** en `packages/design-tokens` + `design/system.md`
8. [ ] **Keycloak** realm + client + roles + OIDC config
9. [ ] **CI/CD pipeline** GitHub Actions + ArgoCD bootstrap
10. [ ] **Primera PR** `INFRA-001` → Merge a `dev` → Deploy `dev` environment

---

## Governance & Rituals

| Ritual               | Frecuencia     | Participantes        | Duración |
| -------------------- | -------------- | -------------------- | -------- |
| Daily Standup        | Diario         | Dev team             | 15 min   |
| Sprint Planning      | Cada 2 semanas | PO + Team + Arch     | 2h       |
| Sprint Review        | Cada 2 semanas | Stakeholders + Team  | 1h       |
| Sprint Retrospective | Cada 2 semanas | Team                 | 1h       |
| Architecture Review  | Semanal        | Tech Lead + Arch     | 1h       |
| Security Review      | Quincenal      | Sec Lead + Team      | 30 min   |
| Dependency Update    | Mensual        | DevOps               | 1h       |
| Release Go/No-Go     | Por release    | PO + Tech Lead + Ops | 30 min   |

---

*Roadmap vivo — Actualizar en cada Sprint Planning. Fechas son estimaciones; scope fijo, tiempo variable. Cambios de scope = nuevo Issue + re-estimación.*