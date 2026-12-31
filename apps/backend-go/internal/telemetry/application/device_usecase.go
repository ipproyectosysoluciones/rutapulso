package application

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/interfaces"
)

// DeviceUseCase handles device business logic
type DeviceUseCase struct {
	repo           interfaces.DeviceRepository
	readingRepo    interfaces.TelemetryReadingRepository
	geofenceRepo   interfaces.GeofenceRepository
	alertRepo      interfaces.AlertRepository
	eventPublisher interfaces.EventPublisher
}

// NewDeviceUseCase creates a new device use case
func NewDeviceUseCase(
	repo interfaces.DeviceRepository,
	readingRepo interfaces.TelemetryReadingRepository,
	geofenceRepo interfaces.GeofenceRepository,
	alertRepo interfaces.AlertRepository,
	eventPublisher interfaces.EventPublisher,
) *DeviceUseCase {
	return &DeviceUseCase{
		repo:           repo,
		readingRepo:    readingRepo,
		geofenceRepo:   geofenceRepo,
		alertRepo:      alertRepo,
		eventPublisher: eventPublisher,
	}
}

// CreateDevice creates a new device
func (uc *DeviceUseCase) CreateDevice(ctx context.Context, input CreateDeviceInput) (*domain.Device, error) {
	// Generate device ID if not provided
	deviceID := input.DeviceID
	if deviceID == "" {
		deviceID = domain.GenerateDeviceID()
	}

	deviceType, err := domain.ParseDeviceType(input.Type)
	if err != nil {
		return nil, err
	}

	device, err := domain.NewDevice(input.TenantID, deviceID, input.Name, deviceType)
	if err != nil {
		return nil, err
	}

	device.Description = input.Description
	device.FleetID = input.FleetID
	device.Protocol = input.Protocol
	if input.IMEI != "" {
		device.IMEI = input.IMEI
	}
	if input.ICCID != "" {
		device.ICCID = input.ICCID
	}
	if input.Config != nil {
		configJSON, _ := json.Marshal(input.Config)
		device.Config = configJSON
	}

	if err := uc.repo.Create(ctx, device); err != nil {
		return nil, fmt.Errorf("create device: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.device.provisioned", device)
	}

	return device, nil
}

// GetDevice retrieves a device by ID
func (uc *DeviceUseCase) GetDevice(ctx context.Context, id uuid.UUID) (*domain.Device, error) {
	return uc.repo.GetByID(ctx, id)
}

// GetDeviceByDeviceID retrieves a device by device ID
func (uc *DeviceUseCase) GetDeviceByDeviceID(ctx context.Context, deviceID domain.DeviceID) (*domain.Device, error) {
	return uc.repo.GetByDeviceID(ctx, deviceID)
}

// UpdateDevice updates a device
func (uc *DeviceUseCase) UpdateDevice(ctx context.Context, id uuid.UUID, input UpdateDeviceInput) (*domain.Device, error) {
	device, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if input.Name != "" {
		device.Name = input.Name
	}
	if input.Description != "" {
		device.Description = input.Description
	}
	if input.Protocol != "" {
		device.Protocol = input.Protocol
	}
	if input.IMEI != "" {
		device.IMEI = input.IMEI
	}
	if input.ICCID != "" {
		device.ICCID = input.ICCID
	}
	if input.FleetID != nil {
		device.FleetID = input.FleetID
	}
	if input.Config != nil {
		configJSON, _ := json.Marshal(input.Config)
		device.Config = configJSON
	}

	device.UpdatedAt = time.Now().UTC()

	if err := uc.repo.Update(ctx, device); err != nil {
		return nil, fmt.Errorf("update device: %w", err)
	}

	return device, nil
}

// DeleteDevice soft deletes a device
func (uc *DeviceUseCase) DeleteDevice(ctx context.Context, id uuid.UUID) error {
	device, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	device.SoftDelete()

	if err := uc.repo.Update(ctx, device); err != nil {
		return fmt.Errorf("delete device: %w", err)
	}

	return nil
}

// ListDevices lists devices with filters
func (uc *DeviceUseCase) ListDevices(ctx context.Context, filter interfaces.DeviceFilter, page shared.PageRequest) (*shared.PageResponse[domain.Device], error) {
	return uc.repo.List(ctx, filter, page)
}

