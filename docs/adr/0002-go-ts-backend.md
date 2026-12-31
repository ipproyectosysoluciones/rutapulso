---
title: 0002 — Go para Backend (Legacy: Go + TypeScript)
owner: platform-team
sources:
  - apps/backend-go/
  - docs/PAPER.md
verified: 9f56310
status: accepted
---

# 0002. Go para Backend Core, TypeScript para API Gateway/BFF (Legacy)

- **Status:** accepted (legacy - current architecture is Go-only)
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, Backend Engineers
- **Affects:** apps/backend-go, deployment

> **Note:** This ADR documents the original polyglot decision. The current implementation uses **Go-only** for all backend services including the API Gateway. The TypeScript services (BFF, Communications, Automation) were not implemented. This ADR is kept for historical context.

## Context

RUTAPULSO requería originalmente dos perfiles de backend distintos:

1. **Core Domain Services** (Fleet, Maintenance, Telemetry, Fuel, Tires, Inventory, CRM, Finance, Auth):
   - Alta performance, concurrencia nativa
   - Lógica de negocio compleja, reglas de dominio
   - Procesamiento de telemetría (1M+ readings/min)
   - Transacciones ACID, consistencia fuerte
   - Larga vida, estabilidad crítica

2. **API Gateway / BFF / Communications / Automation** (planificado pero no implementado):
   - Agregación de APIs, transformación request/response
   - Integración con proveedores externos (WhatsApp, Telegram, Email, Gov APIs)
   - Webhooks ingress, rate limiting, auth validation
   - GraphQL opcional para queries flexibles
   - Cambios frecuentes, experimentación rápida
   - Compartir tipos con Frontend (TypeScript)

## Decision (Original)

**We will use a polyglot backend: Go for Core Domain Services, TypeScript (Fastify) for API Gateway, BFF, Communications, and Automation.**

### Go Services (Core Domains) - IMPLEMENTED

| Servicio | Responsabilidad | Por qué Go |
|----------|-----------------|------------|
| `fleet-service` | Vehicle, Driver, Assignment, Documents | CRUD alto volumen, transacciones |
| `maintenance-service` | Plans, Orders, Checklists, Workshops | Lógica compleja, CQRS, eventos |
| `telemetry-service` | Ingestion (TCP/UDP/MQTT/HTTP), Processing, Alerts | **Concurrencia nativa, 1M+ req/min**, low latency |
| `fuel-service` | Transactions, Cards, Efficiency, Providers | Transacciones, reconciliación |
| `tires-service` | Inventory, Pressure, Rotation, TPMS | Cálculos, alertas tiempo real |
| `inventory-service` | Parts, Stock, Purchases, 3-way matching | Transacciones complejas |
| `crm-service` | Customers, Workshops, Quotes, E-invoicing | Lógica fiscal multi-país |
| `finance-service` | Accounts, Budget, Treasury, Multi-currency | Precisión decimal, contabilidad |
| `auth-service` | OIDC, RBAC/ABAC, Sessions, Audit | Seguridad, performance, crypto |

**Go Stack:** Go 1.22+, sqlc + pgx, NATS JetStream, OpenTelemetry, Viper config, table-driven tests.

### TypeScript Services (Gateway/BFF/Comms/Automation) - NOT IMPLEMENTED

| Servicio | Responsabilidad | Por qué TypeScript |
|----------|-----------------|-------------------|
| `api-gateway` | Routing, Auth validation, Rate limit, Aggregation, gRPC-Gateway | Shared types con Frontend, middleware ecosystem |
| `bff-service` | Endpoints agregados por feature, GraphQL (Strawberry) | Type-safe frontend contracts, flexible queries |
| `comms-service` | WhatsApp (Baileys+Meta), Telegram, Email, Push, SMS | **Ecosystem JS/TS nativo** para proveedores, webhooks |
| `automation-service` | n8n embedded/external, Custom nodes, Workflow engine | **n8n es TypeScript**, custom nodes en TS |

## Current State (2026)

The API Gateway is implemented in **Go** (`apps/backend-go/cmd/api-gateway/`) using Chi and `httputil.ReverseProxy`. Communications and Automation are handled via external n8n and direct integrations from Core Services.

## Alternatives Considered (Historical)

| Option | Why Not |
|--------|---------|
| **Solo Go** | Communications/Automation requieren librerías JS/TS nativas (Baileys, n8n nodes, Telegram bots); GraphQL ecosystem más maduro en TS; Shared types con Frontend |
| **Solo TypeScript/Node** | Telemetry ingestion requiere concurrencia masiva (1M+ readings/min) donde Go supera a Node; CPU-bound tasks (crypto, compression); Single-threaded event loop limita throughput; Type safety en runtime vs compile-time |
| **Rust para Core** | Curva de aprendizaje alta; equipo conoce Go; compile times más lentos; ecosystem maduro pero menor que Go para web services |
| **Java/Kotlin (Spring Boot)** | Overhead memoria/JVM; startup lento; equipo no tiene expertise; verbose para domain modeling |

## Consequences

### Good
- **Right tool for the job:** Go para performance/concurrencia
- **Single runtime:** Simplified operations, one toolchain, one base image
- **Migration path:** Módulos Go extraíbles a microservicios independientes si escala lo exige

### Bad
- **Communications/Automation integration:** Requires external services (n8n) or Go implementations of webhook handlers
- **Shared types with Frontend:** Must generate TypeScript types from OpenAPI/gRPC definitions

### Follow-ups
- [ ] Configurar **OpenTelemetry** con propagación de `traceparent` / `tracestate` en gRPC + HTTP headers
- [ ] Documentar **API Contracts** entre Gateway (Go) y Core Services (Go) via gRPC + gRPC-Gateway
- [ ] CI pipeline que valide: Go (`go vet`, `golangci-lint`, tests)

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [ADR-0003](0003-multi-tenancy-schema.md): Multi-tenancy por schema
- [ADR-0010](0010-pnpm-turborepo.md): pnpm + Turborepo