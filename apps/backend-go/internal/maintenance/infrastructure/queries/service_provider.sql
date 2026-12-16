-- name: CreateServiceProvider :one
INSERT INTO service_providers (
    id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
) RETURNING id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at;

-- name: GetServiceProviderByID :one
SELECT id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at
FROM service_providers
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetServiceProviderByCode :one
SELECT id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at
FROM service_providers
WHERE code = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetServiceProvidersByType :many
SELECT id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at
FROM service_providers
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND type = $2
ORDER BY name ASC;

-- name: GetActiveServiceProviders :many
SELECT id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at
FROM service_providers
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND is_active = true
ORDER BY name ASC;

-- name: ListServiceProviders :many
SELECT id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at
FROM service_providers
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::provider_type IS NULL OR type = $2)
    AND ($3::boolean IS NULL OR is_active = $3)
    AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%' OR code ILIKE '%' || $4 || '%')
    AND ($5::decimal IS NULL OR rating >= $5)
ORDER BY name ASC
LIMIT $6 OFFSET $7;

-- name: CountServiceProviders :one
SELECT COUNT(*)
FROM service_providers
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::provider_type IS NULL OR type = $2)
    AND ($3::boolean IS NULL OR is_active = $3)
    AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%' OR code ILIKE '%' || $4 || '%')
    AND ($5::decimal IS NULL OR rating >= $5);

-- name: UpdateServiceProvider :one
UPDATE service_providers SET
    name = COALESCE($3, name),
    type = COALESCE($4, type),
    contact_name = COALESCE($5, contact_name),
    email = COALESCE($6, email),
    phone = COALESCE($7, phone),
    address = COALESCE($8, address),
    tax_id = COALESCE($9, tax_id),
    is_active = COALESCE($10, is_active),
    rating = COALESCE($11, rating),
    notes = COALESCE($12, notes),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, name, code, type, contact_name, email, phone, address, tax_id, is_active, rating, notes, created_at, updated_at, deleted_at;

-- name: SoftDeleteServiceProvider :exec
UPDATE service_providers SET
    deleted_at = NOW(),
    is_active = false,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;