---
title: Automation — State Machines
owner: automation-team
sources:
  - apps/frontend/src/app/features/automation/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Automation — State Machines

## Workflow Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create workflow
    
    DRAFT --> ACTIVE : Publish workflow
    DRAFT --> ARCHIVED : Discard draft
    
    ACTIVE --> PAUSED : Pause workflow
    ACTIVE --> ERROR : Execution error (config)
    ACTIVE --> ARCHIVED : Archive
    
    PAUSED --> ACTIVE : Resume workflow
    PAUSED --> ARCHIVED : Archive
    
    ERROR --> ACTIVE : Fix & restart
    ERROR --> ARCHIVED : Abandon
    
    ARCHIVED --> [*] : Terminal
    
    note right of DRAFT
        Drafting workflow.
        Not yet published.
        Testing in sandbox.
    end note
    
    note right of ACTIVE
        Published & running.
        Triggers firing.
        Executions occurring.
    end note
    
    note right of PAUSED
        Temporarily stopped.
        Triggers disabled.
        Can resume.
    end note
    
    note right of ERROR
        Configuration error.
        Triggers disabled.
        Fix required.
    end note
```

### Workflow Transitions

| Transition | Trigger | Guard | Code (TypeScript) |
|------------|---------|-------|-------------------|
| `DRAFT → ACTIVE` | Publish | Valid workflow (nodes, connections, no cycles) | `workflow.publish(userID)` |
| `ACTIVE → PAUSED` | Pause | User action | `workflow.pause(userID)` |
| `ACTIVE → ERROR` | Config error | Validation fails on trigger | `workflow.setError(error)` |
| `ACTIVE → ARCHIVED` | Archive | User action | `workflow.archive(userID)` |
| `PAUSED → ACTIVE` | Resume | User action | `workflow.resume(userID)` |
| `ERROR → ACTIVE` | Fix & restart | Config fixed, republish | `workflow.fixAndRestart(userID)` |
| `* → ARCHIVED` | Archive | User action | `workflow.archive(userID)` |

---

## Execution Status

```mermaid
stateDiagram-v2
    [*] --> RUNNING : Start execution
    
    RUNNING --> SUCCESS : All nodes complete
    RUNNING --> FAILED : Node fails (no retry)
    RUNNING --> TIMEOUT : Exceeds timeout
    RUNNING --> CANCELLED : User cancels
    RUNNING --> WAITING : Waiting for external (webhook, human)
    
    WAITING --> RUNNING : External trigger received
    WAITING --> TIMEOUT : Wait timeout exceeded
    WAITING --> FAILED : External error
    
    SUCCESS --> [*] : Terminal
    FAILED --> RETRYING : Retry policy applies
    FAILED --> [*] : Terminal (no retry)
    TIMEOUT --> RETRYING : Retry policy applies
    TIMEOUT --> [*] : Terminal (no retry)
    CANCELLED --> [*] : Terminal
    RETRYING --> RUNNING : Retry initiated
    
    note right of RUNNING
        Executing nodes.
        Processing data.
        Emitting events.
    end note
    
    note right of SUCCESS
        All nodes completed.
        Output data available.
        Triggers downstream.
    end note
    
    note right of FAILED
        Node error.
        Retry policy evaluated.
        Error logged.
    end note
    
    note right of TIMEOUT
        Exceeded max duration.
        Default: 30 min.
        Configurable per workflow.
    end note
    
    note right of WAITING
        Waiting for external event.
        Webhook, human approval, queue.
        Timeout configurable.
    end note
    
    note right of RETRYING
        Retry policy active.
        Exponential backoff default.
        Max retries per node.
    end note
