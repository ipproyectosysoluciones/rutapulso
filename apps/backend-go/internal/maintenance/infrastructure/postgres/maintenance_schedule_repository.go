package postgres

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/interfaces"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// MaintenanceScheduleRepository implements interfaces.MaintenanceScheduleRepository
type MaintenanceScheduleRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewMaintenanceScheduleRepository creates a new maintenance schedule repository
func NewMaintenanceScheduleRepository(db *pgxpool.Pool) *MaintenanceScheduleRepository {
	return &MaintenanceScheduleRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.MaintenanceScheduleRepository = (*MaintenanceScheduleRepository)(nil)

func (r *MaintenanceScheduleRepository) Create(ctx context.Context, schedule *domain.MaintenanceSchedule) error {
	itemsJSON, _ := json.Marshal(schedule.Items)
	dbSchedule := toDBSchedule(schedule, itemsJSON)
	_, err := r.queries.CreateMaintenanceSchedule(ctx, infrastructure.CreateMaintenanceScheduleParams{
		ID:          dbSchedule.ID,
		TenantID:    dbSchedule.TenantID,
		FleetID:     dbSchedule.FleetID,
		VehicleType: dbSchedule.VehicleType,
		Name:        dbSchedule.Name,
		Description: dbSchedule.Description,
		Frequency:   dbSchedule.Frequency,
		Interval:    dbSchedule.Interval,
		Type:        dbSchedule.Type,
		Priority:    dbSchedule.Priority,
		Items:       dbSchedule.Items,
		IsActive:    dbSchedule.IsActive,
	})
	if err != nil {
		return fmt.Errorf("create maintenance schedule: %w", err)
	}
	return nil
}

func (r *MaintenanceScheduleRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.MaintenanceSchedule, error) {
	schedule, err := r.queries.GetMaintenanceScheduleByID(ctx, infrastructure.GetMaintenanceScheduleByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.MaintenanceScheduleRepository.GetByID", "maintenance schedule not found")
		}
		return nil, fmt.Errorf("get maintenance schedule by id: %w", err)
	}
	return toDomainSchedule(&schedule), nil
}

func (r *MaintenanceScheduleRepository) GetByFleetID(ctx context.Context, fleetID uuid.UUID) ([]domain.MaintenanceSchedule, error) {
	schedules, err := r.queries.GetMaintenanceSchedulesByFleetID(ctx, infrastructure.GetMaintenanceSchedulesByFleetIDParams{
		Column1: r.getTenantID(ctx),
		Column2: fleetID,
	})
	if err != nil {
		return nil, fmt.Errorf("get maintenance schedules by fleet id: %w", err)
	}

	domainSchedules := make([]domain.MaintenanceSchedule, len(schedules))
	for i := range schedules {
		domainSchedules[i] = *toDomainSchedule(&schedules[i])
	}
	return domainSchedules, nil
}

func (r *MaintenanceScheduleRepository) GetByVehicleType(ctx context.Context, vehicleType domain.VehicleType) ([]domain.MaintenanceSchedule, error) {
	schedules, err := r.queries.GetMaintenanceSchedulesByVehicleType(ctx, infrastructure.GetMaintenanceSchedulesByVehicleTypeParams{
		Column1:     r.getTenantID(ctx),
		VehicleType: pgtype.Text{String: string(vehicleType), Valid: true},
	})
	if err != nil {
		return nil, fmt.Errorf("get maintenance schedules by vehicle type: %w", err)
	}

	domainSchedules := make([]domain.MaintenanceSchedule, len(schedules))
	for i := range schedules {
		domainSchedules[i] = *toDomainSchedule(&schedules[i])
	}
	return domainSchedules, nil
}

func (r *MaintenanceScheduleRepository) GetActiveSchedules(ctx context.Context) ([]domain.MaintenanceSchedule, error) {
	schedules, err := r.queries.GetActiveMaintenanceSchedules(ctx, r.getTenantID(ctx))
	if err != nil {
		return nil, fmt.Errorf("get active maintenance schedules: %w", err)
	}

	domainSchedules := make([]domain.MaintenanceSchedule, len(schedules))
	for i := range schedules {
		domainSchedules[i] = *toDomainSchedule(&schedules[i])
	}
	return domainSchedules, nil
}

