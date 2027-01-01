---
title: Fleet — Fleet Management
owner: fleet-team
sources:
  - apps/frontend/src/app/features/fleet/
  - apps/backend-go/internal/fleet/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fleet — Fleet Management

## What it does

Complete management of vehicles, drivers, assignments, and hierarchical fleets. Centralizes documentation, expirations, odometer, and driver scorecards.

## Who it's for

- **Fleet Manager:** Global view, KPIs, expiration alerts
- **Operations Manager:** Assignments, routes, availability
- **Driver (Mobile App):** Checklists, reports, odometer
- **Admin:** Vehicle type configuration, policies, bulk import

## Main Use Cases

1. **Register vehicle** with VIN, license plate, type, specs, documentation
2. **Assign driver** to vehicle (1:1 or shifts)
3. **Odometer tracking** automatic (telemetry) or manual
4. **Expiration alerts** (SOAT, Technical-mechanical, License, Insurance) 30/15/7/1 days
5. **Bulk fleet import** from CSV/Excel with validation
6. **Driver scorecard** (safety, fuel, maintenance, punctuality)

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph Frontend["Frontend (Angular)"]
        VehicleList["Vehicle List / Grid / Map"]
        VehicleDetail["Vehicle Detail + Docs"]
        DriverList["Driver List + Scorecard"]
        Assignment["Assignment Wizard"]
        Import["CSV/Excel Import"]
    end
    
    subgraph API["API Gateway + BFF"]
        FleetAPI["Fleet REST/gRPC API"]
    end
    
    subgraph Service["Fleet Service (Go)"]
        VehicleUC["Vehicle Use Cases"]
        DriverUC["Driver Use Cases"]
        AssignmentUC["Assignment Use Cases"]
        DocTracker["Document Tracker"]
        EventPub["Event Publisher (NATS)"]
    end
    
    subgraph Domain["Domain Layer"]
        VehicleAgg["Vehicle Aggregate"]
        DriverAgg["Driver Aggregate"]
        AssignmentAgg["Assignment Aggregate"]
        ValueObjects["VIN, Plate, GPSLocation, Odometer"]
        DomainEvents["VehicleRegistered, VehicleAssigned, OdometerUpdated"]
    end
    
    subgraph Data["Data Layer"]
        PG[("PostgreSQL\ntenant_vehicles,\ntenant_drivers,\ntenant_assignments,\ntenant_documents")]
        Redis[("Redis\nCache + Sessions")]
        NATS[("NATS JetStream\nDomain Events")]
    end
    
    VehicleList --> FleetAPI
    VehicleDetail --> FleetAPI
    DriverList --> FleetAPI
    Assignment --> FleetAPI
    Import --> FleetAPI
    
    FleetAPI --> VehicleUC
    FleetAPI --> DriverUC
    FleetAPI --> AssignmentUC
    
    VehicleUC --> VehicleAgg
    DriverUC --> DriverAgg
    AssignmentUC --> AssignmentAgg
    
    VehicleAgg --> PG
    DriverAgg --> PG
    AssignmentAgg --> PG
    
    VehicleUC --> Redis
    VehicleUC --> NATS
    VehicleAgg --> EventPub
```

| Component | Responsibility | Code |
|---|---|---|
| **Vehicle Use Cases** | CRUD Vehicle, Import, Odometer, Documents | `apps/backend-go/internal/fleet/application/vehicle_usecase.go` |
| **Driver Use Cases** | CRUD Driver, Scorecard, License | `apps/backend-go/internal/fleet/application/driver_usecase.go` |
| **Assignment Use Cases** | Assign/Unassign, History, Shifts | `apps/backend-go/internal/fleet/application/assignment_usecase.go` |
| **Document Tracker** | Expirations, Alerts 30/15/7/1 days, Daily jobs | `apps/backend-go/internal/fleet/application/document_tracker.go` |
| **Vehicle Repository** | SQLC queries, RLS, Composite indexes | `apps/backend-go/internal/fleet/infrastructure/postgres/vehicle_repository.go` |
| **Frontend Vehicle List** | Grid/Map view, Filters, Export, Import UI | `apps/frontend/src/app/features/fleet/vehicles/` |
| **Frontend Driver Scorecard** | Safety/fuel/maintenance charts | `apps/frontend/src/app/features/fleet/drivers/` |

## Depends on / Used by

- **Uses:** Auth (tenant context, RBAC), Telemetry (auto odometer), Maintenance (odometer trigger)
- **Used by:** Maintenance (vehicle + odometer), Fuel (fueling by vehicle), Tires (pressure by position), CRM (client fleets), Finance (cost centers)

## See also

- [Data](data.md) — DB Schema, Value Objects, Events
- [States](states.md) — Vehicle, Driver, Assignment States
- [Flows](flows.md) — Flows: Registration, Assignment, Import, Expirations
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md)