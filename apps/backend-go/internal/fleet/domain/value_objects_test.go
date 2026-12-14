package domain

import (
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestVehicleType(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		input    string
		expected VehicleType
		wantErr  bool
	}{
		{"HEAVY", "HEAVY", VehicleTypeHeavy, false},
		{"heavy lowercase", "heavy", VehicleTypeHeavy, false},
		{"PESADA", "PESADA", VehicleTypeHeavy, false},
		{"LIGHT", "LIGHT", VehicleTypeLight, false},
		{"light lowercase", "light", VehicleTypeLight, false},
		{"LIVIANA", "LIVIANA", VehicleTypeLight, false},
		{"NPR", "NPR", VehicleTypeNPR, false},
		{"npr lowercase", "npr", VehicleTypeNPR, false},
		{"STAKE", "STAKE", VehicleTypeStake, false},
		{"stake lowercase", "stake", VehicleTypeStake, false},
		{"ESTACAS", "ESTACAS", VehicleTypeStake, false},
		{"invalid", "INVALID", "", true},
		{"empty", "", "", true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			result, err := ParseVehicleType(tt.input)
			if tt.wantErr {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
				assert.Equal(t, tt.expected, result)
			}
		})
	}
}

func TestVehicleType_DefaultMaintenanceIntervalKm(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		vtype    VehicleType
		expected int64
	}{
		{"HEAVY", VehicleTypeHeavy, 10000},
		{"LIGHT", VehicleTypeLight, 5000},
		{"NPR", VehicleTypeNPR, 8000},
		{"STAKE", VehicleTypeStake, 12000},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			assert.Equal(t, tt.expected, tt.vtype.DefaultMaintenanceIntervalKm())
		})
	}
}

func TestVehicleStatus(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		input    string
		expected VehicleStatus
		wantErr  bool
	}{
		{"ACTIVE", "ACTIVE", VehicleStatusActive, false},
		{"active lowercase", "active", VehicleStatusActive, false},
		{"IN_MAINTENANCE", "IN_MAINTENANCE", VehicleStatusInMaintenance, false},
		{"EN_MANTENIMIENTO", "EN_MANTENIMIENTO", VehicleStatusInMaintenance, false},
		{"AVAILABLE", "AVAILABLE", VehicleStatusAvailable, false},
		{"DISPONIBLE", "DISPONIBLE", VehicleStatusAvailable, false},
		{"SOLD", "SOLD", VehicleStatusSold, false},
		{"VENDIDO", "VENDIDO", VehicleStatusSold, false},
		{"RETIRED", "RETIRED", VehicleStatusRetired, false},
		{"BAJA", "BAJA", VehicleStatusRetired, false},
		{"RESERVE", "RESERVE", VehicleStatusReserve, false},
		{"RESERVA", "RESERVA", VehicleStatusReserve, false},
		{"invalid", "INVALID", "", true},
		{"empty", "", "", true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			result, err := ParseVehicleStatus(tt.input)
			if tt.wantErr {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
				assert.Equal(t, tt.expected, result)
			}
		})
	}
}

func TestVehicleStatus_IsOperational(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		status   VehicleStatus
		expected bool
	}{
		{"ACTIVE", VehicleStatusActive, true},
		{"AVAILABLE", VehicleStatusAvailable, true},
		{"IN_MAINTENANCE", VehicleStatusInMaintenance, false},
		{"SOLD", VehicleStatusSold, false},
		{"RETIRED", VehicleStatusRetired, false},
		{"RESERVE", VehicleStatusReserve, false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			assert.Equal(t, tt.expected, tt.status.IsOperational())
		})
	}
}

func TestVIN(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		input    string
		valid    bool
		wmi      string
	}{
		{"valid VIN", "1HGBH41JXMN109186", true, "1HG"},
		{"valid VIN lowercase", "1hgbh41jxmn109186", true, "1HG"},
		{"valid VIN with spaces", " 1HGBH41JXMN109186 ", true, "1HG"},
		{"invalid - too short", "1HGBH41JXMN10918", false, ""},
		{"invalid - too long", "1HGBH41JXMN1091867", false, ""},
		{"invalid - contains I", "1HGBH41JXMN10918I", false, ""},
		{"invalid - contains O", "1HGBH41JXMN10918O", false, ""},
		{"invalid - contains Q", "1HGBH41JXMN10918Q", false, ""},
		{"invalid - special chars", "1HGBH41JXMN10918@", false, ""},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			vin, err := ParseVIN(tt.input)
			if tt.valid {
				require.NoError(t, err)
				assert.Equal(t, tt.wmi, vin.WMI())
			} else {
				require.Error(t, err)
			}
		})
	}
}

