package postgres

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

// AssignmentRepository implements interfaces.AssignmentRepository
type AssignmentRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewAssignmentRepository creates a new assignment repository
func NewAssignmentRepository(db *pgxpool.Pool) *AssignmentRepository {
	return &AssignmentRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.AssignmentRepository = (*AssignmentRepository)(nil)

func (r *AssignmentRepository) Create(ctx context.Context, assignment *domain.VehicleAssignment) error {
	dbAssignment := toDBAssignment(assignment)
	_, err := r.queries.CreateVehicleAssignment(ctx, infrastructure.CreateVehicleAssignmentParams{
		ID:            dbAssignment.ID,
		TenantID:      dbAssignment.TenantID,
		VehicleID:     dbAssignment.VehicleID,
		DriverID:      dbAssignment.DriverID,
		FleetID:       dbAssignment.FleetID,
		StartDate:     dbAssignment.StartDate,
		StartOdometer: dbAssignment.StartOdometer,
		Status:        dbAssignment.Status,
		Notes:         dbAssignment.Notes,
	})
	if err != nil {
		return fmt.Errorf("create vehicle assignment: %w", err)
	}
	return nil
}

func (r *AssignmentRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.VehicleAssignment, error) {
	assignment, err := r.queries.GetVehicleAssignmentByID(ctx, infrastructure.GetVehicleAssignmentByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.AssignmentRepository.GetByID", "assignment not found")
		}
		return nil, fmt.Errorf("get assignment by id: %w", err)
	}
	return toDomainAssignment(&assignment), nil
}

func (r *AssignmentRepository) GetCurrentByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.VehicleAssignment, error) {
	assignment, err := r.queries.GetCurrentAssignmentByVehicleID(ctx, infrastructure.GetCurrentAssignmentByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.AssignmentRepository.GetCurrentByVehicleID", "assignment not found")
		}
		return nil, fmt.Errorf("get current assignment by vehicle id: %w", err)
	}
	return toDomainAssignment(&assignment), nil
}

func (r *AssignmentRepository) GetCurrentByDriverID(ctx context.Context, driverID uuid.UUID) (*domain.VehicleAssignment, error) {
	assignment, err := r.queries.GetCurrentAssignmentByDriverID(ctx, infrastructure.GetCurrentAssignmentByDriverIDParams{
		DriverID: driverID,
		Column2:  r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.AssignmentRepository.GetCurrentByDriverID", "assignment not found")
		}
		return nil, fmt.Errorf("get current assignment by driver id: %w", err)
	}
	return toDomainAssignment(&assignment), nil
}

