-- name: CreatePurchaseOrder :one
INSERT INTO inventory_purchase_orders (
    id, tenant_id, supplier_id, supplier_name, status,
    order_number, order_date, expected_date,
    currency, exchange_rate, sub_total, tax_total, discount_total, grand_total,
    terms, notes, requested_by, approved_by, approved_at,
    created_at, updated_at, created_by, updated_by
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
    $15, $16, $17, $18, $19, $20, $21, $22, $23
) RETURNING *;

-- name: CreatePurchaseOrderLine :one
INSERT INTO inventory_purchase_order_lines (
    id, purchase_order_id, part_id, supplier_part_number, description,
    quantity_ordered, quantity_received, quantity_invoiced,
    unit_cost, total_cost, tax_rate, tax_amount,
    expected_date, received_date, warehouse_id, location_code, notes
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
) RETURNING *;

-- name: GetPurchaseOrderByID :one
SELECT * FROM inventory_purchase_orders
WHERE id = $1 AND tenant_id = $2;

-- name: GetPurchaseOrderByNumber :one
SELECT * FROM inventory_purchase_orders
WHERE tenant_id = $1 AND order_number = $2;

-- name: GetPurchaseOrderWithLines :one
SELECT po.*, 
       json_agg(
           json_build_object(
               'id', pol.id,
               'part_id', pol.part_id,
               'supplier_part_number', pol.supplier_part_number,
               'description', pol.description,
               'quantity_ordered', pol.quantity_ordered,
               'quantity_received', pol.quantity_received,
               'quantity_invoiced', pol.quantity_invoiced,
               'unit_cost', pol.unit_cost,
               'total_cost', pol.total_cost,
               'tax_rate', pol.tax_rate,
               'tax_amount', pol.tax_amount,
               'expected_date', pol.expected_date,
               'received_date', pol.received_date,
               'warehouse_id', pol.warehouse_id,
               'location_code', pol.location_code,
               'notes', pol.notes
           ) ORDER BY pol.id
       ) FILTER (WHERE pol.id IS NOT NULL) as lines
FROM inventory_purchase_orders po
LEFT JOIN inventory_purchase_order_lines pol ON po.id = pol.purchase_order_id
WHERE po.id = $1 AND po.tenant_id = $2
GROUP BY po.id;

-- name: UpdatePurchaseOrder :one
UPDATE inventory_purchase_orders SET
    supplier_id = $3,
    supplier_name = $4,
    status = $5,
    expected_date = $6,
    currency = $7,
    exchange_rate = $8,
    sub_total = $9,
    tax_total = $10,
    discount_total = $11,
    grand_total = $12,
    terms = $13,
    notes = $14,
    approved_by = $15,
    approved_at = $16,
    updated_at = $17,
    updated_by = $18
WHERE id = $1 AND tenant_id = $2
RETURNING *;

-- name: UpdatePurchaseOrderLine :exec
UPDATE inventory_purchase_order_lines SET
    supplier_part_number = $3,
    description = $4,
    quantity_ordered = $5,
    quantity_received = $6,
    quantity_invoiced = $7,
    unit_cost = $8,
    total_cost = $9,
    tax_rate = $10,
    tax_amount = $11,
    expected_date = $12,
    received_date = $13,
    warehouse_id = $14,
    location_code = $15,
    notes = $16
WHERE id = $1::uuid AND purchase_order_id = $2::uuid;

-- name: DeletePurchaseOrderLine :exec
DELETE FROM inventory_purchase_order_lines
WHERE id = $1::uuid AND purchase_order_id = $2::uuid;

-- name: DeletePurchaseOrder :exec
DELETE FROM inventory_purchase_orders
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: ListPurchaseOrders :many
-- $1 = text
-- $2 = text
-- $3 = uuid
-- $4 = timestamptz
-- $5 = timestamptz
-- $6 = boolean
-- $7 = integer
-- $8 = integer
SELECT po.*, s.name as supplier_name, s.code as supplier_code
FROM inventory_purchase_orders po
JOIN inventory_suppliers s ON po.supplier_id = s.id AND po.tenant_id = s.tenant_id
WHERE po.tenant_id = $1::varchar
  AND ($2::varchar IS NULL OR po.status = $2)
  AND ($3::uuid IS NULL OR po.supplier_id = $3::uuid)
  AND ($4::timestamptz IS NULL OR po.order_date >= $4)
  AND ($5::timestamptz IS NULL OR po.order_date <= $5)
  AND ($6::boolean IS NOT TRUE OR (po.status IN ('ordered', 'partially_received') AND po.expected_date < NOW()))
