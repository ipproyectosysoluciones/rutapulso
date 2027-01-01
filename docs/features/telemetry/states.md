---
title: Telemetry — State Machines
owner: telemetry-team
sources:
  - apps/backend-go/internal/telemetry/domain/
  - apps/backend-go/internal/telemetry/application/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Telemetry — State Machines

## Device Status (Device Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> UNREGISTERED : Device created
    
    UNREGISTERED --> ACTIVE : Install + Pair (QR/IMEI)
    UNREGISTERED --> MAINTENANCE : Send for repair
    
    ACTIVE --> INACTIVE : No communication > 24h
    ACTIVE --> MAINTENANCE : Firmware update / Repair
    ACTIVE --> UNREGISTERED : Decommission
    
    INACTIVE --> ACTIVE : Communication restored
    INACTIVE --> MAINTENANCE : Diagnostic needed
    INACTIVE --> UNREGISTERED : Decommission
    
    MAINTENANCE --> ACTIVE : Repair complete + Test
    MAINTENANCE --> INACTIVE : Repair failed
    MAINTENANCE --> UNREGISTERED : Beyond repair
    
    note right of ACTIVE
        Reporting normally.
        Sending readings per config.
        Receiving config updates.
    end note
    
    note right of INACTIVE
        No communication > threshold.
        Alert sent to ops.
        Auto-recovery on next contact.
    end note
    
    note right of MAINTENANCE
        Firmware update or repair.
        Not reporting readings.
        OTA updates possible.
    end note
    
    note right of UNREGISTERED
        Not paired to vehicle.
        Awaiting installation.
        No data ingestion.
    end note
```

### Device Transitions

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `UNREGISTERED → ACTIVE` | Install + Pair | Valid IMEI/ICCID, vehicle assigned, config pushed | `device.Activate(vehicleID, config)` |
| `ACTIVE → INACTIVE` | No comms > 24h | Heartbeat missed > threshold | `device.SetInactive()` (auto-job) |
| `INACTIVE → ACTIVE` | Comms restored | Valid reading received | `device.Activate()` (auto) |
| `ACTIVE → MAINTENANCE` | Firmware update / Repair | OTA initiated or workshop | `device.SetMaintenance(reason)` |
| `MAINTENANCE → ACTIVE` | Test passed | Firmware verified / Repair complete | `device.Activate()` |
| `ACTIVE → UNREGISTERED` | Decommission | Vehicle sold/retired, device removed | `device.Decommission()` |
| `INACTIVE → UNREGISTERED` | Decommission | Vehicle sold/retired | `device.Decommission()` |
| `MAINTENANCE → UNREGISTERED` | Beyond repair | Diagnostics confirm failure | `device.Decommission()` |

---

## Trip Status

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : Ignition ON + Movement > 500m
    
    IN_PROGRESS --> COMPLETED : Ignition OFF + Stopped > 5min
    IN_PROGRESS --> CANCELLED : GPS lost > 10min / Manual cancel
    
    COMPLETED --> [*] : Trip finalized
    CANCELLED --> [*] : Trip discarded
    
    note right of IN_PROGRESS
        Recording readings every 10-30s.
        Tracking distance, events, fuel.
        Building trip metrics.
    end note
    
    note right of COMPLETED
        Calculated: distance, avg/max speed, fuel used.
        Harsh events counted.
        Ready for replay/analysis.
    end note
    
    note right of CANCELLED
        GPS signal lost extended.
        Or manually cancelled.
        Partial data preserved.
    end note
```

### Trip Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `* → IN_PROGRESS` | Ignition ON + Movement > 500m | Device ACTIVE, valid GPS | `trip.Start(vehicleID, position)` |
| `IN_PROGRESS → COMPLETED` | Ignition OFF + Stopped > 5min | Speed = 0, ignition off | `trip.End(position, metrics)` |
| `IN_PROGRESS → CANCELLED` | GPS lost > 10min / Manual | No valid readings > 10min | `trip.Cancel(reason)` |

---

