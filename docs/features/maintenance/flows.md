---
title: Maintenance — Critical Flows
owner: maintenance-team
sources:
  - apps/backend-go/internal/maintenance/application/
  - apps/frontend/src/app/features/maintenance/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Maintenance — Critical Flows

## Flow 1: Preventive Maintenance Generation (Daily Cron)

```mermaid
sequenceDiagram
    participant Cron as Daily Cron (06:00)
    participant Maintenance as Maintenance Service
    participant Fleet as Fleet Service
    participant NATS as NATS JetStream
    participant Workshop as Workshop Service
    participant Comms as Communications Service
    
    Cron->>Maintenance: Trigger preventive generation
    Maintenance->>Fleet: GET vehicles with active plans
    Fleet-->>Maintenance: Vehicle list with odometer/hours
    Maintenance->>Maintenance: For each vehicle/plan:\n  - Check interval (km/hours/days)\n  - Compare with last reading\n  - If due → Create order
    Maintenance->>NATS: Publish MaintenanceScheduledEvent
    Maintenance->>Workshop: Auto-assign preferred workshop
    Maintenance->>Comms: Schedule alerts (driver + ops)
    Maintenance-->>Cron: Summary: X orders created
    
    par Async Processing
        NATS-->>Workshop: MaintenanceScheduledEvent
        Workshop->>Workshop: Notify assigned workshop
        NATS-->>Comms: MaintenanceScheduledEvent
        Comms->>Comms: Send multi-channel alert\n(In-app, Push, WhatsApp, Email)
    end
```

### Generation Logic

```go
func (s *PreventiveGenerator) GenerateOrders(ctx context.Context) (int, error) {
    // 1. Get all active plans for tenant
    plans, err := s.planRepo.GetActivePlans(ctx, tenantID)
    if err != nil { return 0, err }
    
    created := 0
    for _, plan := range plans {
        // 2. Get vehicles matching plan's vehicle type
        vehicles, err := s.fleetClient.GetVehiclesByType(ctx, plan.VehicleTypeID, tenantID)
        if err != nil { continue }
        
        for _, vehicle := range vehicles {
            // 3. Check if vehicle has active assignment
            if vehicle.Status != VehicleStatusActive && vehicle.Status != VehicleStatusMaintenance {
                continue
            }
            
            // 4. Get last odometer/hours reading
            lastReading, err := s.telemetryClient.GetLastReading(ctx, vehicle.ID)
            if err != nil { continue }
            
            // 5. Evaluate interval
            due := s.evaluateInterval(plan, vehicle, lastReading)
            if !due { continue }
            
            // 6. Check if recent order exists (avoid duplicates)
            recentOrder, _ := s.orderRepo.GetRecentPreventive(ctx, vehicle.ID, plan.ID, 24*time.Hour)
            if recentOrder != nil { continue }
            
            // 4. Create order
            order := MaintenanceOrder{
                TenantID:     tenantID,
                VehicleID:    vehicle.ID,
                PlanID:       &plan.ID,
                Type:         MaintenanceTypePreventive,
                Priority:     plan.Priority,
                Status:       MaintenanceOrderStatusScheduled,
                Description:  fmt.Sprintf("Preventive: %s", plan.Name),
                ScheduledAt:  &nextDueDate,
                OdometerStart: lastReading.Odometer,
            }
            
            if err := s.orderRepo.Create(ctx, order); err != nil { continue }
            created++
            
            // 5. Publish event for async processing
            s.eventPub.Publish(ctx, MaintenanceScheduledEvent{
                OrderID:    order.ID,
                TenantID:   tenantID,
                VehicleID:  vehicle.ID,
                PlanID:     plan.ID,
                Type:       MaintenanceTypePreventive,
                Priority:   plan.Priority,
            })
        }
    }
    return created, nil
}
```

### Interval Evaluation

| Interval Type | Evaluation Logic |
|---------------|------------------|
| **MILEAGE** | `current_odometer - last_service_odometer >= plan.interval_value` |
| **ENGINE_HOURS** | `current_engine_hours - last_service_hours >= plan.interval_value` |
| **TIME** | `days_since_last_service >= plan.interval_value` |
| **EVENT** | Triggered by specific event (load/unload, inspection) |
| **CONDITION** | Telemetry anomaly triggers (DTC, vibration, temperature) |

---

## Flow 2: Corrective Maintenance (Driver Report → Work Order)

