---
title: CRM — Critical Flows
owner: crm-team
sources:
  - apps/frontend/src/app/features/crm/
  - docs/PRD.md
verified: 9f56310
status: current
---

# CRM — Critical Flows

## Flow 1: Lead Management (Web → Qualification → Opportunity)

```mermaid
sequenceDiagram
    participant Web as Website / Landing
    participant API as CRM API
    participant NATS as NATS
    participant Sales as Sales Rep
    participant Comms as Communications
    
    Web->>API: POST /leads\n{source: WEB, name, email, phone, company, message}
    API->>API: Validate → Create Lead (status: NEW)
    API->>NATS: Publish LeadCreatedEvent
    API-->>Web: 201 Created {lead_id}
    
    par Async
        NATS-->>Sales: LeadCreatedEvent → Assign to rep
        Sales->>API: PATCH /leads/{id}/contact\n{channel: CALL, notes}
        API->>API: Lead → CONTACTED
        NATS-->>Comms: LeadContactedEvent
        Comms->>Comms: Notify lead (WhatsApp/Email)
    end
    
    Sales->>API: PATCH /leads/{id}/qualify\n{budget: 50000, authority: DECISION_MAKER, need: FLEET_MANAGEMENT, timeline: 30_DAYS}
    API->>API: Validate BANT → Lead → QUALIFIED
    API->>API: Create Opportunity from Lead
    API->>NATS: Publish OpportunityCreatedEvent
```

### BANT Qualification Criteria

| Criteria | Question | Validation |
|----------|----------|------------|
| **Budget** | What's your budget range? | `budget > 0` AND `budget >= min_deal_size` |
| **Authority** | Are you the decision maker? | `authority IN [DECISION_MAKER, INFLUENCER]` |
| **Need** | What problem are you solving? | `need IN [FLEET_MGMT, MAINTENANCE, FUEL, TIRES, COMPLIANCE]` |
| **Timeline** | When do you need this? | `timeline <= 180_DAYS` |

### Lead → Opportunity Conversion

```go
func (l *LeadService) ConvertToOpportunity(ctx context.Context, leadID uuid.UUID, userID uuid.UUID) (*domain.Opportunity, error) {
    lead, err := l.leadRepo.GetByID(ctx, leadID)
    if err != nil { return nil, err }
    
    if lead.Status != LeadStatusQualified {
        return nil, errors.NewConflictError("Lead must be QUALIFIED to convert")
    }
    
    opp := &domain.Opportunity{
        ID:              uuid.New(),
        TenantID:        lead.TenantID,
        LeadID:          &lead.ID,
        CustomerID:      lead.CustomerID,
        AssignedTo:      lead.AssignedTo,
        Name:            fmt.Sprintf("Opportunity: %s", lead.Title),
        Description:     lead.Description,
        EstimatedValue:  lead.EstimatedValue,
        Currency:        lead.Currency,
        Stage:           OpportunityStageProposal,
        ProbabilityPct:  50,
        ExpectedCloseDate: lead.ExpectedCloseDate,
        CreatedAt:       time.Now().UTC(),
    }
    
    if err := l.oppRepo.Create(ctx, opp); err != nil {
        return nil, err
    }
    
    // Update lead status
    lead.Status = LeadStatusProposal
    lead.OpportunityID = &opp.ID
    if err := l.leadRepo.Update(ctx, lead); err != nil {
        return nil, err
    }
    
    // Publish events
    l.eventPub.Publish(ctx, OpportunityCreatedEvent{
        OpportunityID: opp.ID,
        LeadID:        lead.ID,
        TenantID:      lead.TenantID,
        AssignedTo:    opp.AssignedTo,
        EstimatedValue: opp.EstimatedValue,
    })
    
    return opp, nil
}
```

---

## Flow 2: Opportunity Pipeline (Proposal → Negotiation → Close)

