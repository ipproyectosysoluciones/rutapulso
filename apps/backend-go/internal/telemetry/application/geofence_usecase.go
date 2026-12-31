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

// GeofenceUseCase handles geofence business logic
type GeofenceUseCase struct {
	repo           interfaces.GeofenceRepository
	deviceRepo     interfaces.DeviceRepository
	alertRepo      interfaces.AlertRepository
	eventPublisher interfaces.EventPublisher
}

// NewGeofenceUseCase creates a new geofence use case
func NewGeofenceUseCase(
	repo interfaces.GeofenceRepository,
	deviceRepo interfaces.DeviceRepository,
	alertRepo interfaces.AlertRepository,
	eventPublisher interfaces.EventPublisher,
) *GeofenceUseCase {
	return &GeofenceUseCase{
		repo:           repo,
		deviceRepo:     deviceRepo,
		alertRepo:      alertRepo,
		eventPublisher: eventPublisher,
	}
}

// CreateGeofence creates a new geofence
func (uc *GeofenceUseCase) CreateGeofence(ctx context.Context, input CreateGeofenceInput) (*domain.Geofence, error) {
	geofenceType, err := domain.ParseGeofenceType(input.Type)
	if err != nil {
		return nil, err
	}

	geofence, err := domain.NewGeofence(input.TenantID, input.Name, geofenceType)
	if err != nil {
		return nil, err
	}

	geofence.Description = input.Description
	geofence.FleetID = input.FleetID

	// Set geometry based on type
	switch geofenceType {
	case domain.GeofenceTypeCircle:
		if input.Center == nil || input.Radius <= 0 {
			return nil, shared.NewValidationError("GeofenceUseCase.CreateGeofence", "circle geofence requires center and radius", nil)
		}
		if err := geofence.SetCircle(*input.Center, input.Radius); err != nil {
			return nil, err
		}
	case domain.GeofenceTypePolygon:
		if len(input.Vertices) < 3 {
			return nil, shared.NewValidationError("GeofenceUseCase.CreateGeofence", "polygon geofence requires at least 3 vertices", nil)
		}
		if err := geofence.SetPolygon(input.Vertices); err != nil {
			return nil, err
		}
	case domain.GeofenceTypeCorridor:
		if input.RouteID == nil || input.Buffer <= 0 {
			return nil, shared.NewValidationError("GeofenceUseCase.CreateGeofence", "corridor geofence requires route_id and buffer", nil)
		}
		if err := geofence.SetCorridor(*input.RouteID, input.Buffer); err != nil {
			return nil, err
		}
	}

	// Add event types
	for _, eventStr := range input.EventTypes {
		event, err := domain.ParseGeofenceEvent(eventStr)
		if err == nil {
			geofence.AddEventType(event)
		}
	}

	if input.DwellTime > 0 {
		_ = geofence.SetDwellTime(input.DwellTime)
	}

	if input.SpeedLimit > 0 {
		_ = geofence.SetSpeedLimit(input.SpeedLimit)
	}

	if err := uc.repo.Create(ctx, geofence); err != nil {
		return nil, fmt.Errorf("create geofence: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.geofence.created", geofence)
	}

	return geofence, nil
}

// GetGeofence retrieves a geofence by ID
func (uc *GeofenceUseCase) GetGeofence(ctx context.Context, id uuid.UUID) (*domain.Geofence, error) {
	return uc.repo.GetByID(ctx, id)
}

