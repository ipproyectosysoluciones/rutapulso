package postgres

import (
	"context"
	"fmt"
	"os"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

var (
	testDB     *pgxpool.Pool
	testRepo   interfaces.VehicleRepository
	testTenant uuid.UUID
)

// testSchema bootstraps the tables the repository queries expect.
// It is idempotent so it can run against a shared CI database.
var testSchema = []string{
	`CREATE TABLE IF NOT EXISTS vehicles (
		id UUID PRIMARY KEY,
		tenant_id UUID NOT NULL,
		fleet_id UUID,
		vin VARCHAR(17) NOT NULL,
		license_plate VARCHAR(20) NOT NULL,
		license_plate_country VARCHAR(2) NOT NULL,
		vehicle_type VARCHAR(20) NOT NULL,
		brand VARCHAR(50) NOT NULL,
		model VARCHAR(50) NOT NULL,
		year INTEGER NOT NULL,
		engine TEXT,
		transmission TEXT,
		tare_weight BIGINT,
		payload_capacity BIGINT,
		axle_config TEXT,
		status VARCHAR(20) NOT NULL,
		odometer BIGINT NOT NULL DEFAULT 0,
		engine_hours BIGINT,
		fuel_type VARCHAR(20) NOT NULL,
		color TEXT,
		notes TEXT,
		created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		deleted_at TIMESTAMPTZ,
		driver_id UUID,
		CONSTRAINT uq_vehicles_tenant_vin UNIQUE (tenant_id, vin)
	)`,
}

func TestMain(m *testing.M) {
	// Skip if no database available
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		dsn = "postgres://test:test@localhost:5433/rutapulso_test?sslmode=disable"
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		// Database not available, skip tests
		os.Exit(0)
	}
	defer pool.Close()

	// Bootstrap schema. Skip only when the database is unreachable;
	// any other bootstrap error must fail loudly instead of silently
	// skipping the whole suite.
	for _, ddl := range testSchema {
		if _, err := pool.Exec(ctx, ddl); err != nil {
			if strings.Contains(err.Error(), "connect:") {
				os.Exit(0)
			}
			fmt.Fprintf(os.Stderr, "schema bootstrap: %v\n", err)
			os.Exit(1)
		}
	}

	testDB = pool
	testRepo = NewVehicleRepository(pool)
	testTenant = uuid.New()

	// Set tenant in context for RLS
	ctx = shared.WithTenantID(ctx, testTenant)

	code := m.Run()
	os.Exit(code)
}

// vehicleSeq keeps generated identifiers unique per call: the suite
// shares one database and the schema enforces UNIQUE (tenant_id, vin).
var vehicleSeq atomic.Int64

func setupTestVehicle(t *testing.T) *domain.Vehicle {
	t.Helper()
	seq := vehicleSeq.Add(1)
	vin, _ := domain.ParseVIN(fmt.Sprintf("1HGBH41JXMN%06d", seq))
	lp, _ := domain.ParseLicensePlate(fmt.Sprintf("ABC%03d", seq%1000), "CO")
	vehicle, err := domain.NewVehicle(testTenant, vin, lp, domain.VehicleTypeLight, "Toyota", "Hilux", 2023)
	require.NoError(t, err)
	return vehicle
}

func TestVehicleRepository_Create(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	t.Run("create vehicle", func(t *testing.T) {
		ctx := shared.WithTenantID(context.Background(), testTenant)
		vehicle := setupTestVehicle(t)

		err := testRepo.Create(ctx, vehicle)
		require.NoError(t, err)
		assert.NotEqual(t, uuid.Nil, vehicle.ID)
	})

	t.Run("duplicate VIN fails", func(t *testing.T) {
		ctx := shared.WithTenantID(context.Background(), testTenant)
		vehicle := setupTestVehicle(t)

		err := testRepo.Create(ctx, vehicle)
		require.NoError(t, err)

		// Try to create another with same VIN
		vehicle2 := vehicle
		vehicle2.ID = uuid.New()
		err = testRepo.Create(ctx, vehicle2)
		require.Error(t, err)
	})
}

func TestVehicleRepository_GetByID(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	vehicle := setupTestVehicle(t)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	t.Run("get by id", func(t *testing.T) {
		found, err := testRepo.GetByID(ctx, vehicle.ID)
		require.NoError(t, err)
		assert.Equal(t, vehicle.ID, found.ID)
		assert.Equal(t, vehicle.VIN, found.VIN)
		assert.Equal(t, vehicle.LicensePlate, found.LicensePlate)
	})

	t.Run("not found", func(t *testing.T) {
		_, err := testRepo.GetByID(ctx, uuid.New())
		assert.Error(t, err)
	})
}

