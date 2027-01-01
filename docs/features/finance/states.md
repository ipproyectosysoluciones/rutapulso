---
title: Finance — State Machines
owner: finance-team
sources:
  - apps/frontend/src/app/features/finance/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Finance — State Machines

## JournalEntry Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create entry
    
    DRAFT --> POSTED : Post entry
    DRAFT --> CANCELLED : Discard draft
    
    POSTED --> REVERSED : Reverse entry
    POSTED --> VOIDED : Void (error correction)
    
    REVERSED --> [*] : Terminal (reversal posted)
    VOIDED --> [*] : Terminal
    CANCELLED --> [*] : Terminal
    
    note right of DRAFT
        Being drafted.
        Not yet balanced.
        Editable.
    end note
    
    note right of POSTED
        Balanced (debits = credits).
        Posted to GL.
        Immutable (only reversible).
    end note
    
    note right of REVERSED
        Reversal entry created.
        Original entry referenced.
        Both entries posted.
    end note
    
    note right of VOIDED
        Voided due to error.
        Reversal created.
        Both entries posted.
    end note
```

### JournalEntry Transitions

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `DRAFT → POSTED` | Post entry | Balanced (debits = credits), valid accounts | `entry.Post(userID)` |
| `DRAFT → CANCELLED` | Discard | Before posting | `entry.Cancel(userID, reason)` |
| `POSTED → REVERSED` | Reverse entry | Valid reason, creates reversal entry | `entry.Reverse(userID, reason)` |
| `POSTED → VOIDED` | Void (error) | Same as reversal but marks original as void | `entry.Void(userID, reason)` |
| `DRAFT → CANCELLED` | Discard | Before posting | `entry.Cancel(userID, reason)` |

### Posting Validation

```go
func (j *JournalEntry) Post(userID uuid.UUID) error {
    if j.Status != JournalEntryStatusDraft {
        return errors.NewConflictError("Only DRAFT entries can be posted")
    }
    
    // 1. Validate balance
    var totalDebit, totalCredit decimal.Decimal
    for _, line := range j.Lines {
        totalDebit = totalDebit.Add(line.DebitAmount)
        totalCredit = totalCredit.Add(line.CreditAmount)
    }
    
    if !totalDebit.Equal(totalCredit) {
        return errors.NewValidationError(
            fmt.Sprintf("Entry not balanced: Debit %s != Credit %s", totalDebit, totalCredit))
    }
    
    // 2. Validate all accounts exist and active
    for _, line := range j.Lines {
        if !line.Account.Active {
            return errors.NewValidationError(fmt.Sprintf("Account %s is inactive", line.Account.Code))
        }
    }
    
    // 3. Post
    j.Status = JournalEntryStatusPosted
    j.PostedBy = &userID
    now := time.Now().UTC()
    j.PostedAt = &now
    
    return nil
}
```

---

## Budget Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create budget
    
    DRAFT --> ACTIVE : Approve budget
    DRAFT --> ARCHIVED : Discard
    
    ACTIVE --> CLOSED : Period ended
    ACTIVE --> ARCHIVED : Superseded
    
    CLOSED --> ARCHIVED : Archive after review
    
    note right of DRAFT
        Being drafted.
        Not yet approved.
        Editable.
    end note
    
    note right of ACTIVE
        Approved for period.
        Tracking actuals vs budget.
        Variance alerts active.
    end note
    
    note right of CLOSED
        Period ended.
        Final actuals recorded.
        Variance analysis complete.
        Ready for audit.
    end note
```

### Budget Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `DRAFT → ACTIVE` | Approve budget | Approver has authority, period valid | `budget.Approve(approverID)` |
| `ACTIVE → CLOSED` | Period ends | Period_end <= today, all actuals posted | `budget.Close(userID)` |
| `ACTIVE → ARCHIVED` | Superseded | New budget for same period approved | `budget.Archive(userID)` |
| `DRAFT → ARCHIVED` | Discard | Before approval | `budget.Archive(userID)` |

---

## BudgetLine Variance Status (Sub-state)

```mermaid
stateDiagram-v2
    [*] --> WITHIN_TOLERANCE : |variance_pct| <= threshold
    
    WITHIN_TOLERANCE --> WARNING : |variance_pct| > warning_threshold
    WITHIN_TOLERANCE --> CRITICAL : |variance_pct| > critical_threshold
    
    WARNING --> CRITICAL : |variance_pct| > critical_threshold
    WARNING --> WITHIN_TOLERANCE : |variance_pct| <= warning_threshold
    
    CRITICAL --> WARNING : |variance_pct| <= critical_threshold
    CRITICAL --> WITHIN_TOLERANCE : |variance_pct| <= warning_threshold
    
    note right of WITHIN_TOLERANCE
        Actual vs Budget within limits.
        Green status.
        No action needed.
    end note
    
    note right of WARNING
        Variance exceeds warning threshold.
        Yellow status.
        Alert to cost center manager.
    end note
    
    note right of CRITICAL
        Variance exceeds critical threshold.
        Red status.
        Escalation to finance director.
        Immediate action required.
    end note
```