// GetDevicesByFleet gets devices for a fleet
func (uc *DeviceUseCase) GetDevicesByFleet(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Device], error) {
	filter := interfaces.DeviceFilter{
		FleetID: &fleetID,
	}
	return uc.repo.List(ctx, filter, page)
}

// GetOnlineDevices gets all online devices
func (uc *DeviceUseCase) GetOnlineDevices(ctx context.Context, tenantID uuid.UUID) ([]domain.Device, error) {
	return uc.repo.GetOnlineDevices(ctx, tenantID)
}

// AssignVehicle assigns a vehicle to a device
func (uc *DeviceUseCase) AssignVehicle(ctx context.Context, deviceID, vehicleID uuid.UUID) error {
	device, err := uc.repo.GetByID(ctx, deviceID)
	if err != nil {
		return err
	}

	device.AssignToVehicle(vehicleID)

	if err := uc.repo.Update(ctx, device); err != nil {
		return fmt.Errorf("assign vehicle: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.device.vehicle_assigned", map[string]interface{}{
			"device_id":  deviceID,
			"vehicle_id": vehicleID,
		})
	}

	return nil
}

// UnassignVehicle removes vehicle assignment from a device
func (uc *DeviceUseCase) UnassignVehicle(ctx context.Context, deviceID uuid.UUID) error {
	device, err := uc.repo.GetByID(ctx, deviceID)
	if err != nil {
		return err
	}

	device.UnassignFromVehicle()

	if err := uc.repo.Update(ctx, device); err != nil {
		return fmt.Errorf("unassign vehicle: %w", err)
	}

	return nil
}

// UpdateDeviceStatus updates device status
func (uc *DeviceUseCase) UpdateDeviceStatus(ctx context.Context, id uuid.UUID, status domain.DeviceStatus) error {
	device, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	device.UpdateStatus(status)

	if err := uc.repo.Update(ctx, device); err != nil {
		return fmt.Errorf("update device status: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		eventType := "telemetry.device.offline"
		if status == domain.DeviceStatusOnline {
			eventType = "telemetry.device.online"
		}
		_ = uc.eventPublisher.Publish(ctx, eventType, map[string]interface{}{
			"device_id": id,
			"status":    status.String(),
		})
	}

	return nil
}

// UpdateFirmware updates device firmware version
func (uc *DeviceUseCase) UpdateFirmware(ctx context.Context, id uuid.UUID, version string) error {
	device, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	device.UpdateFirmware(version)

	if err := uc.repo.Update(ctx, device); err != nil {
		return fmt.Errorf("update firmware: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.device.firmware_updated", map[string]interface{}{
			"device_id":        id,
			"firmware_version": version,
		})
	}

	return nil
}

// UpdateConfig updates device configuration
func (uc *DeviceUseCase) UpdateConfig(ctx context.Context, id uuid.UUID, config map[string]interface{}) error {
	device, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	configJSON, _ := json.Marshal(config)
	device.UpdateConfig(configJSON)

	if err := uc.repo.Update(ctx, device); err != nil {
		return fmt.Errorf("update config: %w", err)
	}

	return nil
}

// RecordDeviceSeen updates last seen timestamp and location
func (uc *DeviceUseCase) RecordDeviceSeen(ctx context.Context, deviceID uuid.UUID, location *domain.GPSLocation) error {
	return uc.repo.UpdateLastSeen(ctx, deviceID, location)
}

// IncrementDeviceError increments error count
func (uc *DeviceUseCase) IncrementDeviceError(ctx context.Context, deviceID uuid.UUID, errMsg string) error {
	return uc.repo.IncrementErrorCount(ctx, deviceID, errMsg)
}

// ProcessTelemetryReading processes an incoming telemetry reading
func (uc *DeviceUseCase) ProcessTelemetryReading(ctx context.Context, input ProcessReadingInput) (*domain.TelemetryReading, error) {
	device, err := uc.repo.GetByDeviceID(ctx, input.DeviceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("DeviceUseCase.ProcessTelemetryReading", "device not found").
				WithDetail("device_id", input.DeviceID.String())
		}
		return nil, err
	}

	if !device.CanReceiveCommands() {
		return nil, shared.NewValidationError("DeviceUseCase.ProcessTelemetryReading", "device cannot receive readings", nil).
			WithDetail("device_status", device.Status.String())
	}

	// Create reading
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

	// Set vehicle ID if device has one
	reading.VehicleID = device.VehicleID

	// Save reading
	if err := uc.readingRepo.Create(ctx, reading); err != nil {
		return nil, fmt.Errorf("create reading: %w", err)
	}

	// Update device last seen
	if input.Location != nil {
		device.RecordReading(input.Location)
	} else {
		now := time.Now().UTC()
		device.LastSeenAt = &now
		device.LastReadingAt = &now
		device.TotalReadings++
		device.UpdatedAt = now
	}
	// Log error but continue.
	_ = uc.repo.Update(ctx, device)

	// Process geofences if location reading
	if input.Location != nil {
		go uc.checkGeofences(ctx, device, input.Location)
	}

	// Process DTC if present
	if input.ReadingType == domain.ReadingTypeDTC {
		go uc.processDTC(ctx, device, reading)
	}

	// Process harsh events
	if input.ReadingType == domain.ReadingTypeHarshEvent {
		go uc.processHarshEvent(ctx, device, reading)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.reading.received", reading)
	}

	// Publish location event
	if input.Location != nil {
		if uc.eventPublisher != nil {
			_ = uc.eventPublisher.Publish(ctx, "telemetry.location.updated", map[string]interface{}{
				"device_id":  device.ID,
				"vehicle_id": device.VehicleID,
				"location":   input.Location,
			})
		}
	}

	return reading, nil
}

