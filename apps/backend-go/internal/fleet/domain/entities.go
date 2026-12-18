package domain

import (
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// VEHICLE ENTITY
// =============================================================================

type Vehicle struct {
	ID              uuid.UUID       `json:"id"`
	TenantID        uuid.UUID       `json:"tenant_id"`
	FleetID         *uuid.UUID      `json:"fleet_id,omitempty"`
	VIN             VIN             `json:"vin"`
	LicensePlate    LicensePlate    `json:"license_plate"`
	VehicleType     VehicleType     `json:"vehicle_type"`
	Brand           string          `json:"brand"`
	Model           string          `json:"model"`
	Year            int             `json:"year"`
	Engine          string          `json:"engine,omitempty"`
	Transmission    string          `json:"transmission,omitempty"`
	TareWeight      int64           `json:"tare_weight,omitempty"`       // kg
	PayloadCapacity int64           `json:"payload_capacity,omitempty"`  // kg
	AxleConfig      string          `json:"axle_config,omitempty"`
	Status          VehicleStatus   `json:"status"`
	Odometer        int64           `json:"odometer"`                    // km
	EngineHours     int64           `json:"engine_hours,omitempty"`
	FuelType        string          `json:"fuel_type,omitempty"`         // diesel, gasoline, electric, hybrid, CNG, LNG
	Color           string          `json:"color,omitempty"`
	Notes           string          `json:"notes,omitempty"`
	CreatedAt       time.Time       `json:"created_at"`
	UpdatedAt       time.Time       `json:"updated_at"`
	DeletedAt       *time.Time      `json:"deleted_at,omitempty"`
}

// NewVehicle creates a new vehicle with validation
func NewVehicle(tenantID uuid.UUID, vin VIN, licensePlate LicensePlate, vehicleType VehicleType, brand, model string, year int) (*Vehicle, error) {
	if year < 1980 || year > time.Now().Year()+1 {
		return nil, ErrValidation("domain.NewVehicle", "invalid year", nil).
			WithDetail("year", year)
	}
	if brand == "" || model == "" {
		return nil, ErrValidation("domain.NewVehicle", "brand and model are required", nil)
	}

	now := time.Now().UTC()
	return &Vehicle{
		ID:              uuid.New(),
		TenantID:        tenantID,
		VIN:             vin,
		LicensePlate:    licensePlate,
		VehicleType:     vehicleType,
		Brand:           brand,
		Model:           model,
		Year:            year,
		Status:          VehicleStatusAvailable,
		Odometer:        0,
		FuelType:        "diesel",
		CreatedAt:       now,
		UpdatedAt:       now,
	}, nil
}

// UpdateOdometer updates the vehicle's odometer reading
func (v *Vehicle) UpdateOdometer(newOdometer int64, source string) error {
	if newOdometer < v.Odometer {
		return ErrValidation("domain.Vehicle.UpdateOdometer", "odometer cannot decrease", nil).
			WithDetail("current", v.Odometer).
			WithDetail("new", newOdometer)
	}
	v.Odometer = newOdometer
	v.UpdatedAt = time.Now().UTC()
	return nil
}

// AssignToFleet assigns the vehicle to a fleet
func (v *Vehicle) AssignToFleet(fleetID uuid.UUID) {
	v.FleetID = &fleetID
	v.UpdatedAt = time.Now().UTC()
}

// UnassignFromFleet removes the vehicle from its fleet
func (v *Vehicle) UnassignFromFleet() {
	v.FleetID = nil
	v.UpdatedAt = time.Now().UTC()
}

// ChangeStatus changes the vehicle status
func (v *Vehicle) ChangeStatus(status VehicleStatus) {
	v.Status = status
	v.UpdatedAt = time.Now().UTC()
}

// SoftDelete marks the vehicle as deleted
func (v *Vehicle) SoftDelete() {
	now := time.Now().UTC()
	v.DeletedAt = &now
	v.Status = VehicleStatusRetired
	v.UpdatedAt = now
}

// IsDeleted returns true if the vehicle is soft deleted
func (v *Vehicle) IsDeleted() bool {
	return v.DeletedAt != nil
}

// CanBeAssigned returns true if the vehicle can be assigned to a driver
func (v *Vehicle) CanBeAssigned() bool {
	return v.Status == VehicleStatusAvailable || v.Status == VehicleStatusActive
}

// =============================================================================
// DRIVER ENTITY
// =============================================================================

type Driver struct {
	ID            uuid.UUID       `json:"id"`
	TenantID      uuid.UUID       `json:"tenant_id"`
	FirstName     string          `json:"first_name"`
	LastName      string          `json:"last_name"`
	Email         string          `json:"email,omitempty"`
	Phone         string          `json:"phone,omitempty"`
	License       DriverLicense   `json:"license"`
	Status        string          `json:"status"` // active, inactive, suspended
	HireDate      time.Time       `json:"hire_date"`
	TerminationDate *time.Time    `json:"termination_date,omitempty"`
	EmergencyContact string        `json:"emergency_contact,omitempty"`
	EmergencyPhone string          `json:"emergency_phone,omitempty"`
	Address       string          `json:"address,omitempty"`
	Notes         string          `json:"notes,omitempty"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
	DeletedAt     *time.Time      `json:"deleted_at,omitempty"`
}

// FullName returns the driver's full name
func (d *Driver) FullName() string {
	return d.FirstName + " " + d.LastName
}

// IsActive returns true if the driver is active
func (d *Driver) IsActive() bool {
	return d.Status == "active" && d.DeletedAt == nil && d.License.Valid()
}

// CanDriveVehicle returns true if the driver can drive the given vehicle type
func (d *Driver) CanDriveVehicle(vehicleType VehicleType) bool {
	return d.License.CanDrive(vehicleType) && d.IsActive() && d.License.Valid()
}

// =============================================================================
// FLEET ENTITY
// =============================================================================

type Fleet struct {
	ID          uuid.UUID  `json:"id"`
	TenantID    uuid.UUID  `json:"tenant_id"`
	ParentID    *uuid.UUID `json:"parent_id,omitempty"`
	Name        string     `json:"name"`
	Description string     `json:"description,omitempty"`
	Code        string     `json:"code"` // short code for reference
	Country     string     `json:"country"` // CO, CL, MX, AR
	Timezone    string     `json:"timezone"`
	Currency    string     `json:"currency"`
	IsActive    bool       `json:"is_active"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
	DeletedAt   *time.Time `json:"deleted_at,omitempty"`
}

// NewFleet creates a new fleet
func NewFleet(tenantID uuid.UUID, name, code, country string, parentID *uuid.UUID) (*Fleet, error) {
	if name == "" || code == "" {
		return nil, ErrValidation("domain.NewFleet", "name and code are required", nil)
	}
	validCountries := map[string]bool{"CO": true, "CL": true, "MX": true, "AR": true}
	if !validCountries[country] {
		return nil, ErrValidation("domain.NewFleet", "invalid country", nil).
			WithDetail("country", country)
	}

	now := time.Now().UTC()
	return &Fleet{
		ID:          uuid.New(),
		TenantID:    tenantID,
		ParentID:    parentID,
		Name:        name,
		Code:        code,
		Country:     country,
		Timezone:    getTimezoneForCountry(country),
		Currency:    getCurrencyForCountry(country),
		IsActive:    true,
		CreatedAt:   now,
		UpdatedAt:   now,
	}, nil
}

func getTimezoneForCountry(country string) string {
	switch country {
	case "CO":
		return "America/Bogota"
	case "CL":
		return "America/Santiago"
	case "MX":
		return "America/Mexico_City"
	case "AR":
		return "America/Argentina/Buenos_Aires"
	default:
		return "UTC"
	}
}

func getCurrencyForCountry(country string) string {
	switch country {
	case "CO":
		return "COP"
	case "CL":
		return "CLP"
	case "MX":
		return "MXN"
	case "AR":
		return "ARS"
	default:
		return "USD"
	}
}

// =============================================================================
// VEHICLE DOCUMENT ENTITY
// =============================================================================

type DocumentType string

const (
	DocumentTypeSOAT           DocumentType = "SOAT"
	DocumentTypeTecnomecanica  DocumentType = "TECNOMECANICA"
	DocumentTypeInsurance      DocumentType = "INSURANCE"
	DocumentTypeRegistration   DocumentType = "REGISTRATION"
	DocumentTypePermit         DocumentType = "PERMIT"
	DocumentTypeInspection     DocumentType = "INSPECTION"
	DocumentTypeOther          DocumentType = "OTHER"
)

type VehicleDocument struct {
	ID            uuid.UUID     `json:"id"`
	TenantID      uuid.UUID     `json:"tenant_id"`
	VehicleID     uuid.UUID     `json:"vehicle_id"`
	Type          DocumentType  `json:"type"`
	Number        string        `json:"number"`
	IssueDate     time.Time     `json:"issue_date"`
	ExpiryDate    time.Time     `json:"expiry_date"`
	IssuingEntity string        `json:"issuing_entity,omitempty"`
	FileURL       string        `json:"file_url,omitempty"`
	Status        string        `json:"status"` // valid, expiring, expired, cancelled
	Notes         string        `json:"notes,omitempty"`
	CreatedAt     time.Time     `json:"created_at"`
	UpdatedAt     time.Time     `json:"updated_at"`
	DeletedAt     *time.Time    `json:"deleted_at,omitempty"`
}

// IsExpired returns true if the document is expired
func (d *VehicleDocument) IsExpired() bool {
	return time.Now().After(d.ExpiryDate)
}

// IsExpiringSoon returns true if the document expires within the given days
func (d *VehicleDocument) IsExpiringSoon(withinDays int) bool {
	if d.IsExpired() {
		return false
	}
	return time.Until(d.ExpiryDate).Hours()/24 <= float64(withinDays)
}

// =============================================================================
// VEHICLE ASSIGNMENT ENTITY
// =============================================================================

type AssignmentStatus string

const (
	AssignmentStatusActive     AssignmentStatus = "ACTIVE"
	AssignmentStatusCompleted  AssignmentStatus = "COMPLETED"
	AssignmentStatusCancelled  AssignmentStatus = "CANCELLED"
)

type VehicleAssignment struct {
	ID            uuid.UUID        `json:"id"`
	TenantID      uuid.UUID        `json:"tenant_id"`
	VehicleID     uuid.UUID        `json:"vehicle_id"`
	DriverID      uuid.UUID        `json:"driver_id"`
	FleetID       *uuid.UUID       `json:"fleet_id,omitempty"`
	StartDate     time.Time        `json:"start_date"`
	EndDate       *time.Time       `json:"end_date,omitempty"`
	StartOdometer int64            `json:"start_odometer"`
	EndOdometer   *int64           `json:"end_odometer,omitempty"`
	Status        AssignmentStatus `json:"status"`
	Notes         string           `json:"notes,omitempty"`
	CreatedAt     time.Time        `json:"created_at"`
	UpdatedAt     time.Time        `json:"updated_at"`
	DeletedAt     *time.Time       `json:"deleted_at,omitempty"`
}

// Complete marks the assignment as completed
func (a *VehicleAssignment) Complete(endOdometer int64, notes string) error {
	if a.Status != AssignmentStatusActive {
		return ErrValidation("domain.VehicleAssignment.Complete", "assignment is not active", nil)
	}
	if endOdometer < a.StartOdometer {
		return ErrValidation("domain.VehicleAssignment.Complete", "end odometer cannot be less than start", nil).
			WithDetail("start_odometer", a.StartOdometer).
			WithDetail("end_odometer", endOdometer)
	}
	now := time.Now().UTC()
	a.EndDate = &now
	a.EndOdometer = &endOdometer
	a.Status = AssignmentStatusCompleted
	a.Notes = notes
	a.UpdatedAt = now
	return nil
}

// Cancel cancels the assignment
func (a *VehicleAssignment) Cancel(notes string) error {
	if a.Status != AssignmentStatusActive {
		return ErrValidation("domain.VehicleAssignment.Cancel", "assignment is not active", nil)
	}
	now := time.Now().UTC()
	a.EndDate = &now
	a.Status = AssignmentStatusCancelled
	a.Notes = notes
	a.UpdatedAt = now
	return nil
}

// IsActive returns true if the assignment is active
func (a *VehicleAssignment) IsActive() bool {
	return a.Status == AssignmentStatusActive && a.EndDate == nil
}

// Duration returns the duration of the assignment
func (a *VehicleAssignment) Duration() time.Duration {
	end := a.EndDate
	if end == nil {
		end = new(time.Time)
		*end = time.Now().UTC()
	}
	return end.Sub(a.StartDate)
}

// Distance returns the distance traveled during the assignment
func (a *VehicleAssignment) Distance() int64 {
	if a.EndOdometer == nil {
		return 0
	}
	return *a.EndOdometer - a.StartOdometer
}

// =============================================================================
// ERROR HELPERS
// =============================================================================

func ErrValidation(op, message string, err error) *shared.AppError {
	return shared.NewValidationError(op, message, err)
}