### Variance Thresholds

| Variance % | Status | Action |
|------------|--------|--------|
| ≤ 5% | WITHIN_TOLERANCE | None |
| 5% - 10% | WARNING | Alert cost center manager |
| 10% - 20% | CRITICAL | Escalate to Finance Director |
| > 20% | CRITICAL | Immediate escalation, root cause analysis |

---

## TaxFiling Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Filing period opens
    
    PENDING --> PREPARING : Start preparation
    PENDING --> SUBMITTED : Auto-submit (if configured)
    
    PREPARING --> SUBMITTED : Submit to authority
    PREPARING --> PENDING : Pause preparation
    
    SUBMITTED --> ACCEPTED : Authority accepts
    SUBMITTED --> REJECTED : Authority rejects
    SUBMITTED --> AMENDED : Amendment filed
    
    REJECTED --> PREPARING : Fix errors & resubmit
    REJECTED --> AMENDED : File amendment
    
    AMENDED --> SUBMITTED : Resubmit amendment
    AMENDED --> ACCEPTED : Amendment accepted
    AMENDED --> REJECTED : Amendment rejected
    
    ACCEPTED --> [*] : Terminal
    AMENDED (accepted) --> [*] : Terminal
    
    note right of PENDING
        Filing period open.
        Data collection.
        Calculations in progress.
    end note
    
    note right of PREPARING
        Draft being prepared.
        Validations running.
        Review in progress.
    end note
    
    note right of SUBMITTED
        Submitted to authority.
        Awaiting response.
        Tracking submission ref.
    end note
    
    note right of REJECTED
        Authority rejected.
        Errors logged.
        Fix & resubmit.
    end note
    
    note right of ACCEPTED
        Accepted by authority.
        Confirmation received.
        Filing complete.
    end note
```

### Tax Filing Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `PENDING → PREPARING` | Start preparation | User initiates | `filing.StartPreparation(userID)` |
| `PREPARING → SUBMITTED` | Submit to authority | Validations pass, attachments ready | `filing.Submit(userID)` |
| `SUBMITTED → ACCEPTED` | Authority accepts | Webhook / polling confirmation | `filing.MarkAccepted(ref)` |
| `SUBMITTED → REJECTED` | Authority rejects | Webhook / polling rejection | `filing.MarkRejected(errors)` |
| `SUBMITTED → AMENDED` | File amendment | New data available | `filing.Amend(userID, changes)` |
| `REJECTED → PREPARING` | Fix errors | Errors fixed, ready to resubmit | `filing.PrepareResubmit(userID)` |
| `AMENDED → SUBMITTED` | Resubmit amendment | Amendment ready | `filing.SubmitAmendment(userID)` |

---

## BankReconciliation Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Statement imported
    
    PENDING --> IN_PROGRESS : Start reconciliation
    PENDING --> ERROR : Import failed
    
    IN_PROGRESS --> RECONCILED : All matched
    IN_PROGRESS --> VARIANCE : Unmatched items
    
    VARIANCE --> INVESTIGATING : Analyst assigned
    VARIANCE --> RECONCILED : All resolved
    
    INVESTIGATING --> RECONCILED : All resolved
    INVESTIGATING --> VARIANCE : More issues found
    
    RECONCILED --> [*] : Terminal
    ERROR --> PENDING : Retry import
    
    note right of PENDING
        Statement imported.
        Awaiting reconciliation.
        Auto-match attempted.
    end note
    
    note right of IN_PROGRESS
        Matching transactions.
        Auto-match rules applied.
        Manual matching for exceptions.
    end note
    
    note right of VARIANCE
        Unmatched items exist.
        Analyst investigating.
        Timing differences, fees, errors.
    end note
    
    note right of INVESTIGATING
        Analyst reviewing.
        Root cause analysis.
        Adjustments if needed.
    end note
    
    note right of RECONCILED
        All matched.
        Zero variance.
        Signed off by manager.
    end note
```

### Reconciliation Flow

