---
title: Finance — Critical Flows
owner: finance-team
sources:
  - apps/frontend/src/app/features/finance/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Finance — Critical Flows

## Flow 1: Journal Entry Creation & Posting

```mermaid
sequenceDiagram
    participant User as Finance User
    participant FE as Frontend
    participant API as Finance API
    participant NATS as NATS
    
    User->>FE: Create journal entry\n(description, date, reference, lines[])
    FE->>API: POST /journal-entries\n{entry_date, description, reference, lines: [{account_id, debit, credit}]}
    API->>API: Validate (balanced, accounts exist, active)
    API->>API: Create entry (status: DRAFT)
    API-->>FE: 201 Created {entry_id}
    
    User->>FE: Review → Post
    FE->>API: PATCH /journal-entries/{id}/post
    API->>API: Validate balance (Σdebit = Σcredit)\nValidate accounts active\nStatus → POSTED
    API->>NATS: Publish JournalEntryPostedEvent
    API-->>FE: 200 OK
    
    par Async
        NATS-->>Analytics: JournalEntryPostedEvent → GL updates
    end
```

### Double-Entry Validation

```go
func (j *JournalEntryService) Post(ctx context.Context, entryID uuid.UUID, userID uuid.UUID) error {
    entry, err := j.entryRepo.GetByID(ctx, entryID)
    if err != nil { return err }
    
    if entry.Status != JournalEntryStatusDraft {
        return errors.NewConflictError("Only DRAFT entries can be posted")
    }
    
    // 1. Balance validation
    var totalDebit, totalCredit decimal.Decimal
    for _, line := range entry.Lines {
        totalDebit = totalDebit.Add(line.DebitAmount)
        totalCredit = totalCredit.Add(line.CreditAmount)
    }
    
    if !totalDebit.Equal(totalCredit) {
        return errors.NewValidationError(
            fmt.Sprintf("Entry not balanced: Debit %s != Credit %s", totalDebit, totalCredit))
    }
    
    // 2. Account validation
    for _, line := range entry.Lines {
        if !line.Account.Active {
            return errors.NewValidationError(fmt.Sprintf("Account %s is inactive", line.Account.Code))
        }
        
        // Control account check
        if line.Account.IsControlAccount && line.CostCenterID == nil {
            return errors.NewValidationError(
                fmt.Sprintf("Control account %s requires cost center", line.Account.Code))
        }
    }
    
    // 3. Post
    entry.Status = JournalEntryStatusPosted
    entry.PostedBy = &userID
    now := time.Now().UTC()
    entry.PostedAt = &now
    
    if err := j.entryRepo.Update(ctx, entry); err != nil {
        return err
    }
    
    // 4. Publish event
    j.eventPub.Publish(ctx, JournalEntryPostedEvent{
        EntryID:      entry.ID,
        TenantID:     entry.TenantID,
        EntryDate:    entry.EntryDate,
        TotalDebit:   totalDebit,
        TotalCredit:  totalCredit,
        PostedBy:     userID,
    })
    
    return nil
}
```

### Reversal Flow

```mermaid
sequenceDiagram
    User->>FE: Reverse posted entry
    FE->>API: PATCH /journal-entries/{id}/reverse\n{reason}
    API->>API: Validate (POSTED status, reason provided)
    API->>API: Create reversal entry\n- Opposite signs\n- Reference original entry\n- Status: POSTED
    API->>NATS: Publish JournalEntryReversedEvent
    API-->>FE: 200 OK {reversal_entry_id}
```

---

## Flow 2: Budget Creation, Approval & Variance Monitoring

```mermaid
sequenceDiagram
    participant Manager as Budget Manager
    participant FE as Frontend
    participant API as Finance API
    participant NATS as NATS
    participant Approver as Approver (Finance Director)
    
    Manager->>FE: Create budget\n(name, period, lines: account, cost_center, amount)
    FE->>API: POST /budgets\n{name, period_start, period_end, lines[]}
    API->>API: Create budget (status: DRAFT)
    API-->>FE: 201 Created {budget_id}
    
    Manager->>FE: Submit for approval
    FE->>API: PATCH /budgets/{id}/submit
    API->>API: Validate → SUBMITTED
    API->>NATS: Publish BudgetSubmittedEvent
    
    Approver->>FE: Review budget
    FE->>API: PATCH /budgets/{id}/approve
    API->>API: Validate approver authority\nStatus → ACTIVE
    API->>NATS: Publish BudgetApprovedEvent
    API-->>FE: 200 OK
    
    par Monthly Job
        Job->>API: Evaluate budget variances
        API->>API: For each budget line:\n  variance_pct = (actual - budgeted) / budgeted * 100\n  if |variance| > threshold → Alert
        API->>NATS: Publish BudgetVarianceAlertEvent
        NATS-->>Finance: Variance alerts
    end
```

