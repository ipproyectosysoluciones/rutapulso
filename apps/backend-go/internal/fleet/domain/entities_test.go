package domain

import (
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestNewVehicle(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vin, _ := ParseVIN("1HGBH41JXMN109186")
	licensePlate, _ := ParseLicensePlate("ABC123", "CO")

	t.Run("valid vehicle creation", func(t *testing.T) {
		t.Parallel()
		vehicle, err := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 2023)
		require.NoError(t, err)
		assert.NotEqual(t, uuid.Nil, vehicle.ID)
		assert.Equal(t, tenantID, vehicle.TenantID)
		assert.Equal(t, vin, vehicle.VIN)
		assert.Equal(t, licensePlate, vehicle.LicensePlate)
		assert.Equal(t, VehicleTypeLight, vehicle.VehicleType)
		assert.Equal(t, "Toyota", vehicle.Brand)
		assert.Equal(t, "Hilux", vehicle.Model)
		assert.Equal(t, 2023, vehicle.Year)
		assert.Equal(t, VehicleStatusAvailable, vehicle.Status)
		assert.Equal(t, int64(0), vehicle.Odometer)
		assert.Equal(t, "diesel", vehicle.FuelType)
		assert.False(t, vehicle.CreatedAt.IsZero())
		assert.False(t, vehicle.UpdatedAt.IsZero())
		assert.Nil(t, vehicle.DeletedAt)
	})

	t.Run("invalid year too old", func(t *testing.T) {
		t.Parallel()
		_, err := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 1970)
		require.Error(t, err)
	})

	t.Run("invalid year too new", func(t *testing.T) {
		t.Parallel()
		_, err := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", time.Now().Year()+2)
		require.Error(t, err)
	})

	t.Run("empty brand", func(t *testing.T) {
		t.Parallel()
		_, err := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "", "Hilux", 2023)
		require.Error(t, err)
	})

	t.Run("empty model", func(t *testing.T) {
		t.Parallel()
		_, err := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "", 2023)
		require.Error(t, err)
	})
}

func TestVehicle_UpdateOdometer(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vin, _ := ParseVIN("1HGBH41JXMN109186")
	licensePlate, _ := ParseLicensePlate("ABC123", "CO")
	vehicle, _ := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 2023)

	t.Run("valid odometer increase", func(t *testing.T) {
		t.Parallel()
		err := vehicle.UpdateOdometer(10000, "GPS")
		require.NoError(t, err)
		assert.Equal(t, int64(10000), vehicle.Odometer)
		assert.False(t, vehicle.UpdatedAt.IsZero())
	})

	t.Run("odometer decrease rejected", func(t *testing.T) {
		t.Parallel()
		vehicle.UpdateOdometer(10000, "GPS")
		err := vehicle.UpdateOdometer(5000, "MANUAL")
		require.Error(t, err)
		assert.Equal(t, int64(10000), vehicle.Odometer)
	})

	t.Run("same odometer allowed", func(t *testing.T) {
		t.Parallel()
		vehicle.UpdateOdometer(10000, "GPS")
		err := vehicle.UpdateOdometer(10000, "MANUAL")
		require.NoError(t, err)
		assert.Equal(t, int64(10000), vehicle.Odometer)
	})
}

func TestVehicle_AssignUnassignFleet(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vin, _ := ParseVIN("1HGBH41JXMN109186")
	licensePlate, _ := ParseLicensePlate("ABC123", "CO")
	vehicle, _ := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 2023)
	fleetID := uuid.New()

	t.Run("assign to fleet", func(t *testing.T) {
		t.Parallel()
		assert.Nil(t, vehicle.FleetID)
		vehicle.AssignToFleet(fleetID)
		assert.NotNil(t, vehicle.FleetID)
		assert.Equal(t, fleetID, *vehicle.FleetID)
	})

	t.Run("unassign from fleet", func(t *testing.T) {
		t.Parallel()
		vehicle.AssignToFleet(fleetID)
		vehicle.UnassignFromFleet()
		assert.Nil(t, vehicle.FleetID)
	})
}

