-- name: CreateTrip :one
INSERT INTO trips (
    tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng,
    start_time, end_time, distance, duration, avg_speed, max_speed,
    fuel_consumed, idle_time, harsh_events_count
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
) RETURNING id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at;

-- name: GetTripByID :one
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetTripsByVehicleID :many
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY start_time DESC
LIMIT $3 OFFSET $4;

-- name: CountTripsByVehicleID :one
SELECT COUNT(*)
FROM trips
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetTripsByDriverID :many
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE driver_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY start_time DESC
LIMIT $3 OFFSET $4;

-- name: GetTripsByRouteID :many
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE route_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY start_time DESC
LIMIT $3 OFFSET $4;

-- name: GetActiveTripByVehicleID :one
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
    AND status = 'IN_PROGRESS'
ORDER BY start_time DESC
LIMIT 1;

-- name: ListTrips :many
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR vehicle_id = $2)
    AND ($3::uuid IS NULL OR driver_id = $3)
    AND ($4::uuid IS NULL OR route_id = $4)
    AND ($5::trip_status IS NULL OR status = $5)
    AND ($6::timestamptz IS NULL OR start_time >= $6)
    AND ($7::timestamptz IS NULL OR start_time <= $7)
ORDER BY start_time DESC
LIMIT $8 OFFSET $9;

-- name: CountTrips :one
SELECT COUNT(*)
FROM trips
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR vehicle_id = $2)
    AND ($3::uuid IS NULL OR driver_id = $3)
    AND ($4::uuid IS NULL OR route_id = $4)
    AND ($5::trip_status IS NULL OR status = $5)
    AND ($6::timestamptz IS NULL OR start_time >= $6)
    AND ($7::timestamptz IS NULL OR start_time <= $7);

-- name: GetTripsInRange :many
SELECT id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at
FROM trips
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
    AND start_time >= $3
    AND start_time <= $4
ORDER BY start_time ASC;

-- name: GetTripStats :one
SELECT
    COUNT(*) as total_trips,
    SUM(distance) / 1000.0 as total_distance_km,
    SUM(duration) as total_duration_seconds,
    SUM(fuel_consumed) as total_fuel_liters,
    AVG(avg_speed) as avg_speed_kmh,
    MAX(max_speed) as max_speed_kmh,
    SUM(idle_time) as total_idle_seconds,
    SUM(harsh_events_count) as total_harsh_events
FROM trips
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
    AND start_time >= $3
    AND start_time <= $4
    AND status = 'COMPLETED';

-- name: UpdateTrip :one
UPDATE trips SET
    driver_id = COALESCE($3, driver_id),
    route_id = COALESCE($4, route_id),
    name = COALESCE($5, name),
    status = COALESCE($6, status),
    end_lat = COALESCE($7, end_lat),
    end_lng = COALESCE($8, end_lng),
    end_time = COALESCE($9, end_time),
    distance = COALESCE($10, distance),
    duration = COALESCE($11, duration),
    avg_speed = COALESCE($12, avg_speed),
    max_speed = COALESCE($13, max_speed),
    fuel_consumed = COALESCE($14, fuel_consumed),
    idle_time = COALESCE($15, idle_time),
    harsh_events_count = COALESCE($16, harsh_events_count),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, vehicle_id, driver_id, route_id, name, status,
    start_lat, start_lng, end_lat, end_lng, start_time, end_time, distance,
    duration, avg_speed, max_speed, fuel_consumed, idle_time, harsh_events_count,
    created_at, updated_at, deleted_at;

-- name: SoftDeleteTrip :exec
UPDATE trips SET
    deleted_at = NOW(),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

