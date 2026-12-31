---
title: Arquitectura — Contexto del Sistema (C4 Nivel 1)
owner: platform-team
sources:
  - docs/PAPER.md
  - docs/PRD.md
  - apps/frontend/**
  - apps/backend-go/**
  - infrastructure/docker/**
verified: 9f56310
status: current
---

# Contexto del Sistema (C4 Nivel 1)

## Descripción

RUTAPULSO es una plataforma SaaS/PWA multi-país/multi-moneda para gestión operativa de flotas de transporte de carga. Centraliza: flota, mantenimiento, telemetría, combustible, neumáticos, inventario, CRM talleres/clientes, finanzas, comunicaciones unificadas y automatización.

## Actores Principales

```mermaid
flowchart LR
    subgraph Actors["Actores"]
        Owner["Fleet Owner / Admin\n(Dueño flota, decisiones estratégicas)"]
        Ops["Operations Manager\n(Gestión diaria, rutas, mantenimiento)"]
        Driver["Driver / Conductor\n(App móvil PWA, checklists, reportes)"]
        Mechanic["Mechanic / Talleres\n(Órdenes trabajo, historial, repuestos)"]
        Workshop["Support Workshop CRM\n(Gestión clientes, cotizaciones, facturación)"]
        Accounting["Accounting / Finanzas\n(Pagos, facturación, conciliación, reportes)"]
        SysAdmin["System Admin\n(Configuración, roles, auditoría, seguridad)"]
    end

    subgraph System["RUTAPULSO Platform"]
        Web["Web App (Angular PWA)"]
        Mobile["Mobile App (Capacitor/Tauri)"]
        API["API Gateway (Go)"]
        Core["Core Domain Services (Go)"]
        Comms["Communications Hub\n(WA/Telegram/Email/Push)"]
        Automation["Automation Engine (n8n)"]
        Data["Data Layer\n(PostgreSQL + TimescaleDB + Redis)"]
    end

    Owner --> Web
    Ops --> Web
    Driver --> Mobile
    Driver --> Web
    Mechanic --> Web
    Mechanic --> Mobile
    Workshop --> Web
    Accounting --> Web
    SysAdmin --> Web

    Web --> API
    Mobile --> API
    Web --> Comms
    Mobile --> Comms
    API --> Core
    API --> Comms
    API --> Automation
    Core --> Data
    Comms --> Data
    Automation --> Data
```

## Sistemas Externos

| Sistema | Tipo | Integración | Propósito |
|---------|------|-------------|-----------|
| **Keycloak/Authentik** | Identity Provider | OIDC/OAuth2 | SSO, MFA, RBAC, delegación |
| **PostgreSQL + TimescaleDB** | Database | sqlc/pgx (Go) | Datos transaccionales + series temporales |
| **Redis** | Cache/Sessions/Queue | Redis client | Sesiones, cache, colas, rate limiting |
| **NATS JetStream** | Message Broker | NATS client | Eventos dominio, telemetría, comandos |
| **Cloudflare** | CDN/WAF/DNS | DNS, Proxy | DDoS, WAF, Rate limiting, TLS termination |
| **Meta Business API** | WhatsApp Official | HTTPS REST | Plantillas HSM, cobro por conversación |
| **Baileys (WhatsApp Web)** | WhatsApp WebSocket | WebSocket | Multi-device, gratis, fallback |
| **Telegram Bot API** | Mensajería | HTTPS REST + Webhook | Bots, canales, grupos, Mini Apps |
| **Resend/SendGrid/SMTP** | Email | HTTPS REST / SMTP | Transaccional + Marketing, tracking |
| **FCM/APNs/VAPID** | Push Notifications | Protocolos nativos | Push Web + Mobile |
| **Proveedores Combustible** | External API / SFTP | REST / Archivos | Terpel, Primax, Shell, YPF, Raízen, Copec |
| **DIAN (Colombia)** | Gov API | REST + ZIP/XML | Facturación electrónica UBL 2.1 |
| **SII (Chile)** | Gov SOAP | SOAP/HTTPS | DTE, CAF, Timbraje |
| **SAT (México)** | Gov PAC | REST (via PAC) | CFDI 4.0, Carta Porte 3.0 |
| **AFIP (Argentina)** | Gov SOAP | SOAP/HTTPS | WSAA + WSFE, CAE |
| **n8n** | Automation | REST + Webhooks | Workflows visuales, nodos custom |
| **Grafana Stack** | Observability | OTLP | Traces (Tempo), Metrics (Mimir), Logs (Loki) |
| **HashiCorp Vault** | Secrets | Transit/KV/Database | Cifrado, secretos dinámicos, PKI |
| **S3/R2/MinIO** | Object Storage | S3 API | Documentos, backups, telemetría histórica |

## Límites del Sistema

- **Dentro:** Lógica de negocio, APIs, UI, automatización, comunicaciones, datos operativos
- **Fuera:** Infraestructura cloud (K8s, VMs, redes), Proveedores de identidad externos, APIs gubernamentales, Proveedores de mensajería, Sistemas contables externos (solo API abierta)

## Decisiones Relacionadas

- [ADR-0001](../adr/0001-modular-monolith.md): Modular Monolith
- [ADR-0002](../adr/0002-go-ts-backend.md): Go backend (legacy ADR - current is Go-only)
- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant
- [ADR-0007](../adr/0007-whatsapp-dual-provider.md): WhatsApp dual provider
- [ADR-0008](../adr/0008-n8n-automation.md): n8n self-hosted