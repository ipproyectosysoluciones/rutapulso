package interfaces

import (
	"context"
	"time"

	"github.com/google/uuid"
	fleetdomain "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// WORK ORDER REPOSITORY
// =============================================================================

type WorkOrderRepository interface {
	// Create creates a new work order
	Create(ctx context.Context, wo *domain.WorkOrder) error

	// GetByID retrieves a work order by ID
	GetByID(ctx context.Context, id uuid.UUID) (*domain.WorkOrder, error)

	// GetByNumber retrieves a work order by work order number
	GetByNumber(ctx context.Context, number domain.WorkOrderNumber) (*domain.WorkOrder, error)

	// Update updates an existing work order
	Update(ctx context.Context, wo *domain.WorkOrder) error

	// Delete soft-deletes a work order
	Delete(ctx context.Context, id uuid.UUID) error

	// List retrieves work orders with pagination and filtering
	List(ctx context.Context, filter WorkOrderFilter, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error)

	// GetByVehicleID retrieves work orders for a vehicle
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error)

	// GetByFleetID retrieves work orders for a fleet
	GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error)

	// GetByStatus retrieves work orders by status
	GetByStatus(ctx context.Context, status domain.MaintenanceStatus, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error)

	// GetOverdue retrieves overdue work orders
	GetOverdue(ctx context.Context, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error)

	// GetByScheduleID retrieves work orders generated from a schedule
	GetByScheduleID(ctx context.Context, scheduleID uuid.UUID) ([]domain.WorkOrder, error)

	// GetByProviderID retrieves work orders for a service provider
	GetByProviderID(ctx context.Context, providerID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error)

	// GetHistory retrieves maintenance history for a vehicle
	GetHistory(ctx context.Context, vehicleID uuid.UUID) (*domain.MaintenanceHistory, error)

	// GetUpcoming retrieves upcoming scheduled work orders
	GetUpcoming(ctx context.Context, withinDays int) ([]domain.WorkOrder, error)

	// Count returns total count of work orders matching filter
	Count(ctx context.Context, filter WorkOrderFilter) (int64, error)

	// ========== ITEMS ==========

	// CreateItem creates a new maintenance item
	CreateItem(ctx context.Context, item *domain.MaintenanceItem) error

	// GetItems retrieves all items for a work order
	GetItems(ctx context.Context, workOrderID uuid.UUID) ([]domain.MaintenanceItem, error)

	// GetItemByID retrieves an item by ID
	GetItemByID(ctx context.Context, id uuid.UUID) (*domain.MaintenanceItem, error)

	// UpdateItem updates a maintenance item
	UpdateItem(ctx context.Context, item *domain.MaintenanceItem) error

	// DeleteItem deletes a maintenance item
	DeleteItem(ctx context.Context, id uuid.UUID) error
}

type WorkOrderFilter struct {
	FleetID         *uuid.UUID
	VehicleID       *uuid.UUID
	ScheduleID      *uuid.UUID
	ProviderID      *uuid.UUID
	Type            *domain.MaintenanceType
	Status          *domain.MaintenanceStatus
	Priority        *domain.MaintenancePriority
	MechanicID      *uuid.UUID
	DateFrom        *time.Time
	DateTo          *time.Time
	ScheduledFrom   *time.Time
	ScheduledTo     *time.Time
	Search          string // searches in work order number, title, description
	Overdue         *bool
	WarrantyClaim   *bool
}

// =============================================================================
// MAINTENANCE SCHEDULE REPOSITORY
// =============================================================================

type MaintenanceScheduleRepository interface {
	Create(ctx context.Context, schedule *domain.MaintenanceSchedule) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.MaintenanceSchedule, error)
	GetByFleetID(ctx context.Context, fleetID uuid.UUID) ([]domain.MaintenanceSchedule, error)
	GetByVehicleType(ctx context.Context, vehicleType domain.VehicleType) ([]domain.MaintenanceSchedule, error)
	GetActiveSchedules(ctx context.Context) ([]domain.MaintenanceSchedule, error)
	Update(ctx context.Context, schedule *domain.MaintenanceSchedule) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter ScheduleFilter, page shared.PageRequest) (*shared.PageResponse[domain.MaintenanceSchedule], error)
	GetDueSchedules(ctx context.Context, vehicleID uuid.UUID, currentOdometer int64) ([]domain.MaintenanceSchedule, error)
}

type ScheduleFilter struct {
	FleetID     *uuid.UUID
	VehicleType *domain.VehicleType
	IsActive    *bool
	Frequency   *domain.ScheduleFrequency
	Search      string
}

// =============================================================================
// SERVICE PROVIDER REPOSITORY
// =============================================================================

type ServiceProviderRepository interface {
	Create(ctx context.Context, provider *domain.ServiceProvider) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.ServiceProvider, error)
	GetByCode(ctx context.Context, code string) (*domain.ServiceProvider, error)
	GetByType(ctx context.Context, providerType string) ([]domain.ServiceProvider, error)
	GetActiveProviders(ctx context.Context) ([]domain.ServiceProvider, error)
	Update(ctx context.Context, provider *domain.ServiceProvider) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter ProviderFilter, page shared.PageRequest) (*shared.PageResponse[domain.ServiceProvider], error)
}

type ProviderFilter struct {
	Type      *string
	IsActive  *bool
	Search    string
	MinRating *float64
}

// =============================================================================
// VEHICLE REPOSITORY (from fleet module)
// =============================================================================

type VehicleRepository interface {
	GetByID(ctx context.Context, id uuid.UUID) (*fleetdomain.Vehicle, error)
	UpdateOdometer(ctx context.Context, vehicleID uuid.UUID, odometer int64, source string) error
}

// =============================================================================
// EVENT PUBLISHER
// =============================================================================

type EventPublisher interface {
	Publish(ctx context.Context, eventType string, payload interface{}) error
	Subscribe(eventType string, handler func(ctx context.Context, payload interface{}) error) error
}