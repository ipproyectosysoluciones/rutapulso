-- Vehicle Document Queries for sqlc

-- name: CreateVehicleDocument :one
INSERT INTO vehicle_documents (
    id, tenant_id, vehicle_id, type, number, issue_date, expiry_date,
    issuing_entity, file_url, status, notes,
    created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5, $6, $7,
    $8, $9, $10, $11,
    NOW(), NOW()
) RETURNING *;

-- name: GetVehicleDocumentByID :one
SELECT * FROM vehicle_documents
WHERE id = $1 AND vehicle_documents.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetVehicleDocumentsByVehicleID :many
SELECT * FROM vehicle_documents
WHERE vehicle_id = $1 AND vehicle_documents.tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY type, expiry_date;

-- name: UpdateVehicleDocument :one
UPDATE vehicle_documents SET
    type = COALESCE($3, type),
    number = COALESCE($4, number),
    issue_date = COALESCE($5, issue_date),
    expiry_date = COALESCE($6, expiry_date),
    issuing_entity = COALESCE($7, issuing_entity),
    file_url = COALESCE($8, file_url),
    status = COALESCE($9, status),
    notes = COALESCE($10, notes),
    updated_at = NOW()
WHERE id = $1 AND vehicle_documents.tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING *;

-- name: SoftDeleteVehicleDocument :exec
UPDATE vehicle_documents SET
    deleted_at = NOW(),
    status = 'cancelled',
    updated_at = NOW()
WHERE id = $1 AND vehicle_documents.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetExpiringDocuments :many
SELECT d.*, v.license_plate, v.vin, v.brand, v.model
FROM vehicle_documents d
JOIN vehicles v ON d.vehicle_id = v.id
WHERE d.tenant_id = $1::uuid
    AND d.deleted_at IS NULL
    AND v.deleted_at IS NULL
    AND d.expiry_date <= NOW() + ($2 || ' days')::interval
    AND d.expiry_date > NOW()
    AND d.status IN ('valid', 'expiring')
ORDER BY d.expiry_date ASC
LIMIT $3;

-- name: GetExpiredDocuments :many
SELECT d.*, v.license_plate, v.vin, v.brand, v.model
FROM vehicle_documents d
JOIN vehicles v ON d.vehicle_id = v.id
WHERE d.tenant_id = $1::uuid
    AND d.deleted_at IS NULL
    AND v.deleted_at IS NULL
    AND d.expiry_date <= NOW()
    AND d.status IN ('valid', 'expiring')
ORDER BY d.expiry_date ASC
LIMIT $2;

-- name: UpdateDocumentStatuses :exec
UPDATE vehicle_documents SET
    status = CASE
        WHEN expiry_date <= NOW() THEN 'expired'
        WHEN expiry_date <= NOW() + INTERVAL '30 days' THEN 'expiring'
        ELSE 'valid'
    END,
    updated_at = NOW()
WHERE vehicle_documents.tenant_id = $1::uuid AND deleted_at IS NULL
    AND status != 'cancelled';