---
title: Operaciones — Despliegue y Rollback
owner: platform-team
sources:
  - .github/workflows/
  - infrastructure/kubernetes/**/argocd/
  - infrastructure/helm/**/
  - docs/architecture/deployment.md
verified: 38cd8c7
status: current
---

# Despliegue y Rollback

## Estrategia de Despliegue: GitOps con ArgoCD + Argo Rollouts

```mermaid
flowchart TB
    subgraph CI["Continuous Integration (GitHub Actions)"]
        Push["Push / PR"] --> Lint["Lint + Typecheck"]
        Lint --> Test["Unit + Integration + E2E Tests"]
        Test --> Build["Build Docker Images\nMulti-arch (amd64/arm64)"]
        Build --> Scan["Security Scan\n(Trivy, Gosec, npm audit)"]
        Scan --> PushReg["Push to Registry\n(GHCR/ECR/GAR)"]
        PushReg --> HelmPub["Publish Helm Chart\n(OCI Registry)"]
    end
    
    subgraph CD["Continuous Deployment (ArgoCD)"]
        HelmPub --> ArgoCD["ArgoCD Detects\nNew Chart Version"]
        ArgoCD --> Dev["dev Environment\nAuto-sync: ON"]
        Dev --> Staging["staging Environment\nManual Promote"]
        Staging --> Prod["prod Environment\nManual Promote\nCanary Analysis"]
    end
    
    subgraph Rollout["Progressive Delivery (Argo Rollouts)"]
        Prod --> Canary["Canary Deployment\n10% → 30% → 50% → 100%"]
        Canary --> Analysis["Analysis Templates\nSuccess Rate, Latency P99, Error Rate"]
        Analysis -->|Pass| Full["Full Rollout"]
        Analysis -->|Fail| Rollback["Auto Rollback"]
    end
    
    subgraph Observability["Observabilidad del Deploy"]
        Full --> Metrics["Métricas Golden Signals\nDashboards + Alertas"]
        Rollback --> Alerts["Alertas P1\nPagerDuty + Slack"]
    end
```

## Pipeline CI (GitHub Actions)

### Workflow Principal (`.github/workflows/ci.yml`)

