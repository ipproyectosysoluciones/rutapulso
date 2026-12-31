---
title: 0005 — CQRS en Dominios Complejos (Mantenimiento, Finanzas)
owner: platform-team
sources:
  - apps/backend-go/internal/maintenance/
  - apps/backend-go/internal/finance/
  - apps/backend-go/internal/shared/
verified: 9f56310
status: accepted
---

# 0005. CQRS en Dominios Complejos (Mantenimiento, Finanzas)

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, Domain Experts (Maintenance, Finance)
- **Affects:** apps/backend-go/internal/maintenance, apps/backend-go/internal/finance

## Context

Los dominios de **Mantenimiento** y **Finanzas** tienen características que dificultan un modelo CRUD único:

### Mantenimiento
- **Escrituras complejas:** Crear OT → Asignar taller → Agregar tareas → Consumir repuestos → Firmar checklist → Cerrar → Facturar
- **Estados ricos:** Programada → Asignada → En Progreso → En Espera (repuestos) → Revisión → Cerrada → Facturada
- **Reglas de negocio:** Validaciones cruzadas (stock repuestos, disponibilidad taller, certificación técnico, presupuesto)
- **Lecturas variadas:** Kanban (filtros múltiples), Calendario (vista temporal), Dashboard KPIs, Reportes históricos, Exportaciones
- **Eventos:** MaintenanceScheduled, MaintenanceStarted, PartConsumed, AlertTriggered, OrderCompleted

### Finanzas
- **Escrituras transaccionales:** Asientos contables (double-entry), Conciliación bancaria, Facturación, Pagos, Retenciones
- **Consistencia fuerte:** Balances deben cuadrar, partida doble obligatoria
- **Lecturas analíticas:** Balance general, Estado de resultados, Flujo de caja, Presupuesto vs Real, Aging AR/AP, Reportes fiscales
- **Multi-moneda:** Conversión tasas diarias, ganancias/pérdidas cambio
- **Compliance:** Libro mayor, Libro diario, Balances, Reportes DIAN/SII/SAT/AFIP

## Decision

**We will implement CQRS (Command Query Responsibility Segregation) for Maintenance and Finance domains**, separating the Write Model (Commands) from Read Models (Queries/Projections).

### Arquitectura CQRS

```mermaid
flowchart TB
    subgraph Write["Write Model (Commands)"]
        CMD[Command Handler\n(Validation + Business Rules)]
        AGG[Aggregate Root\n(State + Invariants)]
        EVT[Domain Events\n(Append to Event Store)]
    end
    
    subgraph Projection["Projections (Async)"]
        PROJ1[Kanban Projection\n→ PostgreSQL View / Materialized View]
        PROJ2[Calendar Projection\n→ PostgreSQL View]
        PROJ3[Dashboard KPIs\n→ Redis / Materialized View]
        PROJ4[Reporting Projection\n→ Analytics Schema / Columnar]
        PROJ5[Audit Projection\n→ Immutable Log]
    end
    
    subgraph Read["Read Models (Queries)"]
        QRY1[Kanban Query\n(Filters: status, assignee, date, priority)]
        QRY2[Calendar Query\n(Range: week, month, quarter)]
        QRY3[Dashboard Query\n(Aggregations: count, avg, sum, trends)]
        QRY4[Report Query\n(Complex joins, window functions)]
        QRY5[Export Query\n(CSV, PDF, Excel streaming)]
    end
    
    CMD --> AGG
    AGG --> EVT
    EVT -.->|NATS JetStream| PROJ1
    EVT -.->|NATS JetStream| PROJ2
    EVT -.->|NATS JetStream| PROJ3
    EVT -.->|NATS JetStream| PROJ4
    EVT -.->|NATS JetStream| PROJ5
    
    PROJ1 --> QRY1
    PROJ2 --> QRY2
    PROJ3 --> QRY3
    PROJ4 --> QRY4
    PROJ5 --> QRY5
```

### Implementación: Maintenance Domain

#### Write Model (Commands)

