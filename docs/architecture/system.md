---
title: Architecture — System Overview
owner: platform-team
sources:
  - docs/PAPER.md
  - docs/PRD.md
  - apps/frontend/
  - apps/backend-go/
  - infrastructure/docker/
verified: 9f56310
status: current
---

# System Overview

## High-Level Architecture

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        Web["Web App (Angular 18 PWA)\nTypeScript, TanStack Router/Query\nTailwind 4, Angular Material"]
        Mobile["Mobile App (Capacitor 6 / Tauri 2)\niOS (WKWebView) / Android (WebKit)\nPlugins: Camera, GPS, Bluetooth, Push\nBiometric Auth, Deep Links"]
        Desktop["Desktop App (Tauri 2)\nWindows (WebView2) / macOS (WebKit) / Linux (WebKit)\nSystem Tray, Auto-updater, Native Menus"]
    end

    subgraph Edge["Edge / Ingress"]
        CF["Cloudflare\nCDN + WAF + DDoS + Bot Mgmt\nTLS 1.3 Termination\nRate Limiting + Geo-blocking"]
    end

    subgraph Gateway["API Gateway Layer"]
        GW["API Gateway (Go)\nRouting, Auth Validation, Rate Limit\nRequest/Response Transform\nProxy to Core Services"]
    end

    subgraph CoreServices["Core Domain Services (Go)"]
        FleetSvc["Fleet Service\ngRPC + REST\nVehicle, Driver, Assignment\nDocument Tracker"]
        MaintSvc["Maintenance Service\ngRPC + REST\nPlans, Orders, Checklists\nWorkshops, Alerts"]
        TelemetrySvc["Telemetry Service\ngRPC + REST\nIngestion (TCP/UDP/MQTT/HTTP)\nProcessing, Alerts, Geofences"]
        FuelSvc["Fuel Service\ngRPC + REST\nTransactions, Cards, Efficiency\nProvider Integrations"]
        TiresSvc["Tires Service\ngRPC + REST\nInventory, Pressure, Rotation\nTPMS Integration"]
        InventorySvc["Inventory Service\ngRPC + REST\nParts, Stock, Purchases\n3-way Matching"]
        CRMSvc["CRM Service\ngRPC + REST\nCustomers, Workshops, Quotes\nE-Invoicing (CO/CL/MX/AR)"]
        FinanceSvc["Finance Service\ngRPC + REST\nAccounts, Budget, Treasury\nMulti-currency, Compliance"]
        AuthSvc["Auth Service\ngRPC + REST\nOIDC, RBAC/ABAC, Sessions\nAudit Log, Impersonation"]
    end

    subgraph Data["Data Layer"]
        PG[("PostgreSQL 16\nMulti-tenant (Schema-per-tenant)\nRLS Enabled\nExtensions: PostGIS, TimescaleDB,\nuuid-ossp, pgcrypto, citext, pg_cron")]
        TSDB[("TimescaleDB\nTelemetry Hypertable\nReadings, Events, Trips\nContinuous Aggregates\nCompression + Retention")]
        Redis[("Redis 7 Cluster\nCache + Sessions + Pub/Sub\nStreams (Queues)\nRate Limiting Counters")]
        NATS[("NATS JetStream\nEvent Streaming\nStreams: Domain Events\nTelemetry, Commands\nConsumer Groups + Ack")]
        Vault[("HashiCorp Vault\nTransit (Field Encryption)\nKV v2 (Static Secrets)\nDatabase (Dynamic Creds)\nPKI (mTLS Certs)")]
        S3[("Object Storage (R2/S3/MinIO)\nDocuments, Backups\nTelemetry Archive\nVersioned + Encrypted")]
    end

    subgraph Observability["Observability Stack"]
        Otel["OpenTelemetry Collector\nTraces + Metrics + Logs\nOTLP Export"]
        Tempo[("Grafana Tempo\nDistributed Traces\nSampling 10% (100% errors)\nRetention 30d")]
        Mimir[("Grafana Mimir\nMetrics (PromQL)\nRetention 13 months\nRules + Alerting")]
        Loki[("Grafana Loki\nStructured Logs (JSON)\nLabels: svc, env, tenant, level\nRetention 90d")]
        Grafana["Grafana\nDashboards + Alerting\nGolden Signals per Service\nBusiness Metrics"]
    end

    subgraph External["External Systems"]
        Keycloak["Keycloak / Authentik\nOIDC Provider\nMFA (TOTP, WebAuthn, Push)\nRealm: rutapulso"]
        MetaWA["Meta Business API\nWhatsApp Official\nHSM Templates\nConversation Pricing"]
        Baileys["Baileys (WhatsApp Web)\nWebSocket Multi-device\nFree Tier\nSession Persistence"]
        Telegram["Telegram Bot API\nWebhook + Polling\nBot API + TDLib\nChannels/Groups/Mini Apps"]
        EmailProv["Resend / SendGrid / SMTP\nTemplates MJML/React Email\nTracking: Open/Click/Bounce\nQueue + Retry"]
        PushProv["FCM / APNs / VAPID\nWeb Push + Mobile Push\nSegmentation + Actions"]
        FuelAPI["Fuel Providers APIs\nTerpel, Primax, Shell\nExxon, YPF, Raízen, Copec\nREST / SFTP / Email Parsing"]
        GovAPI["Gov Facturación APIs\nDIAN (CO) / SII (CL)\nSAT/PAC (MX) / AFIP (AR)\nCertificados Digitales"]
        n8nExt["n8n Self-Hosted (K8s)\nHA + Queue Mode\nVault Creds + OIDC SSO\nCustom Nodes RUTAPULSO"]
    end

    %% Connections
    Web --> CF
    Mobile --> CF
    Desktop --> CF
    CF --> GW
    GW --> FleetSvc
    GW --> MaintSvc
    GW --> TelemetrySvc
    GW --> FuelSvc
    GW --> TiresSvc
    GW --> InventorySvc
    GW --> CRMSvc
    GW --> FinanceSvc
    GW --> AuthSvc

    FleetSvc --> PG
    FleetSvc --> Redis
    FleetSvc --> NATS
    MaintSvc --> PG
    MaintSvc --> Redis
    MaintSvc --> NATS
    TelemetrySvc --> TSDB
    TelemetrySvc --> NATS
    TelemetrySvc --> Redis
    FuelSvc --> PG
    FuelSvc --> Redis
    FuelSvc --> NATS
    TiresSvc --> PG
    TiresSvc --> Redis
    TiresSvc --> NATS
    InventorySvc --> PG
    InventorySvc --> Redis
    InventorySvc --> NATS
    CRMSvc --> PG
    CRMSvc --> Redis
    CRMSvc --> NATS
    CRMSvc --> S3
    FinanceSvc --> PG
    FinanceSvc --> Redis
    FinanceSvc --> NATS
    AuthSvc --> PG
    AuthSvc --> Redis
    AuthSvc --> Vault
    AuthSvc --> Keycloak

    Otel --> Tempo
    Otel --> Mimir
    Otel --> Loki
    Tempo --> Grafana
    Mimir --> Grafana
    Loki --> Grafana

    FleetSvc -.-> Otel
    MaintSvc -.-> Otel
    TelemetrySvc -.-> Otel
    FuelSvc -.-> Otel
    TiresSvc -.-> Otel
    InventorySvc -.-> Otel
    CRMSvc -.-> Otel
    FinanceSvc -.-> Otel
    AuthSvc -.-> Otel
    GW -.-> Otel
