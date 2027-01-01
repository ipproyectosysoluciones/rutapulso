---
title: Arquitectura — Requisitos No Funcionales (NFRs)
owner: platform-team
sources:
  - docs/PAPER.md
  - docs/PRD.md
  - docs/SECURITY.md
  - infrastructure/docker/
  - .github/workflows/**
verified: 9f56310
status: current
---

# Requisitos No Funcionales (NFRs)

## Disponibilidad

| Métrica | Objetivo | Ventana | Medición |
|---------|----------|---------|----------|
| **API Availability** | 99.9% | 30 días | Uptime checks (health endpoints) |
| **Telemetry Ingestion** | 99.95% | 1 hora | Lecturas recibidas vs enviadas |
| **WebSocket Delivery** | 99.95% | 1 hora | Mensajes entregados / intentados |
| **Push Notification Delivery** | 99% | 24 horas | Acknowledged / Sent |
| **Background Job Success** | 99.5% | 24 horas | Jobs completados / encolados |
| **Data Durability** | 99.999999999% (11 nines) | Continua | Backups + Replicación cross-region |

### Estrategias de Alta Disponibilidad

- **Multi-AZ Deployment:** Todos los managed services (RDS, ElastiCache, EKS nodes) en 3 AZs
- **Stateless Services:** Horizontal scaling via HPA (CPU > 70%, Memory > 80%, Custom metrics)
- **Circuit Breakers:** Resilience4j / go-breaker en todas las llamadas inter-servicio
- **Retry Policies:** Exponential backoff (base 100ms, max 10s, jitter ±25%)
- **Timeouts:** 5s default (configurable per endpoint), 30s para operaciones batch
- **Bulkheads:** Pool isolation por tenant (database connections, NATS consumers)
- **Graceful Degradation:** Read-only mode si escribe falla, cache stale si Redis caído

## Rendimiento (Latencia)

| Operación | P50 | P95 | P99 | Ventana |
|-----------|-----|-----|-----|---------|
| **REST API (CRUD simple)** | < 50ms | < 200ms | < 500ms | 5 min |
| **REST API (Queries complejas)** | < 100ms | < 300ms | < 800ms | 5 min |
| **gRPC (Interno)** | < 10ms | < 50ms | < 100ms | 5 min |
| **Telemetry Ingestion** | < 50ms | < 100ms | < 200ms | 5 min |
| **WebSocket Message** | < 20ms | < 50ms | < 100ms | 1 min |
| **Database Query (OLTP)** | < 5ms | < 20ms | < 50ms | 5 min |
| **Database Query (OLAP/Analytics)** | < 500ms | < 2s | < 5s | 5 min |
| **Authentication (Token validation)** | < 5ms | < 15ms | < 30ms | 5 min |
| **Authorization (OPA decision)** | < 3ms | < 10ms | < 25ms | 5 min |

### Optimizaciones Implementadas

- **Connection Pooling:** PgBouncer (transaction mode) + pgx pool (Go)
- **Query Optimization:** Índices compuestos con `tenant_id` primero, `EXPLAIN ANALYZE` en CI
- **Caching:** Redis para catálogos, sesiones, rate limits; TTL 5min-1h según volatilidad
- **Pagination:** Cursor-based (opaco) para listas grandes, offset solo legacy
- **Compression:** gzip/br para responses > 1KB, protobuf para gRPC
- **CDN:** Cloudflare para assets estáticos, cache HTML 1h, API no cacheable

## Escalabilidad

| Dimensión | Target | Estrategia |
|-----------|--------|------------|
| **Tenants** | 1,000+ | Schema-per-tenant, shared catalogs, namespace isolation K8s |
| **Vehículos por tenant** | 10,000+ | Particionado por tenant, índices optimizados, read replicas |
| **Lecturas telemetría/min** | 1,000,000+ | TimescaleDB hypertable, continuous aggregates, compression |
| **Usuarios concurrentes** | 5,000+ | Stateless services, HPA, WebSocket connection pooling |
| **Workflows n8n/día** | 100,000+ | Queue mode (Redis), workers escalables, dead letter queue |
| **Mensajes WA/Email/día** | 500,000+ | Provider abstraction, rate limiting, batch sending, retry |

### Límites y Cuotas

```yaml
# Rate Limits (por tenant/IP)
rate_limits:
  api_default: 1000 req/min
  auth_login: 10 req/min/IP
  auth_register: 5 req/min/IP
  telemetry_ingest: 1000 req/min/device
  websocket_connections: 100/tenant
  push_notifications: 1000/min/tenant
  email_send: 500/min/tenant
  whatsapp_template: 100/min/tenant
  n8n_executions: 1000/min/tenant

# Resource Quotas (K8s per tenant namespace)
resource_quotas:
  cpu: "4"
  memory: "8Gi"
  pods: "20"
  services: "10"
  secrets: "50"
  configmaps: "20"
  persistentvolumeclaims: "5"
```

## Seguridad

| Control | Implementación | Verificación |
|---------|----------------|--------------|
| **Cifrado en reposo** | AES-256-GCM (PostgreSQL TDE, S3 SSE-C, Vault Transit) | Audit trimestral |
| **Cifrado en tránsito** | TLS 1.3 (externo), mTLS SPIFFE (interno) | Cert expiry monitoring |
| **Autenticación** | OIDC (Keycloak), MFA obligatorio (TOTP/WebAuthn/Push), JWT 15min + Refresh rotation | Pen test anual |
| **Autorización** | RBAC + ABAC (OPA), RLS PostgreSQL, Tenant isolation | AuthZ tests en CI |
| **Gestión secretos** | Zero hardcoded, Vault (KV, Database, Transit, PKI), Rotation automática | TruffleHog + GitLeaks en CI |
| **Auditoría** | Log inmutable (append-only PG + NATS), Correlation ID, 7 años retención | Log integrity verification |
| **Protección datos** | Field-level encryption (PII), Pseudonimización logs, Derecho al olvido API | DPIA trimestral |
| **Supply Chain** | SBOM (Syft), SCA (Trivy, DepCheck), Pin versions, SLSA Level 3 target | Daily scans, Renovate |

### Clasificación de Datos

| Nivel | Ejemplos | Controles |
|-------|----------|-----------|
| **Público** | Landing page, docs, blog | Ninguno especial |
| **Interno** | Arquitectura, roadmap, métricas agregadas | RBAC, no exposición externa |
| **Confidencial** | Código fuente, configs, infraestructura | RBAC, MFA, Audit log, Vault |
| **Restringido (PII/Financiero)** | Datos personales, financieros, credenciales, claves | Field encryption, RLS, DLP, Acceso just-in-time, Retención legal |

## Observabilidad

### Four Golden Signals (por servicio)

| Señal | Métrica | Alerta |
|-------|---------|--------|
| **Latency** | `http_request_duration_seconds` (histogram) | P99 > SLO por 5min |
| **Traffic** | `http_requests_total` (counter) | Drop > 50% baseline |
| **Errors** | `http_requests_total{code=~"5.."}` (counter) | Error rate > 1% por 5min |
| **Saturation** | `container_cpu_usage_seconds_total`, `container_memory_usage_bytes` | > 80% por 10min |

### Dashboards Requeridos

| Dashboard | Paneles Clave | Audiencia |
|-----------|---------------|-----------|
| **Service Overview** | Golden signals, RED metrics, Deployment markers | On-call, SRE |
| **Business Metrics** | Vehículos activos, OTs completadas, Tanqueos, Facturas, Ingresos | Product, Management |
| **Tenant Health** | Por tenant: API latency, Error rate, Active users, Data freshness | Support, CSM |
| **Telemetry Pipeline** | Ingestion rate, Processing lag, Alert throughput, Device online % | Platform, Ops |
| **Database** | Connections, Query latency, Lock waits, Replication lag, Storage | DBA, Platform |
| **Security** | Auth failures, WAF blocks, Rate limit hits, Cert expiry, Vault access | SecOps, CISO |

### Alerting Tiers

| Tier | SLA Detección | Canales | Ejemplos |
|------|---------------|---------|----------|
| **P1 (Page)** | 1 min | PagerDuty (SMS/Call), Slack #sec-ops | API down, DB unavailable, Telemetry ingestion stopped, Data breach |
| **P2 (Ticket)** | 5 min | Slack #platform-ops, Email | Latency degradation, Job queue backup, Cert expiry < 30d, High error rate |
| **P3 (Log)** | 15 min | Slack #platform-logs | Failed login spikes, Validation errors, Deprecated API usage, Config drift |

## Mantenibilidad

| Métrica | Objetivo | Herramienta |
|---------|----------|-------------|
| **Code Coverage (new code)** | ≥ 80% | Go: `go test -cover`, TS: `vitest --coverage` |
| **Technical Debt Ratio** | < 5% | SonarQube / CodeClimate |
| **Dependency Freshness** | 0 critical, < 5 high | Renovate, Trivy, OWASP DepCheck |
| **Build Time** | < 10 min | Turborepo cache, GitHub Actions |
| **Deploy Time** | < 5 min (canary) | Argo Rollouts, Helm |
| **MTTR (Mean Time To Recovery)** | < 30 min (P1), < 4h (P2) | Incident tracking |

### Standards de Código

- **Go:** `gofmt`, `golangci-lint` (strict), `govulncheck`, tests table-driven
- **TypeScript:** `eslint` (strict), `prettier`, `tsc --noEmit`, `vitest`, no `any`
- **Angular:** Standalone components, Signals, Zoneless, OnPush, Tailwind 4
- **Database:** `golang-migrate` / `Prisma Migrate`, reversible, idempotente, data migrations separadas
- **Git:** Conventional Commits, PR ≤ 400 líneas, Chained PRs, Merge commits (no squash)

## Portabilidad

| Aspecto | Implementación |
|---------|----------------|
| **Cloud Agnostic** | Terraform/OpenTofu multi-provider (AWS/GCP/Azure), K8s estándar, managed services opcionales |
| **Container Runtime** | Docker/OCI images, multi-arch (amd64/arm64), distroless base |
| **Service Mesh** | Istio/Linkerd opcional, mTLS via SPIFFE/SPIRE, sidecar-less option |
| **Data Portability** | Export JSON/CSV/PDF firmados, API abierta para migración, Backup restore tested |

## Compliance

| Regulación | País | Estado | Controles Clave |
|------------|------|--------|-----------------|
| **Ley 1581/2012** | Colombia | Compliant | Consentimiento explícito, ARCO, Oficial privacidad, Brechas 24h |
| **Ley 19.628 + 21.719** | Chile | Compliant | Consentimiento informado, Portabilidad, Delegado protección, Brechas 24h |
| **LFPDPPP** | México | Compliant | Aviso privacidad integral/simplificado, ARCO, Transferencias, Lineamientos 2025 |
| **Ley 25.326** | Argentina | Compliant | Consentimiento libre, ARCO, Registro AAIP, Brechas inmediata |
| **GDPR** | Internacional | Compliant | DPA, SCC, Derecho al olvido, Portabilidad, DPIA |
| **ISO 27001** | Global | En progreso | ISMS, Controles Anexo A, Auditoría interna |
| **SOC 2 Type II** | Global | Planificado | Security, Availability, Confidentiality |

## Decisiones Relacionadas

- [ADR-0001](../adr/0001-modular-monolith.md): Modular Monolith
- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant
- [ADR-0004](../adr/0004-event-sourcing-telemetry.md): Event Sourcing telemetry
- [ADR-0006](../adr/0006-offline-first.md): Offline-first
- [Security - Threat Model](../security/threat-model.md)
- [Security - Auth](../security/auth.md)