```yaml
name: CI Pipeline
on:
  push:
    branches: [dev, main]
  pull_request:
    branches: [dev, main]
    types: [opened, synchronize, reopened, ready_for_review]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  # ============================================
  # LINT & TYPECHECK
  # ============================================
  lint-typecheck:
    name: Lint & Typecheck
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with: { version: 9, run_install: false }
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Lint (Frontend + TS Backend + Packages)
        run: pnpm lint
      
      - name: Typecheck (Frontend + TS Backend + Packages)
        run: pnpm typecheck
      
      - name: Format Check
        run: pnpm format:check

  # ============================================
  # GO LINT & VET
  # ============================================
  go-lint:
    name: Go Lint & Vet
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Go
        uses: actions/setup-go@v5
        with: { go-version: '1.22', cache: true }
      
      - name: Download dependencies
        run: cd apps/backend-go && go mod download
      
      - name: Go Vet
        run: cd apps/backend-go && go vet ./...
      
      - name: GolangCI-Lint
        uses: golangci/golangci-lint-action@v6
        with:
          version: latest
          working-directory: apps/backend-go
          args: --timeout=10m

  # ============================================
  # UNIT TESTS
  # ============================================
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: rutapulso
          POSTGRES_PASSWORD: rutapulso_test
          POSTGRES_DB: rutapulso_test
        ports: [5432:5432]
        options: >-
          --health-cmd "pg_isready -U rutapulso"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7
        ports: [6379:6379]
        options: --health-cmd "redis-cli ping" --health-interval 10s --health-timeout 5s --health-retries 5
      nats:
        image: nats:2.10-jetstream
        ports: [4222:4222, 8222:8222]
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup pnpm/Node
        uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      
      - name: Setup Go
        uses: actions/setup-go@v5
        with: { go-version: '1.22', cache: true }
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Run Unit Tests (Frontend + TS Backend + Packages)
        run: pnpm test --run
        env:
          DATABASE_URL: postgresql://rutapulso:rutapulso_test@localhost:5432/rutapulso_test?sslmode=disable
          REDIS_URL: redis://localhost:6379
          NATS_URL: nats://localhost:4222
      
      - name: Run Go Unit Tests
        run: |
          cd apps/backend-go
          go test -race -coverprofile=coverage.out -covermode=atomic ./...
        env:
          DATABASE_URL: postgresql://rutapulso:rutapulso_test@localhost:5432/rutapulso_test?sslmode=disable
          REDIS_URL: redis://localhost:6379
          NATS_URL: nats://localhost:4222

  # ============================================
  # INTEGRATION TESTS
  # ============================================
  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    needs: [lint-typecheck, go-lint, unit-tests]
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: rutapulso
          POSTGRES_PASSWORD: rutapulso_test
          POSTGRES_DB: rutapulso_test
        ports: [5432:5432]
        options: >-
          --health-cmd "pg_isready -U rutapulso"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7
        ports: [6379:6379]
      nats:
        image: nats:2.10-jetstream
        ports: [4222:4222]
    
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - uses: actions/setup-go@v5
        with: { go-version: '1.22', cache: true }
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Run Integration Tests
        run: pnpm test:integration
        env:
          DATABASE_URL: postgresql://rutapulso:rutapulso_test@localhost:5432/rutapulso_test?sslmode=disable
          REDIS_URL: redis://localhost:6379
          NATS_URL: nats://localhost:4222

  # ============================================
  # E2E TESTS (solo en dev/main)
  # ============================================
  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: [lint-typecheck, go-lint, unit-tests]
    if: github.ref == 'refs/heads/dev' || github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Build Frontend
        run: cd apps/frontend && pnpm build
      
      - name: Start Dev Environment (Docker Compose)
        run: |
          docker compose -f infrastructure/docker/docker-compose.yml up -d
          sleep 30
          pnpm db:migrate
          pnpm db:seed
      
      - name: Run Playwright E2E Tests
        run: cd apps/frontend && pnpm test:e2e
        env:
          FRONTEND_URL: http://localhost:4200
          API_URL: http://localhost:3000
      
      - name: Upload Playwright Report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: apps/frontend/test-results/

  # ============================================
  # BUILD & PUSH IMAGES
  # ============================================
  build:
    name: Build & Push Images
    runs-on: ubuntu-latest
    needs: [lint-typecheck, go-lint, unit-tests]
    if: github.event_name != 'pull_request' || github.event.pull_request.draft == false
    permissions:
      contents: read
      packages: write
      attestations: write
      id-token: write
    strategy:
      matrix:
        service:
          - fleet-service
          - maintenance-service
          - telemetry-service
          - fuel-service
          - tires-service
          - inventory-service
          - crm-service
          - finance-service
          - auth-service
          - comms-service
          - automation-service
          - api-gateway
          - bff-service
          - frontend
    steps:
      - uses: actions/checkout@v4
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3
      
      - name: Log in to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/${{ matrix.service }}
          tags: |
            type=ref,event=branch
            type=sha,prefix={{branch}}-
            type=raw,value=latest,enable={{is_default_branch}}
      
      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: .
          file: apps/${{ matrix.service }}/Dockerfile
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          platforms: linux/amd64,linux/arm64
          attestations: type=sbom,generator=image

  # ============================================
  # SECURITY SCAN
  # ============================================
  security-scan:
    name: Security Scan
    runs-on: ubuntu-latest
    needs: [build]
    steps:
      - uses: actions/checkout@v4
      
      - name: Run Trivy (FS)
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          format: 'sarif'
          severity: 'CRITICAL,HIGH'
      
      - name: Run Trivy (Images)
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: '${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/*:${{ github.sha }}'
          format: 'sarif'
          severity: 'CRITICAL,HIGH'
      
      - name: Run Gosec (Go)
        uses: securego/gosec@master
        with:
          args: ./apps/backend-go/...
      
      - name: Run npm audit
        run: pnpm audit --audit-level=high
      
      - name: Generate SBOM (Syft)
        uses: anchore/sbom-action@v0
        with:
          format: spdx-json
          output-file: sbom.spdx.json
      
      - name: Upload SBOM
        uses: actions/upload-artifact@v4
        with:
          name: sbom
          path: sbom.spdx.json

  # ============================================
  # PUBLISH HELM CHARTS
  # ============================================
  publish-helm:
    name: Publish Helm Charts
    runs-on: ubuntu-latest
    needs: [build, security-scan]
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      
      - name: Set up Helm
        uses: azure/setup-helm@v4
      
      - name: Log in to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Package and Push Charts
        run: |
          for chart in infrastructure/helm/*/; do
            chart_name=$(basename "$chart")
            helm package "$chart" --app-version "${{ github.sha }}" --version "0.1.${{ github.run_number }}"
            helm push "${chart_name}-0.1.${{ github.run_number }}.tgz" oci://${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/charts
          done
```

