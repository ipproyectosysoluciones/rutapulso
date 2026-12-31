---
title: Automation — Data Model
owner: automation-team
sources:
  - apps/frontend/src/app/features/automation/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Automation — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ WORKFLOW : owns
    TENANT ||--o{ EXECUTION : owns
    TENANT ||--o{ TRIGGER : owns
    TENANT ||--o{ ACTION : owns
    TENANT ||--o{ CONDITION : owns
    TENANT ||--o{ CREDENTIAL : owns
    TENANT ||--o{ VARIABLE : owns
    TENANT ||--o{ WEBHOOK : owns
    
    WORKFLOW ||--o{ EXECUTION : triggers
    WORKFLOW ||--o{ TRIGGER : starts
    WORKFLOW ||--o{ ACTION : contains
    WORKFLOW ||--o{ CONDITION : contains
    EXECUTION ||--o{ ACTION : runs
    CREDENTIAL ||--o{ ACTION : uses
    WEBHOOK ||--o{ EXECUTION : triggers
    
    WORKFLOW {
        uuid id PK
        uuid tenant_id FK
        string name
        string description
        string status "DRAFT|ACTIVE|PAUSED|ARCHIVED|ERROR"
        string version "semver"
        jsonb nodes "workflow nodes (n8n format)"
        jsonb connections "node connections"
        jsonb settings "execution timeout, error handling, retry policy"
        jsonb tags
        boolean active
        timestamp created_at
        timestamp updated_at
        timestamp published_at
    }
    
    EXECUTION {
        uuid id PK
        uuid tenant_id FK
        uuid workflow_id FK
        string status "RUNNING|SUCCESS|FAILED|CANCELLED|TIMEOUT|WAITING"
        string mode "MANUAL|TRIGGERED|SCHEDULED|WEBHOOK|RETRY"
        jsonb input_data "trigger data, parameters"
        jsonb output_data "result, error"
        jsonb metadata "node timings, memory, retries"
        integer retry_count
        uuid parent_execution_id FK
        timestamp started_at
        timestamp completed_at
        timestamp created_at
    }
    
    TRIGGER {
        uuid id PK
        uuid tenant_id FK
        uuid workflow_id FK
        string type "WEBHOOK|SCHEDULE|EVENT|MANUAL|CRON|QUEUE"
        jsonb config "webhook_url, cron_expression, event_filter, queue_name"
        boolean active
        integer priority
        timestamp created_at
        timestamp updated_at
    }
    
    ACTION {
        uuid id PK
        uuid tenant_id FK
        string name
        string type "HTTP|DATABASE|FUNCTION|CONDITION|TRANSFORM|NOTIFICATION|CUSTOM"
        jsonb config "endpoint, method, headers, query, body, timeout, retries"
        jsonb credentials "credential_ids, oauth_config"
        jsonb input_schema "JSON Schema"
        jsonb output_schema "JSON Schema"
        integer timeout_seconds
        integer retry_count
        jsonb retry_policy "exponential, linear, fixed"
        boolean continue_on_failure
        timestamp created_at
        timestamp updated_at
    }
    
    CONDITION {
        uuid id PK
        uuid tenant_id FK
        string name
        string expression "JavaScript/JSONPath/JMESPath"
        jsonb true_branch "node_ids"
        jsonb false_branch "node_ids"
        timestamp created_at
        timestamp updated_at
    }
    
    CREDENTIAL {
        uuid id PK
        uuid tenant_id FK
        string name
        string type "API_KEY|OAUTH2|BASIC_AUTH|BEARER_TOKEN|CERTIFICATE|SSH_KEY|DATABASE|AWS|GCP|AZURE"
        jsonb config "encrypted fields"
        string vault_path "secret path in Vault"
        boolean active
        timestamp expires_at
        timestamp created_at
        timestamp updated_at
    }
    
    VARIABLE {
        uuid id PK
        uuid tenant_id FK
        string name
        string value "encrypted if secret"
        string type "STRING|NUMBER|BOOLEAN|JSON|SECRET"
        string scope "GLOBAL|WORKFLOW|EXECUTION"
        boolean encrypted
        timestamp created_at
        timestamp updated_at
    }
    
    WEBHOOK {
        uuid id PK
        uuid tenant_id FK
        string path "unique path"
        string method "GET|POST|PUT|PATCH|DELETE"
        uuid workflow_id FK
        jsonb auth "type: none|hmac|jwt|api_key, config"
        jsonb headers "required headers"
        jsonb body_schema "JSON Schema"
        boolean active
        integer rate_limit_rpm
        timestamp created_at
        timestamp updated_at
    }
    
    EXECUTION_LOG {
        uuid id PK
        uuid tenant_id FK
        uuid execution_id FK
        uuid node_id FK
        string node_name
        string node_type
        string status "STARTED|SUCCESS|FAILED|SKIPPED|RETRYING"
        jsonb input_data
        jsonb output_data
        jsonb error "message, stack, code"
        integer retry_attempt
        integer duration_ms
        timestamp started_at
        timestamp completed_at
        timestamp created_at
    }
    
    WORKFLOW_TEMPLATE {
        uuid id PK
        uuid tenant_id FK
        string name
        string category "MAINTENANCE|FUEL|TIRES|INVENTORY|CRM|FINANCE|COMMS|CUSTOM"
        string description
        jsonb workflow_json "complete n8n workflow JSON"
        jsonb parameters "required inputs, defaults, validation"
        string version
        boolean active
        timestamp created_at
        timestamp updated_at
    }
```

## Data Dictionary

### Workflow (Flujo de Trabajo)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(200) | Workflow name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, ACTIVE, PAUSED, ARCHIVED, ERROR | - | System/User |
| `version` | VARCHAR(20) | Version | Semver (1.0.0) | - | User/API |
| `nodes` | JSONB | Workflow nodes | n8n node format | - | User/API |
| `connections` | JSONB | Node connections | n8n connection format | - | User/API |
| `settings` | JSONB | Settings | {timeout, errorHandling, retryPolicy} | - | User/API |
| `tags` | JSONB | Tags | ["maintenance", "fuel", "alert"] | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |
| `published_at` | TIMESTAMPTZ | Published time | ISO 8601 UTC | - | System |

### Execution (Ejecución)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `workflow_id` | UUID | Workflow | FK → workflows | - | System |
| `status` | VARCHAR(20) | Status | RUNNING, SUCCESS, FAILED, CANCELLED, TIMEOUT, WAITING | - | System |
| `mode` | VARCHAR(20) | Mode | MANUAL, TRIGGERED, SCHEDULED, WEBHOOK, RETRY | - | System |
| `input_data` | JSONB | Input data | Trigger data, parameters | - | System/User |
| `output_data` | JSONB | Output data | Result, error | - | System |
| `metadata` | JSONB | Metadata | {node_timings, memory, retries} | - | System |
| `retry_count` | INTEGER | Retry count | >= 0 | - | System |
| `parent_execution_id` | UUID | Parent execution | FK → executions (nullable) | - | System |
| `started_at` | TIMESTAMPTZ | Start time | ISO 8601 UTC | - | System |
| `completed_at` | TIMESTAMPTZ | Completion time | ISO 8601 UTC | - | System |

### Trigger (Disparador)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `workflow_id` | UUID | Workflow | FK → workflows | - | System |
| `type` | VARCHAR(20) | Type | WEBHOOK, SCHEDULE, EVENT, MANUAL, CRON, QUEUE | - | User/API |
| `config` | JSONB | Configuration | {webhook_url, cron_expression, event_filter, queue_name} | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `priority` | INTEGER | Priority | 1-10 | - | User/API |

### Action (Acción)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `type` | VARCHAR(30) | Type | HTTP, DATABASE, FUNCTION, CONDITION, TRANSFORM, NOTIFICATION, CUSTOM | - | User/API |
| `config` | JSONB | Configuration | {endpoint, method, headers, query, body, timeout, retries} | - | User/API |
| `credentials` | JSONB | Credentials | {credential_ids, oauth_config} | - | User/API |
| `input_schema` | JSONB | Input schema | JSON Schema | - | User/API |
| `output_schema` | JSONB | Output schema | JSON Schema | - | User/API |
| `timeout_seconds` | INTEGER | Timeout | > 0, default 300 | seconds | User/API |
| `retry_count` | INTEGER | Retry count | 0-10, default 3 | - | User/API |
| `retry_policy` | JSONB | Retry policy | {type: exponential|linear|fixed, base_delay, max_delay} | - | User/API |
| `continue_on_failure` | BOOLEAN | Continue on failure | true/false | - | User/API |

### Condition (Condición)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `expression` | TEXT | Expression | JavaScript, JSONPath, JMESPath | - | User/API |
| `true_branch` | JSONB | True branch | ["node_id1", "node_id2"] | - | User/API |
| `false_branch` | JSONB | False branch | ["node_id3", "node_id4"] | - | User/API |

### Credential (Credencial)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `type` | VARCHAR(30) | Type | API_KEY, OAUTH2, BASIC_AUTH, BEARER_TOKEN, CERTIFICATE, SSH_KEY, DATABASE, AWS, GCP, AZURE | - | User/API |
| `config` | JSONB | Config | Encrypted fields | - | User/API |
| `vault_path` | VARCHAR(200) | Vault path | Secret path in Vault | - | System |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `expires_at` | TIMESTAMPTZ | Expiry | Future timestamp | - | System |

### Variable (Variable)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `value` | TEXT | Value | Encrypted if secret | - | User/API |
| `type` | VARCHAR(20) | Type | STRING, NUMBER, BOOLEAN, JSON, SECRET | - | User/API |
| `scope` | VARCHAR(20) | Scope | GLOBAL, WORKFLOW, EXECUTION | - | User/API |
| `encrypted` | BOOLEAN | Encrypted | true/false | - | System |

### Webhook (Webhook)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `path` | VARCHAR(200) | Path | Unique path | - | User/API |
| `method` | VARCHAR(10) | Method | GET, POST, PUT, PATCH, DELETE | - | User/API |
| `workflow_id` | UUID | Workflow | FK → workflows | - | System |
| `auth` | JSONB | Auth | {type: none|hmac|jwt|api_key, config} | - | User/API |
| `headers` | JSONB | Headers | Required headers | - | User/API |
| `body_schema` | JSONB | Body schema | JSON Schema | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `rate_limit_rpm` | INTEGER | Rate limit | Requests per minute | - | User/API |

### ExecutionLog (Log de Ejecución)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `execution_id` | UUID | Execution | FK → executions | - | System |
| `node_id` | UUID | Node | FK → workflow node | - | System |
| `node_name` | VARCHAR(100) | Node name | Text | - | System |
| `node_type` | VARCHAR(50) | Node type | Text | - | System |
| `status` | VARCHAR(20) | Status | STARTED, SUCCESS, FAILED, SKIPPED, RETRYING | - | System |
| `input_data` | JSONB | Input data | JSON | - | System |
| `output_data` | JSONB | Output data | JSON | - | System |
| `error` | JSONB | Error | {message, stack, code} | - | System |
| `retry_attempt` | INTEGER | Retry attempt | >= 0 | - | System |
| `duration_ms` | INTEGER | Duration | >= 0 | ms | System |

### WorkflowTemplate (Plantilla de Flujo)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(200) | Name | Text | - | User/API |
| `category` | VARCHAR(50) | Category | MAINTENANCE, FUEL, TIRES, INVENTORY, CRM, FINANCE, COMMS, CUSTOM | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `workflow_json` | JSONB | Workflow JSON | Complete n8n workflow | - | User/API |
| `parameters` | JSONB | Parameters | Required inputs, defaults, validation | - | User/API |
| `version` | VARCHAR(20) | Version | Semver | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `CronExpression` | string | Valid cron (quartz/cron format) |
| `WebhookURL` | string | Valid URL, HTTPS required |
| `RetryPolicy` | {type: exponential|linear|fixed, base_delay, max_delay, max_retries} | base_delay > 0, max_retries >= 0 |
| `TimeoutSeconds` | integer | > 0, <= 3600 |
| `RetryCount` | integer | 0-10 |
| `NodeID` | string | Unique within workflow |
| `Connection` | {from_node, from_output, to_node, to_input} | Valid node references |
| `Expression` | string | Valid JS/JSONPath/JMESPath |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `WorkflowCreated` | {workflow_id, tenant_id, name, created_by} | Workflow created |
| `WorkflowPublished` | {workflow_id, version, published_by, published_at} | Workflow published |
| `ExecutionStarted` | {execution_id, workflow_id, mode, input_data, started_at} | Execution started |
| `ExecutionCompleted` | {execution_id, status, output_data, duration_ms, completed_at} | Execution completed |
| `ExecutionFailed` | {execution_id, error, node_id, retry_count, failed_at} | Execution failed |
| `ExecutionRetried` | {execution_id, retry_count, retried_at, retried_by} | Execution retried |
| `NodeExecuted` | {execution_id, node_id, node_name, status, duration_ms, input, output} | Node executed |
| `NodeFailed` | {execution_id, node_id, error, retry_attempt, retry_policy} | Node failed |
| `TriggerFired` | {trigger_id, workflow_id, payload, fired_at} | Trigger fired |
| `WebhookReceived` | {webhook_id, payload, headers, received_at} | Webhook received |
| `CredentialRotated` | {credential_id, rotated_by, rotated_at} | Credential rotated |
| `WorkflowPublished` | {workflow_id, version, published_by, published_at} | Workflow published |

## Recommended Indexes (PostgreSQL)

```sql
-- Workflow
CREATE INDEX idx_workflows_tenant_status ON workflows (tenant_id, status);
CREATE INDEX idx_workflows_tenant_active ON workflows (tenant_id, active);
CREATE INDEX idx_workflows_tenant_tags ON workflows USING GIN (tags);

-- Execution
CREATE INDEX idx_executions_tenant_workflow ON executions (tenant_id, workflow_id);
CREATE INDEX idx_executions_tenant_status ON executions (tenant_id, status);
CREATE INDEX idx_executions_tenant_started ON executions (tenant_id, started_at DESC);
CREATE INDEX idx_executions_parent ON executions (parent_execution_id);

-- Trigger
CREATE INDEX idx_triggers_tenant_workflow ON triggers (tenant_id, workflow_id);
CREATE INDEX idx_triggers_tenant_type ON triggers (tenant_id, type);
CREATE INDEX idx_triggers_tenant_active ON triggers (tenant_id, active);

-- Action
CREATE INDEX idx_actions_tenant_type ON actions (tenant_id, type);

-- Credential
CREATE INDEX idx_credentials_tenant_type ON credentials (tenant_id, type);
CREATE INDEX idx_credentials_tenant_expires ON credentials (tenant_id, expires_at) WHERE active = true;

-- Variable
CREATE INDEX idx_variables_tenant_scope ON variables (tenant_id, scope);

-- Webhook
CREATE INDEX idx_webhooks_tenant_path ON webhooks (tenant_id, path);
CREATE INDEX idx_webhooks_tenant_workflow ON webhooks (tenant_id, workflow_id);

-- ExecutionLog
CREATE INDEX idx_execution_logs_execution ON execution_logs (execution_id);
CREATE INDEX idx_execution_logs_node ON execution_logs (node_id);
CREATE INDEX idx_execution_logs_status ON execution_logs (status);

-- WorkflowTemplate
CREATE INDEX idx_workflow_templates_tenant_category ON workflow_templates (tenant_id, category);
CREATE INDEX idx_workflow_templates_tenant_active ON workflow_templates (tenant_id, active);
```

## Business Rules (Invariants)

1. **Workflow versioning**: Semantic versioning, immutable once published
2. **Execution isolation**: Each execution isolated, no shared state
3. **Credential security**: Stored in Vault, never in DB, injected at runtime
4. **Execution timeout**: Max 30 min default, configurable per workflow
5. **Retry logic**: Exponential backoff default, max 3 retries per node
6. **Execution isolation**: Parent execution can spawn child executions
6. **Webhook idempotency**: Idempotency key required for webhook triggers
7. **Credential rotation**: Auto-rotate before expiry, audit trail
8. **Execution logging**: Full audit trail per node, input/output/error
9. **Resource limits**: Max memory 512MB, CPU 1 core per execution
10. **Queue priority**: Priority 1-10, higher = processed first

## Code Generation

- **TypeScript:** n8n workflow JSON → TypeScript types → `packages/types/src/automation/`
- **Workflow Templates:** JSON → `packages/workflow-templates/`
- **Custom Nodes:** TypeScript → `packages/n8n-nodes-rutapulso/`