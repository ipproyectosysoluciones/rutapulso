package application

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// VehicleUseCase handles vehicle-related business logic
type VehicleUseCase struct {
	vehicleRepo    interfaces.VehicleRepository
	driverRepo     interfaces.DriverRepository
	fleetRepo      interfaces.FleetRepository
	docRepo        interfaces.DocumentRepository
	assignmentRepo interfaces.AssignmentRepository
	odometerRepo   interfaces.OdometerRepository
}

// NewVehicleUseCase creates a new vehicle use case
func NewVehicleUseCase(
	vehicleRepo interfaces.VehicleRepository,
	driverRepo interfaces.DriverRepository,
	fleetRepo interfaces.FleetRepository,
	docRepo interfaces.DocumentRepository,
	assignmentRepo interfaces.AssignmentRepository,
	odometerRepo interfaces.OdometerRepository,
) *VehicleUseCase {
	return &VehicleUseCase{
		vehicleRepo:    vehicleRepo,
		driverRepo:     driverRepo,
		fleetRepo:      fleetRepo,
		docRepo:        docRepo,
		assignmentRepo: assignmentRepo,
		odometerRepo:   odometerRepo,
	}
}

// CreateVehicleCommand represents the command to create a vehicle
type CreateVehicleCommand struct {
	TenantID            uuid.UUID
	FleetID             *uuid.UUID
	VIN                 string
	LicensePlate        string
	LicensePlateCountry string
	VehicleType         string
	Brand               string
	Model               string
	Year                int
	Engine              string
	Transmission        string
	TareWeight          int64
	PayloadCapacity     int64
	AxleConfig          string
	FuelType            string
	Color               string
	Notes               string
}

// CreateVehicleResult represents the result of creating a vehicle
type CreateVehicleResult struct {
	Vehicle *domain.Vehicle
}

// CreateVehicle creates a new vehicle
func (uc *VehicleUseCase) CreateVehicle(ctx context.Context, cmd CreateVehicleCommand) (*CreateVehicleResult, error) {
	// Validate tenant context
	tenantID, err := shared.TenantID(ctx)
	if err != nil {
		return nil, err
	}
	if cmd.TenantID != tenantID {
		return nil, shared.NewForbiddenError("application.CreateVehicle", "tenant mismatch")
	}

	// Parse and validate VIN
	vin, err := domain.ParseVIN(cmd.VIN)
	if err != nil {
		return nil, err
	}

	// Parse and validate license plate
	licensePlate, err := domain.ParseLicensePlate(cmd.LicensePlate, cmd.LicensePlateCountry)
	if err != nil {
		return nil, err
	}

	// Parse vehicle type
	vehicleType, err := domain.ParseVehicleType(cmd.VehicleType)
	if err != nil {
		return nil, err
	}

	// Check for duplicate VIN
	exists, err := uc.vehicleRepo.ExistsByVIN(ctx, vin)
	if err != nil {
		return nil, shared.Wrap(err, "application.CreateVehicle", "failed to check VIN existence")
	}
	if exists {
		return nil, shared.NewConflictError("application.CreateVehicle", "vehicle with this VIN already exists", nil).
			WithDetail("vin", cmd.VIN)
	}

	// Check for duplicate license plate
	exists, err = uc.vehicleRepo.ExistsByLicensePlate(ctx, licensePlate)
	if err != nil {
		return nil, shared.Wrap(err, "application.CreateVehicle", "failed to check license plate existence")
	}
	if exists {
		return nil, shared.NewConflictError("application.CreateVehicle", "vehicle with this license plate already exists", nil).
			WithDetail("license_plate", cmd.LicensePlate)
	}

	// Validate fleet if provided
	if cmd.FleetID != nil {
		fleet, err := uc.fleetRepo.GetByID(ctx, *cmd.FleetID)
		if err != nil {
			if shared.IsNotFound(err) {
				return nil, shared.NewNotFoundError("application.CreateVehicle", "fleet not found")
			}
			return nil, shared.Wrap(err, "application.CreateVehicle", "failed to get fleet")
		}
		if fleet.TenantID != tenantID {
			return nil, shared.NewForbiddenError("application.CreateVehicle", "fleet belongs to different tenant")
		}
		if !fleet.IsActive {
			return nil, shared.NewValidationError("application.CreateVehicle", "fleet is not active", nil)
		}
	}

	// Create vehicle
	vehicle, err := domain.NewVehicle(
		tenantID,
		vin,
		licensePlate,
		vehicleType,
		cmd.Brand,
		cmd.Model,
		cmd.Year,
	)
	if err != nil {
		return nil, err
	}

	// Set optional fields
	if cmd.FleetID != nil {
		vehicle.AssignToFleet(*cmd.FleetID)
	}
	vehicle.Engine = cmd.Engine
	vehicle.Transmission = cmd.Transmission
	vehicle.TareWeight = cmd.TareWeight
	vehicle.PayloadCapacity = cmd.PayloadCapacity
	vehicle.AxleConfig = cmd.AxleConfig
	vehicle.FuelType = cmd.FuelType
	vehicle.Color = cmd.Color
	vehicle.Notes = cmd.Notes

	// Save vehicle
	if err := uc.vehicleRepo.Create(ctx, vehicle); err != nil {
		return nil, shared.Wrap(err, "application.CreateVehicle", "failed to create vehicle")
	}

	return &CreateVehicleResult{Vehicle: vehicle}, nil
}