```mermaid
sequenceDiagram
    actor Driver as Driver (Mobile App)
    participant FE as Frontend
    participant API as Maintenance API
    participant NATS as NATS
    participant Workshop as Workshop Service
    participant Comms as Communications
    
    Driver->>FE: Report issue (photo, description, severity)
    FE->>API: POST /maintenance/orders\n{type: CORRECTIVE, vehicle_id, description, photos[]}
    API->>API: Validate vehicle exists\nValidate driver assigned to vehicle\nCreate order (status: SCHEDULED)
    API->>NATS: Publish MaintenanceOrderCreatedEvent
    API-->>FE: 201 Created {order_id}
    FE-->>Driver: Order created ✓
    
    par Async
        NATS-->>Workshop: Order created
        Workshop->>Workshop: Auto-assign or notify on-call
        NATS-->>Comms: New corrective order
        Comms->>Comms: Alert driver + ops + workshop
    end
```

### Validation Rules

| Check | Error if Failed |
|-------|-----------------|
| Vehicle exists | `ERR_NOT_FOUND: Vehicle not found` |
| Driver assigned to vehicle | `ERR_FORBIDDEN: Driver not assigned to this vehicle` |
| Vehicle not already in maintenance | `ERR_CONFLICT: Vehicle already has active corrective order` |
| Required fields present | `ERR_VALIDATION: Description and photos required` |

---

## Flow 3: Work Order Execution (Mechanic Workflow)

```mermaid
sequenceDiagram
    actor Mechanic as Mechanic (Mobile/Desktop)
    participant FE as Frontend
    participant API as Maintenance API
    participant NATS as NATS
    participant Inventory as Inventory Service
    participant Comms as Communications
    
    Mechanic->>FE: Opens assigned order
    FE->>API: GET /orders/{id} (with checklist, parts)
    API-->>FE: Order details
    
    Mechanic->>FE: Start work (record odometer)
    FE->>API: PATCH /orders/{id}/start\n{odometer, mechanic_id}
    API->>API: Validate ASSIGNED status\nUpdate status → IN_PROGRESS
    API->>NATS: Publish MaintenanceStartedEvent
    API-->>FE: 200 OK
    
    loop Checklist Items
        Mechanic->>FE: Complete item (PASS/FAIL/NA + photo + notes)
        FE->>API: PUT /checklists/{id}/items/{itemId}\n{status, notes, photo_url}
        API->>API: Update item\nIf FAIL → Create rework task
    end
    
    Mechanic->>FE: Add parts consumed
    FE->>API: POST /orders/{id}/parts\n{part_id, quantity}
    API->>Inventory: Reserve/consume stock (sync)
    Inventory-->>API: Stock updated
    API->>NATS: Publish PartConsumedEvent
    
    Mechanic->>FE: Submit for review (signatures)
    FE->>API: PATCH /orders/{id}/submit-review\n{mechanic_signature, driver_signature}
    API->>API: Validate all required items PASS/NA\nBoth signatures present\nStatus → IN_REVIEW
    API->>NATS: Published MaintenanceSubmittedForReviewEvent
    API-->>FE: 200 OK
    
    par Async
        NATS-->>Comms: Review ready
        Comms->>Comms: Notify supervisor/ops
    end
```

### Parts Consumption (Inventory Integration)

```go
func (s *OrderService) ConsumePart(ctx context.Context, orderID uuid.UUID, partID uuid.UUID, quantity int) error {
    // 1. Get part details
    part, err := s.partRepo.GetByID(ctx, partID)
    if err != nil { return err }
    
    // 2. Check available stock (available = physical - reserved)
    available, err := s.inventoryClient.GetAvailableStock(ctx, partID, tenantID)
    if err != nil { return err }
    if available < quantity {
        return errors.NewConflictError("Insufficient stock")
    }
    
    // 3. Create consumption record
    consumption := PartConsumption{
        OrderID:    orderID,
        PartID:     partID,
        Quantity:   quantity,
        UnitCost:   part.CurrentCost,
        TotalCost:  part.CurrentCost * quantity,
    }
    
    // 4. Atomic: Save consumption + Decrement inventory
    return s.db.Transaction(ctx, func(tx *sql.Tx) error {
        if err := s.consumptionRepo.Create(tx, consumption); err != nil {
            return err
        }
        return s.inventoryClient.ConsumeStock(tx, partID, quantity, tenantID)
    })
}
```

---

## Flow 4: Workshop Assignment & Quote (External Workshop)

