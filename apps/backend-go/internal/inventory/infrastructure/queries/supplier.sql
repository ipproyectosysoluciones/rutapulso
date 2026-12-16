-- name: CreateSupplier :one
INSERT INTO inventory_suppliers (
    id, tenant_id, code, name, legal_name, tax_id,
    street, city, state, postal_code, country,
    contact_name, contact_phone, contact_email,
    payment_terms, currency, lead_time_days, min_order_amount,
    rating, is_active, is_preferred, certifications, metadata,
    created_at, updated_at, created_by, updated_by
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
    $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22::jsonb,
    $23::jsonb, $24, $25, $26, $27
) RETURNING *;

-- name: GetSupplierByID :one
SELECT * FROM inventory_suppliers
WHERE id = $1 AND tenant_id = $2;

-- name: GetSupplierByCode :one
SELECT * FROM inventory_suppliers
WHERE tenant_id = $1 AND code = $2;

-- name: UpdateSupplier :one
UPDATE inventory_suppliers SET
    name = $3,
    legal_name = $4,
    tax_id = $5,
    street = $6,
    city = $7,
    state = $8,
    postal_code = $9,
    country = $10,
    contact_name = $11,
    contact_phone = $12,
    contact_email = $13,
    payment_terms = $14,
    currency = $15,
    lead_time_days = $16,
    min_order_amount = $17,
    rating = $18,
    is_active = $19,
    is_preferred = $20,
    certifications = $21,
    metadata = $22,
    updated_at = $23,
    updated_by = $24
WHERE id = $1 AND tenant_id = $2
RETURNING *;

-- name: DeleteSupplier :exec
-- $1 = uuid
-- $2 = text
DELETE FROM inventory_suppliers
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: ListSuppliers :many
-- $1 = text
-- $2 = boolean
-- $3 = boolean
-- $4 = text
-- $5 = integer
-- $6 = integer
SELECT * FROM inventory_suppliers
WHERE tenant_id = $1::varchar
  AND ($2::boolean IS NOT TRUE OR is_active = TRUE)
  AND ($3::boolean IS NOT TRUE OR is_preferred = TRUE)
  AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%' OR code ILIKE '%' || $4 || '%')
ORDER BY is_preferred DESC, name
LIMIT $5::int OFFSET $6::int;

-- name: CountSuppliers :one
-- $1 = text
-- $2 = boolean
-- $3 = boolean
-- $4 = text
SELECT COUNT(*) FROM inventory_suppliers
WHERE tenant_id = $1::varchar
  AND ($2::boolean IS NOT TRUE OR is_active = TRUE)
  AND ($3::boolean IS NOT TRUE OR is_preferred = TRUE)
  AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%' OR code ILIKE '%' || $4 || '%');

-- name: GetPreferredSuppliers :many
-- $1 = text
SELECT * FROM inventory_suppliers
WHERE tenant_id = $1::varchar AND is_active = TRUE AND is_preferred = TRUE
ORDER BY rating DESC, name;

-- name: ExistsSupplierByCode :one
-- $1 = text
-- $2 = text
SELECT EXISTS(SELECT 1 FROM inventory_suppliers WHERE tenant_id = $1::varchar AND code = $2::varchar);

-- name: UpdateSupplierStatus :exec
-- $1 = uuid
-- $2 = text
-- $3 = boolean
-- $4 = timestamptz
-- $5 = text
UPDATE inventory_suppliers
SET is_active = $3::bool, updated_at = $4::timestamptz, updated_by = $5::varchar
WHERE id = $1::uuid AND tenant_id = $2::varchar;

-- name: UpdateSupplierPreferred :exec
-- $1 = uuid
-- $2 = text
-- $3 = boolean
-- $4 = timestamptz
-- $5 = text
UPDATE inventory_suppliers
SET is_preferred = $3::bool, updated_at = $4::timestamptz, updated_by = $5::varchar
WHERE id = $1::uuid AND tenant_id = $2::varchar;