func (r *AssignmentRepository) GetHistoryByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.VehicleAssignment], error) {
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

	assignments, err := r.queries.GetAssignmentHistoryByVehicleID(ctx, infrastructure.GetAssignmentHistoryByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
		Limit:     int32(limit),
		Offset:    int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get assignment history by vehicle id: %w", err)
	}

	domainAssignments := make([]domain.VehicleAssignment, len(assignments))
	for i := range assignments {
		domainAssignments[i] = *toDomainAssignment(&assignments[i])
	}

	hasMore := len(domainAssignments) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.VehicleAssignment]{
		Data:       domainAssignments,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *AssignmentRepository) GetHistoryByDriverID(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.VehicleAssignment], error) {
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

	assignments, err := r.queries.GetAssignmentHistoryByDriverID(ctx, infrastructure.GetAssignmentHistoryByDriverIDParams{
		DriverID: driverID,
		Column2:  r.getTenantID(ctx),
		Limit:    int32(limit),
		Offset:   int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get assignment history by driver id: %w", err)
	}

	domainAssignments := make([]domain.VehicleAssignment, len(assignments))
	for i := range assignments {
		domainAssignments[i] = *toDomainAssignment(&assignments[i])
	}

	hasMore := len(domainAssignments) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.VehicleAssignment]{
		Data:       domainAssignments,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *AssignmentRepository) EndAssignment(ctx context.Context, id uuid.UUID, endOdometer int64, notes string) error {
	_, err := r.queries.EndVehicleAssignment(ctx, infrastructure.EndVehicleAssignmentParams{
		ID:          id,
		Column2:     r.getTenantID(ctx),
		EndOdometer: pgtype.Int8{Int64: endOdometer, Valid: true},
		Notes:       pgtype.Text{String: notes, Valid: notes != ""},
	})
	if err != nil {
		return fmt.Errorf("end vehicle assignment: %w", err)
	}
	return nil
}

func (r *AssignmentRepository) GetActiveAssignments(ctx context.Context, filter interfaces.AssignmentFilter) ([]domain.VehicleAssignment, error) {
	var vehicleID, driverID, fleetID uuid.UUID
	if filter.VehicleID != nil {
		vehicleID = *filter.VehicleID
	}
	if filter.DriverID != nil {
		driverID = *filter.DriverID
	}
	if filter.FleetID != nil {
		fleetID = *filter.FleetID
	}

	rows, err := r.queries.GetActiveAssignments(ctx, infrastructure.GetActiveAssignmentsParams{
		Column1: r.getTenantID(ctx),
		Column2: vehicleID,
		Column3: driverID,
		Column4: fleetID,
		Limit:   100,
		Offset:  0,
	})
	if err != nil {
		return nil, fmt.Errorf("get active assignments: %w", err)
	}

	domainAssignments := make([]domain.VehicleAssignment, len(rows))
	for i := range rows {
		domainAssignments[i] = *toDomainAssignmentFromRow(&rows[i])
	}
	return domainAssignments, nil
}

// Helper functions
func (r *AssignmentRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBAssignment(a *domain.VehicleAssignment) *infrastructure.VehicleAssignment {
	var pgFleetID pgtype.UUID
	if a.FleetID != nil {
		pgFleetID = pgtype.UUID{Bytes: *a.FleetID, Valid: true}
	} else {
		pgFleetID = pgtype.UUID{Valid: false}
	}

	return &infrastructure.VehicleAssignment{
		ID:            a.ID,
		TenantID:      a.TenantID,
		VehicleID:     a.VehicleID,
		DriverID:      a.DriverID,
		FleetID:       pgFleetID,
		StartDate:     a.StartDate,
		StartOdometer: a.StartOdometer,
		Status:        infrastructure.AssignmentStatus(a.Status),
		Notes:         pgtype.Text{String: a.Notes, Valid: a.Notes != ""},
	}
}

func toDomainAssignment(a *infrastructure.VehicleAssignment) *domain.VehicleAssignment {
	if a == nil {
		return nil
	}
	var fleetID *uuid.UUID
	if a.FleetID.Valid {
		fid := uuid.UUID(a.FleetID.Bytes)
		fleetID = &fid
	}
	var endDate *time.Time
	if a.EndDate.Valid {
		ed := a.EndDate.Time
		endDate = &ed
	}
	var endOdometer *int64
	if a.EndOdometer.Valid {
		eo := a.EndOdometer.Int64
		endOdometer = &eo
	}

	return &domain.VehicleAssignment{
		ID:            a.ID,
		TenantID:      a.TenantID,
		VehicleID:     a.VehicleID,
		DriverID:      a.DriverID,
		FleetID:       fleetID,
		StartDate:     a.StartDate,
		EndDate:       endDate,
		StartOdometer: a.StartOdometer,
		EndOdometer:   endOdometer,
		Status:        domain.AssignmentStatus(a.Status),
		Notes:         a.Notes.String,
		CreatedAt:     a.CreatedAt,
		UpdatedAt:     a.UpdatedAt,
		DeletedAt:     timePtrFromNull(a.DeletedAt),
	}
}

func toDomainAssignmentFromRow(a *infrastructure.GetActiveAssignmentsRow) *domain.VehicleAssignment {
	if a == nil {
		return nil
	}
	var fleetID *uuid.UUID
	if a.FleetID.Valid {
		fid := uuid.UUID(a.FleetID.Bytes)
		fleetID = &fid
	}
	var endDate *time.Time
	if a.EndDate.Valid {
		ed := a.EndDate.Time
		endDate = &ed
	}
	var endOdometer *int64
	if a.EndOdometer.Valid {
		eo := a.EndOdometer.Int64
		endOdometer = &eo
	}

	return &domain.VehicleAssignment{
		ID:            a.ID,
		TenantID:      a.TenantID,
		VehicleID:     a.VehicleID,
		DriverID:      a.DriverID,
		FleetID:       fleetID,
		StartDate:     a.StartDate,
		EndDate:       endDate,
		StartOdometer: a.StartOdometer,
		EndOdometer:   endOdometer,
		Status:        domain.AssignmentStatus(a.Status),
		Notes:         a.Notes.String,
		CreatedAt:     a.CreatedAt,
		UpdatedAt:     a.UpdatedAt,
		DeletedAt:     timePtrFromNull(a.DeletedAt),
	}
}
