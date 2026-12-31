---
title: Tires — State Machines
owner: tires-team
sources:
  - apps/frontend/src/app/features/tires/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Tires — State Machines

## Tire Status (Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> IN_STOCK : Receive new tire
    
    IN_STOCK --> NEW : Assign to vehicle position
    IN_STOCK --> SCRAPPED : Damage on receipt\nQuality reject
    
    NEW --> IN_USE : Mount on vehicle\nAssign position
    NEW --> IN_STOCK : Unmount (return to stock)
    NEW --> SCRAPPED : Damage during mount
    
    IN_USE --> RETREADED_1 : Retread #1\n(Tread depth ≤ 3mm)
    IN_USE --> IN_STOCK : Unmount (rotation, vehicle change)
    IN_USE --> SCRAPPED : Damage / Blowout\nSidewall damage
    
    RETREADED_1 --> IN_USE : Mount after retread
    RETREADED_1 --> IN_STOCK : Return to stock
    RETREADED_1 --> RETREADED_2 : Retread #2
    RETREADED_1 --> SCRAPPED : Retread failed
    
    RETREADED_2 --> IN_USE : Mount after retread #2
    RETREADED_2 --> IN_STOCK : Return to stock
    RETREADED_2 --> RETREADED_3 : Retread #3
    RETREADED_2 --> SCRAPPED : Retread failed
    
    RETREADED_3 --> IN_USE : Mount after retread #3
    RETREADED_3 --> IN_STOCK : Return to stock
    RETREADED_3 --> SCRAPPED : Max retreads reached\nTread ≤ 1.6mm
    
    SCRAPPED --> [*] : Terminal
    
    note right of NEW
        Brand new tire.
        Full tread depth.
        Mounted on vehicle.
    end note
    
    note right of IN_USE
        Active on vehicle.
        TPMS monitoring active.
        Rotation scheduled.
    end note
    
    note right of RETREADED_1/2/3
        Retreaded tire.
        Tread depth restored.
        Retread count tracked.
        Max 3 retreads.
    end note
    
    note right of IN_STOCK
        Available for assignment.
        Stored properly.
        Rotation candidate.
    end note
    
    note right of SCRAPPED
        End of life.
        Disposed/recycled.
        Cost analysis finalized.
    end note
```

### Tire Transitions

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `IN_STOCK → NEW` | Mount on vehicle | Valid position, tire.type matches position.type | `tire.Mount(vehicleID, positionID)` |
| `NEW → IN_USE` | Vehicle starts | Vehicle status ACTIVE, position assigned | `tire.StartUse(odometer)` |
| `IN_USE → IN_STOCK` | Unmount | Tire removed from vehicle | `tire.Unmount(odometer, reason)` |
| `IN_USE → RETREADED_1` | Retread #1 | Tread depth ≤ 3mm, retread_count = 0 | `tire.SendForRetread(retreaderID)` |
| `RETREADED_1 → IN_USE` | Retread complete | Retread passed QC, tread restored | `tire.CompleteRetread(treadDepth, cost)` |
| `RETREADED_1 → RETREADED_2` | Retread #2 | Tread depth ≤ 3mm, retread_count = 1 | `tire.SendForRetread(retreaderID)` |
| `RETREADED_2 → RETREADED_3` | Retread #3 | Tread depth ≤ 3mm, retread_count = 2 | `tire.SendForRetread(retreaderID)` |
| `RETREADED_3 → SCRAPPED` | Max retreads | retread_count = 3 OR tread ≤ 1.6mm | `tire.Scrap(reason, odometer)` |
| `IN_USE → SCRAPPED` | Damage/Blowout | Sidewall damage, puncture irreparable | `tire.Scrap(reason, odometer)` |
| `NEW/IN_USE/RETREADED_* → SCRAPPED` | Quality reject | Manufacturing defect, QC fail | `tire.Scrap(reason, odometer)` |

---

## Pressure Reading Status

```mermaid
stateDiagram-v2
    [*] --> NORMAL : Reading recorded\nPressure within targets
    
    NORMAL --> LOW : Pressure < 90% target
    NORMAL --> CRITICAL_LOW : Pressure < 80% target
    NORMAL --> HIGH : Pressure > 110% target
    NORMAL --> OVERHEAT : Temperature > 80°C
    
    LOW --> NORMAL : Pressure restored ≥ 90%
    LOW --> CRITICAL_LOW : Pressure drops < 80%
    LOW --> HIGH : Over-inflation correction
    
    CRITICAL_LOW --> LOW : Pressure restored 80-90%
    CRITICAL_LOW --> NORMAL : Pressure restored ≥ 90%
    
    HIGH --> NORMAL : Pressure corrected ≤ 110%
    OVERHEAT --> NORMAL : Temperature ≤ 80°C
    
    note right of NORMAL
        Pressure within 90-110% target.
        Temperature normal.
        TPMS reporting normally.
    end note
    
    note right of LOW
        Pressure 80-90% target.
        Alert sent to driver + ops.
        Recommend check at next stop.
    end note
    
    note right of CRITICAL_LOW
        Pressure < 80% target.
        URGENT alert.
        Risk of blowout.
        Immediate action required.
    end note
    
    note right of HIGH
        Pressure > 110% target.
        Alert sent.
        Risk of uneven wear.
        Recommend deflate at next stop.
    end note
    
    note right of OVERHEAT
        Temperature > 80°C.
        Risk of separation.
        Immediate inspection needed.
    end note
