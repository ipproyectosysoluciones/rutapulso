---
title: Fuel — Critical Flows
owner: fuel-team
sources:
  - apps/frontend/src/app/features/fuel/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Fuel — Critical Flows

## Flow 1: Fuel Transaction Registration (Manual + Card API + Sensor)

```mermaid
sequenceDiagram
    actor Driver as Driver (Mobile App)
    participant FE as Frontend
    participant API as Fuel API
    participant NATS as NATS
    participant CardAPI as Provider API
    participant TankSensor as Tank Sensor
    participant Inventory as Inventory Service
    
    alt Manual Entry (Driver App)
        Driver->>FE: Enter: station, volume, price, odometer, photo receipt
        FE->>API: POST /fuel/transactions\n{source: MANUAL, ...}
    else Card API (Automatic)
        CardAPI->>API: Webhook /fuel/webhook/card\n{card_id, volume, price, station, time}
        API->>API: Validate card + signature\nCreate transaction (source: CARD_API)
    else Tank Sensor (Telemetry)
        TankSensor->>API: POST /fuel/tank-readings\n{vehicle_id, level_percent, level_liters}
        API->>API: Detect refuel\n(level increase > 5% in < 10min)
        API->>API: Create transaction (source: TANK_SENSOR)
    end
    
    API->>API: Validate:\n- Volume ≤ tank capacity * 1.1\n- Price within market range\n- Odometer ≥ last reading\n- No duplicate (same vehicle/station/time)
    API->>NATS: Publish FuelPurchasedEvent
    API-->>FE: 201 Created {transaction_id}
    
    par Async
        NATS-->>Inventory: FuelPurchasedEvent
        Inventory->>Inventory: Update fuel stock (if station internal)
        NATS-->>Telemetry: FuelPurchasedEvent
        Telemetry->>Telemetry: Validate tank sensor reading\n(level increase ≈ volume * 0.95)
    end
```

### Validation Rules

| Check | Error Code | Condition |
|-------|------------|-----------|
| Volume limit | `ERR_VALIDATION: Volume exceeds tank capacity` | `volume > vehicle.tank_capacity * 1.1` |
| Price range | `ERR_VALIDATION: Price outside market range` | `price < min_price OR price > max_price` (per country/fuel_type) |
| Odometer monotonic | `ERR_VALIDATION: Odometer regression` | `odometer < last_odometer_reading` |
| Duplicate | `ERR_DUPLICATE: Transaction already recorded` | Same vehicle + station + time(±5min) + volume(±5%) |
| Tank sensor validation | `ERR_VALIDATION: Tank sensor mismatch` | `level_increase ≠ volume * 0.95` (±5% vapor loss) |

---

## Flow 2: Fuel Card Management

```mermaid
sequenceDiagram
    actor Admin as Fleet Admin
    participant FE as Frontend
    participant API as Fuel API
    participant Provider as Provider API (Terpel, Primax, etc.)
    participant NATS as NATS
    
    Admin->>FE: Request new card for vehicle/driver
    FE->>API: POST /fuel/cards\n{vehicle_id, driver_id, provider, limits}
    API->>Provider: POST /cards\n{vehicle_id, driver_id, limits}
    Provider-->>API: {card_number, expiry, pin}
    API->>API: Hash PIN\nStore card (masked_number, status: ACTIVE)
    API->>NATS: Publish FuelCardIssuedEvent
    API-->>FE: 201 Created {card_id, masked_number}
    
    par Async
        NATS-->>Comms: FuelCardIssuedEvent
        Comms->>Comms: Notify driver (WhatsApp/Email)\nCard details + PIN (encrypted)
    end
```

### Card Lifecycle Operations

```mermaid
sequenceDiagram
    actor Driver as Driver
    participant FE as Frontend
    participant API as Fuel API
    participant NATS as NATS
    participant Provider as Provider API
    
    Driver->>FE: Report lost card
    FE->>API: PATCH /fuel/cards/{id}/lost
    API->>Provider: POST /cards/{id}/block
    Provider-->>API: {status: BLOCKED}
    API->>API: Update card status → LOST
    API->>NATS: Publish FuelCardStatusChangedEvent
    API-->>FE: 200 OK
    
    par Async
        NATS-->>Comms: Status change
        Comms->>Comms: Notify ops + driver
        NATS-->>Provider: Block confirmed
    end
```

