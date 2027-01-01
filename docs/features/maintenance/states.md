---
title: Maintenance — State Machines
owner: maintenance-team
sources:
  - apps/backend-go/internal/maintenance/domain/
  - apps/backend-go/internal/maintenance/application/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Maintenance — State Machines

## MaintenanceOrder Status (Work Order Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED : Create order (auto or manual)
    
    SCHEDULED --> ASSIGNED : Assign workshop/mechanic
    SCHEDULED --> CANCELLED : Cancel before assignment
    
    ASSIGNED --> IN_PROGRESS : Mechanic starts work
    ASSIGNED --> SCHEDULED : Reassign/Unassign
    ASSIGNED --> CANCELLED : Cancel after assignment
    
    IN_PROGRESS --> ON_HOLD : Waiting for parts/approval
    IN_PROGRESS --> IN_REVIEW : All tasks done, awaiting review
    IN_PROGRESS --> CANCELLED : Cancel during execution
    
    ON_HOLD --> IN_PROGRESS : Parts received / Approval granted
    ON_HOLD --> CANCELLED : Cancel while on hold
    
    IN_REVIEW --> CLOSED : Review passed, signatures complete
    IN_REVIEW --> IN_PROGRESS : Rework required
    
    CLOSED --> INVOICED : Invoice generated
    CLOSED --> REOPENED : Post-closure issue found
    
    INVOICED --> [*] : Final state
    CANCELLED --> [*] : Terminal
    REOPENED --> IN_PROGRESS : Resume work
    
    note right of SCHEDULED
        Order created (preventive/corrective).
        Awaiting workshop assignment.
        No mechanic assigned yet.
    end note
    
    note right of ASSIGNED
        Workshop/mechanic assigned.
        Parts reserved if needed.
        Awaiting mechanic start.
    end note
    
    note right of IN_PROGRESS
        Mechanic actively working.
        Checklist in progress.
        Parts being consumed.
    end note
    
    note right of ON_HOLD
        Blocked: parts, approval, external dependency.
        Timestamp recorded for SLA tracking.
        Auto-escalation if > 24h.
    end note
    
    note right of IN_REVIEW
        All tasks complete.
        Checklist signed (driver + mechanic).
        Photos/evidence attached.
        Awaiting final approval.
    end note
    
    note right of CLOSED
        Work verified complete.
        Signatures collected.
        Parts consumption recorded.
        Ready for invoicing.
    end note
    
    note right of INVOICED
        Invoice generated and sent.
        Financial reconciliation done.
        No further changes allowed.
    end note
```

### Transitions and Code

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `SCHEDULED → ASSIGNED` | Assign workshop | Workshop active, specialties match, parts available | `order.AssignWorkshop(workshopID, mechanicID)` |
| `ASSIGNED → IN_PROGRESS` | Mechanic starts | Mechanic assigned, parts available, checklist ready | `order.StartWork(mechanicID, odometer)` |
| `IN_PROGRESS → ON_HOLD` | Request parts/approval | Valid reason, parts on order or approval pending | `order.Hold(reason, expectedDate)` |
| `ON_HOLD → IN_PROGRESS` | Parts received/approval | Parts received or approval granted | `order.Resume(mechanicID)` |
| `IN_PROGRESS → IN_REVIEW` | All tasks done | All required checklist items PASS/NA, signatures ready | `order.SubmitForReview(mechanicID)` |
| `IN_REVIEW → CLOSED` | Approve closure | All signatures, evidence attached, costs recorded | `order.Close(approverID, odometerEnd)` |
| `CLOSED → INVOICED` | Generate invoice | Order closed, costs finalized, workshop confirmed | `order.Invoice(invoiceID)` |
| `IN_REVIEW → IN_PROGRESS` | Rework needed | Failed checklist items, missing evidence | `order.RequestRework(reason)` |
| `* → CANCELLED` | Cancel order | Valid reason, no irreversible work done | `order.Cancel(reason, userID)` |
| `CLOSED → REOPENED` | Post-closure issue | Warranty claim, missed item, evidence | `order.Reopen(reason, userID)` |

### Transition Validations (Code)

```go
// apps/backend-go/internal/maintenance/domain/maintenance_order.go
func (o *MaintenanceOrder) AssignWorkshop(workshopID uuid.UUID, mechanicID uuid.UUID) error {
    if o.Status != MaintenanceOrderStatusScheduled {
        return errors.NewConflictError("Order must be SCHEDULED to assign workshop")
    }
    if o.WorkshopID != nil {
        return errors.NewConflictError("Workshop already assigned")
    }
    // Validate workshop exists, active, has specialty
    o.WorkshopID = &workshopID
    o.AssignedMechanicID = &mechanicID
    o.Status = MaintenanceOrderStatusAssigned
    o.Version++
    o.AddEvent(MaintenanceAssignedEvent{OrderID: o.ID, WorkshopID: workshopID, MechanicID: mechanicID})
    return nil
}