```mermaid
sequenceDiagram
    participant Sales as Sales Rep
    participant FE as Frontend
    participant API as CRM API
    participant NATS as NATS
    participant Comms as Communications
    participant Legal as Legal Review
    participant Finance as Finance
    
    Sales->>FE: Create proposal for opportunity
    FE->>API: POST /opportunities/{id}/proposals\n{quote_id, terms}
    API->>API: Create proposal (stage: PROPOSAL)
    API->>NATS: Publish ProposalCreatedEvent
    API-->>FE: 201 Created
    
    Sales->>FE: Send proposal to customer
    FE->>API: PATCH /proposals/{id}/send\n{channel: EMAIL}
    API->>API: Send quote via email/WhatsApp
    API->>API: Proposal → SENT
    API->>NATS: Publish ProposalSentEvent
    
    par Customer Review
        Customer->>Email/WhatsApp: Views proposal
        Email/WhatsApp->>API: Webhook / Track pixel
        API->>API: Proposal → VIEWED
        NATS-->>Comms: ProposalViewedEvent
        Comms->>Sales: Notify "Customer viewed proposal"
    end
    
    Customer->>Email/WhatsApp: Accepts proposal
    Email/WhatsApp->>API: Webhook / Acceptance endpoint
    API->>API: Proposal → ACCEPTED
    API->>API: Generate Invoice from Proposal
    API->>NATS: Publish ProposalAcceptedEvent
    NATS-->>Finance: Generate Invoice
    NATS-->>Comms: ProposalAcceptedEvent → Notify team
```

### Proposal Acceptance Flow

```go
func (p *ProposalService) Accept(ctx context.Context, proposalID uuid.UUID, signature string) error {
    prop, err := p.proposalRepo.GetByID(ctx, proposalID)
    if err != nil { return err }
    
    if prop.Status != ProposalStatusSent && prop.Status != ProposalStatusViewed {
        return errors.NewConflictError("Proposal must be SENT or VIEWED to accept")
    }
    
    // Verify signature
    if !p.verifySignature(prop, signature) {
        return errors.NewValidationError("Invalid signature")
    }
    
    prop.Status = ProposalStatusAccepted
    prop.AcceptedAt = time.Now().UTC()
    prop.AcceptedBy = ctx.Value("user_id").(uuid.UUID)
    prop.Signature = signature
    
    if err := p.proposalRepo.Update(ctx, prop); err != nil {
        return err
    }
    
    // Convert to Invoice
    invoice, err := p.invoiceSvc.CreateFromProposal(ctx, prop)
    if err != nil { return err }
    
    // Publish events
    p.eventPub.Publish(ctx, ProposalAcceptedEvent{
        ProposalID:   prop.ID,
        InvoiceID:    invoice.ID,
        TenantID:     prop.TenantID,
        CustomerID:   prop.CustomerID,
        TotalAmount:  invoice.TotalAmount,
    })
    
    return nil
}
```

---

## Flow 3: E-Invoicing Multi-Country (CO/CL/MX/AR)

```mermaid
sequenceDiagram
    participant Finance as Finance Team
    participant FE as Frontend
    participant API as CRM/Finance API
    participant NATS as NATS
    participant EInvoice as E-Invoice Provider
    participant Gov as Gov Authority (DIAN/SII/SAT/AFIP)
    participant Customer as Customer
    
    Finance->>FE: Generate invoice from quote/contract
    FE->>API: POST /invoices\n{customer_id, lines[], payment_terms, country}
    API->>API: Validate → Create Invoice (status: DRAFT)
    API-->>FE: 201 Created {invoice_id}
    
    Finance->>FE: Review & Send
    FE->>API: PATCH /invoices/{id}/send
    API->>API: Validate (tax calcs, customer data, einvoice requirements)
    API->>EInvoice: Submit to Provider (DIAN/SII/SAT/AFIP)
    EInvoice-->>Gov: Submit XML package
    
    alt Gov Accepts
        Gov-->>EInvoice: ACCEPTED + CUFE/CAF/UUID/CAE
        EInvoice-->>API: ACCEPTED + Authorization Code
        API->>API: Invoice → SENT, einvoice_status=ACCEPTED
        API->>NATS: Publish InvoiceSentEvent
        NATS-->>Customer: Invoice delivered (Email/WhatsApp/Portal)
    else Gov Rejects
        Gov-->>EInvoice: REJECTED + Error Codes
        EInvoice-->>API: REJECTED + Errors
        API->>API: Invoice → SENT, einvoice_status=REJECTED
        API->>NATS: Publish InvoiceRejectedEvent
        NATS-->>Finance: Alert - Fix errors & resend
    end
```

### Country-Specific E-Invoicing

