---
title: Fleet — Flujos Críticos
owner: fleet-team
sources:
  - apps/backend-go/internal/fleet/application/
  - apps/frontend/src/app/features/fleet/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fleet — Flujos Críticos

## Flujo 1: Registro de Vehículo (Vehicle Registration)

```mermaid
sequenceDiagram
    actor User as Fleet Manager
    participant FE as Frontend (Angular)
    participant API as Fleet API (Go)
    participant DB as PostgreSQL
    participant NATS as NATS JetStream
    participant DocTracker as Document Tracker
    
    User->>FE: Completa formulario vehículo\n(VIN, placa, tipo, specs, docs)
    FE->>API: POST /api/v1/vehicles\n{vin, plate, type_id, fleet_id, specs, documents[]}
    API->>API: Validar VIN único (tenant)\nValidar placa formato país\nValidar tipo existe
    API->>DB: INSERT vehicle (status: AVAILABLE)
    API->>DB: INSERT documents[] (status: PENDING/VALID)
    API->>NATS: Publish VehicleRegisteredEvent
    API-->>FE: 201 Created {vehicle_id}
    FE-->>User: Vehículo creado ✓
    
    par Async Processing
        NATS-->>DocTracker: VehicleRegisteredEvent
        DocTracker->>DocTracker: Programar alertas vencimientos\n(SOAT, Tecno, Licencia, Seguro)\n30/15/7/1 días
    end
```

### Validaciones Críticas

| Validación | Dónde | Error si Falla |
|------------|-------|----------------|
| VIN único por tenant | API (DB unique constraint) | `ERR_DUPLICATE: VIN already registered` |
| Placa formato país | API (Zod regex por país) | `ERR_VALIDATION: Invalid license plate format for CO` |
| VIN checksum ISO 3779 | API (Go validation) | `ERR_VALIDATION: Invalid VIN checksum` |
| Tipo vehículo existe | API (FK check) | `ERR_NOT_FOUND: Vehicle type not found` |
| Flota existe (si provista) | API (FK check) | `ERR_NOT_FOUND: Fleet not found` |

### Casos Edge

| Caso | Manejo |
|------|--------|
| VIN duplicado en request concurrente | DB unique constraint → retry con backoff |
| Placa formato inválido para país | Rechazo inmediato 400 con mensaje específico |
| Documentos obligatorios faltantes | Crear vehicle + docs PENDING → alertas inmediatas |
| Importación masiva CSV con errores | Procesar en lote, reporte errores por fila, commit parcial |

---

## Flujo 2: Asignación Vehículo-Conductor (Assignment)

```mermaid
sequenceDiagram
    actor User as Operations Manager
    participant FE as Frontend
    participant API as Fleet API
    participant DB as PostgreSQL
    participant NATS as NATS
    participant Telemetry as Telemetry Service
    
    User->>FE: Selecciona vehículo (AVAILABLE)\nSelecciona conductor (ACTIVE)\nIngresa odómetro inicial
    FE->>API: POST /api/v1/assignments\n{vehicle_id, driver_id, odometer, start_date}
    API->>API: Validar vehicle.Status == AVAILABLE\nValidar driver.Status == ACTIVE\nValidar driver.license_expiry > now\nValidar odometer >= vehicle.last_reading
    API->>DB: BEGIN TRANSACTION
    API->>DB: INSERT assignment (status: ACTIVE)
    API->>DB: UPDATE vehicle SET status=ACTIVE, driver_id=?, last_odometer=?
    API->>DB: COMMIT
    API->>NATS: Publish VehicleAssignedEvent
    API-->>FE: 201 Created {assignment_id}
    FE-->>User: Asignación creada ✓
    
    par Async
        NATS-->>Telemetry: VehicleAssignedEvent
        Telemetry->>Telemetry: Asociar device_id a vehicle_id\nIniciar tracking odómetro automático
    end
```

### Validaciones Críticas

| Validación | Código |
|------------|--------|
| Vehículo disponible | `vehicle.Status == AVAILABLE` |
| Conductor activo y licencia vigente | `driver.Status == ACTIVE && driver.LicenseExpiry > now()` |
| Sin asignación activa previa | `vehicle.CurrentAssignmentID == nil` |
| Odómetro válido | `odometer >= vehicle.LastOdometerReading` |
| Conductor no tiene otro vehículo activo | `driver.CurrentVehicleID == nil` |

### Rollback en Fallo

```go
// Transacción atómica
tx, err := db.BeginTx(ctx, nil)
if err != nil { return err }
defer tx.Rollback()

// 1. Crear asignación
assignmentID, err := repo.CreateAssignment(tx, assignment)
if err != nil { return err }

// 2. Actualizar vehículo
err = repo.UpdateVehicleStatus(tx, vehicleID, VehicleStatusActive, driverID, odometer)
if err != nil { return err }

// 3. Actualizar conductor (opcional: current_vehicle_id)
err = repo.UpdateDriverCurrentVehicle(tx, driverID, vehicleID)
if err != nil { return err }

return tx.Commit()
```