```

## Technology Stack Summary

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Frontend Framework** | Angular | 18+ | Enterprise-ready, DI nativo, señales, zoneless |
| **State/Server State** | TanStack Query + TanStack Router | 5+ | Cache inteligente, optimistic updates, type-safe routing |
| **UI Components** | Angular Material + Tailwind CSS 4 | Latest | Design system coherente, utilidad-first |
| **PWA/Offline** | @angular/service-worker + Workbox | Native | Background sync, push notifications |
| **Mobile** | Capacitor | 6+ | Acceso nativo, iOS/Android desde mismo codebase |
| **Desktop** | Tauri | 2+ | Acceso nativo, WebView del OS, binarios ~5MB |
| **Backend Language** | Go | 1.22+ | Performance, concurrencia nativa, deploy simple |
| **Database** | PostgreSQL | 16+ | Multi-tenant, JSONB, PostGIS (geo), extensiones |
| **Time-Series DB** | TimescaleDB | Latest | Telemetría series temporales (1M+ readings/min) |
| **ORM/Query Builder** | sqlc + pgx (Go) | Latest | Type-safe SQL, migraciones versionadas |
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

## Data Flow Patterns

### 1. Command Flow (Write Path)
```
Client → Cloudflare → API Gateway → Domain Service → PostgreSQL → NATS Event → Downstream Services
```

### 2. Query Flow (Read Path)
```
Client → Cloudflare → API Gateway → Domain Service → PostgreSQL/Redis Cache → Response
```

### 3. Event Flow (Async)
```
Domain Service → NATS JetStream → Consumers (Services, n8n, Analytics) → Processing
```

### 4. Telemetry Ingestion
```
Device → TCP/UDP/MQTT/HTTP → Ingestion API → NATS → TimescaleDB + Processors → Alerts
```

### 5. File Upload
```
Client → Cloudflare → API Gateway → S3/MinIO (Presigned URL) → Metadata to PostgreSQL
```

## Security Architecture

### Defense in Depth Layers

| Layer | Controls | Tools |
|-------|----------|-------|
| **Network** | VPC, Security Groups, WAF, DDoS Protection | AWS/GCP/Azure, Cloudflare |
| **Application** | Secure SDLC, SAST/DAST, WAF, Rate Limiting | GitHub Actions, Trivy, OWASP ZAP |
| **Data** | AES-256 Encryption, RLS, Tokenization, DLP | PostgreSQL TDE, Vault, OpenTelemetry |
| **Identity** | OIDC, MFA, RBAC/ABAC, Zero Trust | Keycloak, SPIFFE, OPA |
| **Operations** | Immutable Logs, SIEM, Incident Response | Grafana Loki, Falco, Runbooks |

### Zero Trust Network
```
Internet → Cloudflare (DDoS, WAF, Bot Mgmt) → TLS 1.3 → mTLS (SPIFFE) → Service Mesh (Istio/Linkerd) → mTLS + OPA → Services
```

### Encryption Standards

| State | Algorithm | Key Management | Rotation |
|-------|-----------|----------------|----------|
| **At Rest (DB)** | AES-256-GCM (PostgreSQL TDE) | HashiCorp Vault (Transit) | 90 days |
| **At Rest (Backups)** | AES-256-GCM (S3 SSE-C) | Vault + KMS (AWS/GCP/Azure) | 90 days |
| **In Transit (Internal)** | TLS 1.3 + mTLS (SPIFFE/SPIRE) | SPIRE (X.509 SVIDs) | 24h (auto) |
| **In Transit (External)** | TLS 1.3 (Cloudflare) | Let's Encrypt / ACME | 90 days |
| **Sensitive Fields (PII)** | AES-256-GCM (App-level) | Vault (Per-tenant DEK) | 30 days |
| **Secrets** | Vault Transit / Cloud KMS | Vault (Dynamic secrets) | Per policy |

## Multi-Tenancy Architecture

### Schema-per-Tenant (PostgreSQL)
```
PostgreSQL Cluster
├── public schema (shared catalogs)
│   ├── tenants
│   ├── users (platform)
│   ├── countries
│   ├── currencies
│   ├── vehicle_types
│   ├── units_of_measure
│   └── maintenance_templates
│
├── tenant_<uuid_1> schema (Tenant A)
│   ├── vehicles
│   ├── maintenance_orders
│   └── ...
│
├── tenant_<uuid_2> schema (Tenant B)
│   └── ...
│
└── tenant_<uuid_N> schema (Tenant N)
    └── ...
