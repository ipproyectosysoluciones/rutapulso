package domain

import (
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// DOMAIN EVENTS - Vehicle Lifecycle
// =============================================================================

// VehicleEventType represents the type of vehicle lifecycle event
type VehicleEventType string

const (
	VehicleEventCreated          VehicleEventType = "vehicle.created"
	VehicleEventUpdated          VehicleEventType = "vehicle.updated"
	VehicleEventStatusChanged    VehicleEventType = "vehicle.status_changed"
	VehicleEventAssigned         VehicleEventType = "vehicle.assigned"
	VehicleEventUnassigned       VehicleEventType = "vehicle.unassigned"
	VehicleEventOdometerUpdated  VehicleEventType = "vehicle.odometer_updated"
	VehicleEventDocumentAdded    VehicleEventType = "vehicle.document_added"
	VehicleEventDocumentRemoved  VehicleEventType = "vehicle.document_removed"
	VehicleEventDocumentExpiring VehicleEventType = "vehicle.document_expiring"
	VehicleEventDocumentExpired  VehicleEventType = "vehicle.document_expired"
	VehicleEventMaintenanceDue   VehicleEventType = "vehicle.maintenance_due"
	VehicleEventDeleted          VehicleEventType = "vehicle.deleted"
)

// VehicleEvent represents a domain event for vehicle lifecycle
type VehicleEvent struct {
	EventID       uuid.UUID              `json:"event_id"`
	EventType     VehicleEventType       `json:"event_type"`
	TenantID      uuid.UUID              `json:"tenant_id"`
	VehicleID     uuid.UUID              `json:"vehicle_id"`
	Timestamp     time.Time              `json:"timestamp"`
	Payload       map[string]interface{} `json:"payload"`
	CorrelationID string                 `json:"correlation_id,omitempty"`
	CausationID   string                 `json:"causation_id,omitempty"`
}

// NewVehicleEvent creates a new vehicle domain event
func NewVehicleEvent(eventType VehicleEventType, tenantID, vehicleID uuid.UUID, payload map[string]interface{}) *VehicleEvent {
	return &VehicleEvent{
		EventID:   uuid.New(),
		EventType: eventType,
		TenantID:  tenantID,
		VehicleID: vehicleID,
		Timestamp: time.Now().UTC(),
		Payload:   payload,
	}
}

// ToSharedEvent converts to shared.Event for event bus
func (e *VehicleEvent) ToSharedEvent() (*shared.Event, error) {
	return shared.NewEventWithCorrelation(
		string(e.EventType),
		e.VehicleID.String(),
		e.TenantID,
		e.CorrelationID,
		e.CausationID,
		e.Payload,
	)
}

// =============================================================================
// VEHICLE EVENT FACTORIES
// =============================================================================

// NewVehicleCreatedEvent creates a vehicle created event
func NewVehicleCreatedEvent(tenantID, vehicleID uuid.UUID, vehicle *Vehicle) *VehicleEvent {
	return NewVehicleEvent(VehicleEventCreated, tenantID, vehicleID, map[string]interface{}{
		"vin":           vehicle.VIN.String(),
		"license_plate": vehicle.LicensePlate.String(),
		"vehicle_type":  vehicle.VehicleType.String(),
		"brand":         vehicle.Brand,
		"model":         vehicle.Model,
		"year":          vehicle.Year,
		"status":        vehicle.Status.String(),
	})
}

// NewVehicleStatusChangedEvent creates a vehicle status changed event
func NewVehicleStatusChangedEvent(tenantID, vehicleID uuid.UUID, oldStatus, newStatus VehicleStatus) *VehicleEvent {
	return NewVehicleEvent(VehicleEventStatusChanged, tenantID, vehicleID, map[string]interface{}{
		"old_status": oldStatus.String(),
		"new_status": newStatus.String(),
	})
}

// NewVehicleAssignedEvent creates a vehicle assigned event
func NewVehicleAssignedEvent(tenantID, vehicleID, driverID uuid.UUID, fleetID *uuid.UUID) *VehicleEvent {
	payload := map[string]interface{}{
		"driver_id": driverID,
	}
	if fleetID != nil {
		payload["fleet_id"] = fleetID
	}
	return NewVehicleEvent(VehicleEventAssigned, tenantID, vehicleID, payload)
}

// NewVehicleUnassignedEvent creates a vehicle unassigned event
func NewVehicleUnassignedEvent(tenantID, vehicleID, driverID uuid.UUID) *VehicleEvent {
	return NewVehicleEvent(VehicleEventUnassigned, tenantID, vehicleID, map[string]interface{}{
		"driver_id": driverID,
	})
}

// NewVehicleOdometerUpdatedEvent creates an odometer updated event
func NewVehicleOdometerUpdatedEvent(tenantID, vehicleID uuid.UUID, oldOdometer, newOdometer int64, source string) *VehicleEvent {
	return NewVehicleEvent(VehicleEventOdometerUpdated, tenantID, vehicleID, map[string]interface{}{
		"old_odometer": oldOdometer,
		"new_odometer": newOdometer,
		"distance":     newOdometer - oldOdometer,
		"source":       source,
	})
}

// NewVehicleDocumentAddedEvent creates a document added event
func NewVehicleDocumentAddedEvent(tenantID, vehicleID, documentID uuid.UUID, docType DocumentType, expiryDate time.Time) *VehicleEvent {
	return NewVehicleEvent(VehicleEventDocumentAdded, tenantID, vehicleID, map[string]interface{}{
		"document_id":   documentID,
		"document_type": string(docType),
		"expiry_date":   expiryDate,
	})
}

// NewVehicleDocumentExpiringEvent creates a document expiring soon event
func NewVehicleDocumentExpiringEvent(tenantID, vehicleID, documentID uuid.UUID, docType DocumentType, daysUntilExpiry int) *VehicleEvent {
	return NewVehicleEvent(VehicleEventDocumentExpiring, tenantID, vehicleID, map[string]interface{}{
		"document_id":       documentID,
		"document_type":     string(docType),
		"days_until_expiry": daysUntilExpiry,
	})
}

// NewVehicleDocumentExpiredEvent creates a document expired event
func NewVehicleDocumentExpiredEvent(tenantID, vehicleID, documentID uuid.UUID, docType DocumentType) *VehicleEvent {
	return NewVehicleEvent(VehicleEventDocumentExpired, tenantID, vehicleID, map[string]interface{}{
		"document_id":   documentID,
		"document_type": string(docType),
	})
}

// NewVehicleMaintenanceDueEvent creates a maintenance due event
func NewVehicleMaintenanceDueEvent(tenantID, vehicleID uuid.UUID, currentOdometer, maintenanceOdometer int64) *VehicleEvent {
	return NewVehicleEvent(VehicleEventMaintenanceDue, tenantID, vehicleID, map[string]interface{}{
		"current_odometer":     currentOdometer,
		"maintenance_odometer": maintenanceOdometer,
		"km_until_maintenance": maintenanceOdometer - currentOdometer,
	})
}

// NewVehicleDeletedEvent creates a vehicle deleted event
func NewVehicleDeletedEvent(tenantID, vehicleID uuid.UUID, deletedBy uuid.UUID) *VehicleEvent {
	return NewVehicleEvent(VehicleEventDeleted, tenantID, vehicleID, map[string]interface{}{
		"deleted_by": deletedBy,
	})
}

// =============================================================================
// DRIVER EVENTS
// =============================================================================

type DriverEventType string

const (
	DriverEventCreated        DriverEventType = "driver.created"
	DriverEventUpdated        DriverEventType = "driver.updated"
	DriverEventStatusChanged  DriverEventType = "driver.status_changed"
	DriverEventLicenseUpdated DriverEventType = "driver.license_updated"
	DriverEventDeleted        DriverEventType = "driver.deleted"
)

type DriverEvent struct {
	EventID       uuid.UUID              `json:"event_id"`
	EventType     DriverEventType        `json:"event_type"`
	TenantID      uuid.UUID              `json:"tenant_id"`
	DriverID      uuid.UUID              `json:"driver_id"`
	Timestamp     time.Time              `json:"timestamp"`
	Payload       map[string]interface{} `json:"payload"`
	CorrelationID string                 `json:"correlation_id,omitempty"`
	CausationID   string                 `json:"causation_id,omitempty"`
}

func NewDriverEvent(eventType DriverEventType, tenantID, driverID uuid.UUID, payload map[string]interface{}) *DriverEvent {
	return &DriverEvent{
		EventID:   uuid.New(),
		EventType: eventType,
		TenantID:  tenantID,
		DriverID:  driverID,
		Timestamp: time.Now().UTC(),
		Payload:   payload,
	}
}

// ToSharedEvent converts to shared.Event for event bus
func (e *DriverEvent) ToSharedEvent() (*shared.Event, error) {
	return shared.NewEventWithCorrelation(
		string(e.EventType),
		e.DriverID.String(),
		e.TenantID,
		e.CorrelationID,
		e.CausationID,
		e.Payload,
	)
}

// NewDriverCreatedEvent creates a driver created event
func NewDriverCreatedEvent(tenantID, driverID uuid.UUID, driver *Driver) *DriverEvent {
	return NewDriverEvent(DriverEventCreated, tenantID, driverID, map[string]interface{}{
		"first_name":     driver.FirstName,
		"last_name":      driver.LastName,
		"email":          driver.Email,
		"phone":          driver.Phone,
		"license_type":   string(driver.License.Type),
		"license_expiry": driver.License.ExpiryDate,
	})
}

// NewDriverStatusChangedEvent creates a driver status changed event
func NewDriverStatusChangedEvent(tenantID, driverID uuid.UUID, oldStatus, newStatus string) *DriverEvent {
	return NewDriverEvent(DriverEventStatusChanged, tenantID, driverID, map[string]interface{}{
		"old_status": oldStatus,
		"new_status": newStatus,
	})
}

// NewDriverLicenseUpdatedEvent creates a driver license updated event
func NewDriverLicenseUpdatedEvent(tenantID, driverID uuid.UUID, oldExpiry, newExpiry time.Time, licenseType LicenseType) *DriverEvent {
	return NewDriverEvent(DriverEventLicenseUpdated, tenantID, driverID, map[string]interface{}{
		"old_expiry":   oldExpiry,
		"new_expiry":   newExpiry,
		"license_type": string(licenseType),
	})
}

// =============================================================================
// FLEET EVENTS
// =============================================================================

type FleetEventType string

const (
	FleetEventCreated        FleetEventType = "fleet.created"
	FleetEventUpdated        FleetEventType = "fleet.updated"
	FleetEventDeleted        FleetEventType = "fleet.deleted"
	FleetEventVehicleAdded   FleetEventType = "fleet.vehicle_added"
	FleetEventVehicleRemoved FleetEventType = "fleet.vehicle_removed"
)

type FleetEvent struct {
	EventID       uuid.UUID              `json:"event_id"`
	EventType     FleetEventType         `json:"event_type"`
	TenantID      uuid.UUID              `json:"tenant_id"`
	FleetID       uuid.UUID              `json:"fleet_id"`
	Timestamp     time.Time              `json:"timestamp"`
	Payload       map[string]interface{} `json:"payload"`
	CorrelationID string                 `json:"correlation_id,omitempty"`
	CausationID   string                 `json:"causation_id,omitempty"`
}

func NewFleetEvent(eventType FleetEventType, tenantID, fleetID uuid.UUID, payload map[string]interface{}) *FleetEvent {
	return &FleetEvent{
		EventID:   uuid.New(),
		EventType: eventType,
		TenantID:  tenantID,
		FleetID:   fleetID,
		Timestamp: time.Now().UTC(),
		Payload:   payload,
	}
}

// ToSharedEvent converts to shared.Event for event bus
func (e *FleetEvent) ToSharedEvent() (*shared.Event, error) {
	return shared.NewEventWithCorrelation(
		string(e.EventType),
		e.FleetID.String(),
		e.TenantID,
		e.CorrelationID,
		e.CausationID,
		e.Payload,
	)
}

// NewFleetCreatedEvent creates a fleet created event
func NewFleetCreatedEvent(tenantID, fleetID uuid.UUID, fleet *Fleet) *FleetEvent {
	return NewFleetEvent(FleetEventCreated, tenantID, fleetID, map[string]interface{}{
		"name":    fleet.Name,
		"code":    fleet.Code,
		"country": fleet.Country,
	})
}

// NewFleetVehicleAddedEvent creates a vehicle added to fleet event
func NewFleetVehicleAddedEvent(tenantID, fleetID, vehicleID uuid.UUID) *FleetEvent {
	return NewFleetEvent(FleetEventVehicleAdded, tenantID, fleetID, map[string]interface{}{
		"vehicle_id": vehicleID,
	})
}

// NewFleetVehicleRemovedEvent creates a vehicle removed from fleet event
func NewFleetVehicleRemovedEvent(tenantID, fleetID, vehicleID uuid.UUID) *FleetEvent {
	return NewFleetEvent(FleetEventVehicleRemoved, tenantID, fleetID, map[string]interface{}{
		"vehicle_id": vehicleID,
	})
}
