---
title: Arquitectura — Despliegue e Infraestructura
owner: platform-team
sources:
  - infrastructure/docker/
  - .github/workflows/
verified: 9f56310
status: current
---

# Despliegue e Infraestructura

## Entornos

| Entorno | Propósito | Infraestructura | Datos | Acceso |
|---------|-----------|-----------------|-------|--------|
| `local` | Desarrollo | Docker Compose (Kind) | Synthetic / Anonimizado | localhost |
| `dev` | Integración continua | Kubernetes (dev cluster) | Subset anonimizado prod | dev.rutapulso.com |
| `staging` | Pre-producción | Kubernetes (staging cluster) | Mirror prod (anonymized) | staging.rutapulso.com |
| `prod` | Producción | Kubernetes (prod cluster, multi-AZ) | Real | app.rutapulso.com |

## Topología Kubernetes (Prod)

```mermaid
flowchart TB
    subgraph Cloud["Cloud Provider (AWS/GCP/Azure)"]
        subgraph Network["Networking"]
            VPC[("VPC\nMulti-AZ")]
            SubnetPub["Subnets Públicas\n(NAT Gateway, ALB)"]
            SubnetPriv["Subnets Privadas\n(EKS/GKE Nodes, RDS, ElastiCache)"]
            SubnetData["Subnets Datos\n(RDS, ElastiCache, DocumentDB)"]
        end

        subgraph Compute["Compute (EKS/GKE)"]
            NodeGroupSys["System Node Group\n(t3.medium, 3 AZs)\nCritical: coredns, csi, ccm"]
            NodeGroupApp["App Node Group\n(m6i.xlarge, 3-20 nodes, ASG)\nWorkloads: services, workers"]
            NodeGroupData["Data Node Group\n(r6g.xlarge, 3 AZs)\nStateful: n8n, Vault, Otel"]
        end

        subgraph Managed["Managed Services"]
            RDS[("RDS PostgreSQL 16\nMulti-AZ, Read Replicas\nTimescaleDB Extension\nAutomated Backups + PITR")]
            Redis[("ElastiCache Redis 7\nCluster Mode, 3 Shards\nMulti-AZ, Encryption")]
            NATS[("NATS JetStream\nSelf-managed on K8s\n3 Node Cluster, Persistence")]
            Vault[("HashiCorp Vault\nHA Raft (3 nodes)\nAuto-unseal (KMS)\nTransit + KV + PKI")]
            S3[("S3 / R2 / MinIO\nVersioning, Encryption\nLifecycle Policies\nCross-region Replication")]
        end
    end

    subgraph Edge["Edge"]
        CF["Cloudflare\nDNS, CDN, WAF, DDoS\nTLS Termination\nLoad Balancing"]
    end

    subgraph Observability["Observability (Grafana Cloud / Self-hosted)"]
        Tempo[("Tempo\nTraces")]
        Mimir[("Mimir\nMetrics")]
        Loki[("Loki\nLogs")]
        Grafana["Grafana\nDashboards + Alerting"]
    end

    CF --> SubnetPub
    SubnetPub --> NodeGroupApp
    NodeGroupApp --> SubnetPriv
    NodeGroupApp --> RDS
    NodeGroupApp --> Redis
    NodeGroupApp --> NATS
    NodeGroupApp --> Vault
    NodeGroupApp --> S3
    NodeGroupApp --> Tempo
    NodeGroupApp --> Mimir
    NodeGroupApp --> Loki
```

## Componentes por Namespace (K8s)

```yaml
# infrastructure/kubernetes/base/kustomization.yaml (conceptual)
namespaces:
  - name: rutapulso-system
    labels:
      environment: prod
      team: platform
  - name: rutapulso-platform
    labels:
      environment: prod
      team: platform
  - name: rutapulso-tenant-<uuid>
    labels:
      environment: prod
      team: platform
      tenant: "<uuid>"
  - name: monitoring
    labels:
      environment: prod
      team: platform
  - name: ingress-nginx
    labels:
      environment: prod
      team: platform
  - name: cert-manager
    labels:
      environment: prod
      team: platform
  - name: external-secrets
    labels:
      environment: prod
      team: platform
```

