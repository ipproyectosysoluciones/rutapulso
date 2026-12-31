---
title: 0008 — n8n Self-Hosted para Automatización
owner: platform-team
sources:
  - docs/PRD.md
  - infrastructure/docker/
verified: 9f56310
status: accepted
---

# 0008. n8n Self-Hosted para Automatización

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, Automation Engineer
- **Affects:** Automation integration, infrastructure/docker

> **Note:** This ADR documents the design for n8n self-hosted automation. The original ADR referenced a TypeScript automation service and Kubernetes infrastructure that were not implemented. n8n runs as an external self-hosted service (Docker/K8s) integrated via REST/webhooks with the Go backend.

## Context

RUTAPULSO requiere automatización operativa para:

- **Workflows core:** Mantenimiento preventivo, alertas telemetría, tanqueos anómalos, rendimiento bajo, vencimientos docs, cotizaciones, facturación recurrente, onboarding conductor
- **Workflows custom:** Operations Managers necesitan crear workflows visuales (no-code/low-code)
- **Integración nativa:** Triggers desde eventos de dominio (Maintenance, Telemetry, Fuel, Tires, Inventory, CRM, Finance)
- **Observabilidad:** Execution logs, metrics, alertas en fallos
- **Multi-tenancy:** Workflows aislados por tenant, credentials隔离

Opciones evaluadas:

1. **n8n Self-Hosted:** Visual workflow editor, 400+ integraciones, TypeScript, extensible con custom nodes, queue mode (Redis), HA support
2. **Temporal.io:** Durable execution, TypeScript/Go, pero no visual editor para business users
3. **Camunda/Zeebe:** BPMN, enterprise, pero complejo, Java-centric, no visual para no-técnicos
4. **Custom Engine:** Control total, pero reinventar rueda (editor, ejecución, retry, scheduling, monitoring)
5. **Zapier/Make (SaaS):** No self-hosted, datos salen de infra, costo por task, vendor lock-in

## Decision

**We will use n8n Self-Hosted (Docker/Kubernetes, Queue Mode, HA) as the automation platform, with custom RUTAPULSO nodes for domain integration.**

n8n runs as an external service. The Go backend integrates via:
- NATS JetStream events triggering n8n webhooks
- Direct HTTP calls from Go services to n8n webhook endpoints
- Custom n8n nodes (TypeScript) calling Go backend REST APIs

### Arquitectura

```mermaid
flowchart TB
    subgraph n8n["n8n Platform (External)"]
        Main["n8n Main\n(Editor + Webhook + Scheduler)"]
        Workers["n8n Workers (x3+)\n(Queue Mode - Execution)"]
        Redis["Redis Cluster\n(Queue + Cache + Pub/Sub)"]
        Postgres["PostgreSQL\n(Workflows + Credentials + Executions)"]
    end
    
    subgraph Domain["Core Domain Services (Go)"]
        Events["Domain Events\n(NATS JetStream)"]
        API["REST/gRPC APIs"]
    end
    
    subgraph Custom["Custom RUTAPULSO Nodes (TypeScript)"]
        Node1["Create Maintenance Order"]
        Node2["Send WhatsApp Template"]
        Node3["Query Telemetry"]
        Node4["Calculate Fuel Efficiency"]
        Node5["Generate Invoice"]
        Node6["Trigger Webhook"]
    end
    
    Events -->|Trigger via Go Webhook Adapter| Main
    API -->|Direct Calls| Main
    Main -->|Queue| Redis
    Redis --> Workers
    Workers -->|Execute| Node1
    Workers -->|Execute| Node2
    Workers -->|Execute| Node3
    Workers -->|Execute| Node4
    Workers -->|Execute| Node5
    Workers -->|Execute| Node6
    Workers -->|Persist| Postgres
    Main -->|Editor| Custom
    
    Vault["HashiCorp Vault"] -.->|Credentials| Postgres
    Keycloak["Keycloak (OIDC)"] -.->|SSO| Main
```

### n8n Deployment (Docker Compose / Kubernetes)

