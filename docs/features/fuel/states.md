---
title: Fuel — State Machines
owner: fuel-team
sources:
  - apps/frontend/src/app/features/fuel/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fuel — State Machines

## FuelTransaction Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Create transaction\n(Manual, Card API, Tank sensor)
    
    PENDING --> COMPLETED : Validation passed\n(Volume, price, odometer OK)
    PENDING --> DISPUTED : Validation failed\n(Duplicates, price anomaly, odometer regression)
    PENDING --> CANCELLED : User cancels\nBefore validation
    
    COMPLETED --> RECONCILED : Reconciliation job matches\nProvider statement = Internal
    COMPLETED --> DISPUTED : Post-completion issue\n(Customer complaint, Audit finding)
    
    DISPUTED --> RESOLVED : Investigation complete\n(Corrected or Confirmed)
    DISPUTED --> CANCELLED : Confirmed invalid\n(Duplicate, Test data)
    
    RECONCILED --> [*] : Final - Matched provider
    RESOLVED --> [*] : Final - Dispute closed
    CANCELLED --> [*] : Terminal
    
    note right of PENDING
        Awaiting validation.
        Checks: volume limits, price range,\nodometer monotonic, duplicates.
        Auto or manual validation.
    end note
    
    note right of COMPLETED
        Validated and recorded.
        Awaiting reconciliation\nwith provider statement.
        Stock deducted if applicable.
    end note
    
    note right of RECONCILED
        Matched provider statement.
        Variance within tolerance (≤2%).
        Ready for accounting.
    end note
    
    note right of DISPUTED
        Flagged for review.
        Reasons: duplicate, price anomaly,\nodometer regression, missing receipt.
        Requires investigation.
    end note
    
    note right of RESOLVED
        Dispute investigated.
        Corrected or confirmed valid.
        Status updated accordingly.
    end note
```

### Transaction Transitions

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `PENDING → COMPLETED` | Auto-validation passes | Volume ≤ capacity, price in range, odometer monotonic, no duplicate | `txn.Complete()` |
| `PENDING → DISPUTED` | Auto-validation fails | Volume > capacity, price out of range, odometer regression, duplicate | `txn.FlagDispute(reason)` |
| `PENDING → CANCELLED` | User cancels | Before validation completes | `txn.Cancel(userID, reason)` |
| `COMPLETED → RECONCILED` | Reconciliation matches | Provider total - Internal total ≤ 2% | `txn.Reconcile(reconciliationID)` |
| `COMPLETED → DISPUTED` | Post-completion issue | Customer complaint, audit finding, variance > 2% | `txn.FlagDispute(reason)` |
| `DISPUTED → RESOLVED` | Investigation complete | Corrected or confirmed valid | `txn.Resolve(resolution, userID)` |
| `DISPUTED → CANCELLED` | Confirmed invalid | Duplicate, test data, error | `txn.Cancel(userID, reason)` |

---

## FuelCard Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Issue card\n(Provider API or Manual)
    
    ACTIVE --> BLOCKED : Lost/Stolen/Fraud\nAdmin blocks
    ACTIVE --> EXPIRED : Expiry date reached\nAuto-transition
    ACTIVE --> LOST : Reported lost\nDriver/Admin reports
    ACTIVE --> STOLEN : Reported stolen\nDriver/Admin reports
    
    BLOCKED --> ACTIVE : Unblock\nAdmin unblocks (investigation done)
    BLOCKED --> EXPIRED : Expiry during block\nAuto-transition
    BLOCKED --> LOST/STOLEN : Confirmed lost/stolen\nUpdate reason
    
    LOST --> ACTIVE : Found & Reactivated\nAdmin reactivates
    LOST --> BLOCKED : Confirmed lost\nPermanent block
    LOST --> STOLEN : Confirmed stolen\nPermanent block
    
    STOLEN --> BLOCKED : Confirmed stolen\nPermanent block
    STOLEN --> [*] : Terminal (permanent)
    
    EXPIRED --> [*] : Terminal\nRequire new card issue
    
    note right of ACTIVE
        Card usable for transactions.
        Limits enforced per transaction.
        PIN required for MANUAL/APP.
    end note
    
    note right of BLOCKED
        All transactions rejected.
        Alert sent to driver + ops.
        Investigation in progress.
    end note
    
    note right of EXPIRED
        Card past expiry_date.
        Cannot be reactivated.
        New card must be issued.
    end note
    
    note right of LOST/STOLEN
        Permanently disabled.
        Transactions rejected.
        Fraud investigation if stolen.
        Replacement card issued.
    end note
```

