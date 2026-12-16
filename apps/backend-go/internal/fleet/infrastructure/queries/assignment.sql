-- Vehicle Assignment Queries for sqlc

-- name: CreateVehicleAssignment :one
INSERT INTO vehicle_assignments (
    id, tenant_id, vehicle_id, driver_id, fleet_id,
    start_date, start_odometer, status, notes,
    created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5,
    $6, $7, $8, $9,
    NOW(), NOW()
) RETURNING *;

-- name: GetVehicleAssignmentByID :one
SELECT * FROM vehicle_assignments
WHERE id = $1 AND vehicle_assignments.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetCurrentAssignmentByVehicleID :one
SELECT * FROM vehicle_assignments
WHERE vehicle_id = $1 AND vehicle_assignments.tenant_id = $2::uuid AND deleted_at IS NULL
    AND status = 'ACTIVE'
ORDER BY created_at DESC
LIMIT 1;

-- name: GetCurrentAssignmentByDriverID :one
SELECT * FROM vehicle_assignments
WHERE driver_id = $1 AND vehicle_assignments.tenant_id = $2::uuid AND deleted_at IS NULL
    AND status = 'ACTIVE'
ORDER BY created_at DESC
LIMIT 1;

-- name: EndVehicleAssignment :one
UPDATE vehicle_assignments SET
    end_date = NOW(),
    end_odometer = $3,
    status = 'COMPLETED',
    notes = COALESCE($4, notes),
    updated_at = NOW()
WHERE id = $1 AND vehicle_assignments.tenant_id = $2::uuid
    AND status = 'ACTIVE' AND deleted_at IS NULL
RETURNING *;

-- name: CancelVehicleAssignment :one
UPDATE vehicle_assignments SET
    end_date = NOW(),
    status = 'CANCELLED',
    notes = COALESCE($3, notes),
    updated_at = NOW()
WHERE id = $1 AND vehicle_assignments.tenant_id = $2::uuid
    AND status = 'ACTIVE' AND deleted_at IS NULL
RETURNING *;

-- name: GetAssignmentHistoryByVehicleID :many
SELECT * FROM vehicle_assignments
WHERE vehicle_id = $1 AND vehicle_assignments.tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY start_date DESC
LIMIT $3 OFFSET $4;

-- name: GetAssignmentHistoryByDriverID :many
SELECT * FROM vehicle_assignments
WHERE driver_id = $1 AND vehicle_assignments.tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY start_date DESC
LIMIT $3 OFFSET $4;

-- name: GetActiveAssignments :many
SELECT a.*, v.license_plate, v.vin, v.brand, v.model, d.first_name, d.last_name
FROM vehicle_assignments a
JOIN vehicles v ON a.vehicle_id = v.id
JOIN drivers d ON a.driver_id = d.id
WHERE a.tenant_id = $1::uuid
    AND a.status = 'ACTIVE' AND a.deleted_at IS NULL
    AND v.deleted_at IS NULL
    AND d.deleted_at IS NULL
    AND ($2::uuid IS NULL OR a.vehicle_id = $2)
    AND ($3::uuid IS NULL OR a.driver_id = $3)
    AND ($4::uuid IS NULL OR a.fleet_id = $4)
ORDER BY a.start_date DESC
LIMIT $5 OFFSET $6;

-- name: GetAssignmentStats :one
SELECT
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE status = 'ACTIVE') as active_assignments,
    COUNT(*) FILTER (WHERE status = 'COMPLETED') as completed_assignments,
    COUNT(*) FILTER (WHERE status = 'CANCELLED') as cancelled_assignments,
    AVG(end_odometer - start_odometer)::bigint as avg_distance
FROM vehicle_assignments
WHERE vehicle_assignments.tenant_id = $1::uuid AND deleted_at IS NULL;