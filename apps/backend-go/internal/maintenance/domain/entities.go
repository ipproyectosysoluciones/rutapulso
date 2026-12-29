package domain

import (
	"time"

	"github.com/google/uuid"
	fleetdomain "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
)

// =============================================================================
// WORK ORDER (Maintenance Order)
// =============================================================================

type WorkOrder struct {
	ID                 uuid.UUID           `json:"id"`
	TenantID           uuid.UUID           `json:"tenant_id"`
	FleetID            *uuid.UUID          `json:"fleet_id,omitempty"`
	VehicleID          uuid.UUID           `json:"vehicle_id"`
	WorkOrderNumber    WorkOrderNumber     `json:"work_order_number"`
	ScheduleID         *uuid.UUID          `json:"schedule_id,omitempty"` // if generated from schedule
	Type               MaintenanceType     `json:"type"`
	Status             MaintenanceStatus   `json:"status"`
	Priority           MaintenancePriority `json:"priority"`
	Title              string              `json:"title"`
	Description        string              `json:"description,omitempty"`
	OdometerAtStart    int64               `json:"odometer_at_start"`
	EngineHoursAtStart int64               `json:"engine_hours_at_start"`
	ScheduledDate      *time.Time          `json:"scheduled_date,omitempty"`
	StartedAt          *time.Time          `json:"started_at,omitempty"`
	CompletedAt        *time.Time          `json:"completed_at,omitempty"`
	EstimatedHours     float64             `json:"estimated_hours"`
	ActualHours        float64             `json:"actual_hours,omitempty"`
	EstimatedCost      float64             `json:"estimated_cost,omitempty"` // in tenant currency
	ActualCost         float64             `json:"actual_cost,omitempty"`
	ServiceProviderID  *uuid.UUID          `json:"service_provider_id,omitempty"` // external provider
	AssignedMechanicID *uuid.UUID          `json:"assigned_mechanic_id,omitempty"`
	AuthorizedBy       *uuid.UUID          `json:"authorized_by,omitempty"`
	AuthorizedAt       *time.Time          `json:"authorized_at,omitempty"`
	InvoiceNumber      string              `json:"invoice_number,omitempty"`
	InvoiceDate        *time.Time          `json:"invoice_date,omitempty"`
	WarrantyClaim      bool                `json:"warranty_claim"`
	Notes              string              `json:"notes,omitempty"`
	CompletionNotes    string              `json:"completion_notes,omitempty"`
	CreatedAt          time.Time           `json:"created_at"`
	UpdatedAt          time.Time           `json:"updated_at"`
	DeletedAt          *time.Time          `json:"deleted_at,omitempty"`

	// Computed fields (not stored)
	Items           []MaintenanceItem    `json:"items,omitempty"`
	Vehicle         *fleetdomain.Vehicle `json:"vehicle,omitempty"`
	ServiceProvider *ServiceProvider     `json:"service_provider,omitempty"`
}

// NewWorkOrder creates a new work order
func NewWorkOrder(
	tenantID uuid.UUID,
	vehicleID uuid.UUID,
	woNumber WorkOrderNumber,
	mType MaintenanceType,
	title string,
	odometer int64,
) (*WorkOrder, error) {
	if title == "" {
		return nil, ErrValidation("domain.NewWorkOrder", "title is required", nil)
	}
	if odometer < 0 {
		return nil, ErrValidation("domain.NewWorkOrder", "odometer cannot be negative", nil).
			WithDetail("odometer", odometer)
	}
	if !woNumber.Valid() {
		return nil, ErrValidation("domain.NewWorkOrder", "invalid work order number", nil).
			WithDetail("work_order_number", woNumber.String())
	}

	now := time.Now().UTC()
	return &WorkOrder{
		ID:                 uuid.New(),
		TenantID:           tenantID,
		VehicleID:          vehicleID,
		WorkOrderNumber:    woNumber,
		Type:               mType,
		Status:             MaintenanceStatusScheduled,
		Priority:           MaintenancePriorityNormal,
		Title:              title,
		OdometerAtStart:    odometer,
		EngineHoursAtStart: 0,
		EstimatedHours:     0,
		EstimatedCost:      0,
		WarrantyClaim:      false,
		Items:              []MaintenanceItem{},
		CreatedAt:          now,
		UpdatedAt:          now,
	}, nil
}

