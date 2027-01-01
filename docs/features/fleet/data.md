---
title: Fleet — Modelo de Datos
owner: fleet-team
sources:
  - apps/backend-go/internal/fleet/infrastructure/postgres/
  - apps/backend-go/internal/fleet/domain/
  - apps/backend-go/internal/fleet/infrastructure/sqlc/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fleet — Modelo de Datos

## Entidad-Relación (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ VEHICLE : owns
    TENANT ||--o{ DRIVER : employs
    TENANT ||--o{ FLEET : organizes
    TENANT ||--o{ VEHICLE_TYPE : configures
    TENANT ||--o{ DOCUMENT_TYPE : defines
    
    VEHICLE_TYPE ||--o{ VEHICLE : categorizes
    VEHICLE ||--o{ ASSIGNMENT : has
    DRIVER ||--o{ ASSIGNMENT : drives
    VEHICLE ||--o{ DOCUMENT : requires
    DOCUMENT_TYPE ||--o{ DOCUMENT : classifies
    FLEET ||--o{ VEHICLE : groups
    FLEET ||--o{ FLEET : "parent/child"
    
    VEHICLE {
        uuid id PK
        uuid tenant_id FK
        string vin UK "17 chars"
        string license_plate UK
        uuid vehicle_type_id FK
        uuid fleet_id FK
        string brand
        string model
        integer year
        string engine
        string transmission
        decimal tare_weight
        decimal payload_capacity
        string axle_config
        string status "ACTIVE|MAINTENANCE|AVAILABLE|SOLD|RETIRED|RESERVE"
        jsonb specs "custom specs"
        timestamp created_at
        timestamp updated_at
    }
    
    DRIVER {
        uuid id PK
        uuid tenant_id FK
        string first_name
        string last_name
        string license_number UK
        string license_type "A|B|C|C1|D|E"
        timestamp license_expiry
        string license_country
        string phone
        string email
        string emergency_contact_name
        string emergency_contact_phone
        string status "ACTIVE|INACTIVE|SUSPENDED|ON_LEAVE"
        jsonb certifications "array of {type, expiry, issuer}"
        decimal safety_score "0-100"
        decimal fuel_score "0-100"
        decimal maintenance_score "0-100"
        decimal punctuality_score "0-100"
        timestamp created_at
        timestamp updated_at
    }
    
    ASSIGNMENT {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        uuid driver_id FK
        uuid fleet_id FK
        timestamp start_date
        timestamp end_date
        decimal odometer_start
        decimal odometer_end
        string status "ACTIVE|ENDED|TRANSFERRED"
        string assignment_type "FULL_TIME|PART_TIME|SHIFT|TEMPORARY"
        jsonb shift_schedule "if part_time/shift"
        timestamp created_at
        timestamp updated_at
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
        string file_path "S3/MinIO path"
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
    
    FLEET {
        uuid id PK
        uuid tenant_id FK
        uuid parent_fleet_id FK "self-ref"
        string name
        string code
        string description
        string country "CO|CL|MX|AR"
        string region
        string cost_center_code
        uuid manager_id FK "driver/user"
        jsonb policies "maintenance_intervals, preferred_workshops, spending_limits"
        timestamp created_at
        timestamp updated_at
    }
    
    VEHICLE_TYPE {
        uuid id PK
        uuid tenant_id FK
        string code "HEAVY|LIGHT|NPR|STAKE"
        string name
        string description
        integer default_maintenance_km
        integer default_maintenance_days
        integer default_maintenance_hours
        jsonb default_specs "engine, transmission, capacity, axle_configs"
        timestamp created_at
    }
    
    ODOMETER_READING {
        uuid id PK
        uuid tenant_id FK
        uuid vehicle_id FK
        decimal reading
        timestamp reading_at
        string source "MANUAL|TELEMETRY|FUEL|MAINTENANCE"
        uuid source_id FK "fuel_txn_id, maintenance_order_id, etc"
        timestamp created_at
    }
```

## Diccionario de Datos

### Vehicle (Vehículo)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `id` | UUID | Identificador único | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant (multi-tenancy) | UUID válido | - | Middleware |
| `vin` | VARCHAR(17) | Vehicle Identification Number | 17 chars alfanumérico (ISO 3779) | - | User/API |
| `license_plate` | VARCHAR(20) | Placa de matrícula | Formato por país (CO: ABC123, CL: AB1234, MX: ABC1234, AR: AB123CD) | - | User/API |
| `vehicle_type_id` | UUID | Tipo de vehículo | FK → vehicle_types | - | User/API |
| `fleet_id` | UUID | Flota asignada | FK → fleets (nullable) | - | User/API |
| `brand` | VARCHAR(50) | Marca | Texto libre | - | User/API |
| `model` | VARCHAR(50) | Modelo | Texto libre | - | User/API |
| `year` | INTEGER | Año fabricación | 1980 - (current_year + 1) | Año | User/API |
| `engine` | VARCHAR(50) | Motor | Texto libre | - | User/API |
| `transmission` | VARCHAR(20) | Transmisión | MANUAL, AUTOMATIC, AUTOMATED | - | User/API |
| `tare_weight` | DECIMAL(10,2) | Peso en vacío | > 0 | kg | User/API |
| `payload_capacity` | DECIMAL(10,2) | Capacidad carga útil | > 0 | kg | User/API |
| `axle_config` | VARCHAR(20) | Configuración ejes | 4x2, 6x2, 6x4, 8x4, etc. | - | User/API |
| `status` | VARCHAR(20) | Estado operativo | ACTIVE, MAINTENANCE, AVAILABLE, SOLD, RETIRED, RESERVE | - | System/User |
| `specs` | JSONB | Especificaciones custom | Clave-valor libre | - | User/API |
| `created_at` | TIMESTAMPTZ | Creación | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Última actualización | ISO 8601 UTC | - | System |

### Driver (Conductor)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `id` | UUID | Identificador único | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | UUID válido | - | Middleware |
| `first_name` | VARCHAR(100) | Nombre | Texto | - | User/API |
| `last_name` | VARCHAR(100) | Apellido | Texto | - | User/API |
| `license_number` | VARCHAR(50) | Número licencia | Único por tenant | - | User/API |
| `license_type` | VARCHAR(10) | Tipo licencia | A, B, C, C1, D, E (por país) | - | User/API |
| `license_expiry` | TIMESTAMPTZ | Vencimiento licencia | Fecha futura | - | User/API |
| `license_country` | CHAR(2) | País emisión | CO, CL, MX, AR | - | User/API |
| `phone` | VARCHAR(20) | Teléfono | E.164 format | - | User/API |
| `email` | VARCHAR(255) | Email | Email válido | - | User/API |
| `emergency_contact_name` | VARCHAR(100) | Contacto emergencia | Texto | - | User/API |
| `emergency_contact_phone` | VARCHAR(20) | Teléfono emergencia | E.164 | - | User/API |
| `status` | VARCHAR(20) | Estado | ACTIVE, INACTIVE, SUSPENDED, ON_LEAVE | - | User/API |
| `certifications` | JSONB | Certificaciones | Array de {type, expiry, issuer} | - | User/API |
| `safety_score` | DECIMAL(5,2) | Score seguridad | 0-100 | Puntos | System (Telemetry) |
| `fuel_score` | DECIMAL(5,2) | Score combustible | 0-100 | Puntos | System (Fuel) |
| `maintenance_score` | DECIMAL(5,2) | Score mantenimiento | 0-100 | Puntos | System (Maintenance) |
| `punctuality_score` | DECIMAL(5,2) | Score puntualidad | 0-100 | Puntos | System (Operations) |

### Assignment (Asignación Vehículo-Conductor)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `id` | UUID | Identificador único | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | UUID válido | - | Middleware |
| `vehicle_id` | UUID | Vehículo | FK → vehicles | - | User/API |
| `driver_id` | UUID | Conductor | FK → drivers | - | User/API |
| `fleet_id` | UUID | Flota | FK → fleets | - | User/API |
| `start_date` | TIMESTAMPTZ | Inicio asignación | Fecha/hora | - | User/API |
| `end_date` | TIMESTAMPTZ | Fin asignación | Fecha/hora (nullable) | - | User/API |
| `odometer_start` | DECIMAL(12,2) | Odómetro inicio | >= 0 | km | User/API/Telemetry |
| `odometer_end` | DECIMAL(12,2) | Odómetro fin | >= odometer_start | km | User/API/Telemetry |
| `status` | VARCHAR(20) | Estado | ACTIVE, ENDED, TRANSFERRED | - | System/User |
| `assignment_type` | VARCHAR(20) | Tipo | FULL_TIME, PART_TIME, SHIFT, TEMPORARY | - | User/API |
| `shift_schedule` | JSONB | Horario turnos | Si PART_TIME/SHIFT | - | User/API |

### Document (Documento Vehículo)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `id` | UUID | Identificador único | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | UUID válido | - | Middleware |
| `vehicle_id` | UUID | Vehículo | FK → vehicles | - | User/API |
| `document_type_id` | UUID | Tipo documento | FK → document_types | - | User/API |
| `document_number` | VARCHAR(100) | Número documento | Texto | - | User/API |
| `issuing_authority` | VARCHAR(100) | Autoridad emisora | Texto | - | User/API |
| `issue_date` | TIMESTAMPTZ | Fecha emisión | Fecha | - | User/API |
| `expiry_date` | TIMESTAMPTZ | Fecha vencimiento | Fecha futura | - | User/API |
| `status` | VARCHAR(20) | Estado | VALID, EXPIRING, EXPIRED, PENDING | - | System (Job) |
| `file_path` | VARCHAR(500) | Ruta archivo | S3/MinIO path | - | User/API |

### DocumentType (Tipo Documento - Configurable por País)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `code` | VARCHAR(30) | Código único | SOAT, TECNOMECANICA, LICENSE, INSURANCE, PERMIT, REGISTRATION | - | Admin |
| `name` | VARCHAR(100) | Nombre legible | Texto | - | Admin |
| `validity_months` | INTEGER | Validez estándar | Meses | Meses | Admin |
| `required` | BOOLEAN | Obligatorio | true/false | - | Admin |
| `alert_days` | INTEGER[] | Días alerta | [30,15,7,1] | Días | Admin |
| `country` | VARCHAR(10) | País aplicable | CO, CL, MX, AR, ALL | - | Admin |

### Fleet (Flota - Jerárquica)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `id` | UUID | Identificador único | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | UUID válido | - | Middleware |
| `parent_fleet_id` | UUID | Flota padre | FK → fleets (nullable) | - | User/API |
| `name` | VARCHAR(100) | Nombre | Texto | - | User/API |
| `code` | VARCHAR(20) | Código corto | Único por tenant | - | User/API |
| `country` | CHAR(2) | País | CO, CL, MX, AR | - | User/API |
| `region` | VARCHAR(50) | Región | Texto | - | User/API |
| `cost_center_code` | VARCHAR(30) | Centro costo | Código contable | - | User/API |
| `manager_id` | UUID | Gerente | FK → drivers/users | - | User/API |
| `policies` | JSONB | Políticas | {maintenance_intervals, preferred_workshops, spending_limits} | - | User/API |

### VehicleType (Tipo Vehículo)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `code` | VARCHAR(20) | Código | HEAVY, LIGHT, NPR, STAKE | - | Admin |
| `default_maintenance_km` | INTEGER | Mantenimiento km | > 0 | km | Admin |
| `default_maintenance_days` | INTEGER | Mantenimiento días | > 0 | Días | Admin |
| `default_maintenance_hours` | INTEGER | Mantenimiento horas motor | > 0 | Horas | Admin |
| `default_specs` | JSONB | Specs por defecto | {engine, transmission, capacity, axle_configs} | - | Admin |

### OdometerReading (Lectura Odómetro)

| Campo | Tipo | Significado | Valores Válidos | Unidad | Quién Escribe |
|-------|------|-------------|-----------------|--------|---------------|
| `reading` | DECIMAL(12,2) | Lectura | >= última lectura | km | Telemetry/User/API |
| `source` | VARCHAR(20) | Origen | MANUAL, TELEMETRY, FUEL, MAINTENANCE | - | System |
| `source_id` | UUID | Referencia origen | FK variable | - | System |

## Value Objects (Domain)

| Value Object | Composición | Validaciones |
|--------------|-------------|--------------|
| `VIN` | string (17 chars) | ISO 3779, checksum válido, único por tenant |
| `LicensePlate` | string | Formato regex por país (CO: ^[A-Z]{3}\d{3}$, CL: ^[A-Z]{2}\d{4}$, MX: ^[A-Z]{3}\d{4}$, AR: ^[A-Z]{2}\d{3}[A-Z]{2}$) |
| `GPSLocation` | {lat: decimal, lon: decimal} | lat: -90 a 90, lon: -180 a 180, 6 decimales |
| `OdometerReading` | decimal(12,2) | >= 0, monotónico creciente por vehículo |
| `VehicleStatus` | enum | ACTIVE, MAINTENANCE, AVAILABLE, SOLD, RETIRED, RESERVE |

## Eventos de Dominio

| Evento | Payload | Trigger |
|--------|---------|---------|
| `VehicleRegistered` | {vehicle_id, tenant_id, vin, plate, type, fleet_id} | POST /vehicles |
| `VehicleAssigned` | {vehicle_id, driver_id, assignment_id, start_date, odometer} | POST /assignments |
| `VehicleStatusChanged` | {vehicle_id, old_status, new_status, reason} | PATCH /vehicles/{id}/status |
| `OdometerUpdated` | {vehicle_id, reading, source, source_id, timestamp} | Telemetry/Manual/Fuel/Maintenance |
| `VehicleDocumentExpiring` | {vehicle_id, document_type, expiry_date, days_remaining} | Daily job (30/15/7/1 días) |
| `VehicleDocumentExpired` | {vehicle_id, document_type, expiry_date} | Daily job (día vencimiento) |

## Índices Recomendados (PostgreSQL)

```sql
-- Vehicle
CREATE INDEX idx_vehicles_tenant_status ON vehicles (tenant_id, status);
CREATE INDEX idx_vehicles_tenant_fleet ON vehicles (tenant_id, fleet_id);
CREATE INDEX idx_vehicles_tenant_driver ON vehicles (tenant_id, driver_id); -- via assignment
CREATE INDEX idx_vehicles_vin ON vehicles (vin) WHERE tenant_id IS NOT NULL;
CREATE INDEX idx_vehicles_plate ON vehicles (license_plate) WHERE tenant_id IS NOT NULL;

-- Driver
CREATE INDEX idx_drivers_tenant_status ON drivers (tenant_id, status);
CREATE INDEX idx_drivers_tenant_license ON drivers (tenant_id, license_number);
CREATE INDEX idx_drivers_tenant_expiry ON drivers (tenant_id, license_expiry) WHERE status = 'ACTIVE';

-- Assignment
CREATE INDEX idx_assignments_tenant_vehicle ON assignments (tenant_id, vehicle_id);
CREATE INDEX idx_assignments_tenant_driver ON assignments (tenant_id, driver_id);
CREATE INDEX idx_assignments_tenant_active ON assignments (tenant_id, status) WHERE status = 'ACTIVE';
CREATE INDEX idx_assignments_dates ON assignments (start_date, end_date) WHERE tenant_id IS NOT NULL;

-- Document
CREATE INDEX idx_documents_tenant_vehicle ON documents (tenant_id, vehicle_id);
CREATE INDEX idx_documents_tenant_expiry ON documents (tenant_id, expiry_date) WHERE status IN ('VALID', 'EXPIRING');
CREATE INDEX idx_documents_tenant_type ON documents (tenant_id, document_type_id);

-- Fleet (jerárquico)
CREATE INDEX idx_fleets_tenant_parent ON fleets (tenant_id, parent_fleet_id);
CREATE INDEX idx_fleets_tenant_country ON fleets (tenant_id, country);

-- Odometer
CREATE INDEX idx_odometer_tenant_vehicle_time ON odometer_readings (tenant_id, vehicle_id, reading_at DESC);
```

## Reglas de Negocio (Invariantes)

1. **VIN único por tenant** - Constraint UNIQUE (tenant_id, vin)
2. **Placa única por tenant** - Constraint UNIQUE (tenant_id, license_plate)
3. **Odómetro monotónico** - Nueva lectura >= última lectura registrada
4. **Asignación activa única** - Un vehículo solo una asignación ACTIVE a la vez
5. **Conductor activo para asignación** - Solo conductores con status ACTIVE
6. **Licencia vigente para asignación** - license_expiry > now()
7. **Documentos obligatorios** - Por country + vehicle_type (validación en Document Tracker)
8. **Flota jerárquica sin ciclos** - Validación recursive CTE en parent_fleet_id

## Generación de Código

- **Go:** `sqlc` genera models + queries desde SQL → `apps/backend-go/internal/fleet/infrastructure/sqlc/`
- **TypeScript:** Generado desde Protobuf/OpenAPI → `packages/types/src/fleet/`
- **Zod Schemas:** Para validación API → `packages/schemas/src/fleet/`