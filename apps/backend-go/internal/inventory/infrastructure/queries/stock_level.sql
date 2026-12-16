-- name: GetStockLevel :one
SELECT * FROM inventory_stock_levels
WHERE tenant_id = $1 AND part_id = $2 AND warehouse_id = $3 AND location_code = $4;

-- name: GetStockLevelByLocation :one
SELECT * FROM inventory_stock_levels
WHERE tenant_id = $1 AND warehouse_id = $2 AND location_code = $3;

-- name: UpsertStockLevel :one
INSERT INTO inventory_stock_levels (
    id, tenant_id, part_id, warehouse_id, location_code,
    quantity_on_hand, quantity_reserved, min_level, max_level,
    last_counted_at, last_movement_at, created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
) ON CONFLICT (tenant_id, part_id, warehouse_id, location_code) DO UPDATE SET
    quantity_on_hand = EXCLUDED.quantity_on_hand,
    quantity_reserved = EXCLUDED.quantity_reserved,
    min_level = EXCLUDED.min_level,
    max_level = EXCLUDED.max_level,
    last_counted_at = EXCLUDED.last_counted_at,
    last_movement_at = EXCLUDED.last_movement_at,
    updated_at = EXCLUDED.updated_at
RETURNING *;

-- name: UpdateStockQuantities :exec
UPDATE inventory_stock_levels
SET quantity_on_hand = $4,
    quantity_reserved = $5,
    last_movement_at = $6,
    updated_at = $6
WHERE tenant_id = $1 AND part_id = $2 AND warehouse_id = $3 AND location_code = $7;

-- name: ReserveStock :exec
UPDATE inventory_stock_levels
SET quantity_reserved = quantity_reserved + $4,
    last_movement_at = $5,
    updated_at = $5
WHERE tenant_id = $1 AND part_id = $2 AND warehouse_id = $3 AND location_code = $6
  AND (quantity_on_hand - quantity_reserved) >= $4;

-- name: ReleaseStock :exec
UPDATE inventory_stock_levels
SET quantity_reserved = quantity_reserved - $4,
    last_movement_at = $5,
    updated_at = $5
WHERE tenant_id = $1 AND part_id = $2 AND warehouse_id = $3 AND location_code = $6
  AND quantity_reserved >= $4;

-- name: AdjustStock :exec
UPDATE inventory_stock_levels
SET quantity_on_hand = $4::numeric,
    last_movement_at = $5::timestamptz,
    updated_at = $5::timestamptz
WHERE tenant_id = $1::varchar AND part_id = $2::uuid AND warehouse_id = $3::uuid AND location_code = $6::varchar
  AND $4::numeric >= quantity_reserved;

-- name: ListStockLevels :many
-- $1 = text
-- $2 = uuid
-- $3 = uuid
-- $4 = text
-- $5 = boolean
-- $6 = boolean
-- $7 = boolean
-- $8 = integer
-- $9 = integer
SELECT sl.*, p.part_number, p.name as part_name, p.unit_of_measure, p.unit_cost, p.reorder_point, p.category,
       w.code as warehouse_code, w.name as warehouse_name
FROM inventory_stock_levels sl
JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
JOIN inventory_warehouses w ON sl.warehouse_id = w.id AND sl.tenant_id = w.tenant_id
WHERE sl.tenant_id = $1::varchar
  AND ($2::uuid IS NULL OR sl.part_id = $2::uuid)
  AND ($3::uuid IS NULL OR sl.warehouse_id = $3::uuid)
  AND ($4::varchar IS NULL OR sl.location_code = $4)
  AND ($5::boolean IS NOT TRUE OR (sl.quantity_on_hand < sl.min_level AND sl.min_level > 0))
  AND ($6::boolean IS NOT TRUE OR (sl.max_level > 0 AND sl.quantity_on_hand > sl.max_level))
  AND ($7::boolean IS NOT TRUE OR sl.quantity_on_hand = 0)
ORDER BY sl.last_movement_at DESC NULLS LAST
LIMIT $8::int OFFSET $9::int;

