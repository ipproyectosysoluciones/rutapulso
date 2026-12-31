---
title: Telemetry — Telemetry & Real-Time
owner: telemetry-team
sources:
  - apps/frontend/src/app/features/telemetry/
  - apps/backend-go/internal/telemetry/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Telemetry — Telemetry & Real-Time

## What it does

Ingestion, processing, and visualization of real-time telemetry from GPS/CanBus/TPMS devices. Includes maps, geofences, driving alerts, and trip replay.

## Who it's for

- **Operations Manager:** Live map, active alerts, fleet KPIs
- **Fleet Manager:** Trip replay, historical analysis, reports
- **Driver (App):** View own vehicle, personal alerts
- **Safety Manager:** Driving scoring, critical alerts (theft, accident)

## Main Use Cases

1. **Multi-protocol ingestion** (TCP/UDP/MQTT/HTTP) → NATS → TimescaleDB
2. **Real-time processing:** Geofences, driving events, anomalies
3. **Live map:** Clustering, vehicle status, heatmaps, replay
5. **Alerts:** Fuel theft, DTC, tire pressure, temperature, battery
6. **Rules engine DSL:** `IF fuel_drop > 10% IN 5min THEN ALERT theft`
6. **Trip replay:** 24h/7d/30d history, per-trip metrics

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph Devices["Devices"]
        GPS["GPS/CanBus Devices\n(TCP/UDP/MQTT/HTTP)"]
    end
    
    subgraph Ingestion["Ingestion Layer"]
        API["Ingestion API\n(TCP/UDP/MQTT/HTTP)"]
        Adapters["Protocol Adapters\nJ1939, OBDII, TPMS, Proprietary"]
    end
    
    subgraph Processing["Processing (Go)"]
        NATS["NATS JetStream\nEvent Stream"]
        Processor["Stream Processor\nGeofences, Events, Anomalies"]
        Rules["Rules Engine (DSL)"]
    end
    
    subgraph Storage["Storage"]
        TSDB[("TimescaleDB\nreadings Hypertable")]
        PG[("PostgreSQL\ndevices, geofences, trips")]
        Redis[("Redis\nCache + Session")]
    end
    
    subgraph Frontend["Frontend (Angular)"]
        LiveMap["Live Map (MapLibre GL)"]
        History["Trip History / Replay"]
        Alerts["Alerts Dashboard"]
        Devices["Device Management"]
    end
    
    GPS --> API
    API --> Adapters
    Adapters --> NATS
    NATS --> Processor
    Processor --> Rules
    Processor --> TSDB
    Processor --> PG
    Processor --> Redis
    NATS --> TSDB
    NATS --> PG
    
    LiveMap --> TSDB
    History --> TSDB
    Alerts --> PG
    Devices --> PG
```

| Component | Responsibility | Code |
|---|---|---|
| **Ingestion API** | TCP/UDP/MQTT/HTTP listeners, protocol detection | `apps/backend-go/internal/telemetry/infrastructure/ingestion/` |
| **Protocol Adapters** | J1939, OBDII, TPMS, Concox, Queclink, Coban | `apps/backend-go/internal/telemetry/infrastructure/adapters/` |
| **Stream Processor** | Geofences, Driving events, Anomaly detection | `apps/backend-go/internal/telemetry/application/processor.go` |
| **Rules Engine** | DSL configurable, Fuel theft, DTC, Pressure alerts | `apps/backend-go/internal/telemetry/domain/rules_engine.go` |
| **TimescaleDB Writer** | Hypertable `readings`, continuous aggregates | `apps/backend-go/internal/telemetry/infrastructure/timescaledb/` |
| **Frontend Live Map** | MapLibre GL, Clustering, Vehicle status icons | `apps/frontend/src/app/features/telemetry/live/` |

## Depends on / Used by

- **Uses:** Fleet (vehicle + device_id), Maintenance (DTC → OT), Fuel (tank level), Tires (TPMS)
- **Used by:** Maintenance (trigger WO), Fuel (tank validation), Tires (pressure alerts), Finance (costs), Comms (alerts), Automation (workflows)

## See also

- [Data](data.md) — DB Schema, Events, Hypertable
- [States](states.md) — Device, Trip, Alert States
- [Flows](flows.md) — Flows: Ingestion, Processing, Alerts, Replay
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md), [ADR-0004](../../adr/0004-event-sourcing-telemetry.md)