func TestVehicle_ChangeStatus(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vin, _ := ParseVIN("1HGBH41JXMN109186")
	licensePlate, _ := ParseLicensePlate("ABC123", "CO")
	vehicle, _ := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 2023)

	t.Run("change status updates timestamp", func(t *testing.T) {
		t.Parallel()
		oldUpdated := vehicle.UpdatedAt
		vehicle.ChangeStatus(VehicleStatusActive)
		assert.Equal(t, VehicleStatusActive, vehicle.Status)
		assert.True(t, vehicle.UpdatedAt.After(oldUpdated))
	})

	t.Run("can be assigned when available", func(t *testing.T) {
		t.Parallel()
		vehicle.ChangeStatus(VehicleStatusAvailable)
		assert.True(t, vehicle.CanBeAssigned())

		vehicle.ChangeStatus(VehicleStatusActive)
		assert.True(t, vehicle.CanBeAssigned())

		vehicle.ChangeStatus(VehicleStatusInMaintenance)
		assert.False(t, vehicle.CanBeAssigned())
	})
}

func TestVehicle_SoftDelete(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vin, _ := ParseVIN("1HGBH41JXMN109186")
	licensePlate, _ := ParseLicensePlate("ABC123", "CO")
	vehicle, _ := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 2023)

	t.Run("soft delete marks deleted and changes status", func(t *testing.T) {
		t.Parallel()
		assert.False(t, vehicle.IsDeleted())
		assert.Equal(t, VehicleStatusAvailable, vehicle.Status)

		vehicle.SoftDelete()

		assert.True(t, vehicle.IsDeleted())
		assert.NotNil(t, vehicle.DeletedAt)
		assert.Equal(t, VehicleStatusRetired, vehicle.Status)
	})
}

func TestVehicle_IsDeleted(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vin, _ := ParseVIN("1HGBH41JXMN109186")
	licensePlate, _ := ParseLicensePlate("ABC123", "CO")
	vehicle, _ := NewVehicle(tenantID, vin, licensePlate, VehicleTypeLight, "Toyota", "Hilux", 2023)

	assert.False(t, vehicle.IsDeleted())
	vehicle.SoftDelete()
	assert.True(t, vehicle.IsDeleted())
}

func TestVehicle_CanBeAssigned(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()

	statusTests := []struct {
		name     string
		status   VehicleStatus
		expected bool
	}{
		{"available", VehicleStatusAvailable, true},
		{"active", VehicleStatusActive, true},
		{"in_maintenance", VehicleStatusInMaintenance, false},
		{"sold", VehicleStatusSold, false},
		{"retired", VehicleStatusRetired, false},
		{"reserve", VehicleStatusReserve, false},
	}

	for _, tt := range statusTests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			vin, _ := ParseVIN("1HGBH41JXMN109186")
			lp, _ := ParseLicensePlate("ABC123", "CO")
			vehicle, _ := NewVehicle(tenantID, vin, lp, VehicleTypeLight, "Toyota", "Hilux", 2023)
			vehicle.ChangeStatus(tt.status)
			assert.Equal(t, tt.expected, vehicle.CanBeAssigned())
		})
	}
}

func TestDriver_FullName(t *testing.T) {
	t.Parallel()

	driver := Driver{
		FirstName: "Juan",
		LastName:  "Perez",
	}
	assert.Equal(t, "Juan Perez", driver.FullName())
}

func TestDriver_IsActive(t *testing.T) {
	t.Parallel()

	t.Run("active driver", func(t *testing.T) {
		t.Parallel()
		driver := Driver{
			Status:      "active",
			DeletedAt:   nil,
			License: DriverLicense{
				Number:     "12345678",
				Type:       LicenseTypeB,
				ExpiryDate: time.Now().AddDate(1, 0, 0),
			},
		}
		assert.True(t, driver.IsActive())
	})

	t.Run("inactive status", func(t *testing.T) {
		t.Parallel()
		driver := Driver{
			Status:    "inactive",
			DeletedAt: nil,
		}
		assert.False(t, driver.IsActive())
	})

	t.Run("deleted driver", func(t *testing.T) {
		t.Parallel()
		deletedAt := time.Now()
		driver := Driver{
			Status:      "active",
			DeletedAt:   &deletedAt,
		}
		assert.False(t, driver.IsActive())
	})

	t.Run("expired license", func(t *testing.T) {
		t.Parallel()
		driver := Driver{
			Status:    "active",
			DeletedAt: nil,
			License: DriverLicense{
				ExpiryDate: time.Now().AddDate(-1, 0, 0),
			},
		}
		assert.False(t, driver.IsActive())
	})
}