---

## Flujo 3: Importación Masiva (CSV/Excel Import)

```mermaid
sequenceDiagram
    actor User as Fleet Manager
    participant FE as Frontend
    participant API as Fleet API
    participant Worker as Import Worker (Background)
    participant DB as PostgreSQL
    participant NATS as NATS
    
    User->>FE: Sube archivo CSV/Excel\n(Columnas: VIN, placa, tipo, marca, modelo, año, conductor_opcional)
    FE->>API: POST /api/v1/vehicles/import (multipart)
    API->>API: Validar headers requeridos\nGenerar import_id\nGuardar archivo temporal
    API-->>FE: 202 Accepted {import_id, status: PROCESSING}
    
    FE->>FE: Poll GET /api/v1/imports/{import_id}/status
    
    Worker->>Worker: Leer archivo en chunks (100 filas)
    Worker->>Worker: Validar cada fila (VIN, placa, tipo, formato país)
    Worker->>DB: Batch INSERT (100 filas) con ON CONFLICT
    Worker->>NATS: Publish VehicleRegisteredEvent por cada éxito
    Worker->>DB: Actualizar import_status (completed/partial/failed)
    Worker->>DB: Guardar reporte errores (fila, campo, mensaje)
    
    FE-->>User: Import completado: X éxitos, Y errores\nDescargar reporte errores
```

### Estructura Reporte Errores

```csv
row,field,value,error_code,message
5,vin,ABC123,ERR_INVALID_FORMAT,VIN must be 17 alphanumeric characters
12,license_plate,INVALID,ERR_INVALID_FORMAT,Invalid license plate format for CO
23,vehicle_type_id,INVALID_TYPE,ERR_NOT_FOUND,Vehicle type not found
```

### Validaciones por Fila

| Campo | Validación |
|-------|------------|
| VIN | 17 chars, checksum ISO 3779, único tenant |
| Placa | Regex por país (configurable) |
| Tipo | Existe en vehicle_types (tenant) |
| Conductor (opcional) | Existe, ACTIVE, licencia vigente |
| Flota (opcional) | Existe en fleets (tenant) |

---

## Flujo 4: Tracking Documentos y Vencimientos (Document Tracker)

```mermaid
sequenceDiagram
    participant Job as Daily Cron Job (06:00)
    participant DB as PostgreSQL
    participant NATS as NATS
    participant Comms as Communications Service
    participant FE as Frontend (Dashboard)
    
    Job->>DB: SELECT documents WHERE expiry_date BETWEEN now() AND now() + 30 days
    Job->>DB: GROUP BY vehicle_id, document_type, days_remaining
    
    loop Por cada vehículo con docs por vencer
        Job->>NATS: Publish VehicleDocumentExpiringEvent\n{days_remaining, document_type, expiry_date}
        NATS-->>Comms: VehicleDocumentExpiringEvent
        Comms->>Comms: Enviar alerta multicanal\n(In-app, Push, WhatsApp, Email)\nSegún preferencias tenant
    end
    
    Job->>DB: UPDATE documents SET status=EXPIRING WHERE days_remaining IN (30,15,7,1)
    Job->>DB: UPDATE documents SET status=EXPIRED WHERE expiry_date < now()
    
    par Docs Críticos Vencidos
        Job->>DB: SELECT vehicles WHERE critical_doc EXPIRED
        Job->>NATS: Publish VehicleBlockedEvent {reason: "DOC_EXPIRED"}
        NATS-->>FleetAPI: VehicleBlockedEvent
        FleetAPI->>DB: UPDATE vehicles SET status=MAINTENANCE WHERE critical_doc EXPIRED
    end
    
    FE->>FE: Dashboard "Próximos Vencimientos" actualizado via TanStack Query
```

### Alertas por Días Restantes

| Días | Canales | Prioridad | Template |
|------|---------|-----------|----------|
| 30 | In-app, Email | Baja | "Documento X vence en 30 días" |
| 15 | In-app, Push, WhatsApp | Media | "Recordatorio: Documento X vence en 15 días" |
| 7 | In-app, Push, WhatsApp, Email | Alta | "URGENTE: Documento X vence en 7 días" |
| 1 | In-app, Push, WhatsApp, Email, SMS | Crítica | "CRÍTICO: Documento X vence MAÑANA - Vehículo se bloqueará" |
| 0 (Vencido) | Todos + SMS + Llamada | Crítica | "BLOQUEADO: Vehículo X por documento Y vencido" |

### Bloqueo Automático Vehículo