### Variance Evaluation Job

```go
func (b *BudgetService) EvaluateVariances(ctx context.Context) error {
    budgets, err := b.budgetRepo.GetActive(ctx)
    if err != nil { return err }
    
    for _, budget := range budgets {
        for _, line := range budget.Lines {
            variancePct := line.VariancePct
            
            if variancePct > b.config.CriticalThreshold { // 10%
                b.eventPub.Publish(ctx, BudgetVarianceAlertEvent{
                    BudgetLineID: line.ID,
                    Severity:     "CRITICAL",
                    VariancePct:  variancePct,
                    Threshold:    b.config.CriticalThreshold,
                    Actual:       line.ActualAmount,
                    Budgeted:     line.BudgetedAmount,
                })
            } else if variancePct > b.config.WarningThreshold { // 5%
                b.eventPub.Publish(ctx, BudgetVarianceAlertEvent{
                    BudgetLineID: line.ID,
                    Severity:     "WARNING",
                    VariancePct:  variancePct,
                    Threshold:    b.config.WarningThreshold,
                })
            }
        }
    }
    return nil
}
```

---

## Flow 3: Multi-Currency & Exchange Rates

```mermaid
sequenceDiagram
    participant Job as Daily Job (06:00)
    participant API as Finance API
    participant Provider as Rate Provider (Central Bank/API)
    participant NATS as NATS
    
    Job->>Provider: Fetch rates (USD, EUR → COP/MXN/CLP/ARS)
    Provider-->>Job: {rates: [{from, to, rate, date}]}
    
    Job->>API: POST /exchange-rates/batch\n{rates[]}
    API->>API: Validate rates (positive, reasonable range)\nUpsert rates (tenant, from, to, date)
    API->>NATS: Publish ExchangeRateUpdatedEvent
    API-->>Job: 200 OK
    
    par Async
        NATS-->>Finance: ExchangeRateUpdatedEvent → Revalue open items
        NATS-->>CRM: ExchangeRateUpdatedEvent → Recalculate quotes/invoices
    end
```

### Multi-Currency Journal Entry

```go
func (j *JournalEntryService) CreateMultiCurrencyEntry(ctx context.Context, req CreateMultiCurrencyEntryRequest) (*JournalEntry, error) {
    // 1. Get base currency for tenant
    baseCurrency := j.getTenantBaseCurrency(ctx, req.TenantID)
    
    // 2. For each line, if currency != base, get exchange rate
    var lines []JournalLine
    for _, reqLine := range req.Lines {
        line := JournalLine{
            AccountID:     reqLine.AccountID,
            Description:   reqLine.Description,
            Currency:      reqLine.Currency,
            ExchangeRate:  1.0,
        }
        
        if reqLine.Currency != baseCurrency {
            rate, err := j.exchangeRateSvc.GetRate(ctx, req.TenantID, reqLine.Currency, baseCurrency, req.EntryDate)
            if err != nil { return nil, err }
            line.ExchangeRate = rate
            
            // Convert amounts to base currency
            if reqLine.DebitAmount > 0 {
                line.DebitAmount = reqLine.DebitAmount.Mul(rate)
            }
            if reqLine.CreditAmount > 0 {
                line.CreditAmount = reqLine.CreditAmount.Mul(rate)
            }
        } else {
            line.DebitAmount = reqLine.DebitAmount
            line.CreditAmount = reqLine.CreditAmount
        }
        
        lines = append(lines, line)
    }
    
    // 3. Validate balance in base currency
    var totalDebit, totalCredit decimal.Decimal
    for _, line := range lines {
        totalDebit = totalDebit.Add(line.DebitAmount)
        totalCredit = totalCredit.Add(line.CreditAmount)
    }
    
    if !totalDebit.Equal(totalCredit) {
        return nil, errors.NewValidationError("Entry not balanced in base currency")
    }
    
    // 4. Create entry
    return j.entryRepo.Create(ctx, &JournalEntry{
        TenantID:    req.TenantID,
        EntryDate:   req.EntryDate,
        Description: req.Description,
        Reference:   req.Reference,
        Lines:       lines,
        Status:      JournalEntryStatusDraft,
    })
}
```