| Namespace | Contenido | Notas |
|-----------|-----------|-------|
| `rutapulso-system` | Operators, CRDs, Cluster-scoped resources | cert-manager, external-secrets, argocd |
| `rutapulso-platform` | Shared services: API Gateway, Auth, Comms, Automation, n8n | Platform-level, no tenant-specific |
| `rutapulso-tenant-<uuid>` | Tenant-isolated workloads: Fleet, Maintenance, Telemetry, Fuel, Tires, Inventory, CRM, Finance | Un namespace por tenant, RLS en PG + NetworkPolicy |
| `monitoring` | Otel Collector, Grafana Agent, PrometheusRule, ServiceMonitors | Observabilidad centralizada |
| `ingress-nginx` | Ingress Controller (internal, Cloudflare es edge) | TLS passthrough o termination interno |
| `cert-manager` | Certificate management (Let's Encrypt, Vault PKI) | mTLS certs, ingress certs |
| `external-secrets` | ExternalSecrets, ClusterSecretStore (Vault) | Inyección secretos desde Vault a K8s Secrets |

## Pipeline CI/CD (GitHub Actions + ArgoCD)

### CI Pipeline (`.github/workflows/ci.yml`)

```mermaid
flowchart LR
    Push["Push / PR"] --> Lint["Lint\n(pnpm lint, go vet, golangci-lint)"]
    Lint --> Typecheck["Typecheck\n(pnpm typecheck, go build)"]
    Typecheck --> UnitTest["Unit Tests\n(pnpm test, go test -race -cover)"]
    UnitTest --> IntegrationTest["Integration Tests\n(testcontainers, postgres, redis, nats)"]
    IntegrationTest --> E2ETest["E2E Tests\n(Playwright, dev environment)"]
    E2ETest --> Build["Build\n(Docker multi-arch, pnpm build)"]
    Build --> Security["Security Scan\n(Trivy, Gosec, npm audit, Syft SBOM)"]
    Security --> DockerPush["Push Images\n(GHCR/ECR/GAR)\nTag: sha + semver"]
    DockerPush --> HelmPublish["Publish Helm Chart\n(ChartMuseum/OCI Registry)"]
    HelmPublish --> ArgoCD["ArgoCD Detects\nNew Chart Version"]
```

### CD Pipeline (ArgoCD GitOps)

```mermaid
flowchart TB
    ArgoCD["ArgoCD\n(GitOps Controller)"] --> Dev["dev Environment\nAuto-sync: ON\nPrune: ON\nSelf-heal: ON"]
    ArgoCD --> Staging["staging Environment\nAuto-sync: OFF\nManual Promote\nApproval Required"]
    ArgoCD --> Prod["prod Environment\nAuto-sync: OFF\nManual Promote\nApproval Required\nCanary Analysis"]
    
    Dev --> Canary["Canary Deployment\n(Argo Rollouts)\n10% → 50% → 100%\nAnalysis: Error Rate, Latency\nAuto-rollback if SLO breach"]
    Staging --> Canary
    Prod --> Canary
    
    Canary --> Rollback["Rollback\nAutomático si SLOs degradados >5min\nManual instantáneo (ArgoCD rollback)"]
```

### Progressive Delivery (Argo Rollouts)

```yaml
# Ejemplo: Rollout para fleet-service
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: fleet-service
  namespace: rutapulso-platform
spec:
  replicas: 10
  strategy:
    canary:
      canaryMetadata:
        labels:
          role: canary
      stableMetadata:
        labels:
          role: stable
      steps:
        - setWeight: 10
        - pause: {duration: 5m}
        - analysis: {templates: [{templateName: success-rate}]}
        - setWeight: 30
        - pause: {duration: 10m}
        - analysis: {templates: [{templateName: latency-p99}]}
        - setWeight: 50
        - pause: {duration: 10m}
        - setWeight: 100
  selector:
    matchLabels:
      app: fleet-service
  template:
    metadata:
      labels:
        app: fleet-service
    spec:
      containers:
        - name: fleet-service
          image: ghcr.io/rutapulso/fleet-service:v1.2.3
          ports: [{containerPort: 8080}]
          envFrom:
            - secretRef: {name: fleet-service-secrets}
          resources:
            requests: {cpu: "500m", memory: "512Mi"}
            limits: {cpu: "2000m", memory: "2Gi"}
```

### Analysis Templates

```yaml
# Success Rate Analysis
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: success-rate
spec:
  metrics:
    - name: success-rate
      interval: 1m
      successCondition: result[0] >= 0.995
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            sum(rate(http_requests_total{service="fleet-service",code=~"2.."}[5m])) 
            / 
            sum(rate(http_requests_total{service="fleet-service"}[5m]))

---
# Latency P99 Analysis
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: latency-p99
spec:
  metrics:
    - name: latency-p99
      interval: 1m
      successCondition: result[0] <= 0.5
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            histogram_quantile(0.99, 
              sum(rate(http_request_duration_seconds_bucket{service="fleet-service"}[5m])) by (le)
            )
```

## Gestión de Secretos (HashiCorp Vault + External Secrets Operator)

### Vault Mounts

| Mount Path | Engine | Propósito |
|------------|--------|-----------|
| `secret/` | KV v2 | Secretos estáticos: API keys, configs, certificados |
| `database/` | Database | Credenciales dinámicas PostgreSQL, Redis (TTL 1h) |
| `pki/` | PKI | Certificados mTLS (SPIRE integration), 24h TTL |
| `transit/` | Transit | Encryption as a Service (field-level PII, AES-256-GCM) |
| `cubbyhole/` | Cubbyhole | Secretos por-token (efímeros) |
| `identity/` | Identity | Entities/Groups (OIDC sync desde Keycloak) |

### ExternalSecret Example

```yaml
# Fleet Service Secrets
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: fleet-service-secrets
  namespace: rutapulso-platform
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault-backend
    kind: ClusterSecretStore
  target:
    name: fleet-service-secrets
    creationPolicy: Owner
  data:
    - secretKey: DATABASE_URL
      remoteRef:
        key: database/creds/fleet-service
        property: connection_string
    - secretKey: REDIS_URL
      remoteRef:
        key: secret/data/rutapulso/prod/redis
        property: url
    - secretKey: NATS_URL
      remoteRef:
        key: secret/data/rutapulso/prod/nats
        property: url
    - secretKey: JWT_SECRET
      remoteRef:
        key: secret/data/rutapulso/prod/auth
        property: jwt_secret
```

## Configuración por Entorno

### Variables de Entorno Comunes

```bash
# App Config
APP_ENV=production                    # local | dev | staging | prod
APP_LOG_LEVEL=info                    # debug | info | warn | error
APP_LOG_FORMAT=json                   # json | console
APP_TENANT_MODE=schema                # schema (multi-tenant) | single

# Database
DATABASE_HOST=rutapulso-prod.cluster-xyz.us-east-1.rds.amazonaws.com
DATABASE_PORT=5432
DATABASE_NAME=rutapulso
DATABASE_SSL_MODE=verify-full
DATABASE_MAX_CONNS=100
DATABASE_MIN_CONNS=10

# Redis
REDIS_CLUSTER=true
REDIS_ADDRESSES=redis-001.xyz.use1.cache.amazonaws.com:6379,redis-002.xyz.use1.cache.amazonaws.com:6379,redis-003.xyz.use1.cache.amazonaws.com:6379
REDIS_TLS=true
REDIS_MAX_RETRIES=3

# NATS
NATS_SERVERS=nats://nats-0:4222,nats://nats-1:4222,nats://nats-2:4222
NATS_JETSTREAM_DOMAIN=rutapulso
NATS_CONSUMER_ACK_WAIT=30s
NATS_MAX_DELIVER=3

# Vault
VAULT_ADDR=https://vault.rutapulso.internal:8200
VAULT_NAMESPACE=platform
VAULT_AUTH_METHOD=kubernetes
VAULT_ROLE=rutapulso-service

# Observability
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector.monitoring:4317
OTEL_EXPORTER_OTLP_INSECURE=true
OTEL_SERVICE_NAME=fleet-service
OTEL_RESOURCE_ATTRIBUTES=service.name=fleet-service,deployment.environment=prod,service.version=v1.2.3

# Feature Flags
FF_TELEMETRY_INGESTION_ENABLED=true
FF_OFFLINE_SYNC_ENABLED=true
FF_WHATSAPP_BAILEYS_ENABLED=true
FF_WHATSAPP_META_ENABLED=true
FF_N8N_EMBEDDED=false
```

## Estrategia de Migración de Base de Datos

### Golang-migrate (Go Services)

```bash
# Estructura migraciones
apps/backend-go/internal/fleet/infrastructure/migrations/
├── 000001_initial_schema.up.sql
├── 000001_initial_schema.down.sql
├── 000002_add_vehicle_indexes.up.sql
├── 000002_add_vehicle_indexes.down.sql
└── ...

# Aplicación en deploy (ArgoCD pre-sync hook)
apiVersion: batch/v1
kind: Job
metadata:
  name: fleet-migrate-{{ .Release.Revision }}
  namespace: rutapulso-platform
  annotations:
    "helm.sh/hook": pre-install,pre-upgrade
    "helm.sh/hook-weight": "-5"
    "helm.sh/hook-delete-policy": hook-succeeded
spec:
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: migrate
          image: ghcr.io/rutapulso/migrate:v1.2.3
          command: ["/migrate", "-path", "/migrations", "-database", "$DATABASE_URL", "up"]
          envFrom:
            - secretRef: {name: fleet-service-secrets}
          volumeMounts:
            - name: migrations
              mountPath: /migrations
      volumes:
        - name: migrations
          configMap:
            name: fleet-migrations
```

## Backup y Disaster Recovery

### RTO/RPO Targets

| Componente | RTO | RPO | Estrategia |
|------------|-----|-----|------------|
| **PostgreSQL (RDS)** | < 5 min | < 1 min | Multi-AZ + Read Replicas + PITR (Point-in-Time Recovery) |
| **TimescaleDB** | < 10 min | < 5 min | Continuous Aggregates + Compression + Cross-region replica |
| **Redis** | < 2 min | < 1 min | Cluster replication + AOF + RDB snapshots |
| **NATS JetStream** | < 5 min | 0 | Stream replication (3 nodes) + File storage |
| **Vault** | < 5 min | 0 | HA Raft (3 nodes) + Auto-unseal + Snapshot |
| **Object Storage** | < 1 min | 0 | Cross-region replication + Versioning |
| **Kubernetes State** | < 10 min | 0 | Velero backups (daily) + GitOps (ArgoCD) |

### Velero Backup Schedule

```yaml
apiVersion: velero.io/v1
kind: Schedule
metadata:
  name: daily-backup
  namespace: velero
spec:
  schedule: "0 2 * * *"  # 2 AM UTC daily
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
    snapshotMoveData: true
---
apiVersion: velero.io/v1
kind: Schedule
metadata:
  name: tenant-backup
  namespace: velero
spec:
  schedule: "0 3 * * *"  # 3 AM UTC daily
  template:
    labelSelector:
      matchLabels:
        team: platform
    storageLocation: default
    ttl: 720h
    snapshotMoveData: true
```

## Rollback Procedure

```bash
# 1. ArgoCD Rollback (instantáneo)
argocd app rollback rutapulso-fleet-service <REVISION>

# 2. O via UI: ArgoCD -> Application -> History -> Rollback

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

## Decisiones Relacionadas

- [ADR-0001](../adr/0001-modular-monolith.md): Modular Monolith
- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant
- [ADR-0010](../adr/0010-pnpm-turborepo.md): pnpm + Turborepo