### PIN Management

```go
// PIN never stored in plaintext
func (s *CardService) SetPIN(ctx context.Context, cardID uuid.UUID, pin string) error {
    // 1. Validate PIN format (4-6 digits)
    if !pinRegex.MatchString(pin) {
        return errors.NewValidationError("PIN must be 4-6 digits")
    }
    
    // 2. Hash with argon2
    hash, err := argon2.Hash(pin)
    if err != nil {
        return err
    }
    
    // 3. Update card
    return s.cardRepo.UpdatePINHash(ctx, cardID, hash)
}

func (s *CardService) VerifyPIN(ctx context.Context, cardID uuid.UUID, pin string) (bool, error) {
    card, err := s.cardRepo.GetByID(ctx, cardID)
    if err != nil { return false, err }
    
    return argon2.Verify(card.PINHash, pin), nil
}
```

---

## Flow 3: Provider Integration & Reconciliation

### Provider Integration Types

| Provider | Integration Type | Schedule | Data Format |
|----------|------------------|----------|-------------|
| **Terpel** | REST API | Real-time webhook | JSON |
| **Primax** | SFTP | Daily 06:00 | CSV |
| **Shell** | Email Parser | On receipt | PDF/CSV attachment |
| **YPF** | REST API | Real-time webhook | JSON |
| **Raízen** | SFTP | Daily 07:00 | CSV |
| **Copec** | REST API | Real-time webhook | JSON |

### Reconciliation Job (Daily 06:00)

```mermaid
sequenceDiagram
    participant Job as Cron Job (06:00)
    participant API as Fuel API
    participant Provider as Provider Adapter
    participant NATS as NATS
    participant Finance as Finance Service
    
    Job->>Provider: Fetch statements (period: yesterday)
    Provider-->>Job: {transactions[], summary}
    
    Job->>API: POST /fuel/reconciliation\n{provider_id, period_start, period_end, provider_txs[]}
    API->>API: Match provider txns ↔ Internal txns\n- By: card_id + time(±5min) + volume(±5%) + amount(±1%)\n- Categories: MATCHED, MISSING_INTERNAL, MISSING_PROVIDER, AMOUNT_MISMATCH, DUPLICATE
    
    alt Variance ≤ 2%
        API->>API: Status → MATCHED
        API->>NATS: Publish ReconciliationCompletedEvent
    else Variance > 2%
        API->>API: Status → VARIANCE
        API->>NATS: Publish ReconciliationVarianceEvent
    end
    
    API-->>Job: {reconciliation_id, status, variance, discrepancies[]}
    
    par Async
        NATS-->>Finance: ReconciliationCompletedEvent
        Finance->>Finance: Update accounts (matched)
        NATS-->>Comms: Variance alert (if > 2%)
        Comms->>Comms: Alert analyst (Slack/Email/WhatsApp)
    end
```

### Matching Algorithm

```go
func (r *ReconciliationService) MatchTransactions(ctx context.Context, providerTxs []ProviderTxn, internalTxs []InternalTxn) ReconciliationResult {
    matched := make(map[string]bool)
    discrepancies := []Discrepancy{}
    
    for _, ptx := range providerTxs {
        // Find best match
        bestMatch := r.findBestMatch(ptx, internalTxs)
        
        if bestMatch == nil {
            discrepancies = append(discrepancies, Discrepancy{
                Type:        "MISSING_INTERNAL",
                ProviderTxn: ptx,
                Reason:      "No matching internal transaction",
            })
            continue
        }
        
        // Compare amounts
        amountDiff := math.Abs(ptx.Amount - bestMatch.Amount)
        if amountDiff > bestMatch.Amount * 0.01 { // > 1%
            discrepancies = append(discrepancies, Discrepancy{
                Type:            "AMOUNT_MISMATCH",
                ProviderTxn:     ptx,
                InternalTxn:     bestMatch,
                Difference:      amountDiff,
                Reason:          "Amount difference > 1%",
            })
        }
        
        matched[bestMatch.ID] = true
    }
    
    // Check for unmatched internal transactions
    for _, itx := range internalTxs {
        if !matched[itx.ID] {
            discrepancies = append(discrepancies, Discrepancy{
                Type:         "MISSING_PROVIDER",
                InternalTxn:  itx,
                Reason:       "Internal transaction not in provider statement",
            })
        }
    }
    
    variance := r.calculateVariance(providerTxs, internalTxs, discrepancies)
    
    return ReconciliationResult{
        Status:        r.determineStatus(variance),
        Variance:      variance,
        Discrepancies: discrepancies,
    }
}
```