func (r *MaintenanceScheduleRepository) Update(ctx context.Context, schedule *domain.MaintenanceSchedule) error {
	itemsJSON, _ := json.Marshal(schedule.Items)
	dbSchedule := toDBSchedule(schedule, itemsJSON)
	_, err := r.queries.UpdateMaintenanceSchedule(ctx, infrastructure.UpdateMaintenanceScheduleParams{
		ID:          dbSchedule.ID,
		Column2:     dbSchedule.TenantID,
		FleetID:     dbSchedule.FleetID,
		VehicleType: dbSchedule.VehicleType,
		Name:        dbSchedule.Name,
		Description: dbSchedule.Description,
		Frequency:   dbSchedule.Frequency,
		Interval:    dbSchedule.Interval,
		Type:        dbSchedule.Type,
		Priority:    dbSchedule.Priority,
		Items:       dbSchedule.Items,
		IsActive:    dbSchedule.IsActive,
		LastRunAt:   dbSchedule.LastRunAt,
		NextDueAt:   dbSchedule.NextDueAt,
	})
	if err != nil {
		return fmt.Errorf("update maintenance schedule: %w", err)
	}
	return nil
}

func (r *MaintenanceScheduleRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteMaintenanceSchedule(ctx, infrastructure.SoftDeleteMaintenanceScheduleParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete maintenance schedule: %w", err)
	}
	return nil
}

