package application

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// WorkOrderUseCase handles work order business logic
type WorkOrderUseCase struct {
	repo              interfaces.WorkOrderRepository
	vehicleRepo       interfaces.VehicleRepository
	scheduleRepo      interfaces.MaintenanceScheduleRepository
	providerRepo      interfaces.ServiceProviderRepository
	eventPublisher    interfaces.EventPublisher
}

// NewWorkOrderUseCase creates a new work order use case
func NewWorkOrderUseCase(
	repo interfaces.WorkOrderRepository,
	vehicleRepo interfaces.VehicleRepository,
	scheduleRepo interfaces.MaintenanceScheduleRepository,
	providerRepo interfaces.ServiceProviderRepository,
	eventPublisher interfaces.EventPublisher,
) *WorkOrderUseCase {
	return &WorkOrderUseCase{
		repo:           repo,
		vehicleRepo:    vehicleRepo,
		scheduleRepo:   scheduleRepo,
		providerRepo:   providerRepo,
		eventPublisher: eventPublisher,
	}
}

// CreateWorkOrder creates a new work order
func (uc *WorkOrderUseCase) CreateWorkOrder(ctx context.Context, input CreateWorkOrderInput) (*domain.WorkOrder, error) {
	// Validate vehicle exists
	vehicle, err := uc.vehicleRepo.GetByID(ctx, input.VehicleID)
	if err != nil {
		return nil, fmt.Errorf("vehicle not found: %w", err)
	}

	// Check if vehicle can have maintenance
	if !vehicle.CanBeAssigned() && input.Type != domain.MaintenanceTypeCorrective {
		return nil, shared.NewValidationError("WorkOrderUseCase.CreateWorkOrder", "vehicle not available for maintenance", nil).
			WithDetail("vehicle_status", vehicle.Status.String())
	}

	// Generate work order number if not provided
	woNumber := input.WorkOrderNumber
	if woNumber == "" {
		// Get tenant code from context or use default
		tenantCode := "FL" // TODO: get from tenant context
		generated, err := domain.GenerateWorkOrderNumber(tenantCode)
		if err != nil {
			return nil, err
		}
		woNumber = generated
	}

	// Create work order
	wo, err := domain.NewWorkOrder(
		input.TenantID,
		input.VehicleID,
		woNumber,
		input.Type,
		input.Title,
		input.Odometer,
	)
	if err != nil {
		return nil, err
	}

	// Set optional fields
	if input.FleetID != nil {
		wo.FleetID = input.FleetID
	}
	if input.Description != "" {
		wo.Description = input.Description
	}
	if input.Priority != "" {
		wo.Priority = input.Priority
	}
	if input.ScheduledDate != nil {
		wo.ScheduledDate = input.ScheduledDate
	}
	if input.ServiceProviderID != nil {
		wo.ServiceProviderID = input.ServiceProviderID
	}
	if input.EngineHours > 0 {
		wo.EngineHoursAtStart = input.EngineHours
	}
	wo.EstimatedHours = input.EstimatedHours
	wo.EstimatedCost = input.EstimatedCost

	// If created from schedule, link it
	if input.ScheduleID != nil {
		wo.ScheduleID = input.ScheduleID
	}

	// Add items if provided
	for _, item := range input.Items {
		mi, err := domain.NewMaintenanceItem(input.TenantID, wo.ID, item.Sequence, item.Name, item.EstimatedHours)
		if err != nil {
			return nil, err
		}
		mi.Description = item.Description
		mi.Category = item.Category
		if item.AssignedTo != nil {
			mi.AssignedTo = item.AssignedTo
		}
		wo.AddItem(mi)
	}

	// Save
	if err := uc.repo.Create(ctx, wo); err != nil {
		return nil, fmt.Errorf("create work order: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		uc.eventPublisher.Publish(ctx, "maintenance.workorder.created", wo)
	}

	return wo, nil
}

// GetWorkOrder retrieves a work order by ID
func (uc *WorkOrderUseCase) GetWorkOrder(ctx context.Context, id uuid.UUID) (*domain.WorkOrder, error) {
	wo, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Load items
	items, err := uc.repo.GetItems(ctx, id)
	if err != nil {
		return nil, err
	}
	wo.Items = items

	// Load vehicle
	vehicle, err := uc.vehicleRepo.GetByID(ctx, wo.VehicleID)
	if err == nil {
		wo.Vehicle = vehicle
	}

	// Load service provider if external
	if wo.ServiceProviderID != nil && uc.providerRepo != nil {
		provider, err := uc.providerRepo.GetByID(ctx, *wo.ServiceProviderID)
		if err == nil {
			wo.ServiceProvider = provider
		}
	}

	return wo, nil
}

// UpdateWorkOrder updates a work order
func (uc *WorkOrderUseCase) UpdateWorkOrder(ctx context.Context, id uuid.UUID, input UpdateWorkOrderInput) (*domain.WorkOrder, error) {
	wo, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if !wo.CanBeModified() {
		return nil, shared.NewValidationError("WorkOrderUseCase.UpdateWorkOrder", "work order cannot be modified", nil).
			WithDetail("status", wo.Status.String())
	}

	// Update fields
	if input.Title != "" {
		wo.Title = input.Title
	}
	if input.Description != "" {
		wo.Description = input.Description
	}
	if input.Priority != "" {
		wo.Priority = input.Priority
	}
	if input.ScheduledDate != nil {
		wo.ScheduledDate = input.ScheduledDate
	}
	if input.ServiceProviderID != nil {
		wo.ServiceProviderID = input.ServiceProviderID
	}
	if input.EstimatedHours > 0 {
		wo.EstimatedHours = input.EstimatedHours
	}
	if input.EstimatedCost > 0 {
		wo.EstimatedCost = input.EstimatedCost
	}
	if input.Notes != "" {
		wo.Notes = input.Notes
	}

	wo.UpdatedAt = time.Now().UTC()

	if err := uc.repo.Update(ctx, wo); err != nil {
		return nil, fmt.Errorf("update work order: %w", err)
	}

	return wo, nil
}

// StartWorkOrder starts a work order
func (uc *WorkOrderUseCase) StartWorkOrder(ctx context.Context, id uuid.UUID, mechanicID uuid.UUID) (*domain.WorkOrder, error) {
	wo, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := wo.Start(mechanicID); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, wo); err != nil {
		return nil, fmt.Errorf("update work order: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		uc.eventPublisher.Publish(ctx, "maintenance.workorder.started", wo)
	}

	return wo, nil
}

// CompleteWorkOrder completes a work order
func (uc *WorkOrderUseCase) CompleteWorkOrder(ctx context.Context, id uuid.UUID, input CompleteWorkOrderInput) (*domain.WorkOrder, error) {
	wo, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := wo.Complete(input.ActualHours, input.ActualCost, input.CompletionNotes, input.Odometer, input.EngineHours); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, wo); err != nil {
		return nil, fmt.Errorf("update work order: %w", err)
	}

	// Update vehicle odometer if provided
	if input.Odometer > 0 {
		if err := uc.vehicleRepo.UpdateOdometer(ctx, wo.VehicleID, input.Odometer, "maintenance"); err != nil {
			// Log error but don't fail - odometer update is secondary
			// TODO: log error
		}
	}

	// Publish event
	if uc.eventPublisher != nil {
		uc.eventPublisher.Publish(ctx, "maintenance.workorder.completed", wo)
	}

	return wo, nil
}

