---
title: 0004 — Event Sourcing para Telemetría y Auditoría
owner: platform-team
sources:
  - apps/backend-go/internal/telemetry/
  - apps/backend-go/internal/shared/
  - infrastructure/docker/
verified: 9f56310
status: proposed
---

# 0004. Event Sourcing para Telemetría y Auditoría

- **Status:** proposed
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, Telemetry Engineer
- **Affects:** apps/backend-go/internal/telemetry, NATS JetStream, TimescaleDB

## Context

El dominio de **Telemetría** tiene características únicas:

- **Volumen masivo:** 1M+ readings/minuto (10k dispositivos × 30s)
- **Serie temporal:** Datos append-only, rara vez actualizados
- **Retención larga:** 2-7 años para compliance, analytics, ML
- **Replay capability:** Reprocesar lecturas históricas para nuevos modelos/anomalías
- **Auditabilidad:** Trazabilidad completa dispositivo → lectura → alerta → acción
- **Event-driven:** Múltiples consumidores (alertas, dashboards, ML, billing, maintenance triggers)

Alternativa actual: **CRUD tradicional** en TimescaleDB (hypertable `readings`).

## Decision (Propuesta)

**We will adopt Event Sourcing for Telemetry domain** using NATS JetStream as the event log and TimescaleDB as the materialized view/projection store.

### Arquitectura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    TELEMETRY EVENT SOURCING                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  Devices ──▶ Ingestion API ──▶ NATS JetStream (Event Log)              │
│                              │                                           │
│                              ▼                                           │
│                    ┌───────────────────────┐                            │
│                    │   Consumers (Workers)  │                            │
│                    ├───────────────────────┤                            │
│                    │ 1. Projection Worker   │──▶ TimescaleDB (readings) │
│                    │ 2. Alert Worker        │──▶ Alert Engine           │
│                    │ 3. Analytics Worker    │──▶ ML Pipeline / S3       │
│                    │ 4. Audit Worker        │──▶ Immutable Audit Log    │
│                    │ 4. Billing Worker      │──▶ Usage Metrics          │
│                    └───────────────────────┘                            │
│                                                                         │
│  Event Structure (CloudEvents / JSON):                                  │
│  {                                                                      │
│    "id": "evt_abc123",                                                  │
│    "source": "telemetry.ingestion",                                     │
│    "type": "telemetry.reading.received",                                │
│    "subject": "device_imei_123456789012345",                           │
│    "time": "2026-01-15T10:30:45.123Z",                                 │
│    "datacontenttype": "application/json",                               │
│    "data": {                                                            │
│      "device_id": "dev_xyz",                                            │
│      "tenant_id": "tenant_abc",                                         │
│      "timestamp": "2026-01-15T10:30:45.000Z",                          │
│      "position": {"lat": 4.7110, "lon": -74.0721},                     │
│      "speed": 85.5,                                                     │
│      "odometer": 125430.2,                                              │
│      "fuel_level": 67.3,                                                │
│      "engine_rpm": 2100,                                                │
│      "coolant_temp": 92,                                                │
│      "battery_voltage": 27.8,                                           │
│      "tpms": [{"position": "FL", "pressure": 110, "temp": 35}, ...],   │
│      "dtc_codes": ["P0300", "P0420"]                                    │
│    }                                                                    │
│  }                                                                      │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Implementación Clave

#### 1. NATS JetStream Stream Configuration

```go
// Stream: TELEMETRY_EVENTS
// Retention: Limits (7 years / 10TB)
// Storage: File (persistent)
// Replicas: 3 (HA)
// Subjects: telemetry.>
stream, err := js.AddStream(&nats.StreamConfig{
    Name:        "TELEMETRY_EVENTS",
    Description: "Telemetry event log - immutable append-only",
    Subjects:    []string{"telemetry.>"},
    Retention:   nats.LimitsPolicy,
    MaxAge:      7 * 365 * 24 * time.Hour,  // 7 years
    MaxBytes:    10 * 1024 * 1024 * 1024 * 1024, // 10TB
    Storage:     nats.FileStorage,
    Replicas:    3,
    Discard:     nats.DiscardOld,
    DuplicateWindow: 24 * time.Hour,
    // Consumer defaults
    ConsumerConfig: nats.ConsumerConfig{
        AckPolicy:     nats.AckExplicitPolicy,
        AckWait:       30 * time.Second,
        MaxDeliver:    3,
        DeliverPolicy: nats.DeliverAllPolicy,
    },
})
```

#### 2. Event Publisher (Ingestion)

