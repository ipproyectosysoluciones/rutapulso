package domain

import (
	"errors"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// MAINTENANCE TYPE
// =============================================================================

type MaintenanceType string

const (
	MaintenanceTypePreventive   MaintenanceType = "PREVENTIVE"
	MaintenanceTypeCorrective   MaintenanceType = "CORRECTIVE"
	MaintenanceTypePredictive   MaintenanceType = "PREDICTIVE"
	MaintenanceTypeInspection   MaintenanceType = "INSPECTION"
	MaintenanceTypeWarranty     MaintenanceType = "WARRANTY"
	MaintenanceTypeRecall       MaintenanceType = "RECALL"
)

func ParseMaintenanceType(s string) (MaintenanceType, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "PREVENTIVE", "PREVENTIVO":
		return MaintenanceTypePreventive, nil
	case "CORRECTIVE", "CORRECTIVO":
		return MaintenanceTypeCorrective, nil
	case "PREDICTIVE", "PREDICTIVO":
		return MaintenanceTypePredictive, nil
	case "INSPECTION", "INSPECCION":
		return MaintenanceTypeInspection, nil
	case "WARRANTY", "GARANTIA":
		return MaintenanceTypeWarranty, nil
	case "RECALL", "LLAMADO_REVISION":
		return MaintenanceTypeRecall, nil
	default:
		return "", shared.NewValidationError("domain.ParseMaintenanceType", "invalid maintenance type", nil).
			WithDetail("value", s)
	}
}

func (mt MaintenanceType) String() string {
	return string(mt)
}

func (mt MaintenanceType) Valid() bool {
	switch mt {
	case MaintenanceTypePreventive, MaintenanceTypeCorrective, MaintenanceTypePredictive,
		MaintenanceTypeInspection, MaintenanceTypeWarranty, MaintenanceTypeRecall:
		return true
	default:
		return false
	}
}

func (mt MaintenanceType) IsPlanned() bool {
	return mt == MaintenanceTypePreventive || mt == MaintenanceTypePredictive || mt == MaintenanceTypeInspection
}

// =============================================================================
// MAINTENANCE STATUS
// =============================================================================

type MaintenanceStatus string

const (
	MaintenanceStatusScheduled    MaintenanceStatus = "SCHEDULED"
	MaintenanceStatusInProgress   MaintenanceStatus = "IN_PROGRESS"
	MaintenanceStatusCompleted    MaintenanceStatus = "COMPLETED"
	MaintenanceStatusCancelled    MaintenanceStatus = "CANCELLED"
	MaintenanceStatusOnHold       MaintenanceStatus = "ON_HOLD"
	MaintenanceStatusPendingParts MaintenanceStatus = "PENDING_PARTS"
	MaintenanceStatusPendingAuth  MaintenanceStatus = "PENDING_AUTH"
)

func ParseMaintenanceStatus(s string) (MaintenanceStatus, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "SCHEDULED", "PROGRAMADO":
		return MaintenanceStatusScheduled, nil
	case "IN_PROGRESS", "EN_PROGRESO", "EN_CURSO":
		return MaintenanceStatusInProgress, nil
	case "COMPLETED", "COMPLETADO", "FINALIZADO":
		return MaintenanceStatusCompleted, nil
	case "CANCELLED", "CANCELADO":
		return MaintenanceStatusCancelled, nil
	case "ON_HOLD", "EN_ESPERA", "PAUSADO":
		return MaintenanceStatusOnHold, nil
	case "PENDING_PARTS", "PENDIENTE_REPUESTOS":
		return MaintenanceStatusPendingParts, nil
	case "PENDING_AUTH", "PENDIENTE_AUTORIZACION":
		return MaintenanceStatusPendingAuth, nil
	default:
		return "", shared.NewValidationError("domain.ParseMaintenanceStatus", "invalid maintenance status", nil).
			WithDetail("value", s)
	}
}

func (ms MaintenanceStatus) String() string {
	return string(ms)
}

func (ms MaintenanceStatus) Valid() bool {
	switch ms {
	case MaintenanceStatusScheduled, MaintenanceStatusInProgress, MaintenanceStatusCompleted,
		MaintenanceStatusCancelled, MaintenanceStatusOnHold, MaintenanceStatusPendingParts,
		MaintenanceStatusPendingAuth:
		return true
	default:
		return false
	}
}

