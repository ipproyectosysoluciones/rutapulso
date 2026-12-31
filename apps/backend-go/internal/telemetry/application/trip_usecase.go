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

// TripUseCase handles trip business logic
type TripUseCase struct {
	repo           interfaces.TripRepository
	readingRepo    interfaces.TelemetryReadingRepository
	deviceRepo     interfaces.DeviceRepository
	eventPublisher interfaces.EventPublisher
}

// NewTripUseCase creates a new trip use case
func NewTripUseCase(
	repo interfaces.TripRepository,
	readingRepo interfaces.TelemetryReadingRepository,
	deviceRepo interfaces.DeviceRepository,
	eventPublisher interfaces.EventPublisher,
) *TripUseCase {
	return &TripUseCase{
		repo:           repo,
		readingRepo:    readingRepo,
		deviceRepo:     deviceRepo,
		eventPublisher: eventPublisher,
	}
}

// CreateTrip creates a new trip
func (uc *TripUseCase) CreateTrip(ctx context.Context, input CreateTripInput) (*domain.Trip, error) {
	// Validate vehicle exists
	device, err := uc.deviceRepo.GetByID(ctx, input.VehicleID)
	if err != nil {
		return nil, fmt.Errorf("vehicle not found: %w", err)
	}

	if device.VehicleID == nil {
		return nil, shared.NewValidationError("TripUseCase.CreateTrip", "device not assigned to vehicle", nil)
	}

	startLocation, err := domain.NewGPSLocation(input.StartLat, input.StartLng)
	if err != nil {
		return nil, err
	}

	trip, err := domain.NewTrip(input.TenantID, input.VehicleID, input.Name, startLocation)
	if err != nil {
		return nil, err
	}

	trip.RouteID = input.RouteID
	trip.DriverID = input.DriverID

	if err := uc.repo.Create(ctx, trip); err != nil {
		return nil, fmt.Errorf("create trip: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.trip.started", trip)
	}

	return trip, nil
}

// GetTrip retrieves a trip by ID
func (uc *TripUseCase) GetTrip(ctx context.Context, id uuid.UUID) (*domain.Trip, error) {
	return uc.repo.GetByID(ctx, id)
}

// StartTrip starts a trip
func (uc *TripUseCase) StartTrip(ctx context.Context, id uuid.UUID) (*domain.Trip, error) {
	trip, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := trip.Start(); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, trip); err != nil {
		return nil, fmt.Errorf("update trip: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.trip.started", trip)
	}

	return trip, nil
}

// CompleteTrip completes a trip
func (uc *TripUseCase) CompleteTrip(ctx context.Context, id uuid.UUID, input CompleteTripInput) (*domain.Trip, error) {
	trip, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	endLocation, err := domain.NewGPSLocation(input.EndLat, input.EndLng)
	if err != nil {
		return nil, err
	}

	if err := trip.Complete(endLocation, input.Distance, input.FuelConsumed, input.IdleTime, input.HarshEvents); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, trip); err != nil {
		return nil, fmt.Errorf("update trip: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.trip.completed", trip)
	}

	return trip, nil
}

// CancelTrip cancels a trip
func (uc *TripUseCase) CancelTrip(ctx context.Context, id uuid.UUID, reason string) (*domain.Trip, error) {
	trip, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := trip.Cancel(reason); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, trip); err != nil {
		return nil, fmt.Errorf("update trip: %w", err)
	}

	return trip, nil
}

// GetTrip retrieves a trip by ID with full details
func (uc *TripUseCase) GetTripDetails(ctx context.Context, id uuid.UUID) (*domain.Trip, error) {
	trip, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Get next due from schedules
	// TODO: Implement proper next due calculation

	return trip, nil
}

// ListTrips lists trips with filters
func (uc *TripUseCase) ListTrips(ctx context.Context, filter interfaces.TripFilter, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error) {
	return uc.repo.List(ctx, filter, page)
}

// GetTripsByVehicle gets trips for a vehicle
func (uc *TripUseCase) GetTripsByVehicle(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error) {
	return uc.repo.GetByVehicleID(ctx, vehicleID, page)
}

// GetTripsByDriver gets trips for a driver
func (uc *TripUseCase) GetTripsByDriver(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Trip], error) {
	return uc.repo.GetByDriverID(ctx, driverID, page)
}

// GetActiveTrip gets the active trip for a vehicle
func (uc *TripUseCase) GetActiveTrip(ctx context.Context, vehicleID uuid.UUID) (*domain.Trip, error) {
	return uc.repo.GetActiveTrip(ctx, vehicleID)
}

// GetTripStats gets statistics for trips
func (uc *TripUseCase) GetTripStats(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) (*domain.TripStats, error) {
	return uc.repo.GetTripStats(ctx, vehicleID, from, to)
}

// GetTripsInRange gets trips in a date range
func (uc *TripUseCase) GetTripsInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.Trip, error) {
	return uc.repo.GetTripsInRange(ctx, vehicleID, from, to)
}

// Input types
type CreateTripInput struct {
	TenantID  uuid.UUID
	VehicleID uuid.UUID
	DriverID  *uuid.UUID
	RouteID   *uuid.UUID
	Name      string
	StartLat  float64
	StartLng  float64
}

type CompleteTripInput struct {
	EndLat       float64
	EndLng       float64
	Distance     float64
	FuelConsumed float64
	IdleTime     int64
	HarshEvents  int
}
