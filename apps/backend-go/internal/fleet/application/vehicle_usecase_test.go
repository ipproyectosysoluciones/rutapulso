package application

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"
)

// MockVehicleRepository is a mock for VehicleRepository
type MockVehicleRepository struct {
	mock.Mock
}

func (m *MockVehicleRepository) Create(ctx context.Context, vehicle *domain.Vehicle) error {
	args := m.Called(ctx, vehicle)
	return args.Error(0)
}

func (m *MockVehicleRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Vehicle, error) {
	args := m.Called(ctx, id)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.Vehicle), args.Error(1)
}

func (m *MockVehicleRepository) GetByVIN(ctx context.Context, vin domain.VIN) (*domain.Vehicle, error) {
	args := m.Called(ctx, vin)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.Vehicle), args.Error(1)
}

func (m *MockVehicleRepository) GetByLicensePlate(ctx context.Context, plate domain.LicensePlate) (*domain.Vehicle, error) {
	args := m.Called(ctx, plate)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.Vehicle), args.Error(1)
}

func (m *MockVehicleRepository) Update(ctx context.Context, vehicle *domain.Vehicle) error {
	args := m.Called(ctx, vehicle)
	return args.Error(0)
}

func (m *MockVehicleRepository) Delete(ctx context.Context, id uuid.UUID) error {
	args := m.Called(ctx, id)
	return args.Error(0)
}

func (m *MockVehicleRepository) List(ctx context.Context, filter interfaces.VehicleFilter, page shared.PageRequest) (*shared.PageResponse[domain.Vehicle], error) {
	args := m.Called(ctx, filter, page)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*shared.PageResponse[domain.Vehicle]), args.Error(1)
}

func (m *MockVehicleRepository) Count(ctx context.Context, filter interfaces.VehicleFilter) (int64, error) {
	args := m.Called(ctx, filter)
	return args.Get(0).(int64), args.Error(1)
}

func (m *MockVehicleRepository) ExistsByVIN(ctx context.Context, vin domain.VIN) (bool, error) {
	args := m.Called(ctx, vin)
	return args.Bool(0), args.Error(1)
}

func (m *MockVehicleRepository) ExistsByLicensePlate(ctx context.Context, plate domain.LicensePlate) (bool, error) {
	args := m.Called(ctx, plate)
	return args.Bool(0), args.Error(1)
}

func (m *MockVehicleRepository) GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Vehicle], error) {
	args := m.Called(ctx, fleetID, page)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*shared.PageResponse[domain.Vehicle]), args.Error(1)
}

func (m *MockVehicleRepository) GetByDriverID(ctx context.Context, driverID uuid.UUID) (*domain.Vehicle, error) {
	args := m.Called(ctx, driverID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.Vehicle), args.Error(1)
}

func (m *MockVehicleRepository) GetVehiclesNeedingMaintenance(ctx context.Context, withinDays int) ([]domain.Vehicle, error) {
	args := m.Called(ctx, withinDays)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).([]domain.Vehicle), args.Error(1)
}

func (m *MockVehicleRepository) GetVehiclesWithExpiringDocuments(ctx context.Context, withinDays int) ([]domain.Vehicle, error) {
	args := m.Called(ctx, withinDays)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).([]domain.Vehicle), args.Error(1)
}

// MockFleetRepository is a mock for FleetRepository
type MockFleetRepository struct {
	mock.Mock
}

func (m *MockFleetRepository) Create(ctx context.Context, fleet *domain.Fleet) error {
	args := m.Called(ctx, fleet)
	return args.Error(0)
}

func (m *MockFleetRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Fleet, error) {
	args := m.Called(ctx, id)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.Fleet), args.Error(1)
}

func (m *MockFleetRepository) GetByName(ctx context.Context, name string) (*domain.Fleet, error) {
	args := m.Called(ctx, name)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.Fleet), args.Error(1)
}

func (m *MockFleetRepository) Update(ctx context.Context, fleet *domain.Fleet) error {
	args := m.Called(ctx, fleet)
	return args.Error(0)
}

func (m *MockFleetRepository) Delete(ctx context.Context, id uuid.UUID) error {
	args := m.Called(ctx, id)
	return args.Error(0)
}

func (m *MockFleetRepository) List(ctx context.Context, page shared.PageRequest) (*shared.PageResponse[domain.Fleet], error) {
	args := m.Called(ctx, page)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*shared.PageResponse[domain.Fleet]), args.Error(1)
}

