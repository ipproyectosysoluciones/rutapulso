-- name: CreateStockMovement :one
INSERT INTO inventory_stock_movements (
    id, tenant_id, part_id, warehouse_id, from_warehouse_id, to_warehouse_id,
    location_code, movement_type, quantity, unit_cost,
    reference_type, reference_id, reference_number,
    batch_number, serial_number, expiry_date,
    notes, performed_by, approved_by, approved_at, created_at
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
    $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21
) RETURNING *;

-- name: GetStockMovementByID :one
SELECT * FROM inventory_stock_movements
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: ListStockMovements :many
-- $1 = text
-- $2 = uuid
-- $3 = uuid
-- $4 = text
-- $5 = timestamptz
-- $6 = timestamptz
-- $7 = text
-- $8 = text
-- $9 = integer
-- $10 = integer
SELECT sm.*, p.part_number, p.name as part_name,
       w.code as warehouse_code, w.name as warehouse_name,
       fw.code as from_warehouse_code, fw.name as from_warehouse_name,
       tw.code as to_warehouse_code, tw.name as to_warehouse_name
FROM inventory_stock_movements sm
JOIN inventory_parts p ON sm.part_id = p.id AND sm.tenant_id = p.tenant_id
JOIN inventory_warehouses w ON sm.warehouse_id = w.id AND sm.tenant_id = w.tenant_id
LEFT JOIN inventory_warehouses fw ON sm.from_warehouse_id = fw.id AND sm.tenant_id = fw.tenant_id
LEFT JOIN inventory_warehouses tw ON sm.to_warehouse_id = tw.id AND sm.tenant_id = tw.tenant_id
WHERE sm.tenant_id = $1::varchar
  AND ($2::uuid IS NULL OR sm.part_id = $2::uuid)
  AND ($3::uuid IS NULL OR sm.warehouse_id = $3::uuid)
  AND ($4::varchar IS NULL OR sm.movement_type = $4)
  AND ($5::timestamptz IS NULL OR sm.created_at >= $5)
  AND ($6::timestamptz IS NULL OR sm.created_at <= $6)
  AND ($7::varchar IS NULL OR sm.reference_type = $7)
  AND ($8::varchar IS NULL OR sm.performed_by = $8)
ORDER BY sm.created_at DESC
LIMIT $9::int OFFSET $10::int;

-- name: CountStockMovements :one
-- $1 = text
-- $2 = uuid
-- $3 = uuid
-- $4 = text
-- $5 = timestamptz
-- $6 = timestamptz
-- $7 = text
-- $8 = text
SELECT COUNT(*) FROM inventory_stock_movements
WHERE tenant_id = $1::varchar
  AND ($2::uuid IS NULL OR part_id = $2::uuid)
  AND ($3::uuid IS NULL OR warehouse_id = $3::uuid)
  AND ($4::varchar IS NULL OR movement_type = $4)
  AND ($5::timestamptz IS NULL OR created_at >= $5)
  AND ($6::timestamptz IS NULL OR created_at <= $6)
  AND ($7::varchar IS NULL OR reference_type = $7)
  AND ($8::varchar IS NULL OR performed_by = $8);

-- name: GetStockMovementsByReference :many
-- $1 = text
-- $2 = text
-- $3 = uuid
SELECT sm.*, p.part_number, p.name as part_name,
       w.code as warehouse_code, w.name as warehouse_name
FROM inventory_stock_movements sm
JOIN inventory_parts p ON sm.part_id = p.id AND sm.tenant_id = p.tenant_id
JOIN inventory_warehouses w ON sm.warehouse_id = w.id AND sm.tenant_id = w.tenant_id
WHERE sm.tenant_id = $1::varchar
  AND sm.reference_type = $2::varchar
  AND sm.reference_id = $3::uuid
ORDER BY sm.created_at;

-- name: GetStockMovementsByPart :many
-- $1 = text
-- $2 = uuid
-- $3 = integer
-- $4 = integer
SELECT sm.*, w.code as warehouse_code, w.name as warehouse_name
FROM inventory_stock_movements sm
JOIN inventory_warehouses w ON sm.warehouse_id = w.id AND sm.tenant_id = w.tenant_id
WHERE sm.tenant_id = $1::varchar AND sm.part_id = $2::uuid
ORDER BY sm.created_at DESC
LIMIT $3::int OFFSET $4::int;

-- name: CountStockMovementsByPart :one
-- $1 = text
-- $2 = uuid
SELECT COUNT(*) FROM inventory_stock_movements
WHERE tenant_id = $1::varchar AND part_id = $2::uuid;

-- name: GetStockMovementsByWarehouse :many
-- $1 = text
-- $2 = uuid
-- $3 = integer
-- $4 = integer
SELECT sm.*, p.part_number, p.name as part_name
FROM inventory_stock_movements sm
JOIN inventory_parts p ON sm.part_id = p.id AND sm.tenant_id = p.tenant_id
WHERE sm.tenant_id = $1::varchar AND sm.warehouse_id = $2::uuid
ORDER BY sm.created_at DESC
LIMIT $3::int OFFSET $4::int;

-- name: CountStockMovementsByWarehouse :one
-- $1 = text
-- $2 = uuid
SELECT COUNT(*) FROM inventory_stock_movements
WHERE tenant_id = $1::varchar AND warehouse_id = $2::uuid;

-- name: GetStockMovementsInPeriod :many
-- $1 = text
-- $2 = timestamptz
-- $3 = timestamptz
SELECT sm.*, p.part_number, p.name as part_name,
       w.code as warehouse_code, w.name as warehouse_name
FROM inventory_stock_movements sm
JOIN inventory_parts p ON sm.part_id = p.id AND sm.tenant_id = p.tenant_id
JOIN inventory_warehouses w ON sm.warehouse_id = w.id AND sm.tenant_id = w.tenant_id
WHERE sm.tenant_id = $1::varchar
  AND sm.created_at >= $2::timestamptz
  AND sm.created_at <= $3::timestamptz
ORDER BY sm.created_at DESC;

-- name: GetStockMovementSummary :one
-- $1 = text
-- $2 = timestamptz
-- $3 = timestamptz
SELECT 
    movement_type,
    COUNT(*) as count,
    SUM(quantity) as total_quantity,
    SUM(quantity * unit_cost) as total_value
FROM inventory_stock_movements
WHERE tenant_id = $1::varchar
  AND created_at >= $2::timestamptz
  AND created_at <= $3::timestamptz
GROUP BY movement_type
ORDER BY total_value DESC;

-- name: GetDailyStockMovements :many
-- $1 = text
-- $2 = timestamptz
-- $3 = timestamptz
SELECT 
    DATE(created_at) as movement_date,
    movement_type,
    COUNT(*) as count,
    SUM(quantity) as total_quantity,
    SUM(quantity * unit_cost) as total_value
FROM inventory_stock_movements
WHERE tenant_id = $1::varchar
  AND created_at >= $2::timestamptz
  AND created_at <= $3::timestamptz
GROUP BY DATE(created_at), movement_type
ORDER BY movement_date DESC, movement_type;