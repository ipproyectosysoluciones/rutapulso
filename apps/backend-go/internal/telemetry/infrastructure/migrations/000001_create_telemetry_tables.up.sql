-- Telemetry Module Tables
-- Migration: 000001_create_telemetry_tables.up.sql

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- for geospatial queries

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE device_type AS ENUM (
    'OBDII', 'J1939', 'TPMS', 'GPS', 'CAMERA', 
    'FUEL_SENSOR', 'TEMPERATURE', 'DOOR', 'CUSTOM'
);

CREATE TYPE device_status AS ENUM (
    'ONLINE', 'OFFLINE', 'PROVISIONING', 'ERROR', 'MAINTENANCE', 'DECOMMISSIONED'
);

CREATE TYPE reading_type AS ENUM (
    'LOCATION', 'SPEED', 'HEADING', 'ALTITUDE',
    'ENGINE_RPM', 'ENGINE_TEMP', 'FUEL_LEVEL', 'FUEL_CONSUMPTION',
    'ODOMETER', 'ENGINE_HOURS', 'DTC', 'VOLTAGE', 'CURRENT',
    'TEMPERATURE', 'PRESSURE', 'HUMIDITY', 'DOOR_STATUS',
    'IGNITION', 'IDLE_TIME', 'HARSH_EVENT', 'CUSTOM'
);

CREATE TYPE geofence_type AS ENUM ('CIRCLE', 'POLYGON', 'CORRIDOR');
CREATE TYPE geofence_event AS ENUM ('ENTER', 'EXIT', 'DWELL', 'SPEEDING');
CREATE TYPE harsh_event_type AS ENUM ('HARD_BRAKING', 'HARD_ACCELERATION', 'HARD_CORNERING', 'SPEEDING', 'IMPACT', 'ROLLOVER');
CREATE TYPE trip_status AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE alert_severity AS ENUM ('INFO', 'WARNING', 'CRITICAL');
CREATE TYPE alert_status AS ENUM ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED');

-- =============================================================================
-- DEVICES
-- =============================================================================

