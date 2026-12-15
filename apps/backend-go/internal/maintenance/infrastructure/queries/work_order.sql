-- name: CreateWorkOrder :one
INSERT INTO work_orders (
    id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
    $21, $22, $23, $24, $25, $26, $27, $28, $29
) RETURNING id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at;

-- name: GetWorkOrderByID :one
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetWorkOrderByNumber :one
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE work_order_number = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetWorkOrdersByVehicleID :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;

-- name: CountWorkOrdersByVehicleID :one
SELECT COUNT(*)
FROM work_orders
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetWorkOrdersByFleetID :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE fleet_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;

-- name: GetWorkOrdersByStatus :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND status = $2
ORDER BY scheduled_date ASC NULLS LAST, created_at DESC
LIMIT $3 OFFSET $4;

-- name: GetOverdueWorkOrders :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND status = 'SCHEDULED'
    AND scheduled_date IS NOT NULL
    AND scheduled_date < NOW()
ORDER BY scheduled_date ASC
LIMIT $2 OFFSET $3;

-- name: GetWorkOrdersByScheduleID :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE schedule_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY created_at DESC;

-- name: GetWorkOrdersByProviderID :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE service_provider_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;

-- name: GetUpcomingWorkOrders :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND status IN ('SCHEDULED', 'PENDING_AUTH', 'PENDING_PARTS')
    AND scheduled_date IS NOT NULL
    AND scheduled_date <= NOW() + ($2 || ' days')::interval
ORDER BY scheduled_date ASC
LIMIT $3;

-- name: ListWorkOrders :many
SELECT id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at
FROM work_orders
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::uuid IS NULL OR vehicle_id = $3)
    AND ($4::uuid IS NULL OR schedule_id = $4)
    AND ($5::uuid IS NULL OR service_provider_id = $5)
    AND ($6::maintenance_type IS NULL OR type = $6)
    AND ($7::maintenance_status IS NULL OR status = $7)
    AND ($8::maintenance_priority IS NULL OR priority = $8)
    AND ($9::uuid IS NULL OR assigned_mechanic_id = $9)
    AND ($10::timestamptz IS NULL OR created_at >= $10)
    AND ($11::timestamptz IS NULL OR created_at <= $11)
    AND ($12::timestamptz IS NULL OR scheduled_date >= $12)
    AND ($13::timestamptz IS NULL OR scheduled_date <= $13)
    AND ($14::text IS NULL OR work_order_number ILIKE '%' || $14 || '%' OR title ILIKE '%' || $14 || '%' OR description ILIKE '%' || $14 || '%')
    AND ($15::boolean IS NULL OR (status = 'SCHEDULED' AND scheduled_date IS NOT NULL AND scheduled_date < NOW()) = $15)
    AND ($16::boolean IS NULL OR warranty_claim = $16)
ORDER BY
    CASE WHEN $17 = 'priority' THEN priority END DESC,
    CASE WHEN $17 = 'scheduled_date' THEN scheduled_date END ASC NULLS LAST,
    CASE WHEN $17 = 'created_at' THEN created_at END DESC
LIMIT $18 OFFSET $19;

-- name: CountWorkOrders :one
SELECT COUNT(*)
FROM work_orders
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::uuid IS NULL OR vehicle_id = $3)
    AND ($4::uuid IS NULL OR schedule_id = $4)
    AND ($5::uuid IS NULL OR service_provider_id = $5)
    AND ($6::maintenance_type IS NULL OR type = $6)
    AND ($7::maintenance_status IS NULL OR status = $7)
    AND ($8::maintenance_priority IS NULL OR priority = $8)
    AND ($9::uuid IS NULL OR assigned_mechanic_id = $9)
    AND ($10::timestamptz IS NULL OR created_at >= $10)
    AND ($11::timestamptz IS NULL OR created_at <= $11)
    AND ($12::timestamptz IS NULL OR scheduled_date >= $12)
    AND ($13::timestamptz IS NULL OR scheduled_date <= $13)
    AND ($14::text IS NULL OR work_order_number ILIKE '%' || $14 || '%' OR title ILIKE '%' || $14 || '%' OR description ILIKE '%' || $14 || '%')
    AND ($15::boolean IS NULL OR (status = 'SCHEDULED' AND scheduled_date IS NOT NULL AND scheduled_date < NOW()) = $15)
    AND ($16::boolean IS NULL OR warranty_claim = $16);