func TestDriver_CanDriveVehicle(t *testing.T) {
	t.Parallel()

	now := time.Now()
	validLicense := DriverLicense{
		Number:     "12345678",
		Type:       LicenseTypeC,
		ExpiryDate: now.AddDate(1, 0, 0),
	}

	driver := Driver{
		Status:      "active",
		DeletedAt:   nil,
		License:     validLicense,
	}

	assert.True(t, driver.CanDriveVehicle(VehicleTypeHeavy))
	assert.True(t, driver.CanDriveVehicle(VehicleTypeLight))
	assert.True(t, driver.CanDriveVehicle(VehicleTypeNPR))
	assert.True(t, driver.CanDriveVehicle(VehicleTypeStake))

	// Expired license
	expiredDriver := Driver{
		Status:      "active",
		DeletedAt:   nil,
		License: DriverLicense{
			Type:       LicenseTypeC,
			ExpiryDate: time.Now().AddDate(-1, 0, 0),
		},
	}
	assert.False(t, expiredDriver.CanDriveVehicle(VehicleTypeHeavy))
}

func TestNewFleet(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()

	t.Run("valid fleet creation", func(t *testing.T) {
		t.Parallel()
		fleet, err := NewFleet(tenantID, "Flota Principal", "FLT001", "CO", nil)
		require.NoError(t, err)
		assert.NotEqual(t, uuid.Nil, fleet.ID)
		assert.Equal(t, tenantID, fleet.TenantID)
		assert.Equal(t, "Flota Principal", fleet.Name)
		assert.Equal(t, "FLT001", fleet.Code)
		assert.Equal(t, "CO", fleet.Country)
		assert.Equal(t, "America/Bogota", fleet.Timezone)
		assert.Equal(t, "COP", fleet.Currency)
		assert.True(t, fleet.IsActive)
	})

	t.Run("fleet with parent", func(t *testing.T) {
		t.Parallel()
		parentID := uuid.New()
		fleet, err := NewFleet(tenantID, "Sub Flota", "FLT002", "CO", &parentID)
		require.NoError(t, err)
		assert.Equal(t, parentID, *fleet.ParentID)
	})

	t.Run("empty name", func(t *testing.T) {
		t.Parallel()
		_, err := NewFleet(tenantID, "", "FLT001", "CO", nil)
		require.Error(t, err)
	})

	t.Run("empty code", func(t *testing.T) {
		t.Parallel()
		_, err := NewFleet(tenantID, "Flota", "", "CO", nil)
		require.Error(t, err)
	})

	t.Run("invalid country", func(t *testing.T) {
		t.Parallel()
		_, err := NewFleet(tenantID, "Flota", "FLT001", "XX", nil)
		require.Error(t, err)
	})

	t.Run("valid countries", func(t *testing.T) {
		t.Parallel()
		countries := []string{"CO", "CL", "MX", "AR"}
		for _, c := range countries {
			fleet, err := NewFleet(tenantID, "Flota", "FLT001", c, nil)
			require.NoError(t, err, "country: %s", c)
			assert.Equal(t, c, fleet.Country)
		}
	})
}

func TestVehicleDocument_IsExpired(t *testing.T) {
	t.Parallel()

	t.Run("expired document", func(t *testing.T) {
		t.Parallel()
		doc := VehicleDocument{
			ExpiryDate: time.Now().AddDate(-1, 0, 0),
		}
		assert.True(t, doc.IsExpired())
	})

	t.Run("valid document", func(t *testing.T) {
		t.Parallel()
		doc := VehicleDocument{
			ExpiryDate: time.Now().AddDate(1, 0, 0),
		}
		assert.False(t, doc.IsExpired())
	})
}

func TestVehicleDocument_IsExpiringSoon(t *testing.T) {
	t.Parallel()

	t.Run("expiring within days", func(t *testing.T) {
		t.Parallel()
		doc := VehicleDocument{
			ExpiryDate: time.Now().AddDate(0, 0, 15),
		}
		assert.True(t, doc.IsExpiringSoon(30))
		assert.True(t, doc.IsExpiringSoon(15))
		assert.False(t, doc.IsExpiringSoon(10))
	})

	t.Run("already expired", func(t *testing.T) {
		t.Parallel()
		doc := VehicleDocument{
			ExpiryDate: time.Now().AddDate(-1, 0, 0),
		}
		assert.False(t, doc.IsExpiringSoon(30)) // expired returns false for IsExpiringSoon
	})

	t.Run("not expiring soon", func(t *testing.T) {
		t.Parallel()
		doc := VehicleDocument{
			ExpiryDate: time.Now().AddDate(1, 0, 0),
		}
		assert.False(t, doc.IsExpiringSoon(30))
	})
}

