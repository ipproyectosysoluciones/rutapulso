package postgres

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/domain"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

// WorkOrderRepository implements interfaces.WorkOrderRepository
type WorkOrderRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewWorkOrderRepository creates a new work order repository
func NewWorkOrderRepository(db *pgxpool.Pool) *WorkOrderRepository {
	return &WorkOrderRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.WorkOrderRepository = (*WorkOrderRepository)(nil)

func (r *WorkOrderRepository) Create(ctx context.Context, wo *domain.WorkOrder) error {
	dbWO := toDBWorkOrder(wo)
	_, err := r.queries.CreateWorkOrder(ctx, infrastructure.CreateWorkOrderParams{
		ID:                 dbWO.ID,
		TenantID:           dbWO.TenantID,
		FleetID:            dbWO.FleetID,
		VehicleID:          dbWO.VehicleID,
		WorkOrderNumber:    dbWO.WorkOrderNumber,
		ScheduleID:         dbWO.ScheduleID,
		Type:               dbWO.Type,
		Status:             dbWO.Status,
		Priority:           dbWO.Priority,
		Title:              dbWO.Title,
		Description:        dbWO.Description,
		OdometerAtStart:    dbWO.OdometerAtStart,
		EngineHoursAtStart: dbWO.EngineHoursAtStart,
		ScheduledDate:      dbWO.ScheduledDate,
		StartedAt:          dbWO.StartedAt,
		CompletedAt:        dbWO.CompletedAt,
		EstimatedHours:     dbWO.EstimatedHours,
		ActualHours:        dbWO.ActualHours,
		EstimatedCost:      dbWO.EstimatedCost,
		ActualCost:         dbWO.ActualCost,
		ServiceProviderID:  dbWO.ServiceProviderID,
		AssignedMechanicID: dbWO.AssignedMechanicID,
		AuthorizedBy:       dbWO.AuthorizedBy,
		AuthorizedAt:       dbWO.AuthorizedAt,
		InvoiceNumber:      dbWO.InvoiceNumber,
		InvoiceDate:        dbWO.InvoiceDate,
		WarrantyClaim:      dbWO.WarrantyClaim,
		Notes:              dbWO.Notes,
		CompletionNotes:    dbWO.CompletionNotes,
	})
	if err != nil {
		return fmt.Errorf("create work order: %w", err)
	}
	return nil
}

func (r *WorkOrderRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.WorkOrder, error) {
	wo, err := r.queries.GetWorkOrderByID(ctx, infrastructure.GetWorkOrderByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.WorkOrderRepository.GetByID", "work order not found")
		}
		return nil, fmt.Errorf("get work order by id: %w", err)
	}
	return toDomainWorkOrder(&wo), nil
}

func (r *WorkOrderRepository) GetByNumber(ctx context.Context, number domain.WorkOrderNumber) (*domain.WorkOrder, error) {
	wo, err := r.queries.GetWorkOrderByNumber(ctx, infrastructure.GetWorkOrderByNumberParams{
		WorkOrderNumber: string(number),
		Column2:         r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.WorkOrderRepository.GetByNumber", "work order not found")
		}
		return nil, fmt.Errorf("get work order by number: %w", err)
	}
	return toDomainWorkOrder(&wo), nil
}

