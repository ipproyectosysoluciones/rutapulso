---
title: Operaciones — Configuración y Gestión de Configuración
owner: platform-team
sources:
  - apps/backend-go/internal/**/config/**
  - apps/frontend/src/environments/**
  - .github/workflows/**
  - docs/SECURITY.md
verified: 9f56310
status: current
---

# Configuración y Gestión de Configuración

## Principios

1. **Config como Código:** Toda configuración versionada en Git (excepto secretos)
2. **Separación de Entornos:** Config base + overlays por entorno (Kustomize/Helm values)
3. **Secretos Fuera de Git:** Vault / Secret Manager, inyectados en runtime
4. **Validación Temprana:** Schema validation (Viper/Pydantic/Zod) en startup
5. **Observabilidad:** Config changes auditados, feature flags versionados

## Jerarquía de Configuración

```
┌─────────────────────────────────────────────────────────────┐
│                    CONFIG HIERARCHY                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. DEFAULTS (Código)                                       │
│     └── Valores por defecto hardcodeados en código          │
│         (solo para desarrollo, nunca en prod)               │
│                                                             │
│  2. CONFIG FILES (Git)                                      │
│     ├── config.yaml (base, versionado)                      │
│     ├── config.local.yaml (gitignored, desarrollo)          │
│     └── config.{env}.yaml (por entorno, versionado)         │
│                                                             │
│  3. ENVIRONMENT VARIABLES (Runtime)                         │
│     ├── Inyectadas por K8s (ConfigMap/Secret)               │
│     ├── Sobrescriben config files                           │
│     └── Prefijo: APP_, DATABASE_, REDIS_, etc.              │
│                                                             │
│  4. VAULT / SECRET MANAGER (Secretos)                       │
│     ├── Inyectados via CSI Driver / Env vars                │
│     ├── Rotación automática                                 │
│     └── Nunca en imágenes Docker ni Git                     │
│                                                             │
│  5. FEATURE FLAGS (Runtime, Dynamic)                        │
│     ├── ConfigMap / Vault KV / LaunchDarkly / Unleash       │
│     ├── Evaluadas en request time                           │
│     └── Auditadas (who, what, when)                         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Estructura de Configuración por Servicio

### Go Services (Viper + struct tags)

```go
// apps/backend-go/internal/shared/config/config.go
package config

import (
    "strings"
    "time"
    "github.com/spf13/viper"
)

type Config struct {
    App        AppConfig        `mapstructure:"app"`
    Database   DatabaseConfig   `mapstructure:"database"`
    Redis      RedisConfig      `mapstructure:"redis"`
    NATS       NATSConfig       `mapstructure:"nats"`
    Vault      VaultConfig      `mapstructure:"vault"`
    Observability ObservabilityConfig `mapstructure:"observability"`
    FeatureFlags FeatureFlagsConfig `mapstructure:"feature_flags"`
}

type AppConfig struct {
    Env            string        `mapstructure:"env" validate:"required,oneof=local dev staging prod"`
    LogLevel       string        `mapstructure:"log_level" validate:"required,oneof=debug info warn error"`
    LogFormat      string        `mapstructure:"log_format" validate:"required,oneof=json console"`
    ShutdownTimeout time.Duration `mapstructure:"shutdown_timeout" validate:"required,gt=0"`
    TenantMode     string        `mapstructure:"tenant_mode" validate:"required,oneof=single multi"`
    DefaultTenant  string        `mapstructure:"default_tenant"`
}

type DatabaseConfig struct {
    Host            string `mapstructure:"host" validate:"required"`
    Port            int    `mapstructure:"port" validate:"required,gt=0"`
    Name            string `mapstructure:"name" validate:"required"`
    User            string `mapstructure:"user" validate:"required"`
    Password        string `mapstructure:"password" validate:"required"` // Inyectado desde Vault
    SSLMode         string `mapstructure:"ssl_mode" validate:"required,oneof=disable require verify-full"`
    MaxConns        int    `mapstructure:"max_conns" validate:"required,gt=0"`
    MinConns        int    `mapstructure:"min_conns" validate:"required,gte=0"`
    MaxLifetime     time.Duration `mapstructure:"max_lifetime"`
    MaxIdleTime     time.Duration `mapstructure:"max_idle_time"`
}

type RedisConfig struct {
    Host     string `mapstructure:"host" validate:"required"`
    Port     int    `mapstructure:"port" validate:"required,gt=0"`
    Password string `mapstructure:"password"` // Inyectado desde Vault
    DB       int    `mapstructure:"db" validate:"gte=0"`
    TLS      bool   `mapstructure:"tls"`
    Cluster  bool   `mapstructure:"cluster"`
    MaxRetries int  `mapstructure:"max_retries" validate:"gte=0"`
}

type NATSConfig struct {
    Servers       []string `mapstructure:"servers" validate:"required,min=1"`
    JetStreamDomain string `mapstructure:"jetstream_domain" validate:"required"`
    User          string `mapstructure:"user"`
    Password      string `mapstructure:"password"` // Inyectado desde Vault
    Token         string `mapstructure:"token"`
    NKey          string `mapstructure:"nkey"`
    MaxReconnects int    `mapstructure:"max_reconnects" validate:"gte=-1"`
    ReconnectWait time.Duration `mapstructure:"reconnect_wait"`
}

type VaultConfig struct {
    Address       string `mapstructure:"address" validate:"required,url"`
    Token         string `mapstructure:"token"` // Inyectado via K8s SA
    Namespace     string `mapstructure:"namespace"`
    AuthMethod    string `mapstructure:"auth_method" validate:"required,oneof=kubernetes token approle"`
    Role          string `mapstructure:"role"`
    TransitKey    string `mapstructure:"transit_key" validate:"required"`
}

type ObservabilityConfig struct {
    OTELEndpoint    string `mapstructure:"otel_endpoint" validate:"required,url"`
    ServiceName     string `mapstructure:"service_name" validate:"required"`
    Environment     string `mapstructure:"environment" validate:"required"`
    SampleRate      float64 `mapstructure:"sample_rate" validate:"gte=0,lte=1"`
    MetricsPort     int    `mapstructure:"metrics_port" validate:"required,gt=0"`
}

type FeatureFlagsConfig struct {
    TelemetryIngestionEnabled bool `mapstructure:"telemetry_ingestion_enabled"`
    OfflineSyncEnabled       bool `mapstructure:"offline_sync_enabled"`
    WhatsAppBaileysEnabled   bool `mapstructure:"whatsapp_baileys_enabled"`
    WhatsAppMetaEnabled      bool `mapstructure:"whatsapp_meta_enabled"`
    N8NEmbedded              bool `mapstructure:"n8n_embedded"`
}

// Load carga configuración desde archivo + env vars + defaults
func Load(serviceName string) (*Config, error) {
    v := viper.New()
    v.SetConfigName("config")
    v.SetConfigType("yaml")
    v.AddConfigPath(".")
    v.AddConfigPath("./config")
    v.AddConfigPath("/etc/" + serviceName)
    
    // Environment variables (prefijo APP_)
    v.SetEnvPrefix("APP")
    v.AutomaticEnv()
    v.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))
    
    // Defaults
    setDefaults(v)
    
    // Read config file
    if err := v.ReadInConfig(); err != nil {
        if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
            return nil, err
        }
        // Config file not found, use defaults + env vars
    }
    
    var cfg Config
    if err := v.Unmarshal(&cfg); err != nil {
        return nil, err
    }
    
    // Validate
    if err := validate(cfg); err != nil {
        return nil, err
    }
    
    return &cfg, nil
}
```

### Frontend (Angular Environments)

```typescript
// apps/frontend/src/environments/environment.ts
export const environment = {
  production: false,
  appName: 'RUTAPULSO',
  version: '0.0.0-dev',
  buildDate: new Date().toISOString(),
  
  // API
  apiUrl: 'http://localhost:8080',
  wsUrl: 'ws://localhost:8080',
  grpcUrl: 'http://localhost:9090',
  
  // Auth (OIDC)
  oidc: {
    issuer: 'http://localhost:8080/realms/rutapulso',
    clientId: 'rutapulso-frontend',
    redirectUri: 'http://localhost:4200/auth/callback',
    scopes: ['openid', 'profile', 'email', 'offline_access'],
    pkce: true,
    silentRefresh: true,
  },
  
  // Feature Flags
  features: {
    telemetryIngestion: true,
    offlineSync: true,
    whatsappBaileys: true,
    whatsappMeta: false,
    n8nEmbedded: false,
    mobileApp: false,
    desktopApp: false,
  },
  
  // Observabilidad
  sentry: {
    dsn: '',
    environment: 'local',
    tracesSampleRate: 0.1,
  },
  
  // Map
  map: {
    style: 'https://api.maptiler.com/maps/streets/style.json?key=YOUR_KEY',
    center: [-74.0721, 4.7110], // Bogotá
    zoom: 6,
  },
  
  // PWA
  pwa: {
    enabled: true,
    offlineEnabled: true,
    updateStrategy: 'prompt',
  },
};

// apps/frontend/src/environments/environment.prod.ts
export const environment = {
  production: true,
  appName: 'RUTAPULSO',
  version: '${npm_package_version}',
  buildDate: '${BUILD_DATE}',
  
  apiUrl: 'https://api.rutapulso.com',
  wsUrl: 'wss://api.rutapulso.com',
  grpcUrl: 'https://grpc.rutapulso.com',
  
  oidc: {
    issuer: 'https://auth.rutapulso.com/realms/rutapulso',
    clientId: 'rutapulso-frontend',
    redirectUri: 'https://app.rutapulso.com/auth/callback',
    scopes: ['openid', 'profile', 'email', 'offline_access'],
    pkce: true,
    silentRefresh: true,
  },
  
  features: {
    telemetryIngestion: true,
    offlineSync: true,
    whatsappBaileys: true,
    whatsappMeta: true,
    n8nEmbedded: true,
    mobileApp: true,
    desktopApp: true,
  },
  
  sentry: {
    dsn: 'https://xxx@sentry.io/xxx',
    environment: 'production',
    tracesSampleRate: 0.1,
  },
  
  map: {
    style: 'https://api.maptiler.com/maps/streets/style.json?key=${MAPTILER_KEY}',
    center: [-74.0721, 4.7110],
    zoom: 6,
  },
  
  pwa: {
    enabled: true,
    offlineEnabled: true,
    updateStrategy: 'prompt',
  },
};
```

## Kubernetes Configuration (Kustomize + Helm)

### Base ConfigMap (Versionado en Git)

```yaml
# infrastructure/kubernetes/base/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fleet-service-config
  namespace: rutapulso-platform
  labels:
    app: fleet-service
    managed-by: kustomize
data:
  APP_ENV: "prod"
  APP_LOG_LEVEL: "info"
  APP_LOG_FORMAT: "json"
  APP_SHUTDOWN_TIMEOUT_MS: "30000"
  APP_TENANT_MODE: "multi"
  
  DATABASE_HOST: "rutapulso-prod.cluster-xyz.us-east-1.rds.amazonaws.com"
  DATABASE_PORT: "5432"
  DATABASE_NAME: "rutapulso"
  DATABASE_SSL_MODE: "verify-full"
  DATABASE_MAX_CONNS: "100"
  DATABASE_MIN_CONNS: "10"
  
  REDIS_HOST: "redis-001.xyz.use1.cache.amazonaws.com"
  REDIS_PORT: "6379"
  REDIS_TLS: "true"
  REDIS_CLUSTER: "true"
  REDIS_DB: "0"
  
  NATS_SERVERS: "nats://nats-0:4222,nats://nats-1:4222,nats://nats-2:4222"
  NATS_JETSTREAM_DOMAIN: "rutapulso"
  
  VAULT_ADDR: "https://vault.rutapulso.internal:8200"
  VAULT_NAMESPACE: "platform"
  VAULT_AUTH_METHOD: "kubernetes"
  VAULT_ROLE: "fleet-service"
  VAULT_TRANSIT_KEY: "tenant-prod-pii"
  
  OTEL_EXPORTER_OTLP_ENDPOINT: "http://otel-collector.monitoring:4317"
  OTEL_SERVICE_NAME: "fleet-service"
  OTEL_ENVIRONMENT: "prod"
  OTEL_SAMPLE_RATE: "0.1"
  
  FF_TELEMETRY_INGESTION_ENABLED: "true"
  FF_OFFLINE_SYNC_ENABLED: "true"
  FF_WHATSAPP_BAILEYS_ENABLED: "true"
  FF_WHATSAPP_META_ENABLED: "true"
  FF_N8N_EMBEDDED: "false"
```

### Overlay por Entorno (Kustomize)

```yaml
# infrastructure/kubernetes/overlays/dev/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

namespace: rutapulso-platform

bases:
  - ../../base

patches:
  - target:
      kind: ConfigMap
      name: fleet-service-config
    patch: |-
      - op: replace
        path: /data/APP_ENV
        value: "dev"
      - op: replace
        path: /data/APP_LOG_LEVEL
        value: "debug"
      - op: replace
        path: /data/DATABASE_HOST
        value: "rutapulso-dev.cluster-xyz.us-east-1.rds.amazonaws.com"
      - op: replace
        path: /data/REDIS_HOST
        value: "redis-dev-001.xyz.use1.cache.amazonaws.com"
      - op: replace
        path: /data/OTEL_SAMPLE_RATE
        value: "1.0"
      - op: replace
        path: /data/FF_N8N_EMBEDDED
        value: "false"
```

### Secret Management (External Secrets Operator)

```yaml
# infrastructure/kubernetes/base/externalsecret.yaml
apiVersion: external-secrets.io/v1beta1
kind: ClusterSecretStore
metadata:
  name: vault-backend
spec:
  provider:
    vault:
      server: "https://vault.rutapulso.internal:8200"
      path: "secret"
      version: "v2"
      auth:
        kubernetes:
          mountPath: "kubernetes"
          role: "external-secrets"
      namespace: "platform"
---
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
    - secretKey: DATABASE_PASSWORD
      remoteRef:
        key: database/creds/fleet-service
        property: password
    - secretKey: REDIS_PASSWORD
      remoteRef:
        key: secret/data/rutapulso/prod/redis
        property: password
    - secretKey: NATS_PASSWORD
      remoteRef:
        key: secret/data/rutapulso/prod/nats
        property: password
    - secretKey: JWT_SECRET
      remoteRef:
        key: secret/data/rutapulso/prod/auth
        property: jwt_secret
    - secretKey: WHATSAPP_META_APP_SECRET
      remoteRef:
        key: secret/data/rutapulso/prod/comms
        property: WHATSAPP_META_APP_SECRET
    - secretKey: TELEGRAM_BOT_TOKEN
      remoteRef:
        key: secret/data/rutapulso/prod/comms
        property: TELEGRAM_BOT_TOKEN
    - secretKey: RESEND_API_KEY
      remoteRef:
        key: secret/data/rutapulso/prod/comms
        property: RESEND_API_KEY
```

### Helm Values (Para Servicios con Chart)

```yaml
# infrastructure/helm/fleet-service/values.yaml
replicaCount: 3

image:
  repository: ghcr.io/rutapulso/fleet-service
  pullPolicy: IfNotPresent
  tag: "v1.2.3"

service:
  type: ClusterIP
  port: 8080
  grpcPort: 9090

resources:
  limits:
    cpu: 2000m
    memory: 2Gi
  requests:
    cpu: 500m
    memory: 512Mi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 20
  targetCPUUtilizationPercentage: 70
  targetMemoryUtilizationPercentage: 80

config:
  app:
    env: prod
    logLevel: info
    logFormat: json
    shutdownTimeoutMs: 30000
    tenantMode: multi
  
  database:
    host: rutapulso-prod.cluster-xyz.us-east-1.rds.amazonaws.com
    port: 5432
    name: rutapulso
    sslMode: verify-full
    maxConns: 100
    minConns: 10
  
  redis:
    host: redis-001.xyz.use1.cache.amazonaws.com
    port: 6379
    tls: true
    cluster: true
  
  nats:
    servers: "nats://nats-0:4222,nats://nats-1:4222,nats://nats-2:4222"
    jetstreamDomain: rutapulso
  
  vault:
    addr: https://vault.rutapulso.internal:8200
    namespace: platform
    authMethod: kubernetes
    role: fleet-service
    transitKey: tenant-prod-pii
  
  observability:
    otelEndpoint: http://otel-collector.monitoring:4317
    serviceName: fleet-service
    environment: prod
    sampleRate: 0.1

secrets:
  # Inyectados via ExternalSecrets, no aquí
  enabled: false

podAnnotations:
  prometheus.io/scrape: "true"
  prometheus.io/port: "8080"
  prometheus.io/path: "/metrics"

serviceAccount:
  create: true
  annotations:
    vault.hashicorp.com/agent-inject: "true"
    vault.hashicorp.com/role: "fleet-service"
    vault.hashicorp.com/agent-inject-secret-database: "database/creds/fleet-service"
    vault.hashicorp.com/agent-inject-template-database: |
      {{- with secret "database/creds/fleet-service" -}}
      export DATABASE_PASSWORD="{{ .Data.password }}"
      {{- end }}
```

## Feature Flags (Runtime, Dynamic)

### Arquitectura

```mermaid
flowchart LR
    subgraph Sources["Feature Flag Sources"]
        ConfigMap["ConfigMap\n(Git-managed, static)"]
        VaultKV["Vault KV\n(Dynamic, encrypted)"]
        Unleash["Unleash/LaunchDarkly\n(Advanced targeting)"]
    end
    
    subgraph Evaluation["Evaluation"]
        Middleware["AuthZ Middleware\n(OPA + Flags)"]
        Service["Service Logic\n(Flag checks)"]
        Frontend["Frontend\n(TanStack Query + Context)"]
    end
    
    subgraph Audit["Audit"]
        Log["Structured Log\n(who, flag, old, new)"]
        Metric["Metrics\n(flag_evaluation_total)"]
    end
    
    ConfigMap --> Middleware
    VaultKV --> Middleware
    Unleash --> Middleware
    
    Middleware --> Service
    Middleware --> Frontend
    
    Middleware --> Log
    Middleware --> Metric
```

### Implementación (Go)

```go
// apps/backend-go/internal/shared/featureflags/flags.go
package featureflags

import (
    "context"
    "sync"
    "time"
    
    "github.com/redis/go-redis/v9"
)

type FlagStore interface {
    Get(ctx context.Context, key string) (bool, error)
    Set(ctx context.Context, key string, value bool, ttl time.Duration) error
    Watch(ctx context.Context, keys ...string) (<-chan FlagChange, error)
}

type FlagChange struct {
    Key   string
    Old   bool
    New   bool
    Source string
}

type RedisFlagStore struct {
    client *redis.Client
    prefix string
}

func NewRedisFlagStore(client *redis.Client, prefix string) *RedisFlagStore {
    return &RedisFlagStore{client: client, prefix: prefix}
}

func (s *RedisFlagStore) Get(ctx context.Context, key string) (bool, error) {
    val, err := s.client.Get(ctx, s.prefix+key).Bool()
    if err == redis.Nil {
        return false, nil // Default false
    }
    return val, err
}

func (s *RedisFlagStore) Set(ctx context.Context, key string, value bool, ttl time.Duration) error {
    return s.client.Set(ctx, s.prefix+key, value, ttl).Err()
}

func (s *RedisFlagStore) Watch(ctx context.Context, keys ...string) (<-chan FlagChange, error) {
    // Implementar con Redis Pub/Sub o Keyspace notifications
    ch := make(chan FlagChange)
    // ...
    return ch, nil
}

// Feature Flag Registry (compile-time keys)
type FlagKey string

const (
    FlagTelemetryIngestion     FlagKey = "telemetry.ingestion.enabled"
    FlagOfflineSync            FlagKey = "offline.sync.enabled"
    FlagWhatsAppBaileys        FlagKey = "whatsapp.baileys.enabled"
    FlagWhatsAppMeta           FlagKey = "whatsapp.meta.enabled"
    FlagN8NEmbedded            FlagKey = "n8n.embedded.enabled"
    FlagMobileApp              FlagKey = "mobile.app.enabled"
    FlagDesktopApp             FlagKey = "desktop.app.enabled"
    FlagMaintenancePredictive  FlagKey = "maintenance.predictive.enabled"
    FlagFuelAnomalyDetection   FlagKey = "fuel.anomaly.detection.enabled"
    FlagTireTPMSIntegration    FlagKey = "tire.tpms.integration.enabled"
)

// FeatureFlags provides type-safe access
type FeatureFlags struct {
    store FlagStore
    cache map[FlagKey]bool
    mu    sync.RWMutex
    ttl   time.Duration
}

func NewFeatureFlags(store FlagStore, ttl time.Duration) *FeatureFlags {
    return &FeatureFlags{store: store, cache: make(map[FlagKey]bool), ttl: ttl}
}

func (f *FeatureFlags) IsEnabled(ctx context.Context, key FlagKey) (bool, error) {
    // Check cache first
    f.mu.RLock()
    if val, ok := f.cache[key]; ok {
        f.mu.RUnlock()
        return val, nil
    }
    f.mu.RUnlock()
    
    // Fetch from store
    val, err := f.store.Get(ctx, string(key))
    if err != nil {
        return false, err
    }
    
    // Update cache
    f.mu.Lock()
    f.cache[key] = val
    f.mu.Unlock()
    
    return val, nil
}

func (f *FeatureFlags) InvalidateCache(key FlagKey) {
    f.mu.Lock()
    delete(f.cache, key)
    f.mu.Unlock()
}
```

### Uso en Servicios

```go
// En handler
func (h *VehicleHandler) CreateVehicle(c *gin.Context) {
    ctx := c.Request.Context()
    
    // Check feature flag
    enabled, err := h.flags.IsEnabled(ctx, featureflags.FlagTelemetryIngestion)
    if err != nil {
        h.logger.Error("flag check failed", "flag", "telemetry.ingestion.enabled", "error", err)
        // Fail open o closed según criticidad
        enabled = true // Fail open para feature no crítica
    }
    
    if !enabled {
        c.JSON(http.StatusServiceUnavailable, gin.H{
            "error": "feature_unavailable",
            "message": "Telemetry ingestion temporarily disabled",
        })
        return
    }
    
    // ... resto del handler
}
```

## Configuración de Secretos (Vault)

### Estructura de Secrets en Vault

```
secret/
├── data/
│   ├── rutapulso/
│   │   ├── prod/
│   │   │   ├── auth/
│   │   │   │   ├── jwt_secret
│   │   │   │   ├── oidc_client_secret
│   │   │   ├── comms/
│   │   │   │   ├── WHATSAPP_META_APP_SECRET
│   │   │   │   ├── TELEGRAM_BOT_TOKEN
│   │   │   │   ├── RESEND_API_KEY
│   │   │   │   ├── PUSH_VAPID_PRIVATE_KEY
│   │   │   ├── db/
│   │   │   │   ├── postgres_superuser
│   │   │   ├── redis/
│   │   │   │   ├── password
│   │   │   ├── nats/
│   │   │   │   ├── password
│   │   ├── dev/
│   │   │   ├── ... (same structure)
│   │   ├── staging/
│   │   │   ├── ... (same structure)
database/
├── creds/
│   ├── fleet-service
│   ├── maintenance-service
│   ├── telemetry-service
│   ├── fuel-service
│   ├── tires-service
│   ├── inventory-service
│   ├── crm-service
│   ├── finance-service
│   ├── auth-service
│   ├── comms-service
│   ├── automation-service
pki/
├── issue/
│   ├── rutapulso-internal/
│   ├── rutapulso-external/
transit/
├── keys/
│   ├── tenant-prod-pii
│   ├── tenant-dev-pii
│   ├── tenant-staging-pii
```

### Rotación de Secretos

```yaml
# Vault Rotation Policy (configurado en Vault)
# Para database credentials: TTL 1h, max_ttl 24h
# Para API keys: Rotación manual cada 90 días via pipeline
# Para TLS certs: Auto-rotación 24h (SPIRE) / 90d (Let's Encrypt)

# Pipeline de rotación (GitHub Actions)
# .github/workflows/secret-rotation.yml
name: Secret Rotation
on:
  schedule:
    - cron: '0 2 * * 0'  # Weekly Sunday 2AM
  workflow_dispatch:

jobs:
  rotate-api-keys:
    runs-on: ubuntu-latest
    steps:
      - name: Rotate WhatsApp Meta Secret
        run: |
          # 1. Generate new secret in Meta Developer Console
          # 2. Update Vault
          vault kv put secret/rutapulso/prod/comms WHATSAPP_META_APP_SECRET=$NEW_SECRET
          
          # 3. Restart affected deployments
          kubectl rollout restart deployment/comms-service -n rutapulso-platform
      
      - name: Rotate Telegram Bot Token
        run: |
          # Via BotFather API
          # Update Vault
          vault kv put secret/rutapulso/prod/comms TELEGRAM_BOT_TOKEN=$NEW_TOKEN
          
          # Restart
          kubectl rollout restart deployment/comms-service -n rutapulso-platform
      
      - name: Rotate Resend API Key
        run: |
          # Via Resend API
          # Update Vault
          vault kv put secret/rutapulso/prod/comms RESEND_API_KEY=$NEW_KEY
          
          # Restart
          kubectl rollout restart deployment/comms-service -n rutapulso-platform
```

## Validación de Configuración en CI

```yaml
# .github/workflows/config-validation.yml
name: Config Validation
on: [push, pull_request]

jobs:
  validate-go-config:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Validate Go Config Structs
        run: |
          cd apps/backend-go
          go vet ./internal/shared/config/...
          go test ./internal/shared/config/...
  
  validate-k8s-config:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Kustomize Build (all overlays)
        run: |
          for env in local dev staging prod; do
            kustomize build infrastructure/kubernetes/overlays/$env > /dev/null
          done
      - name: Helm Lint
        run: |
          for chart in infrastructure/helm/*/; do
            helm lint "$chart"
          done
      - name: Validate ExternalSecrets
        run: |
          kubectl apply --dry-run=client -k infrastructure/kubernetes/overlays/prod
  
  validate-frontend-env:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Check Environment Files
        run: |
          # Verificar que no hay secretos en environment files
          ! grep -r "password\|secret\|key\|token" apps/frontend/src/environments/ --include="*.ts" | grep -v ".example" || exit 1
```

## Decisiones Relacionadas

- [ADR-0010](../adr/0010-pnpm-turborepo.md): pnpm + Turborepo
- [Architecture - Deployment](../architecture/deployment.md)
- [Security - Auth](../security/auth.md)
- [Security - Data Classification](../security/data-classification.md)