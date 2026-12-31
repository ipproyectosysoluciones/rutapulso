---
title: 0001 — Modular Monolith sobre Microservicios
owner: platform-team
sources:
  - docs/PAPER.md
  - apps/backend-go/
  - infrastructure/docker/
verified: 9f56310
status: accepted
---

# 0001. Modular Monolith sobre Microservicios

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, Engineering Manager
- **Affects:** apps/backend-go, deployment

## Context

RUTAPULSO es una plataforma multi-dominio (Fleet, Maintenance, Telemetry, Fuel, Tires, Inventory, CRM, Finance, Communications, Automation) que requiere:

- **Consistencia transaccional** entre dominios (ej: Maintenance consume Inventory, Fuel actualiza Efficiency, Telemetry dispara Maintenance)
- **Latencia baja** para operaciones críticas (telemetría ingestion < 200ms, maintenance order creation < 500ms)
- **Equipo pequeño inicialmente** (3-5 backend engineers) que no puede operar 10+ microservicios independientes
- **Deploy simplificado** para reducir overhead operacional
- **Testing integrado** más fácil que testing distribuido

Alternativa evaluada: **Microservicios** (un servicio por dominio, comunicación gRPC/REST, DB por servicio).

## Decision

**We will implement a Modular Monolith architecture** with the following characteristics:

1. **Single deployable unit** (Docker image: Go) containing all domain services
2. **Logical module boundaries** enforced by Go packages (`internal/<domain>/`)
3. **Shared database (PostgreSQL)** with **schema-per-tenant** isolation and **RLS** for multi-tenancy
4. **In-process communication** for domain interactions (direct function calls, shared kernel)
5. **Async events via NATS JetStream** for cross-module decoupling where needed (audit, notifications, eventual consistency)
6. **Clear module APIs** (interfaces/ports) to enable future extraction if needed

### Module Structure (Go)

```
apps/backend-go/internal/
├── fleet/
│   ├── domain/           # Entities, Value Objects, Domain Events
│   ├── application/      # Use Cases (Commands/Queries)
│   ├── infrastructure/   # Repositories, SQLC, External Adapters
│   └── interfaces/       # Ports (Repository interfaces)
├── maintenance/
├── telemetry/
├── fuel/
├── tires/
├── inventory/
├── crm/
├── finance/
├── auth/
├── shared/               # Kernel: errors, pagination, correlation, events, tenant
└── platform/             # Build tags (linux/darwin/windows)
```

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **Microservicios (1 por dominio)** | Overhead operacional alto para equipo pequeño; latencia red entre servicios; complejidad transaccional (sagas); testing distribuido difícil; deployment coordination |
| **Monolito tradicional (sin módulos)** | Acoplamiento fuerte; difícil extraer servicios después; testing unitario complicado; ownership confuso |
| **Serverless (Lambda/Cloud Functions)** | Cold starts inaceptables para telemetría/real-time; vendor lock-in; debugging difícil; costos impredecibles a escala |
| **Service Mesh + Microservicios** | Complejidad infra excesiva para fase inicial; sidecar overhead; requiere expertise Istio/Linkerd |

## Consequences

### Good
- **Deploy simple:** 1 imagen Docker, 1 helm chart
- **Testing integrado:** Fácil testear flujos cross-domain (Maintenance → Inventory → Finance)
- **Transacciones ACID:** Cross-domain operations en misma transacción DB cuando necesario
- **Latencia mínima:** In-process calls para operaciones críticas
- **Desarrollo ágil:** Un repo, un pipeline, rollback atómico
- **Extractable:** Module boundaries bien definidos permiten migración futura a microservicios si la escala lo exige

### Bad
- **Scaling granular:** Todo el monolith escala junto (mitigado: HPA por CPU/Memory + read replicas)
- **Failure domain:** Bug en un módulo puede tumbar todo (mitigado: circuit breakers, graceful degradation, health checks por módulo)
- **Team autonomy:** Requiere coordinación para cambios cross-cutting (mitigado: RFC process, shared kernel ownership)

### Follow-ups
- [ ] Definir `shared/kernel` contracts estables (errors, pagination, correlation, tenant context)
- [ ] Implementar module health checks endpoints (`/health/module/{fleet|maintenance|...}`)
- [ ] Documentar criterios de extracción futura (traffic volume, team size, deployment frequency)
- [ ] Configurar CI para validar module boundaries (no cyclic imports, interface compliance)

## Related
- [ADR-0002](0002-go-ts-backend.md): Go backend (legacy ADR - current is Go-only)
- [ADR-0003](0003-multi-tenancy-schema.md): Multi-tenancy por schema (PostgreSQL)
- [ADR-0005](0005-cqrs-complex-domains.md): CQRS en dominios complejos