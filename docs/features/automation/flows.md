---
title: Automation — Critical Flows
owner: automation-team
sources:
  - apps/frontend/src/app/features/automation/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Automation — Critical Flows

## Flow 1: Workflow Development & Publishing

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant FE as Frontend (n8n Editor)
    participant API as Automation API
    participant NATS as NATS
    participant Git as Git Repository
    
    Dev->>FE: Open n8n Editor
    FE->>API: GET /workflows/{id} (or new)
    API-->>FE: Workflow JSON (nodes, connections, settings)
    
    Dev->>FE: Design workflow (drag & drop nodes)
    FE->>FE: Real-time validation (no cycles, valid connections)
    
    Dev->>FE: Test in sandbox
    FE->>API: POST /workflows/{id}/test\n{input_data}
    API->>API: Execute in sandbox (isolated)
    API-->>FE: Test results (output, logs, errors)
    
    Dev->>FE: Publish workflow
    FE->>API: POST /workflows/{id}/publish\n{version: "1.0.0", changelog}
    API->>API: Validate (no cycles, valid nodes, connections)
    API->>API: Create version tag (Git)
    API->>API: Status → ACTIVE
    API->>NATS: Publish WorkflowPublishedEvent
    API-->>FE: 200 OK {version}
    
    par Async
        NATS-->>Git: Push workflow JSON + version tag
        NATS-->>CI: Trigger build & deploy
    end
```

### Workflow Validation Rules

```typescript
interface WorkflowValidator {
  validate(workflow: Workflow): ValidationResult;
}

function validateWorkflow(workflow: Workflow): ValidationResult {
  const errors: ValidationError[] = [];
  
  // 1. Check for cycles
  if (hasCycles(workflow.nodes, workflow.connections)) {
    errors.push({ code: 'CYCLE_DETECTED', message: 'Workflow contains cycles' });
  }
  
  // 2. Validate all node references exist
  const nodeIds = new Set(workflow.nodes.map(n => n.id));
  for (const conn of workflow.connections) {
    if (!nodeIds.has(conn.fromNode) || !nodeIds.has(conn.toNode)) {
      errors.push({ code: 'INVALID_REFERENCE', message: `Invalid node reference in connection` });
    }
  }
  
  // 3. Validate required fields per node type
  for (const node of workflow.nodes) {
    const schema = getNodeSchema(node.type);
    const validation = validateNodeConfig(node, schema);
    if (!validation.valid) {
      errors.push(...validation.errors.map(e => ({ ...e, nodeId: node.id })));
    }
  }
  
  // 4. Check for unreachable nodes
  const reachable = getReachableNodes(workflow);
  for (const node of workflow.nodes) {
    if (!reachable.has(node.id) && node.type !== 'trigger') {
      errors.push({ code: 'UNREACHABLE_NODE', message: `Node ${node.name} is unreachable`, nodeId: node.id });
    }
  }
  
  return { valid: errors.length === 0, errors };
}
```

---

## Flow 2: Workflow Execution (Manual, Scheduled, Webhook, Event)

```mermaid
sequenceDiagram
    participant Trigger as Trigger (Manual/Schedule/Webhook/Event)
    participant API as Automation API
    participant Queue as Execution Queue (Redis Streams)
    participant Engine as Execution Engine
    participant NATS as NATS
    
    alt Manual Trigger
        User->>API: POST /workflows/{id}/execute\n{input_data}
        API->>Queue: Enqueue execution (mode: MANUAL)
    else Schedule Trigger
        Scheduler->>Queue: Enqueue execution (mode: SCHEDULED)
    else Webhook Trigger
        External->>Webhook: POST /webhook/{id}\n{payload}
        Webhook->>Queue: Enqueue execution (mode: WEBHOOK, input: payload)
    else Event Trigger
        NATS->>Queue: Enqueue execution (mode: TRIGGERED, input: event)
    end
    
    Queue->>Engine: Dequeue execution
    Engine->>Engine: Create execution record (RUNNING)
    Engine->>Engine: Resolve input data
    Engine->>Engine: Execute nodes in topological order
    
    loop Per Node
        Engine->>Engine: Check dependencies met
        Engine->>Node: Execute node (with timeout)
        Node->>Engine: Result (SUCCESS/FAILED/RETRYING)
        
        alt FAILED + Retry
            Engine->>Engine: Schedule retry (backoff)
        else FAILED no retry
            Engine->>Engine: Mark execution FAILED
            Engine->>NATS: Publish ExecutionFailedEvent
        end
    end
    
    Engine->>Engine: All nodes complete → SUCCESS
    Engine->>NATS: Publish ExecutionCompletedEvent
    Engine->>NAT: Update execution record
