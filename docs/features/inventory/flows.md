---
title: Inventory — Critical Flows
owner: inventory-team
sources:
  - apps/backend-go/internal/inventory/application/
  - apps/frontend/src/app/features/inventory/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Inventory — Critical Flows

## Flow 1: Purchase Requisition & Reorder Automation

```mermaid
sequenceDiagram
    participant Job as Daily Job (06:00)
    participant API as Inventory API
    participant NATS as NATS
    participant Procurement as Procurement Service
    participant Supplier as Supplier Portal
    
    Job->>API: Check stock levels across all warehouses
    API->>API: For each part/warehouse:\navailable = physical - reserved\nif available <= reorder_point → Trigger reorder
    
    alt Reorder Needed
        API->>Procurement: Create purchase requisition\n{part_id, warehouse_id, qty_needed, urgency}
        Procurement->>Procurement: Get quotes from 3+ suppliers\nCompare: price, lead time, quality score
        Procurement->>Procurement: Auto-approve if < $5k\nElse → Approval workflow
        Procurement->>NAT: Publish PurchaseOrderCreatedEvent
    end
    
    par Async
        NATS-->>Supplier: PO notification (email/portal/API)
        NATS-->>Inventory: Update expected receipts
    end
```

### Reorder Logic

```go
func (r *ReorderService) CheckReorder(ctx context.Context) error {
    // 1. Get all parts with stock tracking
    parts, err := r.partRepo.GetPartsWithStockTracking(ctx)
    if err != nil { return err }
    
    for _, part := range parts {
        for _, stock := range part.StockLevels {
            available := stock.PhysicalQty - stock.ReservedQty
            
            // Check reorder point
            if available <= part.ReorderPoint {
                // Calculate order quantity
                qty := r.calculateOrderQty(part, stock, available)
                
                // Create requisition
                req := &PurchaseRequisition{
                    PartID:       part.ID,
                    WarehouseID:  stock.WarehouseID,
                    Quantity:     qty,
                    Urgency:      r.determineUrgency(available, part.ReorderPoint),
                    RequestedBy:  "AUTO_REORDER",
                }
                
                if err := r.requisitionRepo.Create(ctx, req); err != nil {
                    log.Error("Failed to create requisition", err)
                    continue
                }
                
                // Publish event for async processing
                r.eventPub.Publish(ctx, ReorderTriggeredEvent{
                    PartID:      part.ID,
                    WarehouseID: stock.WarehouseID,
                    CurrentQty:  available,
                    ReorderPoint: part.ReorderPoint,
                    RequestedQty: qty,
                })
            }
        }
    }
    return nil
}

func (r *ReorderService) calculateOrderQty(part *domain.Part, stock *domain.StockLevel, available int) int {
    // Economic Order Quantity (EOQ) or max - available
    if part.ReorderQuantity > 0 {
        return part.ReorderQuantity
    }
    
    // Fallback: max_stock - available (rounded to reorder_qty multiple)
    needed := part.MaxStock - available
    if part.ReorderQuantity > 0 {
        return ((needed + part.ReorderQuantity - 1) / part.ReorderQuantity) * part.ReorderQuantity
    }
    return needed
}
```

---

## Flow 2: Purchase Order Creation & Approval

```mermaid
sequenceDiagram
    actor Req as Requester (Auto or Manual)
    participant FE as Frontend
    participant API as Inventory API
    participant NATS as NATS
    participant Approver as Approver
    participant Supplier as Supplier
    
    Req->>FE: Create PO (lines: part, qty, warehouse)
    FE->>API: POST /purchase-orders\n{supplier_id, warehouse_id, lines[], priority}
    API->>API: Validate lines (part exists, qty > 0)\nCreate PO (status: DRAFT)
    API-->>FE: 201 Created {po_id}
    
    FE->>FE: Review → Submit
    FE->>API: PATCH /purchase-orders/{id}/submit
    API->>API: Validate → SUBMITTED
    API->>NATS: Publish POSubmittedEvent
    
    Approver->>FE: Review PO
    FE->>API: PATCH /purchase-orders/{id}/approve
    API->>API: Validate approver permissions\nCheck budget availability\nCreate reservations for lines\nStatus → APPROVED
    API->>NATS: Publish POApprovedEvent
    
    par Async
        NATS-->>Supplier: PO notification (email/portal/API)
        NATS-->>Inventory: Update expected receipts
    end
```