CREATE TABLE devices (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    fleet_id            UUID,
    vehicle_id          UUID,
    device_id           VARCHAR(20) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    type                device_type NOT NULL,
    protocol            VARCHAR(50) NOT NULL,
    status              device_status NOT NULL DEFAULT 'PROVISIONING',
    imei                VARCHAR(20),
    iccid               VARCHAR(20),
    firmware_version    VARCHAR(50),
    hardware_version    VARCHAR(50),
    config              JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_seen_at        TIMESTAMPTZ,
    last_location_lat   DOUBLE PRECISION,
    last_location_lng   DOUBLE PRECISION,
    last_reading_at     TIMESTAMPTZ,
    total_readings      BIGINT NOT NULL DEFAULT 0,
    error_count         BIGINT NOT NULL DEFAULT 0,
    last_error          TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_devices_tenant ON devices(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_fleet ON devices(tenant_id, fleet_id) WHERE deleted_at IS NULL AND fleet_id IS NOT NULL;
CREATE INDEX idx_devices_vehicle ON devices(tenant_id, vehicle_id) WHERE deleted_at IS NULL AND vehicle_id IS NOT NULL;
CREATE INDEX idx_devices_status ON devices(tenant_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_type ON devices(tenant_id, type) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_devices_tenant_device_id ON devices(tenant_id, device_id) WHERE deleted_at IS NULL;

-- =============================================================================
-- GEOFENCES
-- =============================================================================

CREATE TABLE geofences (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    fleet_id            UUID,
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    type                geofence_type NOT NULL,
    -- Circle
    center_lat          DOUBLE PRECISION,
    center_lng          DOUBLE PRECISION,
    radius              DOUBLE PRECISION,
    -- Polygon
    vertices            JSONB, -- array of {lat, lng}
    -- Corridor
    route_id            UUID,
    buffer              DOUBLE PRECISION,
    -- Common
    speed_limit         DOUBLE PRECISION,
    is_active           BOOLEAN NOT NULL DEFAULT true,
    event_types         geofence_event[] NOT NULL DEFAULT ARRAY['ENTER', 'EXIT'],
    dwell_time          INTEGER,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_geofences_tenant ON geofences(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_geofences_fleet ON geofences(tenant_id, fleet_id) WHERE deleted_at IS NULL AND fleet_id IS NOT NULL;
CREATE INDEX idx_geofences_active ON geofences(tenant_id, is_active) WHERE deleted_at IS NULL AND is_active = true;
CREATE INDEX idx_geofences_type ON geofences(type) WHERE deleted_at IS NULL;

-- PostGIS spatial indexes for geofences (enable when PostGIS is available)
-- CREATE INDEX idx_geofences_circle ON geofences USING GIST (
--     ST_MakePoint(center_lng, center_lat)::geography
-- ) WHERE type = 'CIRCLE' AND deleted_at IS NULL;

-- =============================================================================
-- ROUTES
-- =============================================================================

CREATE TABLE routes (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    fleet_id            UUID,
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    waypoints           JSONB NOT NULL, -- array of {lat, lng, altitude?, speed?, heading?}
    total_distance      DOUBLE PRECISION NOT NULL DEFAULT 0, -- meters
    estimated_duration  INTEGER NOT NULL DEFAULT 0, -- seconds
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_routes_tenant ON routes(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_routes_fleet ON routes(tenant_id, fleet_id) WHERE deleted_at IS NULL AND fleet_id IS NOT NULL;
CREATE INDEX idx_routes_active ON routes(tenant_id, is_active) WHERE deleted_at IS NULL;

-- =============================================================================
-- TRIPS
-- =============================================================================

CREATE TABLE trips (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    vehicle_id          UUID NOT NULL,
    driver_id           UUID,
    route_id            UUID,
    name                VARCHAR(255) NOT NULL,
    status              trip_status NOT NULL DEFAULT 'PLANNED',
    start_lat           DOUBLE PRECISION NOT NULL,
    start_lng           DOUBLE PRECISION NOT NULL,
    end_lat             DOUBLE PRECISION,
    end_lng             DOUBLE PRECISION,
    start_time          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_time            TIMESTAMPTZ,
    distance            DOUBLE PRECISION NOT NULL DEFAULT 0, -- meters
    duration            BIGINT NOT NULL DEFAULT 0, -- seconds
    avg_speed           DOUBLE PRECISION NOT NULL DEFAULT 0, -- km/h
    max_speed           DOUBLE PRECISION NOT NULL DEFAULT 0, -- km/h
    fuel_consumed       DOUBLE PRECISION NOT NULL DEFAULT 0, -- liters
    idle_time           BIGINT NOT NULL DEFAULT 0, -- seconds
    harsh_events_count  INTEGER NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_trips_tenant ON trips(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_trips_vehicle ON trips(tenant_id, vehicle_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_trips_driver ON trips(tenant_id, driver_id) WHERE deleted_at IS NULL AND driver_id IS NOT NULL;
CREATE INDEX idx_trips_route ON trips(tenant_id, route_id) WHERE deleted_at IS NULL AND route_id IS NOT NULL;
CREATE INDEX idx_trips_status ON trips(tenant_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_trips_start_time ON trips(tenant_id, start_time) WHERE deleted_at IS NULL;

-- =============================================================================
-- TELEMETRY READINGS
-- =============================================================================

CREATE TABLE telemetry_readings (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    device_id           UUID NOT NULL,
    vehicle_id          UUID,
    reading_type        reading_type NOT NULL,
    value               DOUBLE PRECISION,
    string_value        TEXT,
    location_lat        DOUBLE PRECISION,
    location_lng        DOUBLE PRECISION,
    location_alt        DOUBLE PRECISION,
    location_acc        DOUBLE PRECISION,
    location_speed      DOUBLE PRECISION,
    location_heading    DOUBLE PRECISION,
    timestamp           TIMESTAMPTZ NOT NULL,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partition by month for performance
-- CREATE TABLE telemetry_readings_y2025m01 PARTITION OF telemetry_readings
--     FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE INDEX idx_telemetry_tenant ON telemetry_readings(tenant_id);
CREATE INDEX idx_telemetry_device ON telemetry_readings(tenant_id, device_id, timestamp DESC);
CREATE INDEX idx_telemetry_vehicle ON telemetry_readings(tenant_id, vehicle_id, timestamp DESC) WHERE vehicle_id IS NOT NULL;
CREATE INDEX idx_telemetry_type ON telemetry_readings(tenant_id, reading_type, timestamp DESC);
CREATE INDEX idx_telemetry_timestamp ON telemetry_readings(timestamp DESC);
CREATE INDEX idx_telemetry_location ON telemetry_readings(tenant_id, location_lat, location_lng) 
    WHERE reading_type = 'LOCATION' AND location_lat IS NOT NULL;

-- =============================================================================
-- ALERTS
-- =============================================================================

CREATE TABLE alerts (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL,
    vehicle_id          UUID,
    device_id           UUID,
    geofence_id         UUID,
    route_id            UUID,
    type                VARCHAR(100) NOT NULL,
    sub_type            VARCHAR(100) NOT NULL,
    severity            alert_severity NOT NULL,
    status              alert_status NOT NULL DEFAULT 'ACTIVE',
    title               VARCHAR(255) NOT NULL,
    message             TEXT NOT NULL,
    location_lat        DOUBLE PRECISION,
    location_lng        DOUBLE PRECISION,
    triggered_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at     TIMESTAMPTZ,
    acknowledged_by     UUID,
    resolved_at         TIMESTAMPTZ,
    resolved_by         UUID,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_tenant ON alerts(tenant_id);
CREATE INDEX idx_alerts_vehicle ON alerts(tenant_id, vehicle_id) WHERE vehicle_id IS NOT NULL;
CREATE INDEX idx_alerts_device ON alerts(tenant_id, device_id) WHERE device_id IS NOT NULL;
CREATE INDEX idx_alerts_geofence ON alerts(tenant_id, geofence_id) WHERE geofence_id IS NOT NULL;
CREATE INDEX idx_alerts_status ON alerts(tenant_id, status) WHERE status IN ('ACTIVE', 'ACKNOWLEDGED');
CREATE INDEX idx_alerts_severity ON alerts(tenant_id, severity);
CREATE INDEX idx_alerts_type ON alerts(tenant_id, type, sub_type);
CREATE INDEX idx_alerts_triggered ON alerts(triggered_at DESC);

-- =============================================================================
-- DRIVING SCORES
-- =============================================================================

CREATE TABLE driving_scores (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id               UUID NOT NULL,
    vehicle_id              UUID NOT NULL,
    driver_id               UUID,
    period_start            TIMESTAMPTZ NOT NULL,
    period_end              TIMESTAMPTZ NOT NULL,
    overall_score           DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    speed_score             DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    braking_score           DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    acceleration_score      DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    cornering_score         DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    idle_score              DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    total_distance          DOUBLE PRECISION NOT NULL DEFAULT 0, -- km
    total_trips             INTEGER NOT NULL DEFAULT 0,
    total_duration          BIGINT NOT NULL DEFAULT 0, -- seconds
    harsh_braking_count     INTEGER NOT NULL DEFAULT 0,
    harsh_accel_count       INTEGER NOT NULL DEFAULT 0,
    harsh_corner_count      INTEGER NOT NULL DEFAULT 0,
    speeding_count          INTEGER NOT NULL DEFAULT 0,
    idle_time               BIGINT NOT NULL DEFAULT 0, -- seconds
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_driving_scores_tenant ON driving_scores(tenant_id);
CREATE INDEX idx_driving_scores_vehicle ON driving_scores(tenant_id, vehicle_id, period_start);
CREATE INDEX idx_driving_scores_driver ON driving_scores(tenant_id, driver_id, period_start) WHERE driver_id IS NOT NULL;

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

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_geofences_updated_at BEFORE UPDATE ON geofences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_routes_updated_at BEFORE UPDATE ON routes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trips_updated_at BEFORE UPDATE ON trips
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- RLS POLICIES (Multi-tenant)
-- =============================================================================

ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE geofences ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE telemetry_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE driving_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_devices ON devices
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_geofences ON geofences
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_routes ON routes
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_trips ON trips
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_telemetry_readings ON telemetry_readings
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_alerts ON alerts
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY tenant_isolation_driving_scores ON driving_scores
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);