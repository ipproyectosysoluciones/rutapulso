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

// DriverRepository implements interfaces.DriverRepository
type DriverRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewDriverRepository creates a new driver repository
func NewDriverRepository(db *pgxpool.Pool) *DriverRepository {
	return &DriverRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.DriverRepository = (*DriverRepository)(nil)

func (r *DriverRepository) Create(ctx context.Context, driver *domain.Driver) error {
	dbDriver := toDBDriver(driver)
	_, err := r.queries.CreateDriver(ctx, infrastructure.CreateDriverParams{
		ID:                  dbDriver.ID,
		TenantID:            dbDriver.TenantID,
		FirstName:           dbDriver.FirstName,
		LastName:            dbDriver.LastName,
		Email:               dbDriver.Email,
		Phone:               dbDriver.Phone,
		LicenseNumber:       dbDriver.LicenseNumber,
		LicenseType:         dbDriver.LicenseType,
		LicenseIssueDate:    dbDriver.LicenseIssueDate,
		LicenseExpiryDate:   dbDriver.LicenseExpiryDate,
		LicenseCountry:      dbDriver.LicenseCountry,
		LicenseRestrictions: dbDriver.LicenseRestrictions,
		Status:              dbDriver.Status,
		HireDate:            dbDriver.HireDate,
		EmergencyContact:    dbDriver.EmergencyContact,
		EmergencyPhone:      dbDriver.EmergencyPhone,
		Address:             dbDriver.Address,
		Notes:               dbDriver.Notes,
	})
	if err != nil {
		return fmt.Errorf("create driver: %w", err)
	}
	return nil
}

func (r *DriverRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Driver, error) {
	driver, err := r.queries.GetDriverByID(ctx, infrastructure.GetDriverByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.DriverRepository.GetByID", "driver not found")
		}
		return nil, fmt.Errorf("get driver by id: %w", err)
	}
	return toDomainDriver(&driver), nil
}

func (r *DriverRepository) GetByLicenseNumber(ctx context.Context, number string) (*domain.Driver, error) {
	driver, err := r.queries.GetDriverByLicenseNumber(ctx, infrastructure.GetDriverByLicenseNumberParams{
		LicenseNumber: number,
		Column2:       r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.DriverRepository.GetByLicenseNumber", "driver not found")
		}
		return nil, fmt.Errorf("get driver by license number: %w", err)
	}
	return toDomainDriver(&driver), nil
}

func (r *DriverRepository) Update(ctx context.Context, driver *domain.Driver) error {
	dbDriver := toDBDriver(driver)
	_, err := r.queries.UpdateDriver(ctx, infrastructure.UpdateDriverParams{
		ID:                  dbDriver.ID,
		Column2:             dbDriver.TenantID,
		FirstName:           dbDriver.FirstName,
		LastName:            dbDriver.LastName,
		Email:               dbDriver.Email,
		Phone:               dbDriver.Phone,
		LicenseNumber:       dbDriver.LicenseNumber,
		LicenseType:         dbDriver.LicenseType,
		LicenseIssueDate:    dbDriver.LicenseIssueDate,
		LicenseExpiryDate:   dbDriver.LicenseExpiryDate,
		LicenseCountry:      dbDriver.LicenseCountry,
		LicenseRestrictions: dbDriver.LicenseRestrictions,
		Status:              dbDriver.Status,
		HireDate:            dbDriver.HireDate,
		TerminationDate:     dbDriver.TerminationDate,
		EmergencyContact:    dbDriver.EmergencyContact,
		EmergencyPhone:      dbDriver.EmergencyPhone,
		Address:             dbDriver.Address,
		Notes:               dbDriver.Notes,
	})
	if err != nil {
		return fmt.Errorf("update driver: %w", err)
	}
	return nil
}

func (r *DriverRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteDriver(ctx, infrastructure.SoftDeleteDriverParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete driver: %w", err)
	}
	return nil
}