```yaml
# docker-compose.n8n.yaml (simplified)
services:
  n8n-main:
    image: n8nio/n8n:1.50.0
    environment:
      - N8N_HOST=automation.rutapulso.com
      - N8N_PROTOCOL=https
      - N8N_PORT=5678
      - WEBHOOK_URL=https://automation.rutapulso.com
      - N8N_EDITOR_BASE_URL=https://automation.rutapulso.com
      - EXECUTIONS_MODE=queue
      - QUEUE_BULL_REDIS_HOST=redis
      - QUEUE_BULL_REDIS_PORT=6379
      - QUEUE_BULL_REDIS_DB=1
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=n8n
      - N8N_ENCRYPTION_KEY=${N8N_ENCRYPTION_KEY}
      - N8N_JWT_AUTH_ENABLED=true
      - N8N_JWT_AUTH_ISSUER=https://auth.rutapulso.com/realms/rutapulso
      - N8N_JWT_AUTH_AUDIENCE=n8n
      - N8N_CUSTOM_EXTENSIONS=/home/node/.n8n/custom
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      - redis
      - postgres

  n8n-worker:
    image: n8nio/n8n:1.50.0
    command: worker
    environment:
      - EXECUTIONS_MODE=queue
      - QUEUE_BULL_REDIS_HOST=redis
      - QUEUE_BULL_REDIS_PORT=6379
      - QUEUE_BULL_REDIS_DB=1
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=n8n
      - N8N_ENCRYPTION_KEY=${N8N_ENCRYPTION_KEY}
    deploy:
      replicas: 3
    depends_on:
      - redis
      - postgres

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=n8n
      - POSTGRES_USER=n8n
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

### Custom Nodes RUTAPULSO (TypeScript, published as npm package)

```typescript
// packages/n8n-nodes-rutapulso/nodes/CreateMaintenanceOrder/CreateMaintenanceOrder.node.ts
import { INodeType, INodeTypeDescription, IExecuteFunctions, IDataObject } from 'n8n-workflow';