func (m *MockFleetRepository) GetFleetTree(ctx context.Context, parentID *uuid.UUID) ([]domain.Fleet, error) {
	args := m.Called(ctx, parentID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).([]domain.Fleet), args.Error(1)
}

// MockAssignmentRepository is a mock for AssignmentRepository
type MockAssignmentRepository struct {
	mock.Mock
}

func (m *MockAssignmentRepository) Create(ctx context.Context, assignment *domain.VehicleAssignment) error {
	args := m.Called(ctx, assignment)
	return args.Error(0)
}

func (m *MockAssignmentRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.VehicleAssignment, error) {
	args := m.Called(ctx, id)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.VehicleAssignment), args.Error(1)
}

func (m *MockAssignmentRepository) GetCurrentByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.VehicleAssignment, error) {
	args := m.Called(ctx, vehicleID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.VehicleAssignment), args.Error(1)
}

func (m *MockAssignmentRepository) GetCurrentByDriverID(ctx context.Context, driverID uuid.UUID) (*domain.VehicleAssignment, error) {
	args := m.Called(ctx, driverID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.VehicleAssignment), args.Error(1)
}

func (m *MockAssignmentRepository) GetHistoryByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.VehicleAssignment], error) {
	args := m.Called(ctx, vehicleID, page)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*shared.PageResponse[domain.VehicleAssignment]), args.Error(1)
}

func (m *MockAssignmentRepository) GetHistoryByDriverID(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.VehicleAssignment], error) {
	args := m.Called(ctx, driverID, page)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*shared.PageResponse[domain.VehicleAssignment]), args.Error(1)
}

func (m *MockAssignmentRepository) EndAssignment(ctx context.Context, id uuid.UUID, endOdometer int64, notes string) error {
	args := m.Called(ctx, id, endOdometer, notes)
	return args.Error(0)
}

func (m *MockAssignmentRepository) GetActiveAssignments(ctx context.Context, filter interfaces.AssignmentFilter) ([]domain.VehicleAssignment, error) {
	args := m.Called(ctx, filter)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).([]domain.VehicleAssignment), args.Error(1)
}

// MockOdometerRepository is a mock for OdometerRepository
type MockOdometerRepository struct {
	mock.Mock
}

func (m *MockOdometerRepository) Create(ctx context.Context, reading *domain.OdometerReading) error {
	args := m.Called(ctx, reading)
	return args.Error(0)
}

func (m *MockOdometerRepository) GetLatestByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.OdometerReading, error) {
	args := m.Called(ctx, vehicleID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.OdometerReading), args.Error(1)
}

func (m *MockOdometerRepository) GetHistoryByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.OdometerReading], error) {
	args := m.Called(ctx, vehicleID, page)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*shared.PageResponse[domain.OdometerReading]), args.Error(1)
}

func (m *MockOdometerRepository) GetReadingsInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.OdometerReading, error) {
	args := m.Called(ctx, vehicleID, from, to)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).([]domain.OdometerReading), args.Error(1)
}

// Test helpers
func newTestVehicle(tenantID uuid.UUID) *domain.Vehicle {
	vin, _ := domain.ParseVIN("1HGBH41JXMN109186")
	lp, _ := domain.ParseLicensePlate("ABC123", "CO")
	vehicle, _ := domain.NewVehicle(tenantID, vin, lp, domain.VehicleTypeLight, "Toyota", "Hilux", 2023)
	vehicle.TenantID = tenantID
	return vehicle
}

