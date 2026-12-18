package domain

import (
	"errors"
	"math"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// VEHICLE TYPE
// =============================================================================

type VehicleType string

const (
	VehicleTypeHeavy  VehicleType = "HEAVY"  // Carga pesada (> 10 ton)
	VehicleTypeLight  VehicleType = "LIGHT"  // Carga liviana (<= 3.5 ton)
	VehicleTypeNPR    VehicleType = "NPR"    // Nissan Diesel Pickup / Camión ligero 3-5 ton
	VehicleTypeStake  VehicleType = "STAKE"  // Estacas / Plataforma con estacas removibles
)

func ParseVehicleType(s string) (VehicleType, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "HEAVY", "PESADA", "CARGA_PESADA":
		return VehicleTypeHeavy, nil
	case "LIGHT", "LIVIANA", "CARGA_LIVIANA":
		return VehicleTypeLight, nil
	case "NPR":
		return VehicleTypeNPR, nil
	case "STAKE", "ESTACAS", "PLATAFORMA":
		return VehicleTypeStake, nil
	default:
		return "", shared.NewValidationError("domain.ParseVehicleType", "invalid vehicle type", nil).
			WithDetail("value", s)
	}
}

func (vt VehicleType) String() string {
	return string(vt)
}

func (vt VehicleType) Valid() bool {
	switch vt {
	case VehicleTypeHeavy, VehicleTypeLight, VehicleTypeNPR, VehicleTypeStake:
		return true
	default:
		return false
	}
}

// DefaultMaintenanceIntervalKm returns default maintenance interval in km for vehicle type
func (vt VehicleType) DefaultMaintenanceIntervalKm() int64 {
	switch vt {
	case VehicleTypeHeavy:
		return 10000
	case VehicleTypeLight:
		return 5000
	case VehicleTypeNPR:
		return 8000
	case VehicleTypeStake:
		return 12000
	default:
		return 10000
	}
}

// =============================================================================
// VEHICLE STATUS
// =============================================================================

type VehicleStatus string

const (
	VehicleStatusActive       VehicleStatus = "ACTIVE"
	VehicleStatusInMaintenance VehicleStatus = "IN_MAINTENANCE"
	VehicleStatusAvailable    VehicleStatus = "AVAILABLE"
	VehicleStatusSold         VehicleStatus = "SOLD"
	VehicleStatusRetired      VehicleStatus = "RETIRED"
	VehicleStatusReserve      VehicleStatus = "RESERVE"
)

func ParseVehicleStatus(s string) (VehicleStatus, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "ACTIVE", "ACTIVO":
		return VehicleStatusActive, nil
	case "IN_MAINTENANCE", "EN_MANTENIMIENTO", "MAINTENANCE":
		return VehicleStatusInMaintenance, nil
	case "AVAILABLE", "DISPONIBLE":
		return VehicleStatusAvailable, nil
	case "SOLD", "VENDIDO":
		return VehicleStatusSold, nil
	case "RETIRED", "BAJA", "RETIRADO":
		return VehicleStatusRetired, nil
	case "RESERVE", "RESERVA":
		return VehicleStatusReserve, nil
	default:
		return "", shared.NewValidationError("domain.ParseVehicleStatus", "invalid vehicle status", nil).
			WithDetail("value", s)
	}
}

func (vs VehicleStatus) String() string {
	return string(vs)
}

func (vs VehicleStatus) Valid() bool {
	switch vs {
	case VehicleStatusActive, VehicleStatusInMaintenance, VehicleStatusAvailable,
		VehicleStatusSold, VehicleStatusRetired, VehicleStatusReserve:
		return true
	default:
		return false
	}
}

func (vs VehicleStatus) IsOperational() bool {
	return vs == VehicleStatusActive || vs == VehicleStatusAvailable
}

// =============================================================================
// VIN (Vehicle Identification Number)
// =============================================================================

var vinRegex = regexp.MustCompile(`^[A-HJ-NPR-Z0-9]{17}$`)

type VIN string

func ParseVIN(s string) (VIN, error) {
	trimmed := strings.ToUpper(strings.TrimSpace(s))
	if !vinRegex.MatchString(trimmed) {
		return "", shared.NewValidationError("domain.ParseVIN", "invalid VIN format (must be 17 alphanumeric chars, no I/O/Q)", nil).
			WithDetail("value", s).
			WithDetail("expected_format", "17 characters A-H, J-N, P-R, Z, 0-9")
	}
	return VIN(trimmed), nil
}

func (v VIN) String() string {
	return string(v)
}

func (v VIN) Valid() bool {
	return vinRegex.MatchString(string(v))
}