```

### Tenant Context Injection
```go
// Middleware extracts tenant_id from JWT/Header
// Sets PostgreSQL session variables:
SET LOCAL app.current_tenant = 'tenant-uuid';
SET LOCAL search_path = tenant_<uuid>, public;
```

### Row Level Security (RLS)
```sql
-- Enabled on ALL tenant tables
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- Policy: Only current tenant's data
CREATE POLICY tenant_isolation ON vehicles
  USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Super-admin bypass (audited)
CREATE POLICY super_admin_bypass ON vehicles
  USING (current_setting('app.bypass_rls', true)::boolean = true);
```

## Deployment Architecture

### Kubernetes Topology (Production)
```
Cloud Provider (AWS/GCP/Azure)
├── VPC (Multi-AZ)
│   ├── Public Subnets (NAT Gateway, ALB)
│   ├── Private Subnets (EKS/GKE Nodes, RDS, ElastiCache)
│   └── Data Subnets (RDS, ElastiCache, DocumentDB)
│
├── EKS/GKE Cluster
│   ├── System Node Group (t3.medium, 3 AZs)
│   ├── App Node Group (m6i.xlarge, 3-20 nodes, ASG)
│   └── Data Node Group (r6g.xlarge, 3 AZs, Stateful)
│
├── Managed Services
│   ├── RDS PostgreSQL 16 (Multi-AZ, Read Replicas, TimescaleDB)
│   ├── ElastiCache Redis 7 (Cluster Mode, 3 Shards, Multi-AZ)
│   ├── NATS JetStream (Self-managed on K8s, 3 Node Cluster)
│   ├── HashiCorp Vault (HA Raft 3 nodes, Auto-unseal KMS)
│   └── S3/R2/MinIO (Versioning, Encryption, Cross-region Replication)
│
└── Observability (Grafana Cloud / Self-hosted)
    ├── Tempo (Traces)
    ├── Mimir (Metrics)
    ├── Loki (Logs)
    └── Grafana (Dashboards + Alerting)