## ArgoCD Applications

### App of Apps Pattern

```yaml
# infrastructure/kubernetes/argocd/applications.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: rutapulso-platform
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: rutapulso
  source:
    repoURL: https://github.com/ipproyectosysoluciones/rutapulso.git
    targetRevision: dev
    path: infrastructure/kubernetes/overlays/dev
  destination:
    server: https://kubernetes.default.svc
    namespace: rutapulso-platform
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
      allowEmpty: false
    syncOptions:
      - CreateNamespace=true
      - PrunePropagationPolicy=foreground
      - PruneLast=true
    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m
---
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: rutapulso-monitoring
  namespace: argocd
spec:
  project: rutapulso
  source:
    repoURL: https://github.com/ipproyectosysoluciones/rutapulso.git
    targetRevision: dev
    path: infrastructure/kubernetes/overlays/dev/monitoring
  destination:
    server: https://kubernetes.default.svc
    namespace: monitoring
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
```

### Production Application con Rollout

```yaml
# infrastructure/kubernetes/overlays/prod/fleet-service-rollout.yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: fleet-service
  namespace: rutapulso-platform
  labels:
    app: fleet-service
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
        - analysis:
            templates:
              - templateName: success-rate
        - setWeight: 30
        - pause: {duration: 10m}
        - analysis:
            templates:
              - templateName: latency-p99
        - setWeight: 50
        - pause: {duration: 10m}
        - analysis:
            templates:
              - templateName: error-rate
        - setWeight: 100
      canaryService: fleet-service-canary
      stableService: fleet-service-stable
      trafficRouting:
        istio:
          virtualService:
            name: fleet-service
      analysis:
        templates:
          - templateName: success-rate
          - templateName: latency-p99
          - templateName: error-rate
        startingStep: 1
        args:
          - name: service-name
            value: fleet-service
  selector:
    matchLabels:
      app: fleet-service
  template:
    metadata:
      labels:
        app: fleet-service
      annotations:
        prometheus.io/scrape: "true"
        prometheus.io/port: "8080"
    spec:
      serviceAccountName: fleet-service
      containers:
        - name: fleet-service
          image: ghcr.io/ipproyectosysoluciones/rutapulso/fleet-service:v1.2.3
          ports:
            - containerPort: 8080
            - containerPort: 9090
          envFrom:
            - configMapRef:
                name: fleet-service-config
            - secretRef:
                name: fleet-service-secrets
          resources:
            requests:
              cpu: "500m"
              memory: "512Mi"
            limits:
              cpu: "2000m"
              memory: "2Gi"
          livenessProbe:
            httpGet:
              path: /health/live
              port: 8080
            initialDelaySeconds: 10
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 8080
            initialDelaySeconds: 5
            periodSeconds: 5
```

