package interfaces

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// DEVICE REPOSITORY
// =============================================================================

type DeviceRepository interface {
	Create(ctx context.Context, device *domain.Device) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Device, error)
	GetByDeviceID(ctx context.Context, deviceID domain.DeviceID) (*domain.Device, error)
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.Device, error)
	GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Device], error)
	Update(ctx context.Context, device *domain.Device) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter DeviceFilter, page shared.PageRequest) (*shared.PageResponse[domain.Device], error)
	GetOnlineDevices(ctx context.Context, tenantID uuid.UUID) ([]domain.Device, error)
	GetDevicesNeedingProvisioning(ctx context.Context, tenantID uuid.UUID) ([]domain.Device, error)
	UpdateLastSeen(ctx context.Context, deviceID uuid.UUID, location *domain.GPSLocation) error
	IncrementErrorCount(ctx context.Context, deviceID uuid.UUID, errMsg string) error
}

type DeviceFilter struct {
	FleetID     *uuid.UUID
	VehicleID   *uuid.UUID
	Type        *domain.DeviceType
	Status      *domain.DeviceStatus
	Search      string // device_id, name, imei
	OnlineOnly  *bool
	ErrorOnly   *bool
}

// =============================================================================
// GEOFENCE REPOSITORY
// =============================================================================

type GeofenceRepository interface {
	Create(ctx context.Context, geofence *domain.Geofence) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Geofence, error)
	GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Geofence], error)
	GetActiveGeofences(ctx context.Context, tenantID uuid.UUID) ([]domain.Geofence, error)
	GetGeofencesContaining(ctx context.Context, tenantID uuid.UUID, location domain.GPSLocation) ([]domain.Geofence, error)
	Update(ctx context.Context, geofence *domain.Geofence) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter GeofenceFilter, page shared.PageRequest) (*shared.PageResponse[domain.Geofence], error)
}

type GeofenceFilter struct {
	FleetID     *uuid.UUID
	Type        *domain.GeofenceType
	IsActive    *bool
	Search      string
}

// =============================================================================
// ROUTE REPOSITORY
// =============================================================================

type RouteRepository interface {
	Create(ctx context.Context, route *domain.Route) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Route, error)
	GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Route], error)
	Update(ctx context.Context, route *domain.Route) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter RouteFilter, page shared.PageRequest) (*shared.PageResponse[domain.Route], error)
}

type RouteFilter struct {
	FleetID   *uuid.UUID
	IsActive  *bool
	Search    string
}

// =============================================================================
// TRIP REPOSITORY
// =============================================================================

type TripRepository interface {
	Create(ctx context.Context, trip *domain.Trip) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Trip, error)
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error)
	GetByDriverID(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error)
	GetByRouteID(ctx context.Context, routeID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error)
	GetActiveTrip(ctx context.Context, vehicleID uuid.UUID) (*domain.Trip, error)
	Update(ctx context.Context, trip *domain.Trip) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter TripFilter, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error)
	GetTripsInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.Trip, error)
	GetTripStats(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) (*domain.TripStats, error)
}

type TripFilter struct {
	VehicleID  *uuid.UUID
	DriverID   *uuid.UUID
	RouteID    *uuid.UUID
	Status     *domain.TripStatus
	DateFrom   *time.Time
	DateTo     *time.Time
}

type TripStats struct {
	TotalTrips      int     `json:"total_trips"`
	TotalDistance   float64 `json:"total_distance"` // km
	TotalDuration   int64   `json:"total_duration"` // seconds
	TotalFuel       float64 `json:"total_fuel"`     // liters
	AvgSpeed        float64 `json:"avg_speed"`
	MaxSpeed        float64 `json:"max_speed"`
	TotalIdleTime   int64   `json:"total_idle_time"`
	TotalHarshEvents int    `json:"total_harsh_events"`
}

// =============================================================================
// TELEMETRY READING REPOSITORY
// =============================================================================