-- name: CountStockLevels :one
-- $1 = text
-- $2 = uuid
-- $3 = uuid
-- $4 = text
-- $5 = boolean
-- $6 = boolean
-- $7 = boolean
SELECT COUNT(*) FROM inventory_stock_levels sl
JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
WHERE sl.tenant_id = $1::varchar
  AND ($2::uuid IS NULL OR sl.part_id = $2::uuid)
  AND ($3::uuid IS NULL OR sl.warehouse_id = $3::uuid)
  AND ($4::varchar IS NULL OR sl.location_code = $4)
  AND ($5::boolean IS NOT TRUE OR (sl.quantity_on_hand < sl.min_level AND sl.min_level > 0))
  AND ($6::boolean IS NOT TRUE OR (sl.max_level > 0 AND sl.quantity_on_hand > sl.max_level))
  AND ($7::boolean IS NOT TRUE OR sl.quantity_on_hand = 0);

-- name: GetLowStockLevels :many
-- $1 = text
-- $2 = integer
-- $3 = integer
SELECT sl.*, p.part_number, p.name as part_name, p.unit_of_measure, p.unit_cost, p.reorder_point, p.category,
       w.code as warehouse_code, w.name as warehouse_name
FROM inventory_stock_levels sl
JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
JOIN inventory_warehouses w ON sl.warehouse_id = w.id AND sl.tenant_id = w.tenant_id
WHERE sl.tenant_id = $1::varchar
  AND sl.quantity_on_hand < p.reorder_point
  AND p.reorder_point > 0
  AND p.status = 'active'
ORDER BY (sl.quantity_on_hand / NULLIF(p.reorder_point, 0)) ASC
LIMIT $2::int OFFSET $3::int;

-- name: CountLowStockLevels :one
-- $1 = text
SELECT COUNT(*) FROM inventory_stock_levels sl
JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
WHERE sl.tenant_id = $1::varchar
  AND sl.quantity_on_hand < p.reorder_point
  AND p.reorder_point > 0
  AND p.status = 'active';

-- name: GetStockValuation :one
-- $1 = text
-- $2 = uuid
SELECT COALESCE(SUM(sl.quantity_on_hand * p.unit_cost), 0) as total_value
FROM inventory_stock_levels sl
JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
WHERE sl.tenant_id = $1::varchar
  AND ($2::uuid IS NULL OR sl.warehouse_id = $2::uuid);

-- name: GetStockSummary :one
-- $1 = text
SELECT 
    COUNT(DISTINCT sl.part_id) as total_parts,
    COALESCE(SUM(sl.quantity_on_hand * p.unit_cost), 0) as total_value,
    COUNT(*) FILTER (WHERE sl.quantity_on_hand < p.reorder_point AND p.reorder_point > 0) as low_stock_count,
    COUNT(*) FILTER (WHERE sl.max_level > 0 AND sl.quantity_on_hand > sl.max_level) as overstock_count,
    COUNT(*) FILTER (WHERE sl.quantity_on_hand = 0) as zero_stock_count,
    COUNT(DISTINCT sl.warehouse_id) as total_warehouses
FROM inventory_stock_levels sl
JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
WHERE sl.tenant_id = $1::varchar;

-- name: GetPartStockAcrossWarehouses :many
-- $1 = text
-- $2 = uuid
SELECT sl.*, w.code as warehouse_code, w.name as warehouse_name, w.is_default
FROM inventory_stock_levels sl
JOIN inventory_warehouses w ON sl.warehouse_id = w.id AND sl.tenant_id = w.tenant_id
WHERE sl.tenant_id = $1::varchar AND sl.part_id = $2::uuid
ORDER BY w.is_default DESC, w.name;

-- name: GetTotalStockForPart :one
-- $1 = text
-- $2 = uuid
SELECT COALESCE(SUM(quantity_on_hand), 0) as total_on_hand,
       COALESCE(SUM(quantity_reserved), 0) as total_reserved,
       COALESCE(SUM(quantity_on_hand - quantity_reserved), 0) as total_available
FROM inventory_stock_levels
WHERE tenant_id = $1::varchar AND part_id = $2::uuid;