```go
// apps/backend-go/internal/maintenance/application/commands.go
package application

type CreateMaintenanceOrderCommand struct {
    TenantID       string
    VehicleID      string
    PlanID         *string        // Optional: desde plan preventivo
    Type           MaintenanceType // PREVENTIVE, CORRECTIVE, PREDICTIVE, IMPROVEMENT
    Priority       Priority
    Description    string
    ReportedBy     string         // Driver/User ID
    Odometer       float64
    EngineHours    *float64
    ScheduledAt    *time.Time
    WorkshopID     *string
    Tasks          []CreateTaskCommand
    Parts          []CreatePartConsumptionCommand
}

type CreateMaintenanceOrderHandler struct {
    repo           MaintenanceOrderRepository
    vehicleRepo    VehicleRepository
    workshopRepo   WorkshopRepository
    partsRepo      PartsRepository
    eventPublisher EventPublisher
    validator      *Validator
}

func (h *CreateMaintenanceOrderHandler) Handle(ctx context.Context, cmd CreateMaintenanceOrderCommand) (*MaintenanceOrder, error) {
    // 1. Validar comando
    if err := h.validator.Validate(cmd); err != nil {
        return nil, err
    }
    
    // 2. Verificar invariantes de negocio
    vehicle, err := h.vehicleRepo.GetByID(ctx, cmd.VehicleID)
    if err != nil {
        return nil, errors.NewNotFoundError("Vehicle")
    }
    
    if vehicle.Status != VehicleStatusActive && vehicle.Status != VehicleStatusMaintenance {
        return nil, errors.NewConflictError("Vehicle not available for maintenance")
    }
    
    // 3. Verificar stock de repuestos (si aplica)
    for _, part := range cmd.Parts {
        available, err := h.partsRepo.GetAvailableStock(ctx, part.PartID, cmd.TenantID)
        if err != nil || available < part.Quantity {
            return nil, errors.NewConflictError(fmt.Sprintf("Insufficient stock for part %s", part.PartID))
        }
    }
    
    // 4. Crear Aggregate Root
    order := MaintenanceOrder{
        ID:             uuid.New(),
        TenantID:       cmd.TenantID,
        VehicleID:      cmd.VehicleID,
        PlanID:         cmd.PlanID,
        Type:           cmd.Type,
        Priority:       cmd.Priority,
        Status:         MaintenanceOrderStatusScheduled,
        Description:    cmd.Description,
        ReportedBy:     cmd.ReportedBy,
        OdometerStart:  cmd.Odometer,
        EngineHoursStart: cmd.EngineHours,
        ScheduledAt:    cmd.ScheduledAt,
        WorkshopID:     cmd.WorkshopID,
        CreatedAt:      time.Now().UTC(),
    }
    
    // 5. Agregar tareas y repuestos (domain logic en aggregate)
    for _, task := range cmd.Tasks {
        order.AddTask(task)
    }
    for _, part := range cmd.Parts {
        order.ConsumePart(part)
    }
    
    // 6. Persistir (event store + projection trigger)
    if err := h.repo.Save(ctx, order); err != nil {
        return nil, err
    }
    
    // 7. Publicar eventos de dominio
    for _, event := range order.Events() {
        h.eventPublisher.Publish(ctx, event)
    }
    
    order.ClearEvents()
    return &order, nil
}
```

#### Aggregate Root (State + Invariants)

```go
// apps/backend-go/internal/maintenance/domain/maintenance_order.go
type MaintenanceOrder struct {
    ID              uuid.UUID
    TenantID        string
    VehicleID       string
    PlanID          *uuid.UUID
    Type            MaintenanceType
    Priority        Priority
    Status          MaintenanceOrderStatus
    Description     string
    ReportedBy      string
    AssignedTo      *string
    WorkshopID      *uuid.UUID
    OdometerStart   float64
    OdometerEnd     *float64
    EngineHoursStart *float64
    EngineHoursEnd   *float64
    ScheduledAt     *time.Time
    StartedAt       *time.Time
    CompletedAt     *time.Time
    Tasks           []MaintenanceTask
    PartsConsumed   []PartConsumption
    Events          []DomainEvent `sql:"-"`
    Version         int           // Optimistic locking
    CreatedAt       time.Time
    UpdatedAt       time.Time
}

func (o *MaintenanceOrder) Start(mechanicID string, odometer float64) error {
    // Invariante: Solo desde estado Programada o Asignada
    if o.Status != MaintenanceOrderStatusScheduled && o.Status != MaintenanceOrderStatusAssigned {
        return errors.NewConflictError("Order cannot be started from current status")
    }
    
    // Invariante: Odómetro no puede decrecer
    if odometer < o.OdometerStart {
        return errors.NewValidationError("Odometer cannot be less than start odometer")
    }
    
    o.Status = MaintenanceOrderStatusInProgress
    o.AssignedTo = &mechanicID
    o.OdometerEnd = &odometer
    now := time.Now().UTC()
    o.StartedAt = &now
    o.Version++
    
    o.AddEvent(MaintenanceStartedEvent{
        OrderID:     o.ID,
        TenantID:    o.TenantID,
        VehicleID:   o.VehicleID,
        MechanicID:  mechanicID,
        Odometer:    odometer,
        Timestamp:   now,
    })
    
    return nil
}

func (o *MaintenanceOrder) Complete(odometer float64, engineHours *float64, notes string) error {
    if o.Status != MaintenanceOrderStatusInProgress && o.Status != MaintenanceOrderStatusInReview {
        return errors.NewConflictError("Order cannot be completed from current status")
    }
    
    // Validar todas las tareas obligatorias completadas
    for _, task := range o.Tasks {
        if task.Required && task.Status != TaskStatusCompleted {
            return errors.NewConflictError(fmt.Sprintf("Required task %s not completed", task.Name))
        }
    }
    
    o.Status = MaintenanceOrderStatusCompleted
    o.OdometerEnd = &odometer
    o.EngineHoursEnd = engineHours
    now := time.Now().UTC()
    o.CompletedAt = &now
    o.Version++
    
    o.AddEvent(MaintenanceCompletedEvent{
        OrderID:       o.ID,
        TenantID:      o.TenantID,
        VehicleID:     o.VehicleID,
        OdometerEnd:   odometer,
        EngineHoursEnd: engineHours,
        Duration:      now.Sub(*o.StartedAt),
        Cost:          o.CalculateTotalCost(),
        Timestamp:     now,
    })
    
    return nil
}
```

