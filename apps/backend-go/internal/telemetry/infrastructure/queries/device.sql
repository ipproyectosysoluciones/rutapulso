-- name: CreateDevice :one
INSERT INTO devices (
    id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
) RETURNING id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at;

-- name: GetDeviceByID :one
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetDeviceByDeviceID :one
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE device_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetDeviceByVehicleID :one
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE vehicle_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetDevicesByFleetID :many
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE fleet_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;

-- name: CountDevicesByFleetID :one
SELECT COUNT(*)
FROM devices
WHERE fleet_id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: ListDevices :many
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::uuid IS NULL OR vehicle_id = $3)
    AND ($4::device_type IS NULL OR type = $4)
    AND ($5::device_status IS NULL OR status = $5)
    AND ($6::text IS NULL OR device_id ILIKE '%' || $6 || '%' OR name ILIKE '%' || $6 || '%' OR imei ILIKE '%' || $6 || '%')
    AND ($7::boolean IS NULL OR (status = 'ONLINE' AND last_seen_at > NOW() - INTERVAL '10 minutes') = $7)
    AND ($8::boolean IS NULL OR (error_count > 0) = $8)
ORDER BY created_at DESC
LIMIT $9 OFFSET $10;

-- name: CountDevices :one
SELECT COUNT(*)
FROM devices
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::uuid IS NULL OR vehicle_id = $3)
    AND ($4::device_type IS NULL OR type = $4)
    AND ($5::device_status IS NULL OR status = $5)
    AND ($6::text IS NULL OR device_id ILIKE '%' || $6 || '%' OR name ILIKE '%' || $6 || '%' OR imei ILIKE '%' || $6 || '%')
    AND ($7::boolean IS NULL OR (status = 'ONLINE' AND last_seen_at > NOW() - INTERVAL '10 minutes') = $7)
    AND ($8::boolean IS NULL OR (error_count > 0) = $8);

-- name: GetOnlineDevices :many
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND status = 'ONLINE'
    AND last_seen_at > NOW() - INTERVAL '10 minutes'
ORDER BY last_seen_at DESC;

-- name: GetDevicesNeedingProvisioning :many
SELECT id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at
FROM devices
WHERE tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND status = 'PROVISIONING'
ORDER BY created_at ASC;

-- name: UpdateDevice :one
UPDATE devices SET
    fleet_id = COALESCE($3, fleet_id),
    vehicle_id = COALESCE($4, vehicle_id),
    name = COALESCE($5, name),
    description = COALESCE($6, description),
    type = COALESCE($5, type),
    protocol = COALESCE($6, protocol),
    status = COALESCE($7, status),
    imei = COALESCE($8, imei),
    iccid = COALESCE($9, iccid),
    firmware_version = COALESCE($10, firmware_version),
    hardware_version = COALESCE($11, hardware_version),
    config = COALESCE($12, config),
    last_seen_at = COALESCE($13, last_seen_at),
    last_location_lat = COALESCE($14, last_location_lat),
    last_location_lng = COALESCE($15, last_location_lng),
    last_reading_at = COALESCE($16, last_reading_at),
    total_readings = COALESCE($17, total_readings),
    error_count = COALESCE($18, error_count),
    last_error = COALESCE($19, last_error),
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING id, tenant_id, fleet_id, vehicle_id, device_id, name, description, type, protocol, status,
    imei, iccid, firmware_version, hardware_version, config, last_seen_at, last_location_lat, last_location_lng,
    last_reading_at, total_readings, error_count, last_error, created_at, updated_at, deleted_at;

-- name: SoftDeleteDevice :exec
UPDATE devices SET
    deleted_at = NOW(),
    status = 'DECOMMISSIONED',
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: UpdateDeviceLastSeen :exec
UPDATE devices SET
    last_seen_at = NOW(),
    last_location_lat = $3,
    last_location_lng = $4,
    last_reading_at = NOW(),
    total_readings = total_readings + 1,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: IncrementDeviceError :exec
UPDATE devices SET
    error_count = error_count + 1,
    last_error = $3,
    status = 'ERROR',
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: AssignVehicleToDevice :exec
UPDATE devices SET
    vehicle_id = $3,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: UnassignVehicleFromDevice :exec
UPDATE devices SET
    vehicle_id = NULL,
    updated_at = NOW()
WHERE id = $1 AND tenant_id = $2::uuid AND deleted_at IS NULL;