### Variance Thresholds

| Variance % | Status | Action |
|------------|--------|--------|
| ≤ 1% | MATCHED | Auto-approve |
| 1% - 2% | MATCHED | Auto-approve (warning log) |
| 2% - 5% | VARIANCE | Assign analyst |
| 5% - 10% | VARIANCE | Senior analyst + provider contact |
| > 10% | INVESTIGATING | Immediate escalation, fraud check |

---

## Flow 4: Fuel Efficiency Calculation & Anomaly Detection

```mermaid
sequenceDiagram
    participant Job as Daily Job (06:00)
    participant API as Fuel API
    participant NATS as NATS
    participant Maintenance as Maintenance Service
    participant Comms as Communications
    
    Job->>API: Calculate efficiency for all vehicles
    API->>API: For each vehicle:\n- Get last 3 fuel transactions\n- Calculate km/l (odometer_diff / volume)\n- Compare with: vehicle baseline, type average, driver average
    
    loop Per Vehicle
        alt Efficiency < 80% baseline
            API->>NATS: Publish ConsumptionAnomalyEvent\n{vehicle_id, anomaly: LOW_EFFICIENCY, current: X, baseline: Y}
            NATS-->>Maintenance: ConsumptionAnomalyEvent
            Maintenance->>Maintenance: Create predictive WO\n(Priority: HIGH)
        else Efficiency drop > 15% vs last 3
            API->>NATS: Publish ConsumptionAnomalyEvent\n{anomaly: SUDDEN_DROP}
            NATS-->>Comms: Alert driver + ops
        else Efficiency OK
            API->>API: Update baseline (rolling average)
        end
    end
    
    par Async
        NATS-->>Comms: Anomaly alerts
        Comms->>Comms: Multi-channel notification
    end
```

### Efficiency Calculation

```go
func (e *EfficiencyCalculator) CalculateEfficiency(ctx context.Context, vehicleID uuid.UUID) (*EfficiencyResult, error) {
    // 1. Get last 3 completed fuel transactions
    txns, err := e.txnRepo.GetLastCompleted(ctx, vehicleID, 3)
    if err != nil || len(txns) < 2 {
        return nil, errors.New("insufficient_transactions")
    }
    
    // 2. Calculate km/l for each interval
    var efficiencies []float64
    for i := 1; i < len(txns); i++ {
        km := txns[i].Odometer - txns[i-1].Odometer
        liters := txns[i].Volume
        if liters > 0 {
            efficiencies = append(efficiencies, km/liters)
        }
    }
    
    // 3. Weighted average (recent weighted more)
    currentEfficiency := weightedAverage(efficiencies, []float64{0.5, 0.3, 0.2})
    
    // 4. Get baselines
    vehicleBaseline := e.getVehicleBaseline(ctx, vehicleID)
    typeBaseline := e.getTypeBaseline(ctx, vehicleType)
    driverBaseline := e.getDriverBaseline(ctx, vehicleID)
    
    return &EfficiencyResult{
        Current:        currentEfficiency,
        VehicleBaseline: vehicleBaseline,
        TypeBaseline:   typeBaseline,
        DriverBaseline: driverBaseline,
        DeviationPct:   (currentEfficiency - vehicleBaseline) / vehicleBaseline * 100,
    }, nil
}
```

### Anomaly Types

| Anomaly | Condition | Severity | Action |
|---------|-----------|----------|--------|
| **Low Efficiency** | Current < 80% vehicle baseline | HIGH | Create predictive WO, alert driver/ops |
| **Sudden Drop** | Current < 85% last 3-txn avg | CRITICAL | Immediate alert, schedule inspection |
| **Improving** | Current > 110% baseline | INFO | Log, update baseline |
| **Card vs Sensor Mismatch** | Card txn volume ≠ Tank sensor Δ | WARNING | Flag for review, audit card |

---

## Flow 5: Fuel Theft Detection (Tank Sensor + Card Correlation)

