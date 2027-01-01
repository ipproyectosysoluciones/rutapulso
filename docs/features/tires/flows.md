---
title: Tires — Critical Flows
owner: tires-team
sources:
  - apps/frontend/src/app/features/tires/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Tires — Critical Flows

## Flow 1: Pressure Reading (TPMS + Manual)

```mermaid
sequenceDiagram
    participant TPMS as TPMS Sensor
    participant Telemetry as Telemetry Ingestion
    participant NATS as NATS
    participant Tires as Tires Service
    participant Comms as Communications
    participant Maintenance as Maintenance Service
    
    alt TPMS Automatic
        TPMS->>Telemetry: POST /tires/pressure\n{tire_id, pressure_psi, pressure_kpa, temp_c, source: TPMS}
    else Manual (Driver App)
        Driver->>App: Enter pressure (gauge calibrated)
        App->>Telemetry: POST /tires/pressure\n{tire_id, pressure_psi, pressure_kpa, temp_c, source: MANUAL}
    end
    
    Telemetry->>Telemetry: Validate bounds\n(0-200 PSI, -40 to 100°C)
    Telemetry->>NATS: Publish PressureCheckedEvent
    NATS-->>Tires: PressureCheckedEvent
    Tires->>Tires: Evaluate status\n(NORMAL/LOW/CRITICAL/HIGH/OVERHEAT)
    Tires->>NATS: Publish PressureStatusChangedEvent
    
    alt Status = LOW/CRITICAL/HIGH/OVERHEAT
        NATS-->>Comms: Pressure alert
        Comms->>Comms: Multi-channel notification
        NATS-->>Maintenance: Pressure alert
        Maintenance->>Maintenance: Create predictive WO if CRITICAL
    end
```

### Pressure Evaluation Logic

```go
func (p *PressureService) EvaluateStatus(reading domain.PressureReading) domain.PressureStatus {
    target := p.getTargetPressure(reading.TireID)
    deviation := (reading.PressurePSI - target) / target * 100
    
    switch {
    case reading.PressurePSI < target * 0.8:
        return domain.PressureStatusCriticalLow
    case reading.PressurePSI < target * 0.9:
        return domain.PressureStatusLow
    case reading.PressurePSI > target * 1.1:
        return domain.PressureStatusHigh
    case reading.TemperatureC > 80:
        return domain.PressureStatusOverheat
    default:
        return domain.PressureStatusNormal
    }
}
```

### Target Pressure Configuration

```sql
-- tpms_targets table (per tenant, vehicle_type, position_type, load_condition)
INSERT INTO tpms_targets (tenant_id, vehicle_type, position_type, load_condition, target_psi, target_kpa, min_psi, max_psi) VALUES
-- Heavy truck, steer axle, loaded
('tenant-uuid', 'HEAVY', 'STEER', 'LOADED', 120, 827, 108, 132),
-- Heavy truck, drive axle, loaded
('tenant-uuid', 'HEAVY', 'DRIVE', 'LOADED', 110, 758, 99, 121),
-- Heavy truck, trailer, loaded
('tenant-uuid', 'HEAVY', 'TRAILER', 'LOADED', 100, 689, 90, 110),
-- Light truck, steer, loaded
('tenant-uuid', 'LIGHT', 'STEER', 'LOADED', 80, 552, 72, 88),
-- Light truck, drive, loaded
('tenant-uuid', 'LIGHT', 'DRIVE', 'LOADED', 75, 517, 68, 83);
```

---

## Flow 2: Manual Pressure Reading (Driver App)

