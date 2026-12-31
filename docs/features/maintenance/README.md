---
title: Maintenance — Maintenance Management
owner: maintenance-team
sources:
  - apps/frontend/src/app/features/maintenance/
  - apps/backend-go/internal/maintenance/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Maintenance — Maintenance Management

## What it does

Complete management of maintenance plans, work orders, checklists, workshops, and alerts. Supports preventive, corrective, and predictive maintenance.

## Who it's for

- **Fleet Manager:** Plans, compliance, KPIs
- **Operations Manager:** Daily WOs, workshop assignment, tracking
- **Mechanic (Mobile App):** Checklists, signatures, evidence, parts
- **External Workshop (Portal):** Receive WOs, quote, report progress, invoice

## Main Use Cases

1. **Preventive plans** by time/km/hours with templates per vehicle type
2. **Work orders** automatic (by plan) and manual (corrective)
3. **Digital checklists** with driver + mechanic signatures + photos
4. **Expiration alerts** (30/15/7/1 days) and escalation
5. **Workshop management** (catalog, quotes, POs, evaluation)
6. **Parts consumption** linked to inventory (automatic stock deduction)

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph Frontend["Frontend (Angular)"]
        Plans["Plans List / Calendar"]
        Orders["Orders Kanban / List"]
        Checklist["Digital Checklist + Signatures"]
        Workshops["Workshops Catalog + Quotes"]
        Alerts["Alerts Dashboard"]
    end
    
    subgraph API["API Gateway + BFF"]
        MaintAPI["Maintenance REST/gRPC API"]
    end
    
    subgraph Service["Maintenance Service (Go)"]
        PlanUC["Plan Use Cases (CQRS Write)"]
        OrderUC["Order Use Cases (CQRS Write)"]
        ChecklistUC["Checklist Use Cases"]
        WorkshopUC["Workshop Use Cases"]
        AlertUC["Alert Use Cases"]
        Projections["Read Projections (CQRS Read)"]
        EventPub["Event Publisher (NATS)"]
    end
    
    subgraph Domain["Domain Layer"]
        PlanAgg["MaintenancePlan Aggregate"]
        OrderAgg["MaintenanceOrder Aggregate"]
        ChecklistAgg["Checklist Aggregate"]
        WorkshopAgg["Workshop Aggregate"]
        DomainEvents["MaintenanceScheduled, OrderStarted, PartConsumed, AlertTriggered"]
    end
    
    subgraph Data["Data Layer"]
        PG[("PostgreSQL\nmaintenance_plans,\nmaintenance_orders,\nchecklists,\nworkshops")]
        Redis[("Redis\nCache + Sessions")]
        NATS[("NATS JetStream\nDomain Events")]
    end
    
    Plans --> MaintAPI
    Orders --> MaintAPI
    Checklist --> MaintAPI
    Workshops --> MaintAPI
    Alerts --> MaintAPI
    
    MaintAPI --> PlanUC
    MaintAPI --> OrderUC
    MaintAPI --> ChecklistUC
    MaintAPI --> WorkshopUC
    MaintAPI --> AlertUC
    
    PlanUC --> PlanAgg
    OrderUC --> OrderAgg
    ChecklistUC --> ChecklistAgg
    WorkshopUC --> WorkshopAgg
    
    PlanAgg --> PG
    OrderAgg --> PG
    ChecklistAgg --> PG
    WorkshopAgg --> PG
    
    PlanUC --> NATS
    OrderUC --> NATS
    PlanUC --> Projections
    OrderUC --> Projections
```

| Component | Responsibility | Code |
|---|---|---|
| **Plan Use Cases** | CRUD Plans, Versioning, Templates by vehicle type | `apps/backend-go/internal/maintenance/application/plan_usecase.go` |
| **Order Use Cases** | CRUD WOs, States, Assignment, Checklists, Parts | `apps/backend-go/internal/maintenance/application/order_usecase.go` |
| **Checklist Use Cases** | Signatures, Evidence, Mandatory/optional items | `apps/backend-go/internal/maintenance/application/checklist_usecase.go` |
| **Workshop Use Cases** | Catalog, Quotes, POs, Evaluation | `apps/backend-go/internal/maintenance/application/workshop_usecase.go` |
| **Projections** | Kanban View, Calendar View, Dashboard KPIs | `apps/backend-go/internal/maintenance/infrastructure/projections/` |
| **Frontend Orders Kanban** | Drag-drop states, Filters, Quick actions | `apps/frontend/src/app/features/maintenance/orders/` |

## Depends on / Used by

- **Uses:** Fleet (vehicle + odometer), Inventory (parts), Fleet (driver), Telemetry (DTC → WO)
- **Used by:** Inventory (parts consumption), Finance (WO billing), Comms (alerts), Automation (workflows)

## See also

- [Data](data.md) — DB Schema, Events
- [States](states.md) — Plan, WO, Checklist States
- [Flows](flows.md) — Flows: WO Generation, Checklist, Workshops
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md), [ADR-0005](../../adr/0005-cqrs-complex-domains.md)