## Alert Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Alert triggered
    
    ACTIVE --> ACKNOWLEDGED : User acknowledges
    ACTIVE --> RESOLVED : Auto-resolved (condition cleared)
    ACTIVE --> DISMISSED : User dismisses
    
    ACKNOWLEDGED --> RESOLVED : Condition cleared
    ACKNOWLEDGED --> ACTIVE : Re-triggered (escalation)
    
    RESOLVED --> ACTIVE : Re-triggered (recurring)
    DISMISSED --> [*] : Terminal
    RESOLVED --> [*] : Terminal
    
    note right of ACTIVE
        Notification sent per severity.
        Escalation timer started.
        Visible in dashboard.
    end note
    
    note right of ACKNOWLEDGED
        User took ownership.
        Escalation paused.
        Timer for resolution.
    end note
    
    note right of RESOLVED
        Condition cleared.
        Auto or manual resolution.
        Closed in dashboard.
    end note
    
    note right of DISMISSED
        User dismissed (false positive).
        No escalation.
        Logged for audit.
    end note
```

### Alert Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `* → ACTIVE` | Rule engine match | Valid rule, threshold crossed | `alert.Fire(deviceID, rule)` |
| `ACTIVE → ACKNOWLEDGED` | User clicks "Acknowledge" | User has permission | `alert.Acknowledge(userID)` |
| `ACTIVE → RESOLVED` | Condition cleared | Rule no longer matches | `alert.AutoResolve()` |
| `ACTIVE → DISMISSED` | User clicks "Dismiss" | User has permission | `alert.Dismiss(userID, reason)` |
| `ACKNOWLEDGED → RESOLVED` | Condition cleared | Rule no longer matches | `alert.AutoResolve()` |
| `ACKNOWLEDGED → ACTIVE` | Re-triggered | Rule matches again, escalation | `alert.ReTrigger()` |
| `RESOLVED → ACTIVE` | Re-triggered | Rule matches again | `alert.ReTrigger()` |

### Escalation Rules

| Severity | Acknowledge SLA | Resolve SLA | Escalation Path |
|----------|-----------------|-------------|-----------------|
| **CRITICAL** | 5 min | 30 min | Driver → Ops Manager → Fleet Owner |
| **WARNING** | 30 min | 4 hours | Driver → Ops Manager |
| **INFO** | 2 hours | 24 hours | Ops Manager |

---

## Geofence Alert Status (Sub-machine)

```mermaid
stateDiagram-v2
    [*] --> MONITORING : Geofence active
    
    MONITORING --> ENTRY_DETECTED : Device enters
    MONITORING --> EXIT_DETECTED : Device exits
    MONITORING --> TIME_INSIDE_EXCEEDED : Max time exceeded
    MONITORING --> OFF_ROUTE_DETECTED : Route deviation
    
    ENTRY_DETECTED --> MONITORING : Alert fired
    EXIT_DETECTED --> MONITORING : Alert fired
    TIME_INSIDE_EXCEEDED --> MONITORING : Alert fired
    OFF_ROUTE_DETECTED --> MONITORING : Alert fired
    
    note right of MONITORING
        Evaluating position every reading.
        Checking polygon/circle/route.
        Generating alerts per config.
    end note
```

---

## Alert Status Transitions Table

| Current State | Event | Next State | Action |
|---------------|-------|------------|--------|
| ACTIVE | User acknowledges | ACKNOWLEDGED | Notify ack, pause escalation |
| ACTIVE | Auto-resolved | RESOLVED | Close alert, log resolution |
| ACTIVE | User dismisses | DISMISSED | Log dismissal, no escalation |
| ACKNOWLEDGED | Condition clears | RESOLVED | Close, log resolution time |
| ACKNOWLEDGED | Re-triggered | ACTIVE | Re-escalate, notify |
| RESOLVED | Re-triggered | ACTIVE | New alert instance |

---

## Device Configuration Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Config created
    
    PENDING --> PUSHED : OTA queued
    PENDING --> FAILED : Validation error
    
    PUSHED --> APPLIED : Device confirms
    PUSHED --> TIMEOUT : No ack > 30min
    PUSHED --> REJECTED : Device rejects
    
    APPLIED --> MONITORING : Config active
    TIMEOUT --> PENDING : Retry (max 3)
    FAILED --> PENDING : Fix + retry
    REJECTED --> PENDING : Fix + retry
    
    MONITORING --> PENDING : New config version
    
    note right of PUSHED
        OTA sent via NATS/MQTT.
        Waiting for device ACK.
        Timeout = 30 min.
    end note
    
    note right of APPLIED
        Device confirmed application.
        Config version incremented.
        Monitoring for drift.
    end note
```

---

## Trip Event Sub-states (Internal)

