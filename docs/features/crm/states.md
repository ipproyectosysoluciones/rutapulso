---
title: CRM — State Machines
owner: crm-team
sources:
  - apps/frontend/src/app/features/crm/
  - docs/PRD.md
verified: 9f56310
status: current
---

# CRM — State Machines

## Lead Status

```mermaid
stateDiagram-v2
    [*] --> NEW : Lead created
    
    NEW --> CONTACTED : First contact made
    NEW --> LOST : Unqualified / Duplicate
    
    CONTACTED --> QUALIFIED : Meets criteria (BANT)
    CONTACTED --> NURTURING : Not ready yet
    CONTACTED --> LOST : Not interested / Unqualified
    
    NURTURING --> QUALIFIED : Became ready
    NURTURING --> CONTACTED : Re-engaged
    NURTURING --> LOST : Unresponsive / Unqualified
    
    QUALIFIED --> PROPOSAL : Opportunity created
    QUALIFIED --> NURTURING : Not ready yet
    QUALIFIED --> LOST : Lost interest
    
    PROPOSAL --> NEGOTIATION : Proposal sent
    PROPOSAL --> LOST : Rejected
    
    NEGOTIATION --> WON : Agreement reached
    NEGOTIATION --> LOST : Failed to agree
    
    WON --> [*] : Convert to Customer
    LOST --> [*] : Terminal
    
    note right of NEW
        Fresh lead.
        Source tracked.
        Awaiting first contact.
    end note
    
    note right of CONTACTED
        First touch made.
        Gathering info (BANT).
        Budget, Authority, Need, Timeline.
    end note
    
    note right of QUALIFIED
        Meets criteria.
        Ready for proposal.
        Converted to Opportunity.
    end note
    
    note right of PROPOSAL
        Formal quote sent.
        Awaiting response.
        Tracking views/acceptance.
    end note
    
    note right of NEGOTIATION
        Terms discussed.
        Price, scope, terms.
        Final push to close.
    end note
    
    note right of WON
        Deal closed.
        Convert to Customer.
        Generate first Invoice.
        Onboard.
    end note
    
    note right of LOST
        Document reason.
        Competitor? Price? Timing?
        Add to nurture if timing.
    end note
```

### Lead Transitions

| Transition | Trigger | Guard | Code (Go) |
|------------|---------|-------|-----------|
| `NEW → CONTACTED` | First contact | Contact logged (call, email, meeting) | `lead.Contact(userID, channel, notes)` |
| `CONTACTED → QUALIFIED` | BANT met | Budget > 0, Authority confirmed, Need identified, Timeline set | `lead.Qualify(userID, bant)` |
| `CONTACTED → NURTURING` | Not ready | No budget/timeline yet, but interested | `lead.Nurture(userID, reason)` |
| `QUALIFIED → PROPOSAL` | Create opportunity | Opportunity created from lead | `lead.ConvertToOpportunity(userID)` |
| `PROPOSAL → NEGOTIATION` | Quote sent | Quote status → SENT | `opportunity.SendProposal(userID, quoteID)` |
| `NEGOTIATION → WON` | Agreement | Contract signed, PO received | `opportunity.Win(userID, contractID)` |
| `* → LOST` | Lost | Reason documented | `lead.Lose(userID, reason, competitor)` |

---

## Opportunity Stage