| Country | Authority | Format | Key Fields | Validation |
|---------|-----------|--------|------------|------------|
| **Colombia** | DIAN | UBL 2.1 | CUFE (SHA-384), QR, Resolution # | XSD + CUFE hash |
| **Chile** | SII | XML DTE | CAF, TrackID, Timbre | XSD + CAF signature |
| **Mexico** | SAT (via PAC) | CFDI 4.0 + Carta Porte 3.0 | UUID, SAT Seal, QR, Original Chain | XSD + SAT validation |
| **Argentina** | AFIP | XML FE | CAE, QR, CAE barcode | XSD + CAE validation |

### Colombia (DIAN) Flow Detail

```mermaid
sequenceDiagram
    participant API as Invoice API
    participant Provider as DIAN Provider (Carvajal/Tecnoimpresores)
    participant DIAN as DIAN
    participant NATS as NATS
    
    API->>Provider: POST /invoice\n{XML_UBL21, PDF, Resolution, Certificate}
    Provider->>DIAN: Submit ZIP (XML + PDF + Graphic)
    DIAN->>DIAN: Validate XSD, CUFE, Certificate, Resolution
    
    alt Accepted
        DIAN-->>Provider: ACCEPTED + CUFE + QR
        Provider-->>API: ACCEPTED + CUFE
        API->>API: Invoice → SENT, einvoice_status=ACCEPTED
        API->>NATS: Publish InvoiceAcceptedEvent
    else Rejected
        DIAN-->>Provider: REJECTED + Error Codes
        Provider-->>API: REJECTED + Errors
        API->>API: Invoice → SENT, einvoice_status=REJECTED
        API->>NATS: Publish InvoiceRejectedEvent
    end
    
    par Contingency (if DIAN down)
        API->>API: Enable contingency mode (Res. 000030)
        API->>API: Generate invoice offline (no CUFE)
        API->>NATS: Schedule retry (every 30min, max 72h)
        API->>NAT: Queue for DIAN submission
    end
```

### Mexico (SAT CFDI 4.0 + Carta Porte 3.0)

```mermaid
sequenceDiagram
    participant API as Invoice API
    participant PAC as PAC (Factura.com/SW/Facturalia)
    participant SAT as SAT
    participant NATS as NATS
    
    API->>PAC: POST /cfdi\n{XML_CFDI40, Carta_Porte30, Certificate}
    PAC->>SAT: Submit to SAT
    SAT->>SAT: Validate XSD, UUID, Seal, Original Chain, Carta Porte
    
    alt Timbrado Exitoso
        SAT-->>PAC: Timbrado + UUID + SAT Seal + QR
        PAC-->>API: Timbrado + UUID
        API->>API: Invoice → SENT, einvoice_status=ACCEPTED
    else Rechazado
        SAT-->>PAC: Rejection + Error Codes
        PAC-->>API: REJECTED + Errors
        API->>API: Invoice → SENT, einvoice_status=REJECTED
    end
```

---

## Flow 4: Payment Collection & Reconciliation

```mermaid
sequenceDiagram
    participant Customer as Customer
    participant Gateway as Payment Gateway (Stripe/MercadoPago/Transfer)
    participant API as Finance API
    participant NATS as NATS
    participant Finance as Finance Team
    participant Comms as Communications
    
    Customer->>Gateway: Pays invoice (Link/QR/Transfer)
    Gateway->>API: Webhook /payment/webhook\n{invoice_id, amount, method, reference, status}
    API->>API: Verify signature (HMAC)
    API->>API: Apply payment to invoice\nUpdate paid_amount, balance_due
    API->>API: If balance = 0 → Invoice → PAID
    API->>API: If balance > 0 → Invoice → PARTIAL_PAID
    API->>NAT: Publish PaymentReceivedEvent
    API-->>Gateway: 200 OK
    
    par Async
        NATS-->>Finance: PaymentReceivedEvent → GL entry
        NATS-->>Comms: PaymentReceivedEvent → Receipt to customer
        NATS-->>CRM: PaymentReceivedEvent → Update opportunity
    end
    
    alt Overdue Invoice
        Job->>API: Daily 06:00 - Check overdue invoices
        API->>API: For each overdue → Aging bucket (1-30, 31-60, 61-90, 90+)
        API->>NATS: Publish InvoiceOverdueEvent
        NATS-->>Comms: Collection workflow (D+1, D+7, D+15, D+30, D+60)
        NATS-->>Finance: Aging report
    end
```

### Collection Workflow (Aging Buckets)