```mermaid
stateDiagram-v2
    IN_PROGRESS --> IDLING : Speed = 0 > 5min
    IDLING --> IN_PROGRESS : Speed > 0
    
    IN_PROGRESS --> HARSH_BRAKE : Deceleration > threshold
    IN_PROGRESS --> HARSH_ACCEL : Acceleration > threshold
    IN_PROGRESS --> HARSH_CORNER : Lateral G > threshold
    IN_PROGRESS --> SPEEDING : Speed > limit + tolerance
    IN_PROGRESS --> OFF_ROUTE : Position outside corridor
    
    HARSH_BRAKE --> IN_PROGRESS : Event logged
    HARSH_ACCEL --> IN_PROGRESS : Event logged
    HARSH_CORNER --> IN_PROGRESS : Event logged
    SPEEDING --> IN_PROGRESS : Event logged
    OFF_ROUTE --> IN_PROGRESS : Event logged
```

### Driving Event Thresholds (Configurable per Tenant)

| Event | Threshold | Default |
|-------|-----------|---------|
| **Harsh Braking** | Deceleration > X m/s² | -3.5 m/s² |
| **Harsh Acceleration** | Acceleration > X m/s² | 3.0 m/s² |
| **Harsh Corner** | Lateral G > X | 0.4 G |
| **Speeding** | Speed > Limit + X km/h | 10 km/h |
| **Excessive Idling** | Stopped > X minutes | 10 min |

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| Device | UNREGISTERED → ACTIVE | `device.go` | `Activate()` | `TestDevice_Activate` |
| Device | ACTIVE → INACTIVE | `device.go` | `SetInactive()` | `TestDevice_SetInactive` (job) |
| Device | INACTIVE → ACTIVE | `device.go` | `Activate()` | `TestDevice_Reactivate` |
| Device | ACTIVE → MAINTENANCE | `device.go` | `SetMaintenance()` | `TestDevice_SetMaintenance` |
| Device | MAINTENANCE → ACTIVE | `device.go` | `Activate()` | `TestDevice_RepairComplete` |
| Trip | * → IN_PROGRESS | `trip.go` | `Start()` | `TestTrip_Start` |
| Trip | IN_PROGRESS → COMPLETED | `trip.go` | `End()` | `TestTrip_End` |
| Trip | IN_PROGRESS → CANCELLED | `trip.go` | `Cancel()` | `TestTrip_Cancel` |
| Alert | * → ACTIVE | `alert.go` | `Fire()` | `TestAlert_Fire` |
| Alert | ACTIVE → ACKNOWLEDGED | `alert.go` | `Acknowledge()` | `TestAlert_Acknowledge` |
| Alert | ACTIVE → RESOLVED | `alert.go` | `AutoResolve()` | `TestAlert_AutoResolve` |
| Alert | ACTIVE → DISMISSED | `alert.go` | `Dismiss()` | `TestAlert_Dismiss` |
| Alert | ACKNOWLEDGED → RESOLVED | `alert.go` | `AutoResolve()` | `TestAlert_AckThenResolve` |
| Geofence | MONITORING → ENTRY/EXIT | `geofence.go` | `Evaluate()` | `TestGeofence_Evaluate` |
| DeviceConfig | PENDING → PUSHED | `device_config.go` | `Push()` | `TestConfig_Push` |
| DeviceConfig | PUSHED → APPLIED | `device_config.go` | `ConfirmApplied()` | `TestConfig_Apply` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **T-01** | Code allows `DISMISSED → ACTIVE` (re-alert dismissed) | Medium | Add guard `if a.Status == DISMISSED { return error }` |
| **T-02** | `RESOLVED` has no outgoing transition in code (correct) but not validated | Low | Add validation in base entity |
| **T-03** | Geofence `OFF_ROUTE` not implemented in evaluator | High | Add route deviation logic in `Evaluate()` |
| **T-04** | Device `INACTIVE` auto-recovery not implemented (only documented) | High | Add background job checking last_communication |
| **T-05** | Alert escalation timer not implemented (only documented) | High | Add escalation background job with SLA tracking |

## Related Decisions

- [Telemetry Data](data.md) — Schema, Events, Hypertable
- [Telemetry Flows](flows.md) — Ingestion, Processing, Alerts
- [ADR-0004](../../adr/0004-event-sourcing-telemetry.md): Event Sourcing Telemetry
- [Maintenance Flows](../maintenance/flows.md) — DTC → Predictive WO
- [Maintenance States](../maintenance/states.md) — Predictive WO states