ORDER BY po.order_date DESC
LIMIT $7::int OFFSET $8::int;

-- name: CountPurchaseOrders :one
-- $1 = text
-- $2 = text
-- $3 = uuid
-- $4 = timestamptz
-- $5 = timestamptz
-- $6 = boolean
SELECT COUNT(*) FROM inventory_purchase_orders
WHERE tenant_id = $1::varchar
  AND ($2::varchar IS NULL OR status = $2)
  AND ($3::uuid IS NULL OR supplier_id = $3::uuid)
  AND ($4::timestamptz IS NULL OR order_date >= $4)
  AND ($5::timestamptz IS NULL OR order_date <= $5)
  AND ($6::boolean IS NOT TRUE OR (status IN ('ordered', 'partially_received') AND expected_date < NOW()));

-- name: GetPurchaseOrdersBySupplier :many
-- $1 = text
-- $2 = uuid
-- $3 = integer
-- $4 = integer
SELECT * FROM inventory_purchase_orders
WHERE tenant_id = $1::varchar AND supplier_id = $2::uuid
ORDER BY order_date DESC
LIMIT $3::int OFFSET $4::int;

-- name: CountPurchaseOrdersBySupplier :one
-- $1 = text
-- $2 = uuid
SELECT COUNT(*) FROM inventory_purchase_orders
WHERE tenant_id = $1::varchar AND supplier_id = $2::uuid;

-- name: GetPendingReceiptPurchaseOrders :many
-- $1 = text
-- $2 = integer
-- $3 = integer
SELECT po.*, s.name as supplier_name
FROM inventory_purchase_orders po
JOIN inventory_suppliers s ON po.supplier_id = s.id AND po.tenant_id = s.tenant_id
WHERE po.tenant_id = $1::varchar
  AND po.status IN ('ordered', 'partially_received')
ORDER BY po.expected_date ASC NULLS LAST
LIMIT $2::int OFFSET $3::int;

-- name: CountPendingReceiptPurchaseOrders :one
-- $1 = text
SELECT COUNT(*) FROM inventory_purchase_orders
WHERE tenant_id = $1::varchar
  AND status IN ('ordered', 'partially_received');

-- name: GetOverduePurchaseOrders :many
-- $1 = text
SELECT po.*, s.name as supplier_name,
       po.expected_date - NOW() as days_overdue
FROM inventory_purchase_orders po
JOIN inventory_suppliers s ON po.supplier_id = s.id AND po.tenant_id = s.tenant_id
WHERE po.tenant_id = $1::varchar
  AND po.status IN ('ordered', 'partially_received')
  AND po.expected_date < NOW()
ORDER BY po.expected_date ASC;

-- name: ReceivePurchaseOrderLine :exec
UPDATE inventory_purchase_order_lines
SET quantity_received = quantity_received + $3::numeric,
    received_date = $4::timestamptz
WHERE id = $1::uuid AND purchase_order_id = $2::uuid;

-- name: UpdatePurchaseOrderStatus :exec
UPDATE inventory_purchase_orders
SET status = $3::varchar,
    approved_by = CASE WHEN $3 = 'approved' THEN $4 ELSE approved_by END,
    approved_at = CASE WHEN $3 = 'approved' THEN NOW() ELSE approved_at END,
    updated_at = NOW(),
    updated_by = $4::varchar
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: RecalculatePurchaseOrderTotals :one
UPDATE inventory_purchase_orders po
SET sub_total = subq.sub_total,
    tax_total = subq.tax_total,
    grand_total = subq.sub_total + subq.tax_total - po.discount_total,
    updated_at = NOW(),
    updated_by = $2
FROM (
    SELECT 
        COALESCE(SUM(pol.total_cost), 0) as sub_total,
        COALESCE(SUM(pol.tax_amount), 0) as tax_total
    FROM inventory_purchase_order_lines pol
    WHERE pol.purchase_order_id = $1
) subq
WHERE po.id = $1 AND po.tenant_id = $2
RETURNING *;

-- name: GetPurchaseOrderLines :many
-- $1 = uuid
SELECT pol.*, p.part_number, p.name as part_name, p.unit_of_measure
FROM inventory_purchase_order_lines pol
JOIN inventory_parts p ON pol.part_id = p.id AND pol.tenant_id = p.tenant_id
WHERE pol.purchase_order_id = $1::uuid
ORDER BY pol.id;