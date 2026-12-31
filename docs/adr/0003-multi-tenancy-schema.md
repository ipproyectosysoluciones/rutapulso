---
title: 0003 — Multi-tenancy por Schema (PostgreSQL)
owner: platform-team
sources:
  - apps/backend-go/internal/shared/
  - apps/backend-go/internal/**/infrastructure/
  - docs/SECURITY.md
  - infrastructure/docker/
verified: 9f56310
status: accepted
---

# 0003. Multi-tenancy por Schema (PostgreSQL)

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Platform Architect, DBA, Security Lead
- **Affects:** apps/backend-go, database schema, middleware

## Context

RUTAPULSO es SaaS multi-tenant para 4 países (CO, CL, MX, AR) con requisitos estrictos:

- **Aislamiento total de datos:** Ningún tenant puede acceder a datos de otro (regulatorio: Ley 1581, 19.628, LFPDPPP, Ley 25.326)
- **Configuración por tenant:** Plan contable, facturación electrónica, monedas, documentos, feature flags
- **Migraciones independientes:** Cada tenant puede estar en versión distinta durante rollout
- **Backup/Restore granular:** Restaurar un tenant sin afectar otros
- **Escalabilidad:** 1,000+ tenants esperados, 10,000+ vehículos/tenant

## Decision

**We will implement multi-tenancy using PostgreSQL Schema-per-Tenant with Row Level Security (RLS) as defense-in-depth.**

### Arquitectura

```
PostgreSQL Cluster (Primary + Read Replicas)
├── public schema (shared catalogs)
│   ├── tenants
│   ├── users (platform-level)
│   ├── countries
│   ├── currencies
│   ├── vehicle_types
│   ├── units_of_measure
│   ├── maintenance_templates
│   └── part_categories
│
├── tenant_<uuid_1> schema (Tenant A - Colombia)
│   ├── vehicles
│   ├── maintenance_orders
│   ├── telemetry_readings (hypertable)
│   ├── fuel_transactions
│   ├── tires
│   ├── inventory_parts
│   ├── crm_customers
│   ├── finance_accounts
│   └── ... (all domain tables)
│
├── tenant_<uuid_2> schema (Tenant B - Chile)
│   ├── vehicles
│   ├── maintenance_orders
│   └── ...
│
└── tenant_<uuid_N> schema (Tenant N - México)
    └── ...
```

### Implementación

#### 1. Tenant Context Middleware (Go)

```go
// apps/backend-go/internal/shared/tenant.go
func TenantContextMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        tenantID := c.GetHeader("X-Tenant-ID")
        if tenantID == "" {
            // Fallback: extraer de JWT claim
            if claims := c.MustGet("claims").(*JWTClaims); claims != nil {
                tenantID = claims.TenantID
            }
        }
        
        if tenantID == "" {
            c.AbortWithStatusJSON(400, gin.H{"error": "tenant_required"})
            return
        }
        
        // Validar tenant existe y está activo
        if !tenantRegistry.Exists(tenantID) {
            c.AbortWithStatusJSON(404, gin.H{"error": "tenant_not_found"})
            return
        }
        
        // Set PostgreSQL session variables
        db := c.MustGet("db").(*sql.DB)
        
        // 1. Set current tenant para RLS
        _, err := db.ExecContext(c.Request.Context(), 
            "SET LOCAL app.current_tenant = $1", tenantID)
        if err != nil {
            c.AbortWithStatusJSON(500, gin.H{"error": "tenant_context_failed"})
            return
        }
        
        // 2. Set search_path al schema del tenant + public
        _, err = db.ExecContext(c.Request.Context(),
            "SET LOCAL search_path = tenant_$1, public", tenantID)
        if err != nil {
            c.AbortWithStatusJSON(500, gin.H{"error": "tenant_context_failed"})
            return
        }
        
        c.Set("tenant_id", tenantID)
        c.Next()
    }
}
```

#### 2. Row Level Security (Defense in Depth)

```sql
-- Habilitar RLS en TODAS las tablas tenant
ALTER TABLE tenant_vehicles ENABLE ROW LEVEL SECURITY;

-- Policy: Solo datos del tenant actual (validado via session variable)
CREATE POLICY tenant_isolation ON tenant_vehicles
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Bypass SOLO para super-admin (auditado, time-boxed)
CREATE POLICY super_admin_bypass ON tenant_vehicles
    USING (current_setting('app.bypass_rls', true)::boolean = true);

-- Índices compuestos CON tenant_id PRIMERO (critical para performance)
CREATE INDEX idx_vehicles_tenant_status ON tenant_vehicles (tenant_id, status);
CREATE INDEX idx_vehicles_tenant_driver ON tenant_vehicles (tenant_id, driver_id);
CREATE INDEX idx_maintenance_orders_tenant_status ON tenant_maintenance_orders (tenant_id, status);
```

#### 3. Schema Provisioning (Onboarding)

