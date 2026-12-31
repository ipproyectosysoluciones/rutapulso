---
title: Telemetry — Data Model
owner: telemetry-team
sources:
  - apps/backend-go/internal/telemetry/infrastructure/postgres/
  - apps/backend-go/internal/telemetry/domain/
  - apps/backend-go/internal/telemetry/infrastructure/queries/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Telemetry — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ DEVICE : owns
    TENANT ||--o{ GEOFENCE : owns
    TENANT ||--o{ TRIP : owns
    TENANT ||--o{ ALERT : owns
    TENANT ||--o{ DTC_CODE : owns
    
    DEVICE ||--o{ READING : generates
    DEVICE ||--o{ TRIP : records
    VEHICLE ||--o{ DEVICE : equipped_with
    GEOFENCE ||--o{ ALERT : triggers
    DEVICE ||--o{ ALERT : generates
    
    DEVICE {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        string imei UK
        string iccid
        string model
        string firmware_version
        string protocol "TCP|UDP|MQTT|HTTP"
        integer report_interval_moving
        integer report_interval_stopped
        string status "ACTIVE|INACTIVE|MAINTENANCE|UNREGISTERED"
        timestamp last_communication
        timestamp installed_at
        timestamp created_at
        timestamp updated_at
    }
    
    READING {
        uuid id PK
        uuid tenant_id FK
        uuid device_id FK
        uuid vehicle_id FK
        timestamp timestamp
        geometry position "POINT(lon lat)"
        decimal speed
        integer heading
        decimal odometer
        decimal engine_hours
        decimal fuel_level
        integer rpm
        decimal coolant_temp
        decimal battery_voltage
        jsonb tpms "pressure/temp per tire position"
        jsonb dtc_codes "active DTCs"
        jsonb payload_weight "per axle/total"
        timestamp created_at
    }
    
    GEOFENCE {
        uuid id PK
        uuid tenant_id FK
        string name
        string type "POLYGON|CIRCLE|ROUTE"
        geometry geometry "PostGIS geometry"
        string alert_on "ENTRY|EXIT|BOTH|TIME_INSIDE|TIME_OUTSIDE|OFF_ROUTE"
        integer max_time_inside_minutes
        boolean active
        jsonb metadata "color, description, tags"
        timestamp created_at
        timestamp updated_at
    }
    
    TRIP {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid device_id FK
        uuid driver_id FK
        timestamp start_time
        timestamp end_time
        geometry start_position
        geometry end_position
        decimal distance_km
        decimal avg_speed
        decimal max_speed
        decimal fuel_consumed
        decimal idle_time_minutes
        integer harsh_events_count
        string status "IN_PROGRESS|COMPLETED|CANCELLED"
        jsonb metrics "score, events, waypoints"
        timestamp created_at
    }
    
    ALERT {
        uuid id PK
        uuid tenant_id FK
        uuid device_id FK
        uuid vehicle_id FK
        uuid geofence_id FK
        string type "GEOFENCE|DRIVING_EVENT|ANOMALY|DTC|FUEL|TPMS|BATTERY|TEMPERATURE"
        string severity "INFO|WARNING|CRITICAL"
        string title
        string description
        jsonb metadata "threshold, actual_value, position, speed"
        string status "ACTIVE|ACKNOWLEDGED|RESOLVED|DISMISSED"
        timestamp triggered_at
        timestamp acknowledged_at
        uuid acknowledged_by FK
        timestamp resolved_at
        uuid resolved_by FK
        timestamp created_at
    }
    
    DTC_CODE {
        uuid id PK
        uuid tenant_id FK
        string code "J1939|OBDII"
        string spn
        string fmi
        string description
        string severity "INFO|WARNING|CRITICAL"
        string system "ENGINE|TRANSMISSION|BRAKES|AFTER_TREATMENT|ELECTRICAL"
        boolean active
        timestamp created_at
    }
    
    DEVICE_CONFIG {
        uuid id PK
        uuid tenant_id FK
        uuid device_id FK
        integer report_interval_moving
        integer report_interval_stopped
        jsonb event_thresholds "speed, acceleration, rpm, temp"
        jsonb tpms_config "target_pressures_per_position"
        boolean otap_enabled
        timestamp created_at
        timestamp updated_at
    }
```

## TimescaleDB Hypertable: readings

```sql
-- Hypertable for telemetry readings
CREATE TABLE readings (
    time        TIMESTAMPTZ       NOT NULL,
    tenant_id   UUID              NOT NULL,
    device_id   UUID              NOT NULL,
    vehicle_id  UUID              NOT NULL,
    position    GEOGRAPHY(POINT)  NOT NULL,
    speed       DOUBLE PRECISION,
    heading     INTEGER,
    odometer    DOUBLE PRECISION,
    engine_hours DOUBLE PRECISION,
    fuel_level  DOUBLE PRECISION,
    rpm         INTEGER,
    coolant_temp DOUBLE PRECISION,
    battery_voltage DOUBLE PRECISION,
    tpms        JSONB,
    dtc_codes   JSONB,
    payload_weight JSONB
);

-- Convert to hypertable
SELECT create_hypertable('readings', 'time', 
    chunk_time_interval => INTERVAL '1 day',
    if_not_exists => TRUE
);

-- Compression
ALTER TABLE readings SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'tenant_id, device_id, vehicle_id'
);

-- Compression policy: compress chunks older than 7 days
SELECT add_compression_policy('readings', INTERVAL '7 days');

-- Continuous aggregates for common queries
CREATE MATERIALIZED VIEW readings_1min
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 minute', time) AS bucket,
    tenant_id,
    device_id,
    vehicle_id,
    AVG(speed) AS avg_speed,
    MAX(speed) AS max_speed,
    LAST(odometer, time) AS last_odometer,
    AVG(fuel_level) AS avg_fuel,
    COUNT(*) AS reading_count
FROM readings
GROUP BY bucket, tenant_id, device_id, vehicle_id
WITH NO DATA;

-- Refresh policy
SELECT add_continuous_aggregate_policy('readings_1min',
    start_offset => INTERVAL '2 minutes',
    end_offset => INTERVAL '1 minute',
    schedule_interval => INTERVAL '1 minute');
```

## Data Dictionary

### Device (GPS/CanBus Device)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Assigned vehicle | FK → vehicles (nullable) | - | User/API |
| `imei` | VARCHAR(20) | IMEI | 15 digits, unique | - | User/API |
| `iccid` | VARCHAR(20) | SIM ICCID | 19-20 digits | - | User/API |
| `model` | VARCHAR(50) | Device model | Text | - | User/API |
| `firmware_version` | VARCHAR(30) | Firmware | Semver | - | User/API |
| `protocol` | VARCHAR(10) | Communication protocol | TCP, UDP, MQTT, HTTP | - | User/API |
| `report_interval_moving` | INTEGER | Report interval moving | 5-300 | seconds | User/API |
| `report_interval_stopped` | INTEGER | Report interval stopped | 60-3600 | seconds | User/API |
| `status` | VARCHAR(20) | Device status | ACTIVE, INACTIVE, MAINTENANCE, UNREGISTERED | - | System/User |
| `last_communication` | TIMESTAMPTZ | Last heartbeat | ISO 8601 UTC | - | System |
| `installed_at` | TIMESTAMPTZ | Installation date | ISO 8601 UTC | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### Reading (Telemetry Reading - TimescaleDB Hypertable)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `time` | TIMESTAMPTZ | Reading timestamp | ISO 8601 UTC | - | Device |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `device_id` | UUID | Device | FK → devices | - | Device |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | Device |
| `position` | GEOGRAPHY(POINT) | GPS position | POINT(lon lat) | - | Device |
| `speed` | DOUBLE PRECISION | Speed | >= 0 | km/h | Device |
| `heading` | INTEGER | Heading | 0-359 | degrees | Device |
| `odometer` | DOUBLE PRECISION | Odometer reading | >= 0 | km | Device |
| `engine_hours` | DOUBLE PRECISION | Engine hours | >= 0 | hours | Device |
| `fuel_level` | DOUBLE PRECISION | Fuel level | 0-100 | % | Device |
| `rpm` | INTEGER | Engine RPM | >= 0 | rpm | Device |
| `coolant_temp` | DOUBLE PRECISION | Coolant temperature | -40 to 150 | °C | Device |
| `battery_voltage` | DOUBLE PRECISION | Battery voltage | 0-30 | V | Device |
| `tpms` | JSONB | Tire pressure data | Array of {position, pressure, temp} | - | Device |
| `dtc_codes` | JSONB | Active DTCs | Array of {code, spn, fmi, count} | - | Device |
| `payload_weight` | JSONB | Weight data | {per_axle: [], total: 0} | kg | Device |
| `created_at` | TIMESTAMPTZ | Ingestion timestamp | ISO 8601 UTC | - | System |

### Geofence

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `type` | VARCHAR(20) | Geometry type | POLYGON, CIRCLE, ROUTE | - | User/API |
| `geometry` | GEOMETRY | PostGIS geometry | Valid WKT/WKB | - | User/API |
| `alert_on` | VARCHAR(30) | Trigger condition | ENTRY, EXIT, BOTH, TIME_INSIDE, TIME_OUTSIDE, OFF_ROUTE | - | User/API |
| `max_time_inside_minutes` | INTEGER | Max time inside | > 0 | minutes | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `metadata` | JSONB | Extra data | {color, description, tags} | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### Trip

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | System |
| `device_id` | UUID | Device | FK → devices | - | System |
| `driver_id` | UUID | Driver | FK → drivers (nullable) | - | System |
| `start_time` | TIMESTAMPTZ | Trip start | ISO 8601 UTC | - | System |
| `end_time` | TIMESTAMPTZ | Trip end | ISO 8601 UTC | - | System |
| `start_position` | GEOGRAPHY(POINT) | Start position | POINT(lon lat) | - | System |
| `end_position` | GEOGRAPHY(POINT) | End position | POINT(lon lat) | - | System |
| `distance_km` | DOUBLE PRECISION | Distance | >= 0 | km | System |
| `avg_speed` | DOUBLE PRECISION | Average speed | >= 0 | km/h | System |
| `max_speed` | DOUBLE PRECISION | Maximum speed | >= 0 | km/h | System |
| `fuel_consumed` | DOUBLE PRECISION | Fuel consumed | >= 0 | liters/gal | System |
| `idle_time_minutes` | INTEGER | Idle time | >= 0 | minutes | System |
| `harsh_events_count` | INTEGER | Harsh events | >= 0 | count | System |
| `status` | VARCHAR(20) | Trip status | IN_PROGRESS, COMPLETED, CANCELLED | - | System |
| `metrics` | JSONB | Trip metrics | {score, events[], waypoints[]} | - | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### Alert

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `device_id` | UUID | Device | FK → devices | - | System |
| `vehicle_id` | UUID | Vehicle | FK → vehicles | - | System |
| `geofence_id` | UUID | Geofence | FK → geofences (nullable) | - | System |
| `type` | VARCHAR(30) | Alert type | GEOFENCE, DRIVING_EVENT, ANOMALY, DTC, FUEL, TPMS, BATTERY, TEMPERATURE | - | System |
| `severity` | VARCHAR(10) | Severity | INFO, WARNING, CRITICAL | - | System |
| `title` | VARCHAR(200) | Title | Text | - | System |
| `description` | TEXT | Description | Text | - | System |
| `metadata` | JSONB | Extra data | {threshold, actual_value, position, speed} | - | System |
| `status` | VARCHAR(20) | Status | ACTIVE, ACKNOWLEDGED, RESOLVED, DISMISSED | - | System/User |
| `triggered_at` | TIMESTAMPTZ | Trigger time | ISO 8601 UTC | - | System |
| `acknowledged_at` | TIMESTAMPTZ | Ack time | ISO 8601 UTC | - | User |
| `acknowledged_by` | UUID | Acknowledged by | FK → users | - | User |
| `resolved_at` | TIMESTAMPTZ | Resolved time | ISO 8601 UTC | - | User |
| `resolved_by` | UUID | Resolved by | FK → users | - | User |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

### DTC Code (Diagnostic Trouble Code)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(20) | Standard | J1939, OBDII | - | User/API |
| `spn` | VARCHAR(10) | Suspect Parameter Number | Text | - | User/API |
| `fmi` | VARCHAR(10) | Failure Mode Identifier | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `severity` | VARCHAR(10) | Severity | INFO, WARNING, CRITICAL | - | User/API |
| `system` | VARCHAR(30) | System | ENGINE, TRANSMISSION, BRAKES, AFTER_TREATMENT, ELECTRICAL | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `Coordinates` | {lat: decimal, lon: decimal} | lat: -90 to 90, lon: -180 to 180, 6 decimals |
| `Speed` | decimal | >= 0, max 250 km/h |
| `FuelLevel` | decimal | 0-100 |
| `EngineRPM` | integer | 0-8000 |
| `CoolantTemp` | decimal | -40 to 150 °C |
| `BatteryVoltage` | decimal | 0-30 V |
| `TPMSReading` | {position, pressure, temperature} | pressure: 0-200 PSI, temp: -40 to 100 °C |
| `DTCCode` | {spn, fmi, code} | J1939: SPN+FMI, OBDII: P/U/B/C + 4 digits |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `ReadingReceived` | {device_id, tenant_id, reading} | Valid reading ingested |
| `GeofenceBreached` | {device_id, geofence_id, event_type, position, timestamp} | Geofence entry/exit/time |
| `AnomalyDetected` | {device_id, anomaly_type, severity, details, timestamp} | Rule engine match |
| `DrivingEvent` | {device_id, event_type, severity, position, speed, timestamp} | Harsh brake/accel/corner/speed/idle |
| `DTCActivated` | {device_id, dtc_code, count, timestamp} | New DTC detected |
| `DTCCleared` | {device_id, dtc_code, timestamp} | DTC no longer active |
| `TripStarted` | {trip_id, vehicle_id, start_position, timestamp} | Ignition on + movement |
| `TripEnded` | {trip_id, distance, duration, metrics, timestamp} | Ignition off + stopped |
| `FuelTheftSuspected` | {device_id, fuel_drop_percent, timestamp} | Fuel drop > threshold |
| `TPMSAlert` | {device_id, position, pressure, target, timestamp} | Pressure out of range |

## Recommended Indexes (PostgreSQL/TimescaleDB)

```sql
-- Device
CREATE INDEX idx_devices_tenant_vehicle ON devices (tenant_id, vehicle_id);
CREATE INDEX idx_devices_tenant_status ON devices (tenant_id, status);
CREATE INDEX idx_devices_imei ON devices (imei) WHERE tenant_id IS NOT NULL;

-- Reading (TimescaleDB - automatic chunk indexes on time)
-- Additional indexes
CREATE INDEX idx_readings_tenant_device_time ON readings (tenant_id, device_id, time DESC);
CREATE INDEX idx_readings_tenant_vehicle_time ON readings (tenant_id, vehicle_id, time DESC);

-- Geofence
CREATE INDEX idx_geofences_tenant_active ON geofences (tenant_id, active);
CREATE INDEX idx_geofences_geometry ON geofences USING GIST (geometry);

-- Trip
CREATE INDEX idx_trips_tenant_vehicle_time ON trips (tenant_id, vehicle_id, start_time DESC);
CREATE INDEX idx_trips_tenant_driver_time ON trips (tenant_id, driver_id, start_time DESC);
CREATE INDEX idx_trips_tenant_status ON trips (tenant_id, status);

-- Alert
CREATE INDEX idx_alerts_tenant_status ON alerts (tenant_id, status);
CREATE INDEX idx_alerts_tenant_vehicle_time ON alerts (tenant_id, vehicle_id, triggered_at DESC);
CREATE INDEX idx_alerts_tenant_type ON alerts (tenant_id, type);
CREATE INDEX idx_alerts_tenant_severity ON alerts (tenant_id, severity);

-- DTC
CREATE INDEX idx_dtc_codes_tenant_active ON dtc_codes (tenant_id, active);
CREATE INDEX idx_dtc_codes_code ON dtc_codes (code) WHERE tenant_id IS NOT NULL;
```

## Business Rules (Invariants)

1. **Reading frequency**: Moving (10-30s), Stopped (5-15min), Event (immediate)
2. **Position precision**: 6 decimal places (~0.11m)
3. **Odometer monotonic**: New reading >= last reading (allow small reset margin)
4. **Fuel level bounds**: 0-100%
4. **Speed bounds**: 0-250 km/h (allow GPS noise margin)
5. **Engine RPM bounds**: 0-8000 rpm
6. **Coolant temp bounds**: -40 to 150°C
7. **Battery voltage bounds**: 0-30V (12V/24V systems)
8. **TPMS per position**: Pressure 0-200 PSI, Temp -40 to 100°C
9. **DTC format**: J1939 (SPN+FMI) or OBDII (P/U/B/C + 4 digits)
10. **Trip detection**: Movement > 500m or ignition cycle

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/telemetry/infrastructure/timescaledb/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/telemetry/`
- **Zod Schemas:** For API validation → `packages/schemas/src/telemetry/`