```mermaid
sequenceDiagram
    participant Telemetry as Telemetry Service
    participant NATS as NATS
    participant Fuel as Fuel Service
    participant Comms as Communications
    participant Security as Security Team
    
    Telemetry->>Telemetry: Detect fuel drop > 10% in 5min\n(vehicle stopped, ignition off)
    Telemetry->>NATS: Publish FuelTheftSuspectedEvent\n{vehicle_id, fuel_drop_pct, timestamp, position}
    NATS-->>Fuel: FuelTheftSuspectedEvent
    Fuel->>Fuel: Correlate with card transactions\n(No card txn in ±10min?)
    
    alt No card transaction = THEFT
        Fuel->>NATS: Publish FuelTheftConfirmedEvent
        NATS-->>Comms: FuelTheftConfirmedEvent
        Comms->>Comms: CRITICAL alert\nDriver + Ops + Security + Police
        NATS-->>Security: FuelTheftConfirmedEvent
        Security->>Security: Dispatch / GPS tracking
    else Card transaction found = LEGIT
        Fuel->>NATS: Publish FuelDropLegitimateEvent
        NATS-->>Comms: Info alert (large consumption)
    end
```

### Theft Detection Algorithm

```go
func (t *TheftDetector) Detect(ctx context.Context, reading domain.TelemetryReading) error {
    // 1. Only check when vehicle stopped
    if reading.Speed > 0 || reading.IgnitionOn {
        return nil
    }
    
    // 2. Get last tank reading
    lastTank, err := t.tankRepo.GetLastReading(ctx, reading.VehicleID)
    if err != nil { return nil }
    
    // 3. Calculate drop
    dropPercent := (lastTank.LevelPercent - reading.FuelLevel) / lastTank.LevelPercent * 100
    if dropPercent < 10 { // < 10% drop
        return nil
    }
    
    // 4. Check time window (5 minutes)
    timeDiff := reading.Timestamp.Sub(lastTank.ReadingTime)
    if timeDiff > 5*time.Minute {
        return nil
    }
    
    // 5. Check for card transaction in ±10min window
    hasCardTxn, err := t.fuelClient.HasTransactionInWindow(ctx, reading.VehicleID, 
        reading.Timestamp.Add(-10*time.Minute), reading.Timestamp.Add(10*time.Minute))
    if err != nil { return err }
    
    if !hasCardTxn {
        // THEFT CONFIRMED
        return t.publishTheftConfirmed(ctx, reading, dropPercent)
    }
    
    // LEGITIMATE - large consumption (generator, heater, etc.)
    return t.publishDropLegitimate(ctx, reading, dropPercent)
}
```

---

## Flow 6: Tank Level Monitoring & Low Fuel Alerts

```mermaid
sequenceDiagram
    participant Sensor as Tank Sensor
    participant Telemetry as Telemetry Ingestion
    participant NATS as NATS
    participant Fuel as Fuel Service
    participant Comms as Communications
    
    Sensor->>Telemetry: POST /tank-readings\n{vehicle_id, level_percent, level_liters}
    Telemetry->>Telemetry: Store reading\nEvaluate thresholds
    
    alt Level ≤ 20% (LOW)
        Telemetry->>NATS: Publish TankLevelLowEvent
        NATS-->>Fuel: TankLevelLowEvent
        Fuel->>Fuel: Create alert\nRecommend nearest station
        NATS-->>Comms: Multi-channel alert
    else Level ≤ 5% (CRITICAL)
        Telemetry->>NATS: Publish TankLevelCriticalEvent
        NATS-->>Fuel: TankLevelCriticalEvent
        Fuel->>Fuel: URGENT alert + Block vehicle if < 2%
        NATS-->>Comms: URGENT (SMS + Call + Push)
    end
    
    par Async
        NATS-->>Maintenance: Tank level trend
        Maintenance->>Maintenance: Predict refuel schedule
    end
```

### Threshold Configuration (per Vehicle Type)

| Vehicle Type | LOW Threshold | CRITICAL Threshold | BLOCK Threshold |
|--------------|---------------|-------------------|-----------------|
| **Heavy Truck** | 20% | 5% | 2% |
| **Light Truck** | 15% | 3% | 1% |
| **NPR** | 15% | 3% | 1% |
| **Stake** | 20% | 5% | 2% |

---

## Flow 7: Voucher Redemption