#### Projections (Read Models)

```go
// apps/backend-go/internal/maintenance/infrastructure/projections/kanban_projection.go
type KanbanProjection struct {
    db *sql.DB
}

func (p *KanbanProjection) HandleMaintenanceOrderCreated(ctx context.Context, event MaintenanceOrderCreatedEvent) error {
    // Insert into materialized view for Kanban
    query := `
        INSERT INTO maintenance_kanban_view (
            order_id, tenant_id, vehicle_id, vehicle_plate, 
            type, priority, status, workshop_name, 
            scheduled_at, created_at, assignee_name
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `
    _, err := p.db.ExecContext(ctx, query,
        event.OrderID, event.TenantID, event.VehicleID, event.VehiclePlate,
        event.Type, event.Priority, event.Status, event.WorkshopName,
        event.ScheduledAt, event.CreatedAt, event.AssigneeName,
    )
    return err
}

func (p *KanbanProjection) HandleMaintenanceOrderStatusChanged(ctx context.Context, event MaintenanceOrderStatusChangedEvent) error {
    query := `
        UPDATE maintenance_kanban_view 
        SET status = $1, assignee_name = $2, updated_at = $3
        WHERE order_id = $4 AND tenant_id = $5
    `
    _, err := p.db.ExecContext(ctx, query,
        event.NewStatus, event.AssigneeName, event.Timestamp,
        event.OrderID, event.TenantID,
    )
    return err
}
```

#### Query Handlers (Optimized for Read)

```go
// apps/backend-go/internal/maintenance/application/queries.go
type GetKanbanQuery struct {
    TenantID     string
    Status       []MaintenanceOrderStatus
    AssigneeID   *string
    WorkshopID   *string
    Priority     []Priority
    DateFrom     *time.Time
    DateTo       *time.Time
    Limit        int
    Offset       int
    SortBy       string
    SortOrder    string
}

type KanbanItem struct {
    OrderID       uuid.UUID
    VehiclePlate  string
    Type          MaintenanceType
    Priority      Priority
    Status        MaintenanceOrderStatus
    WorkshopName  string
    ScheduledAt   *time.Time
    AssigneeName  string
    DaysOverdue   int
}

func (h *KanbanQueryHandler) Handle(ctx context.Context, q GetKanbanQuery) ([]KanbanItem, int, error) {
    // Query optimizada desde materialized view
    baseQuery := `
        SELECT order_id, vehicle_plate, type, priority, status, 
               workshop_name, scheduled_at, assignee_name,
               CASE WHEN scheduled_at < NOW() AND status != 'COMPLETED' 
                    THEN EXTRACT(DAY FROM NOW() - scheduled_at)::int 
                    ELSE 0 END as days_overdue
        FROM maintenance_kanban_view
        WHERE tenant_id = $1
    `
    
    args := []interface{}{q.TenantID}
    argIdx := 2
    
    if len(q.Status) > 0 {
        baseQuery += fmt.Sprintf(" AND status = ANY($%d)", argIdx)
        args = append(args, q.Status)
        argIdx++
    }
    // ... más filtros
    
    // Count total
    countQuery := "SELECT COUNT(*) FROM (" + baseQuery + ") t"
    var total int
    err := h.db.QueryRowContext(ctx, countQuery, args...).Scan(&total)
    
    // Paginación + Orden
    baseQuery += fmt.Sprintf(" ORDER BY %s %s LIMIT $%d OFFSET $%d", 
        sanitizeOrderBy(q.SortBy), q.SortOrder, argIdx, argIdx+1)
    args = append(args, q.Limit, q.Offset)
    
    rows, err := h.db.QueryContext(ctx, baseQuery, args...)
    // ... scan results
    
    return items, total, nil
}
```

### Finanzas: CQRS para Contabilidad

```go
// Write Model: Journal Entry (Double-Entry Bookkeeping)
type CreateJournalEntryCommand struct {
    TenantID      string
    Date          time.Time
    Reference     string
    Description   string
    Lines         []JournalLineCommand // Debit/Credit, AccountID, Amount, Currency
    SourceModule  string               // MAINTENANCE, FUEL, CRM, etc.
    SourceID      string
}

type JournalEntryAggregate struct {
    ID          uuid.UUID
    TenantID    string
    Date        time.Time
    Reference   string
    Description string
    Lines       []JournalLine
    Status      JournalStatus // DRAFT, POSTED, REVERSED
    Version     int
    Events      []DomainEvent
}

func (j *JournalEntryAggregate) Post() error {
    if j.Status != JournalStatusDraft {
        return errors.NewConflictError("Only draft entries can be posted")
    }
    
    // Invariante: Double-entry balance (Sum Debits = Sum Credits per currency)
    balances := make(map[string]decimal.Decimal)
    for _, line := range j.Lines {
        if line.Type == Debit {
            balances[line.Currency] = balances[line.Currency].Add(line.Amount)
        } else {
            balances[line.Currency] = balances[line.Currency].Sub(line.Amount)
        }
    }
    
    for currency, balance := range balances {
        if !balance.IsZero() {
            return errors.NewValidationError(fmt.Sprintf("Journal entry not balanced for currency %s: %s", currency, balance))
        }
    }
    
    j.Status = JournalStatusPosted
    j.Version++
    j.AddEvent(JournalEntryPostedEvent{EntryID: j.ID, TenantID: j.TenantID, Date: j.Date})
    return nil
}

// Read Models: Optimized for Reporting
// - Trial Balance View (Account, Debit, Credit, Balance per period)
// - P&L View (Revenue/Expense accounts, hierarchical)
// - Balance Sheet View (Asset/Liability/Equity, hierarchical)
// - Cash Flow View (Operating/Investing/Financing)
// - AR/AP Aging View (Customer/Vendor, buckets 0-30, 31-60, 61-90, 90+)
// - Multi-currency: Base currency + FX rates at entry date
```

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **CRUD único (Active Record)** | Write model contaminado con queries; validaciones de lectura en escritura; escalado de reads/writes acoplado; testing difícil |
| **Event Sourcing completo** | Overhead para dominios donde no se necesita replay histórico completo; CQRS da beneficios de separación sin complejidad ES |
| **Materialized Views solo en PostgreSQL** | Funciona para proyecciones simples; pero projections complejas (multi-table joins, window functions) más mantenibles en código |

## Consequences

### Good
- **Write model protege invariantes:** Validaciones de negocio centralizadas en aggregate, imposible crear estado inconsistente
- **Read models optimizados:** Cada query tiene su proyección dedicada (Kanban, Calendar, Dashboard, Reports)
- **Escalado independiente:** Read replicas para queries, primary para commands
- **Testing:** Commands testean reglas de negocio; Queries testean performance y formato
- **Evolution:** Nuevas vistas de lectura sin tocar write model (ej: nuevo reporte fiscal)

### Bad
- **Eventual consistency:** Read models pueden tener lag (mitigado: monitoring, async projections < 1s typical)
- **Complexity:** Más código (commands, events, projections, queries) vs CRUD único
- **Dual writes risk:** Command persiste + publica evento (mitigado: transactional outbox pattern en PostgreSQL)
- **Schema evolution:** Event schema versioning requerido

### Follow-ups
- [ ] Implementar **Transactional Outbox Pattern** (tabla `outbox_events` en misma transacción que aggregate)
- [ ] Configurar **Projection Lag Monitoring** (alert si lag > 5s)
- [ ] Documentar **Event Schema Versioning** (CloudEvents + JSON Schema)
- [ ] Evaluar **CQRS para Inventory** (stock movements complejos, valuations)

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [ADR-0004](0004-event-sourcing-telemetry.md): Event Sourcing Telemetry
- [Architecture - NFRs](../architecture/nfr.md)