```

### Execution Transitions

| Transition | Trigger | Guard | Code (TypeScript) |
|------------|---------|-------|-------------------|
| `* → RUNNING` | Start execution | Valid input, workflow ACTIVE | `execution.start()` |
| `RUNNING → SUCCESS` | All nodes complete | All nodes SUCCESS | `execution.complete(output)` |
| `RUNNING → FAILED` | Node fails | Node FAILED, no retry | `execution.fail(error)` |
| `RUNNING → TIMEOUT` | Timeout exceeded | Duration > timeout_seconds | `execution.timeout()` |
| `RUNNING → CANCELLED` | User cancels | User action | `execution.cancel(userID)` |
| `RUNNING → WAITING` | External wait | Node type WAIT, webhook, human | `execution.wait(waitFor)` |
| `WAITING → RUNNING` | External trigger | Webhook received, human approves | `execution.resume(input)` |
| `WAITING → TIMEOUT` | Wait timeout | Wait duration exceeded | `execution.timeout()` |
| `WAITING → FAILED` | External error | Webhook error, human rejects | `execution.fail(error)` |
| `FAILED → RETRYING` | Retry policy | Retry count < max, policy matches | `execution.retry()` |
| `RETRYING → RUNNING` | Retry initiated | Backoff elapsed | `execution.retry()` |
| `TIMEOUT → RETRYING` | Timeout + retry | Retry policy allows | `execution.retry()` |

### Retry Policy Evaluation

```typescript
interface RetryPolicy {
  type: 'exponential' | 'linear' | 'fixed';
  baseDelayMs: number;      // Base delay in ms
  maxDelayMs: number;       // Max delay cap
  maxRetries: number;       // Max retry attempts
  retryableErrors: string[]; // Error codes/types to retry
}

function shouldRetry(execution: Execution, error: Error): boolean {
  const policy = execution.workflow.retryPolicy || defaultPolicy;
  
  // 1. Check retry count
  if (execution.retryCount >= policy.maxRetries) {
    return false;
  }
  
  // 2. Check error type
  if (policy.retryableErrors.length > 0) {
    const isRetryable = policy.retryableErrors.some(code => 
      error.message.includes(code) || error.code === code
    );
    if (!isRetryable) return false;
  }
  
  // 3. Check node-level retry policy
  const nodePolicy = execution.currentNode?.retryPolicy;
  if (nodePolicy && execution.currentNode.retryCount >= nodePolicy.maxRetries) {
    return false;
  }
  
  return true;
}

function calculateDelay(policy: RetryPolicy, attempt: number): number {
  let delay: number;
  
  switch (policy.type) {
    case 'exponential':
      delay = policy.baseDelayMs * Math.pow(2, attempt);
      break;
    case 'linear':
      delay = policy.baseDelayMs * (attempt + 1);
      break;
    case 'fixed':
    default:
      delay = policy.baseDelayMs;
      break;
  }
  
  return Math.min(delay, policy.maxDelayMs);
}
```

---

## Node Execution Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Waiting for dependencies
    
    PENDING --> STARTED : Dependencies met
    PENDING --> SKIPPED : Condition false
    
    STARTED --> SUCCESS : Completed without error
    STARTED --> FAILED : Error thrown
    STARTED --> RETRYING : Error + retry policy
    STARTED --> TIMEOUT : Exceeded node timeout
    
    RETRYING --> STARTED : Retry delay elapsed
    RETRYING --> FAILED : Max retries exceeded
    
    SUCCESS --> [*] : Terminal
    FAILED --> [*] : Terminal (or triggers retry)
    TIMEOUT --> FAILED : Timeout = failure
    SKIPPED --> [*] : Terminal
    
    note right of PENDING
        Waiting for upstream nodes.
        All inputs available.
    end note
    
    note right of STARTED
        Executing logic.
        Processing input.
        Calling external APIs.
    end note
    
    note right of RETRYING
        Waiting for backoff.
        attempt < maxRetries.
        Exponential backoff default.
    end note
    
    note right of SKIPPED
        Condition evaluated false.
        False branch taken.
        No execution.
    end note
```

### Node Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `PENDING → STARTED` | Dependencies met | All upstream SUCCESS | `node.start()` |
| `PENDING → SKIPPED` | Condition false | IF condition evaluates false | `node.skip()` |
| `STARTED → SUCCESS` | Completes normally | No error thrown | `node.complete(output)` |
| `STARTED → FAILED` | Error thrown | Error thrown, no retry | `node.fail(error)` |
| `STARTED → RETRYING` | Error + retry policy | Error retryable, retries < max | `node.retry(error)` |
| `STARTED → TIMEOUT` | Timeout exceeded | Duration > node.timeout | `node.timeout()` |
| `RETRYING → STARTED` | Backoff elapsed | Delay elapsed | `node.retry()` |
| `RETRYING → FAILED` | Max retries | attempt >= maxRetries | `node.fail(maxRetriesExceeded)` |

