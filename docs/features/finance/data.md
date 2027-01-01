---
title: Finance — Data Model
owner: finance-team
sources:
  - docs/PRD.md
  - apps/frontend/src/app/features/finance/
  (Note: Backend Finance module not yet implemented - planned)
verified: 9f56310
status: current
---

# Finance — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ ACCOUNT : owns
    TENANT ||--o{ JOURNAL_ENTRY : owns
    TENANT ||--o{ JOURNAL_LINE : owns
    TENANT ||--o{ BUDGET : owns
    TENANT ||--o{ BUDGET_LINE : owns
    TENANT ||--o{ EXCHANGE_RATE : owns
    TENANT ||--o{ TAX_FILING : owns
    TENANT ||--o{ BANK_ACCOUNT : owns
    TENANT ||--o{ BANK_STATEMENT : owns
    TENANT ||--o{ BANK_TRANSACTION : owns
    TENANT ||--o{ CASH_FLOW_PROJECTION : owns
    
    ACCOUNT ||--o{ JOURNAL_LINE : has
    ACCOUNT ||--o{ BUDGET_LINE : budgets
    JOURNAL_ENTRY ||--o{ JOURNAL_LINE : contains
    BUDGET ||--o{ BUDGET_LINE : contains
    BANK_ACCOUNT ||--o{ BANK_STATEMENT : has
    BANK_STATEMENT ||--o{ BANK_TRANSACTION : contains
    
    ACCOUNT {
        uuid id PK
        uuid tenant_id FK
        string code UK "1000|2000|3000|4000|5000|6000|7000|8000|9000"
        string name
        string type "ASSET|LIABILITY|EQUITY|REVENUE|EXPENSE"
        string sub_type "CURRENT|NON_CURRENT|OPERATING|FINANCIAL|TAX"
        string nature "DEBIT|CREDIT"
        uuid parent_account_id FK
        integer level
        string currency "COP|MXN|CLP|ARS|USD"
        boolean active
        boolean is_control_account
        jsonb metadata "taxonomy, regulatory codes"
        timestamp created_at
        timestamp updated_at
    }
    
    JOURNAL_ENTRY {
        uuid id PK
        uuid tenant_id FK
        string entry_number UK "JE-XXXXXX"
        date entry_date
        string description
        string reference "PO, INVOICE, PAYMENT, PAYROLL, ADJUSTMENT"
        uuid reference_id FK
        string status "DRAFT|POSTED|REVERSED|VOIDED"
        uuid created_by FK
        uuid posted_by FK
        timestamp posted_at
        timestamp created_at
        timestamp updated_at
    }
    
    JOURNAL_LINE {
        uuid id PK
        uuid tenant_id FK
        uuid journal_entry_id FK
        uuid account_id FK
        string description
        decimal debit_amount
        decimal credit_amount
        string currency
        decimal exchange_rate
        uuid cost_center_id FK
        uuid project_id FK
        uuid vehicle_id FK
        integer line_number
        timestamp created_at
    }
    
    BUDGET {
        uuid id PK
        uuid tenant_id FK
        string name
        string code
        string type "ANNUAL|MONTHLY|QUARTERLY|PROJECT"
        date period_start
        date period_end
        string status "DRAFT|ACTIVE|CLOSED|ARCHIVED"
        uuid approved_by FK
        timestamp approved_at
        jsonb metadata "scenarios, assumptions"
        timestamp created_at
        timestamp updated_at
    }
    
    BUDGET_LINE {
        uuid id PK
        uuid tenant_id FK
        uuid budget_id FK
        uuid account_id FK
        uuid cost_center_id FK
        decimal budgeted_amount
        decimal actual_amount
        decimal variance_amount
        decimal variance_pct
        string period "MONTHLY|QUARTERLY|ANNUAL"
        date period_start
        date period_end
        timestamp created_at
        timestamp updated_at
    }
    
    EXCHANGE_RATE {
        uuid id PK
        uuid tenant_id FK
        string from_currency "COP|MXN|CLP|ARS|USD|EUR"
        string to_currency "COP|MXN|CLP|ARS|USD|EUR"
        decimal rate
        date rate_date
        string source "CENTRAL_BANK|MANUAL|PROVIDER"
        timestamp created_at
        UNIQUE (tenant_id, from_currency, to_currency, rate_date)
    }
    
    TAX_FILING {
        uuid id PK
        uuid tenant_id FK
        string country "CO|CL|MX|AR"
        string filing_type "VAT|INCOME|WITHHOLDING|ICA|IIBB|PPM|DIOT|EXOGENOUS"
        string period "MONTHLY|BIMONTHLY|QUARTERLY|ANNUAL"
        date period_start
        date period_end
        date due_date
        string status "PENDING|PREPARING|SUBMITTED|ACCEPTED|REJECTED|AMENDED"
        decimal amount_due
        decimal amount_paid
        string submission_ref
        string portal_url
        jsonb attachments "PDF, XML, receipts"
        timestamp submitted_at
        timestamp created_at
        timestamp updated_at
    }
    
    BANK_ACCOUNT {
        uuid id PK
        uuid tenant_id FK
        string account_number
        string account_name
        string bank_name
        string bank_code
        string account_type "CHECKING|SAVINGS|CREDIT|INVESTMENT"
        string currency
        string iban
        string swift_bic
        string account_holder
        boolean active
        decimal current_balance
        decimal available_balance
        timestamp last_sync_at
        timestamp created_at
        timestamp updated_at
    }
    
    BANK_STATEMENT {
        uuid id PK
        uuid tenant_id FK
        uuid bank_account_id FK
        string statement_number
        date statement_date
        date period_start
        date period_end
        decimal opening_balance
        decimal closing_balance
        string file_path "MT940/OFX/CSV/PDF"
        string status "PENDING|PROCESSED|RECONCILED|ERROR"
        timestamp processed_at
        timestamp created_at
    }
    
    BANK_TRANSACTION {
        uuid id PK
        uuid tenant_id FK
        uuid bank_statement_id FK
        uuid bank_account_id FK
        timestamp transaction_date
        string description
        decimal amount
        string type "DEBIT|CREDIT"
        string category "TRANSFER|PAYMENT|FEE|INTEREST|LOAN|PAYROLL|TAX"
        string reference "transfer_id, check_number, invoice_number"
        string counterparty_name
        string counterparty_account
        string status "PENDING|POSTED|RECONCILED|DISPUTED"
        uuid matched_transaction_id FK "Journal Entry, Payment, Invoice"
        timestamp created_at
    }
    
    CASH_FLOW_PROJECTION {
        uuid id PK
        uuid tenant_id FK
        string name "13_WEEK|MONTHLY|QUARTERLY|ANNUAL"
        date projection_date
        jsonb scenarios "optimistic, realistic, pessimistic"
        jsonb assumptions "growth_rates, collection_rates, payment_terms"
        jsonb projections "weekly/monthly inflows/outflows"
        jsonb alerts "cash_gap, covenant_breach, liquidity_ratio"
        string status "DRAFT|ACTIVE|ARCHIVED"
        timestamp created_at
        timestamp updated_at
    }
```

## Data Dictionary

### Account (Cuenta Contable)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(20) | Account code | Chart of accounts format | - | User/API |
| `name` | VARCHAR(100) | Account name | Text | - | User/API |
| `type` | VARCHAR(20) | Account type | ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE | - | User/API |
| `sub_type` | VARCHAR(20) | Sub-type | CURRENT, NON_CURRENT, OPERATING, FINANCIAL, TAX | - | User/API |
| `nature` | VARCHAR(10) | Nature | DEBIT, CREDIT | - | User/API |
| `parent_account_id` | UUID | Parent account | FK → accounts (nullable) | - | User/API |
| `level` | INTEGER | Hierarchy level | 1-10 | - | System |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `is_control_account` | BOOLEAN | Control account | true/false | - | User/API |

### JournalEntry (Asiento Contable)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `entry_number` | VARCHAR(20) | Entry number | JE-XXXXXX format | - | System |
| `entry_date` | DATE | Entry date | Date | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `reference` | VARCHAR(50) | Reference type | PO, INVOICE, PAYMENT, PAYROLL, ADJUSTMENT | - | User/API |
| `reference_id` | UUID | Reference ID | FK → source document | - | System |
| `status` | VARCHAR(20) | Status | DRAFT, POSTED, REVERSED, VOIDED | - | System/User |
| `created_by` | UUID | Creator | FK → users | - | System |
| `posted_by` | UUID | Poster | FK → users (nullable) | - | System |
| `posted_at` | TIMESTAMPTZ | Posted time | ISO 8601 UTC | - | System |

### JournalLine (Línea de Asiento)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `journal_entry_id` | UUID | Journal entry | FK → journal_entries | - | System |
| `account_id` | UUID | Account | FK → accounts | - | System |
| `description` | TEXT | Line description | Text | - | User/API |
| `debit_amount` | DECIMAL(18,4) | Debit | >= 0 | currency | System |
| `credit_amount` | DECIMAL(18,4) | Credit | >= 0 | currency | System |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | System |
| `exchange_rate` | DECIMAL(18,6) | Exchange rate | 1.0 for base currency | - | System |
| `cost_center_id` | UUID | Cost center | FK → cost_centers (nullable) | - | User/API |
| `project_id` | UUID | Project | FK → projects (nullable) | - | User/API |
| `vehicle_id` | UUID | Vehicle | FK → vehicles (nullable) | - | System |
| `line_number` | INTEGER | Line number | 1-N | - | System |

### Budget (Presupuesto)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Budget name | Text | - | User/API |
| `code` | VARCHAR(30) | Budget code | Unique per tenant | - | User/API |
| `type` | VARCHAR(20) | Budget type | ANNUAL, MONTHLY, QUARTERLY, PROJECT | - | User/API |
| `period_start` | DATE | Period start | Date | - | User/API |
| `period_end` | DATE | Period end | Date | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, ACTIVE, CLOSED, ARCHIVED | - | System/User |
| `approved_by` | UUID | Approver | FK → users | - | System |
| `approved_at` | TIMESTAMPTZ | Approval time | ISO 8601 UTC | - | System |

### BudgetLine (Línea de Presupuesto)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `budget_id` | UUID | Budget | FK → budgets | - | System |
| `account_id` | UUID | Account | FK → accounts | - | System |
| `cost_center_id` | UUID | Cost center | FK → cost_centers (nullable) | - | User/API |
| `budgeted_amount` | DECIMAL(18,4) | Budgeted | >= 0 | currency | User/API |
| `actual_amount` | DECIMAL(18,4) | Actual | >= 0 | currency | System |
| `variance_amount` | DECIMAL(18,4) | Variance | actual - budgeted | currency | System |
| `variance_pct` | DECIMAL(8,4) | Variance % | (actual-budgeted)/budgeted*100 | % | System |
| `period` | VARCHAR(20) | Period | MONTHLY, QUARTERLY, ANNUAL | - | User/API |
| `period_start` | DATE | Period start | Date | - | User/API |
| `period_end` | DATE | Period end | Date | - | User/API |

### ExchangeRate (Tasa de Cambio)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `from_currency` | CHAR(3) | From currency | COP, MXN, CLP, ARS, USD, EUR | - | System |
| `to_currency` | CHAR(3) | To currency | COP, MXN, CLP, ARS, USD, EUR | - | System |
| `rate` | DECIMAL(18,6) | Exchange rate | > 0 | - | System/Provider |
| `rate_date` | DATE | Rate date | Date | - | System |
| `source` | VARCHAR(20) | Source | CENTRAL_BANK, MANUAL, PROVIDER | - | System |

### TaxFiling (Declaración Fiscal)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `country` | CHAR(2) | Country | CO, CL, MX, AR | - | System |
| `filing_type` | VARCHAR(30) | Filing type | VAT, INCOME, WITHHOLDING, ICA, IIBB, PPM, DIOT, EXOGENOUS | - | System |
| `period` | VARCHAR(20) | Period | MONTHLY, BIMONTHLY, QUARTERLY, ANNUAL | - | System |
| `period_start` | DATE | Period start | Date | - | System |
| `period_end` | DATE | Period end | Date | - | System |
| `due_date` | DATE | Due date | Date | - | System |
| `status` | VARCHAR(20) | Status | PENDING, PREPARING, SUBMITTED, ACCEPTED, REJECTED, AMENDED | - | System |
| `amount_due` | DECIMAL(18,2) | Amount due | >= 0 | currency | System |
| `amount_paid` | DECIMAL(18,2) | Amount paid | >= 0 | currency | System |
| `submission_ref` | VARCHAR(100) | Submission ref | Gov tracking number | - | System |
| `portal_url` | VARCHAR(500) | Portal URL | Gov portal link | - | System |
| `attachments` | JSONB | Attachments | [PDF, XML, receipts] | - | System |

### BankAccount (Cuenta Bancaria)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `account_number` | VARCHAR(50) | Account number | Bank format | - | User/API |
| `account_name` | VARCHAR(100) | Account name | Text | - | User/API |
| `bank_name` | VARCHAR(100) | Bank name | Text | - | User/API |
| `bank_code` | VARCHAR(20) | Bank code | SWIFT/BIC or local | - | User/API |
| `account_type` | VARCHAR(20) | Type | CHECKING, SAVINGS, CREDIT, INVESTMENT | - | User/API |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | System |
| `iban` | VARCHAR(50) | IBAN | IBAN format | - | User/API |
| `swift_bic` | VARCHAR(20) | SWIFT/BIC | SWIFT/BIC code | - | User/API |
| `account_holder` | VARCHAR(200) | Account holder | Text | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `current_balance` | DECIMAL(18,2) | Current balance | Decimal | currency | System |
| `available_balance` | DECIMAL(18,2) | Available balance | Decimal | currency | System |
| `last_sync_at` | TIMESTAMPTZ | Last sync | ISO 8601 UTC | - | System |

### BankStatement (Extracto Bancario)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `bank_account_id` | UUID | Bank account | FK → bank_accounts | - | System |
| `statement_number` | VARCHAR(50) | Statement number | Bank format | - | System |
| `statement_date` | DATE | Statement date | Date | - | System |
| `period_start` | DATE | Period start | Date | - | System |
| `period_end` | DATE | Period end | Date | - | System |
| `opening_balance` | DECIMAL(18,2) | Opening balance | Decimal | currency | System |
| `closing_balance` | DECIMAL(18,2) | Closing balance | Decimal | currency | System |
| `file_path` | VARCHAR(500) | File path | MT940/OFX/CSV/PDF path | - | System |
| `status` | VARCHAR(20) | Status | PENDING, PROCESSED, RECONCILED, ERROR | - | System |

### BankTransaction (Transacción Bancaria)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `bank_statement_id` | UUID | Bank statement | FK → bank_statements | - | System |
| `bank_account_id` | UUID | Bank account | FK → bank_accounts | - | System |
| `transaction_date` | TIMESTAMPTZ | Transaction date | ISO 8601 UTC | - | System |
| `description` | TEXT | Description | Text | - | System |
| `amount` | DECIMAL(18,2) | Amount | Decimal | currency | System |
| `type` | VARCHAR(10) | Type | DEBIT, CREDIT | - | System |
| `category` | VARCHAR(30) | Category | TRANSFER, PAYMENT, FEE, INTEREST, LOAN, PAYROLL, TAX | - | System |
| `reference` | VARCHAR(100) | Reference | Transfer ID, check #, invoice # | - | System |
| `counterparty_name` | VARCHAR(200) | Counterparty | Text | - | System |
| `counterparty_account` | VARCHAR(50) | Counterparty account | Account number | - | System |
| `status` | VARCHAR(20) | Status | PENDING, POSTED, RECONCILED, DISPUTED | - | System |
| `matched_transaction_id` | UUID | Matched transaction | FK → Journal Entry, Payment, Invoice | - | System |

### CashFlowProjection (Proyección de Flujo de Caja)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Projection name | 13_WEEK, MONTHLY, QUARTERLY, ANNUAL | - | User/API |
| `projection_date` | DATE | Projection date | Date | - | User/API |
| `scenarios` | JSONB | Scenarios | {optimistic, realistic, pessimistic} | - | User/API |
| `assumptions` | JSONB | Assumptions | {growth_rates, collection_rates, payment_terms} | - | User/API |
| `projections` | JSONB | Projections | {weekly/monthly inflows/outflows} | - | User/API |
| `alerts` | JSONB | Alerts | {cash_gap, covenant_breach, liquidity_ratio} | - | System |
| `status` | VARCHAR(20) | Status | DRAFT, ACTIVE, ARCHIVED | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `AccountCode` | string | Chart of accounts format per country |
| `JournalEntryNumber` | string | JE-XXXXXX format |
| `Currency` | char(3) | ISO 4217 |
| `ExchangeRate` | decimal(18,6) | > 0, 6 decimals |
| `DebitCreditAmount` | decimal(18,4) | >= 0, one side must be 0 |
| `BudgetAmount` | decimal(18,4) | >= 0 |
| `VariancePct` | decimal(8,4) | -100 to +∞ |
| `TaxRate` | decimal(5,4) | 0-1 |
| `InterestRate` | decimal(8,6) | >= 0 |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `JournalEntryPosted` | {entry_id, tenant_id, entry_date, total_debit, total_credit, posted_by} | Journal entry posted |
| `JournalEntryReversed` | {entry_id, tenant_id, reversal_reason, reversed_by} | Entry reversed |
| `BudgetApproved` | {budget_id, tenant_id, period, approved_by, total_amount} | Budget approved |
| `BudgetVarianceAlert` | {budget_line_id, variance_pct, threshold, actual, budgeted} | Variance > threshold |
| `ExchangeRateUpdated` | {from_currency, to_currency, old_rate, new_rate, rate_date, source} | Rate updated |
| `TaxFilingSubmitted` | {filing_id, tenant_id, country, filing_type, period, amount_due} | Tax filing submitted |
| `TaxFilingAccepted` | {filing_id, submission_ref, accepted_at} | Tax filing accepted |
| `BankStatementImported` | {statement_id, bank_account_id, period, transaction_count} | Bank statement imported |
| `BankReconciliationCompleted` | {bank_account_id, statement_id, matched_count, variance_amount} | Reconciliation complete |
| `CashFlowGapAlert` | {projection_id, gap_date, gap_amount, severity} | Cash gap projected |
| `CovenantBreachAlert` | {covenant_id, current_value, threshold, breach_date} | Covenant breached |

## Recommended Indexes (PostgreSQL)

```sql
-- Account
CREATE INDEX idx_accounts_tenant_code ON accounts (tenant_id, code);
CREATE INDEX idx_accounts_tenant_type ON accounts (tenant_id, type);
CREATE INDEX idx_accounts_tenant_parent ON accounts (tenant_id, parent_account_id);

-- JournalEntry
CREATE INDEX idx_journal_entries_tenant_date ON journal_entries (tenant_id, entry_date DESC);
CREATE INDEX idx_journal_entries_tenant_status ON journal_entries (tenant_id, status);
CREATE INDEX idx_journal_entries_tenant_ref ON journal_entries (tenant_id, reference, reference_id);

-- JournalLine
CREATE INDEX idx_journal_lines_entry ON journal_lines (journal_entry_id);
CREATE INDEX idx_journal_lines_tenant_account_date ON journal_lines (tenant_id, account_id, entry_date DESC);
CREATE INDEX idx_journal_lines_tenant_cost_center ON journal_lines (tenant_id, cost_center_id);

-- Budget
CREATE INDEX idx_budgets_tenant_status ON budgets (tenant_id, status);
CREATE INDEX idx_budgets_tenant_dates ON budgets (tenant_id, period_start, period_end);

-- BudgetLine
CREATE INDEX idx_budget_lines_budget ON budget_lines (budget_id);
CREATE INDEX idx_budget_lines_account ON budget_lines (account_id);
CREATE INDEX idx_budget_lines_cost_center ON budget_lines (cost_center_id);

-- ExchangeRate
CREATE UNIQUE INDEX idx_exchange_rates_tenant_currencies_date 
  ON exchange_rates (tenant_id, from_currency, to_currency, rate_date);

-- TaxFiling
CREATE INDEX idx_tax_filings_tenant_country ON tax_filings (tenant_id, country);
CREATE INDEX idx_tax_filings_tenant_due ON tax_filings (tenant_id, due_date) WHERE status IN ('PENDING', 'PREPARING');
CREATE INDEX idx_tax_filings_tenant_type ON tax_filings (tenant_id, filing_type);

-- BankAccount
CREATE INDEX idx_bank_accounts_tenant_active ON bank_accounts (tenant_id, active);

-- BankStatement
CREATE INDEX idx_bank_statements_account_date ON bank_statements (bank_account_id, statement_date DESC);

-- BankTransaction
CREATE INDEX idx_bank_transactions_statement ON bank_transactions (bank_statement_id);
CREATE INDEX idx_bank_transactions_account_date ON bank_transactions (bank_account_id, transaction_date DESC);
CREATE INDEX idx_bank_transactions_matched ON bank_transactions (matched_transaction_id) WHERE matched_transaction_id IS NOT NULL;

-- CashFlowProjection
CREATE INDEX idx_cash_flow_projections_tenant_date ON cash_flow_projections (tenant_id, projection_date DESC);
```

## Business Rules (Invariants)

1. **Double-entry**: Every journal entry must balance (Σdebit = Σcredit)
2. **Entry numbering**: Sequential, no gaps (JE-XXXXXX)
3. **Posting irreversibility**: Posted entries cannot be modified, only reversed
3. **Reversal**: Creates new entry with opposite signs, references original
4. **Budget control**: Actuals cannot exceed budgeted without approval (soft/hard limits)
4. **Multi-currency**: Base currency per tenant, all amounts stored in base + original currency
5. **Exchange rates**: Daily rates from Central Bank, manual override allowed
6. **Tax compliance**: Filing deadlines per country, auto-reminders 30/15/7/1 days
7. **Bank reconciliation**: All transactions must be matched/unmatched explained
8. **Cash flow**: 13-week rolling projection, scenarios (optimistic/realistic/pessimistic)
9. **Audit trail**: All financial changes logged with user, timestamp, before/after
10. **Segregation of duties**: Creator ≠ Poster ≠ Approver for journal entries

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/finance/infrastructure/sqlc/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/finance/`
- **Zod Schemas:** For API validation → `packages/schemas/src/finance/`