```mermaid
sequenceDiagram
    actor Driver as Driver
    participant App as Mobile App
    participant API as Tires API
    participant NATS as NATS
    participant Tires as Tires Service
    
    Driver->>App: Open "Tire Pressure" screen
    App->>API: GET /tires/vehicle/{id}/positions\n(targets, current readings)
    API-->>App: {positions: [{code, tire_id, target_psi, current_psi, status}]}
    App-->>Driver: Show targets + current + status
    
    Driver->>App: Select position → Enter pressure (calibrated gauge)
    App->>API: POST /tires/pressure\n{tire_id, pressure_psi, pressure_kpa, temp_c, source: MANUAL}
    API->>API: Validate (0-200 PSI, -40 to 100°C)
    API->>NATS: Publish PressureCheckedEvent
    API-->>App: 201 Created {status, deviation_pct}
    App-->>Driver: Show result + deviation % + recommendation
```

### Manual Entry Validation

```go
func (m *ManualPressureValidator) Validate(input ManualPressureInput) error {
    // 1. Gauge calibration check
    if input.GaugeCalibrationDate == nil || input.GaugeCalibrationDate.Add(1*year).Before(time.Now()) {
        return errors.NewValidationError("Gauge calibration expired (>1 year)")
    }
    
    // 2. Pressure bounds
    if input.PressurePSI < 0 || input.PressurePSI > 200 {
        return errors.NewValidationError("Pressure must be 0-200 PSI")
    }
    
    // 3. Temperature bounds
    if input.TemperatureC < -40 || input.TemperatureC > 100 {
        return errors.NewValidationError("Temperature must be -40 to 100°C")
    }
    
    // 4. Deviation warning (not blocking)
    target := m.getTargetPressure(input.TireID)
    deviation := (input.PressurePSI - target) / target * 100
    if math.Abs(deviation) > 20 {
        log.Warn("Large deviation", "tire", input.TireID, "deviation_pct", deviation)
    }
    
    return nil
}
```

---

## Flow 3: Pressure Alert & Escalation

```mermaid
sequenceDiagram
    participant Tires as Tires Service
    participant NATS as NATS
    participant Comms as Communications
    participant Driver as Driver (App)
    participant Ops as Operations Manager
    participant Security as Security Team
    
    Tires->>Tires: Detect CRITICAL_LOW pressure
    Tires->>NATS: Publish PressureCriticalAlertEvent
    
    par Immediate
        NATS-->>Comms: PressureCriticalAlertEvent
        Comms->>Driver: Push + SMS + Call (CRITICAL)
        Comms->>Ops: Push + Email
        Comms->>Security: Push (if theft suspected)
    end
    
    Driver->>App: Receives CRITICAL alert
    App->>App: Show "CRITICAL: Tire FL pressure 78 PSI (target 110 PSI)\nRISK OF BLOWOUT - STOP SAFELY"
    
    par Escalation (if no ack in 10 min)
        NATS-->>Comms: Escalation trigger
        Comms->>Ops: Call + Push
        Comms->>Security: Push (theft check)
    end
```

### Alert Templates by Severity

| Severity | Channels | Template |
|----------|----------|----------|
| **CRITICAL_LOW** | Push + SMS + Call + WhatsApp | "🚨 CRITICAL: Tire {{position}} pressure {{pressure}} PSI (target {{target}} PSI). RISK OF BLOWOUT. STOP SAFELY NOW." |
| **LOW** | Push + WhatsApp + Email | "⚠️ LOW: Tire {{position}} pressure {{pressure}} PSI (target {{target}} PSI). Check at next stop." |
| **HIGH** | Push + WhatsApp | "⚠️ HIGH: Tire {{position}} pressure {{pressure}} PSI (target {{target}} PSI). Deflate at next stop." |
| **OVERHEAT** | Push + SMS + Call | "🔥 OVERHEAT: Tire {{position}} temp {{temp}}°C. RISK OF SEPARATION. STOP IMMEDIATELY." |

---

## Flow 4: Twin Tire Differential Monitoring