### Approval Workflow

```go
func (p *POService) Approve(ctx context.Context, poID uuid.UUID, approverID uuid.UUID) error {
    po, err := p.poRepo.GetByID(ctx, poID)
    if err != nil { return err }
    
    if po.Status != POStatusSubmitted {
        return errors.NewConflictError("PO must be SUBMITTED to approve")
    }
    
    // 1. Check approver permissions
    if !p.authz.CanApprovePO(ctx, approverID, po.TenantID, po.TotalAmount) {
        return errors.NewForbiddenError("Insufficient approval authority")
    }
    
    // 2. Check budget availability
    if !p.budgetSvc.HasBudget(ctx, po.TenantID, po.TotalAmount) {
        return errors.NewConflictError("Insufficient budget")
    }
    
    // 3. Create reservations for each line
    for _, line := range po.Lines {
        err := p.inventorySvc.ReserveStock(ctx, line.PartID, line.WarehouseID, line.QuantityOrdered)
        if err != nil {
            return errors.Wrap(err, "reserve stock for line")
        }
    }
    
    // 4. Update PO status
    po.Status = POStatusApproved
    po.ApprovedBy = &approverID
    po.ApprovedAt = time.Now().UTC()
    
    return p.poRepo.Update(ctx, po)
}
```

---

## Flow 3: PO Receipt & 3-Way Matching

```mermaid
sequenceDiagram
    actor Receiver as Warehouse Receiver
    participant FE as Frontend (Mobile/Desktop)
    participant API as Inventory API
    participant NATS as NATS
    participant Finance as Finance Service
    
    Receiver->>FE: Scan PO barcode / Select PO
    FE->>API: GET /purchase-orders/{id}/receipt-lines
    API-->>FE: Lines with (ordered, received, pending)
    
    Receiver->>FE: For each line → Scan barcode → Enter qty + lot/serial
    FE->>API: POST /purchase-orders/{id}/receipt\n{lines: [{po_line_id, qty, lot, serial, expiry}]}
    
    API->>API: Validate (qty ≤ pending, lot/serial if tracked)
    API->>API: For each line:
        - Create StockMovement (RECEIPT)
        - Update StockLevel (physical + available)
        - Release reservation (qty_received)
        - Update POLine (qty_received)
    API->>API: Update PO status (PARTIAL_RECEIVED / RECEIVED)
    API->>NATS: Publish StockReceivedEvent
    API-->>FE: 201 Created {receipt_id}
    
    par Async
        NATS-->>Finance: StockReceivedEvent
        Finance->>Finance: 3-way match (PO + Receipt + Invoice)
        NATS-->>Inventory: Update expected receipts
        NATS-->>Comms: Notify requester (items received)
    end
```

### 3-Way Matching Logic

```go
func (m *MatchingService) ThreeWayMatch(ctx context.Context, invoice *domain.Invoice) (*MatchResult, error) {
    // 1. Find PO for this invoice
    po, err := m.poRepo.GetByNumber(ctx, invoice.PONumber)
    if err != nil { return nil, err }
    
    // 2. Get receipts for this PO
    receipts, err := m.receiptRepo.GetByPO(ctx, po.ID)
    if err != nil { return nil, err }
    
    // 3. Match: PO Line ↔ Receipt Line ↔ Invoice Line
    var discrepancies []Discrepancy
    
    for _, invLine := range invoice.Lines {
        poLine := po.FindLine(invLine.POLineNumber)
        receiptLine := receipts.FindLine(invLine.POLineNumber)
        
        if poLine == nil {
            discrepancies = append(discrepancies, Discrepancy{
                Type: "INVOICE_LINE_NO_PO", InvoiceLine: invLine,
            })
            continue
        }
        
        if receiptLine == nil {
            discrepancies = append(discrepancies, Discrepancy{
                Type: "INVOICE_NO_RECEIPT", InvoiceLine: invLine,
            })
            continue
        }
        
        // Quantity match
        if invLine.Quantity != receiptLine.QuantityReceived {
            discrepancies = append(discrepancies, Discrepancy{
                Type: "QTY_MISMATCH", InvoiceLine: invLine,
                Expected: receiptLine.QuantityReceived, Actual: invLine.Quantity,
            })
        }
        
        // Price match (within tolerance)
        priceDiff := math.Abs(invLine.UnitPrice - poLine.UnitPrice)
        if priceDiff > poLine.UnitPrice * 0.02 { // 2% tolerance
            discrepancies = append(discrepancies, Discrepancy{
                Type: "PRICE_MISMATCH", InvoiceLine: invLine,
                POPrice: poLine.UnitPrice, InvoicePrice: invLine.UnitPrice,
            })
        }
    }
    
    status := "MATCHED"
    if len(discrepancies) > 0 {
        if m.hasCriticalDiscrepancy(discrepancies) {
            status = "REJECTED"
        } else {
            status = "VARIANCE"
        }
    }
    
    return &MatchResult{
        Status:        status,
        Discrepancies: discrepancies,
    }, nil
}
```

