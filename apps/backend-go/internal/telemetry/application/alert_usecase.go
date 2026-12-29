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

// AlertUseCase handles alert business logic
type AlertUseCase struct {
	repo           interfaces.AlertRepository
	eventPublisher interfaces.EventPublisher
}

// NewAlertUseCase creates a new alert use case
func NewAlertUseCase(
	repo interfaces.AlertRepository,
	eventPublisher interfaces.EventPublisher,
) *AlertUseCase {
	return &AlertUseCase{
		repo:           repo,
		eventPublisher: eventPublisher,
	}
}

// CreateAlert creates a new alert
func (uc *AlertUseCase) CreateAlert(ctx context.Context, input CreateAlertInput) (*domain.Alert, error) {
	severity, err := domain.ParseAlertSeverity(input.Severity)
	if err != nil {
		return nil, err
	}

	alert := domain.NewAlert(
		input.TenantID,
		input.Type,
		input.SubType,
		severity,
		input.Title,
		input.Message,
		input.Location,
	)

	alert.VehicleID = input.VehicleID
	alert.DeviceID = input.DeviceID
	alert.GeofenceID = input.GeofenceID
	alert.RouteID = input.RouteID
	alert.Metadata = input.Metadata

	if err := uc.repo.Create(ctx, alert); err != nil {
		return nil, fmt.Errorf("create alert: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.alert.triggered", alert)
	}

	return alert, nil
}

// GetAlert retrieves an alert by ID
func (uc *AlertUseCase) GetAlert(ctx context.Context, id uuid.UUID) (*domain.Alert, error) {
	return uc.repo.GetByID(ctx, id)
}

// AcknowledgeAlert acknowledges an alert
func (uc *AlertUseCase) AcknowledgeAlert(ctx context.Context, id uuid.UUID, userID uuid.UUID) (*domain.Alert, error) {
	alert, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := alert.Acknowledge(userID); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, alert); err != nil {
		return nil, fmt.Errorf("update alert: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.alert.acknowledged", map[string]interface{}{
			"alert_id":        id,
			"acknowledged_by": userID,
		})
	}

	return alert, nil
}

// ResolveAlert resolves an alert
func (uc *AlertUseCase) ResolveAlert(ctx context.Context, id uuid.UUID, userID uuid.UUID) (*domain.Alert, error) {
	alert, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := alert.Resolve(userID); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, alert); err != nil {
		return nil, fmt.Errorf("update alert: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.alert.resolved", map[string]interface{}{
			"alert_id":    id,
			"resolved_by": userID,
		})
	}

	return alert, nil
}

// DismissAlert dismisses an alert
func (uc *AlertUseCase) DismissAlert(ctx context.Context, id uuid.UUID, userID uuid.UUID) (*domain.Alert, error) {
	alert, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := alert.Dismiss(userID); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, alert); err != nil {
		return nil, fmt.Errorf("update alert: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.alert.dismissed", map[string]interface{}{
			"alert_id":     id,
			"dismissed_by": userID,
		})
	}

	return alert, nil
}

// GetAlert retrieves an alert by ID
func (uc *AlertUseCase) GetAlertByID(ctx context.Context, id uuid.UUID) (*domain.Alert, error) {
	return uc.repo.GetByID(ctx, id)
}

// ListAlerts lists alerts with filters
func (uc *AlertUseCase) ListAlerts(ctx context.Context, filter interfaces.AlertFilter, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error) {
	return uc.repo.List(ctx, filter, page)
}

// GetAlertsByVehicle gets alerts for a vehicle
func (uc *AlertUseCase) GetAlertsByVehicle(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error) {
	return uc.repo.GetByVehicleID(ctx, vehicleID, page)
}

// GetAlertsByDevice gets alerts for a device
func (uc *AlertUseCase) GetAlertsByDevice(ctx context.Context, deviceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error) {
	return uc.repo.GetByDeviceID(ctx, deviceID, page)
}

// GetAlertsByGeofence gets alerts for a geofence
func (uc *AlertUseCase) GetAlertsByGeofence(ctx context.Context, geofenceID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error) {
	return uc.repo.GetByGeofenceID(ctx, geofenceID, page)
}

// GetActiveAlerts gets all active alerts for a tenant
func (uc *AlertUseCase) GetActiveAlerts(ctx context.Context, tenantID uuid.UUID) ([]domain.Alert, error) {
	return uc.repo.GetActiveAlerts(ctx, tenantID)
}

// GetAlertsByStatus gets alerts by status
func (uc *AlertUseCase) GetAlertsByStatus(ctx context.Context, status domain.AlertStatus, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error) {
	return uc.repo.GetByStatus(ctx, status, page)
}

// GetAlertsBySeverity gets alerts by severity
func (uc *AlertUseCase) GetAlertsBySeverity(ctx context.Context, severity domain.AlertSeverity, page shared.PageRequest) (*shared.PageResponse[domain.Alert], error) {
	return uc.repo.GetBySeverity(ctx, severity, page)
}

// GetAlertsInRange gets alerts in a date range
func (uc *AlertUseCase) GetAlertsInRange(ctx context.Context, tenantID uuid.UUID, from, to time.Time) ([]domain.Alert, error) {
	return uc.repo.GetAlertsInRange(ctx, tenantID, from, to)
}

// CountAlertsByStatus counts alerts by status
func (uc *AlertUseCase) CountAlertsByStatus(ctx context.Context, status domain.AlertStatus) (int64, error) {
	return uc.repo.CountByStatus(ctx, status)
}

// Input types
type CreateAlertInput struct {
	TenantID   uuid.UUID
	VehicleID  *uuid.UUID
	DeviceID   *uuid.UUID
	GeofenceID *uuid.UUID
	RouteID    *uuid.UUID
	Type       string
	SubType    string
	Severity   string
	Title      string
	Message    string
	Location   *domain.GPSLocation
	Metadata   map[string]string
}
