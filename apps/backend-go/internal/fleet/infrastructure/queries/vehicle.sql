-- Vehicle Queries for sqlc
-- name: CreateVehicle :one
INSERT INTO vehicles (
    id, tenant_id, fleet_id, vin, license_plate, license_plate_country,
    vehicle_type, brand, model, year, engine, transmission,
    tare_weight, payload_capacity, axle_config, status,
    odometer, engine_hours, fuel_type, color, notes,
    created_at, updated_at
) VALUES (
    $1, $2, $3, $4, $5, $6,
    $7, $8, $9, $10, $11, $12,
    $13, $14, $15, $16,
    $17, $18, $19, $20, $21,
    NOW(), NOW()
) RETURNING *;

-- name: GetVehicleByID :one
SELECT * FROM vehicles
WHERE id = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetVehicleByVIN :one
SELECT * FROM vehicles
WHERE vin = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: GetVehicleByLicensePlate :one
SELECT * FROM vehicles
WHERE license_plate = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: UpdateVehicle :one
UPDATE vehicles SET
    fleet_id = COALESCE($3, fleet_id),
    license_plate = COALESCE($4, license_plate),
    license_plate_country = COALESCE($5, license_plate_country),
    vehicle_type = COALESCE($6, vehicle_type),
    brand = COALESCE($7, brand),
    model = COALESCE($7, model),
    year = COALESCE($8, year),
    engine = COALESCE($9, engine),
    transmission = COALESCE($10, transmission),
    tare_weight = COALESCE($10, tare_weight),
    payload_capacity = COALESCE($11, payload_capacity),
    axle_config = COALESCE($12, axle_config),
    status = COALESCE($13, status),
    odometer = COALESCE($14, odometer),
    engine_hours = COALESCE($15, engine_hours),
    fuel_type = COALESCE($16, fuel_type),
    color = COALESCE($17, color),
    notes = COALESCE($18, notes),
    updated_at = NOW()
WHERE id = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING *;

-- name: SoftDeleteVehicle :exec
UPDATE vehicles SET
    deleted_at = NOW(),
    status = 'RETIRED',
    updated_at = NOW()
WHERE id = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL;

-- name: ListVehicles :many
SELECT * FROM vehicles
WHERE vehicles.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::text IS NULL OR vehicle_type = $3)
    AND ($4::text IS NULL OR status = $4)
    AND ($5::text IS NULL OR driver_id = $5)
    AND ($5::text IS NULL OR (driver_id IS NOT NULL) = $6::bool)
    AND ($7::text IS NULL OR (vin ILIKE '%' || $7 || '%' OR license_plate ILIKE '%' || $7 || '%' OR brand ILIKE '%' || $7 || '%' OR model ILIKE '%' || $7 || '%'))
    AND ($8::bigint IS NULL OR odometer >= $8)
    AND ($9::bigint IS NULL OR odometer <= $9)
ORDER BY created_at DESC
LIMIT $10 OFFSET $11;

-- name: CountVehicles :one
SELECT COUNT(*) FROM vehicles
WHERE vehicles.tenant_id = $1::uuid
    AND deleted_at IS NULL
    AND ($2::uuid IS NULL OR fleet_id = $2)
    AND ($3::text IS NULL OR vehicle_type = $3)
    AND ($4::text IS NULL OR status = $4)
    AND ($5::text IS NULL OR driver_id = $5)
    AND ($5::text IS NULL OR (driver_id IS NOT NULL) = $6::bool)
    AND ($7::text IS NULL OR (vin ILIKE '%' || $7 || '%' OR license_plate ILIKE '%' || $7 || '%' OR brand ILIKE '%' || $7 || '%' OR model ILIKE '%' || $7 || '%'))
    AND ($8::bigint IS NULL OR odometer >= $8)
    AND ($9::bigint IS NULL OR odometer <= $9);

-- name: ExistsByVIN :one
SELECT EXISTS(
    SELECT 1 FROM vehicles
    WHERE vin = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL
);

-- name: ExistsByLicensePlate :one
SELECT EXISTS(
    SELECT 1 FROM vehicles
    WHERE license_plate = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL
);

-- name: GetVehiclesByFleetID :many
SELECT * FROM vehicles
WHERE fleet_id = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;

-- name: GetVehicleByDriverID :one
SELECT v.* FROM vehicles v
JOIN vehicle_assignments a ON v.id = a.vehicle_id
WHERE a.driver_id = $1 AND a.status = 'ACTIVE'
    AND v.tenant_id = $2::uuid AND v.deleted_at IS NULL
    AND a.tenant_id = $2::uuid;

-- name: GetVehiclesNeedingMaintenance :many
SELECT v.* FROM vehicles v
WHERE v.tenant_id = $1::uuid
    AND v.deleted_at IS NULL
    AND v.status IN ('ACTIVE', 'AVAILABLE')
    AND (
        (v.odometer + 1000) >= (
            SELECT COALESCE(MAX(o.value), 0) + 10000
            FROM odometer_readings o
            WHERE o.vehicle_id = v.id
        )
        OR
        v.updated_at <= NOW() - INTERVAL '6 months'
    )
ORDER BY v.odometer DESC
LIMIT $2;

-- name: GetVehiclesWithExpiringDocuments :many
SELECT v.*, d.type as document_type, d.expiry_date
FROM vehicles v
JOIN vehicle_documents d ON v.id = d.vehicle_id
WHERE v.tenant_id = $1::uuid
    AND v.deleted_at IS NULL
    AND d.deleted_at IS NULL
    AND d.expiry_date <= NOW() + ($2 || ' days')::interval
    AND d.expiry_date > NOW()
ORDER BY d.expiry_date ASC
LIMIT $3;

-- name: UpdateVehicleOdometer :one
UPDATE vehicles SET
    odometer = $3,
    updated_at = NOW()
WHERE id = $1 AND vehicles.tenant_id = $2::uuid AND deleted_at IS NULL
RETURNING *;

-- name: GetVehicleWithAssignment :one
SELECT v.*, a.id as assignment_id, a.driver_id, a.start_date, a.start_odometer
FROM vehicles v
LEFT JOIN vehicle_assignments a ON v.id = a.vehicle_id AND a.status = 'ACTIVE'
WHERE v.id = $1 AND v.tenant_id = $2::uuid AND v.deleted_at IS NULL;

-- name: GetVehicleStats :one
SELECT
    COUNT(*) as total_vehicles,
    COUNT(*) FILTER (WHERE status = 'ACTIVE') as active_vehicles,
    COUNT(*) FILTER (WHERE status = 'IN_MAINTENANCE') as maintenance_vehicles,
    COUNT(*) FILTER (WHERE status = 'AVAILABLE') as available_vehicles,
    COUNT(*) FILTER (WHERE status = 'RETIRED') as retired_vehicles,
    AVG(odometer)::bigint as avg_odometer,
    MAX(odometer) as max_odometer
FROM vehicles
WHERE vehicles.tenant_id = $1::uuid AND deleted_at IS NULL;