---
title: Runbook — Incidentes de Base de Datos
owner: platform-team
sources:
  - infrastructure/kubernetes/**/postgres/
  - apps/backend-go/internal/shared/
  - docs/operations/deploy-and-rollback.md
verified: 9f56310
status: current
---

# Runbook: Incidentes de Base de Datos (PostgreSQL + TimescaleDB)

## Información General

| Campo | Valor |
|-------|-------|
| **Servicio** | PostgreSQL 16 (RDS/Cloud SQL) + TimescaleDB |
| **Severidad** | P1 (Crítico) - Afecta a todos los servicios |
| **SLA Detección** | 5 min |
| **SLA Mitigación** | 30 min |
| **SLA Resolución** | 2 horas |
| **On-call** | Platform SRE + DBA |
| **Escalamiento** | 15 min → Tech Lead, 30 min → Engineering Manager |

## Síntomas Comunes

| Síntoma | Posible Causa | Verificación |
|---------|---------------|--------------|
| Conexiones rechazadas / "too many connections" | Pool agotado, leak, spike tráfico | `SELECT count(*) FROM pg_stat_activity;` |
| Queries lentas / Timeouts | Índices faltantes, stats desactualizadas, locks | `pg_stat_statements`, `EXPLAIN ANALYZE` |
| Replication lag alto | Replica overloaded, network, WAL backlog | `SELECT * FROM pg_stat_replication;` |
| Disco lleno | Logs, WAL, tablas sin vacuum, backups | `df -h`, `pg_database_size()` |
| Deadlocks frecuentes | Transacciones largas, orden locks inconsistente | `log_lock_waits = on`, `pg_locks` |
| Error "database is not accepting connections" | Max connections, superuser reserved, recovery mode | `SHOW max_connections;`, `pg_control_checkpoint()` |

## Diagnóstico Rápido (5 min)

```bash
# 1. Verificar estado del cluster
kubectl get pods -n rutapulso-platform -l app=postgres
kubectl get pods -n monitoring -l app=prometheus-postgres-exporter

# 2. Conectar a primary (via bastion/SSM)
psql "postgresql://rutapulso:@primary-endpoint:5432/rutapulso?sslmode=verify-full"

# 3. Checks rápidos
\c rutapulso

-- Conexiones activas
SELECT state, count(*) FROM pg_stat_activity GROUP BY state;

-- Queries corriendo > 30s
SELECT pid, now() - query_start AS duration, query, state 
FROM pg_stat_activity 
WHERE state = 'active' AND now() - query_start > interval '30 seconds'
ORDER BY duration DESC;

-- Locks
SELECT * FROM pg_locks WHERE NOT granted;

-- Replication status
SELECT client_addr, state, sync_priority, write_lag, flush_lag, replay_lag 
FROM pg_stat_replication;

-- Tamaño BD y tablas top 10
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables 
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 10;

-- Bloat estimado
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
       pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS bloat
FROM pg_tables 
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY bloat DESC LIMIT 10;
```

## Acciones de Mitigación Inmediata

### Escenario 1: Conexiones Agotadas (Too Many Connections)

```bash
# 1. Identificar origen
SELECT datname, usename, client_addr, application_name, count(*) 
FROM pg_stat_activity 
GROUP BY datname, usename, client_addr, application_name 
ORDER BY count(*) DESC;

# 2. Matar conexiones idle > 10 min (cuidado: no matar transacciones activas)
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE state = 'idle' AND now() - state_change > interval '10 minutes' 
AND pid != pg_backend_pid();

# 3. Aumentar temporalmente max_connections (requiere restart en RDS)
# AWS: Modify DB Parameter Group → max_connections = 500 → Apply immediately → Reboot

# 4. Verificar pool config en servicios (PgBouncer / pgx pool)
# apps/backend-go: max_conns=20, min_conns=5
# Reducir temporalmente si necesario
```

### Escenario 2: Query Lenta / Timeout Generalizado

```bash
# 1. Identificar queries problemáticas
SELECT query, calls, total_time, mean_time, rows, 100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0) AS hit_percent
FROM pg_stat_statements 
ORDER BY mean_time DESC LIMIT 20;

# 2. Verificar índices faltantes
EXPLAIN ANALYZE <query_lenta>;

# 3. Crear índice concurrente (no bloquea writes)
CREATE INDEX CONCURRENTLY idx_vehicles_tenant_status ON tenant_abc123.vehicles (tenant_id, status);

# 4. Actualizar estadísticas
ANALYZE tenant_abc123.vehicles;

# 5. Kill query específica si está bloqueando todo
SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE query LIKE '%<patron>%';
```

### Escenario 3: Replication Lag Alto

```bash
# 1. Verificar causa en replica
# En replica:
SELECT * FROM pg_stat_wal_receiver;

# 2. Causas comunes:
# - Query larga en replica (max_standby_streaming_delay)
# - Network latency / bandwidth
# - WAL generation rate > replay rate
# - Replica undersized (CPU/Memory)

# 3. Mitigaciones:
# - Aumentar max_standby_streaming_delay (ej: 30s -> 5min)
# - Pausar writes no críticos en primary
# - Escalar replica verticalmente
# - Verificar hot_standby_feedback = on (evita vacuum conflicts)
```

### Escenario 4: Disco Lleno