func (r *WorkOrderRepository) Update(ctx context.Context, wo *domain.WorkOrder) error {
	dbWO := toDBWorkOrder(wo)
	_, err := r.queries.UpdateWorkOrder(ctx, infrastructure.UpdateWorkOrderParams{
		ID:                 dbWO.ID,
		Column2:            dbWO.TenantID,
		FleetID:            dbWO.FleetID,
		ScheduleID:         dbWO.ScheduleID,
		Type:               dbWO.Type,
		Status:             dbWO.Status,
		Priority:           dbWO.Priority,
		Title:              dbWO.Title,
		Description:        dbWO.Description,
		OdometerAtStart:    dbWO.OdometerAtStart,
		EngineHoursAtStart: dbWO.EngineHoursAtStart,
		ScheduledDate:      dbWO.ScheduledDate,
		StartedAt:          dbWO.StartedAt,
		CompletedAt:        dbWO.CompletedAt,
		EstimatedHours:     dbWO.EstimatedHours,
		ActualHours:        dbWO.ActualHours,
		EstimatedCost:      dbWO.EstimatedCost,
		ActualCost:         dbWO.ActualCost,
		ServiceProviderID:  dbWO.ServiceProviderID,
		AssignedMechanicID: dbWO.AssignedMechanicID,
		AuthorizedBy:       dbWO.AuthorizedBy,
		AuthorizedAt:       dbWO.AuthorizedAt,
		InvoiceNumber:      dbWO.InvoiceNumber,
		InvoiceDate:        dbWO.InvoiceDate,
		WarrantyClaim:      dbWO.WarrantyClaim,
		Notes:              dbWO.Notes,
		CompletionNotes:    dbWO.CompletionNotes,
	})
	if err != nil {
		return fmt.Errorf("update work order: %w", err)
	}
	return nil
}

func (r *WorkOrderRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteWorkOrder(ctx, infrastructure.SoftDeleteWorkOrderParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete work order: %w", err)
	}
	return nil
}

