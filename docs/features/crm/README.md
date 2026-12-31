---
title: CRM — Workshops & Customers
owner: crm-team
sources:
  - apps/frontend/src/app/features/crm/
  - docs/PRD.md
  (Note: Backend CRM module not yet implemented - planned)
verified: 9f56310
status: current
---

# CRM — Workshops & Customers

## What it does

Management of customers (fleet owners), workshops (own and external), quotes, service orders, multi-country e-invoicing, and maintenance contracts.

## Who it's for

- **Commercial / Account Manager:** Client pipeline, quotes, contracts, renewals
- **Operations Manager:** Workshops, SLA, rating, WO assignment
- **Finance:** Invoicing, collections, receivables, reconciliation
- **External Workshop (Portal):** Receive WOs, quote, report progress, invoice

## Main Use Cases

1. **Customers:** Business name, NIT/RUT/RFC/CUIT, Contacts, Tax regime, Fleets, Credit, Segmentation
2. **Workshops:** Specialties, Certifications, Coverage, Capacity, SLA, Rating, Contracts, Rates
3. **Quotes:** Parts + Labor + Subcontracts, Auto comparison, Approval workflow
4. **Service Orders:** Request → Quote → Comparison → Approval → WO → Execution → Invoicing
5. **Multi-country E-Invoicing:** DIAN (CO), SII (CL), SAT (MX), AFIP (AR) — UBL 2.1, DTE, CFDI 4.0 + Carta Porte, CAE
6. **Collections:** Account statements, Auto reminders (WhatsApp/Email), Reconciliation, Aging receivables
7. **Maintenance Contracts:** Recurring billing, SLAs, Renewals, Expiration alerts

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph API["CRM API (Go)"]
        CustomerUC["Customer Use Cases"]
        WorkshopUC["Workshop Use Cases"]
        QuoteUC["Quote Use Cases"]
        InvoiceUC["Invoice Use Cases"]
        EinvoiceUC["E-Invoicing Use Cases"]
    end
    
    subgraph Domain["Domain"]
        CustomerAgg["Customer Aggregate"]
        WorkshopAgg["Workshop Aggregate"]
        QuoteAgg["Quote Aggregate"]
        InvoiceAgg["Invoice Aggregate"]
        ContractAgg["ServiceContract Aggregate"]
        Events["CustomerRegistered, QuoteAccepted, InvoiceIssued, PaymentReceived"]
    end
    
    subgraph External["External Integrations"]
        DIAN["DIAN (CO)\nUBL 2.1 + ZIP"]
        SII["SII (CL)\nDTE + CAF"]
        SAT["SAT (MX)\nCFDI 4.0 + Carta Porte"]
        AFIP["AFIP (AR)\nCAE + QR"]
    end
    
    subgraph Storage["Storage"]
        PG[("PostgreSQL\ncustomers, workshops,\nquotes, invoices, contracts,\ncontacts, payments")]
        S3[("S3/MinIO\nPDFs, XMLs, Attachments")]
        NATS[("NATS\nEvents")]
    end
    
    CustomerUC --> CustomerAgg
    WorkshopUC --> WorkshopAgg
    QuoteUC --> QuoteAgg
    InvoiceUC --> InvoiceAgg
    EinvoiceUC --> EinvoiceAgg
    
    CustomerAgg --> PG
    WorkshopAgg --> PG
    QuoteAgg --> PG
    InvoiceAgg --> PG
    EinvoiceAgg --> PG
    EinvoiceAgg --> S3
    
    EinvoiceUC --> DIAN
    EinvoiceUC --> SII
    EinvoiceUC --> SAT
    EinvoiceUC --> AFIP
    
    CustomerUC --> NATS
    WorkshopUC --> NATS
    QuoteUC --> NATS
    InvoiceUC --> NATS
    EinvoiceUC --> NATS
```

| Component | Responsibility | Code |
|---|---|---|
| **Customer Use Cases** | CRUD customers, Fleets, Credit, Segmentation | `apps/backend-go/internal/crm/application/customer_usecase.go` (planned) |
| **Workshop Use Cases** | CRUD workshops, Rating, SLA, Contracts, Rates | `apps/backend-go/internal/crm/application/workshop_usecase.go` (planned) |
| **Quote Use Cases** | Request → Quote → Comparison → Approval → WO | `apps/backend-go/internal/crm/application/quote_usecase.go` (planned) |
| **Invoice Use Cases** | Invoicing, NC/ND, Collections, Aging | `apps/backend-go/internal/crm/application/invoice_usecase.go` (planned) |
| **E-Invoicing Use Cases** | Multi-country (CO/CL/MX/AR), Certificates, Contingency | `apps/backend-go/internal/crm/application/einvoicing_usecase.go` (planned) |
| **Frontend Pipeline** | Kanban quotes, Invoicing, Receivables | `apps/frontend/src/app/features/crm/` |

## Depends on / Used by

- **Uses:** Fleet (client vehicles), Inventory (quote parts), Finance (accounts, payments), Comms (notifications)
- **Used by:** Finance (invoicing → accounting), Maintenance (external workshops), Comms (client alerts), Automation (recurring billing workflows)

## See also

- [Data](data.md) — DB Schema, Events, E-invoicing formats by country
- [States](states.md) — Customer, Workshop, Quote, Invoice, Contract States
- [Flows](flows.md) — Flows: Quotation, E-invoicing, Collections
- ADRs: [ADR-0001](../../adr/0001-modular-monolith.md), [ADR-0003](../../adr/0003-multi-tenancy-schema.md), [ADR-0007](../../adr/0007-whatsapp-dual-provider.md)