---

## Trigger Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Create trigger
    
    ACTIVE --> INACTIVE : Disable trigger
    ACTIVE --> ERROR : Config error
    
    INACTIVE --> ACTIVE : Enable trigger
    INACTIVE --> DELETED : Delete trigger
    
    ERROR --> ACTIVE : Fix config
    ERROR --> INACTIVE : Disable
    
    DELETED --> [*] : Terminal
    
    note right of ACTIVE
        Listening for events.
        Firing workflow.
        Healthy.
    end note
    
    note right of INACTIVE
        Disabled by user.
        Not firing.
        Can re-enable.
    end note
    
    note right of ERROR
        Configuration error.
        Invalid webhook URL, cron, etc.
        Needs fix.
    end note
```

---

## Webhook Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Create webhook
    
    ACTIVE --> INACTIVE : Deactivate
    ACTIVE --> ERROR : Health check fails
    
    INACTIVE --> ACTIVE : Reactivate
    INACTIVE --> DELETED : Delete
    
    ERROR --> ACTIVE : Health restored
    ERROR --> INACTIVE : Disable
    
    DELETED --> [*] : Terminal
    
    note right of ACTIVE
        Receiving requests.
        Firing workflow.
        Rate limited.
    end note
    
    note right of ERROR
        Health check failed.
        Invalid config, auth, webhook URL.
        Auto-disable after 3 failures.
    end note
```

---

## Credential Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Create credential
    
    ACTIVE --> EXPIRING : Expires in 30 days
    ACTIVE --> EXPIRED : Expires
    ACTIVE --> ROTATING : Rotation initiated
    ACTIVE --> REVOKED : Revoked by admin
    
    EXPIRING --> ACTIVE : Rotated
    EXPIRING --> EXPIRED : Not rotated in time
    
    EXPIRED --> ACTIVE : Rotated/Updated
    EXPIRED --> [*] : Terminal (if not rotated)
    
    ROTATING --> ACTIVE : Rotation complete
    ROTATING --> FAILED : Rotation failed
    
    REVOKED --> [*] : Terminal
    FAILED --> ROTATING : Retry rotation
    
    note right of ACTIVE
        Valid & usable.
        Auto-rotation scheduled.
        Monitoring expiry.
    end note
    
    note right of EXPIRING
        Expires in 30 days.
        Auto-rotation queued.
        Alert sent to admin.
    end note
    
    note right of EXPIRED
        Expired.
        Not usable.
        Manual rotation needed.
    end note
```

---

## Credential Rotation Flow

```mermaid
sequenceDiagram
    participant Scheduler as Rotation Scheduler (Daily 02:00)
    participant Vault as HashiCorp Vault
    participant API as Automation API
    participant NATS as NATS
    participant Admin as Admin
    
    Scheduler->>Vault: Check expiring credentials (30 days)
    Vault-->>Scheduler: List expiring
    
    loop Per Credential
        Scheduler->>API: POST /credentials/{id}/rotate
        API->>API: Generate new secret (Vault)
        API->>Vault: Write new version
        API->>API: Update credential (new vault_path, expires_at + 1yr)
        API->>NATS: Publish CredentialRotatedEvent
        
        par Async
            NATS-->>Applications: CredentialRotatedEvent
            Applications->>Applications: Reload credential
        end
    end
    
    alt Rotation Fails
        Scheduler->>API: Mark credential → ROTATING_FAILED
        NATS-->>Admin: Alert: Rotation failed
    end
```

---

## Variable Scope Status

```mermaid
stateDiagram-v2
    [*] --> GLOBAL : Create global variable
    
    GLOBAL --> WORKFLOW : Scoped to workflow
    GLOBAL --> EXECUTION : Scoped to execution
    
    WORKFLOW --> GLOBAL : Promote to global
    EXECUTION --> GLOBAL : Promote to global
    
    note right of GLOBAL
        Available to all workflows.
        Read/write by authorized.
        Encrypted if secret.
    end note
    
    note right of WORKFLOW
        Scoped to workflow.
        Overrides global.
        Available to child executions.
    end note
    
    note right of EXECUTION
        Scoped to single execution.
        Overrides workflow/global.
        Ephemeral (cleared on complete).
    end note