```mermaid
stateDiagram-v2
    [*] --> PROSPECTING : Opportunity created
    
    PROSPECTING --> QUALIFICATION : Lead qualified
    PROSPECTING --> LOST : Not viable
    
    QUALIFICATION --> PROPOSAL : Needs defined
    QUALIFICATION --> PROSPECTING : Need more info
    QUALIFICATION --> LOST : Not qualified
    
    PROPOSAL --> NEGOTIATION : Quote sent
    PROPOSAL --> QUALIFICATION : Need changes
    PROPOSAL --> LOST : Rejected
    
    NEGOTIATION --> CLOSING : Terms agreed
    NEGOTIATION --> PROPOSAL : Revisions needed
    NEGOTIATION --> LOST : Walk away
    
    CLOSING --> WON : Contract signed
    CLOSING --> NEGOTIATION : Last-minute changes
    CLOSING --> LOST : Fell through
    
    WON --> [*] : Convert to Customer
    LOST --> [*] : Terminal
    
    note right of PROSPECTING
        Identifying opportunity.
        Researching customer.
        Initial outreach.
    end note
    
    note right of QUALIFICATION
        Validating BANT.
        Discovery calls.
        Technical fit assessment.
    end note
    
    note right of PROPOSAL
        Formal quote delivered.
        Tracking views/opens.
        Follow-up scheduled.
    end note
    
    note right of NEGOTIATION
        Discussing terms.
        Price, scope, timeline.
        Legal review if needed.
    end note
    
    note right of CLOSING
        Final steps.
        Contract review.
        Signature collection.
        PO received.
    end note
```

### Opportunity Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `PROSPECTING → QUALIFICATION` | Discovery complete | BANT validated | `opp.Qualify(userID, bant)` |
| `QUALIFICATION → PROPOSAL` | Requirements clear | Quote ready | `opp.CreateProposal(userID, quoteID)` |
| `PROPOSAL → NEGOTIATION` | Quote sent | Quote status = SENT | `opp.SendProposal(userID, quoteID)` |
| `NEGOTIATION → CLOSING` | Terms agreed | Verbal agreement, PO pending | `opp.CloseDeal(userID, contractID)` |
| `CLOSING → WON` | Contract signed | PO received, contract signed | `opp.Win(userID, contractID, customerID)` |
| `* → LOST` | Lost | Reason documented | `opp.Lose(userID, reason, competitor)` |

---

## Quote Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create quote
    
    DRAFT --> SENT : Send to customer
    DRAFT --> EXPIRED : Valid_until passed
    DRAFT --> CANCELLED : Withdraw
    
    SENT --> VIEWED : Customer opens
    SENT --> ACCEPTED : Customer accepts
    SENT --> REJECTED : Customer rejects
    SENT --> EXPIRED : Valid_until passed
    
    VIEWED --> ACCEPTED : Customer accepts
    VIEWED --> REJECTED : Customer rejects
    VIEWED --> EXPIRED : Valid_until passed
    
    ACCEPTED --> CONVERTED : Convert to invoice
    ACCEPTED --> EXPIRED : Valid_until passed (rare)
    
    REJECTED --> [*] : Terminal
    EXPIRED --> [*] : Terminal
    CONVERTED --> [*] : Converted to invoice
    
    note right of DRAFT
        Building quote.
        Internal review.
        Not yet sent.
    end note
    
    note right of SENT
        Delivered to customer.
        Tracking opens/views.
        Follow-up scheduled.
    end note
    
    note right of VIEWED
        Customer opened.
        Interest confirmed.
        Follow-up triggered.
    end note
    
    note right of ACCEPTED
        Customer agreed.
        Ready to convert.
        Generate invoice.
    end note
    
    note right of REJECTED
        Customer declined.
        Capture reason.
        Competitor? Price? Scope?
    end note
    
    note right of EXPIRED
        Past valid_until.
        Auto-expire job.
        Can extend if needed.
    end note
