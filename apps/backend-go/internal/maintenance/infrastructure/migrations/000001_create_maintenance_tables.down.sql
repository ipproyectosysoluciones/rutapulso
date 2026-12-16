-- Maintenance Module Tables - Rollback
-- Migration: 000001_create_maintenance_tables.down.sql

DROP TRIGGER IF EXISTS update_maintenance_items_updated_at ON maintenance_items;
DROP TRIGGER IF EXISTS update_work_orders_updated_at ON work_orders;
DROP TRIGGER IF EXISTS update_maintenance_schedules_updated_at ON maintenance_schedules;
DROP TRIGGER IF EXISTS update_service_providers_updated_at ON service_providers;

DROP FUNCTION IF EXISTS update_updated_at_column();

DROP TABLE IF EXISTS maintenance_items;
DROP TABLE IF EXISTS work_orders;
DROP TABLE IF EXISTS maintenance_schedules;
DROP TABLE IF EXISTS service_providers;

DROP TYPE IF EXISTS maintenance_type;
DROP TYPE IF EXISTS maintenance_status;
DROP TYPE IF EXISTS maintenance_priority;
DROP TYPE IF EXISTS maintenance_item_status;
DROP TYPE IF EXISTS schedule_frequency;
DROP TYPE IF EXISTS provider_type;