```mermaid
sequenceDiagram
    actor Ops as Operations Manager
    participant FE as Frontend
    participant API as Maintenance API
    participant Workshop as Workshop Service
    participant NATS as NATS
    participant Comms as Communications
    
    Ops->>FE: Select external workshop for order
    FE->>API: POST /orders/{id}/quote-request\n{workshop_ids[], items[]}
    API->>Workshop: Send quote requests to 3 workshops
    Workshop->>Workshop: Notify workshops (email/WhatsApp)
    
    loop Workshop Responses (48h)
        Workshop->>API: POST /quotes\n{workshop_id, order_id, labor_hours, labor_rate, parts[], total, validity}
        API->>API: Store quote
    end
    
    Ops->>FE: View comparison table
    FE->>API: GET /orders/{id}/quotes/comparison
    API-->>FE: Side-by-side comparison
    
    Ops->>FE: Approve selected quote
    FE->>API: PATCH /orders/{id}/assign-workshop\n{workshop_id, quote_id}
    API->>API: Update order with workshop + approved quote
    API->>NATS: Publish WorkshopAssignedEvent
    API-->>FE: 200 OK
    
    par Async
        NATS-->>Workshop: Assigned order
        Workshop->>Workshop: Schedule in workshop calendar
        NATS-->>Comms: Workshop assigned
        Comms->>Comms: Notify driver + mechanic
    end
```

---

## Flow 5: Alerts & Escalation (Document Expiration, Due Services)

```mermaid
sequenceDiagram
    participant Job as Daily Cron (06:00)
    participant DB as PostgreSQL
    participant NATS as NATS
    participant Comms as Communications Service
    participant FE as Frontend (Dashboard)
    
    Job->>DB: SELECT documents WHERE expiry_date BETWEEN now() AND now() + 30 days
    Job->>DB: GROUP BY vehicle_id, document_type, days_remaining
    
    loop Per vehicle with expiring docs
        Job->>NATS: Publish VehicleDocumentExpiringEvent\n{days_remaining, document_type, expiry_date}
        NATS-->>Comms: VehicleDocumentExpiringEvent
        Comms->>Comms: Send multi-channel alert\n(In-app, Push, WhatsApp, Email)\nPer tenant preferences
    end
    
    Job->>DB: UPDATE documents SET status=EXPIRING WHERE days_remaining IN (30,15,7,1)
    Job->>DB: UPDATE documents SET status=EXPIRED WHERE expiry_date < now()
    
    par Critical Docs Expired
        Job->>DB: SELECT vehicles WHERE critical_doc EXPIRED
        Job->>NATS: Publish VehicleBlockedEvent {reason: "DOC_EXPIRED"}
        NATS-->>Maintenance: VehicleBlockedEvent
        Maintenance->>DB: UPDATE vehicles SET status=MAINTENANCE WHERE critical_doc EXPIRED
    end
    
    FE->>FE: Dashboard "Upcoming Maintenance" updated via TanStack Query
```

### Alert Schedule

| Days Remaining | Channels | Priority | Template |
|----------------|----------|----------|----------|
| 30 | In-app, Email | Low | "Document X expires in 30 days" |
| 15 | In-app, Push, WhatsApp | Medium | "Reminder: Document X expires in 15 days" |
| 7 | In-app, Push, WhatsApp, Email | High | "URGENT: Document X expires in 7 days" |
| 1 | In-app, Push, WhatsApp, Email, SMS | Critical | "CRITICAL: Document X expires TOMORROW - Vehicle will be blocked" |
| 0 (Expired) | All + SMS + Call | Critical | "BLOCKED: Vehicle X due to expired document Y" |

### Critical Document Types by Country

| Country | Document | Code | Blocks Vehicle |
|---------|----------|------|----------------|
| **CO** | SOAT | SOAT | ✅ Yes |
| **CO** | Tecnomecánica | TECNOMECANICA | ✅ Yes |
| **CO** | Driver License | LICENSE | ✅ Yes (driver) |
| **CL** | Technical Review | TECHNICAL_REVIEW | ✅ Yes |
| **CL** | SOAP Insurance | SOAP | ✅ Yes |
| **MX** | Vehicle Verification | VERIFICACION | ✅ Yes (CDMX/Edomex) |
| **MX** | Insurance | INSURANCE | ✅ Yes |
| **AR** | VTV | VTV | ✅ Yes |
| **AR** | Insurance | INSURANCE | ✅ Yes |

### Automatic Blocking on Critical Expiry