```mermaid
sequenceDiagram
    participant Tires as Tires Service
    participant NATS as NATS
    participant Comms as Communications
    
    Tires->>Tires: On pressure reading\nCheck twin differential
    Tires->>Tires: diff = |pressure_left - pressure_right|
    
    alt diff > 5 PSI
        Tires->>NATS: Publish TwinDifferentialAlertEvent
        NATS-->>Comms: TwinDifferentialAlertEvent
        Comms->>Driver: Push + WhatsApp\n"⚠️ Twin imbalance: L {{L}} PSI vs R {{R}} PSI (diff {{diff}} PSI). Check for leak."
        NATS-->>Maintenance: TwinDifferentialAlertEvent
        Maintenance->>Maintenance: Create predictive WO\n(Priority: HIGH)
    end
```

---

## Flow 2: Tire Rotation

```mermaid
sequenceDiagram
    actor Mechanic as Mechanic
    participant App as Mobile/Desktop App
    participant API as Tires API
    participant NATS as NATS
    participant Inventory as Inventory Service
    
    Mechanic->>App: Open "Rotation Due" queue
    App->>API: GET /tires/vehicles/{id}/rotation-due
    API-->>App: {vehicle_id, odometer, last_rotation_km, interval_km, pattern}
    
    Mechanic->>App: Start rotation
    App->>API: POST /tires/rotations\n{vehicle_id, pattern, odometer, mechanic_id}
    API->>API: Validate vehicle exists\nGet current tire positions
    API->>API: Create rotation record (status: IN_PROGRESS)
    API->>NATS: Publish RotationStartedEvent
    API-->>App: 201 Created {rotation_id}
    
    Mechanic->>App: For each tire → Select new position
    App->>API: PUT /tires/rotations/{id}/positions\n{tire_id: new_position_code}
    API->>API: Update tire.position_id\nValidate tire.type matches position.type
    
    Mechanic->>App: Complete rotation
    App->>API: PATCH /tires/rotations/{id}/complete\n{mechanic_signature, notes}
    API->>API: Update rotation → COMPLETED\nUpdate all tire.position_id
    API->>NATS: Publish RotationCompletedEvent
    API-->>App: 200 OK
    
    par Async
        NATS-->>Inventory: RotationCompletedEvent
        Inventory->>Inventory: Update tire positions in stock
        NATS-->>Maintenance: RotationCompletedEvent
        Maintenance->>Maintenance: Update next rotation due\n(odometer + interval)
    end
```

### Rotation Patterns

| Pattern | Description | Vehicle Types |
|---------|-------------|---------------|
| **X** | Standard cross (FL↔RR, FR↔RL) | 4x2, 6x4 |
| **CROSS** | Modified cross (FL↔RL, FR↔RR) | 6x4, 8x4 |
| **SIDE_TO_SIDE** | Same axle swap (FL↔FR, RL↔RR) | All |
| **FRONT_TO_BACK** | Front tires to rear, rear to front | 4x2 |
| **CUSTOM** | User-defined mapping | All |

### Position Validation

```go
func (r *RotationService) ValidatePositionChange(tire *domain.Tire, newPosition *domain.TirePosition) error {
    // 1. Type compatibility
    if tire.Type != newPosition.PositionType {
        return errors.NewValidationError(
            fmt.Sprintf("Tire type %s cannot be mounted on %s position", 
                tire.Type, newPosition.PositionType))
    }
    
    // 2. Twin pairing
    if newPosition.IsTwin {
        twinPos := r.getTwinPosition(newPosition.Code)
        twinTire := r.getTireAtPosition(twinPos)
        if twinTire != nil && twinTire.Brand != tire.Brand {
            log.Warn("Twin brand mismatch", "position", newPosition.Code, "twin", twinPos.Code)
        }
    }
    
    // 3. Load capacity
    if tire.LoadIndex < newPosition.MinLoadIndex {
        return errors.NewValidationError("Tire load index insufficient for position")
    }
    
    return nil
}
```

---

## Flow 3: Tread Depth Measurement & Retread Trigger