| Days Overdue | Action | Channel | Template |
|--------------|--------|---------|----------|
| 1-7 | Friendly reminder | Email + WhatsApp | "Recordatorio: Factura #{{number}} vence hoy" |
| 8-15 | Formal reminder | Email + WhatsApp + Call | "Factura #{{number}} vencida hace {{days}} días" |
| 16-30 | Formal demand | Email + Certified Letter | "Último aviso: Factura #{{number}} - Acciones legales" |
| 31-60 | Legal notice | Certified Letter + Call | "Demanda de pago - Factura #{{number}}" |
| 61-90 | Pre-legal | Lawyer letter | "Previa legal - Factura #{{number}}" |
| 90+ | Legal action | Lawyer + Court | "Demanda judicial - Factura #{{number}}" |

### Payment Reconciliation

```go
func (r *ReconciliationService) ReconcilePayment(ctx context.Context, payment *domain.Payment) error {
    // 1. Find invoice
    invoice, err := r.invoiceRepo.GetByID(ctx, payment.InvoiceID)
    if err != nil { return err }
    
    // 2. Apply payment (FIFO: oldest invoice first)
    remaining := payment.Amount
    invoices, _ := r.invoiceRepo.GetUnpaidByCustomer(ctx, invoice.CustomerID)
    
    for _, inv := range invoices {
        if remaining <= 0 { break }
        
        applyAmt := math.Min(remaining, inv.BalanceDue)
        inv.PaidAmount += applyAmt
        inv.BalanceDue -= applyAmt
        remaining -= applyAmt
        
        if inv.BalanceDue == 0 {
            inv.Status = InvoiceStatusPaid
        } else if inv.DueDate.Before(time.Now()) {
            inv.Status = InvoiceStatusOverdue
        } else {
            inv.Status = InvoiceStatusPartialPaid
        }
        
        if err := r.invoiceRepo.Update(ctx, inv); err != nil {
            return err
        }
    }
    
    // 3. Update payment status
    payment.Status = PaymentStatusCompleted
    return r.paymentRepo.Update(ctx, payment)
}
```

---

## Flow 5: Recurring Billing (Service Contracts)

```mermaid
sequenceDiagram
    participant Job as Daily Job (06:00)
    participant Billing as Billing Service
    participant NATS as NATS
    participant Gateway as Payment Gateway
    participant Comms as Communications
    
    Job->>Billing: Process due billings
    Billing->>Billing: Find contracts with billing_date = today
    
    loop Per Contract
        Billing->>Billing: Generate Invoice\n(lines from included_services)
        Billing->>NAT: Publish InvoiceGeneratedEvent
        
        Billing->>Gateway: Charge payment method\n(amount = monthly_fee)
        
        alt Success
            Gateway-->>Billing: Payment confirmed
            Billing->>Billing: Invoice → PAID
            Billing->>NAT: Publish PaymentReceivedEvent
            NATS-->>Comms: Success receipt
        else Failed
            Gateway-->>Billing: Failed (insufficient funds, expired card)
            Billing->>Billing: Invoice → OVERDUE
            Billing->>NAT: Publish PaymentFailedEvent
            NATS-->>Comms: Payment failed alert
            NATS-->>Billing: Schedule retry (Day 1, 3, 7)
        end
    end
    
    par Async
        NATS-->>Finance: Revenue recognition
        NATS-->>Analytics: Revenue metrics
    end
```

### Retry Logic

| Attempt | Timing | Action |
|---------|--------|--------|
| 1 | Day 0 (due date) | Initial charge |
| 2 | Day 3 | Retry with notification |
| 3 | Day 7 | Retry + notification to customer |
| 4 | Day 14 | Final retry + escalation to ops |
| 5 | Day 30 | Suspend service + legal notice |

---

## Flow 6: Contract Renewal Management