### Analysis Templates (Prometheus)

```yaml
# infrastructure/kubernetes/argocd/analysis-templates.yaml
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: success-rate
  namespace: rutapulso-platform
spec:
  args:
    - name: service-name
  metrics:
    - name: success-rate
      interval: 1m
      successCondition: result[0] >= 0.995
      failureLimit: 3
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            sum(rate(http_requests_total{service="{{args.service-name}}",code=~"2.."}[5m])) 
            / 
            sum(rate(http_requests_total{service="{{args.service-name}}"}[5m]))
---
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: latency-p99
  namespace: rutapulso-platform
spec:
  args:
    - name: service-name
  metrics:
    - name: latency-p99
      interval: 1m
      successCondition: result[0] <= 0.5
      failureLimit: 3
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            histogram_quantile(0.99, 
              sum(rate(http_request_duration_seconds_bucket{service="{{args.service-name}}"}[5m])) by (le)
            )
---
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: error-rate
  namespace: rutapulso-platform
spec:
  args:
    - name: service-name
  metrics:
    - name: error-rate
      interval: 1m
      successCondition: result[0] <= 0.01
      failureLimit: 3
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            sum(rate(http_requests_total{service="{{args.service-name}}",code=~"5.."}[5m])) 
            / 
            sum(rate(http_requests_total{service="{{args.service-name}}"}[5m]))
---
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: pod-restarts
  namespace: rutapulso-platform
spec:
  args:
    - name: service-name
  metrics:
    - name: pod-restarts
      interval: 2m
      successCondition: result[0] == 0
      failureLimit: 1
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            sum(increase(kube_pod_container_status_restarts_total{namespace="rutapulso-platform",container="{{args.service-name}}"}[10m]))
```

## Procedimientos de Rollback

### Rollback Automático (Argo Rollouts)

```bash
# Argo Rollouts hace rollback automático si:
# 1. Analysis template falla (successCondition false por failureLimit veces)
# 2. Pod restarts detectados
# 3. Manual abort

# Ver estado del rollout
kubectl argo rollouts get rollout fleet-service -n rutapulso-platform --watch

# Abortar rollout en progreso (trigger rollback)
kubectl argo rollouts abort rollout fleet-service -n rutapulso-platform

# Rollback manual a revisión anterior
kubectl argo rollouts undo rollout fleet-service -n rutapulso-platform --to-revision=3

# Ver historial
kubectl argo rollouts history rollout fleet-service -n rutapulso-platform
```

### Rollback Manual (ArgoCD)

```bash
# 1. Via ArgoCD UI: Applications → fleet-service → History → Rollback
# 2. Via CLI:
argocd app rollback rutapulso-fleet-service 5

# 3. Ver revisiones disponibles
argocd app history rutapulso-fleet-service
```

### Rollback de Base de Datos (Migraciones)

```bash
# 1. Identificar migración problemática
kubectl logs -n rutapulso-platform job/fleet-migrate-123

# 2. Rollback migración (golang-migrate)
# Opción A: Down migration
migrate -path ./migrations -database "$DATABASE_URL" down 1

# Opción B: Restore PITR (RDS)
# AWS Console → RDS → Restore to point in time → Select timestamp before migration

# Opción C: Blue-Green Deploy
# 1. Deploy versión anterior a namespace paralelo (rutapulso-platform-v2)
# 2. Switch Service/Ingress selector
# 3. Validar health checks
# 4. Deprecar namespace fallido

# 3. Verificar integridad post-rollback
pnpm db:verify
```

### Rollback de Helm Chart

```bash
# Via Helm directamente (si ArgoCD no responde)
helm rollback fleet-service 3 -n rutapulso-platform

# Ver historial
helm history fleet-service -n rutapulso-platform

# Via ArgoCD (preferido - mantiene GitOps)
argocd app rollback rutapulso-fleet-service 3
```

## Blue-Green Deployment (Para Cambios Críticos)

