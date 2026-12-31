---
title: 0007 — WhatsApp Dual Provider (Baileys + Meta Business API)
owner: platform-team
sources:
  - docs/PRD.md
  - docs/SECURITY.md
  - infrastructure/docker/
verified: 9f56310
status: accepted
---

# 0007. WhatsApp Dual Provider (Baileys + Meta Business API)

- **Status:** accepted (design - not yet implemented in Go)
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, Communications Engineer
- **Affects:** Communications integration, infrastructure/docker

> **Note:** This ADR documents the design for WhatsApp dual provider. The implementation is planned for Go services (not TypeScript as originally written). The TypeScript references in the original ADR were for a communications service that was not built.

## Context

WhatsApp es canal crítico para RUTAPULSO (alertas, OTs, facturas, comunicaciones conductor-taller). Dos opciones oficiales:

1. **Meta Business API (Oficial):**
   - ✅ Oficial, soporte Meta, plantillas HSM aprobadas
   - ✅ Escalable, webhook confiable, métricas
   - ❌ **Costo por conversación** (marketing/utility/authentication)
   - ❌ Aprobación plantillas (24-48h), restricciones contenido
   - ❌ Rate limits estrictos, ban risk por spam reports
   - ❌ Requiere verificación negocio (documentos legales)

2. **Baileys (WhatsApp Web - Unofficial):**
   - ✅ **Gratis** (sin costo por conversación)
   - ✅ Sin plantillas, mensajes libres (texto, media, location, contacts)
   - ✅ Multi-device nativo, session persistence
   - ❌ **No oficial** - puede romperse con updates WhatsApp
   - ❌ Rate limits no documentados, ban risk alto
   - ❌ Requiere QR pairing periódico, session management complejo
   - ❌ No webhook oficial - polling/WebSocket propio

## Decision

**We will implement a Dual Provider Strategy: Baileys as primary (free, flexible) with automatic failover to Meta Business API (official, reliable) for critical messages.**

Implementation will be in **Go** (not TypeScript), either as:
- A dedicated Go service/module within the modular monolith
- Direct integration from core domain services (Maintenance, Fleet, CRM)
- Via n8n workflows calling Go HTTP endpoints

### Arquitectura (Conceptual)

```mermaid
flowchart TB
    subgraph Core["Core Domain Services (Go)"]
        Router["WhatsApp Router\n(Priority + Cost Optimization)"]
        Queue["Message Queue\n(NATS JetStream)"]
    end
    
    subgraph Providers["WhatsApp Providers"]
        Baileys["Baileys Adapter (Go)\n(WebSocket + Multi-device)"]
        Meta["Meta Business API Client (Go)\n(HTTPS REST + Webhooks)"]
    end
    
    subgraph Health["Health & Failover"]
        Monitor["Health Monitor\n(Heartbeat + Metrics)"]
        Failover["Automatic Failover\n(Circuit Breaker)"]
    end
    
    Router --> Queue
    Queue --> Baileys
    Queue --> Meta
    
    Baileys --> Monitor
    Meta --> Monitor
    Monitor --> Failover
    Failover -.->|Circuit Open| Baileys
    Failover -.->|Fallback| Meta
```

### Provider Abstraction (Go Design)

```go
// internal/communications/whatsapp/provider.go
type WhatsAppProvider interface {
    Name() string           // "baileys" | "meta"
    Priority() int          // Lower = higher priority
    CostPerMessage() float64 // USD
    
    Initialize(ctx context.Context) error
    SendMessage(ctx context.Context, params SendMessageParams) (*SendResult, error)
    SendTemplate(ctx context.Context, params SendTemplateParams) (*SendResult, error)
    Status() ProviderStatus
    Shutdown(ctx context.Context) error
}

type SendMessageParams struct {
    To            string                 // Phone number in E.164 format
    Type          string                 // text, image, document, location, contact, interactive
    Content       map[string]any         // Type-specific content
    TenantID      string
    CorrelationID string
    Metadata      map[string]any
}

type SendTemplateParams struct {
    To            string
    TemplateName  string
    Language      string
    Components    []TemplateComponent
    TenantID      string
    CorrelationID string
}

type SendResult struct {
    MessageID string
    Provider  string
    Status    string // sent, queued, failed
    Cost      float64
}

type ProviderStatus struct {
    Healthy         bool
    Connected       bool
    LastHeartbeat   time.Time
    MessageQueueSize int
    ErrorRate       float64 // Last 5 min
    AvgLatencyMs    int
}
```

### Cost Optimization Strategy

| Tipo Mensaje | Provider Primario | Fallback | Costo Estimado |
|--------------|-------------------|----------|----------------|
| Alertas críticas (robo, accidente) | Meta (garantía entrega) | Baileys | $0.005/conversación |
| Alertas operativas (mantenimiento, combustible) | Baileys | Meta | $0 (Baileys) / $0.005 (Meta) |
| Checklists/OTs (conductor-mecánico) | Baileys | Meta | $0 |
| Facturas/Documentos fiscales | Meta (HSM oficial) | - | $0.005 |
| Marketing/Promociones | Meta (HSM marketing) | - | $0.008 |
| Chat conductor-soporte | Baileys | Meta | $0 |

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **Solo Meta Business API** | Costo alto a escala (500k+ msgs/mes = $2,500+); plantillas restrictivas; rate limits |
| **Solo Baileys** | Riesgo alto de ban/inestabilidad; no plantillas HSM oficiales; no garantía entrega |
| **Twilio/WhatsApp Business API (Twilio)** | Costo adicional (Twilio markup); mismo backend Meta; vendor lock-in |
| **Gupshup/360Dialog/otros BSPs** | Middleman cost; mismo Meta backend; menos control |

## Consequences

### Good
- **Costo optimizado:** ~90% mensajes via Baileys (gratis), solo críticos via Meta
- **Resiliencia:** Failover automático si un proveedor falla
- **Flexibilidad:** Baileys para chat libre, Meta para plantillas oficiales/fiscales
- **Compliance:** Facturas/documentos fiscales via Meta HSM aprobado

### Bad
- **Complejidad operacional:** Dos proveedores, session management Baileys, webhooks Meta
- **Session management Baileys:** QR pairing, multi-device, re-pairing periódicamente
- **Feature parity:** No todas las features Meta disponibles en Baileys (payments, catalogs, flows)
- **Monitoring:** Requiere health checks y alertas para ambos proveedores

### Follow-ups
- [ ] Implementar **Baileys Go adapter** (using go-whatsapp or similar library)
- [ ] Configurar **Meta Business API Go client** con signature validation + idempotency keys
- [ ] Automatizar **QR Pairing UI** para admins (admin panel → WhatsApp → Pair)
- [ ] Métricas: `whatsapp_provider_health`, `whatsapp_failover_total`, `whatsapp_cost_usd`
- [ ] Evaluar **WhatsApp Flows** (Meta) para formularios interactivos (checklists, incidentes)

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [ADR-0008](0008-n8n-automation.md): n8n para workflows WhatsApp
- [Architecture - C4 Containers](../architecture/c4-containers.md)
- [Security - Threat Model](../security/threat-model.md)