### Card Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `* → ACTIVE` | Issue card | Provider API response OK, PIN set | `card.Activate(providerResponse)` |
| `ACTIVE → BLOCKED` | Admin blocks | Valid reason (fraud, policy) | `card.Block(adminID, reason)` |
| `ACTIVE → EXPIRED` | Date reached | `expiry_date <= now()` | Auto (daily job) |
| `ACTIVE → LOST` | Report lost | Driver/Admin report | `card.ReportLost(userID)` |
| `ACTIVE → STOLEN` | Report stolen | Driver/Admin report | `card.ReportStolen(userID)` |
| `BLOCKED → ACTIVE` | Unblock | Investigation complete, admin approval | `card.Unblock(adminID)` |
| `LOST → ACTIVE` | Found | Physical card recovered, admin verify | `card.Reactivate(adminID)` |
| `LOST/STOLEN → BLOCKED` | Confirmed | Police report or confirmation | `card.PermanentBlock(adminID)` |
| `ACTIVE → EXPIRED` | Date reached | `expiry_date <= now()` | Auto (daily job) |

---

## FuelReconciliation Status

```mermaid
stateDiagram-v2
    [*] --> MATCHED : Variance ≤ 2%\nAuto-reconcile
    
    MATCHED --> [*] : Final - Ready for accounting
    
    [*] --> VARIANCE : Variance > 2%\nFlag for review
    
    VARIANCE --> INVESTIGATING : Assigned to analyst
    VARIANCE --> MATCHED : Tolerance adjusted\nRe-calculated
    
    INVESTIGATING --> RESOLVED : Root cause found\nCorrection applied
    INVESTIGATING --> VARIANCE : Re-queued\nMore info needed
    
    RESOLVED --> MATCHED : Correction applied\nVariance eliminated
    RESOLVED --> [*] : Final
    
    note right of MATCHED
        Provider = Internal (±2%).
        Ready for accounting close.
        Auto-approved.
    end note
    
    note right of VARIANCE
        Variance > 2%.
        Flagged for review.
        Assigned to analyst.
    end note
    
    note right of INVESTIGATING
        Analyst reviewing.
        Checking: missing txns, duplicates,\nprice differences, timing differences.
        May request provider docs.
    end note
    
    note right of RESOLVED
        Root cause identified.
        Correction: adjust txn, add missing,\nremove duplicate, update price.
        Re-reconcile → MATCHED.
    end note
```

---

## FuelCard Limit Status (Sub-state)

```mermaid
stateDiagram-v2
    [*] --> WITHIN_LIMITS : Normal usage
    
    WITHIN_LIMITS --> DAILY_EXCEEDED : Daily spend > daily_limit
    WITHIN_LIMITS --> MONTHLY_EXCEEDED : Monthly spend > monthly_limit
    
    DAILY_EXCEEDED --> WITHIN_LIMITS : Next day (reset)
    DAILY_EXCEEDED --> BLOCKED : Repeated violations (config)
    
    MONTHLY_EXCEEDED --> WITHIN_LIMITS : Next month (reset)
    MONTHLY_EXCEEDED --> BLOCKED : Repeated violations (config)
    
    BLOCKED --> WITHIN_LIMITS : Admin unblock\nNext period reset
    
    note right of DAILY_EXCEEDED
        Transactions rejected today.
        Alert sent to driver + ops.
        Resets at midnight.
    end note
    
    note right of MONTHLY_EXCEEDED
        Transactions rejected this month.
        Alert sent to driver + ops + admin.
        Resets 1st of month.
    end note
    
    note right of BLOCKED
        All transactions rejected.
        Admin intervention required.
        Reset on period change or manual.
    end note
```

---

## FuelVoucher Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Create voucher
    
    ACTIVE --> USED : Redeem at station\n(Code + PIN)
    ACTIVE --> EXPIRED : Expiry date reached
    ACTIVE --> CANCELLED : Admin cancels\n(Unused)
    
    USED --> [*] : Terminal
    EXPIRED --> [*] : Terminal
    CANCELLED --> [*] : Terminal
    
    note right of ACTIVE
        Valid for redemption.
        Single use only.
        Tracks expiry.
    end note
    
    note right of USED
        Redeemed at station.
        Code marked USED.
        Cannot be reused.
    end note
