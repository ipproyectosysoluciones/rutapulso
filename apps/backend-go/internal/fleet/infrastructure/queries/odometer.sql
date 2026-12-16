-- Odometer Reading Queries for sqlc

-- name: CreateOdometerReading :one
INSERT INTO odometer_readings (
    id, tenant_id, vehicle_id, value, source, recorded_at
) VALUES (
    $1, $2, $3, $4, $5, $6
) RETURNING *;

-- name: GetLatestOdometerByVehicleID :one
SELECT * FROM odometer_readings
WHERE vehicle_id = $1 AND odometer_readings.tenant_id = $2::uuid
ORDER BY recorded_at DESC
LIMIT 1;

-- name: GetOdometerHistoryByVehicleID :many
SELECT * FROM odometer_readings
WHERE vehicle_id = $1 AND odometer_readings.tenant_id = $2::uuid
ORDER BY recorded_at DESC
LIMIT $3 OFFSET $4;

-- name: GetOdometerReadingsInRange :many
SELECT * FROM odometer_readings
WHERE vehicle_id = $1
    AND odometer_readings.tenant_id = $2::uuid
    AND recorded_at >= $3
    AND recorded_at <= $4
ORDER BY recorded_at ASC;

-- name: GetOdometerStats :one
SELECT
    COUNT(*) as total_readings,
    MIN(value) as min_odometer,
    MAX(value) as max_odometer,
    AVG(value)::bigint as avg_odometer,
    MAX(recorded_at) as last_reading_at
FROM odometer_readings
WHERE vehicle_id = $1 AND odometer_readings.tenant_id = $2::uuid;