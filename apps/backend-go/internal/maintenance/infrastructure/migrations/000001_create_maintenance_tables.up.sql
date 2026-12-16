-- Maintenance Module Tables
-- Migration: 000001_create_maintenance_tables.up.sql

-- Enable UUID extension if not exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- MAINTENANCE TYPES & ENUMS
-- =============================================================================

CREATE TYPE maintenance_type AS ENUM (
    'PREVENTIVE',
    'CORRECTIVE',
    'PREDICTIVE',
    'INSPECTION',
    'WARRANTY',
    'RECALL'
);

CREATE TYPE maintenance_status AS ENUM (
    'SCHEDULED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
    'ON_HOLD',
    'PENDING_PARTS',
    'PENDING_AUTH'
);

CREATE TYPE maintenance_priority AS ENUM (
    'LOW',
    'NORMAL',
    'HIGH',
    'CRITICAL'
);

CREATE TYPE maintenance_item_status AS ENUM (
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'SKIPPED',
    'FAILED'
);

CREATE TYPE schedule_frequency AS ENUM (
    'KILOMETERS',
    'HOURS',
    'DAYS',
    'MONTHS'
);

CREATE TYPE provider_type AS ENUM (
    'internal',
    'external',
    'dealer'
);

-- =============================================================================
-- SERVICE PROVIDERS
-- =============================================================================

CREATE TABLE service_providers (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    name                VARCHAR(255) NOT NULL,
    code                VARCHAR(20) NOT NULL,
    type                provider_type NOT NULL DEFAULT 'external',
    contact_name        VARCHAR(255),
    email               VARCHAR(255),
    phone               VARCHAR(50),
    address             TEXT,
    tax_id              VARCHAR(50),
    is_active           BOOLEAN NOT NULL DEFAULT true,
    rating              DECIMAL(3,2) DEFAULT 0.00,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_service_providers_tenant ON service_providers(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_service_providers_code ON service_providers(tenant_id, code) WHERE deleted_at IS NULL;
CREATE INDEX idx_service_providers_type ON service_providers(tenant_id, type) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_service_providers_tenant_code ON service_providers(tenant_id, code) WHERE deleted_at IS NULL;

-- =============================================================================
-- MAINTENANCE SCHEDULES
-- =============================================================================

CREATE TABLE maintenance_schedules (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    fleet_id            UUID,
    vehicle_type        VARCHAR(20),
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    frequency           schedule_frequency NOT NULL,
    interval            BIGINT NOT NULL,
    type                maintenance_type NOT NULL DEFAULT 'PREVENTIVE',
    priority            maintenance_priority NOT NULL DEFAULT 'NORMAL',
    items               JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active           BOOLEAN NOT NULL DEFAULT true,
    last_run_at         TIMESTAMPTZ,
    next_due_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_maintenance_schedules_tenant ON maintenance_schedules(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_maintenance_schedules_fleet ON maintenance_schedules(tenant_id, fleet_id) WHERE deleted_at IS NULL AND fleet_id IS NOT NULL;
CREATE INDEX idx_maintenance_schedules_active ON maintenance_schedules(tenant_id, is_active) WHERE deleted_at IS NULL;

-- =============================================================================
-- WORK ORDERS
-- =============================================================================

CREATE TABLE work_orders (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id               UUID NOT NULL,
    fleet_id                UUID,
    vehicle_id              UUID NOT NULL,
    work_order_number       VARCHAR(50) NOT NULL,
    schedule_id             UUID,
    type                    maintenance_type NOT NULL DEFAULT 'CORRECTIVE',
    status                  maintenance_status NOT NULL DEFAULT 'SCHEDULED',
    priority                maintenance_priority NOT NULL DEFAULT 'NORMAL',
    title                   VARCHAR(255) NOT NULL,
    description             TEXT,
    odometer_at_start       BIGINT NOT NULL DEFAULT 0,
    engine_hours_at_start   BIGINT NOT NULL DEFAULT 0,
    scheduled_date          TIMESTAMPTZ,
    started_at              TIMESTAMPTZ,
    completed_at            TIMESTAMPTZ,
    estimated_hours         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    actual_hours            DECIMAL(10,2),
    estimated_cost          DECIMAL(15,2),
    actual_cost             DECIMAL(15,2),
    service_provider_id     UUID,
    assigned_mechanic_id    UUID,
    authorized_by           UUID,
    authorized_at           TIMESTAMPTZ,
    invoice_number          VARCHAR(100),
    invoice_date            TIMESTAMPTZ,
    warranty_claim          BOOLEAN NOT NULL DEFAULT false,
    notes                   TEXT,
    completion_notes        TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ
);

CREATE INDEX idx_work_orders_tenant ON work_orders(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_work_orders_vehicle ON work_orders(tenant_id, vehicle_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_work_orders_fleet ON work_orders(tenant_id, fleet_id) WHERE deleted_at IS NULL AND fleet_id IS NOT NULL;
CREATE INDEX idx_work_orders_status ON work_orders(tenant_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_work_orders_type ON work_orders(tenant_id, type) WHERE deleted_at IS NULL;
CREATE INDEX idx_work_orders_priority ON work_orders(tenant_id, priority) WHERE deleted_at IS NULL;
CREATE INDEX idx_work_orders_scheduled ON work_orders(tenant_id, scheduled_date) WHERE deleted_at IS NULL AND scheduled_date IS NOT NULL;
CREATE INDEX idx_work_orders_provider ON work_orders(tenant_id, service_provider_id) WHERE deleted_at IS NULL AND service_provider_id IS NOT NULL;
CREATE INDEX idx_work_orders_mechanic ON work_orders(tenant_id, assigned_mechanic_id) WHERE deleted_at IS NULL AND assigned_mechanic_id IS NOT NULL;
CREATE INDEX idx_work_orders_schedule ON work_orders(tenant_id, schedule_id) WHERE deleted_at IS NULL AND schedule_id IS NOT NULL;
CREATE UNIQUE INDEX uq_work_orders_tenant_number ON work_orders(tenant_id, work_order_number) WHERE deleted_at IS NULL;

-- =============================================================================
-- MAINTENANCE ITEMS (Tasks within Work Order)
-- =============================================================================

CREATE TABLE maintenance_items (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    work_order_id       UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    sequence            INT NOT NULL,
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    category            VARCHAR(100),
    estimated_hours     DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    actual_hours        DECIMAL(10,2),
    status              maintenance_item_status NOT NULL DEFAULT 'PENDING',
    assigned_to         UUID,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_maintenance_items_work_order ON maintenance_items(tenant_id, work_order_id) WHERE work_order_id IS NOT NULL;
CREATE INDEX idx_maintenance_items_status ON maintenance_items(tenant_id, status) WHERE status IN ('PENDING', 'IN_PROGRESS');
CREATE INDEX idx_maintenance_items_assigned ON maintenance_items(tenant_id, assigned_to) WHERE assigned_to IS NOT NULL;

-- =============================================================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_service_providers_updated_at BEFORE UPDATE ON service_providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_maintenance_schedules_updated_at BEFORE UPDATE ON maintenance_schedules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_work_orders_updated_at BEFORE UPDATE ON work_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_maintenance_items_updated_at BEFORE UPDATE ON maintenance_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- RLS POLICIES (Multi-tenant)
-- =============================================================================

ALTER TABLE service_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_items ENABLE ROW LEVEL SECURITY;

-- Policy: tenant isolation
CREATE POLICY tenant_isolation_service_providers ON service_providers
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_maintenance_schedules ON maintenance_schedules
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_work_orders ON work_orders
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_maintenance_items ON maintenance_items
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);