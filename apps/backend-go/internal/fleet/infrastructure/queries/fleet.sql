-- Fleet Queries for sqlc

-- name: CreateFleet :one
INSERT INTO fleets (
    id, tenant_id, parent_id, name, description, code, country, timezone, currency,
    created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9,
    NOW(), NOW()
) RETURNING *;

-- name: GetFleetByID :one
SELECT * FROM fleets
WHERE id = $1 AND fleets.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetFleetByName :one
SELECT * FROM fleets
WHERE name = $1 AND fleets.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: UpdateFleet :one
UPDATE fleets SET
    parent_id = COALESCE($3, parent_id),
    name = COALESCE($4, name),
    description = COALESCE($5, description),
    code = COALESCE($6, code),
    country = COALESCE($7, country),
    timezone = COALESCE($8, timezone),
    currency = COALESCE($9, currency),
    is_active = COALESCE($10, is_active),
    updated_at = NOW()
WHERE id = $1 AND fleets.tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING *;

-- name: SoftDeleteFleet :exec
UPDATE fleets SET
    deleted_at = NOW(),
    is_active = FALSE,
    updated_at = NOW()
WHERE id = $1 AND fleets.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: ListFleets :many
SELECT * FROM fleets
WHERE fleets.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::boolean IS NULL OR is_active = $2)
    AND ($3::text IS NULL OR (name ILIKE '%' || $3 || '%' OR code ILIKE '%' || $3 || '%'))
ORDER BY name ASC
LIMIT $4 OFFSET $5;

-- name: GetFleetTree :many
WITH RECURSIVE fleet_tree AS (
    SELECT f.* FROM fleets f
    WHERE f.tenant_id = $1::uuid
        AND f.deleted_at IS NULL
        AND ($2::uuid IS NULL OR f.parent_id = $2)
    UNION ALL
    SELECT f.* FROM fleets f
    JOIN fleet_tree ft ON f.parent_id = ft.id
    WHERE f.tenant_id = $1::uuid AND f.deleted_at IS NULL
)
SELECT * FROM fleet_tree ORDER BY name ASC;

-- name: GetFleetsByCountry :many
SELECT * FROM fleets
WHERE fleets.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND country = $2
ORDER BY name ASC;