```

### Pressure Status Transitions

| Transition | Trigger | Guard |
|------------|---------|-------|
| `NORMAL → LOW` | Reading recorded | `pressure < target * 0.9 AND pressure >= target * 0.8` |
| `NORMAL → CRITICAL_LOW` | Reading recorded | `pressure < target * 0.8` |
| `NORMAL → HIGH` | Reading recorded | `pressure > target * 1.1` |
| `NORMAL → OVERHEAT` | Reading recorded | `temperature > 80°C` |
| `LOW → NORMAL` | Reading recorded | `pressure >= target * 0.9` |
| `LOW → CRITICAL_LOW` | Reading recorded | `pressure < target * 0.8` |
| `CRITICAL_LOW → LOW` | Reading recorded | `pressure >= target * 0.8 AND pressure < target * 0.9` |
| `CRITICAL_LOW → NORMAL` | Reading recorded | `pressure >= target * 0.9` |
| `HIGH → NORMAL` | Reading recorded | `pressure <= target * 1.1` |
| `OVERHEAT → NORMAL` | Reading recorded | `temperature <= 80°C` |

### Twin Tire Differential Alert

```mermaid
stateDiagram-v2
    [*] --> NORMAL : Twin pressures\nDifference ≤ 5 PSI
    
    NORMAL --> DIFFERENTIAL_ALERT : Difference > 5 PSI
    
    DIFFERENTIAL_ALERT --> NORMAL : Difference ≤ 5 PSI
    
    note right of DIFFERENTIAL_ALERT
        Twin pressure imbalance.
        Risk of uneven wear.
        Alert driver + mechanic.
        Check for leak/valve issue.
    end note