// CancelWorkOrder cancels a work order
func (uc *WorkOrderUseCase) CancelWorkOrder(ctx context.Context, id uuid.UUID, reason string) (*domain.WorkOrder, error) {
	wo, err := uc.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := wo.Cancel(reason); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, wo); err != nil {
		return nil, fmt.Errorf("update work order: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		uc.eventPublisher.Publish(ctx, "maintenance.workorder.cancelled", wo)
	}

	return wo, nil
}

// AddItem adds an item to a work order
func (uc *WorkOrderUseCase) AddItem(ctx context.Context, workOrderID uuid.UUID, input AddItemInput) (*domain.MaintenanceItem, error) {
	wo, err := uc.repo.GetByID(ctx, workOrderID)
	if err != nil {
		return nil, err
	}

	if !wo.CanBeModified() {
		return nil, shared.NewValidationError("WorkOrderUseCase.AddItem", "work order cannot be modified", nil).
			WithDetail("status", wo.Status.String())
	}

	item, err := domain.NewMaintenanceItem(wo.TenantID, workOrderID, input.Sequence, input.Name, input.EstimatedHours)
	if err != nil {
		return nil, err
	}
	item.Description = input.Description
	item.Category = input.Category
	if input.AssignedTo != nil {
		item.AssignedTo = input.AssignedTo
	}

	if err := wo.AddItem(item); err != nil {
		return nil, err
	}

	if err := uc.repo.Update(ctx, wo); err != nil {
		return nil, fmt.Errorf("update work order: %w", err)
	}

	// Save item
	if err := uc.repo.CreateItem(ctx, item); err != nil {
		return nil, fmt.Errorf("create item: %w", err)
	}

	return item, nil
}

// UpdateItem updates a maintenance item
func (uc *WorkOrderUseCase) UpdateItem(ctx context.Context, workOrderID, itemID uuid.UUID, input UpdateItemInput) (*domain.MaintenanceItem, error) {
	wo, err := uc.repo.GetByID(ctx, workOrderID)
	if err != nil {
		return nil, err
	}

	item := wo.GetItemByID(itemID)
	if item == nil {
		return nil, shared.NewNotFoundError("WorkOrderUseCase.UpdateItem", "item not found")
	}

	if input.Name != "" {
		item.Name = input.Name
	}
	if input.Description != "" {
		item.Description = input.Description
	}
	if input.Category != "" {
		item.Category = input.Category
	}
	if input.EstimatedHours > 0 {
		item.EstimatedHours = input.EstimatedHours
	}
	if input.AssignedTo != nil {
		item.AssignedTo = input.AssignedTo
	}
	item.UpdatedAt = time.Now().UTC()

	if err := uc.repo.UpdateItem(ctx, item); err != nil {
		return nil, fmt.Errorf("update item: %w", err)
	}

	return item, nil
}

