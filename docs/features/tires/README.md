---
title: Tires — Tire Management
owner: tires-team
sources:
  - apps/frontend/src/app/features/tires/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Tires — Tire Management

## What it does

Complete tire lifecycle management: inventory, pressure (TPMS + manual), rotation, retreading, useful life, and cost per km.

## Who it's for

- **Fleet Manager:** Inventory, rotations, cost per km, brand ranking
- **Operations Manager:** Daily pressure, TPMS alerts, scheduled rotations
- **Driver (App):** Manual pressure reading, anomaly reporting
- **Mechanic:** Rotation, retreading, tread depth measurement, replacement

## Main Use Cases

1. **Tire inventory:** DOT, brand, model, size, lifecycle (New → Retread 1/2/3 → Scrap)
2. **Tire history:** Accumulated km, retreads, repairs, rotations, vehicles
3. **Pressure control:** TPMS (telemetry) + Manual (app + calibrated gauge)
4. **Target pressure:** By position (Steer/Drive/Trailer), load (Empty/Loaded), type
5. **Alerts:** Low >10%, Critical >20%, High, Twin diff >5 PSI
6. **Rotation:** Plans by km/pattern/wear, Tread depth (mm/32nds)
6. **Useful life:** Cost per km = (Purchase + Retreads + Repairs) / Total km
7. **Ranking:** Brands/models by yield and cost/km

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph Sources["Sources"]
        TPMS["TPMS Sensors\n(Telemetry)"]
        App["Driver App\n(Manual + Gauge)"]
        Mechanic["Mechanic\n(Rotation, Measurement)"]
    end
    
    subgraph API["Tires API (Go) - Planned"]
        InvUC["Inventory Use Cases"]
        PressureUC["Pressure Use Cases"]
        RotationUC["Rotation Use Cases"]
        LifecycleUC["Lifecycle Use Cases"]
    end
    
    subgraph Domain["Domain"]
        TireAgg["Tire Aggregate"]
        PositionAgg["TirePosition Aggregate"]
        ReadingAgg["PressureReading Aggregate"]
        Events["PressureChecked, PressureLow, RotationDue, ReplacementNeeded"]
    end
    
    subgraph Storage["Storage"]
        PG[("PostgreSQL\ntires, tire_positions,\npressure_readings, rotations")]
        TSDB[("TimescaleDB\nTPMS readings")]
        Redis[("Redis\nCache")]
        NATS[("NATS\nEvents")]
    end
    
    TPMS --> TSDB
    App --> PressureUC
    Mechanic --> RotationUC
    
    PressureUC --> ReadingAgg
    RotationUC --> RotationUC
    LifecycleUC --> TireAgg
    
    TireAgg --> PG
    PositionAgg --> PG
    ReadingAgg --> PG
    ReadingAgg --> TSDB
    
    PressureUC --> NATS
    RotationUC --> NATS
    LifecycleUC --> NATS
```

| Component | Responsibility | Code |
|---|---|---|
| **Inventory Use Cases** | CRUD tires, DOT, lifecycle, history | `apps/backend-go/internal/tires/application/inventory_usecase.go` (planned - not implemented) |
| **Pressure Use Cases** | TPMS/Manual readings, Targets, Alerts | `apps/backend-go/internal/tires/application/pressure_usecase.go` (planned - not implemented) |
| **Rotation Use Cases** | Rotation plans, Execution, Tread depth | `apps/backend-go/internal/tires/application/rotation_usecase.go` (planned - not implemented) |
| **Lifecycle Use Cases** | Retreading, Repair, Scrap, Cost/km | `apps/backend-go/internal/tires/application/lifecycle_usecase.go` (planned - not implemented) |
| **Frontend Pressure** | TPMS Dashboard, Manual readings, Alerts | `apps/frontend/src/app/features/tires/pressure/` |

## Depends on / Used by

- **Uses:** Fleet (vehicle, position), Telemetry (TPMS), Fleet (driver)
- **Used by:** Maintenance (rotation trigger), Finance (costs), Comms (alerts), Automation (workflows)

## See also

- [Data](data.md) — DB Schema, Events
- [States](states.md) — Tire, Pressure, Rotation States
- [Flows](flows.md) — Flows: Pressure reading, Rotation, Retreading
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md)