```

### Namespace Organization
```yaml
namespaces:
  - name: rutapulso-system
    labels: { environment: prod, team: platform }
  - name: rutapulso-platform
    labels: { environment: prod, team: platform }
  - name: rutapulso-tenant-<uuid>
    labels: { environment: prod, team: platform, tenant: "<uuid>" }
  - name: monitoring
    labels: { environment: prod, team: platform }
  - name: ingress-nginx
    labels: { environment: prod, team: platform }
  - name: cert-manager
    labels: { environment: prod, team: platform }
  - name: external-secrets
    labels: { environment: prod, team: platform }
```

## CI/CD Pipeline

### CI Pipeline (GitHub Actions)
```
Push/PR → Lint → Typecheck → Unit Tests → Integration Tests → E2E Tests → Build → Security Scan → Docker Push → Helm Publish → ArgoCD Detect
```

### CD Pipeline (ArgoCD GitOps)
```
ArgoCD → Dev (Auto-sync) → Staging (Manual Promote) → Prod (Manual Promote + Canary)
```

### Progressive Delivery (Argo Rollouts)
```
Canary: 10% → 5min → Analysis (Success Rate) → 30% → 10min → Analysis (Latency P99) → 50% → 10min → 100%
Analysis: Success Rate ≥ 99.5%, Latency P99 ≤ 500ms, Error Rate ≤ 1%
Auto-rollback: SLO breach > 5min
```

## Observability Stack

### Four Golden Signals (per service)
| Signal | Metric | Alert |
|--------|--------|-------|
| **Latency** | `http_request_duration_seconds` (histogram) | P99 > SLO por 5min |
| **Traffic** | `http_requests_total` (counter) | Drop > 50% baseline |
| **Errors** | `http_requests_total{code=~"5.."}` (counter) | Error rate > 1% por 5min |
| **Saturation** | `container_cpu_usage_seconds_total`, `container_memory_usage_bytes` | > 80% por 10min |

### Dashboards Required
| Dashboard | Key Panels | Audience |
|-----------|------------|----------|
| **Service Overview** | Golden signals, RED metrics, Deployment markers | On-call, SRE |
| **Business Metrics** | Vehículos activos, OTs completadas, Tanqueos, Facturas, Ingresos | Product, Management |
| **Tenant Health** | Por tenant: API latency, Error rate, Usuarios activos, Data freshness | Support, CSM |
| **Telemetry Pipeline** | Ingestion rate, Processing lag, Alert throughput, Device online % | Platform, Ops |
| **Database** | Connections, Query latency, Lock waits, Replication lag, Storage | DBA, Platform |
| **Security** | Auth failures, WAF blocks, Rate limit hits, Cert expiry, Vault access | SecOps, CISO |

### Alerting Tiers
| Tier | SLA Detection | Canales | Ejemplos |
|------|---------------|---------|----------|
| **P1 (Page)** | 1 min | PagerDuty (SMS/Call), Slack #sec-ops | API down, DB unavailable, Telemetry ingestion stopped, Data breach |
| **P2 (Ticket)** | 5 min | Slack #platform-ops, Email | Latency degradation, Job queue backup, Cert expiry < 30d, High error rate |
| **P3 (Log)** | 15 min | Slack #platform-logs | Failed login spikes, Validation errors, Deprecated API usage, Config drift |

## Disaster Recovery

### RTO/RPO Targets
| Component | RTO | RPO | Strategy |
|-----------|-----|-----|----------|
| **PostgreSQL (RDS)** | < 5 min | < 1 min | Multi-AZ + Read Replicas + PITR |
| **TimescaleDB** | < 10 min | < 5 min | Continuous Aggregates + Compression + Cross-region replica |
| **Redis** | < 2 min | < 1 min | Cluster replication + AOF + RDB snapshots |
| **NATS JetStream** | < 5 min | 0 | Stream replication (3 nodes) + File storage |
| **Vault** | < 5 min | 0 | HA Raft (3 nodes) + Auto-unseal + Snapshot |
| **Object Storage** | < 1 min | 0 | Cross-region replication + Versioning |
| **Kubernetes State** | < 10 min | 0 | Velero backups (daily) + GitOps (ArgoCD) |

### Velero Backup Schedule
```yaml
# Daily full backup at 2 AM UTC
apiVersion: velero.io/v1
kind: Schedule
metadata:
  name: daily-backup
  namespace: velero
