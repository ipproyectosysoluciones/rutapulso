---
title: Fleet — Máquinas de Estados
owner: fleet-team
sources:
  - apps/backend-go/internal/fleet/domain/
  - apps/backend-go/internal/fleet/application/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fleet — Máquinas de Estados

## Vehicle Status (Estado del Vehículo)

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE : Crear vehículo
    
    AVAILABLE --> ACTIVE : Asignar conductor
    AVAILABLE --> MAINTENANCE : Crear OT preventiva/correctiva
    AVAILABLE --> RESERVE : Reservar para futuro
    AVAILABLE --> SOLD : Vender/Dar de baja
    AVAILABLE --> RETIRED : Retirar (fin vida útil)
    
    ACTIVE --> AVAILABLE : Desasignar conductor
    ACTIVE --> MAINTENANCE : Crear OT (programada o correctiva)
    ACTIVE --> SOLD : Vender (con transferencia)
    ACTIVE --> RETIRED : Retirar
    
    MAINTENANCE --> ACTIVE : OT completada + conductor asignado
    MAINTENANCE --> AVAILABLE : OT completada + sin conductor
    MAINTENANCE --> RETIRED : Daño irreparable / Costo > valor
    
    RESERVE --> ACTIVE : Asignar conductor
    RESERVE --> AVAILABLE : Cancelar reserva
    RESERVE --> MAINTENANCE : Mantenimiento antes de uso
    
    SOLD --> [*] : Transferencia completada
    RETIRED --> [*] : Baja definitiva
    
    note right of ACTIVE
        Vehículo en operación.
        Tiene conductor asignado.
        Odómetro actualizado por telemetría.
    end note
    
    note right of MAINTENANCE
        En taller (interno/externo).
        Sin conductor asignado.
        Odómetro congelado al ingreso.
    end note
    
    note right of AVAILABLE
        Listo para asignar.
        Documentación al día.
        Sin OTs abiertas.
    end note
    
    note right of SOLD
        Transferencia propiedad.
        Documentos transferidos.
        Historial preservado.
    end note
    
    note right of RETIRED
        Fin vida útil.
        Repuestos recuperados.
        Baja documental.
    end note
```

### Transiciones y Código

| Transición | Trigger | Guard | Código (Go) |
|------------|---------|-------|-------------|
| `AVAILABLE → ACTIVE` | Asignar conductor | Conductor ACTIVE, licencia vigente, vehículo sin asignación activa | `vehicle.AssignDriver(driverID, odometer)` |
| `ACTIVE → AVAILABLE` | Desasignar conductor | OTs completadas, odómetro final registrado | `vehicle.UnassignDriver(odometer)` |
| `AVAILABLE/ACTIVE → MAINTENANCE` | Crear OT | OT válida, taller asignado | `vehicle.StartMaintenance(orderID)` |
| `MAINTENANCE → ACTIVE/AVAILABLE` | Cerrar OT | OT completada, checklist firmado, repuestos devueltos | `vehicle.CompleteMaintenance(orderID, odometer)` |
| `AVAILABLE/ACTIVE → RESERVE` | Reservar | Fecha futura, sin conflictos | `vehicle.Reserve(untilDate)` |
| `RESERVE → AVAILABLE` | Cancelar reserva | Antes de fecha inicio | `vehicle.CancelReservation()` |
| `AVAILABLE/ACTIVE/MAINTENANCE → SOLD` | Vender | Comprador válido, docs transferidos | `vehicle.Sell(buyerInfo, odometer)` |
| `AVAILABLE/ACTIVE/MAINTENANCE → RETIRED` | Retirar | Justificación, repuestos recuperados | `vehicle.Retire(reason, odometer)` |

### Validaciones de Transición (Código)

```go
// apps/backend-go/internal/fleet/domain/vehicle.go
func (v *Vehicle) AssignDriver(driverID uuid.UUID, odometer float64) error {
    // Guard: Estado válido
    if v.Status != VehicleStatusAvailable && v.Status != VehicleStatusReserve {
        return errors.NewConflictError("Vehicle must be AVAILABLE or RESERVE to assign driver")
    }
    
    // Guard: Sin asignación activa
    if v.CurrentAssignmentID != nil {
        return errors.NewConflictError("Vehicle already has active assignment")
    }
    
    // Guard: Odómetro válido
    if odometer < v.LastOdometerReading {
        return errors.NewValidationError("Odometer cannot be less than last reading")
    }
    
    // Transition
    v.Status = VehicleStatusActive
    v.CurrentDriverID = &driverID
    v.LastOdometerReading = odometer
    v.UpdatedAt = time.Now()
    
    v.AddEvent(VehicleAssignedEvent{
        VehicleID: v.ID,
        DriverID:  driverID,
        Odometer:  odometer,
        Timestamp: time.Now(),
    })
    
    return nil
}

