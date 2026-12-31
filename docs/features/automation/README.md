---
title: Automation — Workflow Automation
owner: automation-team
sources:
  - apps/frontend/src/app/features/automation/
  - docs/PRD.md
  - infrastructure/docker/
  (Note: Backend Automation module not yet implemented - planned)
verified: 9f56310
status: current
---

# Automation — Workflow Automation

## What it does

Visual workflow automation platform (n8n self-hosted) with custom RUTAPULSO nodes for domain integration. Supports event-driven triggers, human-in-the-loop approvals, credential management, and versioning.

## Who it's for

- **Operations Manager:** Visual workflow builder, pre-built templates, monitoring
- **Developer:** Custom nodes, TypeScript SDK, versioning, GitOps
- **Analyst:** Execution logs, metrics, debugging, replay
- **Admin:** Credential rotation, RBAC, audit trail

## Main Use Cases

1. **Core Workflows:** Preventive maintenance, telemetry alerts, fuel anomalies, document expirations, recurring billing, driver onboarding
2. **Custom Workflows:** Visual editor (no-code/low-code), versioning, sandbox testing, staging → production
3. **Domain Integration:** Triggers from Maintenance, Telemetry, Fuel, Tires, Inventory, CRM, Finance events
4. **Human-in-the-Loop:** Approval nodes, escalation, quorum, timeout escalation
5. **Observability:** Execution logs, metrics, alerting, distributed tracing

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph n8n["n8n Platform (External Self-Hosted)"]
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

| Component | Responsibility | Code |
|---|---|---|
| **Workflow Engine** | n8n core, queue mode, HA, scheduling | External n8n (Docker/K8s) |
| **Custom Nodes** | TypeScript nodes for RUTAPULSO domains | `packages/n8n-nodes-rutapulso/` (planned) |
| **Workflow Templates** | Pre-built: maintenance, fuel theft, tire pressure, etc. | `packages/n8n-nodes-rutapulso/templates/` (planned) |
| **Go Webhook Adapter** | NATS → n8n webhook forwarding | `apps/backend-go/internal/automation/` (planned) |
| **Credential Manager** | Vault integration, rotation, injection | n8n built-in + Vault |

## Depends on / Used by

- **Uses:** All domain events (NATS), Vault (secrets), Keycloak (SSO), Redis (queue)
- **Used by:** All domains (Maintenance, Telemetry, Fuel, Tires, Inventory, CRM, Finance, Comms)

## See also

- [Data](data.md) — Workflow JSON, Credentials, Events
- [States](states.md) — Workflow, Execution, Node, Trigger States
- [Flows](flows.md) — Flows: Execution, Webhooks, n8n Integration, Human-in-Loop
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0008](../../adr/0008-n8n-automation.md)