-- name: CreateTelemetryReading :one
INSERT INTO telemetry_readings (
    id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
) RETURNING id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at;

-- name: CreateTelemetryReadingsBatch :copyfrom
INSERT INTO telemetry_readings (
    id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
);

-- name: GetTelemetryReadingByID :one
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE id = $1 AND tenant_id = $2::uuid;

-- name: GetTelemetryReadingsByDeviceID :many
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE device_id = $1 AND tenant_id = $2::uuid
ORDER BY timestamp DESC
LIMIT $3 OFFSET $4;


-- name: GetTelemetryReadingsByVehicleID :many
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE vehicle_id = $1 AND tenant_id = $2::uuid
ORDER BY timestamp DESC
LIMIT $3 OFFSET $4;

-- name: GetTelemetryReadingsByType :many
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE device_id = $1 AND tenant_id = $2::uuid AND reading_type = $3
ORDER BY timestamp DESC
LIMIT $4 OFFSET $5;

-- name: GetTelemetryReadingsInRange :many
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE device_id = $1
    AND tenant_id = $2::uuid
    AND timestamp >= $3
    AND timestamp <= $4
    AND ($5::reading_type[] IS NULL OR reading_type = ANY($5))
ORDER BY timestamp ASC;

-- name: GetLatestTelemetryByDeviceID :one
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE device_id = $1 AND tenant_id = $2::uuid
ORDER BY timestamp DESC
LIMIT 1;

-- name: GetLatestTelemetryByVehicleID :one
SELECT id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
    location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
    timestamp, metadata, created_at
FROM telemetry_readings
WHERE vehicle_id = $1 AND tenant_id = $2::uuid
ORDER BY timestamp DESC
LIMIT 1;

-- name: GetLatestLocationByDeviceID :one
SELECT location_lat, location_lng, location_alt, location_acc, location_speed, location_heading, timestamp
FROM telemetry_readings
WHERE device_id = $1 AND tenant_id = $2::uuid
    AND reading_type = 'LOCATION'
    AND location_lat IS NOT NULL
ORDER BY timestamp DESC
LIMIT 1;

-- name: GetLatestLocationByVehicleID :one
SELECT location_lat, location_lng, location_alt, location_acc, location_speed, location_heading, timestamp
FROM telemetry_readings
WHERE vehicle_id = $1 AND tenant_id = $2::uuid
    AND reading_type = 'LOCATION'
    AND location_lat IS NOT NULL
ORDER BY timestamp DESC
LIMIT 1;

-- name: GetLocationsInRange :many
SELECT location_lat, location_lng, location_alt, location_acc, location_speed, location_heading, timestamp
FROM telemetry_readings
WHERE device_id = $1
    AND tenant_id = $2::uuid
    AND reading_type = 'LOCATION'
    AND location_lat IS NOT NULL
    AND timestamp >= $3
    AND timestamp <= $4
ORDER BY timestamp ASC;


-- name: DeleteOldTelemetryReadings :exec
DELETE FROM telemetry_readings
WHERE tenant_id = $1::uuid AND timestamp < $2;