```go
func (h *TelemetryHandler) PublishReading(ctx context.Context, reading *domain.TelemetryReading) error {
    event := TelemetryEvent{
        ID:        uuid.New().String(),
        Source:    "telemetry.ingestion",
        Type:      "telemetry.reading.received",
        Subject:   fmt.Sprintf("device_%s", reading.DeviceID),
        Time:      time.Now().UTC(),
        Data:      reading,
    }
    
    data, err := json.Marshal(event)
    if err != nil {
        return fmt.Errorf("marshal event: %w", err)
    }
    
    // Publish with correlation ID for tracing
    _, err = h.js.Publish(ctx, "telemetry.reading.received", data,
        nats.MsgId(event.ID),
        nats.Header("Correlation-ID", ctx.Value("correlation_id").(string)),
        nats.Header("Tenant-ID", reading.TenantID),
    )
    
    return err
}
```

#### 3. Projection Worker (TimescaleDB)

```go
func (w *ProjectionWorker) Run(ctx context.Context) error {
    sub, err := w.js.PullSubscribe("telemetry.reading.received", "projection-worker",
        nats.Durable("projection-worker"),
        nats.AckExplicit(),
        nats.MaxAckPending(1000),
    )
    if err != nil {
        return err
    }
    
    for {
        msgs, err := sub.Fetch(100, nats.Context(ctx))
        if err != nil {
            if ctx.Err() != nil {
                return nil // graceful shutdown
            }
            continue
        }
        
        for _, msg := range msgs {
            var event TelemetryEvent
            if err := json.Unmarshal(msg.Data, &event); err != nil {
                msg.Nak() // Dead letter after MaxDeliver
                continue
            }
            
            // Upsert into TimescaleDB hypertable
            err = w.repo.UpsertReading(ctx, event.Data)
            if err != nil {
                msg.Nak() // Retry
                continue
            }
            
            msg.Ack()
        }
    }
}
```

#### 4. Replay Capability

```go
// Replay historical events for new projection / ML model
func ReplayEvents(ctx context.Context, js nats.JetStreamContext, 
    subject string, startTime time.Time, handler func(event TelemetryEvent) error) error {
    
    sub, err := js.PullSubscribe(subject, "replay-"+uuid.New().String(),
        nats.DeliverByStartTime(startTime),
        nats.AckExplicit(),
    )
    if err != nil {
        return err
    }
    
    for {
        msgs, err := sub.Fetch(500, nats.Context(ctx))
        if err != nil {
            if err == nats.ErrTimeout {
                return nil // End of stream
            }
            return err
        }
        
        for _, msg := range msgs {
            var event TelemetryEvent
            if err := json.Unmarshal(msg.Data, &event); err != nil {
                msg.Nak()
                continue
            }
            
            if err := handler(event); err != nil {
                msg.Nak()
                continue
            }
            
            msg.Ack()
        }
    }
}
```

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **CRUD directo en TimescaleDB (actual)** | Sin replay capability; auditoría difícil; coupling ingestion-storage; un fallo en writer afecta lecturas; no soporta múltiples consumidores independientes |
| **Kafka en lugar de NATS** | Overhead operacional (ZooKeeper/KRaft); NATS ya en stack para domain events; JetStream nativo, ligero, HA; menor latencia |
| **CDC (Change Data Capture) desde PostgreSQL** | Solo captura writes, no eventos de dominio semánticos; latencia; complejidad Debezium; no captura intent/intent fallido |
| **Append-only table en PostgreSQL** | No escala a 1M writes/min; locking/contención; vacuum overhead; no streaming nativo a múltiples consumidores |

## Consequences

### Good
- **Immutable event log:** Auditoría completa, replay para nuevos modelos/ML, debugging histórico
- **Decoupled consumers:** Alertas, analytics, billing, maintenance triggers independientes
- **Replay capability:** Reprocesar 7 años de datos para nuevo detector de anomalías
- **Backpressure handling:** NATS JetStream maneja picos (burst) con acknowledgment explícito
- **Auditabilidad regulatoria:** Trazabilidad dispositivo → evento → acción (requerido por compliance)

### Bad
- **Eventual consistency:** Projection puede tener lag (mitigado: monitoring lag < 5s, alerting)
- **Operational complexity:** Stream management, consumer lag monitoring, dead letter handling
- **Schema evolution:** Event schema versioning requerido (mitigado: CloudEvents + JSON Schema registry)
- **Storage growth:** 10TB+ en 7 años (mitigado: tiered storage, compression, retention policies)

### Follow-ups
- [ ] Definir **Event Schema Registry** (JSON Schema + versioning) para telemetry events
- [ ] Implementar **Consumer Lag Monitoring** (Prometheus: `nats_consumer_lag_messages`)
- [ ] Configurar **Dead Letter Queue** para eventos fallidos tras 3 reintentos
- [ ] Documentar **Replay Procedures** para nuevos modelos ML, corrección de bugs en projections
- [ ] Evaluar **Event Carried State Transfer** para otros dominios (Maintenance, Fuel)

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [ADR-0002](0002-go-ts-backend.md): Go backend (legacy ADR - current is Go-only)
- [Architecture - C4 Containers](../architecture/c4-containers.md)
- [Architecture - NFRs](../architecture/nfr.md)