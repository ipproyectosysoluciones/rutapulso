package postgres

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/interfaces"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// DeviceRepository implements interfaces.DeviceRepository
type DeviceRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewDeviceRepository creates a new device repository
func NewDeviceRepository(db *pgxpool.Pool) *DeviceRepository {
	return &DeviceRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.DeviceRepository = (*DeviceRepository)(nil)

func (r *DeviceRepository) Create(ctx context.Context, device *domain.Device) error {
	dbDevice := toDBDevice(device)
	_, err := r.queries.CreateDevice(ctx, infrastructure.CreateDeviceParams{
		ID:               dbDevice.ID,
		TenantID:         dbDevice.TenantID,
		FleetID:          dbDevice.FleetID,
		VehicleID:        dbDevice.VehicleID,
		DeviceID:         dbDevice.DeviceID,
		Name:             dbDevice.Name,
		Description:      dbDevice.Description,
		Type:             dbDevice.Type,
		Protocol:         dbDevice.Protocol,
		Status:           dbDevice.Status,
		Imei:             dbDevice.Imei,
		Iccid:            dbDevice.Iccid,
		FirmwareVersion:  dbDevice.FirmwareVersion,
		HardwareVersion:  dbDevice.HardwareVersion,
		Config:           dbDevice.Config,
	})
	if err != nil {
		return fmt.Errorf("create device: %w", err)
	}
	return nil
}

func (r *DeviceRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Device, error) {
	device, err := r.queries.GetDeviceByID(ctx, infrastructure.GetDeviceByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.DeviceRepository.GetByID", "device not found")
		}
		return nil, fmt.Errorf("get device by id: %w", err)
	}
	return toDomainDevice(&device), nil
}

func (r *DeviceRepository) GetByDeviceID(ctx context.Context, deviceID domain.DeviceID) (*domain.Device, error) {
	device, err := r.queries.GetDeviceByDeviceID(ctx, infrastructure.GetDeviceByDeviceIDParams{
		DeviceID: string(deviceID),
		Column2:  r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.DeviceRepository.GetByDeviceID", "device not found")
		}
		return nil, fmt.Errorf("get device by device id: %w", err)
	}
	return toDomainDevice(&device), nil
}

func (r *DeviceRepository) GetByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.Device, error) {
	device, err := r.queries.GetDeviceByVehicleID(ctx, infrastructure.GetDeviceByVehicleIDParams{
		VehicleID: pgtype.UUID{Bytes: vehicleID, Valid: true},
		Column2:   r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.DeviceRepository.GetByVehicleID", "device not found")
		}
		return nil, fmt.Errorf("get device by vehicle id: %w", err)
	}
	return toDomainDevice(&device), nil
}