```mermaid
sequenceDiagram
    actor Driver as Driver
    participant Station as Fuel Station
    participant API as Fuel API
    participant NATS as NATS
    participant Comms as Communications
    
    Driver->>Station: Present voucher code + PIN
    Station->>API: POST /fuel/vouchers/redeem\n{code, pin, vehicle_id, volume}
    API->>API: Validate voucher\n- Code exists, ACTIVE\n- PIN matches\n- Not expired\n- Volume ≤ voucher value
    API->>API: Create fuel transaction (source: VOUCHER)\nUpdate voucher → USED
    API->>NATS: Publish VoucherRedeemedEvent
    API-->>Station: 200 OK {transaction_id, remaining_balance}
    
    par Async
        NATS-->>Comms: VoucherRedeemedEvent
        Comms->>Comms: Notify driver + admin
    end
```

### Voucher Validation

```go
func (v *VoucherService) Redeem(ctx context.Context, code, pin string, vehicleID uuid.UUID, volume float64) (*domain.FuelTransaction, error) {
    // 1. Get voucher
    voucher, err := v.voucherRepo.GetByCode(ctx, code)
    if err != nil { return nil, errors.NewNotFoundError("Voucher") }
    
    // 2. Validate status
    if voucher.Status != VoucherStatusActive {
        return nil, errors.NewConflictError("Voucher not active")
    }
    
    // 3. Validate PIN
    if !v.VerifyPIN(voucher, pin) {
        return nil, errors.NewValidationError("Invalid PIN")
    }
    
    // 4. Validate expiry
    if time.Now().After(voucher.ExpiryDate) {
        return nil, errors.NewConflictError("Voucher expired")
    }
    
    // 5. Validate volume
    if volume > voucher.Value {
        return nil, errors.NewValidationError("Volume exceeds voucher value")
    }
    
    // 6. Create transaction + mark voucher used
    return v.db.Transaction(ctx, func(tx *sql.Tx) error {
        txn := domain.FuelTransaction{
            TenantID:       voucher.TenantID,
            VehicleID:      vehicleID,
            FuelType:       "DIESEL", // from station
            Volume:         volume,
            UnitPrice:      0, // voucher covers
            TotalAmount:    0,
            PaymentMethod:  "VOUCHER",
            Source:         "VOUCHER",
            Status:         "COMPLETED",
        }
        
        if err := txnRepo.Create(tx, txn); err != nil { return err }
        return voucherRepo.UpdateStatus(tx, voucher.ID, VoucherStatusUsed)
    })
}
```

---

## Flow 8: Fuel Reports & Analytics

### Report Types

| Report | Frequency | Audience | Key Metrics |
|--------|-----------|----------|-------------|
| **Daily Fuel Summary** | Daily 07:00 | Ops Manager | Total volume, cost, transactions, anomalies |
| **Vehicle Efficiency** | Weekly | Fleet Manager | km/l by vehicle, driver, route, trend |
| **Card Utilization** | Monthly | Finance | Spend by card, limit usage, blocked cards |
| **Provider Reconciliation** | Monthly | Accounting | Variance, discrepancies, resolved |
| **Theft/Anomaly Report** | Monthly | Security | Theft attempts, false positives, recoveries |
| **Efficiency Trends** | Quarterly | Fleet Owner | Fleet-wide trends, benchmarking, ROI |

### API Endpoints

```go
// GET /api/v1/fuel/reports/efficiency
// Query: vehicle_id, driver_id, date_from, date_to, group_by (vehicle|driver|route)
// Response: {vehicle_id, avg_km_per_l, baseline, deviation_pct, trend}

// GET /api/v1/fuel/reports/consumption
// Query: vehicle_id, fuel_type, date_from, date_to
// Response: {total_volume, total_cost, avg_price, by_station, by_fuel_type}

// GET /api/v1/fuel/reports/reconciliation
// Query: provider_id, period_start, period_end
// Response: {matched_count, variance_pct, discrepancies[], status}
```

---

## Related Decisions

- [Fuel Data](data.md) — Schema, Events
- [Fuel States](states.md) — Transaction, Card, Reconciliation states
- [Telemetry Flows](../telemetry/flows.md) — Tank sensor integration
- [Maintenance Flows](../maintenance/flows.md) — Anomaly → WO
- [Inventory Flows](../inventory/flows.md) — Internal station stock