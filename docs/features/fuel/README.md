---
title: Fuel — Fuel Management
owner: fuel-team
sources:
  - apps/frontend/src/app/features/fuel/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fuel — Fuel Management

## What it does

Complete control of fueling, fuel cards, efficiency, and anomaly detection. Integration with providers (Terpel, Primax, Shell, etc.) and tank sensors.

## Who it's for

- **Fleet Manager:** Efficiency, benchmarks, costs
- **Operations Manager:** Daily fueling, reconciliation, alerts
- **Driver (App):** Fueling entry, receipt photo, odometer
- **Finance:** Card reconciliation, billing, costs

## Main Use Cases

1. **Fueling registration:** Manual (app), Automatic (card + API), Tank sensor (telemetry)
2. **Validations:** Volume > capacity, price out of range, duplicates
3. **Reconciliation:** Card statement vs App vs Sensor
4. **Efficiency:** km/gal by vehicle/driver/route/period
5. **Benchmarks:** By vehicle type, brand/model, fleet average
6. **Anomalies:** Efficiency < 20%, sudden drop, fueling without km
7. **Cards:** Management, limits, PIN, provider integration

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph Sources["Sources"]
        App["Driver App\n(Manual + Photo)"]
        CardAPI["Fuel Cards\n(Terpel, Primax, Shell, YPF, etc.)"]
        Sensor["Tank Sensor\n(Telemetry)"]
    end
    
    subgraph API["Fuel API (Go)"]
        TxnUC["Transaction Use Cases"]
        CardUC["Card Use Cases"]
        EfficiencyUC["Efficiency Use Cases"]
        ReconUC["Reconciliation Use Cases"]
    end
    
    subgraph Domain["Domain"]
        TxnAgg["FuelTransaction Aggregate"]
        CardAgg["FuelCard Aggregate"]
        EfficiencyAgg["Efficiency Aggregate"]
        Events["FuelPurchased, TankLevelLow, ConsumptionAnomaly"]
    end
    
    subgraph Storage["Storage"]
        PG[("PostgreSQL\nfuel_transactions,\nfuel_cards, fuel_stations")]
        TSDB[("TimescaleDB\nTank level readings")]
        Redis[("Redis\nCache + Queue")]
        NATS[("NATS\nEvents")]
    end
    
    App --> TxnUC
    CardAPI --> CardUC
    Sensor --> TSDB
    
    TxnUC --> TxnAgg
    CardUC --> CardAgg
    EfficiencyUC --> EfficiencyAgg
    
    TxnAgg --> PG
    CardAgg --> PG
    EfficiencyAgg --> PG
    EfficiencyAgg --> TSDB
    
    TxnUC --> NATS
    CardUC --> NATS
    EfficiencyUC --> NATS
```

| Component | Responsibility | Code |
|---|---|---|
| **Transaction Use Cases** | CRUD fueling, Validations, Reconciliation | `apps/backend-go/internal/fuel/application/transaction_usecase.go` (planned - not implemented) |
| **Card Use Cases** | Card management, Limits, Providers | `apps/backend-go/internal/fuel/application/card_usecase.go` (planned - not implemented) |
| **Efficiency Use Cases** | km/gal calculation, Benchmarks, Anomalies | `apps/backend-go/internal/fuel/application/efficiency_usecase.go` (planned - not implemented) |
| **Reconciliation Use Cases** | Statement vs App vs Sensor, Discrepancies | `apps/backend-go/internal/fuel/application/reconciliation_usecase.go` (planned - not implemented) |
| **Frontend Transactions** | Fueling entry, Receipt photo, List + Filters | `apps/frontend/src/app/features/fuel/transactions/` |

## Depends on / Used by

- **Uses:** Fleet (vehicle, odometer), Telemetry (tank sensor), Fleet (driver)
- **Used by:** Maintenance (anomaly trigger), Finance (costs), Comms (alerts), Automation (workflows)

## See also

- [Data](data.md) — DB Schema, Events
- [States](states.md) — Transaction, Card, Anomaly States
- [Flows](flows.md) — Flows: Fueling, Reconciliation, Anomalies
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md)