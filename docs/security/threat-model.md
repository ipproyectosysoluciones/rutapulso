---
title: Seguridad — Modelo de Amenazas (STRIDE)
owner: platform-team
sources:
  - docs/SECURITY.md
  - apps/backend-go/internal/**/domain/**
  - apps/frontend/src/app/**/domain/**
  - infrastructure/docker/
verified: 9f56310
status: current
---

# Modelo de Amenazas (STRIDE)

## Resumen

Análisis STRIDE completo para RUTAPULSO cubriendo: Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege. Basado en arquitectura C4 Nivel 2.

## Diagrama de Flujo de Datos (DFD) para STRIDE

```mermaid
flowchart TB
    subgraph External["Actores Externos"]
        Attacker["🔴 Atacante\n(Internet)"]
        User["👤 Usuario Legítimo\n(Browser/Mobile)"]
        Driver["🚛 Conductor\n(App Móvil)"]
        Workshop["🔧 Taller Externo\n(Portal/Email)"]
        GovAPI["🏛️ APIs Gubernamentales\n(DIAN, SII, SAT, AFIP)"]
        FuelAPI["⛽ Proveedores Combustible\n(Terpel, Primax, etc.)"]
        MetaWA["💬 Meta Business API\n(WhatsApp)"]
        Baileys["📱 Baileys\n(WhatsApp Web)"]
        Telegram["📨 Telegram Bot API"]
        EmailProv["📧 Proveedores Email\n(Resend, SendGrid)"]
    end

    subgraph Edge["Edge / Ingress"]
        CF["☁️ Cloudflare\nWAF + DDoS + Bot Mgmt\nTLS 1.3 Termination"]
    end

    subgraph Gateway["API Gateway Layer"]
        GW["🚪 API Gateway (Go)\nRouting + AuthZ + Rate Limit"]
    end

    subgraph Services["Core Domain Services (Go)"]
        Fleet["🚛 Fleet Service"]
        Maint["🔧 Maintenance Service"]
        Telemetry["📡 Telemetry Service"]
        Fuel["⛽ Fuel Service"]
        Tires["🛞 Tires Service"]
        Inventory["📦 Inventory Service"]
        CRM["👥 CRM Service"]
        Finance["💰 Finance Service"]
        Auth["🔐 Auth Service"]
    end

    subgraph Data["Data Layer"]
        PG[("🐘 PostgreSQL 16\nMulti-tenant (Schema)\nRLS Enabled")]
        TSDB[("📊 TimescaleDB\nTelemetry Hypertable")]
        Redis[("🔴 Redis 7 Cluster\nCache + Sessions + Queues")]
        NATS[("📬 NATS JetStream\nEvent Streaming")]
        Vault[("🔐 HashiCorp Vault\nTransit + KV + PKI")]
        S3[("🪣 Object Storage\nDocuments + Backups")]
    end

    subgraph Observability["Observability"]
        Otel["📈 Otel Collector"]
        Tempo[("🔍 Tempo\nTraces")]
        Mimir[("📊 Mimir\nMetrics")]
        Loki[("📝 Loki\nLogs")]
    end

    %% Flujos de datos principales
    User -->|HTTPS/TLS 1.3| CF
    Driver -->|HTTPS/TLS 1.3| CF
    Workshop -->|HTTPS/TLS 1.3| CF
    Attacker -.->|Malicioso| CF
    
    CF -->|HTTPS/TLS 1.3| GW
    
    GW -->|gRPC/mTLS| Fleet
    GW -->|gRPC/mTLS| Maint
    GW -->|gRPC/mTLS| Telemetry
    GW -->|gRPC/mTLS| Fuel
    GW -->|gRPC/mTLS| Tires
    GW -->|gRPC/mTLS| Inventory
    GW -->|gRPC/mTLS| CRM
    GW -->|gRPC/mTLS| Finance
    GW -->|gRPC/mTLS| Auth
    
    Fleet -->|SQL/TLS| PG
    Fleet -->|Redis Protocol/TLS| Redis
    Fleet -->|NATS/mTLS| NATS
    
    Maint -->|SQL/TLS| PG
    Maint -->|Redis Protocol/TLS| Redis
    Maint -->|NATS/mTLS| NATS
    
    Telemetry -->|SQL/TLS| TSDB
    Telemetry -->|NATS/mTLS| NATS
    Telemetry -->|Redis Protocol/TLS| Redis
    
    Fuel -->|SQL/TLS| PG
    Fuel -->|Redis Protocol/TLS| Redis
    Fuel -->|NATS/mTLS| NATS
    
    Tires -->|SQL/TLS| PG
    Tires -->|Redis Protocol/TLS| Redis
    Tires -->|NATS/mTLS| NATS
    
    Inventory -->|SQL/TLS| PG
    Inventory -->|Redis Protocol/TLS| Redis
    Inventory -->|NATS/mTLS| NATS
    
    CRM -->|SQL/TLS| PG
    CRM -->|Redis Protocol/TLS| Redis
    CRM -->|NATS/mTLS| NATS
    CRM -->|S3 API/TLS| S3
    
    Finance -->|SQL/TLS| PG
    Finance -->|Redis Protocol/TLS| Redis
    Finance -->|NATS/mTLS| NATS
    
    Auth -->|SQL/TLS| PG
    Auth -->|Redis Protocol/TLS| Redis
    Auth -->|Vault API/TLS| Vault
    
    %% Observabilidad
    Fleet -.->|OTLP| Otel
    Maint -.->|OTLP| Otel
    Telemetry -.->|OTLP| Otel
    Fuel -.->|OTLP| Otel
    Tires -.->|OTLP| Otel
    Inventory -.->|OTLP| Otel
    CRM -.->|OTLP| Otel
    Finance -.->|OTLP| Otel
    Auth -.->|OTLP| Otel
    GW -.->|OTLP| Otel
    
    Otel --> Tempo
    Otel --> Mimir
    Otel --> Loki
    
    %% Integraciones externas inbound
    GovAPI -->|HTTPS/TLS + mTLS| GW
    FuelAPI -->|HTTPS/SFTP/TLS| GW
    MetaWA -->|HTTPS/TLS + Webhook| GW
    Baileys -->|WebSocket/WSS| GW
    Telegram -->|HTTPS/TLS + Webhook| GW
    EmailProv -->|HTTPS/TLS + Webhook| GW
```

## Análisis STRIDE por Componente

### 1. Spoofing (Suplantación de Identidad)

| ID | Amenaza | Vector | Componente Afectado | Impacto | Likelihood | Mitigación Actual | Residual Risk |
|----|---------|--------|---------------------|---------|------------|-------------------|---------------|
| S-01 | Credenciales robadas (phishing, keylogger, credential stuffing) | Login form, API tokens | Keycloak, Auth Service | **Crítico** - Acceso total a tenant | **Alta** | MFA obligatorio (TOTP/WebAuthn/Push), Rate limiting login (10/min/IP), Device fingerprinting, Brute force protection (Keycloak) | **Media** |
| S-02 | Session hijacking (XSS, MITM, token theft) | JWT en storage/cookies, WebSocket | Frontend, API Gateway, WebSocket | **Alto** - Acceso sesión activa | **Media** | JWT short-lived (15min), Refresh token rotation, Secure/HttpOnly/SameSite cookies, mTLS interno, CSP strict, HSTS | **Baja** |
| S-03 | API key compromise (logs, repos, env vars) | GitHub, CI logs, Docker images | Vault, Services | **Crítico** - Acceso servicio a servicio | **Media** | Zero hardcoded secrets, Vault injection (CSI/Env), Short TTL dynamic creds, Scoped permissions, TruffleHog/GitLeaks en CI | **Baja** |
| S-04 | Identity federation misconfig (SAML/OIDC) | Keycloak config, Client config | Keycloak, Auth Service | **Alto** - Bypass autenticación | **Baja** | Keycloak hardening, Validación issuer/audience, PKCE obligatorio, Nonce, OIDC conformance tests | **Baja** |
| S-05 | Device/Conductor spoofing (mobile app) | App binary, API calls | Mobile App, Fleet Service | **Medio** - Datos conductor falso | **Media** | Device binding (fingerprint), Biometric auth, Certificate pinning, App attestation (Play Integrity/DeviceCheck) | **Media** |
| S-06 | WhatsApp/Telegram webhook spoofing | Webhook endpoints públicos | Communications Service | **Medio** - Inyección mensajes falsos | **Media** | Signature validation (Meta X-Hub-Signature, Telegram secret_token), IP allowlist, Idempotency keys | **Baja** |

### 2. Tampering (Manipulación de Datos)

| ID | Amenaza | Vector | Componente Afectado | Impacto | Likelihood | Mitigación Actual | Residual Risk |
|----|---------|--------|---------------------|---------|------------|-------------------|---------------|
| T-01 | SQL Injection | Inputs no validados (REST, GraphQL) | All Services, PG | **Crítico** - RCE, Data breach | **Baja** | ORM/Query Builder (sqlc), Prepared statements, Input validation (Zod), Parameterized queries | **Muy Baja** |
| T-02 | Parameter pollution / Mass assignment | Query params, Body JSON | API Gateway, Services | **Alto** - Overwrite campos sensibles | **Media** | Strict validation (allowlist fields), Content-Type enforcement, DTOs tipados, Zod schemas | **Baja** |
| T-03 | File upload malicioso (shell, polyglot) | Documentos, evidencias, avatares | CRM, Maintenance, Communications, S3 | **Alto** - RCE, Persistencia | **Media** | Magic bytes validation, Size limits (10MB), Quarantine bucket, ClamAV scan, Tipo MIME allowlist | **Baja** |
| T-04 | Business logic bypass (IDOR, race conditions) | API endpoints, Concurrent requests | All Services | **Alto** - Acceso no autorizado, Corrupción datos | **Media** | ABAC policies (OPA), Optimistic locking (version), Idempotency keys, Tenant isolation (RLS) | **Media** |
| T-05 | Supply chain (dependencias comprometidas) | npm/pypi/cargo registry, GitHub Actions | All Services, CI/CD | **Crítico** - Backdoor, Crypto miner | **Media** | SBOM (Syft), SCA (Trivy, DepCheck), Pin versions (lockfiles), Private registry, Renovate bot, SLSA Level 3 target | **Media** |
| T-06 | Telemetry data injection (dispositivo comprometido) | TCP/UDP/MQTT ingestion | Telemetry Service, TSDB | **Medio** - Alertas falsas, Datos corruptos | **Media** | Device authentication (certificados/PSK), Rate limiting por dispositivo, Anomaly detection, Schema validation (protobuf) | **Media** |
| T-07 | Invoice/e-invoicing tampering | XML generation, Firma digital | CRM Service, Gov APIs | **Crítico** - Fraude fiscal, Legal | **Baja** | Firma digital (certificados HSM/Vault), Validación esquema (XSD/UBL), Immutable audit log, 3-way matching | **Baja** |
| T-08 | OTA firmware update tampering | Telemetry Service, Device management | Telemetry Service, Devices | **Crítico** - Brick devices, Backdoor | **Baja** | Firmware signing (Vault PKI), Signature verification en dispositivo, Staged rollout, Rollback capability | **Baja** |

### 3. Repudiation (Repudio)

| ID | Amenaza | Vector | Componente Afectado | Impacto | Likelihood | Mitigación Actual | Residual Risk |
|----|---------|--------|---------------------|---------|------------|-------------------|---------------|
| R-01 | Acción no trazable (logs insuficientes) | API calls, DB changes, Admin actions | All Services, PG, Audit Log | **Alto** - No accountability | **Media** | Audit log inmutable (Append-only PG + NATS), Correlation ID propagado, Structured JSON logging, Field-level audit | **Baja** |
| R-02 | Timestamp manipulation (reloj sistema) | NTP drift, Container time | All Services, Logs | **Medio** - Forense poco fiable | **Baja** | NTP sincronizado (Chrony), Timestamp authority (RFC 3161) para logs críticos, Log integrity verification | **Baja** |
| R-03 | Log deletion (admin malicioso) | Kubernetes, Loki, PG | Loki, PG, Vault | **Alto** - Ocultar evidencia | **Baja** | WORM storage (S3 Object Lock, Immutable PG tables), Separation of duties (admin ≠ auditor), Loki retention policies, Vault audit devices | **Baja** |
| R-04 | Non-repudiation en facturación | Factura emitida, Pago recibido | CRM, Finance, Gov APIs | **Crítico** - Disputas legales | **Baja** | Firma digital certificada, CAE/CUFE/UUID/CAE, Audit log inmutable, Webhook events (Aceptado/Rechazado) | **Muy Baja** |

### 4. Information Disclosure (Fuga de Información)

| ID | Amenaza | Vector | Componente Afectado | Impacto | Likelihood | Mitigación Actual | Residual Risk |
|----|---------|--------|---------------------|---------|------------|-------------------|---------------|
| I-01 | PII en logs (debug, error traces) | Structured logging, Exception handlers | All Services, Loki | **Alto** - GDPR/Ley 1581 violation | **Media** | Pseudonimización automática (middleware), Structured logging, Field-level filtering (no log PII), Log sampling review | **Media** |
| I-02 | DB exposure (backup, replica, dev) | RDS snapshots, Read replicas, Dump files | PG, TSDB, S3 | **Crítico** - Data breach masivo | **Media** | Cifrado en reposo (AES-256, TDE, SSE-C), RLS, Anonimización dev (scripts), No prod data in non-prod, Backup encryption verification | **Media** |
| I-03 | API over-fetching (REST sin límites) | REST queries | Services | **Medio** - Fuga datos sensibles | **Baja** | Field-level permissions (OPA), Cost analysis | **Baja** |
| I-04 | Side-channel (timing, error messages) | Auth endpoints, Validation | Auth Service, API Gateway | **Medio** - User enumeration, Info leak | **Media** | Constant-time comparisons (bcrypt, JWT), Generic error messages (no detalles), Response padding, Rate limiting | **Baja** |
| I-05 | Multi-tenant data leakage (RLS bypass) | SQL injection, Privilege escalation | PG, Services | **Crítico** - Cross-tenant access | **Baja** | RLS en todas tablas tenant, Policy: tenant_id = current_setting, Bypass solo super-admin (auditado), Índices compuestos con tenant_id primero | **Baja** |
| I-06 | Telemetry data exposure (ubicaciones, rutas) | API, Dashboards, Export | Telemetry Service, Frontend | **Alto** - Privacidad conductores, Seguridad flota | **Media** | RBAC/ABAC estricto, Data minimization (solo campos necesarios), Aggregation para reportes, Geo-fencing en export | **Media** |
| I-07 | Secrets en repositorio (hardcoded) | Source code, Config files, Dockerfiles | All Repos, CI/CD | **Crítico** - Credenciales expuestas | **Media** | TruffleHog + GitLeaks en CI (pre-commit + pipeline), Vault para todos los secretos, .gitignore estricto, Code review checklist | **Baja** |

### 5. Denial of Service (Denegación de Servicio)

| ID | Amenaza | Vector | Componente Afectado | Impacto | Likelihood | Mitigación Actual | Residual Risk |
|----|---------|--------|---------------------|---------|------------|-------------------|---------------|
| D-01 | Volumétrico (DDoS L3/L4/L7) | Botnet, Amplification, Flood | Cloudflare, GW, K8s | **Crítico** - Plataforma caída | **Media** | Cloudflare DDoS Protection (L3/L4/L7), Anycast, WAF, Rate limiting (1000 req/min/IP API, 10/min auth) | **Baja** |
| D-02 | Aplicación (Slowloris, Regex DoS, Large payloads) | HTTP requests maliciosos | GW, Services | **Alto** - Resource exhaustion | **Media** | Rate limiting (token bucket), Request size limits (10MB), Timeout enforcement (5s default), Regex validation (no user regex) | **Baja** |
| D-03 | Recursos (DB connection exhaustion, Memory) | Queries pesadas, Memory leaks | PG, Redis, Services | **Alto** - Degradación total | **Media** | Connection pooling (PgBouncer, pgx pool), Circuit breakers, Resource quotas K8s, Memory limits, Go pprof/TS heap snapshots | **Media** |
| D-04 | Telemetría flood (dispositivos comprometidos) | 10k+ devices sending max rate | Telemetry Service, NATS, TSDB | **Alto** - Pipeline saturado | **Media** | Ingestion quota por dispositivo (configurable), Anomalía detección (rate spike), Auto-block dispositivo, Backpressure NATS | **Media** |
| D-05 | n8n workflow DoS (infinite loops, resource exhaustion) | Malicious workflow, Bug | n8n, Redis, PG | **Medio** - Automation caída | **Media** | Execution timeouts (30min max), Memory limits workers, Queue mode (Redis), Dead letter queue, Rate limiting workflow triggers | **Media** |
| D-06 | WhatsApp/Email rate limit exhaustion | Spam, Loop, Compromised template | Meta API, Resend, CommsSvc | **Medio** - Proveedor bloquea cuenta | **Media** | Rate limiting por tenant/template, Circuit breaker proveedores, Fallback providers, Monitoring quota usage | **Baja** |

### 6. Elevation of Privilege (Escalación de Privilegios)

| ID | Amenaza | Vector | Componente Afectado | Impacto | Likelihood | Mitigación Actual | Residual Risk |
|----|---------|--------|---------------------|---------|------------|-------------------|---------------|
| E-01 | Horizontal privilege escalation (IDOR, Broken access control) | API endpoints, Resource IDs | All Services, OPA | **Alto** - Acceso datos otros usuarios/tenant | **Media** | ABAC (OPA) en cada endpoint, Resource ownership validation, Tenant isolation (RLS), Authorization tests en CI | **Media** |
| E-02 | Vertical privilege escalation (Role confusion, Token manipulation) | JWT claims, Role assignment | Auth Service, Keycloak, OPA | **Crítico** - Admin access | **Baja** | RBAC estricto (Keycloak), JWT claims validation (short TTL), Scope separation (access vs refresh), Role matrix review, Pen test | **Baja** |
| E-03 | Container escape (Kernel exploit, Misconfig) | K8s, Runtime (containerd) | K8s Nodes, All Pods | **Crítico** - Host compromise | **Baja** | Distroless/gVisor base images, Non-root user, Read-only rootfs, Dropped capabilities (NO_NEW_PRIVS), Trivy/kube-bench/Falco | **Baja** |
| E-04 | CI/CD compromise (Poisoned pipeline, Secrets) | GitHub Actions, Supply chain | GH Actions, Registry | **Crítico** - Deploy malicioso | **Media** | Signed commits (GPG/Sigstore), SLSA Level 3, Ephemeral runners, OIDC tokens (no secrets), Supply chain audit, Branch protection | **Media** |
| E-05 | Vault privilege escalation (Policy misconfig) | Vault policies, Token permissions | Vault, Services | **Crítico** - Acceso secretos todos tenants | **Baja** | Least privilege policies (per-service, per-tenant), Short TTL tokens, Audit devices enabled, Periodic policy review | **Baja** |
| E-06 | OPA policy bypass (Policy error, Data injection) | OPA input, Bundle loading | OPA, Services | **Alto** - AuthZ bypass | **Media** | Policy testing (OPA test), Bundle signing, Input validation antes de OPA, Default deny, Policy versioning | **Media** |

## Matriz de Riesgo Residual

| Severidad | Cuenta | Acción Requerida |
|-----------|--------|------------------|
| **Crítico** | 0 | - |
| **Alto** | 3 | S-01, T-04, D-03 - Revisión trimestral, Pen test dirigido |
| **Medio** | 12 | Monitoreo continuo, Mejora controles detectivos |
| **Bajo** | 18 | Controles actuales suficientes, Revisión anual |
| **Muy Bajo** | 4 | Sin acción adicional |

### Top 3 Riesgos Residuales (Requieren Atención)

1. **S-01: Credenciales robadas** → MFA fatigue attacks, SIM swapping → **Mitigación adicional:** WebAuthn/FIDO2 obligatorio para admins, Risk-based auth (geo/device/anomaly), Passwordless login option
2. **T-04: Business logic bypass** → Race conditions en inventory/finance → **Mitigación adicional:** Distributed locks (Redis/NATS) para operaciones críticas, Saga pattern para transacciones multi-servicio, Chaos engineering mensual
3. **D-03: Resource exhaustion** → Query performance, Memory leaks → **Mitigación adicional:** Query complexity analysis en CI, Automated load testing pre-deploy, Resource quotas estrictos por tenant

## Controles por Capa (Resumen)

| Capa | Controles Preventivos | Controles Detectivos | Controles Correctivos |
|------|----------------------|---------------------|----------------------|
| **Red** | VPC, Security Groups, WAF, DDoS Protection, mTLS | Flow logs (VPC), Zeek/Suricata, Falco | Auto-scaling, Network policy updates |
| **Aplicación** | Secure SDLC, SAST/DAST/SCA, Input validation, CSP, Rate limiting | OWASP ZAP, Nuclei, Runtime protection (Falco) | Circuit breakers, Auto-rollback, Canary analysis |
| **Datos** | Cifrado AES-256, RLS, Tokenización, Field-level encryption | Log integrity (Merkle), Access patterns anomaly | PITR, Point-in-time restore, Key rotation |
| **Identidad** | OIDC, MFA, RBAC/ABAC, Zero Trust, Device binding | Auth anomaly detection (impossible travel), Privilege use monitoring | Session revocation, Token rotation, Emergency lockout |
| **Operaciones** | Immutable logs, SIEM, Incident response playbooks | Alerting (P1/P2/P3), Business metric anomalies | Runbooks, DR drills, Post-mortem process |

## Decisiones Relacionadas

- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant
- [Security - Auth](auth.md)
- [Security - Data Classification](data-classification.md)
- [Architecture - NFRs](../architecture/nfr.md)
- [Architecture - Deployment](../architecture/deployment.md)