```mermaid
sequenceDiagram
    participant Mechanic as Mechanic
    participant App as Mobile App
    participant API as Tires API
    participant NATS as NATS
    participant Maintenance as Maintenance Service
    
    Mechanic->>App: Measure tread depth (laser/gauge)
    App->>API: POST /tires/tread-depth\n{tire_id, depth_mm, location, method}
    API->>API: Record reading\nEvaluate tread status
    
    alt Depth ≤ 3mm (REPLACE_SOON)
        API->>NATS: Publish TreadDepthLowEvent
        NATS-->>Maintenance: TreadDepthLowEvent
        Maintenance->>Maintenance: Create predictive WO\nType: RETREAD, Priority: HIGH
        NATS-->>Comms: Alert driver + ops
    else Depth ≤ 1.6mm (ILLEGAL)
        API->>NATS: Publish TreadDepthIllegalEvent
        NATS-->>Comms: URGENT alert (SMS + Call)
        NATS-->>Fleet: Block vehicle
    end
    
    API-->>App: 201 Created {status, recommendation}
```

### Tread Depth Evaluation

```go
func (t *TreadDepthService) EvaluateStatus(depthMM float64) domain.TreadDepthStatus {
    switch {
    case depthMM <= 1.6:
        return domain.TreadDepthStatusIllegal
    case depthMM <= 3.0:
        return domain.TreadDepthStatusReplaceSoon
    case depthMM <= 4.0:
        return domain.TreadDepthStatusWorn
    case depthMM <= 6.0:
        return domain.TreadDepthStatusFair
    default:
        return domain.TreadDepthStatusGood
    }
}
```

### Retread Trigger Flow

```mermaid
sequenceDiagram
    participant Maintenance as Maintenance Service
    participant API as Tires API
    participant NATS as NATS
    participant Retreader as External Retreader
    
    Maintenance->>Maintenance: Daily check: tread ≤ 3mm & retread_count < 3
    Maintenance->>API: POST /tires/{id}/retread\n{retreader_id, expected_date}
    API->>API: Create retread record (status: SENT_FOR_RETREAD)
    API->>NATS: Publish RetreadSentEvent
    
    par Async
        NATS-->>Retreader: RetreadSentEvent (email/API)
        Retreader->>Retreader: Receive tire, inspect casing
    end
    
    Retreader->>API: POST /tires/retreads/{id}/receive\n{casing_condition: OK|DAMAGED}
    
    alt Casing OK
        API->>API: Update retread → IN_PROGRESS
        NATS-->>Retreader: Confirm start
    else Casing Damaged
        API->>API: Update retread → FAILED
        NATS-->>Maintenance: RetreadFailedEvent
        Maintenance->>Maintenance: Warranty claim or Scrap
    end
    
    Retreader->>API: POST /tires/retreads/{id}/complete\n{tread_depth_after, cost, warranty_id}
    API->>API: Update retread → COMPLETED
    API->>NATS: Publish RetreadCompletedEvent
    NATS-->>Maintenance: RetreadCompletedEvent
    Maintenance->>Maintenance: Update tire.retread_count, tread_depth
```

### Retread Cost Tracking

```go
type RetreadCost struct {
    RetreadCost     decimal.Decimal  // Cost of retread
    CasingValue     decimal.Decimal  // Residual casing value
    TotalCost       decimal.Decimal  // RetreadCost - CasingValue
    TreadDepthAfter float64          // mm
    WarrantyMonths  int              // Warranty period
}

func (r *RetreadService) CalculateCostPerKm(tireID uuid.UUID) (float64, error) {
    tire, err := r.tireRepo.GetByID(tireID)
    if err != nil { return 0, err }
    
    totalCost := tire.PurchaseCost
    for _, retread := range tire.Retreads {
        totalCost = totalCost.Add(retread.Cost)
    }
    // Add repair costs
    repairs, _ := r.repairRepo.GetTotalCost(tireID)
    totalCost = totalCost.Add(repairs)
    
    totalKm := tire.TotalKm
    if totalKm == 0 {
        return 0, nil
    }
    
    return float64(totalCost.Div(decimal.NewFromFloat(totalKm))), nil
}
```

