package domain

import (
	"time"

	"github.com/google/uuid"
)

// Vehicle reference from fleet module (minimal for maintenance context)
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
	Status          VehicleStatus   `json:"status"`
	Odometer        int64           `json:"odometer"`
	EngineHours     int64           `json:"engine_hours,omitempty"`
	FuelType        string          `json:"fuel_type,omitempty"`
	CreatedAt       time.Time       `json:"created_at"`
	UpdatedAt       time.Time       `json:"updated_at"`
	DeletedAt       *time.Time      `json:"deleted_at,omitempty"`
}

func (v *Vehicle) CanBeAssigned() bool {
	return v.Status == VehicleStatusAvailable || v.Status == VehicleStatusActive
}

func (v *Vehicle) IsDeleted() bool {
	return v.DeletedAt != nil
}

// Re-use value objects from fleet (they're shared)
type VIN = string
type LicensePlate = struct {
	Value   string
	Country string
}
type VehicleType = string
type VehicleStatus = string

const (
	VehicleTypeHeavy     VehicleType = "HEAVY"
	VehicleTypeLight     VehicleType = "LIGHT"
	VehicleTypeNPR       VehicleType = "NPR"
	VehicleTypeStake     VehicleType = "STAKE"
)

const (
	VehicleStatusActive       VehicleStatus = "ACTIVE"
	VehicleStatusInMaintenance VehicleStatus = "IN_MAINTENANCE"
	VehicleStatusAvailable    VehicleStatus = "AVAILABLE"
	VehicleStatusSold         VehicleStatus = "SOLD"
	VehicleStatusRetired      VehicleStatus = "RETIRED"
	VehicleStatusReserve      VehicleStatus = "RESERVE"
)