// GetVehicleQuery represents the query to get a vehicle
type GetVehicleQuery struct {
	ID uuid.UUID
}

// GetVehicle retrieves a vehicle by ID
func (uc *VehicleUseCase) GetVehicle(ctx context.Context, query GetVehicleQuery) (*domain.Vehicle, error) {
	tenantID, err := shared.TenantID(ctx)
	if err != nil {
		return nil, err
	}

	vehicle, err := uc.vehicleRepo.GetByID(ctx, query.ID)
	if err != nil {
		return nil, err
	}

	if vehicle.TenantID != tenantID {
		return nil, shared.NewForbiddenError("application.GetVehicle", "vehicle belongs to different tenant")
	}

	if vehicle.IsDeleted() {
		return nil, shared.NewNotFoundError("application.GetVehicle", "vehicle not found")
	}

	return vehicle, nil
}

// ListVehiclesQuery represents the query to list vehicles
type ListVehiclesQuery struct {
	Filter interfaces.VehicleFilter
	Page   shared.PageRequest
}

// ListVehicles retrieves vehicles with pagination and filtering
func (uc *VehicleUseCase) ListVehicles(ctx context.Context, query ListVehiclesQuery) (*shared.PageResponse[domain.Vehicle], error) {
	// Repository should filter by tenant automatically via context
	return uc.vehicleRepo.List(ctx, query.Filter, query.Page)
}

// UpdateVehicleCommand represents the command to update a vehicle
type UpdateVehicleCommand struct {
	ID                  uuid.UUID
	FleetID             *uuid.UUID
	LicensePlate        *string
	LicensePlateCountry *string
	VehicleType         *string
	Brand               *string
	Model               *string
	Year                *int
	Engine              *string
	Transmission        *string
	TareWeight          *int64
	PayloadCapacity     *int64
	AxleConfig          *string
	FuelType            *string
	Color               *string
	Notes               *string
	Status              *string
}

// UpdateVehicle updates an existing vehicle
func (uc *VehicleUseCase) UpdateVehicle(ctx context.Context, cmd UpdateVehicleCommand) (*domain.Vehicle, error) {
	tenantID, err := shared.TenantID(ctx)
	if err != nil {
		return nil, err
	}

	vehicle, err := uc.vehicleRepo.GetByID(ctx, cmd.ID)
	if err != nil {
		return nil, err
	}

	if vehicle.TenantID != tenantID {
		return nil, shared.NewForbiddenError("application.UpdateVehicle", "vehicle belongs to different tenant")
	}

	if vehicle.IsDeleted() {
		return nil, shared.NewNotFoundError("application.UpdateVehicle", "vehicle not found")
	}

	// Update fields if provided
	if cmd.FleetID != nil {
		if *cmd.FleetID == uuid.Nil {
			vehicle.UnassignFromFleet()
		} else {
			fleet, err := uc.fleetRepo.GetByID(ctx, *cmd.FleetID)
			if err != nil {
				if shared.IsNotFound(err) {
					return nil, shared.NewNotFoundError("application.UpdateVehicle", "fleet not found")
				}
				return nil, shared.Wrap(err, "application.UpdateVehicle", "failed to get fleet")
			}
			if fleet.TenantID != tenantID {
				return nil, shared.NewForbiddenError("application.UpdateVehicle", "fleet belongs to different tenant")
			}
			if !fleet.IsActive {
				return nil, shared.NewValidationError("application.UpdateVehicle", "fleet is not active", nil)
			}
			vehicle.AssignToFleet(*cmd.FleetID)
		}
	}

	if cmd.LicensePlate != nil {
		licensePlate, err := domain.ParseLicensePlate(*cmd.LicensePlate, *cmd.LicensePlateCountry)
		if err != nil {
			return nil, err
		}
		// Check for duplicate
		exists, err := uc.vehicleRepo.ExistsByLicensePlate(ctx, licensePlate)
		if err != nil {
			return nil, shared.Wrap(err, "application.UpdateVehicle", "failed to check license plate")
		}
		if exists && licensePlate != vehicle.LicensePlate {
			return nil, shared.NewConflictError("application.UpdateVehicle", "license plate already in use", nil)
		}
		vehicle.LicensePlate = licensePlate
	}

	if cmd.VehicleType != nil {
		vehicleType, err := domain.ParseVehicleType(*cmd.VehicleType)
		if err != nil {
			return nil, err
		}
		vehicle.VehicleType = vehicleType
	}

	if cmd.Brand != nil {
		vehicle.Brand = *cmd.Brand
	}
	if cmd.Model != nil {
		vehicle.Model = *cmd.Model
	}
	if cmd.Year != nil {
		if *cmd.Year < 1980 || *cmd.Year > vehicle.CreatedAt.Year()+1 {
			return nil, shared.NewValidationError("application.UpdateVehicle", "invalid year", nil)
		}
		vehicle.Year = *cmd.Year
	}
	if cmd.Engine != nil {
		vehicle.Engine = *cmd.Engine
	}
	if cmd.Transmission != nil {
		vehicle.Transmission = *cmd.Transmission
	}
	if cmd.TareWeight != nil {
		vehicle.TareWeight = *cmd.TareWeight
	}
	if cmd.PayloadCapacity != nil {
		vehicle.PayloadCapacity = *cmd.PayloadCapacity
	}
	if cmd.AxleConfig != nil {
		vehicle.AxleConfig = *cmd.AxleConfig
	}
	if cmd.FuelType != nil {
		vehicle.FuelType = *cmd.FuelType
	}
	if cmd.Color != nil {
		vehicle.Color = *cmd.Color
	}
	if cmd.Notes != nil {
		vehicle.Notes = *cmd.Notes
	}
	if cmd.Status != nil {
		status, err := domain.ParseVehicleStatus(*cmd.Status)
		if err != nil {
			return nil, err
		}
		vehicle.ChangeStatus(status)
	}

	vehicle.UpdatedAt = time.Now().UTC()

	if err := uc.vehicleRepo.Update(ctx, vehicle); err != nil {
		return nil, shared.Wrap(err, "application.UpdateVehicle", "failed to update vehicle")
	}

	return vehicle, nil
}

