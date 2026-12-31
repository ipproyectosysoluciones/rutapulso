---
title: RUTAPULSO — Documentation
owner: platform-team
sources:
  - apps/frontend/**
  - apps/backend-go/**
  - packages/**
  - infrastructure/docker/
verified: 9f56310
status: current
---

# RUTAPULSO — Documentation

RUTAPULSO is a comprehensive SaaS/PWA platform for operational fleet management of cargo transportation (heavy, light, NPRs, stake trucks) with preventive/corrective maintenance, real-time telemetry, workshop/client CRM, fuel control, freight, tires, spare parts, payments, automation, and multi-channel communications.

## Start here

- [Run it locally](operations/local-setup.md)
- [Glossary](glossary.md)
- [System context](architecture/c4-context.md) → [Containers](architecture/c4-containers.md)

## Features

| Feature | What it does |
|---|---|
| [fleet](features/fleet/README.md) | Vehicle, driver, fleet, and assignment management |
| [maintenance](features/maintenance/README.md) | Maintenance plans, work orders, alerts, workshops |
| [telemetry](features/telemetry/README.md) | Real-time ingestion, maps, geofences, driving alerts |
| [fuel](features/fuel/README.md) | Fuel transactions, fuel cards, efficiency, anomalies |
| [tires](features/tires/README.md) | Tire inventory, TPMS pressure, rotation, lifespan |
| [inventory](features/inventory/README.md) | Spare parts catalog, multi-warehouse stock, purchasing, receiving |
| [crm](features/crm/README.md) | Clients, workshops, quotes, multi-country e-invoicing |
| [finance](features/finance/README.md) | Accounts payable/receivable, treasury, budgets, multi-country accounting |
| [communications](features/communications/README.md) | Unified WhatsApp/Telegram/Email/Push inbox, templates, campaigns |
| [automation](features/automation/README.md) | n8n self-hosted, visual workflows, domain event triggers |

## Decisions

| ADR | Status | Decision |
|---|---|---|
| [0001](adr/0001-modular-monolith.md) | accepted | Modular Monolith over Microservices |
| [0002](adr/0002-go-ts-backend.md) | accepted | Go for core backend, TS for API Gateway/BFF |
| [0003](adr/0003-multi-tenancy-schema.md) | accepted | Multi-tenancy via schema (PostgreSQL) |
| [0004](adr/0004-event-sourcing-telemetry.md) | proposed | Event Sourcing for telemetry and audit |
| [0005](adr/0005-cqrs-complex-domains.md) | accepted | CQRS in complex domains (Maintenance, Finance) |
| [0006](adr/0006-offline-first.md) | accepted | Offline-first with TanStack Query + IndexedDB |
| [0007](adr/0007-whatsapp-dual-provider.md) | accepted | Baileys + Meta Business API as dual WhatsApp provider |
| [0008](adr/0008-n8n-automation.md) | accepted | n8n self-hosted for automation |
| [0009](adr/0009-angular-signals-zoneless.md) | accepted | Angular 18+ with signals and zoneless |
| [0010](adr/0010-pnpm-turborepo.md) | accepted | pnpm workspaces + Turborepo for monorepo |

## Operations and security

[Deploy and rollback](operations/deploy-and-rollback.md) · [Config](operations/config.md) · [Errors](operations/errors.md) · [Runbooks](operations/runbooks/) · [Auth](security/auth.md) · [Threat model](security/threat-model.md) · [NFRs](architecture/nfr.md)

## Keeping this current

Every document lists the code it describes (`sources`) and the commit it was last checked at (`verified`). Run `/skill:architecture-docs check` to see what changed since, and `/skill:architecture-docs update` to bring it up to date.