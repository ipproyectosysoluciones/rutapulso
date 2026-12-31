package driver_test

import (
	"context"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/infrastructure/postgres"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

var (
	testDB         *pgxpool.Pool
	testDriverRepo interfaces.DriverRepository
	testTenant     uuid.UUID
)

// testSchema bootstraps the tables the repository queries expect.
// It is idempotent so it can run against a shared CI database.
var testSchema = []string{
	`CREATE TABLE IF NOT EXISTS drivers (
		id UUID PRIMARY KEY,
		tenant_id UUID NOT NULL,
		first_name VARCHAR(100) NOT NULL,
		last_name VARCHAR(100) NOT NULL,
		email TEXT,
		phone TEXT,
		license_number VARCHAR(50) NOT NULL,
		license_type VARCHAR(10) NOT NULL,
		license_issue_date DATE,
		license_expiry_date DATE,
		license_country VARCHAR(2) NOT NULL,
		license_restrictions TEXT,
		status VARCHAR(20) NOT NULL,
		hire_date DATE,
		termination_date DATE,
		emergency_contact TEXT,
		emergency_phone TEXT,
		address TEXT,
		notes TEXT,
		created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		deleted_at TIMESTAMPTZ,
		CONSTRAINT uq_drivers_tenant_license UNIQUE (tenant_id, license_number)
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
	testDriverRepo = postgres.NewDriverRepository(pool)
	testTenant = uuid.New()

	code := m.Run()
	os.Exit(code)
}

func setupTestDriver(t *testing.T) *domain.Driver {
	t.Helper()
	now := time.Now()
	driver := &domain.Driver{
		ID:        uuid.New(),
		TenantID:  testTenant,
		FirstName: "Juan",
		LastName:  "Perez",
		Email:     "juan.perez@example.com",
		Phone:     "+573001234567",
		License: domain.DriverLicense{
			// Unique per call: the suite shares one database and the schema
			// enforces UNIQUE (tenant_id, license_number).
			Number:       "LIC-" + uuid.NewString()[:8],
			Type:         domain.LicenseTypeC,
			IssueDate:    now.AddDate(-5, 0, 0),
			ExpiryDate:   now.AddDate(5, 0, 0),
			Country:      "CO",
			Restrictions: "lentes",
		},
		Status:           "active",
		HireDate:         now.AddDate(-2, 0, 0),
		EmergencyContact: "Maria Perez",
		EmergencyPhone:   "+573007654321",
		Address:          "Calle 123 #45-67, Bogota",
		Notes:            "Conductor experimentado",
	}
	return driver
}

func TestDriverRepository_Create(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	t.Run("create driver", func(t *testing.T) {
		ctx := shared.WithTenantID(context.Background(), testTenant)
		driver := setupTestDriver(t)

		err := testDriverRepo.Create(ctx, driver)
		require.NoError(t, err)
		assert.NotEqual(t, uuid.Nil, driver.ID)
	})

	t.Run("duplicate license number fails", func(t *testing.T) {
		ctx := shared.WithTenantID(context.Background(), testTenant)
		driver := setupTestDriver(t)
		require.NoError(t, testDriverRepo.Create(ctx, driver))

		// Try to create another with the same license number
		driver2 := setupTestDriver(t)
		driver2.ID = uuid.New()
		driver2.Email = "juan2@example.com"
		driver2.License.Number = driver.License.Number
		err := testDriverRepo.Create(ctx, driver2)
		require.Error(t, err)
	})
}

func TestDriverRepository_GetByID(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	driver := setupTestDriver(t)
	require.NoError(t, testDriverRepo.Create(ctx, driver))

	t.Run("get by id", func(t *testing.T) {
		found, err := testDriverRepo.GetByID(ctx, driver.ID)
		require.NoError(t, err)
		assert.Equal(t, driver.ID, found.ID)
		assert.Equal(t, driver.License.Number, found.License.Number)
		assert.Equal(t, driver.FirstName, found.FirstName)
		assert.Equal(t, driver.LastName, found.LastName)
	})

	t.Run("not found", func(t *testing.T) {
		_, err := testDriverRepo.GetByID(ctx, uuid.New())
		assert.Error(t, err)
	})
}

func TestDriverRepository_GetByLicenseNumber(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	driver := setupTestDriver(t)
	require.NoError(t, testDriverRepo.Create(ctx, driver))

	t.Run("get by license number", func(t *testing.T) {
		found, err := testDriverRepo.GetByLicenseNumber(ctx, driver.License.Number)
		require.NoError(t, err)
		assert.Equal(t, driver.License.Number, found.License.Number)
		assert.Equal(t, driver.ID, found.ID)
	})

	t.Run("not found", func(t *testing.T) {
		_, err := testDriverRepo.GetByLicenseNumber(ctx, "NONEXISTENT")
		assert.Error(t, err)
	})
}

func TestDriverRepository_Update(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)
	driver := setupTestDriver(t)
	require.NoError(t, testDriverRepo.Create(ctx, driver))

	t.Run("update driver", func(t *testing.T) {
		driver.FirstName = "Carlos"
		driver.LastName = "Gonzalez"
		driver.Email = "carlos.gonzalez@example.com"
		driver.Status = "active"

		err := testDriverRepo.Update(ctx, driver)
		require.NoError(t, err)

		updated, err := testDriverRepo.GetByID(ctx, driver.ID)
		require.NoError(t, err)
		assert.Equal(t, "Carlos", updated.FirstName)
		assert.Equal(t, "Gonzalez", updated.LastName)
		assert.Equal(t, "carlos.gonzalez@example.com", updated.Email)
	})

	t.Run("update license expiry", func(t *testing.T) {
		// La columna es DATE: se compara a granularidad de día (UTC)
		newExpiry := time.Now().UTC().AddDate(10, 0, 0)
		driver.License.ExpiryDate = newExpiry
		driver.License.Number = "LIC-" + uuid.NewString()[:8] // unique per run
		expectedLicenseNumber := driver.License.Number

		err := testDriverRepo.Update(ctx, driver)
		require.NoError(t, err)

		updated, err := testDriverRepo.GetByID(ctx, driver.ID)
		require.NoError(t, err)
		assert.Equal(t, newExpiry.Format("2006-01-02"), updated.License.ExpiryDate.Format("2006-01-02"))
		assert.Equal(t, expectedLicenseNumber, updated.License.Number)
	})
}

func TestDriverRepository_Delete(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	t.Run("soft delete", func(t *testing.T) {
		driver := setupTestDriver(t)
		require.NoError(t, testDriverRepo.Create(ctx, driver))

		err := testDriverRepo.Delete(ctx, driver.ID)
		require.NoError(t, err)

		// Should not be found (soft deleted)
		_, err = testDriverRepo.GetByID(ctx, driver.ID)
		assert.Error(t, err)
	})
}

func TestDriverRepository_List(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	// Create test drivers
	for i := 0; i < 5; i++ {
		driver := setupTestDriver(t)
		driver.ID = uuid.New()
		driver.Email = "driver" + uuid.New().String()[:8] + "@example.com"
		driver.License.Number = "LIC" + uuid.New().String()[:8]
		require.NoError(t, testDriverRepo.Create(ctx, driver))
	}

	t.Run("list with pagination", func(t *testing.T) {
		resp, err := testDriverRepo.List(ctx, interfaces.DriverFilter{}, shared.PageRequest{Limit: 2})
		require.NoError(t, err)
		assert.Len(t, resp.Data, 2)
		assert.True(t, resp.HasMore)
		assert.NotNil(t, resp.NextCursor)
	})

	t.Run("list with license type filter", func(t *testing.T) {
		resp, err := testDriverRepo.List(ctx, interfaces.DriverFilter{
			LicenseType: ptr(domain.LicenseTypeC),
		}, shared.PageRequest{Limit: 10})
		require.NoError(t, err)
		for _, d := range resp.Data {
			assert.Equal(t, domain.LicenseTypeC, d.License.Type)
		}
	})

	t.Run("list with status filter", func(t *testing.T) {
		status := "active"
		resp, err := testDriverRepo.List(ctx, interfaces.DriverFilter{
			Status: &status,
		}, shared.PageRequest{Limit: 10})
		require.NoError(t, err)
		for _, d := range resp.Data {
			assert.Equal(t, "active", d.Status)
		}
	})

	t.Run("list with search", func(t *testing.T) {
		// Search by name/email
		resp, err := testDriverRepo.List(ctx, interfaces.DriverFilter{
			Search: "Juan",
		}, shared.PageRequest{Limit: 10})
		require.NoError(t, err)
		assert.GreaterOrEqual(t, len(resp.Data), 1)
	})
}

// Count method not in interface yet

func TestDriverRepository_GetAvailableDrivers(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	// Create a driver with valid license for heavy vehicle
	driver := setupTestDriver(t)
	driver.License.Type = domain.LicenseTypeC
	require.NoError(t, testDriverRepo.Create(ctx, driver))

	t.Run("get available for heavy vehicle", func(t *testing.T) {
		drivers, err := testDriverRepo.GetAvailableDrivers(ctx, domain.VehicleTypeHeavy)
		require.NoError(t, err)
		// Should find the driver with LicenseTypeC
		found := false
		for _, d := range drivers {
			if d.ID == driver.ID {
				found = true
				break
			}
		}
		assert.True(t, found, "Driver with LicenseTypeC should be available for Heavy vehicle")
	})

	t.Run("get available for light vehicle", func(t *testing.T) {
		drivers, err := testDriverRepo.GetAvailableDrivers(ctx, domain.VehicleTypeLight)
		require.NoError(t, err)
		// Should find the driver (C can drive Light)
		found := false
		for _, d := range drivers {
			if d.ID == driver.ID {
				found = true
				break
			}
		}
		assert.True(t, found, "Driver with LicenseTypeC should be available for Light vehicle")
	})
}

func TestDriverRepository_GetDriversWithExpiringLicenses(t *testing.T) {
	if testDriverRepo == nil {
		t.Skip("Database not available")
	}

	ctx := shared.WithTenantID(context.Background(), testTenant)

	// Create driver with license expiring in 15 days
	driver := setupTestDriver(t)
	driver.License.ExpiryDate = time.Now().AddDate(0, 0, 15)
	require.NoError(t, testDriverRepo.Create(ctx, driver))

	// Create driver with license expiring in 45 days (should not appear)
	driver2 := setupTestDriver(t)
	driver2.ID = uuid.New()
	driver2.Email = "driver2@example.com"
	driver2.License.Number = "LIC" + uuid.New().String()[:8]
	driver2.License.ExpiryDate = time.Now().AddDate(0, 0, 45)
	require.NoError(t, testDriverRepo.Create(ctx, driver2))

	t.Run("get drivers with licenses expiring within 30 days", func(t *testing.T) {
		drivers, err := testDriverRepo.GetDriversWithExpiringLicenses(ctx, 30)
		require.NoError(t, err)

		// Should find driver1 but not driver2
		found1 := false
		found2 := false
		for _, d := range drivers {
			if d.ID == driver.ID {
				found1 = true
			}
			if d.ID == driver2.ID {
				found2 = true
			}
		}
		assert.True(t, found1, "Driver with license expiring in 15 days should be found")
		assert.False(t, found2, "Driver with license expiring in 45 days should not be found")
	})
}

// Helper
func ptr[T any](v T) *T {
	return &v
}