```bash
# 1. Verificar uso
df -h /var/lib/postgresql/data

# 2. Identificar consumidores
# WAL files
ls -la /var/lib/postgresql/data/pg_wal/ | head -20

# Logs
du -sh /var/lib/postgresql/data/log/

# Tablas grandes
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) 
FROM pg_tables 
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 20;

# 3. Acciones:
# - Archive WAL antiguos (wal-g, pgBackRest)
# - Rotar logs (logrotate configurado)
# - VACUUM FULL tablas con bloat alto (requiere lock exclusivo - maintenance window)
# - Dropar índices no usados
# - Aumentar storage (RDS: Modify → Storage autoscaling / manual increase)
```

### Escenario 5: Deadlocks

```bash
# 1. Habilitar logging temporal
ALTER SYSTEM SET log_lock_waits = on;
ALTER SYSTEM SET deadlock_timeout = '1s';
SELECT pg_reload_conf();

# 2. Analizar deadlocks en logs
# Buscar: "deadlock detected"

# 3. Patrones comunes:
# - Transacciones que actualizan tablas en orden diferente
# - SELECT FOR UPDATE sin ORDER BY consistente
# - Transacciones largas con multiple statements

# 4. Fix: Asegurar orden consistente de locks (ej: siempre tenant_id ASC, id ASC)
```

## Escalamiento a DBA / Cloud Provider

### Cuándo Escalar
- [ ] Mitigación no resuelve en 15 min
- [ ] Data corruption sospechada
- [ ] Failover automático falló
- [ ] PITR requerido
- [ ] Storage scaling requiere downtime

### Información para Escalamiento
```markdown
**Incident:** DB-XXXX
**Severity:** P1
**Start Time:** YYYY-MM-DD HH:MM UTC
**Affected:** All services / Tenant(s): [list]
**Symptoms:** [conexiones rechazadas, queries lentas, replication lag X min]
**Actions Taken:** [list with timestamps]
**Current State:** [primary up/down, replicas status, connections count]
**Logs:** [CloudWatch/Stackdriver links]
**Metrics:** [Grafana dashboard links]
**Runbook Step:** [current step]
```

## Recuperación Post-Incidente

### Verificación de Integridad
```bash
# 1. CHECKSUM validation (si habilitado)
# 2. Foreign key validation
SELECT conname, conrelid::regclass, confrelid::regclass
FROM pg_constraint 
WHERE contype = 'f' AND NOT convalidated;

# 3. Unique constraint validation
SELECT conname, conrelid::regclass
FROM pg_constraint 
WHERE contype = 'u' AND NOT convalidated;

# 4. Row count verification (critical tables)
SELECT 'vehicles' AS table, count(*) FROM tenant_abc123.vehicles
UNION ALL SELECT 'maintenance_orders', count(*) FROM tenant_abc123.maintenance_orders
UNION ALL SELECT 'fuel_transactions', count(*) FROM tenant_abc123.fuel_transactions;
```

### Restauración desde Backup (PITR)

```bash
# AWS RDS Point-in-Time Recovery
# 1. AWS Console → RDS → Databases → Select primary → Actions → Restore to point in time
# 2. Select timestamp: 5 min antes del incidente
# 3. New DB identifier: rutapulso-restored-YYYYMMDD
# 4. Wait for restore (10-30 min)
# 5. Validate restored DB
# 6. Switch DNS / Update connection strings
# 7. Promote restored to primary
# 8. Recreate replicas

# pgBackRest / wal-g (self-managed)
pgbackrest --stanza=rutapulso --delta --target-time="2026-01-15 10:25:00" restore
```

### Post-Mortem (Dentro de 24h)

```markdown
# Post-Mortem: DB-XXXX

## Resumen
- **Fecha:** YYYY-MM-DD
- **Duración:** XX min
- **Impacto:** [servicios afectados, tenants, usuarios]
- **Causa Raíz:** [descripción técnica]

## Timeline
- HH:MM - Inicio síntomas
- HH:MM - Detección (alert/monitoring)
- HH:MM - On-call paged
- HH:MM - Mitigación aplicada
- HH:MM - Resolución

## Causa Raíz (5 Whys)
1. ¿Por qué falló? ...
2. ¿Por qué pasó eso? ...
3. ...

## Acciones Correctivas
- [ ] Inmediata (hecha): ...
- [ ] Corto plazo (1 semana): ...
- [ ] Largo plazo (1 mes): ...

## Mejoras de Monitoreo
- [ ] Nueva alerta: ...
- [ ] Dashboard: ...
```

## Contactos

| Rol | Nombre | Teléfono | Slack | Email |
|-----|--------|----------|-------|-------|
| **Primary On-call** | [Rotación semanal] | +57 XXX XXX XXXX | @oncall-dba | oncall-dba@rutapulso.com |
| **Secondary On-call** | [Rotación semanal] | +57 XXX XXX XXXX | @oncall-platform | oncall-platform@rutapulso.com |
| **DBA Lead** | [Nombre] | +57 XXX XXX XXXX | @dba-lead | dba-lead@rutapulso.com |
| **Platform Lead** | [Nombre] | +57 XXX XXX XXXX | @platform-lead | platform-lead@rutapulso.com |
| **AWS Support** | Enterprise Support | - | - | AWS Console → Support Center |

## Referencias

- [PostgreSQL Documentation - Monitoring](https://www.postgresql.org/docs/16/monitoring.html)
- [RDS User Guide - Working with Read Replicas](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html)
- [pgBackRest Documentation](https://pgbackrest.org/)
- [TimescaleDB Operational Guide](https://docs.timescale.com/operate/latest/)