---

## Flow 4: Tire Scrap & Disposal

```mermaid
sequenceDiagram
    participant Mechanic as Mechanic
    participant App as Mobile App
    participant API as Tires API
    participant NATS as NATS
    participant Inventory as Inventory Service
    participant Finance as Finance Service
    
    Mechanic->>App: Scrap tire (blowout, damage, max retreads)
    App->>API: POST /tires/{id}/scrap\n{reason, odometer, photos[]}
    API->>API: Validate tire status\nUpdate tire → SCRAPPED
    API->>NATS: Publish TireScrappedEvent
    API-->>App: 200 OK
    
    par Async
        NATS-->>Inventory: TireScrappedEvent
        Inventory->>Inventory: Remove from stock\nUpdate available count
        NATS-->>Finance: TireScrappedEvent
        Finance->>Finance: Finalize cost analysis\nUpdate depreciation
        NATS-->>Compliance: TireScrappedEvent
        Compliance->>Compliance: Environmental disposal record
    end
```

### Scrap Reasons & Accounting

| Reason | Code | Accounting Treatment |
|--------|------|---------------------|
| **Blowout** | BLOWOUT | Accelerated depreciation, insurance claim |
| **Sidewall Damage** | SIDEWALL_DAMAGE | Write-off, no retread possible |
| **Max Retreads Reached** | MAX_RETREADS | Normal lifecycle end |
| **Tread ≤ 1.6mm** | LEGAL_LIMIT | Compliance write-off |
| **Manufacturing Defect** | DEFECT | Warranty claim to manufacturer |
| **Casing Rejected** | CASING_REJECTED | Retreader warranty claim |

---

## Flow 5: Tire Cost Analysis & Brand Ranking

```mermaid
sequenceDiagram
    participant Job as Monthly Job (01st 02:00)
    participant API as Tires API
    participant NATS as NATS
    participant Analytics as Analytics Service
    
    Job->>API: POST /tires/analytics/calculate-costs
    API->>API: For each active tire:\n- total_cost = purchase + retreads + repairs\n- cost_per_km = total_cost / total_km\n- avg_km_per_retread\n- retreads_in_period
    API->>API: Update tire_cost_analysis table
    API->>NAT: Publish CostAnalysisCompletedEvent
    
    Job->>API: POST /tires/analytics/rank-brands
    API->>API: For each brand/model (sample ≥ 10):\n- avg_km_per_tire\n- avg_cost_per_km\n- avg_retreads\n- failure_rate
    API->>API: Update tire_brand_ranking table
    API->>NATS: Publish BrandRankingUpdatedEvent
    
    par Async
        NATS-->>Analytics: CostAnalysisCompletedEvent
        Analytics->>Analytics: Update dashboards, alerts
        NATS-->>Comms: BrandRankingUpdatedEvent
        Comms->>Comms: Notify fleet manager (monthly report)
    end
```

### Cost Analysis Metrics

```go
type TireCostMetrics struct {
    TireID              uuid.UUID
    TotalCost           decimal.Decimal  // purchase + retreads + repairs
    TotalKm             float64
    CostPerKm           decimal.Decimal  // TotalCost / TotalKm
    AvgKmPerRetread     float64
    RetreadCount        int
    RepairCount         int
    CurrentCPM          decimal.Decimal  // Current cost per mile
    BenchmarkCPM        decimal.Decimal  // Fleet average for same type
    DeviationPct        float64          // (Current - Benchmark) / Benchmark
}
```

### Alert Thresholds

| Metric | Warning Threshold | Critical Threshold | Action |
|--------|-------------------|-------------------|--------|
| **Cost/km** | > 120% fleet avg | > 150% fleet avg | Alert fleet manager, investigate brand |
| **Failure Rate** | > 2% | > 5% | Investigate brand/model, consider ban |
| **Retread Failure** | > 10% | > 25% | Investigate retreader, warranty claim |
| **Premature Wear** | < 80% expected km | < 60% expected km | Check alignment, pressure, load |

