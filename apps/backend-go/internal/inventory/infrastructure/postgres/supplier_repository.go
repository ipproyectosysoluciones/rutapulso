package postgres

import (
	"context"
	"encoding/json"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/infrastructure/sqlc"
)

type SupplierRepository struct {
	queries *sqlc.Queries
}

func NewSupplierRepository(queries *sqlc.Queries) *SupplierRepository {
	return &SupplierRepository{queries: queries}
}

func (r *SupplierRepository) Create(ctx context.Context, supplier *domain.Supplier) error {
	certs, _ := json.Marshal(supplier.Certifications)
	metadata, _ := json.Marshal(supplier.Metadata)
	_, err := r.queries.CreateSupplier(ctx, sqlc.CreateSupplierParams{
		ID:             supplier.ID.UUID(),
		TenantID:       supplier.TenantID,
		Code:           supplier.Code,
		Name:           supplier.Name,
		LegalName:      pgtype.Text{String: supplier.LegalName, Valid: supplier.LegalName != ""},
		TaxID:          pgtype.Text{String: supplier.TaxID, Valid: supplier.TaxID != ""},
		Street:         pgtype.Text{String: supplier.Address.Street, Valid: supplier.Address.Street != ""},
		City:           pgtype.Text{String: supplier.Address.City, Valid: supplier.Address.City != ""},
		State:          pgtype.Text{String: supplier.Address.State, Valid: supplier.Address.State != ""},
		PostalCode:     pgtype.Text{String: supplier.Address.PostalCode, Valid: supplier.Address.PostalCode != ""},
		Country:        pgtype.Text{String: supplier.Address.Country, Valid: supplier.Address.Country != ""},
		ContactName:    pgtype.Text{String: supplier.Contact.Name, Valid: supplier.Contact.Name != ""},
		ContactPhone:   pgtype.Text{String: supplier.Contact.Phone, Valid: supplier.Contact.Phone != ""},
		ContactEmail:   pgtype.Text{String: supplier.Contact.Email, Valid: supplier.Contact.Email != ""},
		PaymentTerms:   supplier.PaymentTerms,
		Currency:       supplier.Currency,
		LeadTimeDays:   int32(supplier.LeadTimeDays),
		MinOrderAmount: DecimalToNumeric(supplier.MinOrderAmount),
		Rating:         DecimalToNumeric(supplier.Rating),
		IsActive:       supplier.IsActive,
		IsPreferred:    supplier.IsPreferred,
		Column22:       certs,
		Column23:       metadata,
		CreatedAt:      supplier.CreatedAt,
		UpdatedAt:      supplier.UpdatedAt,
		CreatedBy:      supplier.CreatedBy,
		UpdatedBy:      supplier.UpdatedBy,
	})
	return err
}

func (r *SupplierRepository) GetByID(ctx context.Context, id domain.SupplierID) (*domain.Supplier, error) {
	row, err := r.queries.GetSupplierByID(ctx, sqlc.GetSupplierByIDParams{
		ID:       id.UUID(),
		TenantID: "",
	})
	if err != nil {
		return nil, err
	}
	return r.rowToSupplier(row)
}

func (r *SupplierRepository) GetByCode(ctx context.Context, tenantID string, code string) (*domain.Supplier, error) {
	row, err := r.queries.GetSupplierByCode(ctx, sqlc.GetSupplierByCodeParams{
		TenantID: tenantID,
		Code:     code,
	})
	if err != nil {
		return nil, err
	}
	return r.rowToSupplier(row)
}

func (r *SupplierRepository) Update(ctx context.Context, supplier *domain.Supplier) error {
	certs, _ := json.Marshal(supplier.Certifications)
	metadata, _ := json.Marshal(supplier.Metadata)
	_, err := r.queries.UpdateSupplier(ctx, sqlc.UpdateSupplierParams{
		ID:             supplier.ID.UUID(),
		TenantID:       supplier.TenantID,
		Name:           supplier.Name,
		LegalName:      pgtype.Text{String: supplier.LegalName, Valid: supplier.LegalName != ""},
		TaxID:          pgtype.Text{String: supplier.TaxID, Valid: supplier.TaxID != ""},
		Street:         pgtype.Text{String: supplier.Address.Street, Valid: supplier.Address.Street != ""},
		City:           pgtype.Text{String: supplier.Address.City, Valid: supplier.Address.City != ""},
		State:          pgtype.Text{String: supplier.Address.State, Valid: supplier.Address.State != ""},
		PostalCode:     pgtype.Text{String: supplier.Address.PostalCode, Valid: supplier.Address.PostalCode != ""},
		Country:        pgtype.Text{String: supplier.Address.Country, Valid: supplier.Address.Country != ""},
		ContactName:    pgtype.Text{String: supplier.Contact.Name, Valid: supplier.Contact.Name != ""},
		ContactPhone:   pgtype.Text{String: supplier.Contact.Phone, Valid: supplier.Contact.Phone != ""},
		ContactEmail:   pgtype.Text{String: supplier.Contact.Email, Valid: supplier.Contact.Email != ""},
		PaymentTerms:   supplier.PaymentTerms,
		Currency:       supplier.Currency,
		LeadTimeDays:   int32(supplier.LeadTimeDays),
		MinOrderAmount: DecimalToNumeric(supplier.MinOrderAmount),
		Rating:         DecimalToNumeric(supplier.Rating),
		IsActive:       supplier.IsActive,
		IsPreferred:    supplier.IsPreferred,
		Certifications: certs,
		Metadata:       metadata,
		UpdatedAt:      supplier.UpdatedAt,
		UpdatedBy:      supplier.UpdatedBy,
	})
	return err
}

