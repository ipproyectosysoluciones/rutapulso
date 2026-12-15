-- name: CreateGeofence :one
INSERT INTO geofences (
    id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius,
    vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
) RETURNING id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at;

-- name: GetGeofenceByID :one
SELECT id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at
FROM geofences
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetGeofencesByFleetID :many
SELECT id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at
FROM geofences
WHERE fleet_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY name ASC
LIMIT $3 OFFSET $4;


-- name: GetActiveGeofences :many
SELECT id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at
FROM geofences
WHERE tenant_id = $1::uuid AND deleted_at IS NULL AND is_active = true
ORDER BY name ASC;

-- name: GetGeofencesContainingLocation :many
SELECT id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at
FROM geofences
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND is_active = true
    AND (
        (type = 'CIRCLE' AND center_lat IS NOT NULL AND center_lng IS NOT NULL
            AND ST_Distance(
                ST_MakePoint(center_lng, center_lat)::geography,
                ST_MakePoint($2, $3)::geography
            ) <= radius)
        OR (type = 'POLYGON' AND vertices IS NOT NULL
            AND ST_Contains(
                ST_GeomFromGeoJSON(vertices)::geometry,
                ST_MakePoint($2, $3)::geometry
            ))
    );

-- name: ListGeofences :many
SELECT id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at
FROM geofences
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::geofence_type IS NULL OR type = $3)
    AND ($4::boolean IS NULL OR is_active = $4)
    AND ($5::text IS NULL OR name ILIKE '%' || $5 || '%')
ORDER BY name ASC
LIMIT $6 OFFSET $7;

-- name: CountGeofences :one
SELECT COUNT(*)
FROM geofences
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::geofence_type IS NULL OR type = $3)
    AND ($4::boolean IS NULL OR is_active = $4)
    AND ($5::text IS NULL OR name ILIKE '%' || $5 || '%');

-- name: UpdateGeofence :one
UPDATE geofences SET
    fleet_id = COALESCE($3, fleet_id),
    name = COALESCE($4, name),
    description = COALESCE($5, description),
    type = COALESCE($6, type),
    center_lat = COALESCE($7, center_lat),
    center_lng = COALESCE($8, center_lng),
    radius = COALESCE($9, radius),
    vertices = COALESCE($10, vertices),
    route_id = COALESCE($11, route_id),
    buffer = COALESCE($12, buffer),
    speed_limit = COALESCE($13, speed_limit),
    is_active = COALESCE($14, is_active),
    event_types = COALESCE($15, event_types),
    dwell_time = COALESCE($16, dwell_time),
    metadata = COALESCE($17, metadata),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, fleet_id, name, description, type,
    center_lat, center_lng, radius, vertices, route_id, buffer,
    speed_limit, is_active, event_types, dwell_time, metadata,
    created_at, updated_at, deleted_at;

-- name: SoftDeleteGeofence :exec
UPDATE geofences SET
    deleted_at = NOW(),
    is_active = false,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