---

## Flow 4: Inter-Warehouse Transfer

```mermaid
sequenceDiagram
    actor Requester as Requester (Workshop/Manager)
    participant FE as Frontend
    participant API as Inventory API
    participant NATS as NATS
    participant SourceWH as Source Warehouse
    participant DestWH as Dest Warehouse
    
    Requester->>FE: Create transfer\n{from_wh, to_wh, lines: [{part_id, qty}]}
    FE->>API: POST /transfers\n{from_warehouse_id, to_warehouse_id, lines[]}
    API->>API: Validate source has available qty\nCreate transfer (status: PENDING)
    API-->>FE: 201 Created {transfer_id}
    
    Requester->>FE: Source warehouse prepares shipment
    SourceWH->>FE: Ship items → Scan each item
    FE->>API: POST /transfers/{id}/ship\n{lines: [{part_id, qty, lot, serial}]}
    API->>API: Create StockMovement (TRANSFER_OUT)\nUpdate source stock (available -= qty)
    API->>NAT: Publish TransferShippedEvent
    API-->>FE: 200 OK
    
    DestWH->>FE: Receive shipment → Scan/verify
    FE->>API: POST /transfers/{id}/receive\n{lines: [{part_id, qty, lot, serial}]}
    API->>API: Create StockMovement (TRANSFER_IN)\nUpdate dest stock (physical += qty)
    API->>API: Update transfer → RECEIVED
    API->>NAT: Publish TransferReceivedEvent
    API-->>FE: 200 OK
```

### Transfer Validation

```go
func (t *TransferService) ValidateShipment(ctx context.Context, transferID uuid.UUID, lines []ShipmentLine) error {
    transfer, err := t.transferRepo.GetByID(ctx, transferID)
    if err != nil { return err }
    
    if transfer.Status != TransferStatusPending {
        return errors.NewConflictError("Transfer not in PENDING status")
    }
    
    for _, line := range lines {
        // Check source has available qty
        stock, err := t.stockRepo.Get(ctx, transfer.FromWarehouseID, line.PartID)
        if err != nil { return err }
        
        available := stock.PhysicalQty - stock.ReservedQty
        if line.Quantity > available {
            return errors.NewConflictError(
                fmt.Sprintf("Insufficient stock for part %s: available %d, requested %d",
                    line.PartID, available, line.Quantity))
        }
        
        // Validate lot/serial if tracked
        part, _ := t.partRepo.GetByID(ctx, line.PartID)
        if part.TrackByLot && line.LotNumber == "" {
            return errors.NewValidationError("Lot number required")
        }
        if part.TrackBySerial && len(line.SerialNumbers) != line.Quantity {
            return errors.NewValidationError("Serial numbers required for all units")
        }
    }
    
    return nil
}
```

---

## Flow 5: Cycle Count (ABC Classification)