```mermaid
sequenceDiagram
    participant User as Finance User
    participant System as Reconciliation System
    participant Analyst as Analyst
    participant Manager as Finance Manager
    
    User->>System: Import bank statement (MT940/OFX/CSV)
    System->>System: Parse transactions
    System->>System: Auto-match (exact amount + date + reference)
    System->>System: Remaining → VARIANCE
    
    alt Zero variance
        System->>System: Status → RECONCILED
    else Variance exists
        System->>Analyst: Assign variance items
        Analyst->>System: Investigate (timing, fees, errors)
        
        alt Timing difference
            Analyst->>System: Mark as timing difference
        else Bank error
            Analyst->>System: Flag for bank dispute
        else Our error
            Analyst->>System: Create adjustment entry
        end
        
        System->>System: All resolved → RECONCILED
    end
    
    Manager->>System: Review & Sign-off
    System->>System: Status → RECONCILED (signed off)
```

### Reconciliation Status Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `PENDING → IN_PROGRESS` | User starts | Statement imported | `recon.Start(userID)` |
| `IN_PROGRESS → RECONCILED` | All matched | Zero variance | `recon.Complete(userID)` |
| `IN_PROGRESS → VARIANCE` | Unmatched items | Variance > 0 | Auto |
| `VARIANCE → INVESTIGATING` | Analyst assigned | Analyst claims | `recon.AssignAnalyst(analystID)` |
| `INVESTIGATING → RECONCILED` | All resolved | Zero variance | `recon.Resolve(analystID)` |
| `INVESTIGATING → VARIANCE` | More issues | New issues found | `recon.Reopen(analystID)` |

---

## BankAccount Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Open account
    
    ACTIVE --> INACTIVE : Close account
    ACTIVE --> FROZEN : Compliance / Fraud
    ACTIVE --> CLOSED : Close permanently
    
    INACTIVE --> ACTIVE : Reopen
    INACTIVE --> CLOSED : Close permanently
    
    FROZEN --> ACTIVE : Unfreeze (compliance cleared)
    FROZEN --> CLOSED : Close permanently
    
    CLOSED --> [*] : Terminal
    
    note right of ACTIVE
        Operational.
        Transactions allowed.
        Reconciliation active.
    end note
    
    note right of FROZEN
        Blocked by compliance.
        No transactions allowed.
        Investigation ongoing.
    end note
    
    note right of CLOSED
        Permanently closed.
        No transactions.
        Historical only.
    end note
```

---

## CashFlowProjection Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create projection
    
    DRAFT --> ACTIVE : Activate for period
    DRAFT --> ARCHIVED : Discard
    
    ACTIVE --> ARCHIVED : Period ended / Superseded
    
    note right of DRAFT
        Building assumptions.
        Scenario modeling.
        Not yet published.
    end note
    
    note right of ACTIVE
        Active for decision making.
        Alerts enabled.
        Updated weekly.
    end note
```

---

## ExchangeRate Status (Implicit via Source)

```mermaid
stateDiagram-v2
    [*] --> CURRENT : Rate loaded
    
    CURRENT --> STALE : Age > 24h (auto rates)
    CURRENT --> OVERRIDDEN : Manual override
    
    STALE --> CURRENT : Auto-refresh (Central Bank)
    STALE --> OVERRIDDEN : Manual update
    
    OVERRIDDEN --> CURRENT : Override removed
    OVERRIDDEN --> STALE : Override expired
    
    note right of CURRENT
        Fresh rate (< 24h).
        From Central Bank or Provider.
    end note
    
    note right of STALE
        > 24h old.
        Auto-refresh queued.
        Manual override possible.
    end note
    
    note right of OVERRIDDEN
        Manual rate set.
        Expires in 24h or manual removal.
        Audit trail maintained.
    end note
```

---

## CashFlowProjection Alert Status

```mermaid
stateDiagram-v2
    [*] --> OK : Projection healthy
    
    OK --> WARNING : Cash gap projected < 4 weeks
    OK --> CRITICAL : Cash gap projected < 2 weeks
    
    WARNING --> CRITICAL : Gap worsens
    WARNING --> OK : Gap resolved (> 4 weeks)
    
    CRITICAL --> WARNING : Gap improves (2-4 weeks)
    CRITICAL --> OK : Gap resolved (> 4 weeks)
    
    note right of OK
        Cash position healthy.
        13-week projection positive.
        No immediate concerns.
    end note
    
    note right of WARNING
        Cash gap projected in 2-4 weeks.
        Alert to Finance Director.
        Review collections/payments.
    end note
    
    note right of CRITICAL
        Cash gap < 2 weeks.
        Immediate escalation.
        Emergency measures: credit line, delay payments, accelerate collections.
    end note
```