```

### Quote Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `DRAFT → SENT` | Send to customer | Valid_until >= today, all lines valid | `quote.Send(userID, channel)` |
| `SENT → VIEWED` | Customer opens | Track pixel / webhook | `quote.MarkViewed()` |
| `SENT/VIEWED → ACCEPTED` | Customer accepts | Digital signature / button click | `quote.Accept(userID, signature)` |
| `SENT/VIEWED → REJECTED` | Customer rejects | Rejection reason captured | `quote.Reject(userID, reason)` |
| `SENT/VIEWED → EXPIRED` | Date passed | `valid_until < now()` | Auto (daily job) |
| `ACCEPTED → CONVERTED` | Convert to invoice | Generate invoice from quote | `quote.ConvertToInvoice(userID)` |
| `DRAFT → CANCELLED` | Withdraw | Before sending | `quote.Cancel(userID, reason)` |

---

## Invoice Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create invoice
    
    DRAFT --> SENT : Send to customer
    DRAFT --> CANCELLED : Void before send
    
    SENT --> VIEWED : Customer opens
    SENT --> PARTIAL_PAID : Partial payment
    SENT --> PAID : Full payment
    SENT --> OVERDUE : Due date passed
    SENT --> CANCELLED : Credit note / Void
    
    VIEWED --> PARTIAL_PAID : Partial payment
    VIEWED --> PAID : Full payment
    VIEWED --> OVERDUE : Due date passed
    
    PARTIAL_PAID --> PAID : Full payment received
    PARTIAL_PAID --> OVERDUE : Due date passed
    
    PAID --> REFUNDED : Refund issued
    PAID --> [*] : Terminal
    
    OVERDUE --> PARTIAL_PAID : Partial payment
    OVERDUE --> PAID : Full payment
    OVERDUE --> CANCELLED : Write-off / Credit note
    
    REFUNDED --> [*] : Terminal
    CANCELLED --> [*] : Terminal
    
    note right of DRAFT
        Draft invoice.
        Internal review.
        Not yet sent.
    end note
    
    note right of SENT
        Sent to customer.
        E-invoice submitted (if applicable).
        Tracking delivery/opens.
    end note
    
    note right of VIEWED
        Customer opened.
        Interest confirmed.
        Payment link clicked?
    end note
    
    note right of PARTIAL_PAID
        Partial payment received.
        Balance due > 0.
        Collection follow-up.
    end note
    
    note right of PAID
        Fully paid.
        Balance = 0.
        Reconciliation ready.
    end note
    
    note right of OVERDUE
        Past due_date.
        Collection workflow active.
        Escalation per aging.
    end note
    
    note right of CANCELLED
        Voided / Credit note issued.
        E-invoice cancelled (if sent).
        Stock reservations released.
    end note
```

### Invoice Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `DRAFT → SENT` | Send to customer | E-invoice submitted (if required), valid data | `invoice.Send(userID, channel)` |
| `SENT → VIEWED` | Customer opens | Track pixel / webhook | `invoice.MarkViewed()` |
| `SENT/VIEWED → PARTIAL_PAID` | Payment received | Amount < total, > 0 | `invoice.ApplyPayment(paymentID)` |
| `SENT/VIEWED/PARTIAL → PAID` | Full payment | `paid_amount >= total_amount` | `invoice.MarkPaid()` |
| `SENT/VIEWED/PARTIAL → OVERDUE` | Due date passed | `due_date < now()` AND `balance > 0` | Auto (daily job) |
| `OVERDUE → PARTIAL_PAID` | Partial payment | Amount > 0, < balance | `invoice.ApplyPayment(paymentID)` |
| `OVERDUE → PAID` | Full payment | `paid_amount >= total_amount` | `invoice.MarkPaid()` |
| `OVERDUE → CANCELLED` | Write-off | Credit note issued, approved | `invoice.Cancel(userID, reason)` |
| `PAID → REFUNDED` | Refund issued | Refund processed, approved | `invoice.Refund(userID, amount, reason)` |

---

## Payment Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Initiate payment
    
    PENDING --> COMPLETED : Gateway confirms
    PENDING --> FAILED : Gateway rejects
    PENDING --> REFUNDED : Refund initiated (rare)
    
    COMPLETED --> REFUNDED : Refund issued
    COMPLETED --> PARTIAL : Partial refund
    
    FAILED --> PENDING : Retry
    FAILED --> [*] : Terminal (max retries)
    
    REFUNDED --> PARTIAL : Partial refund
    REFUNDED --> [*] : Terminal
    PARTIAL --> [*] : Terminal
    
    note right of PENDING
        Awaiting gateway.
        Timeout = 30 min.
        Webhook awaited.
    end note
    
    note right of COMPLETED
        Confirmed.
        Invoice updated.
        Receipt sent.
    end note
    
    note right of FAILED
        Gateway rejected.
        Reason logged.
        Retry logic (3x).
    end note
