---
title: Tires — Data Model
owner: tires-team
sources:
  - docs/PRD.md
  - apps/frontend/src/app/features/tires/
  (Note: Backend tires module not yet implemented - planned)
verified: 9f56310
status: current
---

# Tires — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ TIRE : owns
    TENANT ||--o{ TIRE_POSITION : owns
    TENANT ||--o{ PRESSURE_READING : owns
    TENANT ||--o{ ROTATION : owns
    TENANT ||--o{ RETREAD : owns
    
    VEHICLE ||--o{ TIRE : equipped_with
    TIRE_POSITION ||--o{ TIRE : assigns
    TIRE ||--o{ PRESSURE_READING : generates
    TIRE ||--o{ ROTATION : participates
    TIRE ||--o{ RETREAD : undergoes
    
    TIRE {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid position_id FK
        string dot_number UK "DOT XXXX XXXX"
        string brand
        string model
        string size "295/80R22.5"
        string ply_rating "16PR"
        string load_index "152/149"
        string speed_rating "L"
        string type "STEER|DRIVE|TRAILER|ALL_POSITION"
        string status "NEW|IN_USE|IN_STOCK|RETREADED_1|RETREADED_2|RETREADED_3|SCRAPPED"
        decimal purchase_cost
        timestamp purchase_date
        uuid supplier_id FK
        decimal tread_depth_initial
        timestamp manufactured_date "from DOT"
        timestamp created_at
        timestamp updated_at
    }
    
    TIRE_POSITION {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        string code "FL|FR|RL|RR|RLO|RRO|T1L|T1R|T2L|T2R|T3L|T3R"
        string axle "FRONT|REAR_1|REAR_2|TRAILER_1|TRAILER_2|TRAILER_3"
        string side "LEFT|RIGHT"
        string position_type "STEER|DRIVE|TRAILER"
        boolean is_twin
        integer sequence
        timestamp created_at
    }
    
    PRESSURE_READING {
        uuid id PK
        uuid tenant_id FK
        uuid tire_id FK
        uuid vehicle_id FK
        timestamp reading_time
        decimal pressure_psi
        decimal pressure_kpa
        decimal temperature_c
        string source "TPMS|MANUAL|CALIBRATED_GAUGE"
        uuid source_device_id FK
        string status "NORMAL|LOW|CRITICAL_LOW|HIGH|OVERHEAT"
        decimal target_pressure_psi
        decimal target_pressure_kpa
        timestamp created_at
    }
    
    ROTATION {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        timestamp rotation_date
        string pattern "X|CROSS|SIDE_TO_SIDE|FRONT_TO_BACK|CUSTOM"
        jsonb before_positions "tire_id: position_code"
        jsonb after_positions "tire_id: position_code"
        decimal odometer
        uuid performed_by FK
        string notes
        timestamp created_at
    }
    
    RETREAD {
        uuid id PK
        uuid tenant_id FK
        uuid tire_id FK
        timestamp retread_date
        integer retread_number "1|2|3"
        decimal cost
        uuid retreader_id FK
        decimal tread_depth_before
        decimal tread_depth_after
        uuid warranty_id FK
        string status "COMPLETED|FAILED|WARRANTY_CLAIM"
        timestamp created_at
    }
    
    TREAD_DEPTH_READING {
        uuid id PK
        uuid tenant_id FK
        uuid tire_id FK
        timestamp reading_time
        decimal depth_mm
        decimal depth_32nds
        string measurement_method "GAUGE|LASER|VISUAL"
        string location "CENTER|INNER|OUTER|AVERAGE"
        uuid measured_by FK
        timestamp created_at
    }
    
    TIRE_COST_ANALYSIS {
        uuid id PK
        uuid tenant_id FK
        uuid tire_id FK
        date period_start
        date period_end
        decimal total_cost "purchase + retreads + repairs"
        decimal total_km
        decimal cost_per_km
        decimal avg_km_per_retread
        integer retreads_in_period
        timestamp created_at
    }
    
    TIRE_BRAND_RANKING {
        uuid id PK
        uuid tenant_id FK
        string brand
        string model
        integer sample_size
        decimal avg_km_per_tire
        decimal avg_cost_per_km
        decimal avg_retreads
        decimal failure_rate
        timestamp calculated_at
    }
```

## Data Dictionary

### Tire (Neumático)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Assigned vehicle | FK → vehicles (nullable) | - | User/API |
| `position_id` | UUID | Current position | FK → tire_positions (nullable) | - | User/API |
| `dot_number` | VARCHAR(20) | DOT number | Format: DOT XXXX XXXX (unique) | - | User/API |
| `brand` | VARCHAR(50) | Brand | Michelin, Bridgestone, Goodyear, Continental, Pirelli, etc. | - | User/API |
| `model` | VARCHAR(50) | Model | Text | - | User/API |
| `size` | VARCHAR(30) | Size | 295/80R22.5, 11R22.5, 315/80R22.5, etc. | - | User/API |
| `ply_rating` | VARCHAR(10) | Ply rating | 14PR, 16PR, 18PR, 20PR | - | User/API |
| `load_index` | VARCHAR(10) | Load index | 152/149, 154/151, etc. | - | User/API |
| `speed_rating` | VARCHAR(5) | Speed rating | L, M, N, K, J | - | User/API |
| `type` | VARCHAR(20) | Tire type | STEER, DRIVE, TRAILER, ALL_POSITION | - | User/API |
| `status` | VARCHAR(20) | Status | NEW, IN_USE, IN_STOCK, RETREADED_1, RETREADED_2, RETREADED_3, SCRAPPED | - | User/System |
| `purchase_cost` | DECIMAL(12,2) | Purchase cost | >= 0 | currency | User/API |
| `purchase_date` | TIMESTAMPTZ | Purchase date | ISO 8601 UTC | - | User/API |
| `supplier_id` | UUID | Supplier | FK → suppliers | - | User/API |
| `tread_depth_initial` | DECIMAL(5,2) | Initial tread depth | >= 0 | mm | User/API |
| `manufactured_date` | TIMESTAMPTZ | Manufacture date | From DOT (week/year) | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### TirePosition (Posición)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | User/API |
| `code` | VARCHAR(10) | Position code | FL, FR, RL, RR, RLO, RRO, T1L, T1R, T2L, T2R, T3L, T3R | - | User/API |
| `axle` | VARCHAR(20) | Axle | FRONT, REAR_1, REAR_2, TRAILER_1, TRAILER_2, TRAILER_3 | - | User/API |
| `side` | VARCHAR(10) | Side | LEFT, RIGHT | - | User/API |
| `position_type` | VARCHAR(20) | Type | STEER, DRIVE, TRAILER | - | User/API |
| `is_twin` | BOOLEAN | Is twin | true/false | - | User/API |
| `sequence` | INTEGER | Sequence | 1-N | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### PressureReading (Lectura de Presión)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `tire_id` | UUID | Tire | FK → tires | - | System |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | System |
| `reading_time` | TIMESTAMPTZ | Reading time | ISO 8601 UTC | - | Device/User |
| `pressure_psi` | DECIMAL(6,2) | Pressure PSI | 0-200 | PSI | Device/User |
| `pressure_kpa` | DECIMAL(8,2) | Pressure kPa | 0-1400 | kPa | System |
| `temperature_c` | DECIMAL(5,2) | Temperature °C | -40 to 100 | °C | Device/User |
| `source` | VARCHAR(20) | Source | TPMS, MANUAL, CALIBRATED_GAUGE | - | Device/User |
| `source_device_id` | UUID | Source device | FK → devices (nullable) | - | Device/User |
| `status` | VARCHAR(20) | Status | NORMAL, LOW, CRITICAL_LOW, HIGH, OVERHEAT | System |
| `target_pressure_psi` | DECIMAL(6,2) | Target PSI | > 0 | PSI | System |
| `target_pressure_kpa` | DECIMAL(8,2) | Target kPa | > 0 | kPa | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### Rotation (Rotación)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | User/API |
| `rotation_date` | TIMESTAMPTZ | Rotation date | ISO 8601 UTC | - | User/API |
| `pattern` | VARCHAR(30) | Pattern | X, CROSS, SIDE_TO_SIDE, FRONT_TO_BACK, CUSTOM | - | User/API |
| `before_positions` | JSONB | Before positions | {tire_id: position_code} | - | User/API |
| `after_positions` | JSONB | After positions | {tire_id: position_code} | - | User/API |
| `odometer` | DECIMAL(12,2) | Odometer at rotation | >= 0 | km | User/API |
| `performed_by` | UUID | Performed by | FK → users | - | User/API |
| `notes` | TEXT | Notes | Text | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### Retread (Recauchutado)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `tire_id` | UUID | Tire | FK → tires | - | System |
| `retread_date` | TIMESTAMPTZ | Retread date | ISO 8601 UTC | - | User/API |
| `retread_number` | INTEGER | Retread # | 1, 2, 3 | - | System |
| `cost` | DECIMAL(12,2) | Cost | >= 0 | currency | User/API |
| `retreader_id` | UUID | Retreader | FK → suppliers | - | User/API |
| `tread_depth_before` | DECIMAL(5,2) | Tread before | >= 0 | mm | User/API |
| `tread_depth_after` | DECIMAL(5,2) | Tread after | >= 0 | mm | User/API |
| `warranty_id` | UUID | Warranty | FK → warranties (nullable) | - | User/API |
| `status` | VARCHAR(20) | Status | COMPLETED, FAILED, WARRANTY_CLAIM | - | User/System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### TreadDepthReading (Lectura de Profundidad)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `tire_id` | UUID | Tire | FK → tires | - | System |
| `reading_time` | TIMESTAMPTZ | Reading time | ISO 8601 UTC | - | User/API |
| `depth_mm` | DECIMAL(5,2) | Depth mm | >= 0 | mm | User/API |
| `depth_32nds` | DECIMAL(4,2) | Depth 32nds | >= 0 | 32nds | System |
| `measurement_method` | VARCHAR(20) | Method | GAUGE, LASER, VISUAL | - | User/API |
| `location` | VARCHAR(20) | Location | CENTER, INNER, OUTER, AVERAGE | - | User/API |
| `measured_by` | UUID | Measured by | FK → users | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### TireCostAnalysis (Análisis de Costo)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `tire_id` | UUID | Tire | FK → tires | - | System |
| `period_start` | DATE | Period start | Date | - | System |
| `period_end` | DATE | Period end | Date | - | System |
| `total_cost` | DECIMAL(12,2) | Total cost | purchase + retreads + repairs | currency | System |
| `total_km` | DECIMAL(12,2) | Total km | >= 0 | km | System |
| `cost_per_km` | DECIMAL(10,6) | Cost/km | total_cost / total_km | currency/km | System |
| `avg_km_per_retread` | DECIMAL(10,2) | Avg km/retread | >= 0 | km | System |
| `retreads_in_period` | INTEGER | Retreads in period | >= 0 | count | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### TireBrandRanking (Ranking de Marcas)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `brand` | VARCHAR(50) | Brand | Text | - | System |
| `model` | VARCHAR(50) | Model | Text | - | System |
| `sample_size` | INTEGER | Sample size | >= 10 | count | System |
| `avg_km_per_tire` | DECIMAL(10,2) | Avg km/tire | >= 0 | km | System |
| `avg_cost_per_km` | DECIMAL(10,6) | Avg cost/km | >= 0 | currency/km | System |
| `avg_retreads` | DECIMAL(5,2) | Avg retreads | >= 0 | count | System |
| `failure_rate` | DECIMAL(5,4) | Failure rate | 0-1 | ratio | System |
| `calculated_at` | TIMESTAMPTZ | Calculated at | ISO 8601 UTC | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `DOTNumber` | string | Format: DOT XXXX XXXX (week/year + plant) |
| `TireSize` | string | Format: XXX/XXRXX (e.g., 295/80R22.5) |
| `PlyRating` | string | 14PR, 16PR, 18PR, 20PR |
| `LoadIndex` | string | Single or dual (152/149) |
| `SpeedRating` | char | L, M, N, K, J |
| `TireType` | enum | STEER, DRIVE, TRAILER, ALL_POSITION |
| `TireStatus` | enum | NEW, IN_USE, IN_STOCK, RETREADED_1, RETREADED_2, RETREADED_3, SCRAPPED |
| `RotationPattern` | enum | X, CROSS, SIDE_TO_SIDE, FRONT_TO_BACK, CUSTOM |
| `PressureReading` | {psi, kpa, temp_c} | psi: 0-200, kpa: 0-1400, temp: -40-100 |
| `TreadDepth` | {mm, 32nds} | mm >= 0, 32nds >= 0 |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `PressureChecked` | {tire_id, vehicle_id, pressure_psi, temperature_c, status, source, timestamp} | TPMS/Manual reading recorded |
| `PressureLow` | {tire_id, vehicle_id, pressure_psi, target_psi, deviation_pct, timestamp} | Pressure < 90% target |
| `PressureCritical` | {tire_id, vehicle_id, pressure_psi, target_psi, deviation_pct, timestamp} | Pressure < 80% target |
| `PressureHigh` | {tire_id, vehicle_id, pressure_psi, target_psi, timestamp} | Pressure > 110% target |
| `RotationDue` | {vehicle_id, odometer, last_rotation_km, interval_km, timestamp} | KM since last rotation >= interval |
| `RotationCompleted` | {vehicle_id, pattern, before_positions, after_positions, odometer, timestamp} | Rotation completed |
| `TreadDepthLow` | {tire_id, vehicle_id, depth_mm, legal_limit_mm, timestamp} | Depth < 3mm (recommend) or < 1.6mm (legal) |
| `RotationCompleted` | {tire_id, vehicle_id, retread_number, cost, retreader, timestamp} | Retread completed |
| `TireScrapped` | {tire_id, vehicle_id, reason, total_km, timestamp} | Tire status → SCRAPPED |
| `TireCostCalculated` | {tire_id, vehicle_id, cost_per_km, period, timestamp} | Periodic cost calculation |

## Recommended Indexes (PostgreSQL)

```sql
-- Tire
CREATE INDEX idx_tires_tenant_vehicle ON tires (tenant_id, vehicle_id);
CREATE INDEX idx_tires_tenant_status ON tires (tenant_id, status);
CREATE INDEX idx_tires_tenant_position ON tires (tenant_id, position_id);
CREATE INDEX idx_tires_tenant_dot ON tires (tenant_id, dot_number);
CREATE INDEX idx_tires_tenant_brand_model ON tires (tenant_id, brand, model);

-- TirePosition
CREATE INDEX idx_tire_positions_tenant_vehicle ON tire_positions (tenant_id, vehicle_id);
CREATE INDEX idx_tire_positions_vehicle_type ON tire_positions (vehicle_id, position_type);

-- PressureReading
CREATE INDEX idx_pressure_readings_tenant_tire_time ON pressure_readings (tenant_id, tire_id, reading_time DESC);
CREATE INDEX idx_pressure_readings_tenant_vehicle_time ON pressure_readings (tenant_id, vehicle_id, reading_time DESC);
CREATE INDEX idx_pressure_readings_tenant_status ON pressure_readings (tenant_id, status);

-- Rotation
CREATE INDEX idx_rotations_tenant_vehicle_date ON rotations (tenant_id, vehicle_id, rotation_date DESC);

-- Retread
CREATE INDEX idx_retreads_tenant_tire_date ON retreads (tenant_id, tire_id, retread_date DESC);

-- TreadDepthReading
CREATE INDEX idx_tread_depth_tenant_tire_time ON tread_depth_readings (tenant_id, tire_id, reading_time DESC);

-- TPMS Target Pressure (per position/vehicle type)
CREATE TABLE tpms_targets (
    tenant_id UUID NOT NULL,
    vehicle_type VARCHAR(20) NOT NULL,
    position_type VARCHAR(20) NOT NULL,
    load_condition VARCHAR(20) NOT NULL, -- EMPTY, LOADED
    target_psi DECIMAL(6,2) NOT NULL,
    target_kpa DECIMAL(8,2) NOT NULL,
    min_psi DECIMAL(6,2) NOT NULL,
    max_psi DECIMAL(6,2) NOT NULL,
    PRIMARY KEY (tenant_id, vehicle_type, position_type, load_condition)
);
```

## Business Rules (Invariants)

1. **DOT Number**: Unique per tenant, format validation (week/year + plant code)
2. **Pressure Targets**: Configurable per vehicle_type, position_type, load_condition (EMPTY/LOADED)
3. **Pressure Alerts**:
   - LOW: pressure < 90% target
   - CRITICAL_LOW: pressure < 80% target
   - HIGH: pressure > 110% target
   - OVERHEAT: temperature > 80°C
4. **Twin Tire Differential**: Difference between twins > 5 PSI → alert
5. **Rotation Interval**: Default 20,000 km, configurable per tire_type/vehicle_type
6. **Rotation Patterns**:
   - X: Standard cross
   - CROSS: Modified cross
   - SIDE_TO_SIDE: Same axle swap
   - FRONT_TO_BACK: Front to rear
   - CUSTOM: User-defined
7. **Tread Depth Limits**:
   - Legal minimum: 1.6mm (2/32")
   - Recommended replacement: 3mm (4/32")
   - New tire: 16-22mm depending on model
8. **Retread Limits**: Max 3 retreads, then SCRAPPED
9. **Cost Calculation**: cost_per_km = (purchase + retreads + repairs) / total_km
10. **Tire Assignment**: Tire.type must match position.position_type (STEER tire on STEER position)

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/tires/infrastructure/sqlc/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/tires/`
- **Zod Schemas:** For API validation → `packages/schemas/src/tires/`