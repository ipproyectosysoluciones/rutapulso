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

// deref devuelve el valor de un puntero o el cero del tipo.
func deref[T any](p *T) T {
	if p == nil {
		var zero T
		return zero
	}
	return *p
}

// uuidParam convierte un filtro opcional en param nullable (NULL = sin filtro).
func uuidParam(id *uuid.UUID) pgtype.UUID {
	if id == nil {
		return pgtype.UUID{}
	}
	return pgtype.UUID{Bytes: *id, Valid: true}
}

func textParam(s string) pgtype.Text {
	if s == "" {
		return pgtype.Text{}
	}
	return pgtype.Text{String: s, Valid: true}
}

func int64Param(v *int64) pgtype.Int8 {
	if v == nil {
		return pgtype.Int8{}
	}
	return pgtype.Int8{Int64: *v, Valid: true}
}

// VehicleRepository implements interfaces.VehicleRepository
type VehicleRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewVehicleRepository creates a new vehicle repository
func NewVehicleRepository(db *pgxpool.Pool) *VehicleRepository {
	return &VehicleRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.VehicleRepository = (*VehicleRepository)(nil)

func (r *VehicleRepository) Create(ctx context.Context, vehicle *domain.Vehicle) error {
	dbVehicle := toDBVehicle(vehicle)
	_, err := r.queries.CreateVehicle(ctx, infrastructure.CreateVehicleParams{
		ID:                  dbVehicle.ID,
		TenantID:            dbVehicle.TenantID,
		FleetID:             dbVehicle.FleetID,
		Vin:                 dbVehicle.Vin,
		LicensePlate:        dbVehicle.LicensePlate,
		LicensePlateCountry: dbVehicle.LicensePlateCountry,
		VehicleType:         dbVehicle.VehicleType,
		Brand:               dbVehicle.Brand,
		Model:               dbVehicle.Model,
		Year:                int32(dbVehicle.Year),
		Engine:              dbVehicle.Engine,
		Transmission:        dbVehicle.Transmission,
		TareWeight:          dbVehicle.TareWeight,
		PayloadCapacity:     dbVehicle.PayloadCapacity,
		AxleConfig:          dbVehicle.AxleConfig,
		Status:              dbVehicle.Status,
		Odometer:            dbVehicle.Odometer,
		EngineHours:         dbVehicle.EngineHours,
		FuelType:            dbVehicle.FuelType,
		Color:               dbVehicle.Color,
		Notes:               dbVehicle.Notes,
	})
	if err != nil {
		return fmt.Errorf("create vehicle: %w", err)
	}
	return nil
}

func (r *VehicleRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Vehicle, error) {
	vehicle, err := r.queries.GetVehicleByID(ctx, infrastructure.GetVehicleByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.VehicleRepository.GetByID", "vehicle not found")
		}
		return nil, fmt.Errorf("get vehicle by id: %w", err)
	}
	return toDomainVehicle(&vehicle), nil
}

func (r *VehicleRepository) GetByVIN(ctx context.Context, vin domain.VIN) (*domain.Vehicle, error) {
	vehicle, err := r.queries.GetVehicleByVIN(ctx, infrastructure.GetVehicleByVINParams{
		Vin:     string(vin),
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.VehicleRepository.GetByVIN", "vehicle not found")
		}
		return nil, fmt.Errorf("get vehicle by vin: %w", err)
	}
	return toDomainVehicle(&vehicle), nil
}

func (r *VehicleRepository) GetByLicensePlate(ctx context.Context, plate domain.LicensePlate) (*domain.Vehicle, error) {
	vehicle, err := r.queries.GetVehicleByLicensePlate(ctx, infrastructure.GetVehicleByLicensePlateParams{
		LicensePlate: plate.Value,
		Column2:      r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.VehicleRepository.GetByLicensePlate", "vehicle not found")
		}
		return nil, fmt.Errorf("get vehicle by license plate: %w", err)
	}
	return toDomainVehicle(&vehicle), nil
}