```go
// Provision new tenant schema
func ProvisionTenantSchema(ctx context.Context, db *sql.DB, tenantID string) error {
    schemaName := fmt.Sprintf("tenant_%s", tenantID)
    
    // 1. Create schema
    _, err := db.ExecContext(ctx, fmt.Sprintf("CREATE SCHEMA %s AUTHORIZATION rutapulso_app", schemaName))
    if err != nil {
        return fmt.Errorf("create schema: %w", err)
    }
    
    // 2. Run migrations for this schema (golang-migrate)
    // search_path = tenant_xxx, public
    _, err = db.ExecContext(ctx, fmt.Sprintf("SET LOCAL search_path = %s, public", schemaName))
    if err != nil {
        return fmt.Errorf("set search_path: %w", err)
    }
    
    // Apply all migrations in order
    migrations := []string{
        "000001_initial_schema.up.sql",
        "000002_add_indexes.up.sql",
        // ...
    }
    
    for _, migration := range migrations {
        sqlBytes, err := os.ReadFile(fmt.Sprintf("migrations/%s", migration))
        if err != nil {
            return fmt.Errorf("read migration %s: %w", migration, err)
        }
        _, err = db.ExecContext(ctx, string(sqlBytes))
        if err != nil {
            return fmt.Errorf("apply migration %s: %w", migration, err)
        }
    }
    
    // 3. Grant permissions
    _, err = db.ExecContext(ctx, fmt.Sprintf("GRANT ALL ON ALL TABLES IN SCHEMA %s TO rutapulso_app", schemaName))
    if err != nil {
        return fmt.Errorf("grant permissions: %w", err)
    }
    
    return nil
}
```

#### 4. Shared Catalogs (public schema)

```sql
-- Catálogos globales (read-only para tenants)
CREATE TABLE public.countries (
    code CHAR(2) PRIMARY KEY,
    name TEXT NOT NULL,
    currency_code CHAR(3) NOT NULL,
    language_code CHAR(5) NOT NULL,
    einvoicing_provider TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.currencies (
    code CHAR(3) PRIMARY KEY,
    name TEXT NOT NULL,
    symbol TEXT,
    decimal_places INT DEFAULT 2,
    is_base BOOLEAN DEFAULT false
);

CREATE TABLE public.vehicle_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,      -- HEAVY, LIGHT, NPR, STAKE
    name TEXT NOT NULL,
    default_maintenance_interval_km INT,
    default_maintenance_interval_days INT,
    axle_configs TEXT[],            -- ej: ['4x2', '6x4', '8x4']
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Tenants solo leen (GRANT SELECT ON public.* TO rutapulso_app)
```

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **Database-per-Tenant** | Overhead operacional extremo (1000+ DBs); connection pooling complejo; backup/restore/migraciones por DB; costos RDS por instancia |
| **Shared Schema + tenant_id column (Discriminator)** | Riesgo alto de data leakage (bug en WHERE); RLS ayuda pero un bug en middleware expone todo; performance degrade con tabla gigante; backup/restore granular imposible |
| **Row Level Security only (sin schemas)** | Mismo riesgo que anterior; una tabla por dominio con 10M+ rows; índices menos eficientes; vacuum/analyze en tabla masiva |
| **Citus (PostgreSQL Distributed)** | Complejidad operacional; sharding key = tenant_id; pero schema-per-tenant nativo no soportado; overhead para casos simples |

## Consequences

### Good
- **Aislamiento fuerte:** Schema boundary + RLS = defensa en profundidad
- **Performance:** Tablas pequeñas por tenant, índices eficientes, vacuum/analyze rápido
- **Operaciones granulares:** Backup/restore/migración por tenant sin afectar otros
- **Configuración flexible:** Cada tenant puede tener schema versionado distinto durante rollout
- **Compliance:** Cumple requisitos regulatorios de aislamiento de datos por país/empresa

### Bad
- **Schema explosion:** 1000+ schemas = metadata overhead en PostgreSQL (pg_class, pg_attribute)
- **Connection pooling:** PgBouncer en modo transaction pooling no soporta `SET search_path` por query (solución: session pooling o SET LOCAL en middleware)
- **DDL changes:** Migraciones deben ejecutarse por cada schema (mitigado: golang-migrate en loop, paralelizable)
- **Cross-tenant queries:** Reportes agregados requieren `UNION ALL` o Foreign Data Wrappers (mitigado: read replicas + materialized views en schema `analytics`)

### Follow-ups
- [ ] Implementar **tenant registry** (cache en Redis + DB) para validación rápida `X-Tenant-ID`
- [ ] Configurar **PgBouncer session pooling** (no transaction) para soportar `SET LOCAL search_path`
- [ ] Automatizar **schema provisioning** en onboarding tenant (pipeline CI/CD)
- [ ] Implementar **parallel migration runner** para aplicar DDL a 1000+ schemas en < 10 min
- [ ] Crear **analytics schema** con materialized views para reportes cross-tenant (refreshed hourly)

## Related
- [ADR-0001](0001-modular-monolith.md): Modular Monolith
- [Security - Data Classification](../security/data-classification.md)
- [Security - Auth](../security/auth.md)
- [Architecture - Deployment](../architecture/deployment.md)