```

---

## Code Mapping by Transition

| Entity | Transition | TypeScript File | Function | Tests |
|--------|------------|-----------------|----------|-------|
| Workflow | DRAFT → ACTIVE | `workflow.service.ts` | `publish()` | `TestWorkflow_Publish` |
| Workflow | ACTIVE → PAUSED | `workflow.service.ts` | `pause()` | `TestWorkflow_Pause` |
| Workflow | ACTIVE → ERROR | `workflow.service.ts` | `validate()` | `TestWorkflow_Validate` |
| Execution | * → RUNNING | `execution.service.ts` | `start()` | `TestExecution_Start` |
| Execution | RUNNING → SUCCESS | `execution.service.ts` | `complete()` | `TestExecution_Complete` |
| Execution | RUNNING → FAILED | `execution.service.ts` | `fail()` | `TestExecution_Fail` |
| Execution | RUNNING → TIMEOUT | `execution.service.ts` | `timeout()` | `TestExecution_Timeout` |
| Execution | RUNNING → WAITING | `execution.service.ts` | `wait()` | `TestExecution_Wait` |
| Execution | WAITING → RUNNING | `execution.service.ts` | `resume()` | `TestExecution_Resume` |
| Execution | FAILED → RETRYING | `execution.service.ts` | `retry()` | `TestExecution_Retry` |
| Node | PENDING → STARTED | `node.service.ts` | `start()` | `TestNode_Start` |
| Node | STARTED → SUCCESS | `node.service.ts` | `complete()` | `TestNode_Complete` |
| Node | STARTED → FAILED | `node.service.ts` | `fail()` | `TestNode_Fail` |
| Node | STARTED → RETRYING | `node.service.ts` | `retry()` | `TestNode_Retry` |
| Trigger | * → ACTIVE | `trigger.service.ts` | `enable()` | `TestTrigger_Enable` |
| Trigger | ACTIVE → ERROR | `trigger.service.ts` | `validate()` | `TestTrigger_Validate` |
| Webhook | ACTIVE → ERROR | `webhook.service.ts` | `healthCheck()` | `TestWebhook_HealthCheck` |
| Credential | ACTIVE → EXPIRING | `credential.service.ts` | (Auto-job) | `TestCred_Expiring` |
| Credential | EXPIRING → EXPIRED | `credential.service.ts` | (Auto-job) | `TestCred_Expired` |
| Credential | EXPIRED → ACTIVE | `credential.service.ts` | `rotate()` | `TestCred_Rotate` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **AUTO-01** | Code allows `DRAFT → ACTIVE` without validation | High | Add validation in `publish()` |
| **AUTO-02** | `EXECUTION` can transition `SUCCESS → RUNNING` | High | Add guard `if status == SUCCESS { return error }` |
| **AUTO-02** | `RETRYING` can exceed `maxRetries` in code | High | Add guard in `retry()` |
| **AUTO-04** | `TRIGGER` `ACTIVE → ERROR` not validated on create | Medium | Validate on create |
| **AUTO-05** | `WEBHOOK` `ACTIVE → ERROR` not auto-disabled | Medium | Auto-disable after 3 failed health checks |
| **AUTO-06** | `CREDENTIAL` `EXPIRED` can transition to `ACTIVE` without rotation | High | Require `rotate()` call |
| **AUTO-07** | `EXECUTION` `WAITING` can timeout indefinitely | High | Add max wait timeout config |

## Related Decisions

- [Automation Data](data.md) — Schema, Workflow JSON, Credentials
- [Automation Flows](flows.md) — Execution, Webhooks, n8n Integration
- [CRM Flows](../crm/flows.md) — CRM workflow triggers
- [Maintenance Flows](../maintenance/flows.md) — Maintenance automation
- [Finance Flows](../finance/flows.md) — Finance automation
- [Communications Flows](../communications/flows.md) — Comms triggers
- [ADR-0008](../../adr/0008-n8n-automation.md): n8n self-hosted automation