func (v *Vehicle) UnassignDriver(odometer float64) error {
    if v.Status != VehicleStatusActive {
        return errors.NewConflictError("Only ACTIVE vehicles can be unassigned")
    }
    
    if v.CurrentAssignmentID == nil {
        return errors.NewConflictError("No active assignment to end")
    }
    
    if odometer < v.LastOdometerReading {
        return errors.NewValidationError("Odometer cannot be less than last reading")
    }
    
    v.Status = VehicleStatusAvailable
    v.CurrentDriverID = nil
    v.CurrentAssignmentID = nil
    v.LastOdometerReading = odometer
    v.UpdatedAt = time.Now()
    
    v.AddEvent(AssignmentEndedEvent{
        VehicleID: v.ID,
        DriverID:  *v.PreviousDriverID,
        Odometer:  odometer,
        Timestamp: time.Now(),
    })
    
    return nil
}
```

---

## Driver Status (Estado del Conductor)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Contratar / Registrar
    
    ACTIVE --> ON_LEAVE : Licencia médica / Vacaciones / Permiso
    ACTIVE --> SUSPENDED : Incidente grave / Licencia vencida / Score bajo
    ACTIVE --> INACTIVE : Renuncia / Despido / Fin contrato
    
    ON_LEAVE --> ACTIVE : Regreso (fecha fin licencia)
    ON_LEAVE --> INACTIVE : No regresa / Renuncia durante licencia
    
    SUSPENDED --> ACTIVE : Regularización (licencia renovada, capacitación, apelación)
    SUSPENDED --> INACTIVE : Despido / No regulariza
    
    INACTIVE --> [*] : Baja definitiva
    
    note right of ACTIVE
        Conductor operativo.
        Licencia vigente.
        Scores actualizados.
        Disponible para asignación.
    end note
    
    note right of SUSPENDED
        No puede ser asignado.
        Requiere acción correctiva.
        Alerta a RRHH/Operaciones.
    end note
    
    note right of ON_LEAVE
        Temporalmente fuera.
        Fecha fin conocida.
        No disponible para asignación.
    end note
```

### Transiciones Conductor

| Transición | Trigger | Guard | Código |
|------------|---------|-------|--------|
| `ACTIVE → ON_LEAVE` | Registrar licencia | Tipo licencia válida, fecha fin | `driver.GoOnLeave(leaveType, endDate)` |
| `ON_LEAVE → ACTIVE` | Fin licencia | Fecha fin alcanzada | `driver.ReturnFromLeave()` |
| `ACTIVE → SUSPENDED` | Incidente / Licencia vencida / Score < 40 | Evidencia documentada | `driver.Suspend(reason, evidence)` |
| `SUSPENDED → ACTIVE` | Regularización | Licencia renovada / Capacitación completada / Apelación aceptada | `driver.Reinstate(reason)` |
| `ACTIVE/ON_LEAVE/SUSPENDED → INACTIVE` | Renuncia / Despido | Proceso RRHH completado | `driver.Deactivate(reason)` |

---

## Assignment Status (Estado Asignación)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Asignar conductor
    
    ACTIVE --> ENDED : Desasignar / Fin turno / Fin temporal
    ACTIVE --> TRANSFERRED : Transferir a otro conductor
    
    ENDED --> [*] : Historial preservado
    TRANSFERRED --> ACTIVE : Nueva asignación activa
    
    note right of ACTIVE
        Conductor operando vehículo.
        Odómetro inicial registrado.
        Turno/horario activo.
    end note
    
    note right of TRANSFERRED
        Transferencia en caliente.
        Odómetro intermedio registrado.
        Sin gap de operación.
    end note