// UpdateGeofence updates a geofence
func (uc *GeofenceUseCase) UpdateGeofence(ctx context.Context, id uuid.UUID, input UpdateGeofenceInput) (*domain.Geofence, error) {
	geofence, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if input.Name != "" {
		geofence.Name = input.Name
	}
	if input.Description != "" {
		geofence.Description = input.Description
	}
	if input.FleetID != nil {
		geofence.FleetID = input.FleetID
	}
	if input.IsActive != nil {
		geofence.IsActive = *input.IsActive
	}
	if input.SpeedLimit != nil {
		_ = geofence.SetSpeedLimit(*input.SpeedLimit)
	}
	if input.DwellTime != nil {
		_ = geofence.SetDwellTime(*input.DwellTime)
	}

	if len(input.EventTypes) > 0 {
		geofence.EventTypes = []domain.GeofenceEvent{}
		for _, eventStr := range input.EventTypes {
			event, err := domain.ParseGeofenceEvent(eventStr)
			if err == nil {
				geofence.AddEventType(event)
			}
		}
	}

	if input.Center != nil && input.Radius != nil {
		_ = geofence.SetCircle(*input.Center, *input.Radius)
	}
	if len(input.Vertices) > 0 {
		_ = geofence.SetPolygon(input.Vertices)
	}
	if input.RouteID != nil && input.Buffer != nil {
		_ = geofence.SetCorridor(*input.RouteID, *input.Buffer)
	}

	geofence.UpdatedAt = time.Now().UTC()

	if err := uc.repo.Update(ctx, geofence); err != nil {
		return nil, fmt.Errorf("update geofence: %w", err)
	}

	return geofence, nil
}

// DeleteGeofence soft deletes a geofence
func (uc *GeofenceUseCase) DeleteGeofence(ctx context.Context, id uuid.UUID) error {
	geofence, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	geofence.SoftDelete()

	if err := uc.repo.Update(ctx, geofence); err != nil {
		return fmt.Errorf("delete geofence: %w", err)
	}

	return nil
}

// ListGeofences lists geofences with filters
func (uc *GeofenceUseCase) ListGeofences(ctx context.Context, filter interfaces.GeofenceFilter, page shared.PageRequest) (*shared.PageResponse[domain.Geofence], error) {
	return uc.repo.List(ctx, filter, page)
}

// GetGeofencesByFleet gets geofences for a fleet
func (uc *GeofenceUseCase) GetGeofencesByFleet(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Geofence], error) {
	filter := interfaces.GeofenceFilter{
		FleetID: &fleetID,
	}
	return uc.repo.List(ctx, filter, page)
}

// GetActiveGeofences gets all active geofences for a tenant
func (uc *GeofenceUseCase) GetActiveGeofences(ctx context.Context, tenantID uuid.UUID) ([]domain.Geofence, error) {
	return uc.repo.GetActiveGeofences(ctx, tenantID)
}

// GetGeofencesContainingLocation gets geofences containing a location
func (uc *GeofenceUseCase) GetGeofencesContainingLocation(ctx context.Context, tenantID uuid.UUID, location domain.GPSLocation) ([]domain.Geofence, error) {
	return uc.repo.GetGeofencesContaining(ctx, tenantID, location)
}

// CheckLocationAgainstGeofences checks a location against all geofences
func (uc *GeofenceUseCase) CheckLocationAgainstGeofences(ctx context.Context, tenantID uuid.UUID, vehicleID uuid.UUID, location domain.GPSLocation) ([]domain.Geofence, error) {
	geofences, err := uc.repo.GetGeofencesContaining(ctx, tenantID, location)
	if err != nil {
		return nil, err
	}

	// Filter by event types
	var activeGeofences []domain.Geofence
	for _, g := range geofences {
		if !g.IsActive {
			continue
		}
		// Check if location is inside
		if g.ContainsLocation(location) {
			activeGeofences = append(activeGeofences, g)
		}
	}

	return activeGeofences, nil
}

// Input types
type CreateGeofenceInput struct {
	TenantID    uuid.UUID
	FleetID     *uuid.UUID
	Name        string
	Description string
	Type        string // circle, polygon, corridor
	Center      *domain.GPSLocation
	Radius      float64
	Vertices    []domain.GPSLocation
	RouteID     *uuid.UUID
	Buffer      float64
	EventTypes  []string // enter, exit, dwell, speeding
	DwellTime   int
	SpeedLimit  float64
}

type UpdateGeofenceInput struct {
	Name        string
	Description string
	FleetID     *uuid.UUID
	IsActive    *bool
	SpeedLimit  *float64
	DwellTime   *int
	EventTypes  []string
	Center      *domain.GPSLocation
	Radius      *float64
	Vertices    []domain.GPSLocation
	RouteID     *uuid.UUID
	Buffer      *float64
}