func TestVehicleRepository_GetByVIN(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	vehicle := setupTestVehicle(t)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	t.Run("get by vin", func(t *testing.T) {
		found, err := testRepo.GetByVIN(ctx, vehicle.VIN)
		require.NoError(t, err)
		assert.Equal(t, vehicle.VIN, found.VIN)
	})

	t.Run("not found", func(t *testing.T) {
		vin, _ := domain.ParseVIN("2HGBH41JXMN109186")
		_, err := testRepo.GetByVIN(ctx, vin)
		assert.Error(t, err)
	})
}

func TestVehicleRepository_GetByLicensePlate(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	vehicle := setupTestVehicle(t)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	t.Run("get by license plate", func(t *testing.T) {
		found, err := testRepo.GetByLicensePlate(ctx, vehicle.LicensePlate)
		require.NoError(t, err)
		assert.Equal(t, vehicle.LicensePlate, found.LicensePlate)
	})
}

func TestVehicleRepository_Update(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	vehicle := setupTestVehicle(t)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	t.Run("update vehicle", func(t *testing.T) {
		vehicle.Brand = "Ford"
		vehicle.Model = "Ranger"
		vehicle.Year = 2024
		vehicle.Status = domain.VehicleStatusActive

		err := testRepo.Update(ctx, vehicle)
		require.NoError(t, err)

		updated, err := testRepo.GetByID(ctx, vehicle.ID)
		require.NoError(t, err)
		assert.Equal(t, "Ford", updated.Brand)
		assert.Equal(t, "Ranger", updated.Model)
		assert.Equal(t, 2024, updated.Year)
		assert.Equal(t, domain.VehicleStatusActive, updated.Status)
	})
}

func TestVehicleRepository_Delete(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	t.Run("soft delete", func(t *testing.T) {
		vehicle := setupTestVehicle(t)
		require.NoError(t, testRepo.Create(ctx, vehicle))

		err := testRepo.Delete(ctx, vehicle.ID)
		require.NoError(t, err)

		// Should not be found
		_, err = testRepo.GetByID(ctx, vehicle.ID)
		assert.Error(t, err)
	})
}

func TestVehicleRepository_List(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	// Create test vehicles (setup genera VIN/placa únicos y válidos)
	for i := 0; i < 5; i++ {
		require.NoError(t, testRepo.Create(ctx, setupTestVehicle(t)))
	}

	t.Run("list with pagination", func(t *testing.T) {
		resp, err := testRepo.List(ctx, interfaces.VehicleFilter{}, shared.PageRequest{Limit: 2})
		require.NoError(t, err)
		assert.Len(t, resp.Data, 2)
		assert.True(t, resp.HasMore)
		assert.NotNil(t, resp.NextCursor)
	})

	t.Run("list with filter", func(t *testing.T) {
		resp, err := testRepo.List(ctx, interfaces.VehicleFilter{
			VehicleType: ptr(domain.VehicleTypeLight),
		}, shared.PageRequest{Limit: 10})
		require.NoError(t, err)
		for _, v := range resp.Data {
			assert.Equal(t, domain.VehicleTypeLight, v.VehicleType)
		}
	})
}

func TestVehicleRepository_Count(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	count, err := testRepo.Count(ctx, interfaces.VehicleFilter{})
	require.NoError(t, err)
	assert.GreaterOrEqual(t, count, int64(0))
}

func TestVehicleRepository_ExistsByVIN(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	vehicle := setupTestVehicle(t)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	exists, err := testRepo.ExistsByVIN(ctx, vehicle.VIN)
	require.NoError(t, err)
	assert.True(t, exists)

	vin2, _ := domain.ParseVIN("2HGBH41JXMN109186")
	exists, err = testRepo.ExistsByVIN(ctx, vin2)
	require.NoError(t, err)
	assert.False(t, exists)
}

func TestVehicleRepository_ExistsByLicensePlate(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	vehicle := setupTestVehicle(t)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	exists, err := testRepo.ExistsByLicensePlate(ctx, vehicle.LicensePlate)
	require.NoError(t, err)
	assert.True(t, exists)
}

func TestVehicleRepository_GetByFleetID(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	fleetID := uuid.New()
	vehicle := setupTestVehicle(t)
	vehicle.AssignToFleet(fleetID)
	require.NoError(t, testRepo.Create(ctx, vehicle))

	resp, err := testRepo.GetByFleetID(ctx, fleetID, shared.PageRequest{Limit: 10})
	require.NoError(t, err)
	assert.Len(t, resp.Data, 1)
	assert.Equal(t, fleetID, *resp.Data[0].FleetID)
}

func TestVehicleRepository_GetByDriverID(t *testing.T) {
	if testRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	driverID := uuid.New()
	vehicle := setupTestVehicle(t)
	vehicle.AssignToFleet(uuid.New())
	// Note: GetByDriverID would need assignment to work
	// This is a placeholder test
	_, err := testRepo.GetByDriverID(ctx, driverID)
	assert.Error(t, err)
}

// Helper
func ptr[T any](v T) *T {
	return &v
}
