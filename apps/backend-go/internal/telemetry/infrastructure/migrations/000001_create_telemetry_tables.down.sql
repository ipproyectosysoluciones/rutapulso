-- Telemetry Module Tables - Rollback
-- Migration: 000001_create_telemetry_tables.down.sql

DROP TRIGGER IF EXISTS update_driving_scores_updated_at ON driving_scores;
DROP TRIGGER IF EXISTS update_alerts_updated_at ON alerts;
DROP TRIGGER IF EXISTS update_trips_updated_at ON trips;
DROP TRIGGER IF EXISTS update_routes_updated_at ON routes;
DROP TRIGGER IF EXISTS update_geofences_updated_at ON geofences;
DROP TRIGGER IF EXISTS update_devices_updated_at ON devices;

DROP FUNCTION IF EXISTS update_updated_at_column();

DROP TABLE IF EXISTS driving_scores;
DROP TABLE IF EXISTS alerts;
DROP TABLE IF EXISTS telemetry_readings;
DROP TABLE IF EXISTS trips;
DROP TABLE IF EXISTS routes;
DROP TABLE IF EXISTS geofences;
DROP TABLE IF EXISTS devices;

DROP TYPE IF EXISTS device_type;
DROP TYPE IF EXISTS device_status;
DROP TYPE IF EXISTS reading_type;
DROP TYPE IF EXISTS geofence_type;
DROP TYPE IF EXISTS geofence_event;
DROP TYPE IF EXISTS harsh_event_type;
DROP TYPE IF EXISTS trip_status;
DROP TYPE IF EXISTS alert_severity;
DROP TYPE IF EXISTS alert_status;