```

---

## ServiceContract Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create contract
    
    DRAFT --> ACTIVE : Sign / Activate
    DRAFT --> CANCELLED : Abandon
    
    ACTIVE --> EXPIRED : End_date reached
    ACTIVE --> RENEWED : Renewal signed
    ACTIVE --> CANCELLED : Early termination
    
    EXPIRED --> RENEWED : Renewal signed
    EXPIRED --> [*] : Terminal (lapsed)
    
    RENEWED --> ACTIVE : New term starts
    RENEWED --> [*] : Terminal (if failed)
    
    CANCELLED --> [*] : Terminal
    
    note right of DRAFT
        Drafting terms.
        Internal review.
        Pending signatures.
    end note
    
    note right of ACTIVE
        Active service.
        Billing per frequency.
        SLA monitored.
        Renewal alerts at 90/60/30 days.
    end note
    
    note right of EXPIRED
        Term ended.
        No auto-renewal.
        Grace period 30 days.
    end note
    
    note right of RENEWED
        New term active.
        Updated terms/pricing.
        New contract_number.
    end note
```

---

## ServiceContract Billing Status (Sub-state)

```mermaid
stateDiagram-v2
    [*] --> UPCOMING : Next billing in > 7 days
    
    UPCOMING --> DUE_SOON : Billing in 1-7 days
    UPCOMING --> OVERDUE : Billing failed
    
    DUE_SOON --> PROCESSING : Auto-charge initiated
    DUE_SOON --> OVERDUE : Payment failed
    
    PROCESSING --> COMPLETED : Payment succeeded
    PROCESSING --> FAILED : Payment failed
    
    FAILED --> RETRYING : Retry scheduled
    FAILED --> OVERDUE : Max retries reached
    
    OVERDUE --> PROCESSING : Manual retry
    OVERDUE --> SUSPENDED : Service suspended
    
    SUSPENDED --> PROCESSING : Payment received
    SUSPENDED --> CANCELLED : Contract cancelled
    
    COMPLETED --> UPCOMING : Next cycle
    
    note right of DUE_SOON
        Billing in 1-7 days.
        Pre-notification sent.
        Payment method validated.
    end note
    
    note right of OVERDUE
        Payment failed.
        Retry logic (3x over 7 days).
        Service suspension at day 30.
    end note
```

---

## Activity Status

```mermaid
stateDiagram-v2
    [*] --> PLANNED : Schedule activity
    
    PLANNED --> IN_PROGRESS : Start activity
    PLANNED --> CANCELLED : Cancel before start
    
    IN_PROGRESS --> COMPLETED : Finish activity
    IN_PROGRESS --> PLANNED : Reschedule
    IN_PROGRESS --> CANCELLED : Abort
    
    COMPLETED --> [*] : Terminal
    CANCELLED --> [*] : Terminal
    
    note right of PLANNED
        Scheduled.
        Reminder set.
        Prep notes added.
    end note
    
    note right of IN_PROGRESS
        In progress.
        Real-time notes.
        Outcome tracking.
    end note
    
    note right of COMPLETED
        Completed.
        Outcome recorded.
        Follow-up tasks created.
    end note
```

---

## Contract Renewal Flow

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Contract active
    
    ACTIVE --> RENEWAL_PENDING : 90 days before expiry
    ACTIVE --> EXPIRED : No renewal, expired
    
    RENEWAL_PENDING --> NEGOTIATION : Customer engages
    RENEWAL_PENDING --> AUTO_RENEW : Auto-renewal enabled
    RENEWAL_PENDING --> LAPSED : No response, expired
    
    NEGOTIATION --> RENEWED : Terms agreed
    NEGOTIATION --> LOST : Customer declines
    
    AUTO_RENEW --> ACTIVE : Auto-renewal processed
    AUTO_RENEW --> FAILED : Payment failed
    
    RENEWED --> ACTIVE : New term active
    LOST --> [*] : Terminal
    FAILED --> RETRY : Retry payment
    FAILED --> LOST : Max retries
    
    note right of RENEWAL_PENDING
        90/60/30 day alerts.
        Proactive outreach.
        Proposal prepared.
    end note
    
    note right of NEGOTIATION
        Terms discussion.
        Pricing, scope, SLA.
        Legal review if needed.
    end note
