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
	"github.com/jackc/pgx/v5/pgxpool"
)

// OdometerRepository implements interfaces.OdometerRepository
type OdometerRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewOdometerRepository creates a new odometer repository
func NewOdometerRepository(db *pgxpool.Pool) *OdometerRepository {
	return &OdometerRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.OdometerRepository = (*OdometerRepository)(nil)

func (r *OdometerRepository) Create(ctx context.Context, reading *domain.OdometerReading) error {
	_, err := r.queries.CreateOdometerReading(ctx, infrastructure.CreateOdometerReadingParams{
		ID:         uuid.New(),
		TenantID:   r.getTenantID(ctx),
		VehicleID:  reading.VehicleID,
		Value:      reading.Value,
		Source:     reading.Source,
		RecordedAt: reading.Timestamp,
	})
	if err != nil {
		return fmt.Errorf("create odometer reading: %w", err)
	}
	return nil
}

func (r *OdometerRepository) GetLatestByVehicleID(ctx context.Context, vehicleID uuid.UUID) (*domain.OdometerReading, error) {
	reading, err := r.queries.GetLatestOdometerByVehicleID(ctx, infrastructure.GetLatestOdometerByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.OdometerRepository.GetLatestByVehicleID", "odometer reading not found")
		}
		return nil, fmt.Errorf("get latest odometer by vehicle id: %w", err)
	}
	return toDomainReading(&reading), nil
}

func (r *OdometerRepository) GetHistoryByVehicleID(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.OdometerReading], error) {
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

	readings, err := r.queries.GetOdometerHistoryByVehicleID(ctx, infrastructure.GetOdometerHistoryByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
		Limit:     int32(limit),
		Offset:    int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get odometer history by vehicle id: %w", err)
	}

	domainReadings := make([]domain.OdometerReading, len(readings))
	for i := range readings {
		domainReadings[i] = *toDomainReading(&readings[i])
	}

	hasMore := len(domainReadings) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.OdometerReading]{
		Data:       domainReadings,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: nil,
	}, nil
}

func (r *OdometerRepository) GetReadingsInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.OdometerReading, error) {
	readings, err := r.queries.GetOdometerReadingsInRange(ctx, infrastructure.GetOdometerReadingsInRangeParams{
		VehicleID:    vehicleID,
		Column2:      r.getTenantID(ctx),
		RecordedAt:   from,
		RecordedAt_2: to,
	})
	if err != nil {
		return nil, fmt.Errorf("get odometer readings in range: %w", err)
	}

	domainReadings := make([]domain.OdometerReading, len(readings))
	for i := range readings {
		domainReadings[i] = *toDomainReading(&readings[i])
	}
	return domainReadings, nil
}

// Helper functions
func (r *OdometerRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDomainReading(r *infrastructure.OdometerReading) *domain.OdometerReading {
	if r == nil {
		return nil
	}
	return &domain.OdometerReading{
		VehicleID: r.VehicleID,
		Value:     r.Value,
		Timestamp: r.RecordedAt,
		Source:    r.Source,
	}
}
