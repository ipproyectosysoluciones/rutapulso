package interfaces

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// VehicleRepository defines the interface for vehicle persistence
type VehicleRepository interface {
	// Create creates a new vehicle
	Create(ctx context.Context, vehicle *domain.Vehicle) error

	// GetByID retrieves a vehicle by ID
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Vehicle, error)

	// GetByVIN retrieves a vehicle by VIN
	GetByVIN(ctx context.Context, vin domain.VIN) (*domain.Vehicle, error)

	// GetByLicensePlate retrieves a vehicle by license plate
	GetByLicensePlate(ctx context.Context, plate domain.LicensePlate) (*domain.Vehicle, error)

	// Update updates an existing vehicle
	Update(ctx context.Context, vehicle *domain.Vehicle) error

	// Delete soft-deletes a vehicle
	Delete(ctx context.Context, id uuid.UUID) error

	// List retrieves vehicles with pagination and filtering
	List(ctx context.Context, filter VehicleFilter, page shared.PageRequest) (*shared.PageResponse[domain.Vehicle], error)

	// Count returns the total count of vehicles matching filter
	Count(ctx context.Context, filter VehicleFilter) (int64, error)

	// ExistsByVIN checks if a vehicle with given VIN exists
	ExistsByVIN(ctx context.Context, vin domain.VIN) (bool, error)

	// ExistsByLicensePlate checks if a vehicle with given license plate exists
	ExistsByLicensePlate(ctx context.Context, plate domain.LicensePlate) (bool, error)

	// GetByFleetID retrieves vehicles by fleet ID
	GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Vehicle], error)

	// GetByDriverID retrieves vehicles assigned to a driver
	GetByDriverID(ctx context.Context, driverID uuid.UUID) (*domain.Vehicle, error)

	// GetVehiclesNeedingMaintenance retrieves vehicles with upcoming maintenance
	GetVehiclesNeedingMaintenance(ctx context.Context, withinDays int) ([]domain.Vehicle, error)

	// GetVehiclesWithExpiringDocuments retrieves vehicles with expiring documents
	GetVehiclesWithExpiringDocuments(ctx context.Context, withinDays int) ([]domain.Vehicle, error)
}

// VehicleFilter represents filters for vehicle queries
type VehicleFilter struct {
	FleetID       *uuid.UUID
	VehicleType   *domain.VehicleType
	Status        *domain.VehicleStatus
	DriverID      *uuid.UUID
	Search        string // searches in VIN, license plate, brand, model
	HasAssignment *bool
	OdometerMin   *int64
	OdometerMax   *int64
}

// DriverRepository defines the interface for driver persistence
type DriverRepository interface {
	Create(ctx context.Context, driver *domain.Driver) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Driver, error)
	GetByLicenseNumber(ctx context.Context, number string) (*domain.Driver, error)
	Update(ctx context.Context, driver *domain.Driver) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter DriverFilter, page shared.PageRequest) (*shared.PageResponse[domain.Driver], error)
	GetAvailableDrivers(ctx context.Context, vehicleType domain.VehicleType) ([]domain.Driver, error)
	GetDriversWithExpiringLicenses(ctx context.Context, withinDays int) ([]domain.Driver, error)
}

type DriverFilter struct {
	LicenseType   *domain.LicenseType
	Status        *string
	Search        string
	LicenseExpiry *int // days until expiry
}

// FleetRepository defines the interface for fleet persistence
type FleetRepository interface {
	Create(ctx context.Context, fleet *domain.Fleet) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Fleet, error)
	GetByName(ctx context.Context, name string) (*domain.Fleet, error)
	Update(ctx context.Context, fleet *domain.Fleet) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, page shared.PageRequest) (*shared.PageResponse[domain.Fleet], error)
	GetFleetTree(ctx context.Context, parentID *uuid.UUID) ([]domain.Fleet, error)
}

// DocumentRepository defines the interface for vehicle document persistence
type DocumentRepository interface {
	Create(ctx context.Context, doc *domain.VehicleDocument) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.VehicleDocument, error)
	GetByVehicleID(ctx context.Context, vehicleID uuid.UUID) ([]domain.VehicleDocument, error)
	Update(ctx context.Context, doc *domain.VehicleDocument) error
	Delete(ctx context.Context, id uuid.UUID) error
	GetExpiringDocuments(ctx context.Context, withinDays int) ([]domain.VehicleDocument, error)
	GetExpiredDocuments(ctx context.Context) ([]domain.VehicleDocument, error)
}

// AssignmentRepository defines the interface for vehicle-driver assignments
type AssignmentRepository interface {
	Create(ctx context.Context, assignment *domain.VehicleAssignment) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.VehicleAssignment, error)
	GetCurrentByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.VehicleAssignment, error)
	GetCurrentByDriverID(ctx context.Context, driverID uuid.UUID) (*domain.VehicleAssignment, error)
	GetHistoryByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.VehicleAssignment], error)
	GetHistoryByDriverID(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.VehicleAssignment], error)
	EndAssignment(ctx context.Context, id uuid.UUID, endOdometer int64, notes string) error
	GetActiveAssignments(ctx context.Context, filter AssignmentFilter) ([]domain.VehicleAssignment, error)
}

type AssignmentFilter struct {
	VehicleID *uuid.UUID
	DriverID  *uuid.UUID
	FleetID   *uuid.UUID
	Status    *string
}

// OdometerRepository defines the interface for odometer readings
type OdometerRepository interface {
	Create(ctx context.Context, reading *domain.OdometerReading) error
	GetLatestByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.OdometerReading, error)
	GetHistoryByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.OdometerReading], error)
	GetReadingsInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.OdometerReading, error)
}