func (ms MaintenanceStatus) IsFinal() bool {
	return ms == MaintenanceStatusCompleted || ms == MaintenanceStatusCancelled
}

func (ms MaintenanceStatus) IsActive() bool {
	return ms == MaintenanceStatusInProgress || ms == MaintenanceStatusPendingParts || ms == MaintenanceStatusPendingAuth
}

// =============================================================================
// MAINTENANCE PRIORITY
// =============================================================================

type MaintenancePriority string

const (
	MaintenancePriorityLow      MaintenancePriority = "LOW"
	MaintenancePriorityNormal   MaintenancePriority = "NORMAL"
	MaintenancePriorityHigh     MaintenancePriority = "HIGH"
	MaintenancePriorityCritical MaintenancePriority = "CRITICAL"
)

func ParseMaintenancePriority(s string) (MaintenancePriority, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "LOW", "BAJA":
		return MaintenancePriorityLow, nil
	case "NORMAL", "MEDIA":
		return MaintenancePriorityNormal, nil
	case "HIGH", "ALTA":
		return MaintenancePriorityHigh, nil
	case "CRITICAL", "CRITICA":
		return MaintenancePriorityCritical, nil
	default:
		return "", shared.NewValidationError("domain.ParseMaintenancePriority", "invalid maintenance priority", nil).
			WithDetail("value", s)
	}
}

func (mp MaintenancePriority) String() string {
	return string(mp)
}

func (mp MaintenancePriority) Valid() bool {
	switch mp {
	case MaintenancePriorityLow, MaintenancePriorityNormal, MaintenancePriorityHigh, MaintenancePriorityCritical:
		return true
	default:
		return false
	}
}

func (mp MaintenancePriority) Weight() int {
	switch mp {
	case MaintenancePriorityLow:
		return 1
	case MaintenancePriorityNormal:
		return 2
	case MaintenancePriorityHigh:
		return 3
	case MaintenancePriorityCritical:
		return 4
	default:
		return 0
	}
}

// =============================================================================
// WORK ORDER NUMBER
// =============================================================================

var workOrderNumberRegex = regexp.MustCompile(`^WO-[A-Z]{2,3}-\d{4}-\d{6}$`)

type WorkOrderNumber string

func ParseWorkOrderNumber(s string) (WorkOrderNumber, error) {
	trimmed := strings.ToUpper(strings.TrimSpace(s))
	if !workOrderNumberRegex.MatchString(trimmed) {
		return "", shared.NewValidationError("domain.ParseWorkOrderNumber", "invalid work order number format", nil).
			WithDetail("value", s).
			WithDetail("expected_format", "WO-XXX-YYYY-NNNNNN")
	}
	return WorkOrderNumber(trimmed), nil
}

func GenerateWorkOrderNumber(tenantCode string) (WorkOrderNumber, error) {
	if len(tenantCode) < 2 || len(tenantCode) > 3 {
		return "", errors.New("tenant code must be 2-3 characters")
	}
	now := time.Now()
	year := now.Format("2006")
	seq := now.Format("0102150405") // MMDDHHMMSS - not ideal but works for demo
	return WorkOrderNumber("WO-" + strings.ToUpper(tenantCode) + "-" + year + "-" + seq), nil
}

func (won WorkOrderNumber) String() string {
	return string(won)
}

func (won WorkOrderNumber) Valid() bool {
	return workOrderNumberRegex.MatchString(string(won))
}

// =============================================================================
// SERVICE PROVIDER
// =============================================================================