// DeleteVehicleCommand represents the command to delete a vehicle
type DeleteVehicleCommand struct {
	ID uuid.UUID
}

// DeleteVehicle soft-deletes a vehicle
func (uc *VehicleUseCase) DeleteVehicle(ctx context.Context, cmd DeleteVehicleCommand) error {
	tenantID, err := shared.TenantID(ctx)
	if err != nil {
		return err
	}

	vehicle, err := uc.vehicleRepo.GetByID(ctx, cmd.ID)
	if err != nil {
		return err
	}

	if vehicle.TenantID != tenantID {
		return shared.NewForbiddenError("application.DeleteVehicle", "vehicle belongs to different tenant")
	}

	if vehicle.IsDeleted() {
		return shared.NewNotFoundError("application.DeleteVehicle", "vehicle not found")
	}

	// Check for active assignments
	assignment, err := uc.assignmentRepo.GetCurrentByVehicleID(ctx, cmd.ID)
	if err == nil && assignment != nil && assignment.IsActive() {
		return shared.NewValidationError("application.DeleteVehicle", "vehicle has active assignment", nil).
			WithDetail("assignment_id", assignment.ID.String())
	}

	vehicle.SoftDelete()
	return uc.vehicleRepo.Update(ctx, vehicle)
}

// UpdateOdometerCommand represents the command to update odometer
type UpdateOdometerCommand struct {
	VehicleID uuid.UUID
	Value     int64
	Source    string
}

// UpdateOdometer updates the vehicle's odometer reading
func (uc *VehicleUseCase) UpdateOdometer(ctx context.Context, cmd UpdateOdometerCommand) (*domain.OdometerReading, error) {
	tenantID, err := shared.TenantID(ctx)
	if err != nil {
		return nil, err
	}

	vehicle, err := uc.vehicleRepo.GetByID(ctx, cmd.VehicleID)
	if err != nil {
		return nil, err
	}

	if vehicle.TenantID != tenantID {
		return nil, shared.NewForbiddenError("application.UpdateOdometer", "vehicle belongs to different tenant")
	}

	if vehicle.IsDeleted() {
		return nil, shared.NewNotFoundError("application.UpdateOdometer", "vehicle not found")
	}

	// Update vehicle odometer
	if err := vehicle.UpdateOdometer(cmd.Value, cmd.Source); err != nil {
		return nil, err
	}

	if err := uc.vehicleRepo.Update(ctx, vehicle); err != nil {
		return nil, shared.Wrap(err, "application.UpdateOdometer", "failed to update vehicle")
	}

	// Create odometer reading record
	reading, err := domain.NewOdometerReading(vehicle.ID, cmd.Value, cmd.Source)
	if err != nil {
		return nil, err
	}

	if err := uc.odometerRepo.Create(ctx, &reading); err != nil {
		return nil, shared.Wrap(err, "application.UpdateOdometer", "failed to create odometer reading")
	}

	return &reading, nil
}
