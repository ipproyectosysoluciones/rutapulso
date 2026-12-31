---
title: Inventory — State Machines
owner: inventory-team
sources:
  - apps/backend-go/internal/inventory/domain/
  - apps/backend-go/internal/inventory/application/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Inventory — State Machines

## PurchaseOrder Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create PO
    
    DRAFT --> SUBMITTED : Submit for approval
    DRAFT --> CANCELLED : Discard draft
    
    SUBMITTED --> APPROVED : Approver approves
    SUBMITTED --> REJECTED : Approver rejects
    SUBMITTED --> DRAFT : Recall (before approval)
    
    REJECTED --> DRAFT : Revise & resubmit
    REJECTED --> CANCELLED : Abandon
    
    APPROVED --> PARTIAL_RECEIVED : Partial receipt
    APPROVED --> RECEIVED : Full receipt
    APPROVED --> CANCELLED : Cancel (no receipts)
    
    PARTIAL_RECEIVED --> PARTIAL_RECEIVED : Additional receipts
    PARTIAL_RECEIVED --> RECEIVED : Full quantity received
    PARTIAL_RECEIVED --> CLOSED : Force close (remaining cancelled)
    
    RECEIVED --> CLOSED : Auto-close after invoice matching
    RECEIVED --> CLOSED : Manual close
    
    CLOSED --> [*] : Terminal
    CANCELLED --> [*] : Terminal
    
    note right of DRAFT
        Being drafted.
        Not yet submitted for approval.
        Editable.
    end note
    
    note right of SUBMITTED
        Awaiting approval.
        Reservations not yet made.
        Can be recalled.
    end note
    
    note right of APPROVED
        Approved for procurement.
        Reservations created for parts.
        Sent to supplier.
    end note
    
    note right of PARTIAL_RECEIVED
        Some lines received.
        Remaining on backorder.
        Awaiting remaining.
    end note
    
    note right of RECEIVED
        All lines received.
        Awaiting 3-way match (PO + Receipt + Invoice).
        Ready for invoice processing.
    end note
    
    note right of CLOSED
        Fully received, invoiced, paid.
        No further changes.
        Archived.
    end note
    
    note right of CANCELLED
        Cancelled before/after approval.
        Reservations released.
        No further action.
    end note
```

### PO Transitions

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `DRAFT → SUBMITTED` | Submit for approval | All lines have qty > 0, supplier valid | `po.Submit(approverID)` |
| `SUBMITTED → APPROVED` | Approver approves | Approver has permission, budget available | `po.Approve(approverID)` |
| `SUBMITTED → REJECTED` | Approver rejects | Valid reason provided | `po.Reject(approverID, reason)` |
| `APPROVED → PARTIAL_RECEIVED` | Receive partial | Some lines received, qty > 0 | `po.ReceivePartial(receiptLines)` |
| `PARTIAL_RECEIVED → RECEIVED` | Final receipt | All lines fully received | `po.ReceiveFinal(receiptLines)` |
| `APPROVED/RECEIVED → CLOSED` | Invoice matched / Manual | 3-way match complete or manual close | `po.Close(userID)` |
| `* → CANCELLED` | Cancel | No receipts (or force cancel with reason) | `po.Cancel(userID, reason)` |

---

## POLine Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : PO approved
    
    PENDING --> PARTIAL : Partial receipt
    PENDING --> RECEIVED : Full receipt
    PENDING --> CLOSED : Cancelled before receipt
    
    PARTIAL --> PARTIAL : Additional receipt
    PARTIAL --> RECEIVED : Full quantity received
    PARTIAL --> CLOSED : Remaining cancelled
    
    RECEIVED --> CLOSED : Invoice matched\n3-way match complete
    RECEIVED --> CLOSED : Manual close
    
    CLOSED --> [*] : Terminal
    
    note right of PENDING
        Awaiting receipt.
        Reservation active.
    end note
    
    note right of PARTIAL
        Partially received.
        Remaining qty on backorder.
        Reservation for remaining.
    end note
    
    note right of RECEIVED
        Fully received.
        Awaiting 3-way match.
        Reservation released.
    end note
    
    note right of CLOSED
        Fully processed.
        Invoice matched or cancelled.
        No further action.
    end note
```

---

## StockMovement Status (Implicit via Type)

