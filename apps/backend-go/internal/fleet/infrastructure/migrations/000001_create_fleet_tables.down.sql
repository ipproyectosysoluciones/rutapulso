-- Fleet Domain Tables Migration - Down
-- Version: 000001

-- Drop triggers
DROP TRIGGER IF EXISTS update_vehicle_assignments_updated_at ON vehicle_assignments;
DROP TRIGGER IF EXISTS update_vehicle_documents_updated_at ON vehicle_documents;
DROP TRIGGER IF EXISTS update_drivers_updated_at ON drivers;
DROP TRIGGER IF EXISTS update_vehicles_updated_at ON vehicles;
DROP TRIGGER IF EXISTS update_fleets_updated_at ON fleets;

DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop RLS policies
DROP POLICY IF EXISTS odometer_readings_super_admin_bypass ON odometer_readings;
DROP POLICY IF EXISTS vehicle_assignments_super_admin_bypass ON vehicle_assignments;
DROP POLICY IF EXISTS vehicle_documents_super_admin_bypass ON vehicle_documents;
DROP POLICY IF EXISTS drivers_super_admin_bypass ON drivers;
DROP POLICY IF EXISTS vehicles_super_admin_bypass ON vehicles;
DROP POLICY IF EXISTS fleets_super_admin_bypass ON fleets;

DROP POLICY IF EXISTS odometer_readings_tenant_isolation ON odometer_readings;
DROP POLICY IF EXISTS vehicle_assignments_tenant_isolation ON vehicle_assignments;
DROP POLICY IF EXISTS vehicle_documents_tenant_isolation ON vehicle_documents;
DROP POLICY IF EXISTS drivers_tenant_isolation ON drivers;
DROP POLICY IF EXISTS vehicles_tenant_isolation ON vehicles;
DROP POLICY IF EXISTS fleets_tenant_isolation ON fleets;

-- Disable RLS
ALTER TABLE odometer_readings DISABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE fleets DISABLE ROW LEVEL SECURITY;

-- Drop tables (in reverse order of dependencies)
DROP TABLE IF EXISTS odometer_readings;
DROP TABLE IF EXISTS vehicle_assignments;
DROP TABLE IF EXISTS vehicle_documents;
DROP TABLE IF EXISTS drivers;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS fleets;

-- Drop types
DROP TYPE IF EXISTS assignment_status;
DROP TYPE IF EXISTS document_type;

-- Note: tenants table is managed by auth domain, not dropped here