// Start begins the work order execution
func (wo *WorkOrder) Start(mechanicID uuid.UUID) error {
	if wo.Status != MaintenanceStatusScheduled && wo.Status != MaintenanceStatusPendingAuth {
		return ErrValidation("domain.WorkOrder.Start", "work order cannot be started from current status", nil).
			WithDetail("current_status", wo.Status.String())
	}
	now := time.Now().UTC()
	wo.Status = MaintenanceStatusInProgress
	wo.StartedAt = &now
	wo.AssignedMechanicID = &mechanicID
	wo.UpdatedAt = now
	return nil
}

// Pause puts the work order on hold
func (wo *WorkOrder) Pause(reason string) error {
	if wo.Status != MaintenanceStatusInProgress {
		return ErrValidation("domain.WorkOrder.Pause", "only in-progress work orders can be paused", nil).
			WithDetail("current_status", wo.Status.String())
	}
	wo.Status = MaintenanceStatusOnHold
	wo.Notes = reason
	wo.UpdatedAt = time.Now().UTC()
	return nil
}

// Resume resumes a paused work order
func (wo *WorkOrder) Resume() error {
	if wo.Status != MaintenanceStatusOnHold {
		return ErrValidation("domain.WorkOrder.Resume", "only on-hold work orders can be resumed", nil).
			WithDetail("current_status", wo.Status.String())
	}
	wo.Status = MaintenanceStatusInProgress
	wo.UpdatedAt = time.Now().UTC()
	return nil
}

// Complete marks the work order as completed
func (wo *WorkOrder) Complete(actualHours, actualCost float64, completionNotes string, odometer, engineHours int64) error {
	if wo.Status != MaintenanceStatusInProgress && wo.Status != MaintenanceStatusPendingParts {
		return ErrValidation("domain.WorkOrder.Complete", "work order cannot be completed from current status", nil).
			WithDetail("current_status", wo.Status.String())
	}
	if actualHours < 0 {
		return ErrValidation("domain.WorkOrder.Complete", "actual hours cannot be negative", nil)
	}
	if actualCost < 0 {
		return ErrValidation("domain.WorkOrder.Complete", "actual cost cannot be negative", nil)
	}
	if odometer < wo.OdometerAtStart {
		return ErrValidation("domain.WorkOrder.Complete", "odometer cannot decrease", nil).
			WithDetail("start_odometer", wo.OdometerAtStart).
			WithDetail("current_odometer", odometer)
	}
	now := time.Now().UTC()
	wo.Status = MaintenanceStatusCompleted
	wo.CompletedAt = &now
	wo.ActualHours = actualHours
	wo.ActualCost = actualCost
	wo.CompletionNotes = completionNotes
	wo.OdometerAtStart = odometer
	wo.EngineHoursAtStart = engineHours
	wo.UpdatedAt = now
	return nil
}

// Cancel cancels the work order
func (wo *WorkOrder) Cancel(reason string) error {
	if wo.Status == MaintenanceStatusCompleted || wo.Status == MaintenanceStatusCancelled {
		return ErrValidation("domain.WorkOrder.Cancel", "work order already in final state", nil).
			WithDetail("current_status", wo.Status.String())
	}
	now := time.Now().UTC()
	wo.Status = MaintenanceStatusCancelled
	wo.Notes = reason
	wo.UpdatedAt = now
	return nil
}

// Authorize authorizes the work order
func (wo *WorkOrder) Authorize(authorizedBy uuid.UUID) error {
	if wo.Status != MaintenanceStatusPendingAuth {
		return ErrValidation("domain.WorkOrder.Authorize", "work order is not pending authorization", nil).
			WithDetail("current_status", wo.Status.String())
	}
	now := time.Now().UTC()
	wo.AuthorizedBy = &authorizedBy
	wo.AuthorizedAt = &now
	wo.Status = MaintenanceStatusScheduled
	wo.UpdatedAt = now
	return nil
}