// ProcessTelemetryReadingsBatch processes multiple readings
func (uc *DeviceUseCase) ProcessTelemetryReadingsBatch(ctx context.Context, readings []ProcessReadingInput) error {
	domainReadings := make([]*domain.TelemetryReading, len(readings))

	for i, input := range readings {
		device, err := uc.repo.GetByDeviceID(ctx, input.DeviceID)
		if err != nil {
			continue // Skip invalid devices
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
		domainReadings[i] = reading
	}

	if len(domainReadings) > 0 {
		// Filter out nil readings
		validReadings := make([]*domain.TelemetryReading, 0, len(domainReadings))
		for _, r := range domainReadings {
			if r != nil {
				validReadings = append(validReadings, r)
			}
		}

		if err := uc.readingRepo.CreateBatch(ctx, validReadings); err != nil {
			return fmt.Errorf("create batch readings: %w", err)
		}
	}

	return nil
}

// GetDeviceReadings gets readings for a device
func (uc *DeviceUseCase) GetDeviceReadings(ctx context.Context, deviceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error) {
	return uc.readingRepo.GetByDeviceID(ctx, deviceID, page)
}

// GetDeviceReadingsByType gets readings by type
func (uc *DeviceUseCase) GetDeviceReadingsByType(ctx context.Context, deviceID uuid.UUID, readingType domain.ReadingType, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error) {
	return uc.readingRepo.GetByType(ctx, deviceID, readingType, page)
}

// GetLatestLocation gets latest location for a device
func (uc *DeviceUseCase) GetLatestLocation(ctx context.Context, deviceID uuid.UUID) (*domain.GPSLocation, error) {
	return uc.readingRepo.GetLatestLocation(ctx, deviceID)
}

// GetVehicleLocation gets latest location for a vehicle
func (uc *DeviceUseCase) GetVehicleLocation(ctx context.Context, vehicleID uuid.UUID) (*domain.GPSLocation, error) {
	return uc.readingRepo.GetLatestLocation(ctx, vehicleID)
}

// Private methods

func (uc *DeviceUseCase) checkGeofences(ctx context.Context, device *domain.Device, location *domain.GPSLocation) {
	if !location.Valid() || device.VehicleID == nil {
		return
	}

	geofences, err := uc.geofenceRepo.GetGeofencesContaining(ctx, device.TenantID, *location)
	if err != nil {
		return
	}

	for _, geofence := range geofences {
		// Check if already alerted for this geofence/vehicle combo recently
		// In production, would use a cache or database check

		// Create ENTER alert
		alert := domain.NewAlert(
			device.TenantID,
			"geofence",
			"enter",
			domain.AlertSeverityInfo,
			fmt.Sprintf("Vehicle entered geofence: %s", geofence.Name),
			fmt.Sprintf("Vehicle %s entered geofence %s", *device.VehicleID, geofence.Name),
			location,
		)
		alert.VehicleID = device.VehicleID
		alert.DeviceID = &device.ID
		alert.GeofenceID = &geofence.ID

		if uc.alertRepo != nil {
			_ = uc.alertRepo.Create(ctx, alert)
		}

		// Publish event
		if uc.eventPublisher != nil {
			_ = uc.eventPublisher.Publish(ctx, "telemetry.geofence.entered", map[string]interface{}{
				"vehicle_id":  device.VehicleID,
				"device_id":   device.ID,
				"geofence_id": geofence.ID,
				"location":    location,
			})
		}
	}
}

func (uc *DeviceUseCase) processDTC(ctx context.Context, device *domain.Device, reading *domain.TelemetryReading) {
	if !reading.IsDTC() {
		return
	}

	alert := domain.NewAlert(
		device.TenantID,
		"dtc",
		reading.StringValue,
		domain.AlertSeverityWarning,
		fmt.Sprintf("DTC detected: %s", reading.StringValue),
		fmt.Sprintf("Vehicle %s reported DTC: %s", device.VehicleID, reading.StringValue),
		device.LastLocation,
	)
	alert.VehicleID = device.VehicleID
	alert.DeviceID = &device.ID
	alert.Metadata = map[string]string{
		"dtc_code": reading.StringValue,
	}

	if uc.alertRepo != nil {
		_ = uc.alertRepo.Create(ctx, alert)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.dtc.received", map[string]interface{}{
			"device_id":  device.ID,
			"vehicle_id": device.VehicleID,
			"dtc_code":   reading.StringValue,
			"timestamp":  reading.Timestamp,
		})
	}
}

