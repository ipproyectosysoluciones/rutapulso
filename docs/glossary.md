---
title: RUTAPULSO Glossary
owner: platform-team
sources:
  - docs/PRD.md
  - docs/PAPER.md
  - apps/frontend/src/app/features/**
  - apps/backend-go/internal/**/domain/**
verified: 9f56310
status: current
---

# RUTAPULSO Glossary

Domain terms, acronyms, and technical definitions used in the project. Single source of truth for nomenclature.

## Domain Terms

| Term | Definition | Context |
|------|------------|---------|
| **Fleet** | Hierarchically grouped vehicles (country → region → type) | Fleet domain |
| **Vehicle** | Mobile asset: heavy truck, light truck, NPR, stake. Identified by VIN and license plate | Fleet domain |
| **NPR** | Nissan Diesel Pickup / Light truck 3-5 ton (common in LatAm) | Fleet domain |
| **Stake** | Flatbed truck with removable side stakes (general cargo) | Fleet domain |
| **Driver** | Person assigned to vehicle. Has license, certificates, scorecard | Fleet domain |
| **Preventive Maintenance** | Scheduled by time/km/hours per vehicle type template | Maintenance domain |
| **Corrective Maintenance** | Reactive: failure report, diagnosis, repair | Maintenance domain |
| **Predictive Maintenance** | Based on telemetry (DTC, vibration, temperature, wear) | Maintenance domain |
| **WO (Work Order)** | Document grouping maintenance tasks, assigns workshop/mechanic | Maintenance domain |
| **Checklist** | Digital verification list with driver + mechanic signatures + evidence | Maintenance domain |
| **Telemetry** | Real-time data: GPS, speed, odometer, fuel, RPM, temperature, DTC | Telemetry domain |
| **DTC** | Diagnostic Trouble Code (J1939/OBDII) — CAN bus fault codes | Telemetry domain |
| **CanBus** | Controller Area Network — vehicle data bus | Telemetry domain |
| **TPMS** | Tire Pressure Monitoring System — tire pressure monitoring | Tires domain |
| **Geofence** | Polygon/circle/route for entry/exit/time alerts | Telemetry domain |
| **Fueling** | Fuel load record: volume, price, odometer, payment method | Fuel domain |
| **Yield** | km/gal (or km/l) calculated by vehicle/driver/route/period | Fuel domain |
| **Fuel Card** | Corporate card (Terpel, Primax, Shell, etc.) with limit and PIN | Fuel domain |
| **Tire** | Asset with DOT, brand, model, size, lifecycle (New → Retread → Scrap) | Tires domain |
| **Retread** | Tread renewal process (1st, 2nd, 3rd life) | Tires domain |
| **Part** | Part with Part Number (OEM + cross-ref), applicability, criticality | Inventory domain |
| **Stock** | Physical, Reserved (PO/WO), Available, In transit, Consignment | Inventory domain |
| **Reorder Point** | Min, Max, Economic lot, Safety stock | Inventory domain |
| **PO (Purchase Order)** | Purchase document to supplier with amount approval, 3-way matching | Inventory domain |
| **Customer** | Fleet owner / carrier. Has NIT/RUT/RFC/CUIT, fleet, contracts, credit | CRM domain |
| **Workshop** | Service provider: specialties, certification, SLA, rating, contracts | CRM domain |
| **Quote** | Parts + Labor + Subcontracts + Taxes, validity, comparison | CRM domain |
| **E-Invoice** | Valid fiscal document: DIAN (CO), SII (CL), SAT (MX), AFIP (AR) | CRM/Finance domain |
| **CUFE** | Unique Electronic Invoice Code (Colombia, SHA-384) | Compliance CO |
| **CAF** | Folio Authorization Code (Chile, signed by SII) | Compliance CL |
| **UUID/CFDI** | Unique ID + SAT Seal + QR (Mexico) | Compliance MX |
| **CAE** | Electronic Authorization Code (Argentina) | Compliance AR |
| **Carta Porte 3.0** | Mandatory CFDI complement for federal motor transport (Mexico) | Compliance MX |
| **Chart of Accounts** | Account structure by country: NIIF (CO), IFRS (CL), NIF (MX), RT (AR) | Finance domain |
| **Cost Center** | Cost grouping: by vehicle, fleet, route, workshop, project | Finance domain |
| **Bank Reconciliation** | Automatic matching (MT940/OFX/API) vs accounting entries | Finance domain |
| **Cash Flow** | 13-week projection, scenarios, gap alerts | Finance domain |
| **Unified Inbox** | Single view for WhatsApp/Telegram/Email/Push/SMS conversations | Communications domain |
| **HSM** | Highly Structured Message — Meta-approved WhatsApp templates | Communications domain |
| **n8n** | Self-hosted visual automation platform (workflows, custom nodes) | Automation domain |
| **Workflow** | Sequence: Trigger → Actions → Conditions → Result, versioned, testable | Automation domain |
| **Tenant** | Multi-tenant tenant: isolated PostgreSQL schema, per-country config | Auth/Security domain |
| **RLS** | Row Level Security — PostgreSQL policies for tenant isolation | Security domain |
| **OIDC** | OpenID Connect — authentication via Keycloak/Authentik | Auth domain |
| **RBAC/ABAC** | Role/Attribute Based Access Control — permissions by role and attributes | Auth domain |
| **PWA** | Progressive Web App — Angular + Service Worker + IndexedDB offline | Frontend domain |
| **Capacitor** | Native iOS/Android wrapper for PWA (native API access) | Mobile domain |
| **Tauri** | Rust + native WebView framework for Desktop/Mobile (Capacitor alternative) | Mobile/Desktop domain |
| **SLO/SLI** | Service Level Objective/Indicator — availability, latency targets | Observability domain |

## Technical Acronyms

| Acronym | Meaning |
|---------|---------|
| **API** | Application Programming Interface |
| **BFF** | Backend for Frontend |
| **CI/CD** | Continuous Integration / Continuous Deployment |
| **CQRS** | Command Query Responsibility Segregation |
| **DDD** | Domain-Driven Design |
| **DTO** | Data Transfer Object |
| **E2E** | End-to-End (tests) |
| **gRPC** | Google Remote Procedure Call |
| **IaC** | Infrastructure as Code |
| **IPC** | Inter-Process Communication |
| **JWT** | JSON Web Token |
| **mTLS** | Mutual TLS |
| **NATS** | Messaging system (JetStream) |
| **OPA** | Open Policy Agent |
| **OTLP** | OpenTelemetry Protocol |
| **PAC** | Authorized Certification Provider (Mexico) |
| **PRD** | Product Requirements Document |
| **RLS** | Row Level Security |
| **SBOM** | Software Bill of Materials |
| **SLA** | Service Level Agreement |
| **SLO** | Service Level Objective |
| **SLI** | Service Level Indicator |
| **SOC** | Security Operations Center |
| **SSO** | Single Sign-On |
| **TLS** | Transport Layer Security |
| **VIN** | Vehicle Identification Number (17 chars) |
| **WAF** | Web Application Firewall |

## Country References

| Code | Country | Currency | Language | E-Invoicing | Data Protection |
|------|---------|----------|----------|-------------|-----------------|
| CO | Colombia | COP | es-CO | DIAN UBL 2.1 | Law 1581/2012 |
| CL | Chile | CLP | es-CL | SII DTE | Law 19.628 + 21.719 |
| MX | Mexico | MXN | es-MX | SAT CFDI 4.0 + Carta Porte | LFPDPPP |
| AR | Argentina | ARS | es-AR | AFIP RG 5629 | Law 25.326 |

> **Note:** This glossary is the single source of truth. When a term appears in docs, code, or specs, it must match this definition. Update in same PR that introduces or changes the term.