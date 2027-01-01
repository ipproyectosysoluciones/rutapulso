---
title: Fuel — Data Model
owner: fuel-team
sources:
  - docs/PRD.md
  - apps/frontend/src/app/features/fuel/
  (Note: Backend fuel module not yet implemented - planned)
verified: 9f56310
status: current
---

# Fuel — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ FUEL_TRANSACTION : owns
    TENANT ||--o{ FUEL_CARD : owns
    TENANT ||--o{ FUEL_STATION : owns
    TENANT ||--o{ FUEL_PROVIDER : owns
    TENANT ||--o{ FUEL_TANK_READING : owns
    
    VEHICLE ||--o{ FUEL_TRANSACTION : refuels
    DRIVER ||--o{ FUEL_TRANSACTION : performs
    FUEL_CARD ||--o{ FUEL_TRANSACTION : pays_with
    FUEL_STATION ||--o{ FUEL_TRANSACTION : sells_at
    FUEL_PROVIDER ||--o{ FUEL_CARD : issues
    
    FUEL_TRANSACTION {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid driver_id FK
        uuid fuel_card_id FK
        uuid fuel_station_id FK
        timestamp transaction_time
        string fuel_type "DIESEL|GASOLINE|CNG|ELECTRIC|HYDROGEN"
        decimal volume
        decimal unit_price
        decimal total_amount
        decimal odometer
        string payment_method "CARD|VOUCHER|CASH|APP|PROVIDER_API"
        string source "MANUAL|CARD_API|TANK_SENSOR|PROVIDER_FILE"
        string status "COMPLETED|PENDING|RECONCILED|DISPUTED|CANCELLED"
        jsonb metadata "receipt_photo, gps_position, tank_level_before, tank_level_after"
        timestamp created_at
        timestamp updated_at
    }
    
    FUEL_CARD {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid driver_id FK
        string masked_number "**** **** **** 1234"
        string provider "TERPEL|PRIMAX|SHELL|EXXON|YPF|RAIZEN|COPEC|CUSTOM"
        decimal daily_limit
        decimal monthly_limit
        string pin_hash
        string status "ACTIVE|BLOCKED|EXPIRED|LOST|STOLEN"
        timestamp expiry_date
        jsonb restrictions "fuel_types, stations, time_windows"
        timestamp created_at
        timestamp updated_at
    }
    
    FUEL_STATION {
        uuid id PK
        uuid tenant_id FK
        string code
        string name
        string brand "TERPEL|PRIMAX|SHELL|EXXON|YPF|RAIZEN|COPEC|OTHER"
        geometry position "POINT(lon lat)"
        string address
        string city
        string country "CO|CL|MX|AR"
        string phone
        jsonb fuel_types "DIESEL|GASOLINE|CNG|ELECTRIC"
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    FUEL_PROVIDER {
        uuid id PK
        uuid tenant_id FK
        string name "TERPEL|PRIMAX|SHELL|EXXON|YPF|RAIZEN|COPEC|CUSTOM"
        string api_type "REST|SFTP|EMAIL_PARSER|MANUAL"
        jsonb api_config "endpoint, auth, mapping"
        string webhook_secret
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    FUEL_TANK_READING {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        timestamp reading_time
        decimal level_percent
        decimal level_liters
        string source "SENSOR|MANUAL|CALCULATED"
        timestamp created_at
    }
    
    FUEL_VOUCHER {
        uuid id PK
        uuid tenant_id FK
        string code UK
        decimal value
        timestamp expiry_date
        string status "ACTIVE|USED|EXPIRED|CANCELLED"
        uuid used_by_vehicle FK
        timestamp used_at
        timestamp created_at
    }
    
    FUEL_RECONCILIATION {
        uuid id PK
        uuid tenant_id FK
        uuid provider_id FK
        date period_start
        date period_end
        decimal provider_total
        decimal internal_total
        decimal variance
        string status "MATCHED|VARIANCE|INVESTIGATING|RESOLVED"
        jsonb discrepancies "transaction_id, amount, reason"
        timestamp created_at
        timestamp resolved_at
    }
```

## Data Dictionary

### FuelTransaction (Tanqueo)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | User/API |
| `driver_id` | UUID | Driver | FK → drivers | - | User/API |
| `fuel_card_id` | UUID | Fuel card | FK → fuel_cards (nullable) | - | User/API |
| `fuel_station_id` | UUID | Station | FK → fuel_stations (nullable) | - | User/API |
| `transaction_time` | TIMESTAMPTZ | Date/time | ISO 8601 UTC | - | User/API |
| `fuel_type` | VARCHAR(20) | Fuel type | DIESEL, GASOLINE, CNG, ELECTRIC, HYDROGEN | - | User/API |
| `volume` | DECIMAL(10,3) | Volume | > 0 | liters/gal | User/API |
| `unit_price` | DECIMAL(12,4) | Unit price | > 0 | currency/unit | User/API |
| `total_amount` | DECIMAL(12,2) | Total | volume × unit_price | currency | System |
| `odometer` | DECIMAL(12,2) | Odometer reading | >= 0 | km | User/API |
| `payment_method` | VARCHAR(20) | Payment method | CARD, VOUCHER, CASH, APP, PROVIDER_API | - | User/API |
| `source` | VARCHAR(20) | Data source | MANUAL, CARD_API, TANK_SENSOR, PROVIDER_FILE | - | System |
| `status` | VARCHAR(20) | Status | COMPLETED, PENDING, RECONCILED, DISPUTED, CANCELLED | - | System/User |
| `metadata` | JSONB | Extra data | {receipt_photo, gps, tank_before, tank_after} | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### FuelCard (Tarjeta Combustible)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Assigned vehicle | FK → vehicles (nullable) | - | User/API |
| `driver_id` | UUID | Assigned driver | FK → drivers (nullable) | - | User/API |
| `masked_number` | VARCHAR(20) | Masked number | **** **** **** 1234 | - | User/API |
| `provider` | VARCHAR(30) | Provider | TERPEL, PRIMAX, SHELL, EXXON, YPF, RAIZEN, COPEC, CUSTOM | - | User/API |
| `daily_limit` | DECIMAL(12,2) | Daily limit | >= 0 | currency | User/API |
| `monthly_limit` | DECIMAL(12,2) | Monthly limit | >= 0 | currency | User/API |
| `pin_hash` | VARCHAR(100) | PIN hash | bcrypt/argon2 | - | System |
| `status` | VARCHAR(20) | Status | ACTIVE, BLOCKED, EXPIRED, LOST, STOLEN | - | User/API |
| `expiry_date` | TIMESTAMPTZ | Expiry | Future date | - | User/API |
| `restrictions` | JSONB | Restrictions | {fuel_types[], stations[], time_windows[]} | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### FuelStation (Estación)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(30) | Internal code | Unique per tenant | - | User/API |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `brand` | VARCHAR(30) | Brand | TERPEL, PRIMAX, SHELL, EXXON, YPF, RAIZEN, COPEC, OTHER | - | User/API |
| `position` | GEOGRAPHY(POINT) | GPS position | POINT(lon lat) | - | User/API |
| `address` | VARCHAR(200) | Address | Text | - | User/API |
| `city` | VARCHAR(50) | City | Text | - | User/API |
| `country` | CHAR(2) | Country | CO, CL, MX, AR | - | User/API |
| `phone` | VARCHAR(30) | Phone | Text | - | User/API |
| `fuel_types` | JSONB | Available fuels | ["DIESEL", "GASOLINE", "CNG"] | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### FuelProvider (Proveedor)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(50) | Provider name | TERPEL, PRIMAX, SHELL, EXXON, YPF, RAIZEN, COPEC, CUSTOM | - | User/API |
| `api_type` | VARCHAR(20) | Integration type | REST, SFTP, EMAIL_PARSER, MANUAL | - | User/API |
| `api_config` | JSONB | Config | {endpoint, auth, mapping, schedule} | - | User/API |
| `webhook_secret` | VARCHAR(100) | Webhook secret | HMAC secret | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### FuelTankReading (Sensor Tanque)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | System/Device |
| `reading_time` | TIMESTAMPTZ | Reading time | ISO 8601 UTC | - | Device |
| `level_percent` | DECIMAL(5,2) | Level % | 0-100 | % | Device |
| `level_liters` | DECIMAL(10,2) | Level liters | >= 0 | liters | Device |
| `source` | VARCHAR(20) | Source | SENSOR, MANUAL, CALCULATED | - | Device |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### FuelVoucher (Vale Combustible)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(30) | Voucher code | Unique | - | User/API |
| `value` | DECIMAL(12,2) | Value | > 0 | currency | User/API |
| `expiry_date` | TIMESTAMPTZ | Expiry | Future date | - | User/API |
| `status` | VARCHAR(20) | Status | ACTIVE, USED, EXPIRED, CANCELLED | - | System/User |
| `used_by_vehicle` | UUID | Vehicle used | FK → vehicles (nullable) | - | User/API |
| `used_at` | TIMESTAMPTZ | Usage time | ISO 8601 UTC | - | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### FuelReconciliation (Conciliación)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `provider_id` | UUID | Provider | FK → fuel_providers | - | System |
| `period_start` | DATE | Period start | Date | - | System |
| `period_end` | DATE | Period end | Date | - | System |
| `provider_total` | DECIMAL(12,2) | Provider total | >= 0 | currency | System |
| `internal_total` | DECIMAL(12,2) | Internal total | >= 0 | currency | System |
| `variance` | DECIMAL(12,2) | Variance | provider - internal | currency | System |
| `status` | VARCHAR(20) | Status | MATCHED, VARIANCE, INVESTIGATING, RESOLVED | - | System |
| `discrepancies` | JSONB | Discrepancies | [{txn_id, amount, reason}] | - | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `resolved_at` | TIMESTAMPTZ | Resolved | ISO 8601 UTC | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `FuelType` | enum | DIESEL, GASOLINE, CNG, ELECTRIC, HYDROGEN |
| `PaymentMethod` | enum | CARD, VOUCHER, CASH, APP, PROVIDER_API |
| `TransactionSource` | enum | MANUAL, CARD_API, TANK_SENSOR, PROVIDER_FILE |
| `TransactionStatus` | enum | COMPLETED, PENDING, RECONCILED, DISPUTED, CANCELLED |
| `CardStatus` | enum | ACTIVE, BLOCKED, EXPIRED, LOST, STOLEN |
| `Volume` | decimal(10,3) | > 0, max tank capacity |
| `PricePerUnit` | decimal(12,4) | > 0, within market range |
| `OdometerReading` | decimal(12,2) | >= last reading, monotonic |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `FuelPurchased` | {transaction_id, tenant_id, vehicle_id, driver_id, volume, amount, fuel_type, timestamp} | Transaction COMPLETED |
| `TankLevelLow` | {vehicle_id, tenant_id, level_percent, threshold, timestamp} | Tank sensor < threshold |
| `ConsumptionAnomaly` | {vehicle_id, tenant_id, anomaly_type, expected, actual, timestamp} | Efficiency check fails |
| `FuelCardBlocked` | {card_id, tenant_id, reason, timestamp} | Card blocked (lost/stolen/fraud) |
| `FuelCardLimitExceeded` | {card_id, tenant_id, limit_type, amount, timestamp} | Daily/monthly limit exceeded |
| `FuelReconciliationCompleted` | {reconciliation_id, tenant_id, provider_id, variance, status, timestamp} | Reconciliation job completes |
| `FuelTheftSuspected` | {vehicle_id, tenant_id, fuel_drop_percent, timestamp} | Tank level drop > 10% in 5min |

## Recommended Indexes (PostgreSQL)

```sql
-- FuelTransaction
CREATE INDEX idx_fuel_transactions_tenant_vehicle_time ON fuel_transactions (tenant_id, vehicle_id, transaction_time DESC);
CREATE INDEX idx_fuel_transactions_tenant_driver_time ON fuel_transactions (tenant_id, driver_id, transaction_time DESC);
CREATE INDEX idx_fuel_transactions_tenant_card_time ON fuel_transactions (tenant_id, fuel_card_id, transaction_time DESC);
CREATE INDEX idx_fuel_transactions_tenant_station_time ON fuel_transactions (tenant_id, fuel_station_id, transaction_time DESC);
CREATE INDEX idx_fuel_transactions_tenant_status ON fuel_transactions (tenant_id, status);
CREATE INDEX idx_fuel_transactions_tenant_source ON fuel_transactions (tenant_id, source);
CREATE INDEX idx_fuel_transactions_odometer ON fuel_transactions (odometer) WHERE tenant_id IS NOT NULL;

-- FuelCard
CREATE INDEX idx_fuel_cards_tenant_vehicle ON fuel_cards (tenant_id, vehicle_id);
CREATE INDEX idx_fuel_cards_tenant_driver ON fuel_cards (tenant_id, driver_id);
CREATE INDEX idx_fuel_cards_tenant_status ON fuel_cards (tenant_id, status);
CREATE INDEX idx_fuel_cards_provider ON fuel_cards (provider) WHERE tenant_id IS NOT NULL;
CREATE INDEX idx_fuel_cards_expiry ON fuel_cards (expiry_date) WHERE status = 'ACTIVE';

-- FuelStation
CREATE INDEX idx_fuel_stations_tenant_country ON fuel_stations (tenant_id, country);
CREATE INDEX idx_fuel_stations_tenant_brand ON fuel_stations (tenant_id, brand);
CREATE INDEX idx_fuel_stations_position ON fuel_stations USING GIST (position);

-- FuelProvider
CREATE INDEX idx_fuel_providers_tenant_active ON fuel_providers (tenant_id, active);

-- FuelTankReading
CREATE INDEX idx_fuel_tank_readings_tenant_vehicle_time ON fuel_tank_readings (tenant_id, vehicle_id, reading_time DESC);

-- FuelReconciliation
CREATE INDEX idx_fuel_reconciliation_tenant_provider_period ON fuel_reconciliation (tenant_id, provider_id, period_start, period_end);
CREATE INDEX idx_fuel_reconciliation_tenant_status ON fuel_reconciliation (tenant_id, status);
```

## Business Rules (Invariants)

1. **Volume validation**: `volume <= vehicle.tank_capacity * 1.1` (allow 10% margin)
2. **Price validation**: `unit_price` within configured market range per country/fuel_type
3. **Odometer monotonic**: `odometer >= last_odometer_reading` for vehicle
4. **Duplicate detection**: Same vehicle + station + time window (±5min) + volume (±5%)
5. **Tank sensor validation**: `tank_level_after - tank_level_before ≈ volume * 0.95` (allow 5% vapor loss)
6. **Card limits**: Daily/monthly spending enforced at transaction time
7. **Fuel card PIN**: Required for MANUAL/APP transactions, not for PROVIDER_API
8. **Reconciliation tolerance**: Variance <= 2% of provider_total acceptable
8. **Voucher single use**: Code unique, status → USED after first redemption

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/fuel/infrastructure/sqlc/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/fuel/`
- **Zod Schemas:** For API validation → `packages/schemas/src/fuel/`