type ServiceProvider struct {
	ID          uuid.UUID `json:"id"`
	TenantID    uuid.UUID `json:"tenant_id"`
	Name        string    `json:"name"`
	Code        string    `json:"code"`          // short code
	Type        string    `json:"type"`          // internal, external, dealer
	ContactName string    `json:"contact_name"`
	Email       string    `json:"email,omitempty"`
	Phone       string    `json:"phone,omitempty"`
	Address     string    `json:"address,omitempty"`
	TaxID       string    `json:"tax_id,omitempty"` // NIT, RUT, etc.
	IsActive    bool      `json:"is_active"`
	Rating      float64   `json:"rating,omitempty"` // 1-5
	Notes       string    `json:"notes,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	DeletedAt   *time.Time `json:"deleted_at,omitempty"`
}

func NewServiceProvider(tenantID uuid.UUID, name, code, providerType string) (*ServiceProvider, error) {
	if name == "" || code == "" {
		return nil, shared.NewValidationError("domain.NewServiceProvider", "name and code are required", nil)
	}
	validTypes := map[string]bool{"internal": true, "external": true, "dealer": true}
	if !validTypes[providerType] {
		return nil, shared.NewValidationError("domain.NewServiceProvider", "invalid provider type", nil).
			WithDetail("type", providerType).
			WithDetail("valid_types", "internal, external, dealer")
	}
	now := time.Now().UTC()
	return &ServiceProvider{
		ID:       uuid.New(),
		TenantID: tenantID,
		Name:     name,
		Code:     strings.ToUpper(code),
		Type:     providerType,
		IsActive: true,
		CreatedAt: now,
		UpdatedAt: now,
	}, nil
}

// =============================================================================
// MAINTENANCE ITEM (task within a work order)
// =============================================================================

type MaintenanceItemStatus string

const (
	MaintenanceItemStatusPending  MaintenanceItemStatus = "PENDING"
	MaintenanceItemStatusInProgress MaintenanceItemStatus = "IN_PROGRESS"
	MaintenanceItemStatusCompleted MaintenanceItemStatus = "COMPLETED"
	MaintenanceItemStatusSkipped  MaintenanceItemStatus = "SKIPPED"
	MaintenanceItemStatusFailed   MaintenanceItemStatus = "FAILED"
)

type MaintenanceItem struct {
	ID              uuid.UUID             `json:"id"`
	TenantID        uuid.UUID             `json:"tenant_id"`
	WorkOrderID     uuid.UUID             `json:"work_order_id"`
	Sequence        int                   `json:"sequence"`         // order of execution
	Name            string                `json:"name"`             // e.g., "Cambio de aceite", "Inspección frenos"
	Description     string                `json:"description,omitempty"`
	Category        string                `json:"category,omitempty"` // engine, brakes, transmission, electrical, etc.
	EstimatedHours  float64               `json:"estimated_hours"`
	ActualHours     float64               `json:"actual_hours,omitempty"`
	Status          MaintenanceItemStatus `json:"status"`
	AssignedTo      *uuid.UUID            `json:"assigned_to,omitempty"` // mechanic ID
	Notes           string                `json:"notes,omitempty"`
	CreatedAt       time.Time             `json:"created_at"`
	UpdatedAt       time.Time             `json:"updated_at"`
}

func NewMaintenanceItem(tenantID, workOrderID uuid.UUID, sequence int, name string, estimatedHours float64) (*MaintenanceItem, error) {
	if name == "" {
		return nil, shared.NewValidationError("domain.NewMaintenanceItem", "name is required", nil)
	}
	if estimatedHours < 0 {
		return nil, shared.NewValidationError("domain.NewMaintenanceItem", "estimated hours cannot be negative", nil).
			WithDetail("estimated_hours", estimatedHours)
	}
	now := time.Now().UTC()
	return &MaintenanceItem{
		ID:             uuid.New(),
		TenantID:       tenantID,
		WorkOrderID:    workOrderID,
		Sequence:       sequence,
		Name:           name,
		EstimatedHours: estimatedHours,
		Status:         MaintenanceItemStatusPending,
		CreatedAt:      now,
		UpdatedAt:      now,
	}, nil
}

func (mi *MaintenanceItem) Complete(actualHours float64, notes string) error {
	if mi.Status == MaintenanceItemStatusCompleted {
		return shared.NewValidationError("domain.MaintenanceItem.Complete", "item already completed", nil)
	}
	mi.Status = MaintenanceItemStatusCompleted
	mi.ActualHours = actualHours
	mi.Notes = notes
	mi.UpdatedAt = time.Now().UTC()
	return nil
}

func (mi *MaintenanceItem) Skip(notes string) error {
	if mi.Status == MaintenanceItemStatusCompleted {
		return shared.NewValidationError("domain.MaintenanceItem.Skip", "cannot skip completed item", nil)
	}
	mi.Status = MaintenanceItemStatusSkipped
	mi.Notes = notes
	mi.UpdatedAt = time.Now().UTC()
	return nil
}

// =============================================================================
// MAINTENANCE SCHEDULE (recurring maintenance plans)
// =============================================================================

type ScheduleFrequency string

const (
	ScheduleFrequencyKilometers ScheduleFrequency = "KILOMETERS"
	ScheduleFrequencyHours      ScheduleFrequency = "HOURS"
	ScheduleFrequencyDays       ScheduleFrequency = "DAYS"
	ScheduleFrequencyMonths     ScheduleFrequency = "MONTHS"
)

type MaintenanceSchedule struct {
	ID              uuid.UUID         `json:"id"`
	TenantID        uuid.UUID         `json:"tenant_id"`
	FleetID         *uuid.UUID        `json:"fleet_id,omitempty"`   // if null, applies to all fleets
	VehicleType     *VehicleType      `json:"vehicle_type,omitempty"` // if null, applies to all types
	Name            string            `json:"name"`                 // e.g., "Mantenimiento 10k km"
	Description     string            `json:"description,omitempty"`
	Frequency       ScheduleFrequency `json:"frequency"`
	Interval        int64             `json:"interval"`             // e.g., 10000 for 10k km
	Type            MaintenanceType   `json:"type"`
	Priority        MaintenancePriority `json:"priority"`
	Items           []ScheduleItem    `json:"items"`                // predefined tasks
	IsActive        bool              `json:"is_active"`
	LastRunAt       *time.Time        `json:"last_run_at,omitempty"`
	NextDueAt       *time.Time        `json:"next_due_at,omitempty"`
	CreatedAt       time.Time         `json:"created_at"`
	UpdatedAt       time.Time         `json:"updated_at"`
	DeletedAt       *time.Time        `json:"deleted_at,omitempty"`
}

type ScheduleItem struct {
	Sequence       int     `json:"sequence"`
	Name           string  `json:"name"`
	Description    string  `json:"description,omitempty"`
	Category       string  `json:"category,omitempty"`
	EstimatedHours float64 `json:"estimated_hours"`
}

func NewMaintenanceSchedule(tenantID uuid.UUID, name string, frequency ScheduleFrequency, interval int64, mType MaintenanceType) (*MaintenanceSchedule, error) {
	if name == "" {
		return nil, shared.NewValidationError("domain.NewMaintenanceSchedule", "name is required", nil)
	}
	if interval <= 0 {
		return nil, shared.NewValidationError("domain.NewMaintenanceSchedule", "interval must be positive", nil).
			WithDetail("interval", interval)
	}
	validFrequencies := map[ScheduleFrequency]bool{
		ScheduleFrequencyKilometers: true,
		ScheduleFrequencyHours:      true,
		ScheduleFrequencyDays:       true,
		ScheduleFrequencyMonths:     true,
	}
	if !validFrequencies[frequency] {
		return nil, shared.NewValidationError("domain.NewMaintenanceSchedule", "invalid frequency", nil).
			WithDetail("frequency", frequency)
	}
	now := time.Now().UTC()
	return &MaintenanceSchedule{
		ID:          uuid.New(),
		TenantID:    tenantID,
		Name:        name,
		Frequency:   frequency,
		Interval:    interval,
		Type:        mType,
		Priority:    MaintenancePriorityNormal,
		Items:       []ScheduleItem{},
		IsActive:    true,
		CreatedAt:   now,
		UpdatedAt:   now,
	}, nil
}

func (ms *MaintenanceSchedule) AddItem(item ScheduleItem) {
	item.Sequence = len(ms.Items) + 1
	ms.Items = append(ms.Items, item)
	ms.UpdatedAt = time.Now().UTC()
}

func (ms *MaintenanceSchedule) IsDue(currentValue int64, lastServiceValue int64) bool {
	if !ms.IsActive {
		return false
	}
	if lastServiceValue == 0 {
		return true // first service
	}
	return (currentValue - lastServiceValue) >= ms.Interval
}

// =============================================================================
// ERROR HELPERS
// =============================================================================

func ErrValidation(op, message string, err error) *shared.AppError {
	return shared.NewValidationError(op, message, err)
}