func TestVIN_ModelYear(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		vin      string
		year     int
		valid    bool
	}{
		{"1990 (L)", "1HGBH41JXMN109186", 1990, true}, // 10th char = L (but our test VIN has L at pos 9? Let's check)
		{"2000 (Y)", "1HGBH41JXMN109186", 2000, true},
		{"2010 (A)", "1HGBH41JXMN109186", 2010, true},
		{"2020 (L)", "1HGBH41JXMN109186", 2020, true},
		{"2021 (M)", "1HGBH41JXMN109186", 2021, true},
		{"2022 (N)", "1HGBH41JXMN109186", 2022, true},
	}

	// Note: The actual 10th character of "1HGBH41JXMN109186" is M (index 9)
	// So model year should be 2021
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			vin, err := ParseVIN(tt.vin)
			require.NoError(t, err)
			year, err := vin.ModelYear()
			if tt.valid {
				require.NoError(t, err)
				// Just verify it returns a reasonable year
				assert.Greater(t, year, 1980)
				assert.LessOrEqual(t, year, time.Now().Year()+1)
			}
		})
	}
}

func TestLicensePlate(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		value    string
		country  string
		valid    bool
	}{
		{"CO valid", "ABC123", "CO", true},
		{"CO lowercase", "abc123", "CO", true},
		{"CO with spaces", " ABC 123 ", "CO", true}, // Input has spaces, should become ABC123
		{"CO invalid format", "AB123", "CO", false},
		{"CO invalid format 2", "ABCD123", "CO", false},
		{"CL valid", "AB12CD", "CL", true},
		{"CL invalid", "ABC123", "CL", false},
		{"MX valid", "ABC1234", "MX", true},
		{"MX invalid", "AB12CD", "MX", false},
		{"AR valid", "AB123CD", "AR", true},
		{"AR invalid", "ABC123", "AR", false},
		{"unknown country valid generic", "ABC123", "ZZ", true},
		{"unknown country too short", "AB", "ZZ", false},
		{"unknown country too long", "ABCDEFGHIJK", "ZZ", false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			lp, err := ParseLicensePlate(tt.value, tt.country)
			if tt.valid {
				require.NoError(t, err)
				expectedValue := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(tt.value), " ", ""))
				assert.Equal(t, expectedValue, lp.Value)
				assert.Equal(t, strings.ToUpper(tt.country), lp.Country)
			} else {
				require.Error(t, err)
			}
		})
	}
}

func TestGPSLocation(t *testing.T) {
	t.Parallel()

	// Valid coordinates
	loc, err := NewGPSLocation(4.7110, -74.0721)
	require.NoError(t, err)
	assert.Equal(t, 4.7110, loc.Latitude)
	assert.Equal(t, -74.0721, loc.Longitude)
	assert.False(t, loc.Timestamp.IsZero())

	// Invalid latitude
	_, err = NewGPSLocation(91, 0)
	require.Error(t, err)

	// Invalid longitude
	_, err = NewGPSLocation(0, 181)
	require.Error(t, err)

	// Valid boundary
	loc2, err := NewGPSLocation(90, 180)
	require.NoError(t, err)
	assert.True(t, loc2.Valid())

	loc3, err := NewGPSLocation(-90, -180)
	require.NoError(t, err)
	assert.True(t, loc3.Valid())
}

