---
title: Finance — Finance & Payments
owner: finance-team
sources:
  - apps/frontend/src/app/features/finance/
  - docs/PRD.md
  (Note: Backend Finance module not yet implemented - planned)
verified: 9f56310
status: current
---

# Finance — Finance & Payments

## What it does

Complete multi-currency/multi-country financial management: chart of accounts, accounts payable/receivable, treasury, budgets, bank reconciliation, and per-country tax compliance.

## Who it's for

- **CFO / Controller:** Financial statements, budgets, variance analysis, tax reports
- **Accounting:** Journal entries, reconciliation, invoicing, payments, withholdings
- **Treasury:** Cash flow, projections, scenarios, gap alerts
- **Operations:** Costs by vehicle/fleet/route, cost centers, profitability

## Main Use Cases

1. **Multi-Country Chart of Accounts:** NIIF (CO), IFRS (CL), NIF (MX), RT (AR), Consolidated IFRS
2. **Multi-Currency:** COP, MXN, CLP, ARS, USD — Daily rates (Banxico, BCCh, BCRA, BCC)
3. **Accounts Payable:** 3-way matching (PO + Receipt + Invoice), Payment scheduling, Early payment discounts
4. **Accounts Receivable:** CRM invoices, Collection workflow (D+1, D+7, D+15, D+30, D+60), Payment reconciliation
5. **Treasury:** Bank reconciliation (MT940/OFX/API), 13-week projection, Scenarios, Multi-bank/multi-currency
6. **Budgets:** Annual/Monthly, By cost center (vehicle, fleet, route, workshop, project), Variance alerts
7. **Tax Compliance:** DIAN (CO), SII (CL), SAT (MX), AFIP (AR) — Returns, Books, Withholdings, Tax reconciliation

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph API["Finance API (Go)"]
        AccountingUC["Accounting Use Cases"]
        PayablesUC["Payables Use Cases"]
        ReceivablesUC["Receivables Use Cases"]
        TreasuryUC["Treasury Use Cases"]
        BudgetUC["Budget Use Cases"]
        ComplianceUC["Compliance Use Cases"]
    end
    
    subgraph Domain["Domain"]
        AccountAgg["Account Aggregate"]
        JournalAgg["JournalEntry Aggregate"]
        BudgetAgg["Budget Aggregate"]
        CashflowAgg["CashflowProjection Aggregate"]
        TaxAgg["TaxCompliance Aggregate"]
        Events["PaymentProcessed, InvoiceGenerated, ExpenseRecorded, BudgetAlert"]
    end
    
    subgraph External["Integrations"]
        Banks["Banks\nMT940/OFX/API"]
        DIAN["DIAN (CO)\nExogenous, ReteFuente"]
        SII["SII (CL)\nF29, F22, Books"]
        SAT["SAT (MX)\nDIOT, Conciliation Art.33"]
        AFIP["AFIP (AR)\nRG3685, RG4597, Inflation"]
    end
    
    subgraph Storage["Storage"]
        PG[("PostgreSQL\naccounts, journal_entries,\nbudgets, exchange_rates,\ntax_filings, bank_statements")]
        Redis[("Redis\nCache + Rates")]
        NATS[("NATS\nEvents")]
    end
    
    AccountingUC --> JournalAgg
    PayablesUC --> JournalAgg
    ReceivablesUC --> JournalAgg
    TreasuryUC --> CashflowAgg
    BudgetUC --> BudgetAgg
    ComplianceUC --> TaxAgg
    
    JournalAgg --> PG
    BudgetAgg --> PG
    CashflowAgg --> PG
    TaxAgg --> PG
    
    AccountingUC --> NATS
    PayablesUC --> NATS
    ReceivablesUC --> NATS
    TreasuryUC --> NATS
    BudgetUC --> NATS
    ComplianceUC --> NATS
    
    ComplianceUC --> DIAN
    ComplianceUC --> SII
    ComplianceUC --> SAT
    ComplianceUC --> AFIP
    
    TreasuryUC --> Banks
```

| Component | Responsibility | Code |
|---|---|---|
| **Accounting Use Cases** | Chart of accounts, Journal entries, Month-end close, Reports (P&L, BS, CF) | `apps/backend-go/internal/finance/application/accounting_usecase.go` (planned) |
| **Payables Use Cases** | 3-way matching, Payment scheduling, Withholdings, Payment methods | `apps/backend-go/internal/finance/application/payables_usecase.go` (planned) |
| **Receivables Use Cases** | CRM invoices, Collection workflow, Reconciliation, Credit notes | `apps/backend-go/internal/finance/application/receivables_usecase.go` (planned) |
| **Treasury Use Cases** | Bank reconciliation, Cash flow projection, Multi-bank/multi-currency | `apps/backend-go/internal/finance/application/treasury_usecase.go` (planned) |
| **Budget Use Cases** | Budgets, Cost centers, Variance analysis, Alerts | `apps/backend-go/internal/finance/application/budget_usecase.go` (planned) |
| **Compliance Use Cases** | Tax returns, Books, Withholdings, Tax reconciliation | `apps/backend-go/internal/finance/application/compliance_usecase.go` (planned) |
| **Frontend Cashflow** | 13-week projection, Scenarios, Gap alerts | `apps/frontend/src/app/features/finance/cashflow/` |

## Depends on / Used by

- **Uses:** CRM (invoices, payments), Inventory (3-way matching), Fleet (cost centers), HR (payroll - future)
- **Used by:** Comms (budget alerts), Automation (payment workflows), Compliance (tax reports)

## See also

- [Data](data.md) — DB Schema, Chart of accounts by country, FX rates
- [States](states.md) — Journal Entry, Invoice, Payment, Budget, Reconciliation States
- [Flows](flows.md) — Flows: Reconciliation, Month-end close, Cash flow projection, Tax filings
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md), [ADR-0005](../../adr/0005-cqrs-complex-domains.md)