type TelemetryReadingRepository interface {
	Create(ctx context.Context, reading *domain.TelemetryReading) error
	CreateBatch(ctx context.Context, readings []*domain.TelemetryReading) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.TelemetryReading, error)
	GetByDeviceID(ctx context.Context, deviceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error)
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error)
	GetByType(ctx context.Context, deviceID uuid.UUID, readingType domain.ReadingType, page shared.PageRequest) (*shared.PageResponse[domain.TelemetryReading], error)
	GetInRange(ctx context.Context, deviceID uuid.UUID, from, to time.Time, readingTypes []domain.ReadingType) ([]domain.TelemetryReading, error)
	GetLatestByDeviceID(ctx context.Context, deviceID uuid.UUID) (*domain.TelemetryReading, error)
	GetLatestByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.TelemetryReading, error)
	GetLatestLocation(ctx context.Context, deviceID uuid.UUID) (*domain.GPSLocation, error)
	GetLocationsInRange(ctx context.Context, deviceID uuid.UUID, from, to time.Time) ([]domain.GPSLocation, error)
	CountByDeviceID(ctx context.Context, deviceID uuid.UUID, from, to time.Time) (int64, error)
	DeleteOldReadings(ctx context.Context, before time.Time) (int64, error)
}

type ReadingFilter struct {
	DeviceID     *uuid.UUID
	VehicleID    *uuid.UUID
	ReadingType  *domain.ReadingType
	From         *time.Time
	To           *time.Time
}

// =============================================================================
// ALERT REPOSITORY
// =============================================================================

type AlertRepository interface {
	Create(ctx context.Context, alert *domain.Alert) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Alert, error)
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error)
	GetByDeviceID(ctx context.Context, deviceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error)
	GetByGeofenceID(ctx context.Context, geofenceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error)
	GetByStatus(ctx context.Context, status domain.AlertStatus, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error)
	GetBySeverity(ctx context.Context, severity domain.AlertSeverity, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error)
	GetActiveAlerts(ctx context.Context, tenantID uuid.UUID) ([]domain.Alert, error)
	GetAlertsInRange(ctx context.Context, tenantID uuid.UUID, from, to time.Time) ([]domain.Alert, error)
	Update(ctx context.Context, alert *domain.Alert) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter AlertFilter, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error)
	CountByStatus(ctx context.Context, status domain.AlertStatus) (int64, error)
}

type AlertFilter struct {
	VehicleID  *uuid.UUID
	DeviceID   *uuid.UUID
	GeofenceID *uuid.UUID
	Type       *string
	SubType    *string
	Severity   *domain.AlertSeverity
	Status     *domain.AlertStatus
	From       *time.Time
	To         *time.Time
	Search     string
}

// =============================================================================
// DRIVING SCORE REPOSITORY
// =============================================================================

type DrivingScoreRepository interface {
	Create(ctx context.Context, score *domain.DrivingScore) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.DrivingScore, error)
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.DrivingScore], error)
	GetByDriverID(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.DrivingScore], error)
	GetLatestByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.DrivingScore, error)
	GetInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.DrivingScore, error)
	Update(ctx context.Context, score *domain.DrivingScore) error
	List(ctx context.Context, filter DrivingScoreFilter, page shared.PageRequest) (*shared.PageResponse[domain.DrivingScore], error)
}

type DrivingScoreFilter struct {
	VehicleID *uuid.UUID
	DriverID  *uuid.UUID
	From      *time.Time
	To        *time.Time
}

// =============================================================================
// EVENT PUBLISHER
// =============================================================================

type EventPublisher interface {
	Publish(ctx context.Context, eventType string, payload interface{}) error
	Subscribe(eventType string, handler func(ctx context.Context, payload interface{}) error) error
}

// Common events for telemetry:
// - "telemetry.device.provisioned"
// - "telemetry.device.online"
// - "telemetry.device.offline"
// - "telemetry.reading.received"
// - "telemetry.location.updated"
// - "telemetry.geofence.entered"
// - "telemetry.geofence.exited"
// - "telemetry.geofence.dwell"
// - "telemetry.geofence.speeding"
// - "telemetry.harsh_event.detected"
// - "telemetry.dtc.received"
// - "telemetry.trip.started"
// - "telemetry.trip.completed"
// - "telemetry.alert.triggered"
// - "telemetry.driving_score.calculated"