```mermaid
stateDiagram-v2
    [*] --> RECEIPT : PO receipt
    [*] --> ISSUE : WO issue
    [*] --> TRANSFER_IN : Transfer received
    [*] --> TRANSFER_OUT : Transfer sent
    [*] --> ADJUSTMENT_IN : Positive adjustment
    [*] --> ADJUSTMENT_OUT : Negative adjustment
    [*] --> RETURN : Customer/WO return
    [*] --> SCRAP : Scrap/Disposal
    [*] --> CYCLE_COUNT : Cycle count adjustment
    
    RECEIPT --> [*] : Recorded
    ISSUE --> [*] : Recorded
    TRANSFER_IN --> [*] : Recorded
    TRANSFER_OUT --> [*] : Recorded
    ADJUSTMENT_IN --> [*] : Recorded
    ADJUSTMENT_OUT --> [*] : Recorded
    RETURN --> [*] : Recorded
    SCRAP --> [*] : Recorded
    CYCLE_COUNT --> [*] : Recorded
    
    note right of RECEIPT
        PO receipt.
        Increases physical + available.
        Releases reservation.
    end note
    
    note right of ISSUE
        WO issue.
        Decreases available.
        Consumes reservation.
    end note
    
    note right of TRANSFER
        Inter-warehouse.
        TRANSFER_OUT decreases source.
        TRANSFER_IN increases dest.
        In-transit tracking.
    end note
    
    note right of ADJUSTMENT
        Cycle count or manual.
        Physical != System.
        Reason required.
    end note
    
    note right of SCRAP
        Disposal/write-off.
        Removes from physical.
        Cost to expense.
    end note
```

---

## CycleCount Status

```mermaid
stateDiagram-v2
    [*] --> PLANNED : Schedule count
    
    PLANNED --> IN_PROGRESS : Start counting
    PLANNED --> CANCELLED : Cancel before start
    
    IN_PROGRESS --> COMPLETED : All lines counted
    IN_PROGRESS --> CANCELLED : Abort mid-count
    
    COMPLETED --> [*] : Approved + Posted
    CANCELLED --> [*] : Terminal
    
    note right of PLANNED
        Scheduled per ABC policy.
        Lines generated.
        Awaiting count team.
    end note
    
    note right of IN_PROGRESS
        Counting in progress.
        Lines being counted.
        Blind counts preferred.
    end note
    
    note right of COMPLETED
        All lines counted.
        Variances identified.
        Awaiting approval.
    end note
```

---

## CycleCountLine Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Count line created
    
    PENDING --> MATCHED : Counted = System
    PENDING --> VARIANCE : Counted != System
    
    VARIANCE --> INVESTIGATING : Assigned to analyst
    VARIANCE --> MATCHED : Recount matches
    VARIANCE --> RESOLVED : Adjustment posted
    
    INVESTIGATING --> MATCHED : Recount matches
    INVESTIGATING --> RESOLVED : Adjustment posted
    
    MATCHED --> [*] : Line complete
    RESOLVED --> [*] : Line resolved
    
    note right of MATCHED
        Counted = System.
        No action needed.
        Auto-approved.
    end note
    
    note right of VARIANCE
        Counted != System.
        Flagged for review.
        Tolerance check (ABC).
    end note
    
    note right of INVESTIGATING
        Analyst investigating.
        Root cause: miscount, theft, damage, misplaced.
        Recount or adjustment.
    end note
    
    note right of RESOLVED
        Adjustment posted.
        Stock corrected.
        Variance closed.
    end note
```

### Variance Tolerance (ABC Classification)

| Class | Tolerance | Action if Exceeded |
|-------|-----------|-------------------|
| **A** (High value, high velocity) | ±1% | Immediate investigation |
| **B** (Medium) | ±2% | Standard investigation |
| **C** (Low value, low velocity) | ±5% | Periodic review |

---

## StockLevel Status (Derived)

```mermaid
stateDiagram-v2
    [*] --> NORMAL : Available > Reorder Point
    
    NORMAL --> LOW_STOCK : Available <= Reorder Point
    NORMAL --> OVERSTOCK : Physical > Max Stock
    
    LOW_STOCK --> NORMAL : Receipt > Reorder Point
    LOW_STOCK --> OUT_OF_STOCK : Available = 0
    
    OUT_OF_STOCK --> LOW_STOCK : Receipt > 0
    OUT_OF_STOCK --> NORMAL : Receipt > Reorder Point
    
    OVERSTOCK --> NORMAL : Consumption/Transfer reduces stock
    OVERSTOCK --> [*] : Terminal (if perpetual)
    
    note right of LOW_STOCK
        At or below reorder point.
        Auto-reorder triggered.
        Alert to procurement.
    end note
    
    note right of OUT_OF_STOCK
        Zero available.
        Critical alert.
        Production/WO impact.
        Emergency reorder.
    end note
    
    note right of OVERSTOCK
        Exceeds max stock.
        Carrying cost risk.
        Expiry risk (if applicable).
        Review min/max.
    end note
