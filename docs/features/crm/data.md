---
title: CRM — Data Model
owner: crm-team
sources:
  - docs/PRD.md
  - apps/frontend/src/app/features/crm/
  (Note: Backend CRM module not yet implemented - planned)
verified: 9f56310
status: current
---

# CRM — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ CUSTOMER : owns
    TENANT ||--o{ CONTACT : owns
    TENANT ||--o{ WORKSHOP : owns
    TENANT ||--o{ SERVICE_CONTRACT : owns
    TENANT ||--o{ QUOTE : owns
    TENANT ||--o{ QUOTE_LINE : owns
    TENANT ||--o{ INVOICE : owns
    TENANT ||--o{ INVOICE_LINE : owns
    TENANT ||--o{ PAYMENT : owns
    TENANT ||--o{ LEAD : owns
    TENANT ||--o{ OPPORTUNITY : owns
    TENANT ||--o{ ACTIVITY : owns
    
    CUSTOMER ||--o{ CONTACT : has
    CUSTOMER ||--o{ SERVICE_CONTRACT : owns
    CUSTOMER ||--o{ QUOTE : requests
    CUSTOMER ||--o{ INVOICE : receives
    CUSTOMER ||--o{ PAYMENT : makes
    CUSTOMER ||--o{ LEAD : generates
    CUSTOMER ||--o{ OPPORTUNITY : has
    CUSTOMER ||--o{ ACTIVITY : relates
    
    WORKSHOP ||--o{ QUOTE : provides
    WORKSHOP ||--o{ SERVICE_CONTRACT : services
    WORKSHOP ||--o{ INVOICE : issues
    
    QUOTE ||--o{ QUOTE_LINE : contains
    QUOTE ||--o{ INVOICE : converts_to
    INVOICE ||--o{ INVOICE_LINE : contains
    INVOICE ||--o{ PAYMENT : receives
    
    LEAD ||--o{ OPPORTUNITY : converts_to
    OPPORTUNITY ||--o{ QUOTE : generates
    
    CONTACT ||--o{ ACTIVITY : participates
    USER ||--o{ ACTIVITY : owns
    USER ||--o{ LEAD : owns
    USER ||--o{ OPPORTUNITY : owns
    
    CUSTOMER {
        uuid id PK
        uuid tenant_id FK
        string code UK "CUST-XXXXXX"
        string business_name
        string trade_name
        string tax_id "NIT|RUT|RFC|CUIT"
        string tax_regime "SIMPLIFIED|COMMON|SPECIAL"
        string country "CO|CL|MX|AR"
        string address
        string city
        string state
        string postal_code
        string phone
        string email
        string website
        string credit_limit
        integer payment_terms_days
        string status "ACTIVE|INACTIVE|SUSPENDED|PROSPECT"
        string segment "SMALL|MEDIUM|LARGE|ENTERPRISE"
        uuid assigned_sales_rep FK
        jsonb metadata "custom fields"
        timestamp created_at
        timestamp updated_at
    }
    
    CONTACT {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        string first_name
        string last_name
        string role "OWNER|MANAGER|PURCHASING|TECHNICAL|FINANCE|DRIVER"
        string email
        string phone
        string mobile
        string whatsapp
        boolean is_primary
        boolean is_decision_maker
        string preferred_channel "EMAIL|WHATSAPP|PHONE|TELEGRAM|IN_PERSON"
        string preferred_language "es-CO|es-CL|es-MX|es-AR|en"
        timestamp birth_date
        jsonb metadata "custom fields"
        timestamp created_at
        timestamp updated_at
    }
    
    WORKSHOP {
        uuid id PK
        uuid tenant_id FK
        string code UK "WS-XXXXXX"
        string name
        string description
        string type "OWNED|PARTNER|AUTHORIZED|INDEPENDENT"
        jsonb specialties "ENGINE|TRANSMISSION|BRAKES|SUSPENSION|ELECTRICAL|BODY|TIRES|AC"
        jsonb certifications "ISO|OEM|BRAND_SPECIFIC"
        geometry coverage_area "POLYGON"
        integer capacity_bays
        integer technicians_count
        string operating_hours
        string sla_response_time "1h|4h|8h|24h"
        string sla_repair_time "4h|8h|24h|48h"
        decimal labor_rate_per_hour
        decimal parts_markup_pct
        string rating "A|B|C|D"
        boolean active
        jsonb metadata "contract terms, payment terms"
        timestamp created_at
        timestamp updated_at
    }
    
    SERVICE_CONTRACT {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        uuid workshop_id FK
        string contract_number UK
        string type "PREVENTIVE|CORRECTIVE|FULL_SERVICE|TIRE_MANAGEMENT|FUEL_MANAGEMENT"
        date start_date
        date end_date
        string billing_frequency "MONTHLY|QUARTERLY|SEMI_ANNUAL|ANNUAL"
        decimal monthly_fee
        jsonb included_services "service_code: frequency"
        jsonb excluded_services
        jsonb sla "response_time, resolution_time, availability"
        string status "DRAFT|ACTIVE|EXPIRED|RENEWED|CANCELLED"
        decimal penalty_pct
        uuid approved_by FK
        timestamp approved_at
        timestamp created_at
        timestamp updated_at
    }
    
    LEAD {
        uuid id PK
        uuid tenant_id FK
        string source "WEB|REFERRAL|EVENT|COLD_CALL|EMAIL|SOCIAL|PARTNER"
        string status "NEW|CONTACTED|QUALIFIED|PROPOSAL|NEGOTIATION|WON|LOST"
        uuid customer_id FK "null if new"
        uuid assigned_to FK
        string title
        text description
        decimal estimated_value
        string currency
        date expected_close_date
        integer probability_pct "0-100"
        string lost_reason
        timestamp created_at
        timestamp updated_at
    }
    
    OPPORTUNITY {
        uuid id PK
        uuid tenant_id FK
        uuid lead_id FK
        uuid customer_id FK
        uuid assigned_to FK
        string name
        text description
        decimal estimated_value
        string currency
        string stage "PROSPECTING|QUALIFICATION|PROPOSAL|NEGOTIATION|CLOSING|WON|LOST"
        integer probability_pct "0-100"
        date expected_close_date
        jsonb competitors "name, strengths, weaknesses"
        uuid primary_competitor FK
        timestamp created_at
        timestamp updated_at
    }
    
    QUOTE {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        uuid workshop_id FK
        uuid opportunity_id FK
        string quote_number UK "Q-XXXXXX"
        date quote_date
        date valid_until
        string status "DRAFT|SENT|VIEWED|ACCEPTED|REJECTED|EXPIRED|CONVERTED"
        decimal subtotal
        decimal tax_amount
        decimal total_amount
        string currency
        decimal exchange_rate
        jsonb terms_conditions
        uuid created_by FK
        uuid approved_by FK
        timestamp approved_at
        timestamp sent_at
        timestamp accepted_at
        timestamp created_at
        timestamp updated_at
    }
    
    QUOTE_LINE {
        uuid id PK
        uuid tenant_id FK
        uuid quote_id FK
        uuid part_id FK
        uuid service_id FK
        string description
        integer quantity
        decimal unit_price
        decimal discount_pct
        decimal line_total
        integer sequence
        timestamp created_at
    }
    
    INVOICE {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        uuid workshop_id FK
        uuid quote_id FK
        string invoice_number UK
        string series
        date invoice_date
        date due_date
        string status "DRAFT|SENT|VIEWED|PARTIAL_PAID|PAID|OVERDUE|CANCELLED|REFUNDED"
        string type "STANDARD|CREDIT_NOTE|DEBIT_NOTE|RECURRING|ADVANCE"
        decimal subtotal
        decimal tax_amount
        decimal total_amount
        decimal paid_amount
        decimal balance_due
        string currency
        decimal exchange_rate
        string payment_terms
        string payment_method "CASH|TRANSFER|CARD|CHECK|VOUCHER|WALLET"
        string einvoice_status "PENDING|SENT|ACCEPTED|REJECTED|CANCELLED"
        string einvoice_cufe "CUFE|CAF|UUID|CAE"
        string einvoice_xml_path
        string einvoice_pdf_path
        uuid created_by FK
        uuid sent_by FK
        timestamp sent_at
        timestamp created_at
        timestamp updated_at
    }
    
    INVOICE_LINE {
        uuid id PK
        uuid tenant_id FK
        uuid invoice_id FK
        uuid quote_line_id FK
        uuid part_id FK
        uuid service_id FK
        string description
        integer quantity
        decimal unit_price
        decimal discount_pct
        decimal tax_pct
        decimal line_total
        integer sequence
        timestamp created_at
    }
    
    PAYMENT {
        uuid id PK
        uuid tenant_id FK
        uuid invoice_id FK
        uuid customer_id FK
        string payment_number UK
        date payment_date
        decimal amount
        string currency
        decimal exchange_rate
        string method "CASH|TRANSFER|CARD|CHECK|VOUCHER|WALLET|OTHER"
        string reference "transfer_id, check_number, auth_code"
        string status "PENDING|COMPLETED|FAILED|REFUNDED|PARTIAL"
        uuid received_by FK
        timestamp received_at
        jsonb metadata "gateway_response, fees"
        timestamp created_at
    }
    
    ACTIVITY {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        uuid contact_id FK
        uuid user_id FK
        string type "CALL|EMAIL|MEETING|NOTE|TASK|WHATSAPP|TELEGRAM|EMAIL_SENT|EMAIL_RECEIVED"
        string subject
        text description
        string status "PLANNED|IN_PROGRESS|COMPLETED|CANCELLED"
        string priority "LOW|NORMAL|HIGH|URGENT"
        timestamp due_date
        timestamp completed_at
        uuid completed_by FK
        timestamp created_at
        timestamp updated_at
    }
```

## Data Dictionary

### Customer (Cliente)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(20) | Customer code | CUST-XXXXXX format | - | System |
| `business_name` | VARCHAR(200) | Legal name | Text | - | User/API |
| `trade_name` | VARCHAR(200) | Trade name | Text | - | User/API |
| `tax_id` | VARCHAR(30) | Tax ID | NIT (CO), RUT (CL), RFC (MX), CUIT (AR) | - | User/API |
| `tax_regime` | VARCHAR(20) | Tax regime | SIMPLIFIED, COMMON, SPECIAL | - | User/API |
| `country` | CHAR(2) | Country | CO, CL, MX, AR | - | User/API |
| `address` | TEXT | Address | Text | - | User/API |
| `city` | VARCHAR(100) | City | Text | - | User/API |
| `state` | VARCHAR(50) | State/Department | Text | - | User/API |
| `postal_code` | VARCHAR(20) | Postal code | Text | - | User/API |
| `phone` | VARCHAR(30) | Phone | E.164 format | - | User/API |
| `email` | VARCHAR(255) | Email | Valid email | - | User/API |
| `website` | VARCHAR(255) | Website | URL | - | User/API |
| `credit_limit` | DECIMAL(12,2) | Credit limit | >= 0 | currency | User/API |
| `payment_terms_days` | INTEGER | Payment terms | 0-365 | days | User/API |
| `status` | VARCHAR(20) | Status | ACTIVE, INACTIVE, SUSPENDED, PROSPECT | - | User/API |
| `segment` | VARCHAR(20) | Segment | SMALL, MEDIUM, LARGE, ENTERPRISE | - | User/API |
| `assigned_sales_rep` | UUID | Sales rep | FK → users | - | User/API |

### Contact (Contacto)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `first_name` | VARCHAR(100) | First name | Text | - | User/API |
| `last_name` | VARCHAR(100) | Last name | Text | - | User/API |
| `role` | VARCHAR(30) | Role | OWNER, MANAGER, PURCHASING, TECHNICAL, FINANCE, DRIVER | - | User/API |
| `email` | VARCHAR(255) | Email | Valid email | - | User/API |
| `phone` | VARCHAR(30) | Phone | E.164 format | - | User/API |
| `mobile` | VARCHAR(30) | Mobile | E.164 format | - | User/API |
| `whatsapp` | VARCHAR(30) | WhatsApp | E.164 format | - | User/API |
| `is_primary` | BOOLEAN | Primary contact | true/false | - | User/API |
| `is_decision_maker` | BOOLEAN | Decision maker | true/false | - | User/API |
| `preferred_channel` | VARCHAR(20) | Preferred channel | EMAIL, WHATSAPP, PHONE, TELEGRAM, IN_PERSON | - | User/API |
| `preferred_language` | VARCHAR(10) | Language | es-CO, es-CL, es-MX, es-AR, en | - | User/API |

### Workshop (Taller)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(20) | Workshop code | WS-XXXXXX format | - | System |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `type` | VARCHAR(20) | Type | OWNED, PARTNER, AUTHORIZED, INDEPENDENT | - | User/API |
| `specialties` | JSONB | Specialties | [ENGINE, TRANSMISSION, BRAKES, ...] | - | User/API |
| `certifications` | JSONB | Certifications | [ISO, OEM, BRAND_SPECIFIC] | - | User/API |
| `coverage_area` | GEOMETRY | Coverage | POLYGON | - | User/API |
| `capacity_bays` | INTEGER | Bays | >= 0 | count | User/API |
| `technicians_count` | INTEGER | Technicians | >= 0 | count | User/API |
| `operating_hours` | VARCHAR(100) | Hours | Text | - | User/API |
| `sla_response_time` | VARCHAR(20) | Response SLA | 1h, 4h, 8h, 24h | - | User/API |
| `sla_repair_time` | VARCHAR(20) | Repair SLA | 4h, 8h, 24h, 48h | - | User/API |
| `labor_rate_per_hour` | DECIMAL(10,2) | Labor rate | >= 0 | currency/hour | User/API |
| `parts_markup_pct` | DECIMAL(5,2) | Parts markup | 0-100 | % | User/API |
| `rating` | VARCHAR(10) | Rating | A, B, C, D | - | User/API |

### ServiceContract (Contrato de Servicio)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `workshop_id` | UUID | Workshop | FK → workshops | - | System |
| `contract_number` | VARCHAR(30) | Contract number | Unique per tenant | - | System |
| `type` | VARCHAR(30) | Type | PREVENTIVE, CORRECTIVE, FULL_SERVICE, TIRE_MANAGEMENT, FUEL_MANAGEMENT | - | User/API |
| `start_date` | DATE | Start date | Date | - | User/API |
| `end_date` | DATE | End date | Date | - | User/API |
| `billing_frequency` | VARCHAR(20) | Billing | MONTHLY, QUARTERLY, SEMI_ANNUAL, ANNUAL | - | User/API |
| `monthly_fee` | DECIMAL(12,2) | Monthly fee | >= 0 | currency | User/API |
| `included_services` | JSONB | Included | {service_code: frequency} | - | User/API |
| `excluded_services` | JSONB | Excluded | {service_code: reason} | - | User/API |
| `sla` | JSONB | SLA | {response_time, resolution_time, availability} | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, ACTIVE, EXPIRED, RENEWED, CANCELLED | - | System/User |
| `penalty_pct` | DECIMAL(5,2) | Penalty % | 0-100 | % | User/API |

### Lead (Prospecto)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `source` | VARCHAR(20) | Source | WEB, REFERRAL, EVENT, COLD_CALL, EMAIL, SOCIAL, PARTNER | - | User/API |
| `status` | VARCHAR(20) | Status | NEW, CONTACTED, QUALIFIED, PROPOSAL, NEGOTIATION, WON, LOST | - | System/User |
| `customer_id` | UUID | Customer | FK → customers (nullable) | - | System |
| `assigned_to` | UUID | Assigned to | FK → users | - | User/API |
| `title` | VARCHAR(200) | Title | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `estimated_value` | DECIMAL(12,2) | Estimated value | >= 0 | currency | User/API |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `expected_close_date` | DATE | Expected close | Date | - | User/API |
| `probability_pct` | INTEGER | Probability | 0-100 | % | User/API |
| `lost_reason` | VARCHAR(200) | Lost reason | Text | - | User/API |

### Opportunity (Oportunidad)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `lead_id` | UUID | Origin lead | FK → leads (nullable) | - | System |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `assigned_to` | UUID | Assigned to | FK → users | - | User/API |
| `name` | VARCHAR(200) | Name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `estimated_value` | DECIMAL(12,2) | Estimated value | >= 0 | currency | User/API |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `stage` | VARCHAR(30) | Stage | PROSPECTING, QUALIFICATION, PROPOSAL, NEGOTIATION, CLOSING, WON, LOST | - | System/User |
| `probability_pct` | INTEGER | Probability | 0-100 | % | User/API |
| `expected_close_date` | DATE | Expected close | Date | - | User/API |
| `competitors` | JSONB | Competitors | [{name, strengths, weaknesses}] | - | User/API |

### Quote (Cotización)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `workshop_id` | UUID | Workshop | FK → workshops | - | System |
| `opportunity_id` | UUID | Opportunity | FK → opportunities (nullable) | - | System |
| `quote_number` | VARCHAR(30) | Quote number | Q-XXXXXX format | - | System |
| `quote_date` | DATE | Quote date | Date | - | User/API |
| `valid_until` | DATE | Valid until | Date | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, SENT, VIEWED, ACCEPTED, REJECTED, EXPIRED, CONVERTED | - | System/User |
| `subtotal` | DECIMAL(12,2) | Subtotal | >= 0 | currency | System |
| `tax_amount` | DECIMAL(12,2) | Tax | >= 0 | currency | System |
| `total_amount` | DECIMAL(12,2) | Total | subtotal + tax | currency | System |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `exchange_rate` | DECIMAL(10,6) | Exchange rate | 1.0 for local | - | System |
| `terms_conditions` | JSONB | Terms | Text | - | User/API |
| `created_by` | UUID | Creator | FK → users | - | System |
| `approved_by` | UUID | Approver | FK → users (nullable) | - | System |
| `approved_at` | TIMESTAMPTZ | Approval time | ISO 8601 UTC | - | System |
| `sent_at` | TIMESTAMPTZ | Sent time | ISO 8601 UTC | - | System |
| `accepted_at` | TIMESTAMPTZ | Accepted time | ISO 8601 UTC | - | System |

### Invoice (Factura)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `workshop_id` | UUID | Workshop | FK → workshops (nullable) | - | System |
| `quote_id` | UUID | Origin quote | FK → quotes (nullable) | - | System |
| `invoice_number` | VARCHAR(30) | Invoice number | Format per country | - | System |
| `series` | VARCHAR(20) | Series | A, B, C, etc. | - | User/API |
| `invoice_date` | DATE | Invoice date | Date | - | User/API |
| `due_date` | DATE | Due date | Date | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, SENT, VIEWED, PARTIAL_PAID, PAID, OVERDUE, CANCELLED, REFUNDED | - | System/User |
| `type` | VARCHAR(20) | Type | STANDARD, CREDIT_NOTE, DEBIT_NOTE, RECURRING, ADVANCE | - | User/API |
| `subtotal` | DECIMAL(12,2) | Subtotal | >= 0 | currency | System |
| `tax_amount` | DECIMAL(12,2) | Tax | >= 0 | currency | System |
| `total_amount` | DECIMAL(12,2) | Total | subtotal + tax | currency | System |
| `paid_amount` | DECIMAL(12,2) | Paid | >= 0 | currency | System |
| `balance_due` | DECIMAL(12,2) | Balance due | total - paid | currency | System |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `exchange_rate` | DECIMAL(10,6) | Exchange rate | 1.0 for local | - | System |
| `payment_terms` | VARCHAR(100) | Terms | Text | - | User/API |
| `payment_method` | VARCHAR(20) | Method | CASH, TRANSFER, CARD, CHECK, VOUCHER, WALLET, OTHER | - | User/API |
| `einvoice_status` | VARCHAR(20) | E-invoice status | PENDING, SENT, ACCEPTED, REJECTED, CANCELLED | - | System |
| `einvoice_cufe` | VARCHAR(100) | CUFE/CAF/UUID/CAE | Text | - | System |
| `einvoice_xml_path` | VARCHAR(500) | XML path | S3/MinIO path | - | System |
| `einvoice_pdf_path` | VARCHAR(500) | PDF path | S3/MinIO path | - | System |

### Payment (Pago)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `invoice_id` | UUID | Invoice | FK → invoices | - | System |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `payment_number` | VARCHAR(30) | Payment number | Unique per tenant | - | System |
| `payment_date` | DATE | Payment date | Date | - | User/API |
| `amount` | DECIMAL(12,2) | Amount | > 0 | currency | User/API |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `exchange_rate` | DECIMAL(10,6) | Exchange rate | 1.0 for local | - | System |
| `method` | VARCHAR(20) | Method | CASH, TRANSFER, CARD, CHECK, VOUCHER, WALLET, OTHER | - | User/API |
| `reference` | VARCHAR(100) | Reference | Transfer ID, check #, auth code | - | User/API |
| `status` | VARCHAR(20) | Status | PENDING, COMPLETED, FAILED, REFUNDED, PARTIAL | - | System/User |
| `received_by` | UUID | Received by | FK → users | - | System |
| `received_at` | TIMESTAMPTZ | Received time | ISO 8601 UTC | - | System |
| `metadata` | JSONB | Metadata | {gateway_response, fees} | - | System |

### Activity (Actividad)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `customer_id` | UUID | Customer | FK → customers | - | System |
| `contact_id` | UUID | Contact | FK → contacts (nullable) | - | System |
| `user_id` | UUID | User | FK → users | - | System |
| `type` | VARCHAR(30) | Type | CALL, EMAIL, MEETING, NOTE, TASK, WHATSAPP, TELEGRAM, EMAIL_SENT, EMAIL_RECEIVED | - | User/API |
| `subject` | VARCHAR(200) | Subject | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `status` | VARCHAR(20) | Status | PLANNED, IN_PROGRESS, COMPLETED, CANCELLED | - | System/User |
| `priority` | VARCHAR(10) | Priority | LOW, NORMAL, HIGH, URGENT | - | User/API |
| `due_date` | TIMESTAMPTZ | Due date | ISO 8601 UTC | - | User/API |
| `completed_at` | TIMESTAMPTZ | Completed at | ISO 8601 UTC | - | System |
| `completed_by` | UUID | Completed by | FK → users | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `TaxID` | string | Format per country (NIT 10 digits, RUT 8-9 digits, RFC 13 chars, CUIT 11 digits) |
| `InvoiceNumber` | string | Format per country (CO: CUN, CL: DTE, MX: CFDI, AR: CAE) |
| `QuoteNumber` | string | Q-XXXXXX format |
| `Currency` | char(3) | ISO 4217 (COP, MXN, CLP, ARS, USD) |
| `ExchangeRate` | decimal(10,6) | > 0, daily from Central Bank |
| `CreditLimit` | decimal(12,2) | >= 0 |
| `PaymentTerms` | integer | 0-365 days |
| `ProbabilityPct` | integer | 0-100 |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `CustomerRegistered` | {customer_id, tenant_id, business_name, tax_id, country, segment} | Customer created |
| `LeadCreated` | {lead_id, tenant_id, source, assigned_to, estimated_value} | Lead created |
| `LeadQualified` | {lead_id, opportunity_id, qualified_by, estimated_value} | Lead → Opportunity |
| `OpportunityStageChanged` | {opportunity_id, old_stage, new_stage, probability} | Stage change |
| `QuoteCreated` | {quote_id, tenant_id, customer_id, workshop_id, total_amount} | Quote created |
| `QuoteSent` | {quote_id, sent_at, sent_by, channel} | Quote sent to customer |
| `QuoteAccepted` | {quote_id, accepted_at, accepted_by, converted_to_invoice} | Quote accepted |
| `InvoiceGenerated` | {invoice_id, tenant_id, customer_id, total_amount, einvoice_status} | Invoice created |
| `InvoiceSent` | {invoice_id, sent_at, sent_by, channel} | Invoice sent |
| `PaymentReceived` | {payment_id, invoice_id, amount, method, reference} | Payment recorded |
| `InvoicePaid` | {invoice_id, paid_amount, balance_due, paid_at} | Invoice fully paid |
| `InvoiceOverdue` | {invoice_id, days_overdue, balance_due, customer_id} | Due date passed |
| `ContractSigned` | {contract_id, customer_id, workshop_id, start_date, end_date} | Contract signed |
| `ContractRenewed` | {contract_id, renewed_at, new_end_date, renewed_by} | Contract renewed |
| `ActivityCompleted` | {activity_id, type, subject, completed_by, outcome} | Activity completed |

## Recommended Indexes (PostgreSQL)

```sql
-- Customer
CREATE INDEX idx_customers_tenant_status ON customers (tenant_id, status);
CREATE INDEX idx_customers_tenant_tax_id ON customers (tenant_id, tax_id);
CREATE INDEX idx_customers_tenant_segment ON customers (tenant_id, segment);
CREATE INDEX idx_customers_tenant_rep ON customers (tenant_id, assigned_sales_rep);

-- Contact
CREATE INDEX idx_contacts_tenant_customer ON contacts (tenant_id, customer_id);
CREATE INDEX idx_contacts_tenant_email ON contacts (tenant_id, email);
CREATE INDEX idx_contacts_tenant_primary ON contacts (tenant_id, is_primary) WHERE is_primary = true;

-- Workshop
CREATE INDEX idx_workshops_tenant_type ON workshops (tenant_id, type);
CREATE INDEX idx_workshops_tenant_active ON workshops (tenant_id, active);
CREATE INDEX idx_workshops_tenant_coverage ON workshops USING GIST (coverage_area);

-- ServiceContract
CREATE INDEX idx_contracts_tenant_customer ON service_contracts (tenant_id, customer_id);
CREATE INDEX idx_contracts_tenant_workshop ON service_contracts (tenant_id, workshop_id);
CREATE INDEX idx_contracts_tenant_status ON service_contracts (tenant_id, status);
CREATE INDEX idx_contracts_tenant_dates ON service_contracts (tenant_id, start_date, end_date);

-- Lead
CREATE INDEX idx_leads_tenant_status ON leads (tenant_id, status);
CREATE INDEX idx_leads_tenant_assigned ON leads (tenant_id, assigned_to);
CREATE INDEX idx_leads_tenant_source ON leads (tenant_id, source);
CREATE INDEX idx_leads_tenant_created ON leads (tenant_id, created_at DESC);

-- Opportunity
CREATE INDEX idx_opportunities_tenant_stage ON opportunities (tenant_id, stage);
CREATE INDEX idx_opportunities_tenant_assigned ON opportunities (tenant_id, assigned_to);
CREATE INDEX idx_opportunities_tenant_close_date ON opportunities (tenant_id, expected_close_date);
CREATE INDEX idx_opportunities_tenant_value ON opportunities (tenant_id, estimated_value DESC);

-- Quote
CREATE INDEX idx_quotes_tenant_customer ON quotes (tenant_id, customer_id);
CREATE INDEX idx_quotes_tenant_workshop ON quotes (tenant_id, workshop_id);
CREATE INDEX idx_quotes_tenant_status ON quotes (tenant_id, status);
CREATE INDEX idx_quotes_tenant_dates ON quotes (tenant_id, quote_date, valid_until);

-- Invoice
CREATE INDEX idx_invoices_tenant_customer ON invoices (tenant_id, customer_id);
CREATE INDEX idx_invoices_tenant_workshop ON invoices (tenant_id, workshop_id);
CREATE INDEX idx_invoices_tenant_status ON invoices (tenant_id, status);
CREATE INDEX idx_invoices_tenant_dates ON invoices (tenant_id, invoice_date, due_date);
CREATE INDEX idx_invoices_tenant_einvoice ON invoices (tenant_id, einvoice_status);

-- Payment
CREATE INDEX idx_payments_tenant_invoice ON payments (tenant_id, invoice_id);
CREATE INDEX idx_payments_tenant_customer ON payments (tenant_id, customer_id);
CREATE INDEX idx_payments_tenant_date ON payments (tenant_id, payment_date DESC);
CREATE INDEX idx_payments_tenant_status ON payments (tenant_id, status);

-- Activity
CREATE INDEX idx_activities_tenant_customer ON activities (tenant_id, customer_id);
CREATE INDEX idx_activities_tenant_user ON activities (tenant_id, user_id);
CREATE INDEX idx_activities_tenant_due ON activities (tenant_id, due_date) WHERE status IN ('PLANNED', 'IN_PROGRESS');
CREATE INDEX idx_activities_tenant_type ON activities (tenant_id, type);
```

## Business Rules (Invariants)

1. **Customer uniqueness**: Tax ID unique per tenant per country
2. **Contact primary**: Only one primary contact per customer
3. **Lead conversion**: Lead → Opportunity creates opportunity, lead status → QUALIFIED
4. **Opportunity stages**: PROSPECTING → QUALIFICATION → PROPOSAL → NEGOTIATION → CLOSING → WON/LOST
5. **Quote validity**: Valid_until >= quote_date, max 90 days
4. **Quote conversion**: Accepted quote → Invoice (status CONVERTED)
5. **Invoice numbering**: Sequential per series per tenant per country
6. **E-invoicing**: Required for all invoices per country regulations
7. **Payment allocation**: FIFO (oldest invoice first)
6. **Credit limit**: Orders blocked if customer balance + new order > credit_limit
7. **Contract billing**: Recurring invoices generated per billing_frequency
8. **Activity due dates**: Overdue activities escalate per priority

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/crm/infrastructure/sqlc/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/crm/`
- **Zod Schemas:** For API validation → `packages/schemas/src/crm/`