func (r *SupplierRepository) Delete(ctx context.Context, id domain.SupplierID) error {
	return r.queries.DeleteSupplier(ctx, sqlc.DeleteSupplierParams{
		Column1: id.UUID(),
		Column2: "",
	})
}

func (r *SupplierRepository) List(ctx context.Context, tenantID string, filter interfaces.SupplierFilter, pag shared.PageRequest) (*shared.PageResponse[domain.Supplier], error) {
	limit := pag.Limit
	if limit <= 0 {
		limit = 20
	}
	offset := 0
	if pag.Cursor != "" {
		decoded, err := shared.DecodeCursor(pag.Cursor)
		if err == nil {
			offset = decoded
		}
	}

	var searchStr string
	if filter.Search != "" {
		searchStr = filter.Search
	}

	rows, err := r.queries.ListSuppliers(ctx, sqlc.ListSuppliersParams{
		Column1: tenantID,
		Column2: filter.ActiveOnly,
		Column3: filter.PreferredOnly,
		Column4: searchStr,
		Column5: int32(limit),
		Column6: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountSuppliers(ctx, sqlc.CountSuppliersParams{
		Column1: tenantID,
		Column2: filter.ActiveOnly,
		Column3: filter.PreferredOnly,
		Column4: searchStr,
	})
	if err != nil {
		return nil, err
	}

	supPtrs := make([]*domain.Supplier, len(rows))
	for i, row := range rows {
		supPtrs[i], _ = r.rowToSupplier(row)
	}
	suppliers := make([]domain.Supplier, len(supPtrs))
	for i, p := range supPtrs {
		suppliers[i] = *p
	}

	hasMore := len(suppliers) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Supplier]{
		Data:       suppliers,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *SupplierRepository) GetPreferred(ctx context.Context, tenantID string) ([]*domain.Supplier, error) {
	rows, err := r.queries.GetPreferredSuppliers(ctx, tenantID)
	if err != nil {
		return nil, err
	}
	suppliers := make([]*domain.Supplier, len(rows))
	for i, row := range rows {
		suppliers[i], _ = r.rowToSupplier(row)
	}
	return suppliers, nil
}

func (r *SupplierRepository) ExistsByCode(ctx context.Context, tenantID string, code string) (bool, error) {
	return r.queries.ExistsSupplierByCode(ctx, sqlc.ExistsSupplierByCodeParams{
		Column1: tenantID,
		Column2: code,
	})
}

func (r *SupplierRepository) rowToSupplier(row sqlc.InventorySupplier) (*domain.Supplier, error) {
	var certifications []string
	var metadata map[string]string
	if len(row.Certifications) > 0 {
		json.Unmarshal(row.Certifications, &certifications)
	}
	if len(row.Metadata) > 0 {
		json.Unmarshal(row.Metadata, &metadata)
	}
	return &domain.Supplier{
		ID:             domain.SupplierID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:       row.TenantID,
		Code:           row.Code,
		Name:           row.Name,
		LegalName:      row.LegalName.String,
		TaxID:          row.TaxID.String,
		Address: &domain.Address{
			Street:     row.Street.String,
			City:       row.City.String,
			State:      row.State.String,
			PostalCode: row.PostalCode.String,
			Country:    row.Country.String,
		},
		Contact: &domain.Contact{
			Name:  row.ContactName.String,
			Phone: row.ContactPhone.String,
			Email: row.ContactEmail.String,
		},
		PaymentTerms:   row.PaymentTerms,
		Currency:       row.Currency,
		LeadTimeDays:   int(row.LeadTimeDays),
		MinOrderAmount: NumericToDecimal(row.MinOrderAmount),
		Rating:         NumericToDecimal(row.Rating),
		IsActive:       row.IsActive,
		IsPreferred:    row.IsPreferred,
		Certifications: certifications,
		Metadata:       metadata,
		CreatedAt:      row.CreatedAt,
		UpdatedAt:      row.UpdatedAt,
		CreatedBy:      row.CreatedBy,
		UpdatedBy:      row.UpdatedBy,
	}, nil
}