### Exchange Rate Sources & Fallback

| Source | Priority | Refresh | Fallback |
|--------|----------|---------|----------|
| **Central Bank API** | 1 | Daily 06:00 | Previous day rate |
| **Provider API** (XE, OANDA) | 2 | Hourly | Central Bank |
| **Manual Override** | 3 | Manual | Previous rate |

---

## Flow 4: Tax Compliance by Country (CO/CL/MX/AR)

### Colombia (DIAN)

```mermaid
sequenceDiagram
    participant Job as Monthly Job
    participant API as Finance API
    participant DIAN as DIAN Provider
    participant NATS as NATS
    
    Job->>API: Prepare VAT return (bimonthly)
    API->>API: Calculate VAT (sales - purchases)\nGenerate XML UBL 2.1\nGenerate PDF
    API->>DIAN: Submit ZIP (XML + PDF + Graphic)
    DIAN->>DIAN: Validate XSD, CUFE, Certificate
    
    alt Accepted
        DIAN-->>API: ACCEPTED + CUFE + QR
        API->>API: TaxFiling → ACCEPTED
        API->>NATS: Publish TaxFilingAcceptedEvent
    else Rejected
        DIAN-->>API: REJECTED + Errors
        API->>API: TaxFiling → REJECTED
        API->>NATS: Publish TaxFilingRejectedEvent
    end
    
    par Retenciones
        Job->>API: Generate ReteFuente/IVA/ICA certificates
        API->>NATS: Distribute to suppliers
    end
```

### Chile (SII)

```mermaid
sequenceDiagram
    participant Job as Monthly Job
    participant API as Finance API
    participant SII as SII Web Service
    participant NATS as NATS
    
    Job->>API: Prepare F29 (VAT) + F22 (Income) + PPM
    API->>API: Generate XML DTE\nSign with SII certificate\nGenerate CAF
    API->>SII: Submit (EnvioDTE)
    SII->>SII: Validate XSD, TrackID
    SII-->>API: Aceptado/Rechazado + Timbraje
    
    alt Aceptado
        SII-->>API: Timbraje electrónico
        API->>API: TaxFiling → ACCEPTED
    else Rechazado
        SII-->>API: Error codes
        API->>API: TaxFiling → REJECTED
    end
```

### Mexico (SAT)

```mermaid
sequenceDiagram
    participant Job as Monthly Job
    participant API as Finance API
    participant PAC as PAC (Factura.com/SW)
    participant SAT as SAT
    participant NATS as NATS
    
    Job->>API: Prepare monthly VAT (IVA) + ISR provisional
    API->>PAC: Submit CFDI 4.0 XML\nComplementos: Nómina 1.2, Carta Porte 3.0
    PAC->>SAT: Timbrar
    SAT->>SAT: Validate UUID, Seal, QR, Original Chain
    
    alt Timbrado Exitoso
        SAT-->>PAC: Timbrado + UUID + SAT Seal + QR
        PAC-->>API: Timbrado confirmed
        API->>API: TaxFiling → ACCEPTED
    else Rechazado
        SAT-->>PAC: Rejection codes
        PAC-->>API: REJECTED
        API->>API: TaxFiling → REJECTED
    end
    
    par DIOT
        Job->>API: Generate DIOT (monthly)
        API->>PAC: Submit DIOT
    end
```

### Argentina (AFIP)

```mermaid
sequenceDiagram
    participant Job as Monthly Job
    participant API as Finance API
    participant AFIP as AFIP Web Service
    participant NATS as NATS
    
    Job->>API: Prepare F2002 (VAT) + F730 (Income) + IIBB
    API->>API: Generate XML AFIP\nSign with AFIP certificate\nWSAA auth → WSFE
    API->>AFIP: FECAESolicitar
    AFIP->>AFIP: Validate XML, CAE, QR
    
    alt Autorizado
        AFIP-->>API: CAE + QR
        API->>API: TaxFiling → ACCEPTED
    else Rechazado
        AFIP-->>API: REJECTED + Errors
        API->>API: TaxFiling → REJECTED
    end
    
    par RG 3685 / 4597
        Job->>API: Generate information regimes
        API->>AFIP: Submit regimes
    end
```

