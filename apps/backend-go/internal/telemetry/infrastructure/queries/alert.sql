-- name: CreateAlert :one
INSERT INTO alerts (
    id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, metadata
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
) RETURNING id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at;

-- name: GetAlertByID :one
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE id = $1 AND tenant_id = $2::uuid;

-- name: GetAlertsByVehicleID :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE vehicle_id = $1 AND tenant_id = $2::uuid
ORDER BY triggered_at DESC
LIMIT $3 OFFSET $4;

-- name: GetAlertsByDeviceID :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE device_id = $1 AND tenant_id = $2::uuid
ORDER BY triggered_at DESC
LIMIT $3 OFFSET $4;

-- name: GetAlertsByGeofenceID :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE geofence_id = $1 AND tenant_id = $2::uuid
ORDER BY triggered_at DESC
LIMIT $3 OFFSET $4;

-- name: GetAlertsByStatus :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE status = $1 AND tenant_id = $2::uuid
ORDER BY triggered_at DESC
LIMIT $3 OFFSET $4;

-- name: GetAlertsBySeverity :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE severity = $1 AND tenant_id = $2::uuid
ORDER BY triggered_at DESC
LIMIT $3 OFFSET $4;

-- name: GetActiveAlerts :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE tenant_id = $1::uuid
    AND status IN ('ACTIVE', 'ACKNOWLEDGED')
ORDER BY triggered_at DESC
LIMIT $2;

-- name: GetAlertsInRange :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE tenant_id = $1::uuid
    AND triggered_at >= $2
    AND triggered_at <= $3
ORDER BY triggered_at DESC
LIMIT $4 OFFSET $5;

-- name: ListAlerts :many
SELECT id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at
FROM alerts
WHERE tenant_id = $1::uuid
    AND ($2::uuid IS NULL OR vehicle_id = $2)
    AND ($3::uuid IS NULL OR device_id = $3)
    AND ($4::uuid IS NULL OR geofence_id = $4)
    AND ($5::text IS NULL OR type = $5)
    AND ($6::text IS NULL OR sub_type = $6)
    AND ($7::alert_severity IS NULL OR severity = $7)
    AND ($8::alert_status IS NULL OR status = $8)
    AND ($9::timestamptz IS NULL OR triggered_at >= $9)
    AND ($10::timestamptz IS NULL OR triggered_at <= $10)
    AND ($11::text IS NULL OR title ILIKE '%' || $11 || '%' OR message ILIKE '%' || $11 || '%')
ORDER BY triggered_at DESC
LIMIT $12 OFFSET $13;

-- name: CountAlerts :one
SELECT COUNT(*)
FROM alerts
WHERE tenant_id = $1::uuid
    AND ($2::uuid IS NULL OR vehicle_id = $2)
    AND ($3::uuid IS NULL OR device_id = $3)
    AND ($4::uuid IS NULL OR geofence_id = $4)
    AND ($5::text IS NULL OR type = $5)
    AND ($6::text IS NULL OR sub_type = $6)
    AND ($7::alert_severity IS NULL OR severity = $7)
    AND ($8::alert_status IS NULL OR status = $8)
    AND ($9::timestamptz IS NULL OR triggered_at >= $9)
    AND ($10::timestamptz IS NULL OR triggered_at <= $10)
    AND ($11::text IS NULL OR title ILIKE '%' || $11 || '%' OR message ILIKE '%' || $11 || '%');

-- name: UpdateAlert :one
UPDATE alerts SET
    vehicle_id = COALESCE($3, vehicle_id),
    device_id = COALESCE($4, device_id),
    geofence_id = COALESCE($5, geofence_id),
    route_id = COALESCE($6, route_id),
    type = COALESCE($7, type),
    sub_type = COALESCE($8, sub_type),
    severity = COALESCE($9, severity),
    status = COALESCE($10, status),
    title = COALESCE($11, title),
    message = COALESCE($12, message),
    location_lat = COALESCE($13, location_lat),
    location_lng = COALESCE($14, location_lng),
    acknowledged_at = COALESCE($15, acknowledged_at),
    acknowledged_by = COALESCE($16, acknowledged_by),
    resolved_at = COALESCE($17, resolved_at),
    resolved_by = COALESCE($18, resolved_by),
    metadata = COALESCE($19, metadata),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid
RETURNING id, tenant_id, vehicle_id, device_id, geofence_id, route_id,
    type, sub_type, severity, status, title, message,
    location_lat, location_lng, triggered_at, acknowledged_at, acknowledged_by,
    resolved_at, resolved_by, metadata, created_at, updated_at;

-- name: SoftDeleteAlert :exec
DELETE FROM alerts
WHERE id = $1 AND tenant_id = $2::uuid;

-- name: CountAlertsByStatus :one
SELECT COUNT(*)
FROM alerts
WHERE tenant_id = $1::uuid AND status = $2;