```

---

## Tread Depth Status

```mermaid
stateDiagram-v2
    [*] --> GOOD : Depth ≥ 6mm\n(8/32")
    
    GOOD --> FAIR : Depth 4-6mm\n(5-8/32")
    GOOD --> WORN : Depth 3-4mm\n(4-5/32")
    
    FAIR --> WORN : Depth 3-4mm
    FAIR --> REPLACE_SOON : Depth 3-4mm
    
    WORN --> REPLACE_SOON : Depth 3mm (4/32")
    WORN --> LEGAL_LIMIT : Depth 2-3mm
    
    REPLACE_SOON --> LEGAL_LIMIT : Depth 2-3mm
    REPLACE_SOON --> ILLEGAL : Depth ≤ 1.6mm (2/32")
    
    LEGAL_LIMIT --> ILLEGAL : Depth ≤ 1.6mm
    
    ILLEGAL --> [*] : Must replace immediately
    
    note right of GOOD
        Optimal performance.
        Full traction.
        Normal wear rate.
    end note
    
    note right of FAIR
        Moderate wear.
        Plan rotation/retread.
        Monitor closely.
    end note
    
    note right of WORN
        Significant wear.
        Plan replacement/retread.
        Monitor daily.
    end note
    
    note right of REPLACE_SOON
        3mm threshold reached.
        Schedule retread/replacement.
        Alert driver + ops.
    end note
    
    note right of LEGAL_LIMIT
        At legal minimum (1.6mm / 2/32").
        Must replace at next stop.
        Compliance risk.
    end note
    
    note right of ILLEGAL
        Below legal minimum.
        Vehicle OUT OF SERVICE.
        Immediate replacement required.
        Compliance violation.
    end note
```

### Tread Depth Thresholds

| Status | Depth (mm) | Depth (32nds) | Action |
|--------|------------|---------------|--------|
| **GOOD** | ≥ 6mm | ≥ 8/32" | Normal monitoring |
| **FAIR** | 4-6mm | 5-8/32" | Plan rotation/retread |
| **WORN** | 3-4mm | 4-5/32" | Schedule retread/replacement |
| **REPLACE_SOON** | 3mm | 4/32" | Schedule immediately |
| **LEGAL_LIMIT** | 1.6-3mm | 2-4/32" | Must replace at next stop |
| **ILLEGAL** | ≤ 1.6mm | ≤ 2/32" | Vehicle OUT OF SERVICE |

---

## Rotation Status

```mermaid
stateDiagram-v2
    [*] --> DUE : KM since last rotation ≥ interval\n(Default 20,000 km)
    
    DUE --> IN_PROGRESS : Mechanic starts rotation
    DUE --> OVERDUE : KM > interval + 5,000 km
    
    IN_PROGRESS --> COMPLETED : All tires rotated\nPositions updated
    IN_PROGRESS --> PARTIAL : Some tires rotated\n(Partial due to damage)
    
    OVERDUE --> IN_PROGRESS : Mechanic starts
    OVERDUE --> COMPLETED : Late rotation done
    
    PARTIAL --> COMPLETED : Remaining tires rotated
    COMPLETED --> [*] : Next interval starts
    
    note right of DUE
        Rotation scheduled.
        Appears in mechanic queue.
        Alert sent to ops.
    end note
    
    note right of OVERDUE
        Past due + 5,000 km.
        URGENT alert.
        Risk of uneven wear.
        Escalation to fleet manager.
    end note
```

---

## Retread Status

```mermaid
stateDiagram-v2
    [*] --> SENT_FOR_RETREAD : Tire sent to retreader
    
    SENT_FOR_RETREAD --> IN_PROGRESS : Retreader received\nStarted work
    SENT_FOR_RETREAD --> FAILED : Retreader rejected\n(Casing damage)
    
    IN_PROGRESS --> COMPLETED : Retread passed QC\nTread depth restored
    IN_PROGRESS --> FAILED : QC failed\n(Casing separation, etc.)
    
    COMPLETED --> [*] : Ready for mount
    FAILED --> [*] : Scrap or warranty claim
    
    note right of SENT_FOR_RETREAD
        At retreader facility.
        Casing inspection pending.
        Expected completion date.
    end note
    
    note right of IN_PROGRESS
        Retreading in progress.
        Buffing, building, curing.
        Expected completion date.
    end note
    
    note right of COMPLETED
        Retread passed QC.
        Tread depth restored.
        Warranty issued.
        Ready for mount.
    end note
    
    note right of FAILED
        Casing rejected.
        Warranty claim if applicable.
        Tire → SCRAPPED or WARRANTY_CLAIM.
    end note
```

### Retread Transitions

| Transition | Trigger | Guard |
|------------|---------|-------|
| `* → SENT_FOR_RETREAD` | Send to retreader | Tread ≤ 3mm, retread_count < 3 |
| `SENT_FOR_RETREAD → IN_PROGRESS` | Retreader starts | Casing inspection passed |
| `IN_PROGRESS → COMPLETED` | QC passed | Tread depth ≥ new spec, balance OK |
| `IN_PROGRESS → FAILED` | QC failed | Casing damage, separation, balance fail |
| `COMPLETED → IN_USE` | Mount on vehicle | Retread warranty active |
| `FAILED → SCRAPPED` | Confirmed | No warranty or claim denied |
| `FAILED → WARRANTY_CLAIM` | Claim filed | Retreader warranty valid |

---

## Tire Cost Analysis Status (Periodic)

```mermaid
stateDiagram-v2
    [*] --> CALCULATING : Periodic job runs
    
    CALCULATING --> COMPLETED : Analysis done\nCost/km calculated
    CALCULATING --> FAILED : Data insufficient\n(Error logged)
    
    COMPLETED --> [*] : Report generated
    FAILED --> [*] : Alert analyst
    
    note right of COMPLETED
        cost_per_km = (purchase + retreads + repairs) / total_km
        Ranking updated.
        Alerts if cost_per_km > threshold.
    end note
```

---

## Brand/Model Ranking Status

```mermaid
stateDiagram-v2
    [*] --> CALCULATING : Monthly job runs
    
    CALCULATING --> COMPLETED : Rankings updated
    CALCULATING --> FAILED : Sample size < 10\n(Error logged)
    
    COMPLETED --> [*] : Dashboard updated
    FAILED --> [*] : Alert analyst
    
    note right of COMPLETED
        avg_km_per_tire, avg_cost_per_km,\navg_retreads, failure_rate calculated.
        Sample size ≥ 10 required.
        Published to dashboard.
    end note
```

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| Tire | IN_STOCK → NEW | `tire.go` | `Mount()` | `TestTire_Mount` |
| Tire | NEW → IN_USE | `tire.go` | `StartUse()` | `TestTire_StartUse` |
| Tire | IN_USE → IN_STOCK | `tire.go` | `Unmount()` | `TestTire_Unmount` |
| Tire | IN_USE → RETREADED_1 | `tire.go` | `SendForRetread()` | `TestTire_SendForRetread` |
| Tire | RETREADED_1 → IN_USE | `tire.go` | `CompleteRetread()` | `TestTire_CompleteRetread` |
| Tire | RETREADED_1 → RETREADED_2 | `tire.go` | `SendForRetread()` | `TestTire_SecondRetread` |
| Tire | RETREADED_2 → RETREADED_3 | `tire.go` | `SendForRetread()` | `TestTire_ThirdRetread` |
| Tire | RETREADED_3 → SCRAPPED | `tire.go` | `Scrap()` | `TestTire_MaxRetreads` |
| Tire | IN_USE → SCRAPPED | `tire.go` | `Scrap()` | `TestTire_ScrapDamage` |
| PressureReading | NORMAL → LOW | `pressure_reading.go` | `EvaluateStatus()` | `TestPressure_Low` |
| PressureReading | NORMAL → CRITICAL_LOW | `pressure_reading.go` | `EvaluateStatus()` | `TestPressure_CriticalLow` |
| PressureReading | NORMAL → HIGH | `pressure_reading.go` | `EvaluateStatus()` | `TestPressure_High` |
| PressureReading | NORMAL → OVERHEAT | `pressure_reading.go` | `EvaluateStatus()` | `TestPressure_Overheat` |
| Rotation | DUE → IN_PROGRESS | `rotation.go` | `Start()` | `TestRotation_Start` |
| Rotation | IN_PROGRESS → COMPLETED | `rotation.go` | `Complete()` | `TestRotation_Complete` |
| Retread | SENT → IN_PROGRESS | `retread.go` | `StartRetread()` | `TestRetread_Start` |
| Retread | IN_PROGRESS → COMPLETED | `retread.go` | `Complete()` | `TestRetread_Complete` |
| Retread | IN_PROGRESS → FAILED | `retread.go` | `Fail()` | `TestRetread_Fail` |
| TreadDepth | GOOD → FAIR | `tread_depth.go` | `Evaluate()` | `TestTreadDepth_Fair` |
| TreadDepth | FAIR → WORN | `tread_depth.go` | `Evaluate()` | `TestTreadDepth_Worn` |
| TreadDepth | WORN → REPLACE_SOON | `tread_depth.go` | `Evaluate()` | `TestTreadDepth_ReplaceSoon` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **TR-01** | Code allows `SCRAPPED → IN_USE` (re-mount scrapped tire) | High | Add guard `if tire.Status == SCRAPPED { return error }` in all mount/start methods |
| **TR-02** | `OVERHEAT` has no auto-recovery to `NORMAL` in code (only documented) | Medium | Add auto-transition when temp ≤ 80°C |
| **TR-03** | Twin differential alert not implemented in status evaluator | High | Add twin pressure comparison in `EvaluateStatus()` |
| **TR-04** | Retread `FAILED` can transition to `COMPLETED` in code | High | Add guard `if retread.Status == FAILED { return error }` in `Complete()` |
| **TR-05** | Rotation `OVERDUE` not auto-escalating (only documented) | Medium | Add escalation background job |

## Related Decisions

- [Tires Data](data.md) — Schema, Events, TPMS Targets
- [Tires Flows](flows.md) — Pressure monitoring, Rotation, Retread flows
- [Telemetry Flows](../telemetry/flows.md) — TPMS ingestion
- [Maintenance Flows](../maintenance/flows.md) — Rotation/Retread triggers
- [ADR-0004](../../adr/0004-event-sourcing-telemetry.md): Event Sourcing Telemetry