```

---

## Document Status (Estado Documento)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Subir documento
    
    PENDING --> VALID : Verificar (admin/OCR)
    PENDING --> EXPIRED : Vencido al subir
    
    VALID --> EXPIRING : 30 días antes vencimiento
    EXPIRING --> EXPIRED : Fecha vencimiento
    
    EXPIRED --> VALID : Renovar (subir nuevo)
    EXPIRED --> PENDING : Subir renovación (pendiente verificación)
    
    VALID --> PENDING : Reemplazar (subir nueva versión)
    
    note right of EXPIRING
        Alertas: 30, 15, 7, 1 días.
        Canales: In-app, Push, WhatsApp, Email.
        Bloqueo vehículo si crítico (SOAT, Tecno).
    end note
    
    note right of EXPIRED
        Vehículo BLOQUEADO si doc crítico.
        Alerta URGENTE a conductor + operaciones.
        Reporte compliance diario.
    end note
```

### Documentos Críticos por País (Bloquean Vehículo)

| País | Documento | Código | Bloquea Vehículo |
|------|-----------|--------|------------------|
| **CO** | SOAT | SOAT | ✅ Sí |
| **CO** | Tecnomecánica | TECNOMECANICA | ✅ Sí |
| **CO** | Licencia Conducción | LICENSE | ✅ Sí (conductor) |
| **CL** | Revisión Técnica | TECHNICAL_REVIEW | ✅ Sí |
| **CL** | Seguro Obligatorio | SOAP | ✅ Sí |
| **MX** | Verificación Vehicular | VERIFICACION | ✅ Sí (CDMX/Edomex) |
| **MX** | Seguro | INSURANCE | ✅ Sí |
| **AR** | VTV (Verificación Técnica) | VTV | ✅ Sí |
| **AR** | Seguro | INSURANCE | ✅ Sí |

---

## Tabla de Código por Transición

| Entidad | Transición | Archivo Go | Función | Tests |
|---------|------------|------------|---------|-------|
| Vehicle | AVAILABLE → ACTIVE | `vehicle.go` | `AssignDriver()` | `TestVehicle_AssignDriver` |
| Vehicle | ACTIVE → AVAILABLE | `vehicle.go` | `UnassignDriver()` | `TestVehicle_UnassignDriver` |
| Vehicle | * → MAINTENANCE | `vehicle.go` | `StartMaintenance()` | `TestVehicle_StartMaintenance` |
| Vehicle | MAINTENANCE → * | `vehicle.go` | `CompleteMaintenance()` | `TestVehicle_CompleteMaintenance` |
| Vehicle | * → SOLD | `vehicle.go` | `Sell()` | `TestVehicle_Sell` |
| Vehicle | * → RETIRED | `vehicle.go` | `Retire()` | `TestVehicle_Retire` |
| Driver | ACTIVE → SUSPENDED | `driver.go` | `Suspend()` | `TestDriver_Suspend` |
| Driver | SUSPENDED → ACTIVE | `driver.go` | `Reinstate()` | `TestDriver_Reinstate` |
| Driver | * → ON_LEAVE | `driver.go` | `GoOnLeave()` | `TestDriver_GoOnLeave` |
| Assignment | ACTIVE → ENDED | `assignment.go` | `End()` | `TestAssignment_End` |
| Assignment | ACTIVE → TRANSFERRED | `assignment.go` | `Transfer()` | `TestAssignment_Transfer` |
| Document | VALID → EXPIRING | `document_tracker.go` | (Job diario) | `TestDocumentTracker_Expiring` |
| Document | EXPIRING → EXPIRED | `document_tracker.go` | (Job diario) | `TestDocumentTracker_Expired` |

## Hallazgos (Transiciones Permitidas vs Código)

| Hallazgo | Descripción | Severidad | Acción |
|----------|-------------|-----------|--------|
| **F-01** | Código permite `SOLD → ACTIVE` (re-activar vendido) | Media | Agregar guard `if v.Status == SOLD { return error }` en todas transiciones |
| **F-02** | `RETIRED` no tiene transición de salida (correcto) pero código no lo valida explícitamente | Baja | Agregar validación en base entity |
| **F-03** | `TRANSFERRED` assignment no actualiza `vehicle.CurrentAssignmentID` atomically | Alta | Usar transacción DB para transferencia |
| **F-04** | Document Tracker job no verifica `country` del vehicle vs `document_type.country` | Media | Agregar filtro por país en job |
| **F-05** | `ON_LEAVE` conductor no bloquea asignaciones nuevas en código (solo UI) | Alta | Agregar guard en `AssignDriver` verificando `driver.Status == ACTIVE` |

## Decisiones Relacionadas

- [ADR-0005](../../adr/0005-cqrs-complex-domains.md): CQRS en Maintenance (estados OT)
- [Fleet Data](data.md) — Value Objects, Eventos
- [Fleet Flows](flows.md) — Flujos completos