```yaml
# infrastructure/kubernetes/overlays/prod/blue-green.yaml
apiVersion: v1
kind: Service
metadata:
  name: fleet-service-bluegreen
  namespace: rutapulso-platform
spec:
  selector:
    app: fleet-service
    version: active  # Label que se switchea
  ports:
    - port: 8080
      targetPort: 8080
---
# Deploy nueva versión con label version: preview
# Validar health checks en preview
# Switch Service selector: version: active -> version: preview
# kubectl patch service fleet-service-bluegreen -p '{"spec":{"selector":{"version":"preview"}}}' -n rutapulso-platform
# Validar tráfico
# Rollback: switch back to version: active
```

## Checklist Pre-Deploy (Go/No-Go)

| Check | Responsable | Herramienta | Criterio Pass |
|-------|-------------|-------------|---------------|
| CI Pipeline verde | Dev | GitHub Actions | All jobs pass |
| Security scan sin CRITICAL/HIGH | SecOps | Trivy, Gosec | 0 findings |
| Unit tests ≥ 80% coverage nuevo código | Dev | Coverage report | ✅ |
| Integration tests pass | Dev | Test report | ✅ |
| E2E tests pass (critical paths) | QA | Playwright report | ✅ |
| Performance benchmark dentro SLOs | Platform | k6/Locust | P99 < 500ms |
| DB migraciones probadas en staging | DBA | Staging deploy | ✅ |
| Feature flags revisadas | PM | ConfigMap/Vault | Documentadas |
| Runbooks actualizados | SRE | Docs | ✅ |
| On-call rota confirmada | SRE | PagerDuty | ✅ |
| Rollback plan documentado | SRE | Runbook | ✅ |

## Post-Deploy Validation

```bash
# 1. Health checks
kubectl get pods -n rutapulso-platform -l app=fleet-service
kubectl get rollout fleet-service -n rutapulso-platform

# 2. Smoke tests (automatizados en pipeline)
curl -f https://api.rutapulso.com/health/live
curl -f https://api.rutapulso.com/health/ready

# 3. Métricas clave (5 min post-deploy)
# - Error rate < 0.1%
# - Latency P99 < SLO
# - Throughput normal
# - Pod restarts = 0

# 4. Business metrics (15 min post-deploy)
# - Vehicle CRUD ops normal
# - Maintenance order creation normal
# - API auth success rate > 99.9%

# 5. Canary promotion (si aplica)
kubectl argo rollouts promote fleet-service -n rutapulso-platform
```

## Incident Response durante Deploy

```mermaid
flowchart TD
    DeployStart["Deploy Iniciado"] --> CanaryRunning["Canary Running\n(10% traffic)"]
    CanaryRunning --> AnalysisCheck{"Analysis Pass?"}
    AnalysisCheck -->|Yes| IncreaseWeight["Increase Weight\n30% → 50% → 100%"]
    AnalysisCheck -->|No| AutoRollback["Auto Rollback\nTriggered"]
    IncreaseWeight --> FullRollout["Full Rollout\n100% traffic"]
    FullRollout --> PostDeployCheck{"Post-Deploy\nMetrics OK?"}
    PostDeployCheck -->|Yes| DeploySuccess["✅ Deploy Successful"]
    PostDeployCheck -->|No| ManualDecision{"Manual Decision"}
    ManualDecision -->|Rollback| ManualRollback["Manual Rollback\nkubectl argo rollouts undo"]
    ManualDecision -->|Investigate| Investigate["Investigate + Fix\nNew Deploy"]
    AutoRollback --> Alert["🚨 P1 Alert\nPagerDuty + Slack"]
    ManualRollback --> Alert
    Alert --> PostMortem["Post-Mortem\nWithin 24h"]
```

## Decisiones Relacionadas

- [Architecture - Deployment](../architecture/deployment.md)
- [Architecture - NFRs](../architecture/nfr.md)
- [Operations - Errors](errors.md)
- [Operations - Config](config.md)