```mermaid
sequenceDiagram
    participant Job as Scheduler (Daily 06:00)
    participant API as Inventory API
    participant Counter as Counter (Mobile App)
    participant Analyst as Inventory Analyst
    participant Manager as Warehouse Manager
    
    Job->>API: Generate cycle counts per ABC policy
    API->>API: For each warehouse:
        - Class A: Monthly (last count > 30 days)
        - Class B: Quarterly (last count > 90 days)
        - Class C: Semi-annual (last count > 180 days)
    API->>API: Create CycleCount (status: PLANNED)
    API->>NAT: Publish CycleCountScheduledEvent
    
    par Async
        NATS-->>Counter: CycleCountScheduledEvent
        Counter->>Counter: Schedule counts
    end
    
    Counter->>App: Open assigned count
    Counter->>App: Blind count (no system qty shown)
    Counter->>App: Enter counted qty per line
    App->>API: POST /cycle-counts/{id}/lines/{line_id}/count\n{counted_qty}
    API->>API: Calculate variance
    API->>API: If |variance| ≤ tolerance → MATCHED
    API->>API: If |variance| > tolerance → VARIANCE
    API-->>App: Result
    
    alt Variance found
        API->>Analyst: Assign variance line
        Analyst->>App: Investigate (recount, check movements, damages)
        
        alt Root cause: Miscount
            Analyst->>Counter: Request recount
            Counter->>App: Re-enter count
        else Root cause: Theft/Damage
            Analyst->>System: Post adjustment (ADJUSTMENT_OUT)
            Analyst->>System: Create incident report
        end
    end
    
    Manager->>App: Review & Approve
    App->>API: PATCH /cycle-counts/{id}/approve
    API->>API: Post adjustments to stock
    API->>API: CycleCount → COMPLETED
```

### Cycle Count Scheduling (ABC)

| Class | Criteria | Frequency | Tolerance |
|-------|----------|-----------|-----------|
| **A** | Top 20% value, high velocity | Monthly | ±1% |
| **B** | Next 30% value, med velocity | Quarterly | ±2% |
| **C** | Bottom 50% value, low velocity | Semi-annual | ±5% |

### Count Process

```go
func (c *CycleCountService) RecordCount(ctx context.Context, lineID uuid.UUID, countedQty int) error {
    line, err := c.lineRepo.GetByID(ctx, lineID)
    if err != nil { return err }
    
    if line.Status != CycleCountLineStatusPending {
        return errors.NewConflictError("Line already counted")
    }
    
    variance := countedQty - line.SystemQty
    variancePct := float64(math.Abs(float64(variance))) / float64(line.SystemQty) * 100
    
    // Determine tolerance based on part class
    tolerance := c.getTolerance(line.PartID)
    
    if variance == 0 {
        line.Status = CycleCountLineStatusMatched
    } else if variancePct <= tolerance {
        line.Status = CycleCountLineStatusMatched // Within tolerance
    } else {
        line.Status = CycleCountLineStatusVariance
        line.VarianceQty = variance
        line.VarianceValue = decimal.NewFromFloat(float64(variance)).Mul(line.UnitCost)
    }
    
    line.CountedQty = countedQty
    line.CountedAt = time.Now().UTC()
    line.CountedBy = ctx.Value("user_id").(uuid.UUID)
    
    return c.lineRepo.Update(ctx, line)
}
```

---

## Flow 5: Stock Adjustment & Variance Resolution

```mermaid
sequenceDiagram
    participant Analyst as Inventory Analyst
    participant FE as Frontend
    participant API as Inventory API
    participant NATS as NATS
    participant Finance as Finance Service
    
    Analyst->>FE: Identify variance (cycle count, audit, audit)
    FE->>API: POST /stock/adjustments\n{part_id, warehouse_id, new_qty, reason}
    API->>API: Validate (reason code, approval if > threshold)
    API->>API: Create StockMovement (ADJUSTMENT_IN/OUT)
    API->>API: Update StockLevel (physical = new_qty)
    API->>NATS: Publish StockAdjustedEvent
    API-->>FE: 201 Created {adjustment_id}
    
    par Async
        NATS-->>Finance: StockAdjustedEvent
        Finance->>Finance: GL entry (Inventory / COGS / Expense)
    end
```

### Adjustment Approval Thresholds

| Variance Value | Approval Required | Approver |
|----------------|-------------------|----------|
| ≤ $100 | Auto-approve | System |
| $100 - $1,000 | Supervisor | Shift Lead |
| $1,000 - $10,000 | Manager | Warehouse Manager |
| > $10,000 | Director + Finance | Ops Director + Finance |

### Variance Investigation Workflow