func (r *DriverRepository) List(ctx context.Context, filter interfaces.DriverFilter, page shared.PageRequest) (*shared.PageResponse[domain.Driver], error) {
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

	licenseType := pgtype.Text{}
	if filter.LicenseType != nil {
		licenseType = pgtype.Text{String: string(*filter.LicenseType), Valid: true}
	}

	status := pgtype.Text{}
	if filter.Status != nil {
		status = pgtype.Text{String: *filter.Status, Valid: true}
	}

	search := pgtype.Text{String: filter.Search, Valid: filter.Search != ""}

	licenseExpiryDays := pgtype.Int4{}
	if filter.LicenseExpiry != nil {
		licenseExpiryDays = pgtype.Int4{Int32: int32(*filter.LicenseExpiry), Valid: true}
	}

	drivers, err := r.queries.ListDrivers(ctx, infrastructure.ListDriversParams{
		Column1: r.getTenantID(ctx),
		Column2: licenseType,
		Column3: status,
		Column4: search,
		Column5: licenseExpiryDays,
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list drivers: %w", err)
	}

	domainDrivers := make([]domain.Driver, len(drivers))
	for i := range drivers {
		domainDrivers[i] = *toDomainDriver(&drivers[i])
	}

	total, err := r.queries.CountDrivers(ctx, infrastructure.CountDriversParams{
		Column1: r.getTenantID(ctx),
		Column2: licenseType,
		Column3: status,
		Column4: search,
		Column5: licenseExpiryDays,
	})
	if err != nil {
		return nil, fmt.Errorf("count drivers: %w", err)
	}

	hasMore := int64(len(domainDrivers)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Driver]{
		Data:       domainDrivers,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

// GetAvailableDrivers returns active drivers whose license type allows
// driving the given vehicle type, per domain.CanDrive. The generated
// query filters by a single license type, so the allowed set is queried
// one type at a time and merged.
func (r *DriverRepository) GetAvailableDrivers(ctx context.Context, vehicleType domain.VehicleType) ([]domain.Driver, error) {
	seen := make(map[uuid.UUID]struct{})
	domainDrivers := make([]domain.Driver, 0)
	for _, licenseType := range licenseTypesForVehicleType(vehicleType) {
		drivers, err := r.queries.GetAvailableDrivers(ctx, infrastructure.GetAvailableDriversParams{
			Column1:     r.getTenantID(ctx),
			LicenseType: licenseType,
			Limit:       100,
		})
		if err != nil {
			return nil, fmt.Errorf("get available drivers: %w", err)
		}
		for i := range drivers {
			if _, ok := seen[drivers[i].ID]; ok {
				continue
			}
			seen[drivers[i].ID] = struct{}{}
			domainDrivers = append(domainDrivers, *toDomainDriver(&drivers[i]))
		}
	}
	return domainDrivers, nil
}

func (r *DriverRepository) GetDriversWithExpiringLicenses(ctx context.Context, withinDays int) ([]domain.Driver, error) {
	drivers, err := r.queries.GetDriversWithExpiringLicenses(ctx, infrastructure.GetDriversWithExpiringLicensesParams{
		Column1: r.getTenantID(ctx),
		Column2: pgtype.Text{String: fmt.Sprintf("%d", withinDays), Valid: true},
		Limit:   100,
	})
	if err != nil {
		return nil, fmt.Errorf("get drivers with expiring licenses: %w", err)
	}

	domainDrivers := make([]domain.Driver, len(drivers))
	for i := range drivers {
		domainDrivers[i] = *toDomainDriver(&drivers[i])
	}
	return domainDrivers, nil
}

// Helper functions
func (r *DriverRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBDriver(d *domain.Driver) *infrastructure.Driver {
	return &infrastructure.Driver{
		ID:                  d.ID,
		TenantID:            d.TenantID,
		FirstName:           d.FirstName,
		LastName:            d.LastName,
		Email:               pgtype.Text{String: d.Email, Valid: d.Email != ""},
		Phone:               pgtype.Text{String: d.Phone, Valid: d.Phone != ""},
		LicenseNumber:       d.License.Number,
		LicenseType:         string(d.License.Type),
		LicenseIssueDate:    pgtype.Date{Time: d.License.IssueDate, Valid: !d.License.IssueDate.IsZero()},
		LicenseExpiryDate:   pgtype.Date{Time: d.License.ExpiryDate, Valid: !d.License.ExpiryDate.IsZero()},
		LicenseCountry:      d.License.Country,
		LicenseRestrictions: pgtype.Text{String: d.License.Restrictions, Valid: d.License.Restrictions != ""},
		Status:              d.Status,
		HireDate:            pgtype.Date{Time: d.HireDate, Valid: !d.HireDate.IsZero()},
		TerminationDate: pgtype.Date{Time: func() time.Time {
			if d.TerminationDate != nil {
				return *d.TerminationDate
			}
			return time.Time{}
		}(), Valid: d.TerminationDate != nil && !d.TerminationDate.IsZero()},
		EmergencyContact: pgtype.Text{String: d.EmergencyContact, Valid: d.EmergencyContact != ""},
		EmergencyPhone:   pgtype.Text{String: d.EmergencyPhone, Valid: d.EmergencyPhone != ""},
		Address:          pgtype.Text{String: d.Address, Valid: d.Address != ""},
		Notes:            pgtype.Text{String: d.Notes, Valid: d.Notes != ""},
	}
}

func toDomainDriver(d *infrastructure.Driver) *domain.Driver {
	if d == nil {
		return nil
	}
	var termDate *time.Time
	if d.TerminationDate.Valid {
		td := d.TerminationDate.Time
		termDate = &td
	}

	return &domain.Driver{
		ID:        d.ID,
		TenantID:  d.TenantID,
		FirstName: d.FirstName,
		LastName:  d.LastName,
		Email:     d.Email.String,
		Phone:     d.Phone.String,
		License: domain.DriverLicense{
			Number:       d.LicenseNumber,
			Type:         domain.LicenseType(d.LicenseType),
			IssueDate:    d.LicenseIssueDate.Time,
			ExpiryDate:   d.LicenseExpiryDate.Time,
			Country:      d.LicenseCountry,
			Restrictions: d.LicenseRestrictions.String,
		},
		Status:           d.Status,
		HireDate:         d.HireDate.Time,
		TerminationDate:  termDate,
		EmergencyContact: d.EmergencyContact.String,
		EmergencyPhone:   d.EmergencyPhone.String,
		Address:          d.Address.String,
		Notes:            d.Notes.String,
		CreatedAt:        d.CreatedAt,
		UpdatedAt:        d.UpdatedAt,
		DeletedAt:        timePtrFromNull(d.DeletedAt),
	}
}

// Helper functions

// licenseTypesForVehicleType mirrors domain.DriverLicense.CanDrive: the
// license types that may operate each vehicle type.
func licenseTypesForVehicleType(vt domain.VehicleType) []string {
	switch vt {
	case domain.VehicleTypeHeavy, domain.VehicleTypeStake:
		return []string{"C", "E"}
	case domain.VehicleTypeNPR:
		return []string{"C1", "C", "E"}
	case domain.VehicleTypeLight:
		return []string{"B", "B1", "C", "C1", "E"}
	default:
		return []string{"B", "B1", "C", "C1", "E"}
	}
}
