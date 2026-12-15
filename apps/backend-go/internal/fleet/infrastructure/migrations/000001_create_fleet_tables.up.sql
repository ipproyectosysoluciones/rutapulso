-- Fleet Domain Tables Migration
-- Version: 000001
-- Description: Create fleet domain tables (vehicles, drivers, fleets, documents, assignments, odometer_readings)

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";

-- =============================================================================
-- FLEETS TABLE
-- =============================================================================
CREATE TABLE fleets (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL,
    parent_id       UUID,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    code            VARCHAR(50) NOT NULL,
    country         CHAR(2) NOT NULL CHECK (country IN ('CO', 'CL', 'MX', 'AR')),
    timezone        VARCHAR(50) NOT NULL,
    currency        CHAR(3) NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    
    CONSTRAINT fleets_tenant_code_unique UNIQUE (tenant_id, code)
);

CREATE INDEX idx_fleets_tenant_id ON fleets (tenant_id);
CREATE INDEX idx_fleets_parent_id ON fleets (parent_id);
CREATE INDEX idx_fleets_is_active ON fleets (is_active);

-- =============================================================================
-- VEHICLES TABLE
-- =============================================================================
CREATE TABLE vehicles (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    fleet_id            UUID,
    vin                 VARCHAR(17) NOT NULL,
    license_plate       VARCHAR(20) NOT NULL,
    license_plate_country CHAR(2) NOT NULL,
    vehicle_type        VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('HEAVY', 'LIGHT', 'NPR', 'STAKE')),
    brand               VARCHAR(100) NOT NULL,
    model               VARCHAR(100) NOT NULL,
    year                INTEGER NOT NULL CHECK (year >= 1980),
    engine              VARCHAR(100),
    transmission        VARCHAR(50),
    tare_weight         BIGINT,
    payload_capacity    BIGINT,
    axle_config         VARCHAR(50),
    status              VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('ACTIVE', 'IN_MAINTENANCE', 'AVAILABLE', 'SOLD', 'RETIRED', 'RESERVE')),
    odometer            BIGINT NOT NULL DEFAULT 0,
    engine_hours        BIGINT,
    fuel_type           VARCHAR(20) NOT NULL DEFAULT 'diesel' CHECK (fuel_type IN ('diesel', 'gasoline', 'electric', 'hybrid', 'cng', 'lng')),
    color               VARCHAR(50),
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    
    CONSTRAINT vehicles_tenant_vin_unique UNIQUE (tenant_id, vin),
    CONSTRAINT vehicles_tenant_plate_unique UNIQUE (tenant_id, license_plate),
    CONSTRAINT vehicles_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT vehicles_fleet_id_fkey FOREIGN KEY (fleet_id) REFERENCES fleets(id) ON DELETE SET NULL
);

CREATE INDEX idx_vehicles_tenant_id ON vehicles (tenant_id);
CREATE INDEX idx_vehicles_fleet_id ON vehicles (fleet_id);
CREATE INDEX idx_vehicles_status ON vehicles (status);
CREATE INDEX idx_vehicles_vin ON vehicles (vin);
CREATE INDEX idx_vehicles_license_plate ON vehicles (license_plate);
CREATE INDEX idx_vehicles_vehicle_type ON vehicles (vehicle_type);
CREATE INDEX idx_vehicles_deleted_at ON vehicles (deleted_at) WHERE deleted_at IS NOT NULL;

-- =============================================================================
-- DRIVERS TABLE
-- =============================================================================
CREATE TABLE drivers (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    first_name          VARCHAR(100) NOT NULL,
    last_name           VARCHAR(100) NOT NULL,
    email               CITEXT,
    phone               VARCHAR(20),
    license_number      VARCHAR(50) NOT NULL,
    license_type        VARCHAR(10) NOT NULL CHECK (license_type IN ('A1', 'A2', 'A', 'B1', 'B', 'C1', 'C', 'D1', 'D', 'E')),
    license_issue_date  DATE NOT NULL,
    license_expiry_date DATE NOT NULL,
    license_country     CHAR(2) NOT NULL,
    license_restrictions TEXT,
    status              VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    hire_date           DATE NOT NULL,
    termination_date    DATE,
    emergency_contact   VARCHAR(200),
    emergency_phone     VARCHAR(20),
    address             TEXT,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    
    CONSTRAINT drivers_tenant_license_unique UNIQUE (tenant_id, license_number)
);

CREATE INDEX idx_drivers_tenant_id ON drivers (tenant_id);
CREATE INDEX idx_drivers_status ON drivers (status);
CREATE INDEX idx_drivers_license_expiry ON drivers (license_expiry_date);
CREATE INDEX idx_drivers_deleted_at ON drivers (deleted_at) WHERE deleted_at IS NOT NULL;

-- =============================================================================
-- VEHICLE DOCUMENTS TABLE
-- =============================================================================
CREATE TYPE document_type AS ENUM ('SOAT', 'TECNOMECANICA', 'INSURANCE', 'REGISTRATION', 'PERMIT', 'INSPECTION', 'OTHER');

