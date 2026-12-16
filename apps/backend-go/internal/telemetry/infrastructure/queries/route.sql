-- name: CreateRoute :one
INSERT INTO routes (
    id, tenant_id, fleet_id, name, description, waypoints, total_distance, estimated_duration
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8
) RETURNING id, tenant_id, fleet_id, name, description, waypoints, total_distance, estimated_duration,
    is_active, created_at, updated_at, deleted_at;

-- name: GetRouteByID :one
SELECT id, tenant_id, fleet_id, name, description, waypoints, total_distance, estimated_duration,
    is_active, created_at, updated_at, deleted_at
FROM routes
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetRoutesByFleetID :many
SELECT id, tenant_id, fleet_id, name, description, waypoints, total_distance, estimated_duration,
    is_active, created_at, updated_at, deleted_at
FROM routes
WHERE fleet_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY name ASC
LIMIT $3 OFFSET $4;


-- name: ListRoutes :many
SELECT id, tenant_id, fleet_id, name, description, waypoints, total_distance, estimated_duration,
    is_active, created_at, updated_at, deleted_at
FROM routes
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::boolean IS NULL OR is_active = $3)
    AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%')
ORDER BY name ASC
LIMIT $5 OFFSET $6;

-- name: CountRoutes :one
SELECT COUNT(*)
FROM routes
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::boolean IS NULL OR is_active = $3)
    AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%');

-- name: UpdateRoute :one
UPDATE routes SET
    fleet_id = COALESCE($3, fleet_id),
    name = COALESCE($4, name),
    description = COALESCE($5, description),
    waypoints = COALESCE($6, waypoints),
    total_distance = COALESCE($7, total_distance),
    estimated_duration = COALESCE($8, estimated_duration),
    is_active = COALESCE($9, is_active),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, fleet_id, name, description, waypoints, total_distance, estimated_duration,
    is_active, created_at, updated_at, deleted_at;

-- name: SoftDeleteRoute :exec
UPDATE routes SET
    deleted_at = NOW(),
    is_active = false,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