---

## Flow 6: Tire Inventory & Procurement

```mermaid
sequenceDiagram
    participant Job as Daily Job (06:00)
    participant API as Tires API
    participant NATS as NATS
    participant Inventory as Inventory Service
    participant Procurement as Procurement Service
    
    Job->>API: Check stock levels per tenant
    API->>API: For each tire size/type:\navailable = physical - reserved\nIf available < min_stock → Trigger reorder
    
    alt Reorder Needed
        API->>Procurement: Create purchase request\n{size, type, quantity, urgency}
        Procurement->>Procurement: Get quotes from 3 suppliers\nCompare: price, lead time, quality
        Procurement->>Procurement: Auto-approve if < $5k\nElse → Approval workflow
        Procurement->>NATS: Publish PurchaseOrderCreatedEvent
    end
    
    par Async
        NATS-->>Inventory: PurchaseOrderCreatedEvent
        Inventory->>Inventory: Update expected receipts
    end
```

### Stock Levels by Criticality

| Criticality | Min Stock | Max Stock | Reorder Lead Time | Action |
|-------------|-----------|-----------|-------------------|--------|
| **CRITICAL** (steer, common sizes) | 20 | 50 | 7 days | Auto-reorder at min |
| **HIGH** (drive, trailer) | 10 | 30 | 14 days | Auto-reorder at min |
| **NORMAL** | 5 | 20 | 30 days | Manual review |
| **LOW** (specialty, rare) | 2 | 10 | 30 days | Manual order |

---

## Flow 7: Tire Analytics Dashboard Data Flow

```mermaid
flowchart LR
    subgraph Sources["Data Sources"]
        Tires[Tires DB]
        Readings[Pressure Readings]
        Rotations[Rotation History]
        Retreads[Retread Records]
        Costs[Cost Analysis]
    end
    
    subgraph Processing["Analytics Engine"]
        Agg[Aggregation Jobs\nDaily/Monthly]
        KPI[KPI Calculation\nCost/km, km/retread, failure rate]
        Rank[Brand Ranking\nSample ≥ 10]
        Alert[Alert Engine\nThresholds]
    end
    
    subgraph Consumers["Consumers"]
        Dash[Dashboard\nReal-time + Historical]
        Report[Reports\nPDF/Excel scheduled]
        API[REST API\nAd-hoc queries]
        Alert[Alerting\nMulti-channel]
    end
    
    Sources --> Agg
    Agg --> KPI
    KPI --> Rank
    Rank --> Alert
    
    KPI --> Dash
    KPI --> Report
    KPI --> API
    Alert --> Alert
```

### Key Dashboard Metrics

| Metric | Refresh | Visualization | Alert |
|--------|---------|---------------|-------|
| **Fleet Pressure Health** | Real-time | Gauge (Normal/Low/Critical %) | > 5% Critical |
| **Tread Depth Distribution** | Daily | Histogram (Good/Fair/Worn/Illegal %) | > 2% Illegal |
| **Rotation Compliance** | Daily | % Due vs Overdue | > 10% Overdue |
| **Retread Pipeline** | Daily | Count by stage (Sent/In Progress/Completed) | > 5 Failed |
| **Cost/km Trend** | Monthly | Line chart (fleet avg vs brand avg) | > 120% avg |
| **Brand Performance** | Monthly | Table (km/tire, cost/km, retreads, failures) | Failure > 5% |

---

## Related Decisions

- [Tires Data](data.md) — Schema, TPMS Targets, Events
- [Tires States](states.md) — Tire, Pressure, Tread, Rotation states
- [Telemetry Flows](../telemetry/flows.md) — TPMS ingestion
- [Maintenance Flows](../maintenance/flows.md) — Rotation/Retread triggers
- [ADR-0004](../../adr/0004-event-sourcing-telemetry.md): Event Sourcing Telemetry