// WMI returns World Manufacturer Identifier (first 3 chars)
func (v VIN) WMI() string {
	if len(v) >= 3 {
		return string(v[:3])
	}
	return ""
}

// VDS returns Vehicle Descriptor Section (chars 4-9)
func (v VIN) VDS() string {
	if len(v) >= 9 {
		return string(v[3:9])
	}
	return ""
}

// VIS returns Vehicle Identifier Section (chars 10-17)
func (v VIN) VIS() string {
	if len(v) >= 17 {
		return string(v[9:])
	}
	return ""
}

// ModelYear returns model year from VIN (10th character)
func (v VIN) ModelYear() (int, error) {
	if len(v) < 10 {
		return 0, errors.New("VIN too short")
	}
	yearChar := v[9]
	yearMap := map[byte]int{
		'A': 1980, 'B': 1981, 'C': 1982, 'D': 1983, 'E': 1984, 'F': 1985, 'G': 1986, 'H': 1987,
		'J': 1988, 'K': 1989, 'L': 1990, 'M': 1991, 'N': 1992, 'P': 1993, 'R': 1994, 'S': 1995,
		'T': 1996, 'V': 1997, 'W': 1998, 'X': 1999, 'Y': 2000, '1': 2001, '2': 2002, '3': 2003,
		'4': 2004, '5': 2005, '6': 2006, '7': 2007, '8': 2008, '9': 2009,
	}
	if y, ok := yearMap[yearChar]; ok {
		return y, nil
	}
	// 2010+ uses A-Y again
	if yearChar >= 'A' && yearChar <= 'Y' && yearChar != 'I' && yearChar != 'O' && yearChar != 'Q' {
		return 2010 + int(yearChar-'A'), nil
	}
	return 0, errors.New("invalid year character in VIN")
}

// =============================================================================
// LICENSE PLATE
// =============================================================================

// LicensePlate formats by country
var licensePlatePatterns = map[string]*regexp.Regexp{
	"CO": regexp.MustCompile(`^[A-Z]{3}\d{3}$`),          // ABC123
	"CL": regexp.MustCompile(`^[A-Z]{2}\d{2}[A-Z]{2}$`),  // AB12CD
	"MX": regexp.MustCompile(`^[A-Z]{3}\d{3,4}$`),        // ABC1234
	"AR": regexp.MustCompile(`^[A-Z]{2,3}\d{3}[A-Z]{2}$`), // AB123CD
	"US": regexp.MustCompile(`^[A-Z0-9]{1,7}$`),          // Variable
}

type LicensePlate struct {
	Value  string
	Country string
}

func ParseLicensePlate(value, country string) (LicensePlate, error) {
	// Remove all spaces and trim
	trimmed := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(value), " ", ""))
	country = strings.ToUpper(strings.TrimSpace(country))

	pattern, ok := licensePlatePatterns[country]
	if !ok {
		// Generic validation for unsupported countries
		if len(trimmed) < 3 || len(trimmed) > 10 {
			return LicensePlate{}, shared.NewValidationError("domain.ParseLicensePlate", "invalid license plate length", nil).
				WithDetail("value", value).
				WithDetail("country", country)
		}
	} else if !pattern.MatchString(trimmed) {
		return LicensePlate{}, shared.NewValidationError("domain.ParseLicensePlate", "invalid license plate format for country", nil).
			WithDetail("value", value).
			WithDetail("country", country).
			WithDetail("expected_format", pattern.String())
	}

	return LicensePlate{Value: trimmed, Country: country}, nil
}

func (lp LicensePlate) String() string {
	return lp.Value
}

func (lp LicensePlate) Valid() bool {
	pattern, ok := licensePlatePatterns[lp.Country]
	if !ok {
		return len(lp.Value) >= 3 && len(lp.Value) <= 10
	}
	return pattern.MatchString(lp.Value)
}

// =============================================================================
// GPS LOCATION
// =============================================================================

type GPSLocation struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
	Altitude  float64 `json:"altitude,omitempty"` // meters
	Accuracy  float64 `json:"accuracy,omitempty"` // meters
	Timestamp time.Time `json:"timestamp"`
}

func NewGPSLocation(lat, lng float64) (GPSLocation, error) {
	if lat < -90 || lat > 90 {
		return GPSLocation{}, shared.NewValidationError("domain.NewGPSLocation", "latitude out of range [-90, 90]", nil).
			WithDetail("latitude", lat)
	}
	if lng < -180 || lng > 180 {
		return GPSLocation{}, shared.NewValidationError("domain.NewGPSLocation", "longitude out of range [-180, 180]", nil).
			WithDetail("longitude", lng)
	}
	return GPSLocation{
		Latitude:  lat,
		Longitude: lng,
		Timestamp: time.Now().UTC(),
	}, nil
}