// RequestAuthorization moves to pending auth
func (wo *WorkOrder) RequestAuthorization() error {
	if wo.Status != MaintenanceStatusScheduled {
		return ErrValidation("domain.WorkOrder.RequestAuthorization", "only scheduled work orders can request authorization", nil).
			WithDetail("current_status", wo.Status.String())
	}
	wo.Status = MaintenanceStatusPendingAuth
	wo.UpdatedAt = time.Now().UTC()
	return nil
}

// AddItem adds a maintenance item to the work order
func (wo *WorkOrder) AddItem(item *MaintenanceItem) error {
	if item.WorkOrderID != wo.ID {
		return ErrValidation("domain.WorkOrder.AddItem", "item belongs to different work order", nil)
	}
	item.Sequence = len(wo.Items) + 1
	wo.Items = append(wo.Items, *item)
	wo.EstimatedHours += item.EstimatedHours
	wo.UpdatedAt = time.Now().UTC()
	return nil
}

// GetItemByID returns an item by ID
func (wo *WorkOrder) GetItemByID(itemID uuid.UUID) *MaintenanceItem {
	for i := range wo.Items {
		if wo.Items[i].ID == itemID {
			return &wo.Items[i]
		}
	}
	return nil
}

// TotalEstimatedHours returns sum of estimated hours for all items
func (wo *WorkOrder) TotalEstimatedHours() float64 {
	total := 0.0
	for _, item := range wo.Items {
		total += item.EstimatedHours
	}
	return total
}

// TotalActualHours returns sum of actual hours for completed items
func (wo *WorkOrder) TotalActualHours() float64 {
	total := 0.0
	for _, item := range wo.Items {
		if item.Status == MaintenanceItemStatusCompleted {
			total += item.ActualHours
		}
	}
	return total
}

// Progress returns completion percentage based on items
func (wo *WorkOrder) Progress() float64 {
	if len(wo.Items) == 0 {
		return 0
	}
	completed := 0
	for _, item := range wo.Items {
		if item.Status == MaintenanceItemStatusCompleted {
			completed++
		}
	}
	return float64(completed) / float64(len(wo.Items)) * 100
}

// IsOverdue checks if scheduled date has passed
func (wo *WorkOrder) IsOverdue() bool {
	if wo.ScheduledDate == nil {
		return false
	}
	return wo.Status == MaintenanceStatusScheduled && time.Now().UTC().After(*wo.ScheduledDate)
}

// CanBeModified returns true if work order can be modified
func (wo *WorkOrder) CanBeModified() bool {
	return wo.Status == MaintenanceStatusScheduled || wo.Status == MaintenanceStatusPendingAuth
}

// SoftDelete marks the work order as deleted
func (wo *WorkOrder) SoftDelete() {
	now := time.Now().UTC()
	wo.DeletedAt = &now
	wo.UpdatedAt = now
}

// IsDeleted returns true if soft deleted
func (wo *WorkOrder) IsDeleted() bool {
	return wo.DeletedAt != nil
}

// =============================================================================
// MAINTENANCE HISTORY (aggregated view)
// =============================================================================

type MaintenanceHistory struct {
	VehicleID        uuid.UUID        `json:"vehicle_id"`
	TotalWorkOrders  int              `json:"total_work_orders"`
	CompletedCount   int              `json:"completed_count"`
	CancelledCount   int              `json:"cancelled_count"`
	TotalHours       float64          `json:"total_hours"`
	TotalCost        float64          `json:"total_cost"`
	LastServiceDate  *time.Time       `json:"last_service_date,omitempty"`
	LastServiceType  *MaintenanceType `json:"last_service_type,omitempty"`
	LastOdometer     int64            `json:"last_odometer"`
	NextDueDate      *time.Time       `json:"next_due_date,omitempty"`
	NextDueOdometer  int64            `json:"next_due_odometer"`
	UpcomingServices []WorkOrder      `json:"upcoming_services"`
}
