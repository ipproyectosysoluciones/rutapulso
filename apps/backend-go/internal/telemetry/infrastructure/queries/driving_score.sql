-- name: CreateDrivingScore :one
INSERT INTO driving_scores (
    tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips,
    total_duration, harsh_braking_count, harsh_accel_count,
    harsh_corner_count, speeding_count, idle_time
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
) RETURNING id;

-- name: GetDrivingScoreByID :one
SELECT id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at
FROM driving_scores
WHERE id = $1 AND tenant_id = $2::uuid;

-- name: GetDrivingScoresByVehicleID :many
SELECT id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at
FROM driving_scores
WHERE vehicle_id = $1 AND tenant_id = $2::uuid
ORDER BY period_start DESC
LIMIT $3 OFFSET $4;

-- name: GetDrivingScoresByDriverID :many
SELECT id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at
FROM driving_scores
WHERE driver_id = $1 AND tenant_id = $2::uuid
ORDER BY period_start DESC
LIMIT $3 OFFSET $4;

-- name: GetDrivingScoresInRange :many
SELECT id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at
FROM driving_scores
WHERE vehicle_id = $1
    AND tenant_id = $2::uuid
    AND period_start >= $3
    AND period_end <= $4
ORDER BY period_start DESC;

-- name: ListDrivingScores :many
SELECT id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at
FROM driving_scores
WHERE tenant_id = $1::uuid
    AND ($2::uuid IS NULL OR vehicle_id = $2)
    AND ($3::uuid IS NULL OR driver_id = $3)
    AND ($4::timestamptz IS NULL OR period_start >= $4)
    AND ($5::timestamptz IS NULL OR period_end <= $5)
ORDER BY period_start DESC
LIMIT $6 OFFSET $7;

-- name: CountDrivingScores :one
SELECT COUNT(*)
FROM driving_scores
WHERE tenant_id = $1::uuid
    AND ($2::uuid IS NULL OR vehicle_id = $2)
    AND ($3::uuid IS NULL OR driver_id = $3)
    AND ($4::timestamptz IS NULL OR period_start >= $4)
    AND ($5::timestamptz IS NULL OR period_end <= $5);

-- name: UpdateDrivingScore :one
UPDATE driving_scores SET
    driver_id = COALESCE($3, driver_id),
    period_start = COALESCE($4, period_start),
    period_end = COALESCE($5, period_end),
    overall_score = COALESCE($6, overall_score),
    speed_score = COALESCE($7, speed_score),
    braking_score = COALESCE($8, braking_score),
    acceleration_score = COALESCE($9, acceleration_score),
    cornering_score = COALESCE($10, cornering_score),
    idle_score = COALESCE($11, idle_score),
    total_distance = COALESCE($12, total_distance),
    total_trips = COALESCE($13, total_trips),
    total_duration = COALESCE($14, total_duration),
    harsh_braking_count = COALESCE($15, harsh_braking_count),
    harsh_accel_count = COALESCE($16, harsh_accel_count),
    harsh_corner_count = COALESCE($17, harsh_corner_count),
    speeding_count = COALESCE($18, speeding_count),
    idle_time = COALESCE($19, idle_time),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid
RETURNING id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at;

-- name: GetLatestDrivingScoreByVehicleID :one
SELECT id, tenant_id, vehicle_id, driver_id, period_start, period_end,
    overall_score, speed_score, braking_score, acceleration_score,
    cornering_score, idle_score, total_distance, total_trips, total_duration,
    harsh_braking_count, harsh_accel_count, harsh_corner_count, speeding_count, idle_time,
    created_at, updated_at
FROM driving_scores
WHERE vehicle_id = $1 AND tenant_id = $2::uuid
ORDER BY period_start DESC
LIMIT 1;