```go
// Trigger: Documento CRÍTICO (SOAT, Tecno, Licencia) EXPIRED
func (t *DocumentTracker) handleCriticalExpired(ctx context.Context, vehicleID uuid.UUID, docType string) error {
    // 1. Bloquear vehículo
    err := t.vehicleRepo.UpdateStatus(ctx, vehicleID, VehicleStatusMaintenance, "DOC_EXPIRED: " + docType)
    if err != nil { return err }
    
    // 2. Notificar conductor + operaciones + admin
    t.eventPub.Publish(ctx, VehicleBlockedEvent{
        VehicleID:   vehicleID,
        Reason:      "DOC_EXPIRED",
        DocumentType: docType,
        BlockedAt:   time.Now(),
    })
    
    // 3. Crear OT correctiva automática si no existe
    t.maintenanceClient.CreateCorrectiveOrder(ctx, CreateOrderDTO{
        VehicleID: vehicleID,
        Type:      MaintenanceTypeCorrective,
        Priority:  PriorityCritical,
        Description: fmt.Sprintf("Documento crítico vencido: %s", docType),
    })
    
    return nil
}
```

---

## Flujo 5: Actualización Odómetro (Telemetría + Manual)

```mermaid
sequenceDiagram
    participant Device as GPS Device
    participant Ingestion as Telemetry Ingestion
    participant NATS as NATS
    participant Fleet as Fleet Service
    participant DB as PostgreSQL
    participant Maintenance as Maintenance Service
    
    Device->>Ingestion: TCP/UDP/MQTT Reading\n{imei, timestamp, odometer, ...}
    Ingestion->>Ingestion: Validar dispositivo activo\nMapear imei → vehicle_id
    Ingestion->>NATS: Publish TelemetryReadingEvent\n{vehicle_id, odometer, timestamp, source: TELEMETRY}
    NATS-->>Fleet: TelemetryReadingEvent
    Fleet->>Fleet: Validar odómetro >= last_reading
    Fleet->>DB: INSERT odometer_reading (source: TELEMETRY)
    Fleet->>DB: UPDATE vehicle SET last_odometer = reading
    Fleet->>NATS: Publish OdometerUpdatedEvent
    
    par Maintenance Trigger
        NATS-->>Maintenance: OdometerUpdatedEvent
        Maintenance->>Maintenance: Verificar planes preventivos\n(km interval reached?)
        Maintenance->>Maintenance: Generar OT preventiva si corresponde
    end
    
    par Fuel Efficiency
        NATS-->>Fuel: OdometerUpdatedEvent
        Fuel->>Fuel: Recalcular eficiencia\n(km desde último tanqueo / litros)
    end
```

### Validación Odómetro

```go
func (s *OdometerService) RecordReading(ctx context.Context, reading OdometerReading) error {
    // 1. Obtener última lectura
    last, err := s.repo.GetLastReading(ctx, reading.VehicleID)
    if err != nil { return err }
    
    // 2. Validar monotónico
    if reading.Value < last.Value {
        // Permitir pequeño margen (reset odómetro, error sensor)
        if last.Value - reading.Value > 100 { // > 100km regression
            return errors.NewValidationError("Odometer regression detected")
        }
        // Log warning pero aceptar (posible reset)
        log.Warn("Odometer reset detected", "vehicle", reading.VehicleID, "last", last.Value, "new", reading.Value)
    }
    
    // 3. Validar salto irreal (> 5000km en 24h)
    if reading.Value - last.Value > 5000 {
        return errors.NewValidationError("Odometer jump unrealistic")
    }
    
    // 4. Persistir
    return s.repo.CreateReading(ctx, reading)
}
```

---

## Flujo 6: Desasignación / Fin de Turno (Unassignment)

```mermaid
sequenceDiagram
    actor User as Operations Manager
    participant FE as Frontend
    participant API as Fleet API
    participant DB as PostgreSQL
    participant NATS as NATS
    participant Telemetry as Telemetry Service
    
    User->>FE: Selecciona asignación ACTIVE\nIngresa odómetro final\nOpcional: notas
    FE->>API: PATCH /api/v1/assignments/{id}/end\n{odometer, notes}
    API->>API: Validar assignment.Status == ACTIVE\nValidar odometer >= assignment.odometer_start
    API->>DB: BEGIN TRANSACTION
    API->>DB: UPDATE assignment SET status=ENDED, odometer_end=?, ended_at=now()
    API->>DB: UPDATE vehicle SET status=AVAILABLE, driver_id=NULL, last_odometer=?
    API->>DB: UPDATE driver SET current_vehicle_id=NULL
    API->>DB: COMMIT
    API->>NATS: Publish AssignmentEndedEvent
    API-->>FE: 200 OK
    
    par Async
        NATS-->>Telemetry: AssignmentEndedEvent
        Telemetry->>Telemetry: Desasociar device_id de vehicle_id\nPausar tracking odómetro automático
    end
```

---

## Decisiones Relacionadas

- [Fleet States](states.md) — Máquinas de estados completas
- [Fleet Data](data.md) — Esquema BD, Eventos
- [ADR-0003](../../adr/0003-multi-tenancy-schema.md): Multi-tenancy
- [ADR-0004](../../adr/0004-event-sourcing-telemetry.md): Event Sourcing Telemetry
- [Telemetry Flows](../telemetry/flows.md) — Ingesta telemetría detallada
- [Maintenance Flows](../maintenance/flows.md) — Trigger por odómetro