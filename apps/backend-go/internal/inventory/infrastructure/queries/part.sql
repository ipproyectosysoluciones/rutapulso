-- name: CreatePart :one
INSERT INTO inventory_parts (
    id, tenant_id, part_number, name, description, category, status,
    unit_of_measure, unit_cost, standard_cost, list_price, weight,
    length, width, height, dimension_unit,
    min_order_qty, max_order_qty, reorder_point, reorder_qty,
    lead_time_days, shelf_life_days, hazmat_class,
    cross_references, compatible_vehicles, attachments, metadata,
    created_at, updated_at, created_by, updated_by
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
    $13, $14, $15, $16, $17, $18, $19, $20,
    $21, $22, $23, $24, $25, $26, $27,
    $28, $29, $30, $31
) RETURNING *;

-- name: GetPartByID :one
SELECT * FROM inventory_parts
WHERE id = $1 AND tenant_id = $2;

-- name: GetPartByNumber :one
SELECT * FROM inventory_parts
WHERE tenant_id = $1 AND part_number = $2;

-- name: UpdatePart :one
UPDATE inventory_parts SET
    name = $3,
    description = $4,
    category = $5,
    status = $6,
    unit_of_measure = $7,
    unit_cost = $8,
    standard_cost = $9,
    list_price = $10,
    weight = $11,
    length = $12,
    width = $13,
    height = $14,
    dimension_unit = $15,
    min_order_qty = $16,
    max_order_qty = $17,
    reorder_point = $18,
    reorder_qty = $19,
    lead_time_days = $20,
    shelf_life_days = $21,
    hazmat_class = $22,
    cross_references = $23,
    compatible_vehicles = $24,
    attachments = $25,
    metadata = $26,
    updated_at = $27,
    updated_by = $28
WHERE id = $1 AND tenant_id = $2
RETURNING *;

-- name: DeletePart :exec
DELETE FROM inventory_parts
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: ListParts :many
-- $1 = text
-- $2 = text
-- $3 = text
-- $4 = text
-- $5 = boolean
-- $6 = boolean
-- $7 = integer
-- $8 = integer
SELECT * FROM inventory_parts
WHERE tenant_id = $1::varchar
  AND ($2::varchar IS NULL OR category = $2)
  AND ($3::varchar IS NULL OR status = $3)
  AND ($4::text IS NULL OR to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(part_number, '')) @@ plainto_tsquery('simple', $4))
  AND ($5::boolean IS NOT TRUE OR (quantity_on_hand < reorder_point AND reorder_point > 0))
  AND ($6::boolean IS NOT TRUE OR status = 'active')
ORDER BY part_number
LIMIT $7::int OFFSET $8::int;

-- name: CountParts :one
-- $1 = text
-- $2 = text
-- $3 = text
-- $4 = text
-- $5 = boolean
-- $6 = boolean
SELECT COUNT(*) FROM inventory_parts
WHERE tenant_id = $1::varchar
  AND ($2::varchar IS NULL OR category = $2)
  AND ($3::varchar IS NULL OR status = $3)
  AND ($4::text IS NULL OR to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(part_number, '')) @@ plainto_tsquery('simple', $4))
  AND ($5::boolean IS NOT TRUE OR (quantity_on_hand < reorder_point AND reorder_point > 0))
  AND ($6::boolean IS NOT TRUE OR status = 'active');

-- name: SearchParts :many
-- $1 = text
-- $2 = text
-- $3 = boolean
-- $4 = integer
-- $5 = integer
SELECT * FROM inventory_parts
WHERE tenant_id = $1::varchar
  AND to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(part_number, '')) @@ plainto_tsquery('simple', $2::varchar)
  AND ($3::boolean IS NOT TRUE OR status = 'active')
ORDER BY ts_rank_cd(to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(part_number, '')), plainto_tsquery('simple', $2::varchar)) DESC
LIMIT $4::int OFFSET $5::int;

-- name: CountSearchParts :one
-- $1 = text
-- $2 = text
-- $3 = boolean
SELECT COUNT(*) FROM inventory_parts
WHERE tenant_id = $1::varchar
  AND to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(part_number, '')) @@ plainto_tsquery('simple', $2::varchar)
  AND ($3::boolean IS NOT TRUE OR status = 'active');

-- name: CountPartsByStatus :many
-- $1 = text
SELECT status, COUNT(*) as count
FROM inventory_parts
WHERE tenant_id = $1::varchar
GROUP BY status;

-- name: GetLowStockParts :many
-- $1 = text
-- $2 = integer
-- $3 = integer
SELECT p.* FROM inventory_parts p
JOIN inventory_stock_levels sl ON p.id = sl.part_id AND p.tenant_id = sl.tenant_id
WHERE p.tenant_id = $1::varchar
  AND sl.quantity_on_hand < p.reorder_point
  AND p.reorder_point > 0
  AND p.status = 'active'
ORDER BY (sl.quantity_on_hand / NULLIF(p.reorder_point, 0)) ASC
LIMIT $2::int OFFSET $3::int;

-- name: CountLowStockParts :one
-- $1 = text
SELECT COUNT(*) FROM inventory_parts p
JOIN inventory_stock_levels sl ON p.id = sl.part_id AND p.tenant_id = sl.tenant_id
WHERE p.tenant_id = $1::varchar
  AND sl.quantity_on_hand < p.reorder_point
  AND p.reorder_point > 0
  AND p.status = 'active';

-- name: GetPartsByCategory :many
-- $1 = text
-- $2 = text
-- $3 = boolean
-- $4 = integer
-- $5 = integer
SELECT * FROM inventory_parts
WHERE tenant_id = $1::varchar AND category = $2::varchar
  AND ($3::boolean IS NOT TRUE OR status = 'active')
ORDER BY part_number
LIMIT $4::int OFFSET $5::int;

-- name: CountPartsByCategory :one
-- $1 = text
-- $2 = text
-- $3 = boolean
SELECT COUNT(*) FROM inventory_parts
WHERE tenant_id = $1::varchar AND category = $2::varchar
  AND ($3::boolean IS NOT TRUE OR status = 'active');

-- name: ExistsPartByNumber :one
-- $1 = text
-- $2 = text
SELECT EXISTS(SELECT 1 FROM inventory_parts WHERE tenant_id = $1::varchar AND part_number = $2::varchar);

-- name: UpdatePartStatus :exec
-- $1 = uuid
-- $2 = text
-- $3 = text
-- $4 = timestamptz
-- $5 = text
UPDATE inventory_parts
SET status = $3::varchar, updated_at = $4::timestamptz, updated_by = $5::varchar
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: GetPartsForStockValuation :many
-- $1 = text
-- $2 = uuid
SELECT p.id, p.part_number, p.name, p.unit_cost, p.standard_cost,
       COALESCE(SUM(sl.quantity_on_hand), 0) as total_qty
FROM inventory_parts p
LEFT JOIN inventory_stock_levels sl ON p.id = sl.part_id AND p.tenant_id = sl.tenant_id
WHERE p.tenant_id = $1::varchar
  AND ($2::uuid IS NULL OR sl.warehouse_id = $2::uuid)
GROUP BY p.id, p.part_number, p.name, p.unit_cost, p.standard_cost;