```

---

## Code Mapping by Transition

| Entity | Transition | Go File | Function | Tests |
|--------|------------|---------|----------|-------|
| Lead | NEW → CONTACTED | `lead.go` | `Contact()` | `TestLead_Contact` |
| Lead | CONTACTED → QUALIFIED | `lead.go` | `Qualify()` | `TestLead_Qualify` |
| Lead | QUALIFIED → PROPOSAL | `lead.go` | `ConvertToOpportunity()` | `TestLead_ConvertToOpportunity` |
| Opportunity | PROSPECTING → QUALIFICATION | `opportunity.go` | `Qualify()` | `TestOpp_Qualify` |
| Opportunity | QUALIFICATION → PROPOSAL | `opportunity.go` | `CreateProposal()` | `TestOpp_CreateProposal` |
| Opportunity | PROPOSAL → NEGOTIATION | `opportunity.go` | `SendProposal()` | `TestOpp_SendProposal` |
| Opportunity | NEGOTIATION → CLOSING | `opportunity.go` | `CloseDeal()` | `TestOpp_CloseDeal` |
| Opportunity | CLOSING → WON | `opportunity.go` | `Win()` | `TestOpp_Win` |
| Quote | DRAFT → SENT | `quote.go` | `Send()` | `TestQuote_Send` |
| Quote | SENT → VIEWED | `quote.go` | `MarkViewed()` | `TestQuote_Viewed` |
| Quote | SENT/VIEWED → ACCEPTED | `quote.go` | `Accept()` | `TestQuote_Accept` |
| Quote | ACCEPTED → CONVERTED | `quote.go` | `ConvertToInvoice()` | `TestQuote_ConvertToInvoice` |
| Invoice | DRAFT → SENT | `invoice.go` | `Send()` | `TestInvoice_Send` |
| Invoice | SENT/VIEWED → PAID | `invoice.go` | `ApplyPayment()` | `TestInvoice_ApplyPayment` |
| Invoice | * → OVERDUE | `invoice.go` | (Auto-job) | `TestInvoice_Overdue` |
| Payment | PENDING → COMPLETED | `payment.go` | `Complete()` | `TestPayment_Complete` |
| ServiceContract | DRAFT → ACTIVE | `service_contract.go` | `Activate()` | `TestContract_Activate` |
| ServiceContract | ACTIVE → RENEWED | `service_contract.go` | `Renew()` | `TestContract_Renew` |
| Activity | PLANNED → IN_PROGRESS | `activity.go` | `Start()` | `TestActivity_Start` |
| Activity | IN_PROGRESS → COMPLETED | `activity.go` | `Complete()` | `TestActivity_Complete` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **CRM-01** | Code allows `LOST → QUALIFIED` (re-qualify lost lead) | Medium | Add guard `if lead.Status == LOST { return error }` |
| **CRM-02** | `CONVERTED` quote can be `SENT` again in code | High | Add guard `if quote.Status == CONVERTED { return error }` in `Send()` |
| **CRM-03** | Invoice `PAID` can transition to `PARTIAL_PAID` in code | High | Add guard `if invoice.Status == PAID { return error }` |
| **CRM-04** | Payment `COMPLETED` can transition to `PENDING` (retry) | Medium | Add guard `if payment.Status == COMPLETED { return error }` |
| **CRM-05** | Contract `EXPIRED` can transition to `ACTIVE` (re-activate) | High | Add guard `if contract.Status == EXPIRED { return error }` |
| **CRM-06** | Activity `COMPLETED` can transition to `IN_PROGRESS` | Medium | Add guard `if activity.Status == COMPLETED { return error }` |

## Related Decisions

- [CRM Data](data.md) — Schema, Events, E-invoicing
- [CRM Flows](flows.md) — Lead, Opportunity, Quote, Invoice flows
- [Finance Flows](../finance/flows.md) — Invoice, Payment, Reconciliation
- [ADR-0007](../../adr/0007-whatsapp-dual-provider.md): WhatsApp for CRM communications