```mermaid
sequenceDiagram
    participant Analyst as Analyst
    participant System as Inventory System
    participant Counter as Counter
    
    System->>Analyst: Assign VARIANCE line
    Analyst->>System: Review (check movements, damages, misplaced)
    
    alt Recount resolves
        Analyst->>Counter: Request recount
        Counter->>System: Re-enter count
        System->>System: Recalculate variance
        
        alt Now matched
            System->>System: Line → MATCHED
        else Still variance
            System->>Analyst: Still VARIANCE
        end
    else Root cause: Damage/Theft
        Analyst->>System: Document evidence (photos, witness)
        Analyst->>System: Post ADJUSTMENT_OUT (qty = variance)
        Analyst->>System: Create incident report
        System->>System: Line → RESOLVED
    end
```

---

## Flow 6: Supplier Evaluation & Management

```mermaid
sequenceDiagram
    participant Job as Quarterly Job (01st 02:00)
    participant API as Inventory API
    participant NATS as NATS
    participant Procurement as Procurement Service
    
    Job->>API: Evaluate all active suppliers
    API->>API: For each supplier:\n- On-time delivery % (last 12 months)\n- Quality acceptance % (receipt inspections)\n- Lead time adherence\n- Price competitiveness\n- Communication responsiveness
    
    API->>API: Calculate composite score (0-100)
    API->>API: Update supplier rating (A/B/C/D)
    API->>API: Update preferred supplier flags
    
    alt Rating D or Score < 60
        API->>NATS: Publish SupplierDowngradedEvent
        NATS-->>Procurement: SupplierDowngradedEvent
        Procurement->>Procurement: Find alternatives\nInitiate RFQ for critical parts
    end
    
    par Async
        NATS-->>Comms: Supplier evaluation complete
        Comms->>Comms: Quarterly supplier scorecard
    end
```

### Supplier Scoring Model

```go
type SupplierScore struct {
    OnTimeDeliveryPct    float64 `weight: 0.30` // % orders on time
    QualityAcceptancePct float64 `weight: 0.25` // % receipts passed QC
    LeadTimeAdherence    float64 `weight: 0.20` // % within promised lead time
    PriceCompetitiveness float64 `weight: 0.15` // vs market average
    Responsiveness       float64 `weight: 0.10` // Communication score
    
    CompositeScore float64 // Weighted sum (0-100)
}

func (s *SupplierEvaluationService) CalculateScore(ctx context.Context, supplierID uuid.UUID) (*SupplierScore, error) {
    // 1. On-time delivery (last 12 months)
    otDeliveries, totalDeliveries := s.getDeliveryStats(ctx, supplierID, 12*30*24*time.Hour)
    onTimePct := float64(otDeliveries) / float64(totalDeliveries) * 100
    
    // 2. Quality acceptance
    accepted, totalReceipts := s.getQualityStats(ctx, supplierID)
    qualityPct := float64(accepted) / float64(totalReceipts) * 100
    
    // 3. Lead time adherence
    onTimeLead, totalLead := s.getLeadTimeStats(ctx, supplierID)
    leadTimePct := float64(onTimeLead) / float64(totalLead) * 100
    
    // 4. Price competitiveness (vs market)
    priceComp := s.getPriceCompetitiveness(ctx, supplierID)
    
    // 5. Responsiveness (survey + SLA)
    respScore := s.getResponsivenessScore(ctx, supplierID)
    
    score := &SupplierScore{
        OnTimeDeliveryPct:    onTimePct,
        QualityAcceptancePct: qualityPct,
        LeadTimeAdherence:    leadTimePct,
        PriceCompetitiveness: priceComp,
        Responsiveness:       respScore,
        CompositeScore: onTimePct*0.30 + qualityPct*0.25 + leadTimePct*0.20 + priceComp*0.15 + respScore*0.10,
    }
    
    return score, nil
}
```

### Supplier Rating Scale

| Score | Rating | Action |
|-------|--------|--------|
| 90-100 | A (Preferred) | Preferred for new POs, volume discounts |
| 75-89 | B (Approved) | Standard approved supplier |
| 60-74 | C (Conditional) | Improvement plan required |
| < 60 | D (At Risk) | Find alternatives, reduce volume |

---

## Flow 7: Inventory Analytics & Reporting

