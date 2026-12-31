---
title: Arquitectura — Contenedores (C4 Nivel 2)
owner: platform-team
sources:
  - docs/PAPER.md
  - apps/frontend/**
  - apps/backend-go/**
  - infrastructure/docker/**
verified: 9f56310
status: current
---

# Contenedores (C4 Nivel 2)

## Despliegue en Producción

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        Web["Web App (Angular 18 PWA)\nTypeScript, TanStack Router/Query\nTailwind 4, Angular Material\nService Worker + IndexedDB"]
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

## Descripción de Contenedores

### Client Layer

| Contenedor | Tecnología | Responsabilidad | Comunicación |
|------------|------------|-----------------|--------------|
| **Web App** | Angular 18, TanStack Router/Query, Tailwind 4, PWA | UI principal, dashboards, formularios, mapas, offline-first | HTTPS → Cloudflare → API Gateway |
| **Mobile App** | Capacitor 6 (iOS/Android) / Tauri 2 (alternativa) | App nativa wrapper, acceso hardware (Bluetooth OBD-II, GPS background, Camera), Push nativo | HTTPS → Cloudflare → API Gateway |
| **Desktop App** | Tauri 2 (Windows/macOS/Linux) | App nativa desktop, system tray, auto-updater, menús nativos, WebView del OS | HTTPS → Cloudflare → API Gateway |

### Edge / Ingress

| Contenedor | Tecnología | Responsabilidad |
|------------|------------|-----------------|
| **Cloudflare** | CDN, WAF, DDoS, Bot Management | Terminación TLS 1.3, Rate limiting, Geo-blocking, IP Reputation, Bot Challenge, Cache estático |

### API Gateway Layer

| Contenedor | Tecnología | Responsabilidad |
|------------|------------|-----------------|
| **API Gateway (Go)** | Go 1.22+, Chi, httputil.ReverseProxy | Routing, Validación JWT, Rate limiting, Transformación request/response, Reverse proxy a Core Services |

### Core Domain Services (Go)

| Servicio | Dominio | Protocolos | Datos Principales |
|----------|---------|------------|-------------------|
| **Fleet Service** | Fleet Management | gRPC + REST | Vehicles, Drivers, Assignments, Documents, Fleets |
| **Maintenance Service** | Maintenance | gRPC + REST | Plans, Orders, Checklists, Tasks, Workshops, Alerts |
| **Telemetry Service** | Telemetry | gRPC + REST + TCP/UDP/MQTT | Devices, Readings (TSDB), Geofences, Trips, Events, DTCs |
| **Fuel Service** | Fuel Management | gRPC + REST | Transactions, Cards, Stations, Providers, Efficiency |
| **Tires Service** | Tire Management | gRPC + REST | Tires, Positions, Pressure Readings, Rotations, Retreads |
| **Inventory Service** | Parts & Inventory | gRPC + REST | Parts, Suppliers, Warehouses, Stock, POs, Movements |
| **CRM Service** | CRM Workshops/Customers | gRPC + REST | Customers, Workshops, Quotes, Invoices, Contracts, E-invoicing |
| **Finance Service** | Finance & Payments | gRPC + REST | Accounts, Journal Entries, Budgets, Treasury, Multi-currency |
| **Auth Service** | Auth & Security | gRPC + REST | Users, Roles, Permissions, Sessions, Audit Logs, Impersonation |

### Data Layer

| Almacén | Tecnología | Propósito |
|---------|------------|-----------|
| **PostgreSQL 16** | Multi-tenant (schema-per-tenant), RLS, Extensions | Datos transaccionales, catálogos, usuarios, auditoría |
| **TimescaleDB** | Hypertable `readings`, continuous aggregates, compression | Telemetría series temporales (1M+ readings/min) |
| **Redis 7 Cluster** | Cache, Sessions, Pub/Sub, Streams, Rate limiting | Sesiones, cache queries, colas, contadores |
| **NATS JetStream** | Streams, Consumer Groups, Acknowledgments | Eventos dominio, comandos, telemetría ingestion |
| **HashiCorp Vault** | Transit, KV v2, Database, PKI | Cifrado campos, secretos estáticos/dinámicos, mTLS certs |
| **Object Storage (R2/S3/MinIO)** | S3 API, Versioning, Encryption | Documentos, backups, telemetría histórica, archivos adjuntos |

### Observability Stack

| Componente | Tecnología | Propósito |
|------------|------------|-----------|
| **OpenTelemetry Collector** | OTel Collector | Recepción traces/metrics/logs, export OTLP |
| **Grafana Tempo** | Tempo | Traces distribuidos, sampling 10% (100% errors) |
| **Grafana Mimir** | Mimir | Métricas PromQL, retención 13 meses, alerting |
| **Grafana Loki** | Loki | Logs estructurados JSON, labels multi-tenant |
| **Grafana** | Grafana | Dashboards, alerting, golden signals, business metrics |

### External Systems

| Sistema | Integración | Propósito |
|---------|-------------|-----------|
| **Keycloak/Authentik** | OIDC/OAuth2 | SSO, MFA, RBAC, delegación, realm `rutapulso` |
| **Meta Business API** | REST HTTPS | WhatsApp oficial, plantillas HSM, cobro por conversación |
| **Baileys** | WebSocket | WhatsApp Web multi-device, gratis, fallback |
| **Telegram Bot API** | REST + Webhook | Bots, canales, grupos, Mini Apps |
| **Email Providers** | REST/SMTP | Resend (primario), SendGrid, SMTP fallback, tracking |
| **Push Providers** | FCM/APNs/VAPID | Web Push + Mobile Push, segmentación, acciones |
| **Fuel Providers** | REST/SFTP/Email | Terpel, Primax, Shell, Exxon, YPF, Raízen, Copec |
| **Gov APIs** | REST/SOAP | DIAN, SII, SAT/PAC, AFIP — facturación electrónica |
| **n8n Self-Hosted** | REST + Webhooks | HA K8s, Queue mode, Vault creds, OIDC SSO, nodos custom |

## Patrones de Comunicación

| Patrón | Uso | Tecnología |
|--------|-----|------------|
| **Sync Request/Response** | CRUD, Queries, Commands | gRPC (interno), REST/HTTP (externo) |
| **Async Events** | Domain events, Notifications, Audit | NATS JetStream (pub/sub, streams) |
| **Streaming** | Telemetry ingestion, Real-time updates | NATS + WebSocket (Socket.io fallback) |
| **Webhooks** | External callbacks (Meta, Telegram, Gov, Banks, n8n) | HTTPS POST + Signature validation |
| **CQRS** | Maintenance, Finance (complex domains) | Separate read/write models, projections |

## Decisiones Relacionadas

- [ADR-0001](../adr/0001-modular-monolith.md): Modular Monolith
- [ADR-0002](../adr/0002-go-ts-backend.md): Go backend (legacy ADR - current is Go-only)
- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant
- [ADR-0004](../adr/0004-event-sourcing-telemetry.md): Event Sourcing telemetry
- [ADR-0005](../adr/0005-cqrs-complex-domains.md): CQRS complex domains
- [ADR-0006](../adr/0006-offline-first.md): Offline-first
- [ADR-0007](../adr/0007-whatsapp-dual-provider.md): WhatsApp dual provider
- [ADR-0008](../adr/0008-n8n-automation.md): n8n automation
- [ADR-0009](../adr/0009-angular-signals-zoneless.md): Angular signals
- [ADR-0010](../adr/0010-pnpm-turborepo.md): pnpm + Turborepo