// CompleteItem marks an item as completed
func (uc *WorkOrderUseCase) CompleteItem(ctx context.Context, workOrderID, itemID uuid.UUID, actualHours float64, notes string) (*domain.MaintenanceItem, error) {
	wo, err := uc.repo.GetByID(ctx, workOrderID)
	if err != nil {
		return nil, err
	}

	item := wo.GetItemByID(itemID)
	if item == nil {
		return nil, shared.NewNotFoundError("WorkOrderUseCase.CompleteItem", "item not found")
	}

	if err := item.Complete(actualHours, notes); err != nil {
		return nil, err
	}

	if err := uc.repo.UpdateItem(ctx, item); err != nil {
		return nil, fmt.Errorf("update item: %w", err)
	}

	return item, nil
}

// SkipItem marks an item as skipped
func (uc *WorkOrderUseCase) SkipItem(ctx context.Context, workOrderID, itemID uuid.UUID, notes string) (*domain.MaintenanceItem, error) {
	wo, err := uc.repo.GetByID(ctx, workOrderID)
	if err != nil {
		return nil, err
	}

	item := wo.GetItemByID(itemID)
	if item == nil {
		return nil, shared.NewNotFoundError("WorkOrderUseCase.SkipItem", "item not found")
	}

	if err := item.Skip(notes); err != nil {
		return nil, err
	}

	if err := uc.repo.UpdateItem(ctx, item); err != nil {
		return nil, fmt.Errorf("update item: %w", err)
	}

	return item, nil
}

// ListWorkOrders lists work orders with filters
func (uc *WorkOrderUseCase) ListWorkOrders(ctx context.Context, filter interfaces.WorkOrderFilter, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	return uc.repo.List(ctx, filter, page)
}

// GetWorkOrdersByVehicle gets work orders for a vehicle
func (uc *WorkOrderUseCase) GetWorkOrdersByVehicle(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	return uc.repo.GetByVehicleID(ctx, vehicleID, page)
}

// GetWorkOrdersByStatus gets work orders by status
func (uc *WorkOrderUseCase) GetWorkOrdersByStatus(ctx context.Context, status domain.MaintenanceStatus, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	filter := interfaces.WorkOrderFilter{
		Status: &status,
	}
	return uc.repo.List(ctx, filter, page)
}

// GetOverdueWorkOrders gets overdue work orders
func (uc *WorkOrderUseCase) GetOverdueWorkOrders(ctx context.Context, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	return uc.repo.GetOverdue(ctx, page)
}

// GetMaintenanceHistory gets maintenance history for a vehicle
func (uc *WorkOrderUseCase) GetMaintenanceHistory(ctx context.Context, vehicleID uuid.UUID) (*domain.MaintenanceHistory, error) {
	return uc.repo.GetHistory(ctx, vehicleID)
}

// Input types
type CreateWorkOrderInput struct {
	TenantID          uuid.UUID
	FleetID           *uuid.UUID
	VehicleID         uuid.UUID
	WorkOrderNumber   domain.WorkOrderNumber
	Type              domain.MaintenanceType
	Title             string
	Description       string
	Priority          domain.MaintenancePriority
	Odometer          int64
	EngineHours       int64
	ScheduledDate     *time.Time
	ServiceProviderID *uuid.UUID
	ScheduleID        *uuid.UUID
	EstimatedHours    float64
	EstimatedCost     float64
	Items             []CreateItemInput
}

type CreateItemInput struct {
	Sequence       int
	Name           string
	Description    string
	Category       string
	EstimatedHours float64
	AssignedTo     *uuid.UUID
}

type UpdateWorkOrderInput struct {
	Title             string
	Description       string
	Priority          domain.MaintenancePriority
	ScheduledDate     *time.Time
	ServiceProviderID *uuid.UUID
	EstimatedHours    float64
	EstimatedCost     float64
	Notes             string
}

type CompleteWorkOrderInput struct {
	ActualHours      float64
	ActualCost       float64
	CompletionNotes  string
	Odometer         int64
	EngineHours      int64
}

type AddItemInput struct {
	Sequence       int
	Name           string
	Description    string
	Category       string
	EstimatedHours float64
	AssignedTo     *uuid.UUID
}

type UpdateItemInput struct {
	Name           string
	Description    string
	Category       string
	EstimatedHours float64
	AssignedTo     *uuid.UUID
}