func (g GPSLocation) Valid() bool {
	return g.Latitude >= -90 && g.Latitude <= 90 && g.Longitude >= -180 && g.Longitude <= 180
}

func (g GPSLocation) DistanceTo(other GPSLocation) float64 {
	// Haversine formula
	const R = 6371000 // Earth radius in meters
	lat1 := g.Latitude * math.Pi / 180
	lat2 := other.Latitude * math.Pi / 180
	dLat := (other.Latitude - g.Latitude) * math.Pi / 180
	dLon := (other.Longitude - g.Longitude) * math.Pi / 180

	a := math.Sin(dLat/2)*math.Sin(dLat/2) + math.Cos(lat1)*math.Cos(lat2)*math.Sin(dLon/2)*math.Sin(dLon/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return R * c
}

// =============================================================================
// ODOMETER READING
// =============================================================================

type OdometerReading struct {
	Value     int64     `json:"value"`      // kilometers
	Timestamp time.Time `json:"timestamp"`
	Source    string    `json:"source"`     // GPS, MANUAL, CANBUS, OBDII
	VehicleID uuid.UUID `json:"vehicle_id"`
}

func NewOdometerReading(vehicleID uuid.UUID, value int64, source string) (OdometerReading, error) {
	if value < 0 {
		return OdometerReading{}, shared.NewValidationError("domain.NewOdometerReading", "odometer cannot be negative", nil).
			WithDetail("value", value)
	}
	validSources := map[string]bool{"GPS": true, "MANUAL": true, "CANBUS": true, "OBDII": true}
	if !validSources[strings.ToUpper(source)] {
		return OdometerReading{}, shared.NewValidationError("domain.NewOdometerReading", "invalid odometer source", nil).
			WithDetail("source", source).
			WithDetail("valid_sources", "GPS, MANUAL, CANBUS, OBDII")
	}
	return OdometerReading{
		VehicleID: vehicleID,
		Value:     value,
		Timestamp: time.Now().UTC(),
		Source:    strings.ToUpper(source),
	}, nil
}

func (o OdometerReading) Valid() bool {
	return o.Value >= 0 && o.VehicleID != uuid.Nil
}

// =============================================================================
// DRIVER LICENSE
// =============================================================================

type LicenseType string

const (
	LicenseTypeA1 LicenseType = "A1" // Motocicletas
	LicenseTypeA2 LicenseType = "A2" // Motocicletas hasta 35kW
	LicenseTypeA  LicenseType = "A"  // Motocicletas
	LicenseTypeB1 LicenseType = "B1" // Vehículos livianos
	LicenseTypeB  LicenseType = "B"  // Vehículos hasta 3.5 ton
	LicenseTypeC1 LicenseType = "C1" // Camiones 3.5-7.5 ton
	LicenseTypeC  LicenseType = "C"  // Camiones > 7.5 ton
	LicenseTypeD1 LicenseType = "D1" // Minibús
	LicenseTypeD  LicenseType = "D"  // Autobús
	LicenseTypeE  LicenseType = "E"  // Articulados
)

type DriverLicense struct {
	Number       string       `json:"number"`
	Type         LicenseType  `json:"type"`
	IssueDate    time.Time    `json:"issue_date"`
	ExpiryDate   time.Time    `json:"expiry_date"`
	Country      string       `json:"country"`       // CO, CL, MX, AR
	Restrictions string       `json:"restrictions"`  // ej: "lentes", "auditivo"
}

func (dl DriverLicense) Valid() bool {
	return dl.Number != "" && dl.Type != "" && !dl.ExpiryDate.IsZero() && !dl.ExpiryDate.Before(time.Now())
}

func (dl DriverLicense) IsExpired() bool {
	return time.Now().After(dl.ExpiryDate)
}

func (dl DriverLicense) DaysUntilExpiry() int {
	if dl.ExpiryDate.IsZero() {
		return -1
	}
	return int(time.Until(dl.ExpiryDate).Hours() / 24)
}

func (dl DriverLicense) CanDrive(vehicleType VehicleType) bool {
	switch vehicleType {
	case VehicleTypeHeavy:
		return dl.Type == LicenseTypeC || dl.Type == LicenseTypeE
	case VehicleTypeLight:
		return dl.Type == LicenseTypeB || dl.Type == LicenseTypeB1 || dl.Type == LicenseTypeC || dl.Type == LicenseTypeC1 || dl.Type == LicenseTypeE
	case VehicleTypeNPR:
		return dl.Type == LicenseTypeC1 || dl.Type == LicenseTypeC || dl.Type == LicenseTypeE
	case VehicleTypeStake:
		return dl.Type == LicenseTypeC || dl.Type == LicenseTypeE
	default:
		return false
	}
}