```

---

## Tank Level Status (Sensor Reading)

```mermaid
stateDiagram-v2
    [*] --> NORMAL : Level > 20%
    
    NORMAL --> LOW : Level ≤ 20%
    NORMAL --> CRITICAL : Level ≤ 5%
    
    LOW --> NORMAL : Refuel detected\nLevel > 20%
    LOW --> CRITICAL : Level drops ≤ 5%
    
    CRITICAL --> LOW : Refuel detected\nLevel > 5%
    CRITICAL --> NORMAL : Full refuel\nLevel > 20%
    
    note right of LOW
        Alert sent to driver + ops.
        "Fuel low - Refuel soon".
        Recommend nearest station.
    end note
    
    note right of CRITICAL
        URGENT alert.
        "Critical fuel - Refuel NOW".
        Block vehicle if < 2%.
        Emergency protocol.
    end note
```

### Tank Level Transitions

| Transition | Trigger | Guard |
|------------|---------|-------|
| `NORMAL → LOW` | Sensor reading ≤ 20% | `level_percent <= 20` |
| `LOW → CRITICAL` | Sensor reading ≤ 5% | `level_percent <= 5` |
| `LOW → NORMAL` | Refuel detected | `level_percent > 20 AND previous <= 20` |
| `CRITICAL → LOW` | Refuel detected | `level_percent > 5 AND previous <= 5` |
| `CRITICAL → NORMAL` | Full refuel | `level_percent > 20 AND previous <= 5` |

---

## Reconciliation Variance Thresholds

| Variance % | Status | Action |
|------------|--------|--------|
| ≤ 1% | MATCHED | Auto-approve |
| 1% - 2% | MATCHED | Auto-approve (warning log) |
| 2% - 5% | VARIANCE | Assign analyst |
| 5% - 10% | VARIANCE | Senior analyst + provider contact |
| > 10% | INVESTIGATING | Immediate escalation, fraud check |

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| FuelTransaction | PENDING → COMPLETED | `fuel_transaction.go` | `Complete()` | `TestTxn_Complete` |
| FuelTransaction | PENDING → DISPUTED | `fuel_transaction.go` | `FlagDispute()` | `TestTxn_FlagDispute` |
| FuelTransaction | COMPLETED → RECONCILED | `fuel_transaction.go` | `Reconcile()` | `TestTxn_Reconcile` |
| FuelTransaction | COMPLETED → DISPUTED | `fuel_transaction.go` | `FlagDispute()` | `TestTxn_PostCompleteDispute` |
| FuelTransaction | DISPUTED → RESOLVED | `fuel_transaction.go` | `Resolve()` | `TestTxn_Resolve` |
| FuelCard | ACTIVE → BLOCKED | `fuel_card.go` | `Block()` | `TestCard_Block` |
| FuelCard | ACTIVE → EXPIRED | `fuel_card.go` | (Auto-job) | `TestCard_AutoExpire` |
| FuelCard | BLOCKED → ACTIVE | `fuel_card.go` | `Unblock()` | `TestCard_Unblock` |
| FuelCard | ACTIVE → LOST/STOLEN | `fuel_card.go` | `ReportLost/Stolen()` | `TestCard_ReportLost` |
| FuelReconciliation | * → MATCHED | `reconciliation.go` | `AutoReconcile()` | `TestReconcile_AutoMatch` |
| FuelReconciliation | * → VARIANCE | `reconciliation.go` | `DetectVariance()` | `TestReconcile_Variance` |
| FuelReconciliation | VARIANCE → RESOLVED | `reconciliation.go` | `Resolve()` | `TestReconcile_Resolve` |
| TankLevel | NORMAL → LOW | `tank_level.go` | `Evaluate()` | `TestTankLevel_Low` |
| TankLevel | LOW → CRITICAL | `tank_level.go` | `Evaluate()` | `TestTankLevel_Critical` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **F-01** | Code allows `DISPUTED → COMPLETED` (skip resolution) | Medium | Add guard `if txn.Status == DISPUTED { return error }` in `Complete()` |
| **F-02** | `RECONCILED` has no outgoing transition (correct) but not validated | Low | Add validation in base entity |
| **F-03** | FuelCard `EXPIRED` can transition to `ACTIVE` in code (re-activate expired) | High | Add guard `if card.Status == EXPIRED { return error }` in `Activate()` |
| **F-04** | TankLevel `CRITICAL → NORMAL` without passing `LOW` (large refuel) | Medium | Allow but log warning; path: CRITICAL → NORMAL (full refuel) |
| **F-05** | Voucher `USED` can be re-used in code (no guard) | Critical | Add guard `if voucher.Status == USED { return error }` in `Redeem()` |

## Related Decisions

- [Fuel Data](data.md) — Schema, Events
- [Fuel Flows](flows.md) — Tanking, Reconciliation, Anomalies
- [Telemetry Flows](../telemetry/flows.md) — Tank sensor integration
- [Maintenance Flows](../maintenance/flows.md) — Anomaly → WO