func TestVehicleAssignment_Complete(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	vehicleID := uuid.New()
	driverID := uuid.New()

	t.Run("complete active assignment", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			TenantID:      tenantID,
			VehicleID:     vehicleID,
			DriverID:      driverID,
			StartDate:     time.Now().AddDate(0, -1, 0),
			StartOdometer: 10000,
			Status:        AssignmentStatusActive,
		}

		err := assignment.Complete(11000, "Completed successfully")
		require.NoError(t, err)
		assert.NotNil(t, assignment.EndDate)
		assert.Equal(t, int64(11000), *assignment.EndOdometer)
		assert.Equal(t, AssignmentStatusCompleted, assignment.Status)
	})

	t.Run("complete with lower odometer fails", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			TenantID:      uuid.New(),
			VehicleID:     uuid.New(),
			DriverID:      uuid.New(),
			StartDate:     time.Now().AddDate(0, -1, 0),
			StartOdometer: 10000,
			Status:        AssignmentStatusActive,
		}

		err := assignment.Complete(5000, "Failed")
		require.Error(t, err)
		assert.Equal(t, AssignmentStatusActive, assignment.Status)
	})

	t.Run("complete non-active fails", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			TenantID:      uuid.New(),
			VehicleID:     uuid.New(),
			DriverID:      uuid.New(),
			StartDate:     time.Now().AddDate(0, -1, 0),
			StartOdometer: 10000,
			Status:        AssignmentStatusCompleted,
		}

		err := assignment.Complete(11000, "Already completed")
		require.Error(t, err)
	})
}

func TestVehicleAssignment_Cancel(t *testing.T) {
	t.Parallel()

	t.Run("cancel active assignment", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			TenantID:  uuid.New(),
			VehicleID: uuid.New(),
			DriverID:  uuid.New(),
			StartDate: time.Now().AddDate(0, -1, 0),
			Status:    AssignmentStatusActive,
		}

		err := assignment.Cancel("Cancelled by user")
		require.NoError(t, err)
		assert.NotNil(t, assignment.EndDate)
		assert.Equal(t, AssignmentStatusCancelled, assignment.Status)
		assert.Equal(t, "Cancelled by user", assignment.Notes)
	})

	t.Run("cancel non-active fails", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			TenantID:  uuid.New(),
			VehicleID: uuid.New(),
			DriverID:  uuid.New(),
			StartDate: time.Now().AddDate(0, -1, 0),
			Status:    AssignmentStatusCompleted,
		}

		err := assignment.Cancel("Already completed")
		require.Error(t, err)
	})
}

func TestVehicleAssignment_IsActive(t *testing.T) {
	t.Parallel()

	t.Run("active assignment", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			Status: AssignmentStatusActive,
			EndDate: nil,
		}
		assert.True(t, assignment.IsActive())
	})

	t.Run("completed assignment", func(t *testing.T) {
		t.Parallel()
		now := time.Now()
		assignment := VehicleAssignment{
			Status:   AssignmentStatusCompleted,
			EndDate:  &now,
		}
		assert.False(t, assignment.IsActive())
	})

	t.Run("cancelled assignment", func(t *testing.T) {
		t.Parallel()
		now := time.Now()
		assignment := VehicleAssignment{
			Status:   AssignmentStatusCancelled,
			EndDate:  &now,
		}
		assert.False(t, assignment.IsActive())
	})
}

func TestVehicleAssignment_Duration(t *testing.T) {
	t.Parallel()

	start := time.Now().Add(-24 * time.Hour)
	assignment := VehicleAssignment{
		StartDate: start,
		EndDate:   nil,
	}

	duration := assignment.Duration()
	assert.True(t, duration >= 23*time.Hour && duration <= 25*time.Hour)
}

func TestVehicleAssignment_Distance(t *testing.T) {
	t.Parallel()

	t.Run("with end odometer", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			StartOdometer: 10000,
			EndOdometer:   int64Ptr(11500),
		}
		assert.Equal(t, int64(1500), assignment.Distance())
	})

	t.Run("without end odometer", func(t *testing.T) {
		t.Parallel()
		assignment := VehicleAssignment{
			StartOdometer: 10000,
			EndOdometer:   nil,
		}
		assert.Equal(t, int64(0), assignment.Distance())
	})
}

// Helper
func int64Ptr(i int64) *int64 {
	return &i
}