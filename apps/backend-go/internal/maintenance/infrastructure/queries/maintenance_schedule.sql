-- name: CreateMaintenanceSchedule :one
INSERT INTO maintenance_schedules (
    id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
) RETURNING id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at;

-- name: GetMaintenanceScheduleByID :one
SELECT id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at
FROM maintenance_schedules
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetMaintenanceSchedulesByFleetID :many
SELECT id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at
FROM maintenance_schedules
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND fleet_id = $2::uuid
ORDER BY name ASC;

-- name: GetMaintenanceSchedulesByVehicleType :many
SELECT id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at
FROM maintenance_schedules
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND vehicle_type = $2
ORDER BY name ASC;

-- name: GetActiveMaintenanceSchedules :many
SELECT id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at
FROM maintenance_schedules
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND is_active = true
ORDER BY name ASC;

-- name: ListMaintenanceSchedules :many
SELECT id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at
FROM maintenance_schedules
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::text IS NULL OR vehicle_type = $3)
    AND ($4::boolean IS NULL OR is_active = $4)
    AND ($5::schedule_frequency IS NULL OR frequency = $5)
    AND ($6::text IS NULL OR name ILIKE '%' || $6 || '%')
ORDER BY name ASC
LIMIT $7 OFFSET $8;

-- name: CountMaintenanceSchedules :one
SELECT COUNT(*)
FROM maintenance_schedules
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::text IS NULL OR vehicle_type = $3)
    AND ($4::boolean IS NULL OR is_active = $4)
    AND ($5::schedule_frequency IS NULL OR frequency = $5)
    AND ($6::text IS NULL OR name ILIKE '%' || $6 || '%');

-- name: GetDueMaintenanceSchedules :many
SELECT id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at
FROM maintenance_schedules
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND is_active = true
    AND (
        (frequency = 'KILOMETERS' AND $2 >= interval)
        OR (frequency = 'HOURS' AND $3 >= interval)
        OR (frequency = 'DAYS' AND $4 >= interval)
        OR (frequency = 'MONTHS' AND $5 >= interval)
    )
ORDER BY priority DESC, name ASC;

-- name: UpdateMaintenanceSchedule :one
UPDATE maintenance_schedules SET
    fleet_id = COALESCE($3, fleet_id),
    vehicle_type = COALESCE($4, vehicle_type),
    name = COALESCE($5, name),
    description = COALESCE($6, description),
    frequency = COALESCE($7, frequency),
    interval = COALESCE($8, interval),
    type = COALESCE($9, type),
    priority = COALESCE($10, priority),
    items = COALESCE($11, items),
    is_active = COALESCE($12, is_active),
    last_run_at = COALESCE($13, last_run_at),
    next_due_at = COALESCE($14, next_due_at),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at;

-- name: UpdateScheduleLastRun :one
UPDATE maintenance_schedules SET
    last_run_at = $3,
    next_due_at = $4,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, fleet_id, vehicle_type, name, description, frequency, interval, type, priority, items, is_active, last_run_at, next_due_at, created_at, updated_at, deleted_at;

-- name: SoftDeleteMaintenanceSchedule :exec
UPDATE maintenance_schedules SET
    deleted_at = NOW(),
    is_active = false,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;