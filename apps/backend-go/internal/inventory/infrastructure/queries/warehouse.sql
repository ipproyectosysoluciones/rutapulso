-- name: CreateWarehouse :one
INSERT INTO inventory_warehouses (
    id, tenant_id, code, name, description,
    street, city, state, postal_code, country,
    contact_name, contact_phone, contact_email,
    is_default, is_active, timezone, metadata,
    created_at, updated_at, created_by, updated_by
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
    $11, $12, $13, $14, $15, $16, $17,
    $18, $19, $20, $21
) RETURNING *;

-- name: GetWarehouseByID :one
SELECT * FROM inventory_warehouses
WHERE id = $1 AND tenant_id = $2;

-- name: GetWarehouseByCode :one
SELECT * FROM inventory_warehouses
WHERE tenant_id = $1 AND code = $2;

-- name: GetDefaultWarehouse :one
SELECT * FROM inventory_warehouses
WHERE tenant_id = $1 AND is_default = TRUE AND is_active = TRUE
LIMIT 1;

-- name: UpdateWarehouse :one
UPDATE inventory_warehouses SET
    name = $3,
    description = $4,
    street = $5,
    city = $6,
    state = $7,
    postal_code = $8,
    country = $9,
    contact_name = $10,
    contact_phone = $11,
    contact_email = $12,
    is_active = $13,
    timezone = $14,
    metadata = $15,
    updated_at = $16,
    updated_by = $17
WHERE id = $1 AND tenant_id = $2
RETURNING *;

-- name: DeleteWarehouse :exec
DELETE FROM inventory_warehouses
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: ListWarehouses :many
-- $1 = text
-- $2 = boolean
-- $3 = boolean
-- $4 = integer
-- $5 = integer
SELECT * FROM inventory_warehouses
WHERE tenant_id = $1::varchar
  AND ($2::boolean IS NOT TRUE OR is_active = TRUE)
  AND ($3::boolean IS NULL OR is_default = $3)
ORDER BY is_default DESC, name
LIMIT $4::int OFFSET $5::int;

-- name: CountWarehouses :one
-- $1 = text
-- $2 = boolean
-- $3 = boolean
SELECT COUNT(*) FROM inventory_warehouses
WHERE tenant_id = $1::varchar
  AND ($2::boolean IS NOT TRUE OR is_active = TRUE)
  AND ($3::boolean IS NULL OR is_default = $3);

-- name: SetDefaultWarehouse :exec
-- $1 = text
-- $2 = text
UPDATE inventory_warehouses
SET is_default = FALSE,
    updated_at = NOW(),
    updated_by = $2::varchar
WHERE tenant_id = $1::varchar AND is_default = TRUE;

-- name: SetWarehouseDefault :exec
-- $1 = text
-- $2 = uuid
-- $3 = text
UPDATE inventory_warehouses
SET is_default = TRUE,
    updated_at = NOW(),
    updated_by = $3::varchar
WHERE id = $2::uuid AND tenant_id = $1::varchar;

-- name: GetWarehouseWithStockSummary :one
-- $1 = uuid
-- $2 = text
SELECT w.*,
       COALESCE(stock_summary.total_parts, 0) as total_parts,
       COALESCE(stock_summary.total_value, 0) as total_value,
       COALESCE(stock_summary.low_stock_count, 0) as low_stock_count
FROM inventory_warehouses w
LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT sl.part_id) as total_parts,
           COALESCE(SUM(sl.quantity_on_hand * p.unit_cost), 0) as total_value,
           COUNT(*) FILTER (WHERE sl.quantity_on_hand < p.reorder_point AND p.reorder_point > 0) as low_stock_count
    FROM inventory_stock_levels sl
    JOIN inventory_parts p ON sl.part_id = p.id AND sl.tenant_id = p.tenant_id
    WHERE sl.tenant_id = w.tenant_id AND sl.warehouse_id = w.id
) stock_summary ON TRUE
WHERE w.id = $1::uuid AND w.tenant_id = $2::varchar;