-- name: UpdateWorkOrder :one
UPDATE work_orders SET
    fleet_id = COALESCE($3, fleet_id),
    schedule_id = COALESCE($4, schedule_id),
    type = COALESCE($5, type),
    status = COALESCE($6, status),
    priority = COALESCE($7, priority),
    title = COALESCE($8, title),
    description = COALESCE($9, description),
    odometer_at_start = COALESCE($10, odometer_at_start),
    engine_hours_at_start = COALESCE($11, engine_hours_at_start),
    scheduled_date = COALESCE($12, scheduled_date),
    started_at = COALESCE($13, started_at),
    completed_at = COALESCE($14, completed_at),
    estimated_hours = COALESCE($15, estimated_hours),
    actual_hours = COALESCE($16, actual_hours),
    estimated_cost = COALESCE($17, estimated_cost),
    actual_cost = COALESCE($18, actual_cost),
    service_provider_id = COALESCE($19, service_provider_id),
    assigned_mechanic_id = COALESCE($20, assigned_mechanic_id),
    authorized_by = COALESCE($21, authorized_by),
    authorized_at = COALESCE($22, authorized_at),
    invoice_number = COALESCE($23, invoice_number),
    invoice_date = COALESCE($24, invoice_date),
    warranty_claim = COALESCE($25, warranty_claim),
    notes = COALESCE($26, notes),
    completion_notes = COALESCE($27, completion_notes),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, fleet_id, vehicle_id, work_order_number, schedule_id, type, status, priority,
    title, description, odometer_at_start, engine_hours_at_start, scheduled_date, started_at,
    completed_at, estimated_hours, actual_hours, estimated_cost, actual_cost,
    service_provider_id, assigned_mechanic_id, authorized_by, authorized_at,
    invoice_number, invoice_date, warranty_claim, notes, completion_notes, created_at, updated_at, deleted_at;

-- name: SoftDeleteWorkOrder :exec
UPDATE work_orders SET
    deleted_at = NOW(),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- ========== MAINTENANCE ITEMS ==========

-- name: CreateMaintenanceItem :one
INSERT INTO maintenance_items (
    id, tenant_id, work_order_id, sequence, name, description, category,
    estimated_hours, actual_hours, status, assigned_to, notes
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
) RETURNING id, tenant_id, work_order_id, sequence, name, description, category,
    estimated_hours, actual_hours, status, assigned_to, notes, created_at, updated_at;

-- name: GetMaintenanceItemsByWorkOrderID :many
SELECT id, tenant_id, work_order_id, sequence, name, description, category,
    estimated_hours, actual_hours, status, assigned_to, notes, created_at, updated_at
FROM maintenance_items
WHERE work_order_id = $1 AND tenant_id = $2::uuid
ORDER BY sequence ASC;

-- name: GetMaintenanceItemByID :one
SELECT id, tenant_id, work_order_id, sequence, name, description, category,
    estimated_hours, actual_hours, status, assigned_to, notes, created_at, updated_at
FROM maintenance_items
WHERE id = $1 AND tenant_id = $2::uuid;

-- name: UpdateMaintenanceItem :one
UPDATE maintenance_items SET
    sequence = COALESCE($3, sequence),
    name = COALESCE($4, name),
    description = COALESCE($5, description),
    category = COALESCE($6, category),
    estimated_hours = COALESCE($7, estimated_hours),
    actual_hours = COALESCE($8, actual_hours),
    status = COALESCE($9, status),
    assigned_to = COALESCE($10, assigned_to),
    notes = COALESCE($11, notes),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid
RETURNING id, tenant_id, work_order_id, sequence, name, description, category,
    estimated_hours, actual_hours, status, assigned_to, notes, created_at, updated_at;

-- name: DeleteMaintenanceItem :exec
DELETE FROM maintenance_items
WHERE id = $1 AND tenant_id = $2::uuid;