spec:
  schedule: "0 2 * * *"
  template:
    includedNamespaces:
      - rutapulso-system
      - rutapulso-platform
      - monitoring
      - ingress-nginx
      - cert-manager
      - external-secrets
    storageLocation: default
    ttl: 720h  # 30 days
---
# Daily tenant backup at 3 AM UTC
apiVersion: velero.io/v1
kind: Schedule
metadata:
  name: tenant-backup
  namespace: velero
spec:
  schedule: "0 3 * * *"
  template:
    labelSelector:
      matchLabels:
        team: platform
    storageLocation: default
    ttl: 720h
```

## Rollback Procedure
```bash
# 1. ArgoCD Rollback (instantáneo)
argocd app rollback rutapulso-fleet-service <REVISION>

# 2. Via UI: ArgoCD → Application → History → Rollback

# 3. Si rollback falla: Blue-Green manual
#    - Deploy versión anterior a namespace paralelo
#    - Switch Ingress/Service selector
#    - Validar health checks
#    - Deprecar versión fallida

# 4. Database Rollback (si migración problemática)
#    - RDS: Restore to point-in-time (PITR)
#    - O: Ejecutar migración .down.sql manualmente
#    - Validar integridad datos
```

## Compliance & Certifications

| Standard | Status | Scope | Next Audit |
|----------|--------|-------|------------|
| **ISO 27001** | In Progress | ISMS Completo | Q3 2025 |
| **SOC 2 Type II** | Planned | Security, Availability, Confidentiality | Q4 2025 |
| **PCI DSS SAQ A** | Aplicable | Solo si procesa pagos directos | Anual |
| **GDPR** | Compliant | Data processing, DPA, SCC | Continuo |
| **Ley 1581 (CO)** | Compliant | Habeas Data, ARCO, Brechas | Continuo |
| **Ley 19.628 (CL)** | Compliant | Protección Vida Privada | Continuo |
| **LFPDPPP (MX)** | Compliant | Aviso Privacidad, ARCO | Continuo |
| **Ley 25.326 (AR)** | Compliant | Protección Datos Personales | Continuo |

## Key Decisions (ADRs)

| ADR | Decision | Status |
|-----|----------|--------|
| ADR-0001 | Modular Monolith sobre Microservicios | ✅ Aceptado |
| ADR-0002 | Go backend (legacy ADR - current is Go-only) | ✅ Aceptado |
| ADR-0003 | Multi-tenancy por schema (PostgreSQL) | ✅ Aceptado |
| ADR-0004 | Event Sourcing para telemetría y auditoría | 🟡 En evaluación |
| ADR-0005 | CQRS en dominios complejos (Mantenimiento, Finanzas) | ✅ Aceptado |
| ADR-0006 | Offline-first con TanStack Query + IndexedDB | ✅ Aceptado |
| ADR-0007 | Baileys + Meta Business API como dual provider WhatsApp | ✅ Aceptado |
| ADR-0008 | n8n self-hosted para automatizaciones | ✅ Aceptado |
| ADR-0009 | Angular 18+ con señales y zoneless | ✅ Aceptado |
| ADR-0010 | pnpm workspaces + Turborepo para monorepo | ✅ Aceptado |

---

*Documento vivo — Actualizar en cada cambio arquitectónico significativo. Versión sincronizada con PRD specs S1-S15 y PAPER.*