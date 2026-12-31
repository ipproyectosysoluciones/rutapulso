package application

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/interfaces"
)

// ReadingUseCase handles telemetry reading business logic
type ReadingUseCase struct {
	repo           interfaces.TelemetryReadingRepository
	deviceRepo     interfaces.DeviceRepository
	eventPublisher interfaces.EventPublisher
}

// NewReadingUseCase creates a new reading use case
func NewReadingUseCase(
	repo interfaces.TelemetryReadingRepository,
	deviceRepo interfaces.DeviceRepository,
	eventPublisher interfaces.EventPublisher,
) *ReadingUseCase {
	return &ReadingUseCase{
		repo:           repo,
		deviceRepo:     deviceRepo,
		eventPublisher: eventPublisher,
	}
}

// CreateReading creates a single telemetry reading
func (uc *ReadingUseCase) CreateReading(ctx context.Context, input CreateReadingInput) (*domain.TelemetryReading, error) {
	device, err := uc.deviceRepo.GetByDeviceID(ctx, input.DeviceID)
	if err != nil {
		return nil, fmt.Errorf("device not found: %w", err)
	}

	reading, err := domain.NewTelemetryReading(
		input.TenantID,
		device.ID,
		input.ReadingType,
		input.Value,
		input.StringValue,
		input.Location,
	)
	if err != nil {
		return nil, err
	}

	reading.VehicleID = device.VehicleID
	if input.Timestamp != (time.Time{}) {
		reading.Timestamp = input.Timestamp
	}
	reading.Metadata = input.Metadata

	if err := uc.repo.Create(ctx, reading); err != nil {
		return nil, fmt.Errorf("create reading: %w", err)
	}

	// Update device
	if input.Location != nil {
		device.RecordReading(input.Location)
	} else {
		now := time.Now().UTC()
		device.LastSeenAt = &now
		device.LastReadingAt = &now
		device.TotalReadings++
		device.UpdatedAt = now
	}
	_ = uc.deviceRepo.Update(ctx, device)

	return reading, nil
}

// CreateReadingsBatch creates multiple readings
func (uc *ReadingUseCase) CreateReadingsBatch(ctx context.Context, inputs []CreateReadingInput) error {
	readings := make([]*domain.TelemetryReading, 0, len(inputs))

	for _, input := range inputs {
		device, err := uc.deviceRepo.GetByDeviceID(ctx, input.DeviceID)
		if err != nil {
			continue
		}

		reading, err := domain.NewTelemetryReading(
			input.TenantID,
			device.ID,
			input.ReadingType,
			input.Value,
			input.StringValue,
			input.Location,
		)
		if err != nil {
			continue
		}

		reading.VehicleID = device.VehicleID
		if input.Timestamp != (time.Time{}) {
			reading.Timestamp = input.Timestamp
		}
		reading.Metadata = input.Metadata

		readings = append(readings, reading)
	}

	if len(readings) > 0 {
		if err := uc.repo.CreateBatch(ctx, readings); err != nil {
			return fmt.Errorf("create batch readings: %w", err)
		}
	}

	return nil
}

// GetReading retrieves a reading by ID
func (uc *ReadingUseCase) GetReading(ctx context.Context, id uuid.UUID) (*domain.TelemetryReading, error) {
	return uc.repo.GetByID(ctx, id)
}

// GetDeviceReadings gets readings for a device
func (uc *ReadingUseCase) GetDeviceReadings(ctx context.Context, deviceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error) {
	return uc.repo.GetByDeviceID(ctx, deviceID, page)
}

// GetVehicleReadings gets readings for a vehicle
func (uc *ReadingUseCase) GetVehicleReadings(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error) {
	return uc.repo.GetByVehicleID(ctx, vehicleID, page)
}

// GetDeviceReadingsByType gets readings by type for a device
func (uc *ReadingUseCase) GetDeviceReadingsByType(ctx context.Context, deviceID uuid.UUID, readingType domain.ReadingType, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error) {
	return uc.repo.GetByType(ctx, deviceID, readingType, page)
}

// GetLatestReading gets the latest reading for a device
func (uc *ReadingUseCase) GetLatestReading(ctx context.Context, deviceID uuid.UUID) (*domain.TelemetryReading, error) {
	return uc.repo.GetLatestByDeviceID(ctx, deviceID)
}

// GetLatestVehicleReading gets the latest reading for a vehicle
func (uc *ReadingUseCase) GetLatestVehicleReading(ctx context.Context, vehicleID uuid.UUID) (*domain.TelemetryReading, error) {
	return uc.repo.GetLatestByVehicleID(ctx, vehicleID)
}

// GetLatestLocation gets the latest location for a device
func (uc *ReadingUseCase) GetLatestLocation(ctx context.Context, deviceID uuid.UUID) (*domain.GPSLocation, error) {
	return uc.repo.GetLatestLocation(ctx, deviceID)
}

// GetVehicleLocation gets the latest location for a vehicle
func (uc *ReadingUseCase) GetVehicleLocation(ctx context.Context, vehicleID uuid.UUID) (*domain.GPSLocation, error) {
	return uc.repo.GetLatestLocation(ctx, vehicleID)
}

// GetLocationsInRange gets location history for a device
func (uc *ReadingUseCase) GetLocationsInRange(ctx context.Context, deviceID uuid.UUID, from, to time.Time) ([]domain.GPSLocation, error) {
	return uc.repo.GetLocationsInRange(ctx, deviceID, from, to)
}

// GetReadingsInRange gets readings in a time range
func (uc *ReadingUseCase) GetReadingsInRange(ctx context.Context, deviceID uuid.UUID, from, to time.Time, types []domain.ReadingType) ([]domain.TelemetryReading, error) {
	return uc.repo.GetInRange(ctx, deviceID, from, to, types)
}

// DeleteOldReadings deletes readings older than a date
func (uc *ReadingUseCase) DeleteOldReadings(ctx context.Context, before time.Time) (int64, error) {
	return uc.repo.DeleteOldReadings(ctx, before)
}

// CountReadings counts readings for a device
func (uc *ReadingUseCase) CountReadings(ctx context.Context, deviceID uuid.UUID, from, to time.Time) (int64, error) {
	return uc.repo.CountByDeviceID(ctx, deviceID, from, to)
}

// Input types
type CreateReadingInput struct {
	TenantID    uuid.UUID
	DeviceID    domain.DeviceID
	ReadingType domain.ReadingType
	Value       float64
	StringValue string
	Location    *domain.GPSLocation
	Timestamp   time.Time
	Metadata    map[string]string
}
