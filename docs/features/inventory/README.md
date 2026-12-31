---
title: Inventory — Parts & Inventory
owner: inventory-team
sources:
  - apps/frontend/src/app/features/inventory/
  - apps/backend-go/internal/inventory/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Inventory — Parts & Inventory

## What it does

Complete management of parts catalog, multi-warehouse stock, movements, purchases, and receiving with 3-way matching.

## Who it's for

- **Fleet Manager:** Catalog, criticality, equivalents, kits
- **Operations Manager:** Stock, reorder points, movements, cycle counts
- **Purchasing:** Requests, quotes, POs, receiving, 3-way matching
- **Mechanic/Workshop:** WO consumption, non-stock part requests, returns

## Main Use Cases

1. **Parts catalog:** Part Number (OEM + Cross-ref), Applicability, Unit, Criticality
2. **Multi-warehouse:** Central, Per workshop, Per region, Consignment, Transit
3. **Stock:** Physical, Reserved, Available, In transit, Consignment
4. **Reorder points:** Min/Max, Economic lot, Safety stock (ABC)
5. **Movements:** Entry (PO, Return, Transfer, Adjustment +), Exit (WO, Sale, Transfer, Adjustment -, Shrinkage)
6. **Traceability:** Lot/Serial, Manufacturing date, Expiry (filters, fluids, batteries)
7. **Cycle counting:** ABC scheduling (A: monthly, B: quarterly, C: semi-annual)
8. **Purchasing:** Request (reorder point, WO, Manual), Multi-supplier quotes, PO (amount approval), Receiving 3-way matching

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph API["Inventory API (Go)"]
        PartUC["Part Use Cases"]
        StockUC["Stock Use Cases"]
        PurchaseUC["Purchase Use Cases"]
        CycleUC["Cycle Count Use Cases"]
    end
    
    subgraph Domain["Domain"]
        PartAgg["Part Aggregate"]
        StockAgg["StockLevel Aggregate"]
        POAgg["PurchaseOrder Aggregate"]
        MovementAgg["StockMovement Aggregate"]
        Events["StockReceived, StockConsumed, ReorderTriggered, SupplierEvaluated"]
    end
    
    subgraph Storage["Storage"]
        PG[("PostgreSQL\nparts, suppliers, warehouses,\nstock_levels, stock_movements,\npurchase_orders, po_lines")]
        Redis[("Redis\nCache + Queue")]
        NATS[("NATS\nEvents")]
    end
    
    PartUC --> PartAgg
    StockUC --> StockAgg
    PurchaseUC --> POAgg
    CycleUC --> MovementAgg
    
    PartAgg --> PG
    StockAgg --> PG
    POAgg --> PG
    MovementAgg --> PG
    
    PartUC --> NATS
    StockUC --> NATS
    PurchaseUC --> NATS
    CycleUC --> NATS
```

| Component | Responsibility | Code |
|---|---|---|
| **Part Use Cases** | CRUD catalog, Cross-references, Criticality, Kits | `apps/backend-go/internal/inventory/application/part_usecase.go` |
| **Stock Use Cases** | Movements, Traceability, Cycle count, Reorder points | `apps/backend-go/internal/inventory/application/stock_usecase.go` |
| **Purchase Use Cases** | Request, Quote, PO, Receiving 3-way matching | `apps/backend-go/internal/inventory/application/purchase_usecase.go` |
| **Cycle Count Use Cases** | ABC scheduling, Blind count, Reconciliation | `apps/backend-go/internal/inventory/application/cycle_count_usecase.go` |
| **Frontend Stock** | Stock dashboard, Movements, Reorder alerts | `apps/frontend/src/app/features/inventory/` |

## Depends on / Used by

- **Uses:** Maintenance (WO consumption), Fleet (vehicle applicability), Suppliers (supplier catalog)
- **Used by:** Maintenance (auto stock deduction), Finance (3-way matching, costs), Comms (low stock alerts), Automation (reorder workflows)

## See also

- [Data](data.md) — DB Schema, Events
- [States](states.md) — Part, Stock, PO, Receiving States
- [Flows](flows.md) — Flows: Receiving, Consumption, Purchasing, Cycle count
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md)