```go
func (t *DocumentTracker) handleCriticalExpired(ctx context.Context, vehicleID uuid.UUID, docType string) error {
    // 1. Block vehicle
    err := t.vehicleRepo.UpdateStatus(ctx, vehicleID, VehicleStatusMaintenance, "DOC_EXPIRED: " + docType)
    if err != nil { return err }
    
    // 2. Notify driver + operations + admin
    t.eventPub.Publish(ctx, VehicleBlockedEvent{
        VehicleID:     vehicleID,
        Reason:        "DOC_EXPIRED",
        DocumentType:  docType,
        BlockedAt:     time.Now(),
    })
    
    // 3. Auto-create corrective order if not exists
    t.maintenanceClient.CreateCorrectiveOrder(ctx, CreateOrderDTO{
        VehicleID: vehicleID,
        Type:      MaintenanceTypeCorrective,
        Priority:  PriorityCritical,
        Description: fmt.Sprintf("Critical document expired: %s", docType),
    })
    
    return nil
}
```

---

## Flow 6: Work Order Closure & Invoicing

```mermaid
sequenceDiagram
    actor Supervisor as Supervisor
    participant FE as Frontend
    participant API as Maintenance API
    participant Finance as Finance Service
    participant NATS as NATS
    participant Comms as Communications
    
    Supervisor->>FE: Review order (IN_REVIEW)
    FE->>API: GET /orders/{id} (with checklist, costs, signatures)
    API-->>FE: Complete order details
    
    alt Approve
        Supervisor->>FE: Approve closure
        FE->>API: PATCH /orders/{id}/close\n{approver_id, odometer_end}
        API->>API: Validate IN_REVIEW\nStatus → CLOSED
        API->>NATS: Publish MaintenanceCompletedEvent
        API-->>FE: 200 OK
        
        par Auto-Invoice
            NATS-->>Finance: MaintenanceCompletedEvent
            Finance->>Finance: Generate invoice (workshop + parts + labor)
            Finance->>NATS: Publish InvoiceGeneratedEvent
        end
    else Reject
        Supervisor->>FE: Request rework (reason)
        FE->>API: PATCH /orders/{id}/rework\n{reason}
        API->>API: Status → IN_PROGRESS
        API->>NATS: Publish MaintenanceReworkRequestedEvent
    end
    
    par Async
        NATS-->>Comms: Completion/Invoice notifications
        Comms->>Comms: Notify driver, workshop, client
    end
```

---

## Flow 7: Predictive Maintenance (Telemetry Trigger)

```mermaid
sequenceDiagram
    participant Telemetry as Telemetry Service
    participant NATS as NATS
    participant Maintenance as Maintenance Service
    participant Comms as Communications
    
    Telemetry->>Telemetry: Detect anomaly (DTC, vibration, temp, fuel drop)
    Telemetry->>NATS: Publish TelemetryAnomalyEvent\n{vehicle_id, anomaly_type, severity, details}
    NATS-->>Maintenance: TelemetryAnomalyEvent
    Maintenance->>Maintenance: Evaluate rules engine\nIF anomaly_type IN [DTC_P0300, FUEL_DROP] THEN CREATE_PREDICTIVE
    Maintenance->>Maintenance: Create predictive order\n{type: PREDICTIVE, priority: HIGH/CRITICAL}
    Maintenance->>NATS: Publish MaintenanceOrderCreatedEvent
    
    par Async
        NATS-->>Comms: Predictive maintenance created
        Comms->>Comms: Alert driver + ops + workshop
    end
```

### Predictive Rules Examples

| Anomaly | Condition | Action |
|---------|-----------|--------|
| **Engine DTC** | Active DTC P0300 (misfire) > 1h | Create PREDICTIVE order, Priority HIGH |
| **Fuel theft** | Fuel drop >10% in 5min | Create CORRECTIVE order, Priority CRITICAL, Block fuel card |
| **Tire pressure** | Pressure < 80% target for >30min | Create PREDICTIVE order, Priority HIGH |
| **Coolant temp** | Temp > 105°C for >10min | Create PREDICTIVE order, Priority CRITICAL |
| **Battery voltage** | Voltage < 22V (24V system) > 1h | Create PREDICTIVE order, Priority HIGH |

---

## Related Decisions

- [Maintenance States](states.md) — Complete state machines
- [Maintenance Data](data.md) — Schema, Events
- [ADR-0005](../../adr/0005-cqrs-complex-domains.md): CQRS in Maintenance
- [ADR-0004](../../adr/0004-event-sourcing-telemetry.md): Event Sourcing Telemetry
- [Telemetry Flows](../telemetry/flows.md) — Ingestion details
- [Inventory Flows](../inventory/flows.md) — Parts consumption