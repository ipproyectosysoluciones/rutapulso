---
title: Maintenance — Data Model
owner: maintenance-team
sources:
  - apps/backend-go/internal/maintenance/infrastructure/postgres/
  - apps/backend-go/internal/maintenance/domain/
  - apps/backend-go/internal/maintenance/infrastructure/sqlc/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Maintenance — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ MAINTENANCE_PLAN : owns
    TENANT ||--o{ MAINTENANCE_ORDER : owns
    TENANT ||--o{ CHECKLIST : owns
    TENANT ||--o{ CHECKLIST_ITEM : owns
    TENANT ||--o{ WORKSHOP : owns
    TENANT ||--o{ MAINTENANCE_TASK : owns
    TENANT ||--o{ PART_CONSUMPTION : owns
    
    MAINTENANCE_PLAN ||--o{ MAINTENANCE_TASK : contains
    MAINTENANCE_PLAN ||--o{ MAINTENANCE_ORDER : generates
    MAINTENANCE_ORDER ||--o{ CHECKLIST : has
    MAINTENANCE_ORDER ||--o{ PART_CONSUMPTION : consumes
    CHECKLIST ||--o{ CHECKLIST_ITEM : contains
    WORKSHOP ||--o{ MAINTENANCE_ORDER : services
    VEHICLE ||--o{ MAINTENANCE_ORDER : receives
    DRIVER ||--o{ MAINTENANCE_ORDER : reports
    PART ||--o{ PART_CONSUMPTION : used_in
    
    MAINTENANCE_PLAN {
        uuid id PK
        uuid tenant_id FK
        string name
        string description
        uuid vehicle_type_id FK
        string interval_type "TIME|MILEAGE|ENGINE_HOURS|EVENT|CONDITION"
        integer interval_value
        string priority "CRITICAL|HIGH|MEDIUM|LOW"
        boolean active
        integer version
        timestamp created_at
        timestamp updated_at
    }
    
    MAINTENANCE_TASK {
        uuid id PK
        uuid tenant_id FK
        uuid plan_id FK
        string name
        string description
        boolean required
        decimal estimated_hours
        string specialty
        integer sequence
        timestamp created_at
    }
    
    MAINTENANCE_ORDER {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid plan_id FK
        uuid driver_id FK
        uuid workshop_id FK
        string type "PREVENTIVE|CORRECTIVE|PREDICTIVE|IMPROVEMENT"
        string priority "CRITICAL|HIGH|MEDIUM|LOW"
        string status "SCHEDULED|ASSIGNED|IN_PROGRESS|ON_HOLD|IN_REVIEW|CLOSED|INVOICED"
        string description
        decimal odometer_start
        decimal odometer_end
        decimal engine_hours_start
        decimal engine_hours_end
        timestamp scheduled_at
        timestamp started_at
        timestamp completed_at
        timestamp created_at
        timestamp updated_at
        integer version
    }
    
    CHECKLIST {
        uuid id PK
        uuid tenant_id FK
        uuid order_id FK
        string status "PENDING|IN_PROGRESS|COMPLETED|SKIPPED"
        timestamp started_at
        timestamp completed_at
        uuid driver_signature_by FK
        uuid mechanic_signature_by FK
        timestamp created_at
        timestamp updated_at
    }
    
    CHECKLIST_ITEM {
        uuid id PK
        uuid tenant_id FK
        uuid checklist_id FK
        string name
        string description
        boolean required
        string status "PENDING|PASS|FAIL|NA"
        string notes
        string photo_url
        integer sequence
        timestamp created_at
    }
    
    WORKSHOP {
        uuid id PK
        uuid tenant_id FK
        string name
        string description
        string specialties
        string certifications
        string coverage_area
        integer capacity_bays
        integer technicians_count
        string operating_hours
        decimal rating
        string sla_response_time
        string sla_diagnosis_time
        string sla_repair_time
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    PART_CONSUMPTION {
        uuid id PK
        uuid tenant_id FK
        uuid order_id FK
        uuid part_id FK
        decimal quantity
        decimal unit_cost
        decimal total_cost
        string batch_number
        timestamp created_at
    }
    
    DOCUMENT {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid document_type_id FK
        string document_number
        string issuing_authority
        timestamp issue_date
        timestamp expiry_date
        string status "VALID|EXPIRING|EXPIRED|PENDING"
        string file_path
        timestamp created_at
        timestamp updated_at
    }
    
    DOCUMENT_TYPE {
        uuid id PK
        uuid tenant_id FK
        string code "SOAT|TECNOMECANICA|LICENSE|INSURANCE|PERMIT|REGISTRATION"
        string name
        string description
        integer validity_months
        boolean required
        integer alert_days "30,15,7,1"
        string country "CO|CL|MX|AR|ALL"
        timestamp created_at
    }
```

## Data Dictionary

### MaintenancePlan (Maintenance Plan)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant (multi-tenancy) | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Plan name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `vehicle_type_id` | UUID | Vehicle type | FK → vehicle_types | - | User/API |
| `interval_type` | VARCHAR(20) | Interval type | TIME, MILEAGE, ENGINE_HOURS, EVENT, CONDITION | - | User/API |
| `interval_value` | INTEGER | Interval value | > 0 | days/km/hours | User/API |
| `priority` | VARCHAR(10) | Default priority | CRITICAL, HIGH, MEDIUM, LOW | - | User/API |
| `active` | BOOLEAN | Active plan | true/false | - | User/API |
| `version` | INTEGER | Optimistic locking | >= 0 | - | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### MaintenanceTask (Plan Task)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `plan_id` | UUID | Parent plan | FK → maintenance_plans | - | User/API |
| `name` | VARCHAR(100) | Task name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `required` | BOOLEAN | Mandatory task | true/false | - | User/API |
| `estimated_hours` | DECIMAL(5,2) | Estimated hours | >= 0 | hours | User/API |
| `specialty` | VARCHAR(50) | Required specialty | Text | - | User/API |
| `sequence` | INTEGER | Execution order | >= 0 | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### MaintenanceOrder (Work Order)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | User/API |
| `plan_id` | UUID | Origin plan | FK → maintenance_plans (nullable) | - | User/API |
| `driver_id` | UUID | Reporting driver | FK → drivers | - | User/API |
| `workshop_id` | UUID | Assigned workshop | FK → workshops (nullable) | - | User/API |
| `type` | VARCHAR(20) | Order type | PREVENTIVE, CORRECTIVE, PREDICTIVE, IMPROVEMENT | - | User/API |
| `priority` | VARCHAR(10) | Priority | CRITICAL, HIGH, MEDIUM, LOW | - | User/API |
| `status` | VARCHAR(20) | Current state | SCHEDULED, ASSIGNED, IN_PROGRESS, ON_HOLD, IN_REVIEW, CLOSED, INVOICED | - | System/User |
| `description` | TEXT | Description | Text | - | User/API |
| `odometer_start` | DECIMAL(12,2) | Starting odometer | >= 0 | km | User/API |
| `odometer_end` | DECIMAL(12,2) | Ending odometer | >= odometer_start | km | User/API |
| `engine_hours_start` | DECIMAL(10,2) | Starting engine hours | >= 0 | hours | User/API |
| `engine_hours_end` | DECIMAL(10,2) | Ending engine hours | >= engine_hours_start | hours | User/API |
| `scheduled_at` | TIMESTAMPTZ | Scheduled date | Future date | - | User/API |
| `started_at` | TIMESTAMPTZ | Actual start | Timestamp | - | User/API |
| `completed_at` | TIMESTAMPTZ | Actual completion | Timestamp | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |
| `version` | INTEGER | Optimistic locking | >= 0 | - | System |

### Checklist (Digital Checklist)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `order_id` | UUID | Work order | FK → maintenance_orders | - | System |
| `status` | VARCHAR(20) | Status | PENDING, IN_PROGRESS, COMPLETED, SKIPPED | - | User/System |
| `started_at` | TIMESTAMPTZ | Start time | Timestamp | - | User |
| `completed_at` | TIMESTAMPTZ | Completion time | Timestamp | - | User |
| `driver_signature_by` | UUID | Driver signature | FK → users | - | User |
| `mechanic_signature_by` | UUID | Mechanic signature | FK → users | - | User |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### ChecklistItem (Checklist Item)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `checklist_id` | UUID | Parent checklist | FK → checklists | - | System |
| `name` | VARCHAR(100) | Item name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `required` | BOOLEAN | Mandatory | true/false | - | User/API |
| `status` | VARCHAR(10) | Item status | PENDING, PASS, FAIL, NA | - | User |
| `notes` | TEXT | Notes | Text | - | User |
| `photo_url` | VARCHAR(500) | Evidence photo | S3/MinIO path | - | User |
| `sequence` | INTEGER | Order | >= 0 | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### Workshop (Workshop/Provider)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `specialties` | TEXT | Specialties | JSON array | - | User/API |
| `certifications` | TEXT | Certifications | Text | - | User/API |
| `coverage_area` | VARCHAR(100) | Coverage | Text | - | User/API |
| `capacity_bays` | INTEGER | Bays | >= 0 | count | User/API |
| `technicians_count` | INTEGER | Technicians | >= 0 | count | User/API |
| `operating_hours` | VARCHAR(50) | Hours | Text | - | User/API |
| `rating` | DECIMAL(3,2) | Rating | 0-5 | stars | System |
| `sla_response_time` | VARCHAR(20) | Response SLA | Text | - | User/API |
| `sla_diagnosis_time` | VARCHAR(20) | Diagnosis SLA | Text | - | User/API |
| `sla_repair_time` | VARCHAR(20) | Repair SLA | Text | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### PartConsumption (Parts Consumed in WO)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `order_id` | UUID | Work order | FK → maintenance_orders | - | System |
| `part_id` | UUID | Part | FK → parts | - | System |
| `quantity` | DECIMAL(10,3) | Quantity | > 0 | units | System |
| `unit_cost` | DECIMAL(12,2) | Unit cost | >= 0 | currency | System |
| `total_cost` | DECIMAL(12,2) | Total cost | >= 0 | currency | System |
| `batch_number` | VARCHAR(50) | Batch/Serial | Text | - | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `MaintenanceType` | enum | PREVENTIVE, CORRECTIVE, PREDICTIVE, IMPROVEMENT |
| `MaintenancePriority` | enum | CRITICAL, HIGH, MEDIUM, LOW |
| `MaintenanceOrderStatus` | enum | SCHEDULED, ASSIGNED, IN_PROGRESS, ON_HOLD, IN_REVIEW, CLOSED, INVOICED |
| `IntervalType` | enum | TIME, MILEAGE, ENGINE_HOURS, EVENT, CONDITION |
| `ChecklistStatus` | enum | PENDING, IN_PROGRESS, COMPLETED, SKIPPED |
| `ChecklistItemStatus` | enum | PENDING, PASS, FAIL, NA |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `MaintenanceScheduled` | {order_id, tenant_id, vehicle_id, type, priority, scheduled_at} | Order created (auto or manual) |
| `MaintenanceStarted` | {order_id, tenant_id, vehicle_id, mechanic_id, odometer, timestamp} | Status → IN_PROGRESS |
| `MaintenanceCompleted` | {order_id, tenant_id, vehicle_id, odometer_end, engine_hours_end, duration, cost, timestamp} | Status → CLOSED |
| `PartConsumed` | {order_id, tenant_id, part_id, quantity, unit_cost, timestamp} | Part added to order |
| `AlertTriggered` | {tenant_id, alert_type, entity_id, severity, message, timestamp} | Threshold breached (due date, mileage, etc.) |
| `WorkshopAssigned` | {order_id, tenant_id, workshop_id, assigned_at} | Workshop assigned to order |
| `ChecklistCompleted` | {checklist_id, tenant_id, order_id, completed_by, timestamp} | Checklist status → COMPLETED |

## Recommended Indexes (PostgreSQL)

```sql
-- MaintenancePlan
CREATE INDEX idx_maintenance_plans_tenant_active ON maintenance_plans (tenant_id, active);
CREATE INDEX idx_maintenance_plans_tenant_type ON maintenance_plans (tenant_id, vehicle_type_id);

-- MaintenanceOrder
CREATE INDEX idx_maintenance_orders_tenant_status ON maintenance_orders (tenant_id, status);
CREATE INDEX idx_maintenance_orders_tenant_vehicle ON maintenance_orders (tenant_id, vehicle_id);
CREATE INDEX idx_maintenance_orders_tenant_workshop ON maintenance_orders (tenant_id, workshop_id);
CREATE INDEX idx_maintenance_orders_tenant_scheduled ON maintenance_orders (tenant_id, scheduled_at) WHERE status IN ('SCHEDULED', 'ASSIGNED');
CREATE INDEX idx_maintenance_orders_tenant_driver ON maintenance_orders (tenant_id, driver_id);

-- Checklist
CREATE INDEX idx_checklists_tenant_order ON checklists (tenant_id, order_id);
CREATE INDEX idx_checklists_tenant_status ON checklists (tenant_id, status);

-- ChecklistItem
CREATE INDEX idx_checklist_items_checklist ON checklist_items (checklist_id, sequence);

-- Workshop
CREATE INDEX idx_workshops_tenant_active ON workshops (tenant_id, active);
CREATE INDEX idx_workshops_tenant_specialty ON workshops (tenant_id) WHERE specialties IS NOT NULL;

-- PartConsumption
CREATE INDEX idx_part_consumption_tenant_order ON part_consumption (tenant_id, order_id);
CREATE INDEX idx_part_consumption_tenant_part ON part_consumption (tenant_id, part_id);

-- Document (vehicle docs)
CREATE INDEX idx_documents_tenant_vehicle ON documents (tenant_id, vehicle_id);
CREATE INDEX idx_documents_tenant_expiry ON documents (tenant_id, expiry_date) WHERE status IN ('VALID', 'EXPIRING');
```

## Business Rules (Invariants)

1. **Order status transitions** follow: SCHEDULED → ASSIGNED → IN_PROGRESS → (ON_HOLD) → IN_REVIEW → CLOSED → INVOICED
2. **Odometer monotonic** - `odometer_end` >= `odometer_start`
3. **Engine hours monotonic** - `engine_hours_end` >= `engine_hours_start`
4. **Required checklist items** must be PASS/NA before order can move to IN_REVIEW
5. **Parts consumption** automatically decrements inventory stock (validated in domain)
6. **Preventive orders** generated daily by cron evaluating plan intervals vs vehicle odometer/hours/time
7. **Workshop assignment** only to active workshops with matching specialties
8. **Plan versioning** - changes create new version, existing orders keep original plan version

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/maintenance/infrastructure/sqlc/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/maintenance/`
- **Zod Schemas:** For API validation → `packages/schemas/src/maintenance/`