func (r *DeviceRepository) GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Device], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	devices, err := r.queries.GetDevicesByFleetID(ctx, infrastructure.GetDevicesByFleetIDParams{
		FleetID: pgtype.UUID{Bytes: fleetID, Valid: true},
		Column2: r.getTenantID(ctx),
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get devices by fleet id: %w", err)
	}

	domainDevices := make([]domain.Device, len(devices))
	for i := range devices {
		domainDevices[i] = *toDomainDevice(&devices[i])
	}

	total, err := r.queries.CountDevicesByFleetID(ctx, infrastructure.CountDevicesByFleetIDParams{
		FleetID: pgtype.UUID{Bytes: fleetID, Valid: true},
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return nil, fmt.Errorf("count devices by fleet id: %w", err)
	}

	hasMore := int64(len(domainDevices)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Device]{
		Data:       domainDevices,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *DeviceRepository) Update(ctx context.Context, device *domain.Device) error {
	dbDevice := toDBDevice(device)
	_, err := r.queries.UpdateDevice(ctx, infrastructure.UpdateDeviceParams{
		ID:               dbDevice.ID,
		Column2:          dbDevice.TenantID,
		FleetID:          dbDevice.FleetID,
		VehicleID:        dbDevice.VehicleID,
		Name:             dbDevice.Name,
		Description:      dbDevice.Description,
		Status:           dbDevice.Status,
		Imei:             dbDevice.Imei,
		Iccid:            dbDevice.Iccid,
		FirmwareVersion:  dbDevice.FirmwareVersion,
		HardwareVersion:  dbDevice.HardwareVersion,
		Config:           dbDevice.Config,
		LastSeenAt:       dbDevice.LastSeenAt,
		LastLocationLat:  dbDevice.LastLocationLat,
		LastLocationLng:  dbDevice.LastLocationLng,
		LastReadingAt:    dbDevice.LastReadingAt,
		TotalReadings:    dbDevice.TotalReadings,
		ErrorCount:       dbDevice.ErrorCount,
		LastError:        dbDevice.LastError,
	})
	if err != nil {
		return fmt.Errorf("update device: %w", err)
	}
	return nil
}

func (r *DeviceRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteDevice(ctx, infrastructure.SoftDeleteDeviceParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete device: %w", err)
	}
	return nil
}

func (r *DeviceRepository) List(ctx context.Context, filter interfaces.DeviceFilter, page shared.PageRequest) (*shared.PageResponse[domain.Device], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	var fleetID uuid.UUID
	if filter.FleetID != nil {
		fleetID = *filter.FleetID
	} else {
		fleetID = uuid.UUID{}  // 
	}

	var vehicleID uuid.UUID
	if filter.VehicleID != nil {
		vehicleID = *filter.VehicleID
	} else {
		vehicleID = uuid.UUID{}  // 
	}

	var deviceType infrastructure.DeviceType
	if filter.Type != nil {
		deviceType = infrastructure.DeviceType(*filter.Type)
	}

	var deviceStatus infrastructure.DeviceStatus
	if filter.Status != nil {
		deviceStatus = infrastructure.DeviceStatus(*filter.Status)
	}

	var onlineOnly bool
	if filter.OnlineOnly != nil {
		onlineOnly = *filter.OnlineOnly
	}

	var errorOnly bool
	if filter.ErrorOnly != nil {
		errorOnly = *filter.ErrorOnly
	}

	devices, err := r.queries.ListDevices(ctx, infrastructure.ListDevicesParams{
		Column1: r.getTenantID(ctx),
		Column2: fleetID,
		Column3: vehicleID,
		Column4: deviceType,
		Column5: deviceStatus,
		Column6: filter.Search,
		Column7: onlineOnly,
		Column8: errorOnly,
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list devices: %w", err)
	}

	domainDevices := make([]domain.Device, len(devices))
	for i := range devices {
		domainDevices[i] = *toDomainDevice(&devices[i])
	}

	total, err := r.queries.CountDevices(ctx, infrastructure.CountDevicesParams{
		Column1: r.getTenantID(ctx),
		Column2: fleetID,
		Column3: vehicleID,
		Column4: deviceType,
		Column5: deviceStatus,
		Column6: filter.Search,
		Column7: onlineOnly,
		Column8: errorOnly,
	})
	if err != nil {
		return nil, fmt.Errorf("count devices: %w", err)
	}

	hasMore := int64(len(domainDevices)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Device]{
		Data:       domainDevices,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *DeviceRepository) GetOnlineDevices(ctx context.Context, tenantID uuid.UUID) ([]domain.Device, error) {
	devices, err := r.queries.GetOnlineDevices(ctx, tenantID)
	if err != nil {
		return nil, fmt.Errorf("get online devices: %w", err)
	}

	domainDevices := make([]domain.Device, len(devices))
	for i := range devices {
		domainDevices[i] = *toDomainDevice(&devices[i])
	}
	return domainDevices, nil
}

func (r *DeviceRepository) GetDevicesNeedingProvisioning(ctx context.Context, tenantID uuid.UUID) ([]domain.Device, error) {
	devices, err := r.queries.GetDevicesNeedingProvisioning(ctx, tenantID)
	if err != nil {
		return nil, fmt.Errorf("get devices needing provisioning: %w", err)
	}

	domainDevices := make([]domain.Device, len(devices))
	for i := range devices {
		domainDevices[i] = *toDomainDevice(&devices[i])
	}
	return domainDevices, nil
}

func (r *DeviceRepository) UpdateLastSeen(ctx context.Context, deviceID uuid.UUID, location *domain.GPSLocation) error {
	var lat, lng pgtype.Float8
	if location != nil {
		lat = pgtype.Float8{Float64: location.Latitude, Valid: true}
		lng = pgtype.Float8{Float64: location.Longitude, Valid: true}
	} else {
		lat = pgtype.Float8{Valid: false}
		lng = pgtype.Float8{Valid: false}
	}

	err := r.queries.UpdateDeviceLastSeen(ctx, infrastructure.UpdateDeviceLastSeenParams{
		ID:             deviceID,
		Column2:        r.getTenantID(ctx),
		LastLocationLat: lat,
		LastLocationLng: lng,
	})
	if err != nil {
		return fmt.Errorf("update device last seen: %w", err)
	}
	return nil
}

func (r *DeviceRepository) IncrementErrorCount(ctx context.Context, deviceID uuid.UUID, errMsg string) error {
	err := r.queries.IncrementDeviceError(ctx, infrastructure.IncrementDeviceErrorParams{
		ID:        deviceID,
		Column2:   r.getTenantID(ctx),
		LastError: pgtype.Text{String: errMsg, Valid: errMsg != ""},
	})
	if err != nil {
		return fmt.Errorf("increment device error: %w", err)
	}
	return nil
}

func (r *DeviceRepository) AssignVehicle(ctx context.Context, deviceID uuid.UUID, vehicleID uuid.UUID) error {
	err := r.queries.AssignVehicleToDevice(ctx, infrastructure.AssignVehicleToDeviceParams{
		ID:         deviceID,
		Column2:    r.getTenantID(ctx),
		VehicleID:  pgtype.UUID{Bytes: vehicleID, Valid: true},
	})
	if err != nil {
		return fmt.Errorf("assign vehicle to device: %w", err)
	}
	return nil
}

func (r *DeviceRepository) UnassignVehicle(ctx context.Context, deviceID uuid.UUID) error {
	err := r.queries.UnassignVehicleFromDevice(ctx, infrastructure.UnassignVehicleFromDeviceParams{
		ID:      deviceID,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("unassign vehicle from device: %w", err)
	}
	return nil
}

// Helper functions
func (r *DeviceRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// timePtrFromNull converts pgtype.Timestamptz to *time.Time
func timePtrFromNull(nt pgtype.Timestamptz) *time.Time {
	if !nt.Valid {
		return nil
	}
	return &nt.Time
}

// Conversion helpers
func toDBDevice(d *domain.Device) *infrastructure.Device {
	var pgFleetID, pgVehicleID pgtype.UUID
	if d.FleetID != nil {
		pgFleetID = pgtype.UUID{Bytes: *d.FleetID, Valid: true}
	} else {
		pgFleetID = pgtype.UUID{Valid: false}
	}
	if d.VehicleID != nil {
		pgVehicleID = pgtype.UUID{Bytes: *d.VehicleID, Valid: true}
	} else {
		pgVehicleID = pgtype.UUID{Valid: false}
	}

	var pgConfig []byte
	if d.Config != nil {
		pgConfig, _ = json.Marshal(d.Config)
	}

	var pgLastSeenAt, pgLastReadingAt pgtype.Timestamptz
	if d.LastSeenAt != nil {
		pgLastSeenAt = pgtype.Timestamptz{Time: *d.LastSeenAt, Valid: true}
	} else {
		pgLastSeenAt = pgtype.Timestamptz{Valid: false}
	}
	if d.LastReadingAt != nil {
		pgLastReadingAt = pgtype.Timestamptz{Time: *d.LastReadingAt, Valid: true}
	} else {
		pgLastReadingAt = pgtype.Timestamptz{Valid: false}
	}

	var pgLastLocationLat, pgLastLocationLng pgtype.Float8
	if d.LastLocation != nil {
		pgLastLocationLat = pgtype.Float8{Float64: d.LastLocation.Latitude, Valid: true}
		pgLastLocationLng = pgtype.Float8{Float64: d.LastLocation.Longitude, Valid: true}
	} else {
		pgLastLocationLat = pgtype.Float8{Valid: false}
		pgLastLocationLng = pgtype.Float8{Valid: false}
	}

	return &infrastructure.Device{
		ID:                d.ID,
		TenantID:          d.TenantID,
		FleetID:           pgFleetID,
		VehicleID:         pgVehicleID,
		DeviceID:          d.DeviceID.String(),
		Name:              d.Name,
		Description:       pgtype.Text{String: d.Description, Valid: d.Description != ""},
		Type:              infrastructure.DeviceType(d.Type),
		Protocol:          d.Protocol,
		Status:            infrastructure.DeviceStatus(d.Status),
		Imei:              pgtype.Text{String: d.IMEI, Valid: d.IMEI != ""},
		Iccid:             pgtype.Text{String: d.ICCID, Valid: d.ICCID != ""},
		FirmwareVersion:   pgtype.Text{String: d.FirmwareVersion, Valid: d.FirmwareVersion != ""},
		HardwareVersion:   pgtype.Text{String: d.HardwareVersion, Valid: d.HardwareVersion != ""},
		Config:            pgConfig,
		LastSeenAt:        pgLastSeenAt,
		LastLocationLat:   pgLastLocationLat,
		LastLocationLng:   pgLastLocationLng,
		LastReadingAt:     pgLastReadingAt,
		TotalReadings:     d.TotalReadings,
		ErrorCount:        d.ErrorCount,
		LastError:         pgtype.Text{String: d.LastError, Valid: d.LastError != ""},
	}
}

func toDomainDevice(d *infrastructure.Device) *domain.Device {
	if d == nil {
		return nil
	}

	var fleetID, vehicleID *uuid.UUID
	if d.FleetID.Valid {
		fid := uuid.UUID(d.FleetID.Bytes)
		fleetID = &fid
	}
	if d.VehicleID.Valid {
		vid := uuid.UUID(d.VehicleID.Bytes)
		vehicleID = &vid
	}

	var lastSeenAt, lastReadingAt *time.Time
	if d.LastSeenAt.Valid {
		lsa := d.LastSeenAt.Time
		lastSeenAt = &lsa
	}
	if d.LastReadingAt.Valid {
		lra := d.LastReadingAt.Time
		lastReadingAt = &lra
	}

	var lastLocation *domain.GPSLocation
	if d.LastLocationLat.Valid && d.LastLocationLng.Valid {
		lastLocation = &domain.GPSLocation{
			Latitude:  d.LastLocationLat.Float64,
			Longitude: d.LastLocationLng.Float64,
		}
	}

	var config json.RawMessage
	if d.Config != nil {
		config = json.RawMessage(d.Config)
	}

	deviceID, _ := domain.ParseDeviceID(d.DeviceID)

	return &domain.Device{
		ID:              d.ID,
		TenantID:        d.TenantID,
		FleetID:         fleetID,
		VehicleID:       vehicleID,
		DeviceID:        deviceID,
		Name:            d.Name,
		Description:     d.Description.String,
		Type:            domain.DeviceType(d.Type),
		Protocol:        d.Protocol,
		Status:          domain.DeviceStatus(d.Status),
		IMEI:            d.Imei.String,
		ICCID:           d.Iccid.String,
		FirmwareVersion: d.FirmwareVersion.String,
		HardwareVersion: d.HardwareVersion.String,
		Config:          config,
		LastSeenAt:      lastSeenAt,
		LastLocation:    lastLocation,
		LastReadingAt:   lastReadingAt,
		TotalReadings:   d.TotalReadings,
		ErrorCount:      d.ErrorCount,
		LastError:       d.LastError.String,
		CreatedAt:       d.CreatedAt,
		UpdatedAt:       d.UpdatedAt,
		DeletedAt:       timePtrFromNull(d.DeletedAt),
	}
}