```mermaid
sequenceDiagram
    participant Job as Daily Job (06:00)
    participant CRM as CRM API
    participant NATS as NATS
    participant Sales as Sales Rep
    participant Comms as Communications
    
    Job->>CRM: Check contracts expiring in 90/60/30 days
    CRM->>CRM: For each expiring:\n- Check auto_renew flag\n- Check payment method validity\n- Generate renewal proposal
    
    alt Auto-Renew Enabled
        CRM->>CRM: Process auto-renewal\nGenerate new contract (RENEWED)\nGenerate first invoice
        CRM->>NATS: Publish ContractRenewedEvent
    else Manual Renewal
        CRM->>Sales: Assign renewal task
        CRM->>NATS: Publish RenewalDueEvent
        NATS-->>Sales: Task assigned
        NATS-->>Comms: Customer notified (90/60/30 days)
    end
    
    Sales->>CRM: Negotiate terms
    CRM->>CRM: Update terms/pricing
    CRM->>CRM: Customer signs renewal
    CRM->>CRM: Contract → RENEWED → ACTIVE
    CRM->>NATS: Publish ContractRenewedEvent
```

### Renewal Alert Timeline

| Days Before Expiry | Action | Channel |
|-------------------|--------|---------|
| 90 | Initial notification | Email + WhatsApp |
| 60 | Proposal sent | Email + WhatsApp + Call |
| 30 | Final reminder | Email + WhatsApp + Call |
| 7 | Urgent | WhatsApp + Call + SMS |
| 0 (Expiry) | Expired | All channels + escalation |

---

## Flow 7: Customer Communication (WhatsApp/Email/Telegram)

```mermaid
sequenceDiagram
    participant Sales as Sales Rep
    participant FE as Frontend
    participant API as Communications API
    participant NATS as NATS
    participant WhatsApp as WhatsApp (Baileys/Meta)
    participant Email as Email (Resend)
    participant Telegram as Telegram Bot
    participant Customer as Customer
    
    Sales->>FE: Compose message (template + variables)
    FE->>API: POST /communications/send\n{customer_id, channel: WHATSAPP, template_id, variables}
    API->>API: Render template with variables
    API->>NATS: Publish MessageQueuedEvent
    API-->>FE: 202 Accepted {message_id}
    
    NATS-->>WhatsApp: MessageQueuedEvent
    WhatsApp->>WhatsApp: Send via Baileys (primary)\nFailover → Meta API
    WhatsApp->>NATS: MessageSentEvent / MessageFailedEvent
    
    alt Failed (Baileys)
        NATS-->>Email: Fallback
        Email->>Customer: Send via Resend
    end
    
    Customer->>WhatsApp/Email: Replies
    WhatsApp/Email->>API: Webhook /incoming\n{from, to, body, media}
    API->>API: Create inbound message
    API->>NATS: Publish MessageReceivedEvent
    NATS-->>FE: Real-time inbox update
```

### Template System

```go
type Template struct {
    ID          uuid.UUID
    Name        string
    Channel     string // WHATSAPP, EMAIL, TELEGRAM, SMS, PUSH
    Subject     string // For email
    Body        string // Template with {{variables}}
    Variables   []string // Required variables
    Language    string // es-CO, es-CL, es-MX, es-AR, en
    Category    string // UTILITY, MARKETING, AUTHENTICATION
    Approved    bool   // Meta approval for WhatsApp
}

func (t *TemplateService) Render(templateID uuid.UUID, variables map[string]string) (string, error) {
    tmpl, err := t.templateRepo.GetByID(templateID)
    if err != nil { return "", err }
    
    // Validate required variables
    for _, v := range tmpl.Variables {
        if _, ok := variables[v]; !ok {
            return "", errors.NewValidationError(fmt.Sprintf("Missing variable: %s", v))
        }
    }
    
    // Render with variables
    rendered := tmpl.Body
    for k, v := range variables {
        rendered = strings.ReplaceAll(rendered, "{{"+k+"}}", v)
    }
    
    return rendered, nil
}
```

### Template Examples

| Template | Channel | Variables | Use Case |
|----------|---------|-----------|----------|
| `invoice_sent` | Email/WhatsApp | `{{invoice_number}}, {{amount}}, {{due_date}}, {{payment_link}}` | Invoice delivery |
| `payment_reminder` | WhatsApp/Email | `{{invoice_number}}, {{days_overdue}}, {{amount}}, {{payment_link}}` | Collection |
| `maintenance_due` | WhatsApp/Email/Push | `{{vehicle_plate}}, {{service_type}}, {{due_date}}, {{workshop}}` | Maintenance alert |
| `quote_sent` | Email/WhatsApp | `{{quote_number}}, {{total_amount}}, {{valid_until}}, {{view_link}}` | Proposal delivery |
| `welcome` | Email/WhatsApp | `{{customer_name}}, {{login_url}}, {{support_contact}}` | Onboarding |