func (o *MaintenanceOrder) StartWork(mechanicID uuid.UUID, odometer float64) error {
    if o.Status != MaintenanceOrderStatusAssigned {
        return errors.NewConflictError("Order must be ASSIGNED to start work")
    }
    if odometer < o.OdometerStart {
        return errors.NewValidationError("Odometer cannot be less than start reading")
    }
    o.Status = MaintenanceOrderStatusInProgress
    o.StartedAt = &time.Time{}
    *o.StartedAt = time.Now().UTC()
    o.OdometerCurrent = odometer
    o.Version++
    o.AddEvent(MaintenanceStartedEvent{OrderID: o.ID, MechanicID: mechanicID, Odometer: odometer})
    return nil
}

func (o *MaintenanceOrder) Hold(reason string, expectedResume *time.Time) error {
    if o.Status != MaintenanceOrderStatusInProgress {
        return errors.NewConflictError("Only IN_PROGRESS orders can be put on hold")
    }
    o.Status = MaintenanceOrderStatusOnHold
    o.HoldReason = reason
    o.ExpectedResumeAt = expectedResume
    o.Version++
    o.AddEvent(MaintenanceOnHoldEvent{OrderID: o.ID, Reason: reason, ExpectedResume: expectedResume})
    return nil
}

func (o *MaintenanceOrder) SubmitForReview(mechanicID uuid.UUID) error {
    if o.Status != MaintenanceOrderStatusInProgress {
        return errors.NewConflictError("Only IN_PROGRESS orders can be submitted for review")
    }
    // Validate all required checklist items completed
    if !o.ChecklistAllRequiredCompleted() {
        return errors.NewConflictError("Required checklist items not completed")
    }
    o.Status = MaintenanceOrderStatusInReview
    o.Version++
    o.AddEvent(MaintenanceSubmittedForReviewEvent{OrderID: o.ID, MechanicID: mechanicID})
    return nil
}

func (o *MaintenanceOrder) Close(approverID uuid.UUID, odometerEnd float64) error {
    if o.Status != MaintenanceOrderStatusInReview {
        return errors.NewConflictError("Order must be IN_REVIEW to close")
    }
    if odometerEnd < o.OdometerStart {
        return errors.NewValidationError("End odometer cannot be less than start")
    }
    o.Status = MaintenanceOrderStatusClosed
    o.CompletedAt = &time.Time{}
    *o.CompletedAt = time.Now().UTC()
    o.OdometerEnd = &odometerEnd
    o.Version++
    o.AddEvent(MaintenanceCompletedEvent{
        OrderID: o.ID,
        ApproverID: approverID,
        OdometerEnd: odometerEnd,
        Duration: o.CompletedAt.Sub(*o.StartedAt),
        TotalCost: o.CalculateTotalCost(),
    })
    return nil
}
```

---

## Checklist Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Create checklist
    
    PENDING --> IN_PROGRESS : Mechanic starts
    PENDING --> SKIPPED : Order cancelled
    
    IN_PROGRESS --> COMPLETED : All items done
    IN_PROGRESS --> PENDING : Reset
    
    COMPLETED --> [*] : Final
    SKIPPED --> [*] : Terminal
    
    note right of IN_PROGRESS
        Mechanic checking items.
        Driver signature pending.
        Photos being added.
    end note
    
    note right of COMPLETED
        All required items PASS/NA.
        Driver + mechanic signed.
        Photos attached.
        Ready for review.
    end note
```

---

## ChecklistItem Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Add to checklist
    
    PENDING --> PASS : Mechanic approves
    PENDING --> FAIL : Issue found
    PENDING --> NA : Not applicable
    
    PASS --> FAIL : Re-inspection fails
    FAIL --> PASS : Rework passes
    NA --> PASS : Becomes applicable
    
    note right of FAIL
        Issue documented.
        Photo required.
        Creates rework task.
        Blocks order closure.
    end note
```

---

## MaintenancePlan Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create plan
    
    DRAFT --> ACTIVE : Publish
    DRAFT --> ARCHIVED : Discard
    
    ACTIVE --> INACTIVE : Deactivate
    ACTIVE --> SUPERSEDED : New version published
    
    INACTIVE --> ACTIVE : Reactivate
    INACTIVE --> ARCHIVED : Permanently remove
    
    SUPERSEDED --> ARCHIVED : Cleanup
    ARCHIVED --> [*] : Terminal
    
    note right of ACTIVE
        Generating preventive orders.
        Used by daily cron job.
        Version controlled.
    end note
    
    note right of SUPERSEDED
        New version ACTIVE.
        Existing orders keep old version.
        No new orders from this version.
    end note
```