```mermaid
flowchart LR
    subgraph Sources["Sources"]
        Stock[Stock Levels]
        Movements[Movements]
        POs[Purchase Orders]
        Suppliers[Suppliers]
        CycleCounts[Cycle Counts]
    end
    
    subgraph Engine["Analytics Engine"]
        Daily[Daily Aggregation\n06:00]
        Weekly[Weekly Aggregation\nMonday 02:00]
        Monthly[Monthly Aggregation\n1st 02:00]
    end
    
    subgraph Metrics["Key Metrics"]
        Turnover[Inventory Turnover\nCOGS / Avg Inventory]
        DaysOH[Days on Hand\nInventory / Daily Usage]
        FillRate[Fill Rate\nReceived / Ordered]
        Stockout[Stockout Rate\n% lines OOS]
        Carrying[Carrying Cost\nInventory * Rate]
        Accuracy[Count Accuracy\nMatched / Total]
    end
    
    subgraph Outputs["Outputs"]
        Dashboard[Real-time Dashboard]
        Reports[Scheduled Reports\nPDF/Excel]
        Alerts[Threshold Alerts]
        API[REST API]
    end
    
    Sources --> Daily
    Sources --> Weekly
    Sources --> Monthly
    
    Daily --> Turnover
    Daily --> FillRate
    Daily --> Stockout
    
    Weekly --> DaysOH
    Weekly --> Accuracy
    
    Monthly --> Turnover
    Monthly --> Carrying
    Monthly --> SupplierScore
    
    Turnover --> Dashboard
    FillRate --> Dashboard
    Stockout --> Alert
    Carrying --> Report
    Accuracy --> Dashboard
```

### Key Inventory KPIs

| KPI | Formula | Target | Alert Threshold |
|-----|---------|--------|-----------------|
| **Inventory Turnover** | COGS / Avg Inventory | > 6x/year | < 4x |
| **Days on Hand** | Avg Inventory / Daily COGS | 30-60 days | > 90 days |
| **Fill Rate** | Lines Received / Lines Ordered | > 95% | < 90% |
| **Stockout Rate** | Stockout Lines / Total Lines | < 2% | > 5% |
| **Carrying Cost %** | Carrying Cost / Inventory Value | 15-25% | > 30% |
| **Count Accuracy** | Matched Lines / Total Counted | > 99% | < 97% |
| **Order Accuracy** | Perfect Orders / Total Orders | > 98% | < 95% |

---

## Flow 7: Reports & Dashboards

### Report Types

| Report | Frequency | Audience | Key Content |
|--------|-----------|----------|-------------|
| **Daily Stock Status** | 06:00 | Ops Team | Low stock, outages, receipts, issues |
| **Weekly Inventory** | Monday | Procurement | Turnover, fill rate, aging, reorders |
| **Monthly Inventory** | 1st | Finance | Valuation, turnover, carrying cost, write-offs |
| **Cycle Count** | Post-count | Manager | Variances, adjustments, accuracy |
| **Supplier Scorecard** | Quarterly | Procurement | Ratings, trends, action items |
| **Slow/Obsolete** | Monthly | Finance | No movement > 180 days, value, action |

### API Endpoints

```go
// GET /api/v1/inventory/reports/stock-status
// Query: warehouse_id, criticality, low_stock_only
// Response: {part_id, part_number, description, warehouse, physical, available, reorder_point, status}

// GET /api/v1/inventory/reports/turnover
// Query: date_from, date_to, warehouse_id, category
// Response: {part_id, avg_inventory, cogs, turnover_ratio, days_on_hand}

// GET /api/v1/inventory/reports/cycle-count
// Query: cycle_count_id, warehouse_id, status
// Response: {line_id, part_number, system_qty, counted_qty, variance, status}

// GET /api/v1/inventory/reports/supplier-performance
// Query: supplier_id, date_from, date_to
// Response: {on_time_pct, quality_pct, lead_time_avg, score, rating}
```

---

## Related Decisions

- [Inventory Data](data.md) — Schema, ABC Classification, Events
- [Inventory States](states.md) — PO, POLine, Cycle Count, Stock states
- [Maintenance Flows](../maintenance/flows.md) — Parts consumption from WO
- [Finance Flows](../finance/flows.md) — 3-way matching, PO Invoice
- [Procurement Flows](../finance/flows.md) — Reorder triggers