func (r *WorkOrderRepository) List(ctx context.Context, filter interfaces.WorkOrderFilter, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	var fleetID, vehicleID, scheduleID, providerID, mechanicID uuid.UUID
	if filter.FleetID != nil {
		fleetID = *filter.FleetID
	}
	if filter.VehicleID != nil {
		vehicleID = *filter.VehicleID
	}
	if filter.ScheduleID != nil {
		scheduleID = *filter.ScheduleID
	}
	if filter.ProviderID != nil {
		providerID = *filter.ProviderID
	}
	if filter.MechanicID != nil {
		mechanicID = *filter.MechanicID
	}

	var mType infrastructure.MaintenanceType
	if filter.Type != nil {
		mType = infrastructure.MaintenanceType(*filter.Type)
	}

	var mStatus infrastructure.MaintenanceStatus
	if filter.Status != nil {
		mStatus = infrastructure.MaintenanceStatus(*filter.Status)
	}

	var mPriority infrastructure.MaintenancePriority
	if filter.Priority != nil {
		mPriority = infrastructure.MaintenancePriority(*filter.Priority)
	}

	var dateFrom, dateTo, scheduledFrom, scheduledTo time.Time
	if filter.DateFrom != nil {
		dateFrom = *filter.DateFrom
	}
	if filter.DateTo != nil {
		dateTo = *filter.DateTo
	}
	if filter.ScheduledFrom != nil {
		scheduledFrom = *filter.ScheduledFrom
	}
	if filter.ScheduledTo != nil {
		scheduledTo = *filter.ScheduledTo
	}

	var overdue bool
	if filter.Overdue != nil {
		overdue = *filter.Overdue
	}

	var warrantyClaim bool
	if filter.WarrantyClaim != nil {
		warrantyClaim = *filter.WarrantyClaim
	}

	// Sort order
	sortBy := "created_at"

	workOrders, err := r.queries.ListWorkOrders(ctx, infrastructure.ListWorkOrdersParams{
		Column1:  r.getTenantID(ctx),
		Column2:  fleetID,
		Column3:  vehicleID,
		Column4:  scheduleID,
		Column5:  providerID,
		Column6:  mType,
		Column7:  mStatus,
		Column8:  mPriority,
		Column9:  mechanicID,
		Column10: dateFrom,
		Column11: dateTo,
		Column12: scheduledFrom,
		Column13: scheduledTo,
		Column14: filter.Search,
		Column15: overdue,
		Column16: warrantyClaim,
		Column17: sortBy,
		Limit:    int32(limit),
		Offset:   int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list work orders: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}

	total, err := r.queries.CountWorkOrders(ctx, infrastructure.CountWorkOrdersParams{
		Column1:  r.getTenantID(ctx),
		Column2:  fleetID,
		Column3:  vehicleID,
		Column4:  scheduleID,
		Column5:  providerID,
		Column6:  mType,
		Column7:  mStatus,
		Column8:  mPriority,
		Column9:  mechanicID,
		Column10: dateFrom,
		Column11: dateTo,
		Column12: scheduledFrom,
		Column13: scheduledTo,
		Column14: filter.Search,
		Column15: overdue,
		Column16: warrantyClaim,
	})
	if err != nil {
		return nil, fmt.Errorf("count work orders: %w", err)
	}

	hasMore := int64(len(domainWOs)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.WorkOrder]{
		Data:       domainWOs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *WorkOrderRepository) GetByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	workOrders, err := r.queries.GetWorkOrdersByVehicleID(ctx, infrastructure.GetWorkOrdersByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
		Limit:     int32(limit),
		Offset:    int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get work orders by vehicle id: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}

	total, err := r.queries.CountWorkOrdersByVehicleID(ctx, infrastructure.CountWorkOrdersByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
	})
	if err != nil {
		return nil, fmt.Errorf("count work orders by vehicle id: %w", err)
	}

	hasMore := int64(len(domainWOs)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.WorkOrder]{
		Data:       domainWOs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *WorkOrderRepository) GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	workOrders, err := r.queries.GetWorkOrdersByFleetID(ctx, infrastructure.GetWorkOrdersByFleetIDParams{
		FleetID: pgtype.UUID{Bytes: fleetID, Valid: true},
		Column2: r.getTenantID(ctx),
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get work orders by fleet id: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}

	hasMore := len(domainWOs) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.WorkOrder]{
		Data:       domainWOs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *WorkOrderRepository) GetByStatus(ctx context.Context, status domain.MaintenanceStatus, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	workOrders, err := r.queries.GetWorkOrdersByStatus(ctx, infrastructure.GetWorkOrdersByStatusParams{
		Column1: r.getTenantID(ctx),
		Status:  infrastructure.MaintenanceStatus(status),
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get work orders by status: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}

	hasMore := len(domainWOs) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.WorkOrder]{
		Data:       domainWOs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *WorkOrderRepository) GetOverdue(ctx context.Context, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	workOrders, err := r.queries.GetOverdueWorkOrders(ctx, infrastructure.GetOverdueWorkOrdersParams{
		Column1: r.getTenantID(ctx),
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get overdue work orders: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}

	hasMore := len(domainWOs) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.WorkOrder]{
		Data:       domainWOs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *WorkOrderRepository) GetByScheduleID(ctx context.Context, scheduleID uuid.UUID) ([]domain.WorkOrder, error) {
	workOrders, err := r.queries.GetWorkOrdersByScheduleID(ctx, infrastructure.GetWorkOrdersByScheduleIDParams{
		ScheduleID: pgtype.UUID{Bytes: scheduleID, Valid: true},
		Column2:    r.getTenantID(ctx),
	})
	if err != nil {
		return nil, fmt.Errorf("get work orders by schedule id: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}
	return domainWOs, nil
}

func (r *WorkOrderRepository) GetByProviderID(ctx context.Context, providerID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.WorkOrder], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	workOrders, err := r.queries.GetWorkOrdersByProviderID(ctx, infrastructure.GetWorkOrdersByProviderIDParams{
		ServiceProviderID: pgtype.UUID{Bytes: providerID, Valid: true},
		Column2:           r.getTenantID(ctx),
		Limit:             int32(limit),
		Offset:            int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get work orders by provider id: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}

	hasMore := len(domainWOs) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.WorkOrder]{
		Data:       domainWOs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *WorkOrderRepository) GetHistory(ctx context.Context, vehicleID uuid.UUID) (*domain.MaintenanceHistory, error) {
	// Get all work orders for the vehicle
	workOrders, err := r.queries.GetWorkOrdersByVehicleID(ctx, infrastructure.GetWorkOrdersByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
		Limit:     1000,
		Offset:    0,
	})
	if err != nil {
		return nil, fmt.Errorf("get maintenance history: %w", err)
	}

	history := &domain.MaintenanceHistory{
		VehicleID:        vehicleID,
		TotalWorkOrders:  len(workOrders),
		UpcomingServices: []domain.WorkOrder{},
	}

	var lastCompleted *domain.WorkOrder
	var totalHours, totalCost float64

	for i := range workOrders {
		wo := toDomainWorkOrder(&workOrders[i])
		if wo.Status == domain.MaintenanceStatusCompleted {
			history.CompletedCount++
			totalHours += wo.ActualHours
			totalCost += wo.ActualCost
			if lastCompleted == nil || wo.CompletedAt != nil && (lastCompleted.CompletedAt == nil || wo.CompletedAt.After(*lastCompleted.CompletedAt)) {
				lastCompleted = wo
			}
		} else if wo.Status == domain.MaintenanceStatusCancelled {
			history.CancelledCount++
		}

		if wo.Status == domain.MaintenanceStatusScheduled || wo.Status == domain.MaintenanceStatusPendingAuth || wo.Status == domain.MaintenanceStatusPendingParts {
			history.UpcomingServices = append(history.UpcomingServices, *wo)
		}
	}

	history.TotalHours = totalHours
	history.TotalCost = totalCost

	if lastCompleted != nil {
		history.LastServiceDate = lastCompleted.CompletedAt
		history.LastServiceType = &lastCompleted.Type
		history.LastOdometer = lastCompleted.OdometerAtStart
	}

	// Get next due from schedules
	// TODO: Implement proper next due calculation

	return history, nil
}

func (r *WorkOrderRepository) GetUpcoming(ctx context.Context, withinDays int) ([]domain.WorkOrder, error) {
	workOrders, err := r.queries.GetUpcomingWorkOrders(ctx, infrastructure.GetUpcomingWorkOrdersParams{
		Column1: r.getTenantID(ctx),
		Column2: pgtype.Text{String: fmt.Sprintf("%d", withinDays), Valid: true},
		Limit:   100,
	})
	if err != nil {
		return nil, fmt.Errorf("get upcoming work orders: %w", err)
	}

	domainWOs := make([]domain.WorkOrder, len(workOrders))
	for i := range workOrders {
		domainWOs[i] = *toDomainWorkOrder(&workOrders[i])
	}
	return domainWOs, nil
}

func (r *WorkOrderRepository) Count(ctx context.Context, filter interfaces.WorkOrderFilter) (int64, error) {
	// Reuse List filter logic
	var fleetID, vehicleID, scheduleID, providerID, mechanicID uuid.UUID
	if filter.FleetID != nil {
		fleetID = *filter.FleetID
	}
	if filter.VehicleID != nil {
		vehicleID = *filter.VehicleID
	}
	if filter.ScheduleID != nil {
		scheduleID = *filter.ScheduleID
	}
	if filter.ProviderID != nil {
		providerID = *filter.ProviderID
	}
	if filter.MechanicID != nil {
		mechanicID = *filter.MechanicID
	}

	var mType infrastructure.MaintenanceType
	if filter.Type != nil {
		mType = infrastructure.MaintenanceType(*filter.Type)
	}

	var mStatus infrastructure.MaintenanceStatus
	if filter.Status != nil {
		mStatus = infrastructure.MaintenanceStatus(*filter.Status)
	}

	var mPriority infrastructure.MaintenancePriority
	if filter.Priority != nil {
		mPriority = infrastructure.MaintenancePriority(*filter.Priority)
	}

	var dateFrom, dateTo, scheduledFrom, scheduledTo time.Time
	if filter.DateFrom != nil {
		dateFrom = *filter.DateFrom
	}
	if filter.DateTo != nil {
		dateTo = *filter.DateTo
	}
	if filter.ScheduledFrom != nil {
		scheduledFrom = *filter.ScheduledFrom
	}
	if filter.ScheduledTo != nil {
		scheduledTo = *filter.ScheduledTo
	}

	var overdue bool
	if filter.Overdue != nil {
		overdue = *filter.Overdue
	}

	var warrantyClaim bool
	if filter.WarrantyClaim != nil {
		warrantyClaim = *filter.WarrantyClaim
	}

	total, err := r.queries.CountWorkOrders(ctx, infrastructure.CountWorkOrdersParams{
		Column1:  r.getTenantID(ctx),
		Column2:  fleetID,
		Column3:  vehicleID,
		Column4:  scheduleID,
		Column5:  providerID,
		Column6:  mType,
		Column7:  mStatus,
		Column8:  mPriority,
		Column9:  mechanicID,
		Column10: dateFrom,
		Column11: dateTo,
		Column12: scheduledFrom,
		Column13: scheduledTo,
		Column14: filter.Search,
		Column15: overdue,
		Column16: warrantyClaim,
	})
	if err != nil {
		return 0, fmt.Errorf("count work orders: %w", err)
	}
	return total, nil
}

// ========== ITEMS ==========

func (r *WorkOrderRepository) CreateItem(ctx context.Context, item *domain.MaintenanceItem) error {
	dbItem := toDBItem(item)
	_, err := r.queries.CreateMaintenanceItem(ctx, infrastructure.CreateMaintenanceItemParams{
		ID:             dbItem.ID,
		TenantID:       dbItem.TenantID,
		WorkOrderID:    dbItem.WorkOrderID,
		Sequence:       dbItem.Sequence,
		Name:           dbItem.Name,
		Description:    dbItem.Description,
		Category:       dbItem.Category,
		EstimatedHours: dbItem.EstimatedHours,
		ActualHours:    dbItem.ActualHours,
		Status:         dbItem.Status,
		AssignedTo:     dbItem.AssignedTo,
		Notes:          dbItem.Notes,
	})
	if err != nil {
		return fmt.Errorf("create maintenance item: %w", err)
	}
	return nil
}

func (r *WorkOrderRepository) GetItems(ctx context.Context, workOrderID uuid.UUID) ([]domain.MaintenanceItem, error) {
	items, err := r.queries.GetMaintenanceItemsByWorkOrderID(ctx, infrastructure.GetMaintenanceItemsByWorkOrderIDParams{
		WorkOrderID: workOrderID,
		Column2:     r.getTenantID(ctx),
	})
	if err != nil {
		return nil, fmt.Errorf("get maintenance items: %w", err)
	}

	domainItems := make([]domain.MaintenanceItem, len(items))
	for i := range items {
		domainItems[i] = *toDomainItem(&items[i])
	}
	return domainItems, nil
}

func (r *WorkOrderRepository) GetItemByID(ctx context.Context, id uuid.UUID) (*domain.MaintenanceItem, error) {
	item, err := r.queries.GetMaintenanceItemByID(ctx, infrastructure.GetMaintenanceItemByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.WorkOrderRepository.GetItemByID", "maintenance item not found")
		}
		return nil, fmt.Errorf("get maintenance item by id: %w", err)
	}
	return toDomainItem(&item), nil
}

func (r *WorkOrderRepository) UpdateItem(ctx context.Context, item *domain.MaintenanceItem) error {
	dbItem := toDBItem(item)
	_, err := r.queries.UpdateMaintenanceItem(ctx, infrastructure.UpdateMaintenanceItemParams{
		ID:             dbItem.ID,
		Column2:        dbItem.TenantID,
		Sequence:       dbItem.Sequence,
		Name:           dbItem.Name,
		Description:    dbItem.Description,
		Category:       dbItem.Category,
		EstimatedHours: dbItem.EstimatedHours,
		ActualHours:    dbItem.ActualHours,
		Status:         dbItem.Status,
		AssignedTo:     dbItem.AssignedTo,
		Notes:          dbItem.Notes,
	})
	if err != nil {
		return fmt.Errorf("update maintenance item: %w", err)
	}
	return nil
}

func (r *WorkOrderRepository) DeleteItem(ctx context.Context, id uuid.UUID) error {
	err := r.queries.DeleteMaintenanceItem(ctx, infrastructure.DeleteMaintenanceItemParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete maintenance item: %w", err)
	}
	return nil
}

// Helper functions
func (r *WorkOrderRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBWorkOrder(wo *domain.WorkOrder) *infrastructure.WorkOrder {
	var pgFleetID, pgScheduleID, pgProviderID, pgMechanicID, pgAuthorizedBy pgtype.UUID

	if wo.FleetID != nil {
		pgFleetID = pgtype.UUID{Bytes: *wo.FleetID, Valid: true}
	} else {
		pgFleetID = pgtype.UUID{Valid: false}
	}

	if wo.ScheduleID != nil {
		pgScheduleID = pgtype.UUID{Bytes: *wo.ScheduleID, Valid: true}
	} else {
		pgScheduleID = pgtype.UUID{Valid: false}
	}

	if wo.ServiceProviderID != nil {
		pgProviderID = pgtype.UUID{Bytes: *wo.ServiceProviderID, Valid: true}
	} else {
		pgProviderID = pgtype.UUID{Valid: false}
	}

	if wo.AssignedMechanicID != nil {
		pgMechanicID = pgtype.UUID{Bytes: *wo.AssignedMechanicID, Valid: true}
	} else {
		pgMechanicID = pgtype.UUID{Valid: false}
	}

	if wo.AuthorizedBy != nil {
		pgAuthorizedBy = pgtype.UUID{Bytes: *wo.AuthorizedBy, Valid: true}
	} else {
		pgAuthorizedBy = pgtype.UUID{Valid: false}
	}

	var pgScheduledDate, pgStartedAt, pgCompletedAt, pgAuthorizedAt, pgInvoiceDate pgtype.Timestamptz
	if wo.ScheduledDate != nil {
		pgScheduledDate = pgtype.Timestamptz{Time: *wo.ScheduledDate, Valid: true}
	} else {
		pgScheduledDate = pgtype.Timestamptz{Valid: false}
	}
	if wo.StartedAt != nil {
		pgStartedAt = pgtype.Timestamptz{Time: *wo.StartedAt, Valid: true}
	} else {
		pgStartedAt = pgtype.Timestamptz{Valid: false}
	}
	if wo.CompletedAt != nil {
		pgCompletedAt = pgtype.Timestamptz{Time: *wo.CompletedAt, Valid: true}
	} else {
		pgCompletedAt = pgtype.Timestamptz{Valid: false}
	}
	if wo.AuthorizedAt != nil {
		pgAuthorizedAt = pgtype.Timestamptz{Time: *wo.AuthorizedAt, Valid: true}
	} else {
		pgAuthorizedAt = pgtype.Timestamptz{Valid: false}
	}
	if wo.InvoiceDate != nil {
		pgInvoiceDate = pgtype.Timestamptz{Time: *wo.InvoiceDate, Valid: true}
	} else {
		pgInvoiceDate = pgtype.Timestamptz{Valid: false}
	}

	return &infrastructure.WorkOrder{
		ID:                 wo.ID,
		TenantID:           wo.TenantID,
		FleetID:            pgFleetID,
		VehicleID:          wo.VehicleID,
		WorkOrderNumber:    wo.WorkOrderNumber.String(),
		ScheduleID:         pgScheduleID,
		Type:               infrastructure.MaintenanceType(wo.Type),
		Status:             infrastructure.MaintenanceStatus(wo.Status),
		Priority:           infrastructure.MaintenancePriority(wo.Priority),
		Title:              wo.Title,
		Description:        pgtype.Text{String: wo.Description, Valid: wo.Description != ""},
		OdometerAtStart:    wo.OdometerAtStart,
		EngineHoursAtStart: wo.EngineHoursAtStart,
		ScheduledDate:      pgScheduledDate,
		StartedAt:          pgStartedAt,
		CompletedAt:        pgCompletedAt,
		EstimatedHours:     pgtype.Numeric{Valid: wo.EstimatedHours > 0},
		ActualHours:        pgtype.Numeric{Valid: wo.ActualHours > 0},
		EstimatedCost:      pgtype.Numeric{Valid: wo.EstimatedCost > 0},
		ActualCost:         pgtype.Numeric{Valid: wo.ActualCost > 0},
		ServiceProviderID:  pgProviderID,
		AssignedMechanicID: pgMechanicID,
		AuthorizedBy:       pgAuthorizedBy,
		AuthorizedAt:       pgAuthorizedAt,
		InvoiceNumber:      pgtype.Text{String: wo.InvoiceNumber, Valid: wo.InvoiceNumber != ""},
		InvoiceDate:        pgInvoiceDate,
		WarrantyClaim:      wo.WarrantyClaim,
		Notes:              pgtype.Text{String: wo.Notes, Valid: wo.Notes != ""},
		CompletionNotes:    pgtype.Text{String: wo.CompletionNotes, Valid: wo.CompletionNotes != ""},
	}
}

func toDomainWorkOrder(wo *infrastructure.WorkOrder) *domain.WorkOrder {
	if wo == nil {
		return nil
	}

	var fleetID, scheduleID, providerID, mechanicID, authorizedBy *uuid.UUID
	if wo.FleetID.Valid {
		fid := uuid.UUID(wo.FleetID.Bytes)
		fleetID = &fid
	}
	if wo.ScheduleID.Valid {
		sid := uuid.UUID(wo.ScheduleID.Bytes)
		scheduleID = &sid
	}
	if wo.ServiceProviderID.Valid {
		pid := uuid.UUID(wo.ServiceProviderID.Bytes)
		providerID = &pid
	}
	if wo.AssignedMechanicID.Valid {
		mid := uuid.UUID(wo.AssignedMechanicID.Bytes)
		mechanicID = &mid
	}
	if wo.AuthorizedBy.Valid {
		ab := uuid.UUID(wo.AuthorizedBy.Bytes)
		authorizedBy = &ab
	}

	var scheduledDate, startedAt, completedAt, authorizedAt, invoiceDate *time.Time
	if wo.ScheduledDate.Valid {
		sd := wo.ScheduledDate.Time
		scheduledDate = &sd
	}
	if wo.StartedAt.Valid {
		sa := wo.StartedAt.Time
		startedAt = &sa
	}
	if wo.CompletedAt.Valid {
		ca := wo.CompletedAt.Time
		completedAt = &ca
	}
	if wo.AuthorizedAt.Valid {
		aa := wo.AuthorizedAt.Time
		authorizedAt = &aa
	}
	if wo.InvoiceDate.Valid {
		id := wo.InvoiceDate.Time
		invoiceDate = &id
	}

	estimatedHours := parseNumeric(wo.EstimatedHours)
	actualHours := parseNumeric(wo.ActualHours)
	estimatedCost := parseNumeric(wo.EstimatedCost)
	actualCost := parseNumeric(wo.ActualCost)

	return &domain.WorkOrder{
		ID:                 wo.ID,
		TenantID:           wo.TenantID,
		FleetID:            fleetID,
		VehicleID:          wo.VehicleID,
		WorkOrderNumber:    domain.WorkOrderNumber(wo.WorkOrderNumber),
		ScheduleID:         scheduleID,
		Type:               domain.MaintenanceType(wo.Type),
		Status:             domain.MaintenanceStatus(wo.Status),
		Priority:           domain.MaintenancePriority(wo.Priority),
		Title:              wo.Title,
		Description:        wo.Description.String,
		OdometerAtStart:    wo.OdometerAtStart,
		EngineHoursAtStart: wo.EngineHoursAtStart,
		ScheduledDate:      scheduledDate,
		StartedAt:          startedAt,
		CompletedAt:        completedAt,
		EstimatedHours:     estimatedHours,
		ActualHours:        actualHours,
		EstimatedCost:      estimatedCost,
		ActualCost:         actualCost,
		ServiceProviderID:  providerID,
		AssignedMechanicID: mechanicID,
		AuthorizedBy:       authorizedBy,
		AuthorizedAt:       authorizedAt,
		InvoiceNumber:      wo.InvoiceNumber.String,
		InvoiceDate:        invoiceDate,
		WarrantyClaim:      wo.WarrantyClaim,
		Notes:              wo.Notes.String,
		CompletionNotes:    wo.CompletionNotes.String,
		CreatedAt:          wo.CreatedAt,
		UpdatedAt:          wo.UpdatedAt,
		DeletedAt:          timePtrFromNull(wo.DeletedAt),
		Items:              []domain.MaintenanceItem{},
	}
}

func parseNumeric(n pgtype.Numeric) float64 {
	if n.Valid {
		// Try to parse from string representation
		var f float64
		numStr := fmt.Sprintf("%v", n)
		fmt.Sscanf(numStr, "%f", &f)
		return f
	}
	return 0
}

func toDBItem(item *domain.MaintenanceItem) *infrastructure.MaintenanceItem {
	var pgAssignedTo pgtype.UUID
	if item.AssignedTo != nil {
		pgAssignedTo = pgtype.UUID{Bytes: *item.AssignedTo, Valid: true}
	} else {
		pgAssignedTo = pgtype.UUID{Valid: false}
	}

	return &infrastructure.MaintenanceItem{
		ID:             item.ID,
		TenantID:       item.TenantID,
		WorkOrderID:    item.WorkOrderID,
		Sequence:       int32(item.Sequence),
		Name:           item.Name,
		Description:    pgtype.Text{String: item.Description, Valid: item.Description != ""},
		Category:       pgtype.Text{String: item.Category, Valid: item.Category != ""},
		EstimatedHours: pgtype.Numeric{Valid: item.EstimatedHours > 0},
		ActualHours:    pgtype.Numeric{Valid: item.ActualHours > 0},
		Status:         infrastructure.MaintenanceItemStatus(item.Status),
		AssignedTo:     pgAssignedTo,
		Notes:          pgtype.Text{String: item.Notes, Valid: item.Notes != ""},
	}
}

func toDomainItem(item *infrastructure.MaintenanceItem) *domain.MaintenanceItem {
	if item == nil {
		return nil
	}

	var assignedTo *uuid.UUID
	if item.AssignedTo.Valid {
		at := uuid.UUID(item.AssignedTo.Bytes)
		assignedTo = &at
	}

	estimatedHours := parseNumeric(item.EstimatedHours)
	actualHours := parseNumeric(item.ActualHours)

	return &domain.MaintenanceItem{
		ID:             item.ID,
		TenantID:       item.TenantID,
		WorkOrderID:    item.WorkOrderID,
		Sequence:       int(item.Sequence),
		Name:           item.Name,
		Description:    item.Description.String,
		Category:       item.Category.String,
		EstimatedHours: estimatedHours,
		ActualHours:    actualHours,
		Status:         domain.MaintenanceItemStatus(item.Status),
		AssignedTo:     assignedTo,
		Notes:          item.Notes.String,
		CreatedAt:      item.CreatedAt,
		UpdatedAt:      item.UpdatedAt,
	}
}
