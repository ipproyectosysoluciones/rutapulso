package postgres

import (
	"context"

	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
)

type WarehouseRepository struct {
	queries *sqlc.Queries
}

func NewWarehouseRepository(queries *sqlc.Queries) *WarehouseRepository {
	return &WarehouseRepository{queries: queries}
}

func (r *WarehouseRepository) Create(ctx context.Context, warehouse *domain.Warehouse) error {
	_, err := r.queries.CreateWarehouse(ctx, sqlc.CreateWarehouseParams{
		ID:           warehouse.ID.UUID(),
		TenantID:     warehouse.TenantID,
		Code:         warehouse.Code.String(),
		Name:         warehouse.Name,
		Description:  NullStringToPgText(&warehouse.Description),
		Street:       NullStringToPgText(&warehouse.Address.Street),
		City:         NullStringToPgText(&warehouse.Address.City),
		State:        NullStringToPgText(&warehouse.Address.State),
		PostalCode:   NullStringToPgText(&warehouse.Address.PostalCode),
		Country:      NullStringToPgText(&warehouse.Address.Country),
		ContactName:  NullStringToPgText(&warehouse.Contact.Name),
		ContactPhone: NullStringToPgText(&warehouse.Contact.Phone),
		ContactEmail: NullStringToPgText(&warehouse.Contact.Email),
		IsDefault:    warehouse.IsDefault,
		IsActive:     warehouse.IsActive,
		Timezone:     warehouse.Timezone,
		Metadata:     []byte("{}"),
		CreatedAt:    warehouse.CreatedAt,
		UpdatedAt:    warehouse.UpdatedAt,
		CreatedBy:    warehouse.CreatedBy,
		UpdatedBy:    warehouse.UpdatedBy,
	})
	return err
}

func (r *WarehouseRepository) GetByID(ctx context.Context, id domain.WarehouseID) (*domain.Warehouse, error) {
	row, err := r.queries.GetWarehouseByID(ctx, sqlc.GetWarehouseByIDParams{
		ID:       id.UUID(),
		TenantID: "",
	})
	if err != nil {
		return nil, err
	}
	return r.rowToWarehouse(row)
}

func (r *WarehouseRepository) GetByCode(ctx context.Context, tenantID string, code domain.WarehouseCode) (*domain.Warehouse, error) {
	row, err := r.queries.GetWarehouseByCode(ctx, sqlc.GetWarehouseByCodeParams{
		TenantID: tenantID,
		Code:     code.String(),
	})
	if err != nil {
		return nil, err
	}
	return r.rowToWarehouse(row)
}

func (r *WarehouseRepository) GetDefault(ctx context.Context, tenantID string) (*domain.Warehouse, error) {
	row, err := r.queries.GetDefaultWarehouse(ctx, tenantID)
	if err != nil {
		return nil, err
	}
	return r.rowToWarehouse(row)
}

func (r *WarehouseRepository) Update(ctx context.Context, warehouse *domain.Warehouse) error {
	_, err := r.queries.UpdateWarehouse(ctx, sqlc.UpdateWarehouseParams{
		ID:           warehouse.ID.UUID(),
		TenantID:     warehouse.TenantID,
		Name:         warehouse.Name,
		Description:  NullStringToPgText(&warehouse.Description),
		Street:       NullStringToPgText(&warehouse.Address.Street),
		City:         NullStringToPgText(&warehouse.Address.City),
		State:        NullStringToPgText(&warehouse.Address.State),
		PostalCode:   NullStringToPgText(&warehouse.Address.PostalCode),
		Country:      NullStringToPgText(&warehouse.Address.Country),
		ContactName:  NullStringToPgText(&warehouse.Contact.Name),
		ContactPhone: NullStringToPgText(&warehouse.Contact.Phone),
		ContactEmail: NullStringToPgText(&warehouse.Contact.Email),
		IsActive:     warehouse.IsActive,
		Timezone:     warehouse.Timezone,
		Metadata:     []byte("{}"),
		UpdatedAt:    warehouse.UpdatedAt,
		UpdatedBy:    warehouse.UpdatedBy,
	})
	return err
}

func (r *WarehouseRepository) Delete(ctx context.Context, id domain.WarehouseID) error {
	return r.queries.DeleteWarehouse(ctx, sqlc.DeleteWarehouseParams{
		Column1: id.UUID(),
		Column2: "",
	})
}

func (r *WarehouseRepository) List(ctx context.Context, tenantID string, filter interfaces.WarehouseFilter, pag shared.PageRequest) (*shared.PageResponse[domain.Warehouse], error) {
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

	isDefault := false
	if filter.IsDefault != nil {
		isDefault = *filter.IsDefault
	}

	rows, err := r.queries.ListWarehouses(ctx, sqlc.ListWarehousesParams{
		Column1: tenantID,
		Column2: filter.ActiveOnly,
		Column3: isDefault,
		Column4: int32(limit),
		Column5: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountWarehouses(ctx, sqlc.CountWarehousesParams{
		Column1: tenantID,
		Column2: filter.ActiveOnly,
		Column3: isDefault,
	})
	if err != nil {
		return nil, err
	}

	warehousePtrs := make([]*domain.Warehouse, len(rows))
	for i, row := range rows {
		warehousePtrs[i], _ = r.rowToWarehouse(row)
	}
	warehouses := make([]domain.Warehouse, len(warehousePtrs))
	for i, w := range warehousePtrs {
		warehouses[i] = *w
	}

	hasMore := len(warehouses) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Warehouse]{
		Data:       warehouses,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *WarehouseRepository) SetDefault(ctx context.Context, tenantID string, id domain.WarehouseID) error {
	// First unset current default
	if err := r.queries.SetDefaultWarehouse(ctx, sqlc.SetDefaultWarehouseParams{
		Column1: tenantID,
		Column2: "",
	}); err != nil {
		return err
	}
	// Then set new default
	return r.queries.SetWarehouseDefault(ctx, sqlc.SetWarehouseDefaultParams{
		Column1: tenantID,
		Column2: id.UUID(),
		Column3: "",
	})
}

func (r *WarehouseRepository) rowToWarehouse(row sqlc.InventoryWarehouse) (*domain.Warehouse, error) {
	code, _ := domain.NewWarehouseCode(row.Code)
	return &domain.Warehouse{
		ID:          domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:    row.TenantID,
		Code:        code,
		Name:        row.Name,
		Description: row.Description.String,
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
		IsDefault: row.IsDefault,
		IsActive:  row.IsActive,
		Timezone:  row.Timezone,
		CreatedAt: row.CreatedAt,
		UpdatedAt: row.UpdatedAt,
		CreatedBy: row.CreatedBy,
		UpdatedBy: row.UpdatedBy,
	}, nil
}

func NullBool(b *bool) pgtype.Bool {
	if b == nil {
		return pgtype.Bool{Valid: false}
	}
	return pgtype.Bool{Bool: *b, Valid: true}
}
