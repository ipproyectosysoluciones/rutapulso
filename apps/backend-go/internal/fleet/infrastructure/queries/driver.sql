-- Driver Queries for sqlc

-- name: CreateDriver :one
INSERT INTO drivers (
    id, tenant_id, first_name, last_name, email, phone,
    license_number, license_type, license_issue_date, license_expiry_date,
    license_country, license_restrictions, status, hire_date,
    emergency_contact, emergency_phone, address, notes,
    created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5, $6,
    $7, $8, $9, $10,
    $11, $12, $13, $14,
    $15, $16, $17, $18,
    NOW(), NOW()
) RETURNING *;

-- name: GetDriverByID :one
SELECT * FROM drivers
WHERE id = $1 AND drivers.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetDriverByLicenseNumber :one
SELECT * FROM drivers
WHERE license_number = $1 AND drivers.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: UpdateDriver :one
UPDATE drivers SET
    first_name = COALESCE($3, first_name),
    last_name = COALESCE($4, last_name),
    email = COALESCE($5, email),
    phone = COALESCE($6, phone),
    license_number = COALESCE($7, license_number),
    license_type = COALESCE($8, license_type),
    license_issue_date = COALESCE($9, license_issue_date),
    license_expiry_date = COALESCE($10, license_expiry_date),
    license_country = COALESCE($11, license_country),
    license_restrictions = COALESCE($12, license_restrictions),
    status = COALESCE($13, status),
    hire_date = COALESCE($14, hire_date),
    termination_date = COALESCE($15, termination_date),
    emergency_contact = COALESCE($16, emergency_contact),
    emergency_phone = COALESCE($17, emergency_phone),
    address = COALESCE($18, address),
    notes = COALESCE($19, notes),
    updated_at = NOW()
WHERE id = $1 AND drivers.tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING *;

-- name: SoftDeleteDriver :exec
UPDATE drivers SET
    deleted_at = NOW(),
    status = 'inactive',
    updated_at = NOW()
WHERE id = $1 AND drivers.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: ListDrivers :many
SELECT * FROM drivers
WHERE drivers.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::text IS NULL OR license_type = $2)
    AND ($3::text IS NULL OR status = $3)
    AND ($4::text IS NULL OR (first_name ILIKE '%' || $4 || '%' OR last_name ILIKE '%' || $4 || '%' OR license_number ILIKE '%' || $4 || '%' OR email ILIKE '%' || $4 || '%'))
    AND ($5::int IS NULL OR license_expiry_date <= NOW() + ($5 || ' days')::interval)
ORDER BY created_at DESC
LIMIT $6 OFFSET $7;

-- name: CountDrivers :one
SELECT COUNT(*) FROM drivers
WHERE drivers.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::text IS NULL OR license_type = $2)
    AND ($3::text IS NULL OR status = $3)
    AND ($4::text IS NULL OR (first_name ILIKE '%' || $4 || '%' OR last_name ILIKE '%' || $4 || '%' OR license_number ILIKE '%' || $4 || '%' OR email ILIKE '%' || $4 || '%'))
    AND ($5::int IS NULL OR license_expiry_date <= NOW() + ($5 || ' days')::interval);

-- name: GetAvailableDrivers :many
SELECT * FROM drivers
WHERE drivers.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND status = 'active'
    AND license_expiry_date > NOW()
    AND license_type = $2
ORDER BY hire_date ASC
LIMIT $3;

-- name: GetDriversWithExpiringLicenses :many
SELECT * FROM drivers
WHERE drivers.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND status = 'active'
    AND license_expiry_date <= NOW() + ($2 || ' days')::interval
    AND license_expiry_date > NOW()
ORDER BY license_expiry_date ASC
LIMIT $3;

-- name: GetDriverStats :one
SELECT
    COUNT(*) as total_drivers,
    COUNT(*) FILTER (WHERE status = 'active') as active_drivers,
    COUNT(*) FILTER (WHERE status = 'inactive') as inactive_drivers,
    COUNT(*) FILTER (WHERE status = 'suspended') as suspended_drivers,
    COUNT(*) FILTER (WHERE license_expiry_date <= NOW() + INTERVAL '30 days') as expiring_soon,
    COUNT(*) FILTER (WHERE license_expiry_date <= NOW()) as expired
FROM drivers
WHERE drivers.tenant_id = $1::uuid AND deleted_at IS NULL;