---

## Flow 5: Bank Reconciliation & Cash Management

```mermaid
sequenceDiagram
    participant User as Finance User
    participant FE as Frontend
    participant API as Finance API
    participant NATS as NATS
    participant Bank as Bank (MT940/OFX/API)
    
    User->>FE: Import bank statement
    FE->>API: POST /bank-statements\n{file: MT940/OFX/CSV, bank_account_id}
    API->>API: Parse statement (MT940/OFX/CSV parser)
    API->>API: Create BankStatement (status: PENDING)
    API-->>FE: 201 Created {statement_id}
    
    FE->>API: POST /bank-reconciliation/start\n{statement_id}
    API->>API: Auto-match transactions\n- Exact amount + date + reference\n- Fuzzy match (amount ±1%, date ±2 days)
    API->>API: Create BankReconciliation (status: IN_PROGRESS)
    API-->>FE: 201 Created {reconciliation_id}
    
    FE->>FE: Review unmatched
    FE->>API: POST /bank-reconciliation/{id}/match\n{bank_txn_id, journal_line_id}
    API->>API: Link transaction → journal line
    API->>API: Update reconciliation status
    
    alt All Matched
        FE->>API: PATCH /bank-reconciliation/{id}/complete
        API->>API: Status → RECONCILED
        API->>NATS: Publish BankReconciliationCompletedEvent
    else Variance Remains
        FE->>FE: Investigate variances
        FE->>API: POST /stock/adjustments (if needed)
        FE->>API: PATCH /bank-reconciliation/{id}/complete
    end
```

### Auto-Matching Rules

```go
func (r *ReconciliationService) AutoMatch(ctx context.Context, reconID uuid.UUID) (*MatchResult, error) {
    recon, err := r.reconRepo.GetByID(ctx, reconID)
    if err != nil { return nil, err }
    
    bankTxns, _ := r.bankTxnRepo.GetByStatement(ctx, recon.StatementID)
    journalLines, _ := r.journalLineRepo.GetUnreconciled(ctx, recon.BankAccountID, recon.PeriodStart, recon.PeriodEnd)
    
    var matched, unmatchedBank, unmatchedJournal []interface{}
    
    // Exact match: amount + date + reference
    for _, btx := range bankTxns {
        for _, jl := range journalLines {
            if btx.Amount.Equal(jl.Amount) && 
               btx.TransactionDate.Equal(jl.EntryDate) &&
               btx.Reference == jl.Reference {
                matched = append(matched, Match{BankTxn: btx, JournalLine: jl})
                continue
            }
        }
    }
    
    // Fuzzy match: amount ±1%, date ±2 days
    for _, btx := range unmatchedBank {
        for _, jl := range unmatchedJournal {
            amountDiff := math.Abs(float64(btx.Amount.Sub(jl.Amount))) / float64(jl.Amount)
            dateDiff := math.Abs(btx.TransactionDate.Sub(jl.EntryDate).Hours())
            
            if amountDiff <= 0.01 && dateDiff <= 48 {
                matched = append(matched, Match{BankTxn: btx, JournalLine: jl, Type: "FUZZY"})
                continue
            }
        }
    }
    
    return &MatchResult{
        Matched:        matched,
        UnmatchedBank:  unmatchedBank,
        UnmatchedJournal: unmatchedJournal,
    }, nil
}
```

---

## Flow 6: Cash Flow Projection & Alerting