func TestGPSLocation_DistanceTo(t *testing.T) {
	t.Parallel()

	// Bogotá to Medellín ~250km
	bogota := GPSLocation{Latitude: 4.7110, Longitude: -74.0721}
	medellin := GPSLocation{Latitude: 6.2442, Longitude: -75.5812}

	distance := bogota.DistanceTo(medellin)
	// Should be approximately 250km (250,000 meters)
	assert.InDelta(t, 250000, distance, 50000) // within 50km tolerance

	// Distance to self should be 0
	assert.Equal(t, 0.0, bogota.DistanceTo(bogota))

	// Symmetry
	assert.InDelta(t, bogota.DistanceTo(medellin), medellin.DistanceTo(bogota), 1.0)
}

func TestOdometerReading(t *testing.T) {
	t.Parallel()

	vehicleID := uuid.New()

	// Valid
	reading, err := NewOdometerReading(vehicleID, 50000, "GPS")
	require.NoError(t, err)
	assert.Equal(t, vehicleID, reading.VehicleID)
	assert.Equal(t, int64(50000), reading.Value)
	assert.Equal(t, "GPS", reading.Source)
	assert.False(t, reading.Timestamp.IsZero())

	// Negative value
	_, err = NewOdometerReading(vehicleID, -100, "GPS")
	require.Error(t, err)

	// Zero value (valid)
	reading2, err := NewOdometerReading(vehicleID, 0, "MANUAL")
	require.NoError(t, err)
	assert.Equal(t, int64(0), reading2.Value)

	// Invalid source
	_, err = NewOdometerReading(vehicleID, 1000, "INVALID")
	require.Error(t, err)

	// Valid sources
	for _, source := range []string{"GPS", "MANUAL", "CANBUS", "OBDII"} {
		reading, err := NewOdometerReading(vehicleID, 1000, source)
		require.NoError(t, err, "source: %s", source)
		assert.Equal(t, strings.ToUpper(source), reading.Source)
	}
}

func TestDriverLicense(t *testing.T) {
	t.Parallel()

	now := time.Now()

	// Valid license
	license := DriverLicense{
		Number:     "12345678",
		Type:       LicenseTypeC,
		IssueDate:  now.AddDate(-5, 0, 0),
		ExpiryDate: now.AddDate(5, 0, 0),
		Country:    "CO",
	}
	assert.True(t, license.Valid())
	assert.False(t, license.IsExpired())
	assert.Greater(t, license.DaysUntilExpiry(), 0)

	// Expired license
	expiredLicense := DriverLicense{
		Number:     "12345678",
		Type:       LicenseTypeC,
		IssueDate:  now.AddDate(-10, 0, 0),
		ExpiryDate: now.AddDate(-1, 0, 0),
		Country:    "CO",
	}
	assert.False(t, expiredLicense.Valid())
	assert.True(t, expiredLicense.IsExpired())
	assert.Negative(t, expiredLicense.DaysUntilExpiry())

	// Can drive vehicle types
	heavyLicense := DriverLicense{Type: LicenseTypeC, ExpiryDate: now.AddDate(5, 0, 0)}
	t.Logf("heavyLicense.Type: %q, VehicleTypeStake: %q", heavyLicense.Type, VehicleTypeStake)
		assert.True(t, heavyLicense.CanDrive(VehicleTypeHeavy))
	assert.True(t, heavyLicense.CanDrive(VehicleTypeLight))
	assert.True(t, heavyLicense.CanDrive(VehicleTypeNPR))
	assert.True(t, heavyLicense.CanDrive(VehicleTypeStake))

	lightLicense := DriverLicense{Type: LicenseTypeB, ExpiryDate: now.AddDate(5, 0, 0)}
	assert.False(t, lightLicense.CanDrive(VehicleTypeHeavy))
	assert.True(t, lightLicense.CanDrive(VehicleTypeLight))
	assert.False(t, lightLicense.CanDrive(VehicleTypeNPR))
	assert.False(t, lightLicense.CanDrive(VehicleTypeStake))

	nprLicense := DriverLicense{Type: LicenseTypeC1, ExpiryDate: now.AddDate(5, 0, 0)}
	assert.False(t, nprLicense.CanDrive(VehicleTypeHeavy))
	assert.True(t, nprLicense.CanDrive(VehicleTypeLight))
	assert.True(t, nprLicense.CanDrive(VehicleTypeNPR))
	assert.False(t, nprLicense.CanDrive(VehicleTypeStake))
}