---

## PartConsumption Status (Implicit via Order)

| Order Status | Part Consumption State |
|--------------|------------------------|
| IN_PROGRESS | Parts being reserved/consumed |
| ON_HOLD | Parts reserved, awaiting resumption |
| IN_REVIEW | Consumption finalized, validated |
| CLOSED | Consumption committed, stock deducted |
| CANCELLED | Reservations released, stock restored |

---

## Document Status (Vehicle Documents - affects Maintenance)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Upload document
    
    PENDING --> VALID : Verify (admin/OCR)
    PENDING --> EXPIRED : Expired on upload
    
    VALID --> EXPIRING : 30 days before expiry
    EXPIRING --> EXPIRED : Expiry date reached
    
    EXPIRED --> VALID : Renew (upload new)
    EXPIRED --> PENDING : Upload renewal (pending verify)
    
    VALID --> PENDING : Replace (upload new version)
    
    note right of EXPIRING
        Alerts: 30, 15, 7, 1 days.
        Channels: In-app, Push, WhatsApp, Email.
        Blocks vehicle if critical (SOAT, Tecno).
    end note
    
    note right of EXPIRED
        Vehicle BLOCKED if critical doc.
        URGENT alert to driver + ops.
        Daily compliance report.
    end note
```

### Critical Documents by Country (Block Vehicle)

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

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| MaintenanceOrder | SCHEDULED → ASSIGNED | `maintenance_order.go` | `AssignWorkshop()` | `TestOrder_AssignWorkshop` |
| MaintenanceOrder | ASSIGNED → IN_PROGRESS | `maintenance_order.go` | `StartWork()` | `TestOrder_StartWork` |
| MaintenanceOrder | IN_PROGRESS → ON_HOLD | `maintenance_order.go` | `Hold()` | `TestOrder_Hold` |
| MaintenanceOrder | ON_HOLD → IN_PROGRESS | `maintenance_order.go` | `Resume()` | `TestOrder_Resume` |
| MaintenanceOrder | IN_PROGRESS → IN_REVIEW | `maintenance_order.go` | `SubmitForReview()` | `TestOrder_SubmitForReview` |
| MaintenanceOrder | IN_REVIEW → CLOSED | `maintenance_order.go` | `Close()` | `TestOrder_Close` |
| MaintenanceOrder | CLOSED → INVOICED | `maintenance_order.go` | `Invoice()` | `TestOrder_Invoice` |
| MaintenanceOrder | IN_REVIEW → IN_PROGRESS | `maintenance_order.go` | `RequestRework()` | `TestOrder_RequestRework` |
| MaintenanceOrder | * → CANCELLED | `maintenance_order.go` | `Cancel()` | `TestOrder_Cancel` |
| MaintenanceOrder | CLOSED → REOPENED | `maintenance_order.go` | `Reopen()` | `TestOrder_Reopen` |
| Checklist | PENDING → IN_PROGRESS | `checklist.go` | `Start()` | `TestChecklist_Start` |
| Checklist | IN_PROGRESS → COMPLETED | `checklist.go` | `Complete()` | `TestChecklist_Complete` |
| ChecklistItem | PENDING → PASS/FAIL/NA | `checklist_item.go` | `SetStatus()` | `TestChecklistItem_SetStatus` |
| MaintenancePlan | DRAFT → ACTIVE | `maintenance_plan.go` | `Publish()` | `TestPlan_Publish` |
| MaintenancePlan | ACTIVE → SUPERSEDED | `maintenance_plan.go` | `Supersede()` | `TestPlan_Supersede` |

## Findings (Transitions Allowed vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **M-01** | Code allows `CANCELLED → IN_PROGRESS` (re-activate cancelled) | Medium | Add guard `if o.Status == CANCELLED { return error }` in all transitions |
| **M-02** | `INVOICED` has no outgoing transitions (correct) but code doesn't explicitly validate | Low | Add validation in base entity |
| **M-03** | `REOPENED` doesn't update `CompletedAt` / reset timestamps | High | Reset `CompletedAt=nil`, `InvoicedAt=nil` on reopen |
| **M-04** | Checklist completion doesn't validate `driver_signature_by` + `mechanic_signature_by` | High | Add validation in `Complete()` requiring both signatures |
| **M-05** | `ON_HOLD` auto-escalation not implemented in code (only documented) | Medium | Add background job checking `ExpectedResumeAt` |

## Related Decisions

- [ADR-0005](../../adr/0005-cqrs-complex-domains.md): CQRS in Maintenance (order states)
- [Maintenance Data](data.md) — Value Objects, Events
- [Maintenance Flows](flows.md) — Complete flows