```

### Execution Engine Core Loop

```typescript
class ExecutionEngine {
  async execute(executionId: UUID): Promise<void> {
    const execution = await this.executionRepo.getById(executionId);
    const workflow = await this.workflowRepo.getById(execution.workflowId);
    
    // 1. Build execution graph (topological sort)
    const graph = this.buildExecutionGraph(workflow);
    const sortedNodes = topologicalSort(graph);
    
    // 2. Prepare execution context
    const context = new ExecutionContext({
      executionId: execution.id,
      workflowId: workflow.id,
      tenantId: execution.tenantId,
      inputData: execution.inputData,
      variables: await this.resolveVariables(execution),
    });
    
    // 3. Execute nodes in topological order
    for (const nodeId of sortedNodes) {
      const node = workflow.nodes.find(n => n.id === nodeId);
      
      // Check dependencies
      if (!this.dependenciesMet(nodeId, context)) {
        await this.waitForDependencies(nodeId, context);
      }
      
      // Execute node with retry logic
      const result = await this.executeNode(node, context);
      
      // Handle result
      if (result.status === 'FAILED') {
        if (this.shouldRetry(node, context)) {
          await this.scheduleRetry(node, context);
          continue; // Will retry
        } else {
          await this.failExecution(executionId, result.error);
          return;
        }
      }
      
      // Store output for downstream nodes
      context.setNodeOutput(nodeId, result.output);
    }
    
    // 4. Complete execution
    await this.completeExecution(executionId, context.getAllOutputs());
  }
}
```

### Node Execution with Retry

```typescript
async function executeNode(node: WorkflowNode, context: ExecutionContext): Promise<NodeResult> {
  const maxRetries = node.retryPolicy?.maxRetries ?? 3;
  const retryPolicy = node.retryPolicy?.type ?? 'exponential';
  const baseDelay = node.retryPolicy?.baseDelayMs ?? 1000;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const startTime = Date.now();
      const output = await executeNodeLogic(node, context);
      const duration = Date.now() - startTime;
      
      return { status: 'SUCCESS', output, durationMs: duration };
    } catch (error) {
      const isLastAttempt = attempt === maxRetries;
      const isRetryable = isErrorRetryable(error, node.retryPolicy);
      
      if (!isRetryable || isLastAttempt) {
        // Log failure
        await logNodeFailure(node.id, error, attempt);
        throw error; // Will be caught by execution engine
      }
      
      // Calculate delay
      const delay = calculateRetryDelay(retryPolicy, attempt, baseDelay);
      await sleep(delay);
      
      // Log retry
      await logNodeRetry(node.id, error, attempt + 1);
    }
    
    throw new Error('Max retries exceeded');
  }
  
  function calculateRetryDelay(policy: RetryPolicy, attempt: number, baseDelay: number): number {
    switch (policy.type) {
      case 'exponential':
        return Math.min(baseDelay * Math.pow(2, attempt), policy.maxDelayMs);
      case 'linear':
        return Math.min(baseDelay * (attempt + 1), policy.maxDelayMs);
      case 'fixed':
      default:
        return baseDelay;
    }
  }
}
```

---

## Flow 2: Webhook Trigger & Processing

```mermaid
sequenceDiagram
    participant External as External System
    participant Webhook as Webhook Endpoint
    participant API as Automation API
    participant Queue as Execution Queue
    participant NATS as NATS
    
    External->>Webhook: POST /webhook/{id}\n{headers, body}
    Webhook->>Webhook: Validate auth (HMAC/JWT/API Key)
    Webhook->>Webhook: Validate payload schema
    Webhook->>API: POST /internal/webhook/{id}\n{payload, headers}
    API->>API: Validate webhook config (active, auth)
    API->>Queue: Enqueue execution\n{mode: WEBHOOK, input: payload, webhook_id}
    API-->>Webhook: 202 Accepted {execution_id}
    Webhook-->>External: 202 Accepted
    
    Queue->>Queue: Process execution (async)
    Queue->>NAT: Publish ExecutionStartedEvent
    
    par Async Execution
        Queue->>Engine: Execute workflow
        Engine->>NAT: ExecutionCompletedEvent / ExecutionFailedEvent
    end