### Cash Flow Alert Thresholds

| Projected Gap | Status | Escalation |
|---------------|--------|------------|
| > 4 weeks | OK | None |
| 2-4 weeks | WARNING | Finance Director alert |
| < 2 weeks | CRITICAL | CFO + CEO alert, emergency measures |

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| JournalEntry | DRAFT → POSTED | `journal_entry.go` | `Post()` | `TestJE_Post` |
| JournalEntry | POSTED → REVERSED | `journal_entry.go` | `Reverse()` | `TestJE_Reverse` |
| JournalEntry | POSTED → VOIDED | `journal_entry.go` | `Void()` | `TestJE_Void` |
| Budget | DRAFT → ACTIVE | `budget.go` | `Approve()` | `TestBudget_Approve` |
| Budget | ACTIVE → CLOSED | `budget.go` | `Close()` | `TestBudget_Close` |
| BudgetLine | WITHIN_TOLERANCE → WARNING | `budget_line.go` | `Evaluate()` (job) | `TestBL_Warning` |
| BudgetLine | WARNING → CRITICAL | `budget_line.go` | `Evaluate()` (job) | `TestBL_Critical` |
| TaxFiling | PENDING → PREPARING | `tax_filing.go` | `StartPreparation()` | `TestTF_StartPrep` |
| TaxFiling | PREPARING → SUBMITTED | `tax_filing.go` | `Submit()` | `TestTF_Submit` |
| TaxFiling | SUBMITTED → ACCEPTED | `tax_filing.go` | `MarkAccepted()` | `TestTF_Accepted` |
| TaxFiling | SUBMITTED → REJECTED | `tax_filing.go` | `MarkRejected()` | `TestTF_Rejected` |
| TaxFiling | SUBMITTED → AMENDED | `tax_filing.go` | `Amend()` | `TestTF_Amend` |
| BankReconciliation | PENDING → IN_PROGRESS | `bank_recon.go` | `Start()` | `TestRecon_Start` |
| BankReconciliation | IN_PROGRESS → RECONCILED | `bank_recon.go` | `Complete()` | `TestRecon_Complete` |
| BankReconciliation | IN_PROGRESS → VARIANCE | `bank_recon.go` | Auto | `TestRecon_Variance` |
| BankAccount | ACTIVE → FROZEN | `bank_account.go` | `Freeze()` | `TestBA_Freeze` |
| BankAccount | FROZEN → ACTIVE | `bank_account.go` | `Unfreeze()` | `TestBA_Unfreeze` |
| CashFlowProjection | OK → WARNING | `cash_flow.go` | `Evaluate()` (job) | `TestCFP_Warning` |
| CashFlowProjection | WARNING → CRITICAL | `cash_flow.go` | `Evaluate()` (job) | `TestCFP_Critical` |
| ExchangeRate | CURRENT → STALE | `exchange_rate.go` | (Auto-job) | `TestER_Stale` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **FIN-01** | Code allows `VOIDED → POSTED` (re-post voided entry) | High | Add guard `if je.Status == VOIDED { return error }` in `Post()` |
| **FIN-02** | `REVERSED` entry can be `REVERSED` again (double reversal) | High | Add guard `if je.Status == REVERSED { return error }` |
| **FIN-03** | Budget `CLOSED` can transition to `ACTIVE` (reopen) | High | Add guard `if budget.Status == CLOSED { return error }` |
| **FIN-04** | TaxFiling `ACCEPTED` can transition to `SUBMITTED` | High | Add guard `if filing.Status == ACCEPTED { return error }` |
| **FIN-05** | BankReconciliation `RECONCILED` can transition to `IN_PROGRESS` | High | Add guard `if recon.Status == RECONCILED { return error }` |
| **FIN-06** | BankAccount `CLOSED` can transition to `ACTIVE` | High | Add guard `if account.Status == CLOSED { return error }` |
| **FIN-07** | CashFlowProjection `CRITICAL` doesn't auto-escalate to CFO | Medium | Add escalation in `Evaluate()` when CRITICAL |

## Related Decisions

- [Finance Data](data.md) — Schema, Chart of Accounts, Events
- [Finance Flows](flows.md) — Journal Entries, Reconciliation, Tax Filing, Cash Flow
- [Inventory Flows](../inventory/flows.md) — 3-way matching, PO Invoice
- [CRM Flows](../crm/flows.md) — Invoice, Payment, Reconciliation
- [ADR-0005](../../adr/0005-cqrs-complex-domains.md): CQRS in Finance