```

---

## CycleCount Approval Flow

```mermaid
sequenceDiagram
    participant Counter as Counter
    participant System as Inventory System
    participant Analyst as Inventory Analyst
    participant Manager as Warehouse Manager
    
    Counter->>System: Start count (blind)
    Counter->>System: Enter counted quantities
    System->>System: Calculate variances
    
    alt Variance within tolerance
        System->>System: Auto-approve line → MATCHED
    else Variance exceeds tolerance
        System->>System: Line → VARIANCE
        System->>Analyst: Assign variance line
        Analyst->>System: Investigate (recount, check movements, check damages)
        
        alt Root cause found
            Analyst->>System: Post adjustment → RESOLVED
        else Recount needed
            Analyst->>Counter: Request recount
            Counter->>System: Re-enter count
            System->>System: Recalculate
        end
    end
    
    System->>Manager: Summary for approval
    Manager->>System: Approve cycle count
    System->>System: Post adjustments → Stock updated
    System->>System: Cycle count → COMPLETED
```

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| PurchaseOrder | DRAFT → SUBMITTED | `purchase_order.go` | `Submit()` | `TestPO_Submit` |
| PurchaseOrder | SUBMITTED → APPROVED | `purchase_order.go` | `Approve()` | `TestPO_Approve` |
| PurchaseOrder | SUBMITTED → REJECTED | `purchase_order.go` | `Reject()` | `TestPO_Reject` |
| PurchaseOrder | APPROVED → PARTIAL_RECEIVED | `purchase_order.go` | `ReceivePartial()` | `TestPO_ReceivePartial` |
| PurchaseOrder | PARTIAL_RECEIVED → RECEIVED | `purchase_order.go` | `ReceiveFinal()` | `TestPO_ReceiveFinal` |
| PurchaseOrder | * → CLOSED | `purchase_order.go` | `Close()` | `TestPO_Close` |
| PurchaseOrder | * → CANCELLED | `purchase_order.go` | `Cancel()` | `TestPO_Cancel` |
| POLine | PENDING → PARTIAL | `po_line.go` | `ReceivePartial()` | `TestPOLine_ReceivePartial` |
| POLine | PARTIAL → RECEIVED | `po_line.go` | `ReceiveFull()` | `TestPOLine_ReceiveFull` |
| POLine | * → CLOSED | `po_line.go` | `Close()` | `TestPOLine_Close` |
| CycleCount | PLANNED → IN_PROGRESS | `cycle_count.go` | `Start()` | `TestCycleCount_Start` |
| CycleCount | IN_PROGRESS → COMPLETED | `cycle_count.go` | `Complete()` | `TestCycleCount_Complete` |
| CycleCountLine | PENDING → MATCHED | `cycle_count_line.go` | `SetCounted()` | `TestCCLine_Matched` |
| CycleCountLine | PENDING → VARIANCE | `cycle_count_line.go` | `SetCounted()` | `TestCCLine_Variance` |
| CycleCountLine | VARIANCE → RESOLVED | `cycle_count_line.go` | `Resolve()` | `TestCCLine_Resolve` |
| StockLevel | NORMAL → LOW_STOCK | `stock_level.go` | `Evaluate()` (job) | `TestStockLevel_Low` |
| StockLevel | LOW_STOCK → OUT_OF_STOCK | `stock_level.go` | `Evaluate()` (job) | `TestStockLevel_OutOfStock` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **INV-01** | Code allows `CANCELLED → APPROVED` (re-approve cancelled PO) | Medium | Add guard `if po.Status == CANCELLED { return error }` |
| **INV-02** | `RECEIVED` PO can transition to `PARTIAL_RECEIVED` in code | High | Add guard `if po.Status == RECEIVED { return error }` in `ReceivePartial()` |
| **INV-03** | CycleCount `COMPLETED` doesn't auto-post adjustments to stock | High | Add auto-post on approval, or explicit `PostAdjustments()` call |
| **INV-04** | StockLevel `OUT_OF_STOCK` doesn't block new WO creation in code | High | Add check in WO creation: `if stock.available <= 0 { return error }` |
| **INV-05** | POLine `CLOSED` can be reopened in code | Medium | Add guard `if line.Status == CLOSED { return error }` |

## Related Decisions

- [Inventory Data](data.md) — Schema, Events, ABC Classification
- [Inventory Flows](flows.md) — Receipt, Issue, Transfer, Cycle Count flows
- [Maintenance Flows](../maintenance/flows.md) — Parts consumption from WO
- [Finance Flows](../finance/flows.md) — 3-way matching, PO Invoice
- [Procurement Flows](../finance/flows.md) — Reorder triggers