func (r *VehicleRepository) Update(ctx context.Context, vehicle *domain.Vehicle) error {
	dbVehicle := toDBVehicle(vehicle)
	_, err := r.queries.UpdateVehicle(ctx, infrastructure.UpdateVehicleParams{
		ID:                  dbVehicle.ID,
		Column2:             dbVehicle.TenantID,
		FleetID:             dbVehicle.FleetID,
		LicensePlate:        dbVehicle.LicensePlate,
		LicensePlateCountry: dbVehicle.LicensePlateCountry,
		VehicleType:         dbVehicle.VehicleType,
		Brand:               dbVehicle.Brand,
		Model:               dbVehicle.Model,
		Year:                int32(dbVehicle.Year),
		Engine:              dbVehicle.Engine,
		Transmission:        dbVehicle.Transmission,
		TareWeight:          dbVehicle.TareWeight,
		PayloadCapacity:     dbVehicle.PayloadCapacity,
		AxleConfig:          dbVehicle.AxleConfig,
		Status:              string(dbVehicle.Status),
		Odometer:            dbVehicle.Odometer,
		EngineHours:         dbVehicle.EngineHours,
		FuelType:            dbVehicle.FuelType,
		Color:               dbVehicle.Color,
		Notes:               dbVehicle.Notes,
	})
	if err != nil {
		return fmt.Errorf("update vehicle: %w", err)
	}
	return nil
}

func (r *VehicleRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteVehicle(ctx, infrastructure.SoftDeleteVehicleParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete vehicle: %w", err)
	}
	return nil
}

