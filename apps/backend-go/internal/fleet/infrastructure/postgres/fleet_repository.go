package postgres

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

// FleetRepository implements interfaces.FleetRepository
type FleetRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewFleetRepository creates a new fleet repository
func NewFleetRepository(db *pgxpool.Pool) *FleetRepository {
	return &FleetRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.FleetRepository = (*FleetRepository)(nil)

func (r *FleetRepository) Create(ctx context.Context, fleet *domain.Fleet) error {
	dbFleet := toDBFleet(fleet)
	_, err := r.queries.CreateFleet(ctx, infrastructure.CreateFleetParams{
		ID:          dbFleet.ID,
		TenantID:    dbFleet.TenantID,
		ParentID:    dbFleet.ParentID,
		Name:        dbFleet.Name,
		Description: dbFleet.Description,
		Code:        dbFleet.Code,
		Country:     dbFleet.Country,
		Timezone:    dbFleet.Timezone,
		Currency:    dbFleet.Currency,
	})
	if err != nil {
		return fmt.Errorf("create fleet: %w", err)
	}
	return nil
}

func (r *FleetRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Fleet, error) {
	fleet, err := r.queries.GetFleetByID(ctx, infrastructure.GetFleetByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.FleetRepository.GetByID", "fleet not found")
		}
		return nil, fmt.Errorf("get fleet by id: %w", err)
	}
	return toDomainFleet(&fleet), nil
}

func (r *FleetRepository) GetByName(ctx context.Context, name string) (*domain.Fleet, error) {
	fleet, err := r.queries.GetFleetByName(ctx, infrastructure.GetFleetByNameParams{
		Name:    name,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.FleetRepository.GetByName", "fleet not found")
		}
		return nil, fmt.Errorf("get fleet by name: %w", err)
	}
	return toDomainFleet(&fleet), nil
}

func (r *FleetRepository) Update(ctx context.Context, fleet *domain.Fleet) error {
	dbFleet := toDBFleet(fleet)
	_, err := r.queries.UpdateFleet(ctx, infrastructure.UpdateFleetParams{
		ID:          dbFleet.ID,
		Column2:     dbFleet.TenantID,
		ParentID:    dbFleet.ParentID,
		Name:        dbFleet.Name,
		Description: dbFleet.Description,
		Code:        dbFleet.Code,
		Country:     dbFleet.Country,
		Timezone:    dbFleet.Timezone,
		Currency:    dbFleet.Currency,
		IsActive:    dbFleet.IsActive,
	})
	if err != nil {
		return fmt.Errorf("update fleet: %w", err)
	}
	return nil
}

func (r *FleetRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteFleet(ctx, infrastructure.SoftDeleteFleetParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete fleet: %w", err)
	}
	return nil
}

func (r *FleetRepository) List(ctx context.Context, page shared.PageRequest) (*shared.PageResponse[domain.Fleet], error) {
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

	fleets, err := r.queries.ListFleets(ctx, infrastructure.ListFleetsParams{
		Column1: r.getTenantID(ctx),
		Column2: false,
		Column3: "",
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list fleets: %w", err)
	}

	domainFleets := make([]domain.Fleet, len(fleets))
	for i := range fleets {
		domainFleets[i] = *toDomainFleet(&fleets[i])
	}

	hasMore := len(domainFleets) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Fleet]{
		Data:       domainFleets,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *FleetRepository) GetFleetTree(ctx context.Context, parentID *uuid.UUID) ([]domain.Fleet, error) {
	var pgParentID uuid.UUID
	if parentID != nil {
		pgParentID = *parentID
	} else {
		pgParentID = uuid.Nil
	}

	rows, err := r.queries.GetFleetTree(ctx, infrastructure.GetFleetTreeParams{
		Column1: r.getTenantID(ctx),
		Column2: pgParentID,
	})
	if err != nil {
		return nil, fmt.Errorf("get fleet tree: %w", err)
	}

	domainFleets := make([]domain.Fleet, len(rows))
	for i := range rows {
		domainFleets[i] = *toDomainFleetFromRow(&rows[i])
	}
	return domainFleets, nil
}

// Helper functions
func (r *FleetRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBFleet(f *domain.Fleet) *infrastructure.Fleet {
	var pgParentID pgtype.UUID
	if f.ParentID != nil {
		pgParentID = pgtype.UUID{Bytes: *f.ParentID, Valid: true}
	} else {
		pgParentID = pgtype.UUID{Valid: false}
	}

	return &infrastructure.Fleet{
		ID:          f.ID,
		TenantID:    f.TenantID,
		ParentID:    pgParentID,
		Name:        f.Name,
		Description: pgtype.Text{String: f.Description, Valid: f.Description != ""},
		Code:        f.Code,
		Country:     f.Country,
		Timezone:    f.Timezone,
		Currency:    f.Currency,
		IsActive:    f.IsActive,
	}
}

func toDomainFleet(f *infrastructure.Fleet) *domain.Fleet {
	if f == nil {
		return nil
	}
	var parentID *uuid.UUID
	if f.ParentID.Valid {
		pid := uuid.UUID(f.ParentID.Bytes)
		parentID = &pid
	}

	return &domain.Fleet{
		ID:          f.ID,
		TenantID:    f.TenantID,
		ParentID:    parentID,
		Name:        f.Name,
		Description: f.Description.String,
		Code:        f.Code,
		Country:     f.Country,
		Timezone:    f.Timezone,
		Currency:    f.Currency,
		IsActive:    f.IsActive,
		CreatedAt:   f.CreatedAt,
		UpdatedAt:   f.UpdatedAt,
		DeletedAt:   timePtrFromNull(f.DeletedAt),
	}
}

func toDomainFleetFromRow(f *infrastructure.GetFleetTreeRow) *domain.Fleet {
	if f == nil {
		return nil
	}
	var parentID *uuid.UUID
	if f.ParentID.Valid {
		pid := uuid.UUID(f.ParentID.Bytes)
		parentID = &pid
	}

	return &domain.Fleet{
		ID:          f.ID,
		TenantID:    f.TenantID,
		ParentID:    parentID,
		Name:        f.Name,
		Description: f.Description.String,
		Code:        f.Code,
		Country:     f.Country,
		Timezone:    f.Timezone,
		Currency:    f.Currency,
		IsActive:    f.IsActive,
		CreatedAt:   f.CreatedAt,
		UpdatedAt:   f.UpdatedAt,
		DeletedAt:   timePtrFromNull(f.DeletedAt),
	}
}