func TestVehicleUseCase_CreateVehicle(t *testing.T) {
	t.Run("success", func(t *testing.T) {
		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)

		mockVehicleRepo := new(MockVehicleRepository)
		_ = new(MockFleetRepository)

		uc := NewVehicleUseCase(
			mockVehicleRepo,
			nil, nil, nil, nil, nil,
		)

		mockVehicleRepo.On("ExistsByVIN", mock.Anything, mock.Anything).Return(false, nil)
		mockVehicleRepo.On("ExistsByLicensePlate", mock.Anything, mock.Anything).Return(false, nil)
		mockVehicleRepo.On("Create", mock.Anything, mock.Anything).Return(nil)

		cmd := CreateVehicleCommand{
			TenantID:            tenantID,
			FleetID:             nil,
			VIN:                 "1HGBH41JXMN109186",
			LicensePlate:        "ABC123",
			LicensePlateCountry: "CO",
			VehicleType:         "LIGHT",
			Brand:               "Toyota",
			Model:               "Hilux",
			Year:                2023,
		}

		result, err := uc.CreateVehicle(testTenant, cmd)
		require.NoError(t, err)
		assert.NotNil(t, result)
		assert.NotNil(t, result.Vehicle)
		assert.Equal(t, "Toyota", result.Vehicle.Brand)
		assert.Equal(t, "Hilux", result.Vehicle.Model)

		mockVehicleRepo.AssertExpectations(t)
	})

	t.Run("duplicate VIN", func(t *testing.T) {
		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)

		mockVehicleRepo := new(MockVehicleRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, nil)

		mockVehicleRepo.On("ExistsByVIN", mock.Anything, mock.Anything).Return(true, nil)

		cmd := CreateVehicleCommand{
			TenantID:            tenantID,
			VIN:                 "1HGBH41JXMN109186",
			LicensePlate:        "ABC123",
			LicensePlateCountry: "CO",
			VehicleType:         "LIGHT",
			Brand:               "Toyota",
			Model:               "Hilux",
			Year:                2023,
		}

		_, err := uc.CreateVehicle(testTenant, cmd)
		assert.Error(t, err)
		assert.True(t, shared.IsConflict(err))
	})
}

func TestVehicleUseCase_GetVehicle(t *testing.T) {
	t.Run("success", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, nil)

		tenantID := uuid.New()
		ctx := shared.WithTenantID(context.Background(), tenantID)

		vehicle := newTestVehicle(tenantID)
		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)

		vehicle, err := uc.GetVehicle(ctx, GetVehicleQuery{ID: vehicle.ID})
		require.NoError(t, err)
		assert.Equal(t, vehicle.ID, vehicle.ID)
	})

	t.Run("not found", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, nil)

		tenantID := uuid.New()
		ctx := shared.WithTenantID(context.Background(), tenantID)
		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(nil, shared.NewNotFoundError("repo", "not found"))

		_, err := uc.GetVehicle(ctx, GetVehicleQuery{ID: uuid.New()})
		require.Error(t, err)
		assert.True(t, shared.IsNotFound(err))
	})

	t.Run("tenant mismatch", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, nil)

		otherTenant := uuid.New()
		vehicle := newTestVehicle(otherTenant)
		ctx := shared.WithTenantID(context.Background(), uuid.New())

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)

		_, err := uc.GetVehicle(ctx, GetVehicleQuery{ID: vehicle.ID})
		assert.Error(t, err)
		assert.True(t, shared.IsForbidden(err))
	})

	t.Run("deleted vehicle", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, nil)

		tenantID := uuid.New()
		ctx := shared.WithTenantID(context.Background(), tenantID)

		vehicle := newTestVehicle(tenantID)
		vehicle.SoftDelete()

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)

		_, err := uc.GetVehicle(ctx, GetVehicleQuery{ID: vehicle.ID})
		require.Error(t, err)
		assert.True(t, shared.IsNotFound(err))
	})
}