export class CreateMaintenanceOrder implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'RUTAPULSO: Create Maintenance Order',
    name: 'createMaintenanceOrder',
    group: ['transform'],
    version: 1,
    description: 'Create a maintenance order in RUTAPULSO',
    defaults: { name: 'Create Maintenance Order' },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [
      { name: 'rutapulsoApi', required: true },
    ],
    properties: [
      {
        displayName: 'Tenant ID',
        name: 'tenantId',
        type: 'string',
        required: true,
        default: '={{$credentials.tenantId}}',
        description: 'Tenant identifier',
      },
      {
        displayName: 'Vehicle ID',
        name: 'vehicleId',
        type: 'string',
        required: true,
        description: 'Vehicle to create order for',
      },
      {
        displayName: 'Type',
        name: 'type',
        type: 'options',
        required: true,
        options: [
          { name: 'Preventive', value: 'PREVENTIVE' },
          { name: 'Corrective', value: 'CORRECTIVE' },
          { name: 'Predictive', value: 'PREDICTIVE' },
          { name: 'Improvement', value: 'IMPROVEMENT' },
        ],
        default: 'PREVENTIVE',
      },
      {
        displayName: 'Priority',
        name: 'priority',
        type: 'options',
        required: true,
        options: [
          { name: 'Critical', value: 'CRITICAL' },
          { name: 'High', value: 'HIGH' },
          { name: 'Medium', value: 'MEDIUM' },
          { name: 'Low', value: 'LOW' },
        ],
        default: 'MEDIUM',
      },
      {
        displayName: 'Description',
        name: 'description',
        type: 'string',
        required: true,
        description: 'Order description',
      },
      {
        displayName: 'Odometer',
        name: 'odometer',
        type: 'number',
        required: true,
        description: 'Current odometer reading',
      },
      {
        displayName: 'Workshop ID (Optional)',
        name: 'workshopId',
        type: 'string',
        description: 'Assign to specific workshop',
      },
      {
        displayName: 'Tasks',
        name: 'tasks',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [
          {
            name: 'task',
            displayName: 'Task',
            values: [
              { displayName: 'Name', name: 'name', type: 'string', required: true },
              { displayName: 'Required', name: 'required', type: 'boolean', default: true },
              { displayName: 'Estimated Hours', name: 'estimatedHours', type: 'number' },
              { displayName: 'Specialty', name: 'specialty', type: 'string' },
            ],
          },
        ],
      },
      {
        displayName: 'Parts',
        name: 'parts',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [
          {
            name: 'part',
            displayName: 'Part',
            values: [
              { displayName: 'Part ID', name: 'partId', type: 'string', required: true },
              { displayName: 'Quantity', name: 'quantity', type: 'number', required: true, default: 1 },
            ],
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: IDataObject[] = [];
    
    const credentials = await this.getCredentials('rutapulsoApi');
    const apiClient = createApiClient(credentials);
    
    for (let i = 0; i < items.length; i++) {
      const tenantId = this.getNodeParameter('tenantId', i) as string;
      const vehicleId = this.getNodeParameter('vehicleId', i) as string;
      const type = this.getNodeParameter('type', i) as string;
      const priority = this.getNodeParameter('priority', i) as string;
      const description = this.getNodeParameter('description', i) as string;
      const odometer = this.getNodeParameter('odometer', i) as number;
      const workshopId = this.getNodeParameter('workshopId', i) as string | undefined;
      const tasks = this.getNodeParameter('tasks.task', i) as IDataObject[];
      const parts = this.getNodeParameter('parts.part', i) as IDataObject[];
      
      const response = await apiClient.post(`/api/v1/maintenance/orders`, {
        tenantId,
        vehicleId,
        type,
        priority,
        description,
        odometer,
        workshopId,
        tasks: tasks.map(t => ({
          name: t.name as string,
          required: t.required as boolean,
          estimatedHours: t.estimatedHours as number,
          specialty: t.specialty as string,
        })),
        parts: parts.map(p => ({
          partId: p.partId as string,
          quantity: p.quantity as number,
        })),
      });
      
      returnData.push(response.data);
    }
    
    return [this.helpers.returnJsonArray(returnData)];
  }
}
```

### Integration con Domain Events (Go → n8n)

Go services publish domain events to NATS JetStream. A lightweight Go **webhook adapter** subscribes to these events and forwards them to n8n webhook endpoints.

```go
// internal/automation/n8n_adapter.go
type N8nAdapter struct {
    client     *http.Client
    baseURL    string
    webhookSecret string
    js         nats.JetStreamContext
}

func NewN8nAdapter(baseURL, webhookSecret string, js nats.JetStreamContext) *N8nAdapter {
    return &N8nAdapter{
        client: &http.Client{Timeout: 10 * time.Second},
        baseURL: baseURL,
        webhookSecret: webhookSecret,
        js: js,
    }
}

func (a *N8nAdapter) Start(ctx context.Context) error {
    // Subscribe to domain events and forward to n8n webhooks
    subscriptions := []struct{
        subject string
        webhook string
    }{
        {"maintenance.order.created", "maintenance-order-created"},
        {"maintenance.order.status_changed", "maintenance-order-status"},
        {"telemetry.alert.fuel_theft", "telemetry-fuel-theft"},
        {"telemetry.alert.tire_pressure_low", "telemetry-tire-pressure"},
        {"fuel.anomaly.detected", "fuel-anomaly"},
        {"fleet.document.expiring", "document-expiring"},
    }
    
    for _, sub := range subscriptions {
        _, err := a.js.Subscribe(sub.subject, func(msg *nats.Msg) {
            a.forwardToN8n(ctx, sub.webhook, msg.Data)
        }, nats.Durable(fmt.Sprintf("n8n-%s", sub.webhook)))
        if err != nil {
            return err
        }
    }
    return nil
}

func (a *N8nAdapter) forwardToN8n(ctx context.Context, webhook string, payload []byte) {
    req, _ := http.NewRequestWithContext(ctx, "POST", 
        fmt.Sprintf("%s/webhook/%s", a.baseURL, webhook), 
        bytes.NewReader(payload))
    req.Header.Set("Content-Type", "application/json")
    req.Header.Set("X-Webhook-Signature", a.signPayload(payload))
    
    resp, err := a.client.Do(req)
    if err != nil {
        log.Error("Failed to forward to n8n", "webhook", webhook, "error", err)
        return
    }
    resp.Body.Close()
}
```

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **Temporal.io** | Excelente para durable execution, pero no visual editor para business users; curvas de aprendizaje alta; no 400+ integraciones out-of-the-box |
| **Camunda/Zeebe** | BPMN standard, pero Java-centric, editor complejo, no TypeScript nativo, overhead operacional alto |
| **Custom Engine** | Control total pero reinventar: editor visual, ejecución, retry, scheduling, monitoring, versionado, 400+ integraciones |
| **Zapier/Make (SaaS)** | No self-hosted (datos salen de infra), costo por task alto a escala, vendor lock-in, no custom nodes TypeScript |

## Consequences

### Good
- **Visual editor:** Operations Managers crean workflows sin código
- **400+ integraciones:** HTTP, DB, AWS, Google, Slack, Email, etc. out-of-the-box
- **Custom nodes TypeScript:** Integración nativa con dominio RUTAPULSO
- **Queue mode (Redis):** HA, horizontal scaling, retry, dead letter queue
- **Self-hosted:** Datos en nuestra infra, control total, costos predecibles
- **OIDC SSO:** Integración Keycloak, RBAC n8n (Admin/Editor/Viewer)
- **Vault integration:** Credentials seguros, rotación automática

### Bad
- **Licencia Sustainable Use:** No comercializar n8n como servicio; revisar si aplica a nuestro uso interno
- **Version upgrades:** Breaking changes posibles; pin version, tests regresión
- **Resource intensive:** Main + Workers + Redis + Postgres = ~4-8 vCPU, 8-16GB RAM
- **Custom nodes maintenance:** Actualizar con cada versión n8n
- **Debugging distribuido:** Execution logs en n8n + traces en Otel

### Follow-ups
- [ ] Configurar **n8n HA** (Main + Workers autoscaling, Redis Cluster, Postgres HA)
- [ ] Implementar **Vault integration** para credentials (dynamic secrets)
- [ ] Desarrollar **10+ custom nodes** core (Create OT, Send WhatsApp, Query Telemetry, Calculate Efficiency, Generate Invoice)
- [ ] Configurar **OIDC SSO** con Keycloak + RBAC mapping
- [ ] Métricas: `n8n_executions_total`, `n8n_execution_duration`, `n8n_failure_rate`, `n8n_queue_lag`
- [ ] Documentar **Workflow Best Practices** para Operations Managers

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [ADR-0007](0007-whatsapp-dual-provider.md): WhatsApp nodes para n8n
- [Architecture - C4 Containers](../architecture/c4-containers.md)
- [Architecture - Deployment](../architecture/deployment.md)