---

## Flow 8: Customer Portal & Self-Service

```mermaid
sequenceDiagram
    participant Customer as Customer
    participant Portal as Customer Portal (Angular)
    participant API as CRM/Finance API
    participant NATS as NATS
    
    Customer->>Portal: Login (OIDC / SSO)
    Portal->>API: GET /customer/profile
    API->>API: Validate tenant + permissions
    API-->>Portal: {customer, vehicles, contracts, invoices, payments}
    
    Customer->>Portal: View invoices
    Portal->>API: GET /invoices?customer_id=me&status=OVERDUE
    API-->>Portal: {invoices[]}
    
    Customer->>Portal: Pay invoice
    Portal->>API: POST /payments\n{invoice_id, method, amount}
    API->>Gateway: Redirect to payment gateway
    Gateway->>Customer: Payment form
    Gateway->>API: Webhook /payment/callback
    API->>API: Process payment → Update invoice
    
    Customer->>Portal: Request service
    Portal->>API: POST /service-requests\n{vehicle_id, type, description, photos}
    API->>API: Create service request → Opportunity
    API->>NATS: Publish ServiceRequestCreatedEvent
```

### Self-Service Capabilities

| Feature | Channel | Description |
|---------|---------|-------------|
| **Invoice View/Download** | Portal/App | View all invoices, download PDF/XML |
| **Online Payment** | Portal/App | Card, Transfer, Wallet, Voucher |
| **Service Request** | Portal/App | Create WO, track status |
| **Vehicle Docs** | Portal/App | View SOAT, Tecno, Insurance, expiry alerts |
| **Fuel History** | Portal/App | Consumption, efficiency, anomalies |
| **Maintenance History** | Portal/App | WO history, costs, next due |
| **Contract Management** | Portal | View contracts, request renewal |
| **Support Chat** | Portal/App | WhatsApp/Telegram/Email integration |

---

## Flow 9: Reporting & Analytics

```mermaid
flowchart LR
    subgraph Sources["Data Sources"]
        CRM[CRM Data]
        Finance[Finance Data]
        Comms[Communications]
        Inventory[Inventory]
    end
    
    subgraph Warehouse["Data Warehouse"]
        ETL[ETL Pipeline\nHourly/Daily]
        DW[(Data Warehouse\nPostgreSQL/ClickHouse)]
    end
    
    subgraph Analytics["Analytics Layer"]
        Cube[OLAP Cube\nPre-aggregated]
        ML[ML Models\nChurn, LTV, Propensity]
    end
    
    subgraph Consumers["Consumers"]
        Exec[Executive Dashboard]
        Sales[Sales Dashboard]
        Finance[Finance Dashboard]
        Ops[Operations Dashboard]
        API[Analytics API]
    end
    
    Sources --> ETL --> DW
    DW --> Cube
    DW --> ML
    Cube --> Exec
    Cube --> Sales
    Cube --> Finance
    Cube --> Ops
    ML --> Sales
    ML --> Exec
    API --> All
```

### Key CRM Dashboards

| Dashboard | Audience | Key Metrics | Refresh |
|-----------|----------|-------------|---------|
| **Sales Pipeline** | Sales Manager | Pipeline value by stage, conversion rates, velocity, forecast | Real-time |
| **Lead Funnel** | Marketing | Leads by source, conversion rates, CAC, time to qualify | Hourly |
| **Revenue Forecast** | Finance/Exec | Weighted pipeline, commit/best case, quarterly forecast | Daily |
| **Customer Health** | CS/Account Mgmt | NPS, usage, support tickets, renewal risk, LTV | Hourly |
| **Sales Activity** | Sales Rep | Calls, emails, meetings, tasks, conversion rates | Real-time |
| **Collection** | Finance | Aging buckets, DSO, collection rate, write-offs | Daily |

---

## Related Decisions

- [CRM Data](data.md) — Schema, E-invoicing, Events
- [CRM States](states.md) — Lead, Opportunity, Quote, Invoice, Contract states
- [Finance Flows](../finance/flows.md) — Invoice, Payment, Reconciliation
- [Communications Flows](../communications/flows.md) — Multi-channel messaging
- [ADR-0007](../../adr/0007-whatsapp-dual-provider.md): WhatsApp dual provider
- [ADR-0008](../../adr/0008-n8n-automation.md): n8n for CRM workflows