func TestVehicleUseCase_UpdateVehicle(t *testing.T) {
	t.Run("update brand and model", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockFleetRepo := new(MockFleetRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, mockFleetRepo, nil, nil, nil)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)

		vehicle := newTestVehicle(tenantID)

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)
		mockVehicleRepo.On("Update", mock.Anything, mock.Anything).Return(nil)

		cmd := UpdateVehicleCommand{
			ID:    vehicle.ID,
			Brand: ptr("Ford"),
			Model: ptr("Ranger"),
		}

		updated, err := uc.UpdateVehicle(testTenant, cmd)
		require.NoError(t, err)
		assert.Equal(t, "Ford", updated.Brand)
		assert.Equal(t, "Ranger", updated.Model)
	})

	t.Run("assign to fleet", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockFleetRepo := new(MockFleetRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, mockFleetRepo, nil, nil, nil)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)

		vehicle := newTestVehicle(tenantID)
		fleet := &domain.Fleet{
			ID:        uuid.New(),
			TenantID:  tenantID,
			IsActive:  true,
		}

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)
		mockFleetRepo.On("GetByID", mock.Anything, mock.Anything).Return(fleet, nil)
		mockVehicleRepo.On("Update", mock.Anything, mock.Anything).Return(nil)

		fleetIDPtr := fleet.ID
		cmd := UpdateVehicleCommand{
			ID:      vehicle.ID,
			FleetID: &fleetIDPtr,
		}

		updated, err := uc.UpdateVehicle(testTenant, cmd)
		require.NoError(t, err)
		assert.NotNil(t, updated.FleetID)
		assert.Equal(t, fleet.ID, *updated.FleetID)
	})

	t.Run("license plate conflict", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockFleetRepo := new(MockFleetRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, mockFleetRepo, nil, nil, nil)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)

		vehicle := newTestVehicle(tenantID)

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)
		mockVehicleRepo.On("ExistsByLicensePlate", mock.Anything, mock.Anything).Return(true, nil)

		newPlate := "XYZ789"
		country := "CO"
		cmd := UpdateVehicleCommand{
			ID:                   vehicle.ID,
			LicensePlate:         &newPlate,
			LicensePlateCountry:  &country,
		}

		_, err := uc.UpdateVehicle(testTenant, cmd)
		assert.Error(t, err)
		assert.True(t, shared.IsConflict(err))
	})
}

func TestVehicleUseCase_DeleteVehicle(t *testing.T) {
	t.Run("success", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockAssignmentRepo := new(MockAssignmentRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, mockAssignmentRepo, nil)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)
		vehicle := newTestVehicle(tenantID)

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)
		mockAssignmentRepo.On("GetCurrentByVehicleID", mock.Anything, mock.Anything).Return((*domain.VehicleAssignment)(nil), nil)
		mockVehicleRepo.On("Update", mock.Anything, mock.Anything).Return(nil)

		err := uc.DeleteVehicle(testTenant, DeleteVehicleCommand{ID: vehicle.ID})
		require.NoError(t, err)
	})

	t.Run("active assignment", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockAssignmentRepo := new(MockAssignmentRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, mockAssignmentRepo, nil)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)
		vehicle := newTestVehicle(tenantID)

		assignment := &domain.VehicleAssignment{
			ID:        uuid.New(),
			VehicleID: vehicle.ID,
			Status:    domain.AssignmentStatusActive,
		}
		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)
		mockAssignmentRepo.On("GetCurrentByVehicleID", mock.Anything, mock.Anything).Return(assignment, nil)

		err := uc.DeleteVehicle(testTenant, DeleteVehicleCommand{ID: vehicle.ID})
		require.Error(t, err)
		assert.True(t, shared.IsValidation(err))
	})
}

func TestVehicleUseCase_UpdateOdometer(t *testing.T) {
	t.Run("success", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockOdometerRepo := new(MockOdometerRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, mockOdometerRepo)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)
		vehicle := newTestVehicle(tenantID)

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)
		mockVehicleRepo.On("Update", mock.Anything, mock.Anything).Return(nil)
		mockOdometerRepo.On("Create", mock.Anything, mock.Anything).Return(nil)

		cmd := UpdateOdometerCommand{
			VehicleID: vehicle.ID,
			Value:     15000,
			Source:    "GPS",
		}

		reading, err := uc.UpdateOdometer(testTenant, cmd)
		require.NoError(t, err)
		assert.Equal(t, int64(15000), reading.Value)
		assert.Equal(t, "GPS", reading.Source)
	})

	t.Run("odometer decrease", func(t *testing.T) {
		mockVehicleRepo := new(MockVehicleRepository)
		mockOdometerRepo := new(MockOdometerRepository)
		uc := NewVehicleUseCase(mockVehicleRepo, nil, nil, nil, nil, mockOdometerRepo)

		tenantID := uuid.New()
		testTenant := shared.WithTenantID(context.Background(), tenantID)
		vehicle := newTestVehicle(tenantID)
		vehicle.Odometer = 10000 // Set initial odometer higher than the new value

		mockVehicleRepo.On("GetByID", mock.Anything, mock.Anything).Return(vehicle, nil)

		cmd := UpdateOdometerCommand{
			VehicleID: vehicle.ID,
			Value:     5000, // Try to decrease from 10000 to 5000
			Source:    "GPS",
		}

		_, err := uc.UpdateOdometer(testTenant, cmd)
		assert.Error(t, err)
	})
}

func ptr[T any](v T) *T {
	return &v
}