```mermaid
sequenceDiagram
    participant Job as Weekly Job (Monday 06:00)
    participant Projection as Cash Flow Service
    participant NATS as NATS
    participant Finance as Finance Director
    participant CFO as CFO
    
    Job->>Projection: Generate 13-week projection
    Projection->>Projection: For each scenario (optimistic/realistic/pessimistic):
        - Inflows: AR aging + expected payments + recurring revenue
        - Outflows: AP aging + payroll + tax + debt service + capex
        - Net flow per week
        - Cumulative cash position
    
    Projection->>Projection: Detect cash gaps
    Projection->>Projection: For each week:
        if cumulative_cash < 0:
            gap_weeks = weeks_until_positive
            if gap_weeks < 2: CRITICAL
            else if gap_weeks < 4: WARNING
    
    Projection->>NATS: Publish CashFlowGapAlertEvent
    NATS-->>Finance: WARNING alert
    NATS-->>CFO: CRITICAL alert
    
    par Async
        NATS-->>Analytics: Update cash flow dashboard
    end
```

### Cash Flow Projection Model

```go
type CashFlowProjection struct {
    TenantID       uuid.UUID
    ProjectionDate time.Time
    Scenarios      map[string]*ScenarioProjection // optimistic, realistic, pessimistic
    Alerts         []CashFlowAlert
}

type ScenarioProjection struct {
    Weeks []WeeklyProjection
}

type WeeklyProjection struct {
    WeekStart       time.Time
    Inflows         decimal.Decimal
    Outflows        decimal.Decimal
    NetFlow         decimal.Decimal
    CumulativeCash  decimal.Decimal
    InflowBreakdown InflowBreakdown
    OutflowBreakdown OutflowBreakdown
}

type InflowBreakdown struct {
    ARCollections      decimal.Decimal
    RecurringRevenue   decimal.Decimal
    NewSales           decimal.Decimal
    LoansProceeds      decimal.Decimal
    AssetSales         decimal.Decimal
}

type OutflowBreakdown struct {
    APPayments      decimal.Decimal
    Payroll         decimal.Decimal
    TaxPayments     decimal.Decimal
    DebtService     decimal.Decimal
    Capex           decimal.Decimal
    OperatingExpenses decimal.Decimal
}
```

---

## Flow 7: Month-End Close Process

```mermaid
sequenceDiagram
    participant Controller as Controller
    participant FE as Frontend
    participant API as Finance API
    participant NATS as NATS
    participant Auditor as External Auditor
    
    Controller->>FE: Initiate month-end close
    FE->>API: POST /month-end-close\n{period: YYYY-MM}
    API->>API: Validate period not closed
    API->>API: Create ClosePeriod record (status: IN_PROGRESS)
    API->>NATS: Publish MonthEndCloseStartedEvent
    
    par Parallel Tasks
        API->>API: 1. Accrue expenses (unbilled receipts)
        API->>API: 2. Amortize prepaid expenses
        API->>API: 3. Depreciation/Amortization
        API->>API: 4. Accrue payroll (unpaid days)
        API->>API: 5. Foreign currency revaluation
        API->>API: 6. Intercompany eliminations
        API->>API: 7. Revenue recognition (deferred revenue)
    end
    
    Controller->>FE: Review trial balance
    FE->>API: GET /trial-balance?period=YYYY-MM
    API-->>FE: Trial balance data
    
    Controller->>FE: Approve adjustments
    FE->>API: POST /adjusting-entries (accruals, deferrals)
    
    Controller->>FE: Final review & Close
    FE->>API: PATCH /close-period/{id}/finalize
    API->>API: Validate (trial balance = 0, all subsystems closed)
    API->>API: ClosePeriod → COMPLETED
    API->>NATS: Publish MonthEndCloseCompletedEvent
    
    par Async
        NATS-->>Auditor: MonthEndCloseCompletedEvent → Audit trail
        NATS-->>Analytics: Financial statements ready
    end
```

### Month-End Close Checklist

| Step | Description | Owner | Validation |
|------|-------------|-------|------------|
| 1 | Accrue unbilled expenses | AP | All POs received matched |
| 2 | Amortize prepaid expenses | GL | Schedule matches |
| 3 | Depreciation/Amortization | FA | Schedule matches |
| 4 | Accrue unpaid payroll | HR/GL | Days calculated |
| 5 | FX Revaluation | Treasury | Rates from Central Bank |
| 5 | Intercompany Eliminations | Consolidation | Balances to zero |
| 7 | Revenue Recognition | Revenue | Deferred revenue schedule |
| 8 | Adjusting Entries | Controller | Approved by Controller |
| 9 | Trial Balance = 0 | Controller | ΣDebit = ΣCredit |
| 10 | Close Period | Controller | Lock period |

---