func (r *VehicleRepository) List(ctx context.Context, filter interfaces.VehicleFilter, page shared.PageRequest) (*shared.PageResponse[domain.Vehicle], error) {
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

	vehicles, err := r.queries.ListVehicles(ctx, infrastructure.ListVehiclesParams{
		Column1: r.getTenantID(ctx),
		Column2: uuidParam(filter.FleetID),
		Column3: textParam(string(deref(filter.VehicleType))),
		Column4: textParam(string(deref(filter.Status))),
		Column5: uuidParam(filter.DriverID),
		Column6: filter.HasAssignment != nil && *filter.HasAssignment,
		Column7: textParam(filter.Search),
		Column8: int64Param(filter.OdometerMin),
		Column9: int64Param(filter.OdometerMax),
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list vehicles: %w", err)
	}

	domainVehicles := make([]domain.Vehicle, len(vehicles))
	for i := range vehicles {
		domainVehicles[i] = *toDomainVehicle(&vehicles[i])
	}

	total, err := r.queries.CountVehicles(ctx, infrastructure.CountVehiclesParams{
		Column1: r.getTenantID(ctx),
		Column2: uuidParam(filter.FleetID),
		Column3: textParam(string(deref(filter.VehicleType))),
		Column4: textParam(string(deref(filter.Status))),
		Column5: uuidParam(filter.DriverID),
		Column6: filter.HasAssignment != nil && *filter.HasAssignment,
		Column7: textParam(filter.Search),
		Column8: int64Param(filter.OdometerMin),
		Column9: int64Param(filter.OdometerMax),
	})
	if err != nil {
		return nil, fmt.Errorf("count vehicles: %w", err)
	}

	hasMore := int64(len(domainVehicles)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Vehicle]{
		Data:       domainVehicles,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *VehicleRepository) Count(ctx context.Context, filter interfaces.VehicleFilter) (int64, error) {
	total, err := r.queries.CountVehicles(ctx, infrastructure.CountVehiclesParams{
		Column1: r.getTenantID(ctx),
		Column2: uuidParam(filter.FleetID),
		Column3: textParam(string(deref(filter.VehicleType))),
		Column4: textParam(string(deref(filter.Status))),
		Column5: uuidParam(filter.DriverID),
		Column6: filter.HasAssignment != nil && *filter.HasAssignment,
		Column7: textParam(filter.Search),
		Column8: int64Param(filter.OdometerMin),
		Column9: int64Param(filter.OdometerMax),
	})
	if err != nil {
		return 0, fmt.Errorf("count vehicles: %w", err)
	}
	return total, nil
}

func (r *VehicleRepository) ExistsByVIN(ctx context.Context, vin domain.VIN) (bool, error) {
	exists, err := r.queries.ExistsByVIN(ctx, infrastructure.ExistsByVINParams{
		Vin:     string(vin),
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return false, fmt.Errorf("exists by vin: %w", err)
	}
	return exists, nil
}

func (r *VehicleRepository) ExistsByLicensePlate(ctx context.Context, plate domain.LicensePlate) (bool, error) {
	exists, err := r.queries.ExistsByLicensePlate(ctx, infrastructure.ExistsByLicensePlateParams{
		LicensePlate: plate.Value,
		Column2:      r.getTenantID(ctx),
	})
	if err != nil {
		return false, fmt.Errorf("exists by license plate: %w", err)
	}
	return exists, nil
}

func (r *VehicleRepository) GetByFleetID(ctx context.Context, fleetID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.Vehicle], error) {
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

	var pgFleetID pgtype.UUID
	if fleetID != (uuid.UUID{}) {
		pgFleetID = pgtype.UUID{Bytes: fleetID, Valid: true}
	} else {
		pgFleetID = pgtype.UUID{Valid: false}
	}

	vehicles, err := r.queries.GetVehiclesByFleetID(ctx, infrastructure.GetVehiclesByFleetIDParams{
		FleetID: pgFleetID,
		Column2: r.getTenantID(ctx),
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("get vehicles by fleet id: %w", err)
	}

	domainVehicles := make([]domain.Vehicle, len(vehicles))
	for i := range vehicles {
		domainVehicles[i] = *toDomainVehicle(&vehicles[i])
	}

	return &shared.PageResponse[domain.Vehicle]{
		Data:    domainVehicles,
		HasMore: len(domainVehicles) == limit,
	}, nil
}

func (r *VehicleRepository) GetByDriverID(ctx context.Context, driverID uuid.UUID) (*domain.Vehicle, error) {
	vehicle, err := r.queries.GetVehicleByDriverID(ctx, infrastructure.GetVehicleByDriverIDParams{
		DriverID: driverID,
		Column2:  r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.VehicleRepository.GetByDriverID", "vehicle not found")
		}
		return nil, fmt.Errorf("get vehicle by driver id: %w", err)
	}
	return toDomainVehicle(&vehicle), nil
}

func (r *VehicleRepository) GetVehiclesNeedingMaintenance(ctx context.Context, withinDays int) ([]domain.Vehicle, error) {
	vehicles, err := r.queries.GetVehiclesNeedingMaintenance(ctx, infrastructure.GetVehiclesNeedingMaintenanceParams{
		Column1: r.getTenantID(ctx),
		Limit:   100,
	})
	if err != nil {
		return nil, fmt.Errorf("get vehicles needing maintenance: %w", err)
	}

	domainVehicles := make([]domain.Vehicle, len(vehicles))
	for i := range vehicles {
		domainVehicles[i] = *toDomainVehicle(&vehicles[i])
	}
	return domainVehicles, nil
}

func (r *VehicleRepository) GetVehiclesWithExpiringDocuments(ctx context.Context, withinDays int) ([]domain.Vehicle, error) {
	return []domain.Vehicle{}, nil
}

// Helper functions
func (r *VehicleRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBVehicle(v *domain.Vehicle) *infrastructure.Vehicle {
	var pgFleetID pgtype.UUID
	if v.FleetID != nil {
		pgFleetID = pgtype.UUID{Bytes: *v.FleetID, Valid: true}
	} else {
		pgFleetID = pgtype.UUID{Valid: false}
	}

	return &infrastructure.Vehicle{
		ID:                  v.ID,
		TenantID:            v.TenantID,
		FleetID:             pgFleetID,
		Vin:                 string(v.VIN),
		LicensePlate:        v.LicensePlate.Value,
		LicensePlateCountry: v.LicensePlate.Country,
		VehicleType:         string(v.VehicleType),
		Brand:               v.Brand,
		Model:               v.Model,
		Year:                int32(v.Year),
		Engine:              pgtype.Text{String: v.Engine, Valid: v.Engine != ""},
		Transmission:        pgtype.Text{String: v.Transmission, Valid: v.Transmission != ""},
		TareWeight:          pgtype.Int8{Int64: v.TareWeight, Valid: v.TareWeight != 0},
		PayloadCapacity:     pgtype.Int8{Int64: v.PayloadCapacity, Valid: v.PayloadCapacity != 0},
		AxleConfig:          pgtype.Text{String: v.AxleConfig, Valid: v.AxleConfig != ""},
		Status:              string(v.Status),
		Odometer:            v.Odometer,
		EngineHours:         pgtype.Int8{Int64: v.EngineHours, Valid: v.EngineHours != 0},
		FuelType:            v.FuelType,
		Color:               pgtype.Text{String: v.Color, Valid: v.Color != ""},
		Notes:               pgtype.Text{String: v.Notes, Valid: v.Notes != ""},
	}
}

func toDomainVehicle(v *infrastructure.Vehicle) *domain.Vehicle {
	if v == nil {
		return nil
	}
	var fleetID *uuid.UUID
	if v.FleetID.Valid {
		fid := uuid.UUID(v.FleetID.Bytes)
		fleetID = &fid
	}
	return &domain.Vehicle{
		ID:              v.ID,
		TenantID:        v.TenantID,
		FleetID:         fleetID,
		VIN:             domain.VIN(v.Vin),
		LicensePlate:    domain.LicensePlate{Value: v.LicensePlate, Country: v.LicensePlateCountry},
		VehicleType:     domain.VehicleType(v.VehicleType),
		Brand:           v.Brand,
		Model:           v.Model,
		Year:            int(v.Year),
		Engine:          v.Engine.String,
		Transmission:    v.Transmission.String,
		TareWeight:      v.TareWeight.Int64,
		PayloadCapacity: v.PayloadCapacity.Int64,
		AxleConfig:      v.AxleConfig.String,
		Status:          domain.VehicleStatus(v.Status),
		Odometer:        v.Odometer,
		EngineHours:     v.EngineHours.Int64,
		FuelType:        v.FuelType,
		Color:           v.Color.String,
		Notes:           v.Notes.String,
		CreatedAt:       v.CreatedAt,
		UpdatedAt:       v.UpdatedAt,
		DeletedAt:       timePtrFromNull(v.DeletedAt),
	}
}

// Helper functions
func uuidPtr(u *uuid.UUID) uuid.NullUUID {
	if u == nil {
		return uuid.NullUUID{Valid: false}
	}
	return uuid.NullUUID{UUID: *u, Valid: true}
}

func uuidPtrFromNull(n uuid.NullUUID) *uuid.UUID {
	if !n.Valid {
		return nil
	}
	return &n.UUID
}

func int64Ptr(i *int64) sql.NullInt64 {
	if i == nil {
		return sql.NullInt64{Valid: false}
	}
	return sql.NullInt64{Int64: *i, Valid: true}
}

func int32Ptr(i *int32) sql.NullInt32 {
	if i == nil {
		return sql.NullInt32{Valid: false}
	}
	return sql.NullInt32{Int32: *i, Valid: true}
}

func uuidPtrFromString(s string) uuid.NullUUID {
	if s == "" {
		return uuid.NullUUID{Valid: false}
	}
	id, _ := uuid.Parse(s)
	return uuid.NullUUID{UUID: id, Valid: true}
}