func (r *MaintenanceScheduleRepository) List(ctx context.Context, filter interfaces.ScheduleFilter, page shared.PageRequest) (*shared.PageResponse[domain.MaintenanceSchedule], error) {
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

	var fleetID uuid.UUID
	if filter.FleetID != nil {
		fleetID = *filter.FleetID
	}

	var vehicleType string
	if filter.VehicleType != nil {
		vehicleType = string(*filter.VehicleType)
	}

	var isActive bool
	if filter.IsActive != nil {
		isActive = *filter.IsActive
	}

	var frequency infrastructure.ScheduleFrequency
	if filter.Frequency != nil {
		frequency = infrastructure.ScheduleFrequency(*filter.Frequency)
	}

	schedules, err := r.queries.ListMaintenanceSchedules(ctx, infrastructure.ListMaintenanceSchedulesParams{
		Column1: r.getTenantID(ctx),
		Column2: fleetID,
		Column3: vehicleType,
		Column4: isActive,
		Column5: frequency,
		Column6: filter.Search,
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list maintenance schedules: %w", err)
	}

	domainSchedules := make([]domain.MaintenanceSchedule, len(schedules))
	for i := range schedules {
		domainSchedules[i] = *toDomainSchedule(&schedules[i])
	}

	total, err := r.queries.CountMaintenanceSchedules(ctx, infrastructure.CountMaintenanceSchedulesParams{
		Column1: r.getTenantID(ctx),
		Column2: fleetID,
		Column3: vehicleType,
		Column4: isActive,
		Column5: frequency,
		Column6: filter.Search,
	})
	if err != nil {
		return nil, fmt.Errorf("count maintenance schedules: %w", err)
	}

	hasMore := int64(len(domainSchedules)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.MaintenanceSchedule]{
		Data:       domainSchedules,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *MaintenanceScheduleRepository) GetDueSchedules(ctx context.Context, vehicleID uuid.UUID, currentOdometer int64) ([]domain.MaintenanceSchedule, error) {
	// For now, get all active schedules and filter in memory
	// TODO: Add proper query with vehicle-specific logic
	schedules, err := r.queries.GetDueMaintenanceSchedules(ctx, infrastructure.GetDueMaintenanceSchedulesParams{
		Column1:    r.getTenantID(ctx),
		Interval:   int64(currentOdometer),
		Interval_2: int64(currentOdometer),
		Interval_3: int64(currentOdometer),
		Interval_4: int64(currentOdometer),
	})
	if err != nil {
		return nil, fmt.Errorf("get due maintenance schedules: %w", err)
	}

	domainSchedules := make([]domain.MaintenanceSchedule, len(schedules))
	for i := range schedules {
		domainSchedules[i] = *toDomainSchedule(&schedules[i])
	}
	return domainSchedules, nil
}

// Helper functions
func (r *MaintenanceScheduleRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBSchedule(s *domain.MaintenanceSchedule, itemsJSON []byte) *infrastructure.MaintenanceSchedule {
	var pgFleetID pgtype.UUID
	if s.FleetID != nil {
		pgFleetID = pgtype.UUID{Bytes: *s.FleetID, Valid: true}
	} else {
		pgFleetID = pgtype.UUID{Valid: false}
	}

	var pgVehicleType pgtype.Text
	if s.VehicleType != nil {
		pgVehicleType = pgtype.Text{String: string(*s.VehicleType), Valid: true}
	} else {
		pgVehicleType = pgtype.Text{Valid: false}
	}

	var pgLastRunAt pgtype.Timestamptz
	if s.LastRunAt != nil {
		pgLastRunAt = pgtype.Timestamptz{Time: *s.LastRunAt, Valid: true}
	} else {
		pgLastRunAt = pgtype.Timestamptz{Valid: false}
	}

	var pgNextDueAt pgtype.Timestamptz
	if s.NextDueAt != nil {
		pgNextDueAt = pgtype.Timestamptz{Time: *s.NextDueAt, Valid: true}
	} else {
		pgNextDueAt = pgtype.Timestamptz{Valid: false}
	}

	return &infrastructure.MaintenanceSchedule{
		ID:          s.ID,
		TenantID:    s.TenantID,
		FleetID:     pgFleetID,
		VehicleType: pgVehicleType,
		Name:        s.Name,
		Description: pgtype.Text{String: s.Description, Valid: s.Description != ""},
		Frequency:   infrastructure.ScheduleFrequency(s.Frequency),
		Interval:    s.Interval,
		Type:        infrastructure.MaintenanceType(s.Type),
		Priority:    infrastructure.MaintenancePriority(s.Priority),
		Items:       string(itemsJSON),
		IsActive:    s.IsActive,
		LastRunAt:   pgLastRunAt,
		NextDueAt:   pgNextDueAt,
	}
}

func toDomainSchedule(s *infrastructure.MaintenanceSchedule) *domain.MaintenanceSchedule {
	if s == nil {
		return nil
	}

	var fleetID *uuid.UUID
	if s.FleetID.Valid {
		fid := uuid.UUID(s.FleetID.Bytes)
		fleetID = &fid
	}

	var vehicleType *domain.VehicleType
	if s.VehicleType.Valid && s.VehicleType.String != "" {
		vt := domain.VehicleType(s.VehicleType.String)
		vehicleType = &vt
	}

	var items []domain.ScheduleItem
	if s.Items != "" {
		_ = json.Unmarshal([]byte(s.Items), &items)
	}

	var lastRunAt *time.Time
	if s.LastRunAt.Valid {
		lra := s.LastRunAt.Time
		lastRunAt = &lra
	}

	var nextDueAt *time.Time
	if s.NextDueAt.Valid {
		nda := s.NextDueAt.Time
		nextDueAt = &nda
	}

	return &domain.MaintenanceSchedule{
		ID:          s.ID,
		TenantID:    s.TenantID,
		FleetID:     fleetID,
		VehicleType: vehicleType,
		Name:        s.Name,
		Description: s.Description.String,
		Frequency:   domain.ScheduleFrequency(s.Frequency),
		Interval:    s.Interval,
		Type:        domain.MaintenanceType(s.Type),
		Priority:    domain.MaintenancePriority(s.Priority),
		Items:       items,
		IsActive:    s.IsActive,
		LastRunAt:   lastRunAt,
		NextDueAt:   nextDueAt,
		CreatedAt:   s.CreatedAt,
		UpdatedAt:   s.UpdatedAt,
		DeletedAt:   timePtrFromNull(s.DeletedAt),
	}
}