## Flow 8: Financial Reporting & Analytics

```mermaid
flowchart LR
    subgraph Sources["Sources"]
        GL[General Ledger]
        AP[Accounts Payable]
        AR[Accounts Receivable]
        Bank[Bank Data]
        Tax[Tax Filings]
        Budget[Budgets]
    end
    
    subgraph Warehouse["Data Warehouse"]
        ETL[ETL Pipeline\nHourly/Daily]
        DW[(Data Warehouse)]
    end
    
    subgraph Reports["Reports"]
        FS[Financial Statements\nP&L, BS, CF]
        TB[Trial Balance]
        Aging[AR/AP Aging]
        Variance[Budget vs Actual]
        CashFlow[Cash Flow Statement]
        KPI[KPI Dashboard]
    end
    
    Sources --> ETL --> DW
    DW --> FS
    DW --> TB
    DW --> Aging
    DW --> Variance
    DW --> CashFlow
    DW --> KPI
    
    FS --> Exec[Executive Dashboard]
    TB --> Finance[Finance Team]
    Aging --> AP_AR[AP/AR Teams]
    Variance --> Mgmt[Management]
    CashFlow --> Treasury[Treasury]
    KPI --> Exec[Executives]
```

### Report Generation API

```go
// GET /api/v1/finance/reports/financial-statements
// Query: period_start, period_end, currency, format (PDF/Excel/JSON)
// Response: {balance_sheet, income_statement, cash_flow, notes}

// GET /api/v1/finance/reports/trial-balance
// Query: period, currency, include_zero_balance
// Response: {accounts: [{code, name, debit, credit, balance}]}

// GET /api/v1/finance/reports/budget-variance
// Query: budget_id, period, cost_center
// Response: {lines: [{account, budgeted, actual, variance, variance_pct}]}

// GET /api/v1/finance/reports/cash-flow
// Query: period_start, period_end, scenario
// Response: {inflows: {}, outflows: {}, net_flow, cumulative}
```

---

## Flow 9: Intercompany & Consolidation (Multi-Entity)

```mermaid
sequenceDiagram
    participant Parent as Parent Entity
    participant Sub1 as Subsidiary 1
    participant Sub2 as Subsidiary 2
    participant Consol as Consolidation Engine
    participant NATS as NATS
    
    par Subsidiaries Close
        Sub1->>NATS: MonthEndCloseCompletedEvent
        Sub2->>NATS: MonthEndCloseCompletedEvent
    end
    
    NATS-->>Consol: All subsidiaries closed
    Consol->>Consol: 1. Import trial balances
    Consol->>Consol: 2. Currency translation (avg/closing rates)
    Consol->>Consol: 3. Intercompany matching
    Consol->>Consol: 4. Eliminate intercompany:
        - AR/AP elimination
        - Revenue/Expense elimination
        - Investment/Equity elimination
        - Loan elimination
    Consol->>Consol: 5. Non-controlling interest
    Consol->>Consol: 6. Goodwill impairment test
    Consol->>Consol: 7. Generate consolidated FS
    
    Consol->>NATS: Publish ConsolidationCompletedEvent
    NATS-->>Parent: Consolidated FS ready
    NATS-->>Auditor: Consolidation trail
```

### Intercompany Elimination Rules

| Transaction Type | Elimination Entry |
|------------------|-------------------|
| **Intercompany Sales** | Dr Revenue (Sub) / Cr COGS (Parent) |
| **Intercompany AR/AP** | Dr AP (Sub) / Cr AR (Parent) |
| **Intercompany Loans** | Dr Loan Receivable (Parent) / Cr Loan Payable (Sub) |
| **Dividends** | Dr Retained Earnings (Sub) / Cr Dividend Income (Parent) |
| **Management Fees** | Dr Expense (Sub) / Cr Revenue (Parent) |

---

## Related Decisions

- [Finance Data](data.md) — Schema, Chart of Accounts, Events
- [Finance States](states.md) — Journal Entry, Budget, Tax Filing, Reconciliation states
- [CRM Flows](../crm/flows.md) — Invoice, Payment, Reconciliation
- [Inventory Flows](../inventory/flows.md) — 3-way matching, PO Invoice
- [ADR-0005](../../adr/0005-cqrs-complex-domains.md): CQRS in Finance