CREATE TABLE vehicle_documents (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    vehicle_id          UUID NOT NULL,
    type                document_type NOT NULL,
    number              VARCHAR(100) NOT NULL,
    issue_date          DATE NOT NULL,
    expiry_date         DATE NOT NULL,
    issuing_entity      VARCHAR(200),
    file_url            VARCHAR(500),
    status              VARCHAR(20) NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'expiring', 'expired', 'cancelled')),
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    
    CONSTRAINT vehicle_documents_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT vehicle_documents_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE INDEX idx_vehicle_documents_tenant_id ON vehicle_documents (tenant_id);
CREATE INDEX idx_vehicle_documents_vehicle_id ON vehicle_documents (vehicle_id);
CREATE INDEX idx_vehicle_documents_type ON vehicle_documents (type);
CREATE INDEX idx_vehicle_documents_expiry_date ON vehicle_documents (expiry_date);
CREATE INDEX idx_vehicle_documents_status ON vehicle_documents (status);
CREATE INDEX idx_vehicle_documents_deleted_at ON vehicle_documents (deleted_at) WHERE deleted_at IS NOT NULL;

-- =============================================================================
-- VEHICLE ASSIGNMENTS TABLE
-- =============================================================================
CREATE TYPE assignment_status AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

CREATE TABLE vehicle_assignments (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    vehicle_id          UUID NOT NULL,
    driver_id           UUID NOT NULL,
    fleet_id            UUID,
    start_date          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_date            TIMESTAMPTZ,
    start_odometer      BIGINT NOT NULL,
    end_odometer        BIGINT,
    status              assignment_status NOT NULL DEFAULT 'ACTIVE',
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    
    CONSTRAINT vehicle_assignments_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT vehicle_assignments_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    CONSTRAINT vehicle_assignments_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
    CONSTRAINT vehicle_assignments_fleet_id_fkey FOREIGN KEY (fleet_id) REFERENCES fleets(id) ON DELETE SET NULL
);

CREATE INDEX idx_vehicle_assignments_tenant_id ON vehicle_assignments (tenant_id);
CREATE INDEX idx_vehicle_assignments_vehicle_id ON vehicle_assignments (vehicle_id);
CREATE INDEX idx_vehicle_assignments_driver_id ON vehicle_assignments (driver_id);
CREATE INDEX idx_vehicle_assignments_fleet_id ON vehicle_assignments (fleet_id);
CREATE INDEX idx_vehicle_assignments_status ON vehicle_assignments (status);
CREATE INDEX idx_vehicle_assignments_start_date ON vehicle_assignments (start_date);
CREATE INDEX idx_vehicle_assignments_deleted_at ON vehicle_assignments (deleted_at) WHERE deleted_at IS NOT NULL;

-- =============================================================================
-- ODOMETER READINGS TABLE
-- =============================================================================
CREATE TABLE odometer_readings (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    vehicle_id          UUID NOT NULL,
    value               BIGINT NOT NULL,
    source              VARCHAR(20) NOT NULL CHECK (source IN ('GPS', 'MANUAL', 'CANBUS', 'OBDII')),
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT odometer_readings_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT odometer_readings_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE INDEX idx_odometer_readings_tenant_id ON odometer_readings (tenant_id);
CREATE INDEX idx_odometer_readings_vehicle_id ON odometer_readings (vehicle_id);
CREATE INDEX idx_odometer_readings_recorded_at ON odometer_readings (recorded_at);

-- =============================================================================
-- RLS POLICIES (Row Level Security)
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE fleets ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE odometer_readings ENABLE ROW LEVEL SECURITY;

-- Policy: tenant isolation
CREATE POLICY fleets_tenant_isolation ON fleets
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

CREATE POLICY vehicles_tenant_isolation ON vehicles
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

CREATE POLICY drivers_tenant_isolation ON drivers
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

CREATE POLICY vehicle_documents_tenant_isolation ON vehicle_documents
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

CREATE POLICY vehicle_assignments_tenant_isolation ON vehicle_assignments
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

CREATE POLICY odometer_readings_tenant_isolation ON odometer_readings
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Super admin bypass (for platform operations)
CREATE POLICY fleets_super_admin_bypass ON fleets
    USING (current_setting('app.bypass_rls', true)::boolean = true);

CREATE POLICY vehicles_super_admin_bypass ON vehicles
    USING (current_setting('app.bypass_rls', true)::boolean = true);

CREATE POLICY drivers_super_admin_bypass ON drivers
    USING (current_setting('app.bypass_rls', true)::boolean = true);

CREATE POLICY vehicle_documents_super_admin_bypass ON vehicle_documents
    USING (current_setting('app.bypass_rls', true)::boolean = true);

CREATE POLICY vehicle_assignments_super_admin_bypass ON vehicle_assignments
    USING (current_setting('app.bypass_rls', true)::boolean = true);

CREATE POLICY odometer_readings_super_admin_bypass ON odometer_readings
    USING (current_setting('app.bypass_rls', true)::boolean = true);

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

CREATE TRIGGER update_fleets_updated_at BEFORE UPDATE ON fleets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_drivers_updated_at BEFORE UPDATE ON drivers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicle_documents_updated_at BEFORE UPDATE ON vehicle_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicle_assignments_updated_at BEFORE UPDATE ON vehicle_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();