func (uc *DeviceUseCase) processHarshEvent(ctx context.Context, device *domain.Device, reading *domain.TelemetryReading) {
	if !reading.IsHarshEvent() {
		return
	}

	severity := domain.AlertSeverityWarning
	if reading.Metadata != nil {
		if eventType, ok := reading.Metadata["event_type"]; ok {
			if het := domain.HarshEventType(eventType); het.Valid() {
				if het.Severity() >= 4 {
					severity = domain.AlertSeverityCritical
				}
			}
		}
	}

	alert := domain.NewAlert(
		device.TenantID,
		"harsh_event",
		reading.StringValue,
		severity,
		fmt.Sprintf("Harsh event detected: %s", reading.StringValue),
		fmt.Sprintf("Vehicle %s experienced harsh event: %s", device.VehicleID, reading.StringValue),
		device.LastLocation,
	)
	alert.VehicleID = device.VehicleID
	alert.DeviceID = &device.ID
	alert.Metadata = map[string]string{
		"event_type": reading.StringValue,
		"value":      fmt.Sprintf("%.2f", reading.Value),
	}

	if uc.alertRepo != nil {
		_ = uc.alertRepo.Create(ctx, alert)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.harsh_event.detected", map[string]interface{}{
			"device_id":  device.ID,
			"vehicle_id": device.VehicleID,
			"event_type": reading.StringValue,
			"value":      reading.Value,
			"severity":   severity.String(),
			"timestamp":  reading.Timestamp,
		})
	}
}

// Input types
type CreateDeviceInput struct {
	TenantID    uuid.UUID
	DeviceID    domain.DeviceID
	Name        string
	Description string
	Type        string
	Protocol    string
	FleetID     *uuid.UUID
	IMEI        string
	ICCID       string
	Config      map[string]interface{}
}

type UpdateDeviceInput struct {
	Name        string
	Description string
	Protocol    string
	IMEI        string
	ICCID       string
	FleetID     *uuid.UUID
	Config      map[string]interface{}
}

type ProcessReadingInput struct {
	TenantID    uuid.UUID
	DeviceID    domain.DeviceID
	ReadingType domain.ReadingType
	Value       float64
	StringValue string
	Location    *domain.GPSLocation
	Timestamp   time.Time
}