```

### Webhook Security & Validation

```typescript
interface WebhookValidator {
  validate(req: WebhookRequest, config: WebhookConfig): ValidationResult;
}

async function validateWebhook(req: Request, config: WebhookConfig): Promise<void> {
  // 1. Method check
  if (req.method !== config.method) {
    throw new ValidationError(`Method ${req.method} not allowed`);
  }
  
  // 2. Authentication
  switch (config.auth.type) {
    case 'hmac':
      const signature = req.headers[config.auth.config.headerName || 'x-signature'];
      if (!verifyHMAC(req.body, signature, config.auth.config.secret)) {
        throw new AuthError('Invalid HMAC signature');
      }
      break;
    case 'jwt':
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token || !verifyJWT(token, config.auth.config.publicKey)) {
        throw new AuthError('Invalid JWT');
      }
      break;
    case 'api_key':
      const apiKey = req.headers['x-api-key'] || req.query.api_key;
      if (apiKey !== config.auth.config.key) {
        throw new AuthError('Invalid API key');
      }
      break;
    case 'none':
    default:
      // No auth required
      break;
  }
  
  // 3. Rate limiting
  await checkRateLimit(req.ip, config.rateLimitRpm);
  
  // 4. Body schema validation
  if (config.bodySchema) {
    const result = validateSchema(req.body, config.bodySchema);
    if (!result.valid) {
      throw new ValidationError('Invalid payload schema', result.errors);
    }
  }
}
```

### Idempotency for Webhooks

```typescript
async function processWebhookIdempotently(
  webhookId: UUID,
  payload: any,
  idempotencyKey: string
): Promise<ExecutionResult> {
  // 1. Check idempotency key
  const existing = await idempotencyStore.get(idempotencyKey);
  if (existing) {
    return { status: 'DUPLICATE', executionId: existing.executionId };
  }
  
  // 2. Store idempotency key with TTL (24h)
  await idempotencyStore.set(idempotencyKey, {
    executionId: null, // Will be set after execution starts
    createdAt: new Date(),
  }, { ttl: 24 * 60 * 60 });
  
  // 3. Start execution
  const executionId = await startExecution(webhookId, payload);
  
  // 4. Update idempotency key with execution ID
  await idempotencyStore.update(idempotencyKey, { executionId });
  
  return { status: 'STARTED', executionId };
}
```

---

## Flow 3: n8n Integration & Custom Nodes

### Custom RUTAPULSO Nodes

```typescript
// packages/n8n-nodes-rutapulso/nodes/CreateMaintenanceOrder/CreateMaintenanceOrder.node.ts
import { INodeType, INodeTypeDescription, IExecuteFunctions } from 'n8n-workflow';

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
      },
      {
        displayName: 'Vehicle ID',
        name: 'vehicleId',
        type: 'string',
        required: true,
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
      },
      {
        displayName: 'Odometer',
        name: 'odometer',
        type: 'number',
        required: true,
      },
      {
        displayName: 'Workshop ID (Optional)',
        name: 'workshopId',
        type: 'string',
      },
      {
        displayName: 'Tasks',
        name: 'tasks',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [{
          name: 'task',
          displayName: 'Task',
          values: [
            { displayName: 'Name', name: 'name', type: 'string', required: true },
            { displayName: 'Required', name: 'required', type: 'boolean', default: true },
            { displayName: 'Estimated Hours', name: 'estimatedHours', type: 'number' },
            { displayName: 'Specialty', name: 'specialty', type: 'string' },
          ],
        }],
      },
      {
        displayName: 'Parts',
        name: 'parts',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [{
          name: 'part',
          displayName: 'Part',
          values: [
            { displayName: 'Part ID', name: 'partId', type: 'string', required: true },
            { displayName: 'Quantity', name: 'quantity', type: 'number', required: true, default: 1 },
          ],
        }],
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

### n8n Workflow Templates

```json
{
  "name": "Maintenance Preventive - Daily Trigger",
  "nodes": [
    {
      "parameters": {
        "rule": {
          "interval": [{ "field": "hours", "value": 24 }],
          "timezone": "America/Bogota"
        }
      },
      "name": "Daily Trigger (6 AM)",
      "type": "n8n-nodes-base.scheduleTrigger",
      "typeVersion": 1,
      "position": [250, 300]
    },
    {
      "parameters": {
        "functionCode": "const { MaintenanceService } = require('@rutapulso/maintenance');\nconst service = new MaintenanceService();\nconst orders = await service.generatePreventiveOrders();\nreturn orders.map(o => ({ json: o }));"
      },
      "name": "Generate Preventive Orders",
      "type": "n8n-nodes-base.function",
      "typeVersion": 1,
      "position": [500, 300]
    },
    {
      "parameters": {
        "operation": "create",
        "tenantId": "={{$workflow.tenantId}}",
        "vehicleId": "={{$json.vehicleId}}",
        "type": "PREVENTIVE",
        "priority": "={{$json.priority}}",
        "description": "={{$json.description}}",
        "odometer": "={{$json.odometer}}",
        "workshopId": "={{$json.workshopId}}",
        "tasks": "={{$json.tasks}}",
        "parts": "={{$json.parts}}"
      },
      "name": "Create Maintenance Order",
      "type": "n8n-nodes-rutapulso.createMaintenanceOrder",
      "typeVersion": 1,
      "position": [750, 300],
      "credentials": {
        "rutapulsoApi": "RUTAPULSO API"
      }
    },
    {
      "parameters": {
        "operation": "send",
        "to": "={{$json.assignedDriverPhone}}",
        "type": "text",
        "content.text": "Nueva orden de mantenimiento preventivo asignada: {{$json.description}}. Vehículo: {{$json.vehiclePlate}}. Revisar checklist en la app."
      },
      "name": "Notify Driver (WhatsApp)",
      "type": "n8n-nodes-rutapulso.sendWhatsApp",
      "typeVersion": 1,
      "position": [1000, 300],
      "credentials": {
        "rutapulsoApi": "RUTAPULSO API"
      }
    }
  ],
  "connections": {
    "Daily Trigger (6 AM)": { "main": [["Generate Preventive Orders"]] },
    "Generate Preventive Orders": { "main": [["Create Maintenance Order"]] },
    "Create Maintenance Order": { "main": [["Notify Driver (WhatsApp)"]] }
  },
  "active": false,
  "settings": { "executionOrder": "v1" },
  "meta": {
    "templateCredsSetupCompleted": true,
    "instanceId": "maintenance-preventive-daily"
  }
}
```

---

## Flow 3: Event-Driven Automation (Domain Events → Workflows)

```mermaid
sequenceDiagram
    participant Domain as Domain Service (Maintenance/Fuel/Tires)
    participant NATS as NATS JetStream
    participant Automation as Automation Service
    participant n8n as n8n Engine
    
    Domain->>NATS: Publish Domain Event\n(e.g., MaintenanceOrderCreated, FuelAnomalyDetected)
    NATS-->>Automation: Domain Event
    Automation->>Automation: Match event to triggers\n(workflow triggers with event filter)
    
    alt Matching Trigger Found
        Automation->>Automation: Create Execution\n{mode: TRIGGERED, input: event.payload}
        Automation->>NAT: Enqueue execution
        NATS-->>n8n: Execution queued
        n8n->>n8n: Execute workflow
    end
    
    par Async
        NATS-->>Domain: Event processed
    end
```

### Event-to-Trigger Mapping

```typescript
interface EventTriggerMatcher {
  match(event: DomainEvent): WorkflowTrigger[];
}

class EventTriggerMatcherImpl implements EventTriggerMatcher {
  private triggers: Map<string, WorkflowTrigger[]> = new Map(); // eventType -> triggers
  
  async match(event: DomainEvent): Promise<WorkflowTrigger[]> {
    const eventType = event.type; // e.g., 'maintenance.order.created'
    const triggers = this.triggers.get(eventType) || [];
    
    // Filter by filter condition
    return triggers.filter(trigger => {
      if (!trigger.config.filter) return true;
      return this.evaluateFilter(trigger.config.filter, event.payload);
    });
  }
  
  private evaluateFilter(filter: FilterConfig, payload: any): boolean {
    // Support JSONPath, JMESPath, simple equality
    if (filter.type === 'jsonpath') {
      const result = jsonpath.query(payload, filter.path);
      return this.compareValues(result, filter.operator, filter.value);
    }
    // ... other filter types
    return true;
  }
}
```

### Core Domain Event Triggers

| Domain Event | Workflow Trigger | Use Case |
|--------------|------------------|----------|
| `maintenance.order.created` | Preventive/Corrective WO created | Notify workshop, schedule parts |
| `maintenance.order.status_changed` | WO status change | Notify driver, update dashboard |
| `telemetry.alert.fuel_theft` | Fuel drop >10% in 5min | Security alert, block card, create WO |
| `telemetry.alert.tire_pressure_low` | TPMS pressure < 80% | Alert driver, create predictive WO |
| `fuel.anomaly.detected` | Efficiency drop, theft | Alert, create WO, block card |
| `tires.pressure_low` | TPMS < threshold | Alert, schedule check |
| `inventory.stock_low` | Stock < reorder_point | Auto-create PO |
| `crm.invoice.overdue` | Invoice past due | Collection workflow |
| `fleet.document.expiring` | SOAT, Tecno, License expiry | Alert driver, block vehicle |

---

## Flow 4: Human-in-the-Loop Approvals

```mermaid
sequenceDiagram
    participant Engine as Execution Engine
    participant NATS as NATS
    participant Approver as Approver (Human)
    participant FE as Frontend
    
    Engine->>Engine: Node type = HUMAN_APPROVAL
    Engine->>Engine: Create approval request\n{execution_id, node_id, payload, options}
    Engine->>NATS: Publish ApprovalRequestedEvent
    Engine->>Engine: Execution → WAITING
    
    NATS-->>FE: ApprovalRequestedEvent
    FE->>FE: Show approval dialog (payload, options)
    
    Approver->>FE: Approve / Reject / Request Changes
    FE->>API: POST /executions/{id}/approve\n{decision: APPROVE/REJECT/CHANGES, comments}
    API->>API: Validate approval (permissions)
    API->>NAT: Publish ApprovalDecisionEvent
    NATS-->>Engine: ApprovalDecisionEvent
    Engine->>Engine: Resume execution with decision
    Engine->>Engine: Continue to next node
```

### Approval Payload Structure

```typescript
interface ApprovalRequest {
  executionId: UUID;
  nodeId: UUID;
  nodeName: string;
  payload: {
    title: string;
    description: string;
    data: any; // Context data for decision
    options: ApprovalOption[]; // [{label: 'Approve', value: 'APPROVE'}, {label: 'Reject', value: 'REJECT'}, {label: 'Request Changes', value: 'CHANGES'}]
    requiredApprovers: number; // Quorum
    currentApprovals: Approval[]; // Existing approvals
  };
  timeoutMinutes: number; // Default: 60 min
  escalation: {
    afterMinutes: number;
    escalateTo: UUID[]; // User IDs
  };
}

interface ApprovalDecision {
  decision: 'APPROVE' | 'REJECT' | 'CHANGES';
  comments: string;
  changes?: any; // If CHANGES
}
```

### Escalation Logic

```typescript
async function handleApprovalTimeout(approvalId: UUID): Promise<void> {
  const approval = await approvalRepo.getById(approvalId);
  
  if (approval.status !== 'PENDING') return;
  
  // Escalate
  for (const escalateTo of approval.escalation.escalateTo) {
    await notificationService.send({
      to: escalateTo,
      channel: 'PUSH',
      template: 'approval_escalation',
      variables: {
        approvalTitle: approval.payload.title,
        originalApprover: approval.requestedBy,
        timeoutMinutes: approval.timeoutMinutes,
      },
    });
  }
  
  // Update approval with escalation
  approval.escalated = true;
  approval.escalatedAt = new Date();
  await approvalRepo.update(approval);
}
```

---

## Flow 4: Credential Management & Rotation

```mermaid
sequenceDiagram
    participant Scheduler as Rotation Scheduler (Daily 02:00)
    participant Vault as HashiCorp Vault
    participant API as Automation API
    participant NATS as NATS
    participant App as Applications
    
    Scheduler->>Vault: List expiring credentials (30 days)
    Vault-->>Scheduler: [{credential_id, vault_path, expires_at}]
    
    loop Per Credential
        Scheduler->>API: POST /credentials/{id}/rotate
        API->>Vault: Generate new secret
        API->>Vault: Write new version
        API->>API: Update credential (new path, expires_at + 1yr)
        API->>NATS: Publish CredentialRotatedEvent
        
        par Async
            NATS-->>Apps: CredentialRotatedEvent
            Apps->>Apps: Reload credential from Vault
        end
    end
    
    alt Rotation Fails
        Scheduler->>API: Mark credential → ROTATING_FAILED
        NATS-->>Ops: Alert: Rotation failed
    end
```

### Credential Rotation Logic

```typescript
async function rotateCredential(credentialId: UUID): Promise<void> {
  const credential = await credentialRepo.getById(credentialId);
  
  if (credential.status !== 'ACTIVE' && credential.status !== 'EXPIRING') {
    throw new ConflictError('Credential not rotatable');
  }
  
  // 1. Generate new secret via Vault
  const newSecret = await vault.generateSecret({
    path: credential.vaultPath,
    type: credential.type,
    ttl: '1y',
  });
  
  // 2. Write to Vault (new version)
  await vault.write(credential.vaultPath, {
    ...credential.config,
    secret: newSecret,
    rotated_at: new Date().toISOString(),
    rotated_by: 'automation-scheduler',
  });
  
  // 3. Update credential record
  await credentialRepo.update(credentialId, {
    vaultPath: `${credential.vaultPath}/v2`, // New version path
    expiresAt: addYears(new Date(), 1),
    status: 'ACTIVE',
    lastRotatedAt: new Date(),
    rotationCount: credential.rotationCount + 1,
  });
  
  // 4. Publish event for applications to reload
  await eventPub.publish(CredentialRotatedEvent({
    credentialId,
    newVaultPath: `${credential.vaultPath}/v2`,
    rotatedAt: new Date(),
  }));
}
```

---

## Flow 5: Monitoring, Alerting & Observability

```mermaid
flowchart LR
    subgraph Sources["Sources"]
        Exec[Executions]
        Nodes[Node Executions]
        Triggers[Triggers]
        Webhooks[Webhooks]
        Creds[Credentials]
    end
    
    subgraph Processing["Processing"]
        Collector[Metrics Collector\nPrometheus/OTel]
        Aggregator[Aggregator\nMinute/Hour/Day]
        AlertEngine[Alert Engine\nThresholds]
    end
    
    subgraph Storage["Storage"]
        Prom[(Prometheus)]
        Loki[(Loki Logs)]
        Tempo[(Tempo Traces)]
    end
    
    subgraph Alerting["Alerting"]
        AlertMgr[Alertmanager]
        PagerDuty[PagerDuty/OnCall]
        Slack[Slack/Teams]
        Email[Email]
    end
    
    Sources --> Collector
    Collector --> Aggregator
    Aggregator --> Prom
    Aggregator --> Loki
    Aggregator --> Tempo
    Aggregator --> AlertEngine
    AlertEngine --> AlertMgr
    AlertMgr --> PagerDuty
    AlertMgr --> Slack
    AlertMgr --> Email
```

### Key Metrics & Alerts

| Metric | Type | Warning Threshold | Critical Threshold | Alert Channel |
|--------|------|-------------------|-------------------|---------------|
| **Execution Success Rate** | Gauge | < 95% | < 90% | PagerDuty + Slack |
| **Execution Duration P99** | Histogram | > 5 min | > 10 min | Slack |
| **Queue Lag** | Gauge | > 100 pending | > 500 pending | PagerDuty |
| **Node Failure Rate** | Counter | > 5% | > 10% | PagerDuty + Slack |
| **Retry Rate** | Counter | > 20% | > 50% | Slack |
| **Webhook Error Rate** | Counter | > 1% | > 5% | PagerDuty |
| **Credential Expiry** | Gauge | < 30 days | < 7 days | Email + Slack |
| **Queue Lag** | Gauge | > 5 min | > 15 min | PagerDuty |
| **Execution Timeout Rate** | Counter | > 1% | > 5% | PagerDuty |

### Prometheus Alert Rules

```yaml
groups:
- name: automation-alerts
  rules:
  - alert: ExecutionSuccessRateLow
    expr: |
      sum(rate(automation_executions_total{status="SUCCESS"}[5m])) 
      / sum(rate(automation_executions_total[5m])) < 0.95
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Execution success rate below 95%"
      
  - alert: ExecutionQueueLagHigh
    expr: |
      automation_queue_pending > 500
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Execution queue lag: {{ $value }} pending"
      
  - alert: NodeFailureRateHigh
    expr: |
      sum(rate(automation_node_executions_total{status="FAILED"}[5m]))
      / sum(rate(automation_node_executions_total[5m])) > 0.1
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Node failure rate above 10%"
      
  - alert: CredentialExpiringSoon
    expr: |
      automation_credential_expires_days < 30
    for: 1h
    labels:
      severity: warning
    annotations:
      summary: "Credential {{ $labels.credential_id }} expires in {{ $value }} days"
      
  - alert: WebhookHealthCheckFailing
    expr: |
      automation_webhook_health_check_failures_total > 3
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Webhook {{ $labels.webhook_id }} health check failing"
```

---

## Flow 6: Workflow Versioning & Rollback

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant FE as Frontend
    participant API as Automation API
    participant Git as Git Repository
    participant NATS as NATS
    
    Dev->>FE: Edit workflow (v1.2.0)
    FE->>API: PUT /workflows/{id}\n{workflow_json, version: "1.3.0"}
    API->>API: Validate new version
    API->>Git: Commit workflow JSON + version tag
    API->>API: Update workflow version
    API->>NATS: Publish WorkflowVersionUpdatedEvent
    API-->>FE: 200 OK
    
    alt Rollback Needed
        Dev->>FE: Rollback to v1.2.0
        FE->>API: POST /workflows/{id}/rollback\n{target_version: "1.2.0"}
        API->>Git: Checkout tag v1.2.0
        API->>API: Restore workflow JSON
        API->>NAT: Publish WorkflowRolledBackEvent
    end
```

### Version Management

```typescript
interface WorkflowVersionManager {
  publish(workflowId: UUID, version: string, changelog: string): Promise<void>;
  rollback(workflowId: UUID, targetVersion: string): Promise<void>;
  getHistory(workflowId: UUID): Promise<WorkflowVersion[]>;
  getDiff(workflowId: UUID, fromVersion: string, toVersion: string): Promise<WorkflowDiff>;
}

class GitWorkflowVersionManager implements WorkflowVersionManager {
  async publish(workflowId: UUID, version: string, changelog: string): Promise<void> {
    const workflow = await this.workflowRepo.getById(workflowId);
    
    // 1. Validate semver
    if (!semver.valid(version)) {
      throw new ValidationError('Invalid semantic version');
    }
    
    // 2. Ensure version > current
    if (semver.lte(version, workflow.version)) {
      throw new ValidationError('Version must be greater than current');
    }
    
    // 3. Create Git commit + tag
    const commitMessage = `chore(workflow): publish v${version}\n\n${changelog}`;
    await this.git.commitAndTag(workflowId, version, commitMessage);
    
    // 3. Update workflow record
    await this.workflowRepo.update(workflowId, {
      version,
      publishedAt: new Date(),
      publishedBy: this.getCurrentUser(),
      changelog,
    });
    
    // 4. Publish event
    await this.eventPub.publish(WorkflowPublishedEvent({
      workflowId,
      version,
      publishedBy: this.getCurrentUser(),
      publishedAt: new Date(),
    }));
  }
  
  async rollback(workflowId: UUID, targetVersion: string): Promise<void> {
    // 1. Validate target exists
    const tags = await this.git.getTags(workflowId);
    if (!tags.includes(targetVersion)) {
      throw new NotFoundError(`Version ${targetVersion} not found`);
    }
    
    // 2. Checkout target version
    await this.git.checkout(workflowId, targetVersion);
    
    // 3. Update workflow record
    const workflowJson = await this.git.getWorkflowJson(workflowId, targetVersion);
    await this.workflowRepo.update(workflowId, {
      workflowJson,
      version: targetVersion,
      status: 'ACTIVE',
    });
    
    // 4. Publish event
    await this.eventPub.publish(WorkflowRolledBackEvent({
      workflowId,
      fromVersion: (await this.workflowRepo.getById(workflowId)).version,
      toVersion: targetVersion,
      rolledBackBy: this.getCurrentUser(),
    }));
  }
}
```

---

## Related Decisions

- [Automation Data](data.md) — Schema, Workflow JSON, Credentials
- [Automation States](states.md) — Workflow, Execution, Node, Trigger states
- [CRM Flows](../crm/flows.md) — CRM workflow triggers
- [Maintenance Flows](../maintenance/flows.md) — Maintenance automation
- [Finance Flows](../finance/flows.md) — Finance automation
- [Communications Flows](../communications/flows.md) — Comms triggers
- [ADR-0008](../../adr/0008-n8n-automation.md): n8n self-hosted automation