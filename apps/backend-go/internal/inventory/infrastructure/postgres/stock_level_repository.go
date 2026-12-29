package postgres

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/shopspring/decimal"
)

type StockLevelRepository struct {
	queries *sqlc.Queries
}

func NewStockLevelRepository(queries *sqlc.Queries) *StockLevelRepository {
	return &StockLevelRepository{queries: queries}
}

func (r *StockLevelRepository) Get(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID) (*domain.StockLevel, error) {
	row, err := r.queries.GetStockLevel(ctx, sqlc.GetStockLevelParams{
		TenantID:     tenantID,
		PartID:       partID.UUID(),
		WarehouseID:  warehouseID.UUID(),
		LocationCode: "DEFAULT",
	})
	if err != nil {
		return nil, err
	}
	return r.rowToStockLevel(row)
}

func (r *StockLevelRepository) GetByLocation(ctx context.Context, tenantID string, warehouseID domain.WarehouseID, locationCode domain.LocationCode) (*domain.StockLevel, error) {
	row, err := r.queries.GetStockLevelByLocation(ctx, sqlc.GetStockLevelByLocationParams{
		TenantID:     tenantID,
		WarehouseID:  warehouseID.UUID(),
		LocationCode: locationCode.String(),
	})
	if err != nil {
		return nil, err
	}
	return r.rowToStockLevel(row)
}

func (r *StockLevelRepository) Upsert(ctx context.Context, level *domain.StockLevel) error {
	_, err := r.queries.UpsertStockLevel(ctx, sqlc.UpsertStockLevelParams{
		ID:               uuid.New(),
		TenantID:         level.TenantID,
		PartID:           level.PartID.UUID(),
		WarehouseID:      level.WarehouseID.UUID(),
		LocationCode:     level.LocationCode.String(),
		QuantityOnHand:   DecimalToNumeric(level.QuantityOnHand.Value()),
		QuantityReserved: DecimalToNumeric(level.QuantityReserved.Value()),
		MinLevel:         DecimalToNumeric(level.MinLevel.Value()),
		MaxLevel:         DecimalToNumeric(level.MaxLevel.Value()),
		LastCountedAt:    NullTimeToPgTimestamptz(level.LastCountedAt),
		LastMovementAt:   NullTimeToPgTimestamptz(level.LastMovementAt),
		CreatedAt:        level.CreatedAt,
		UpdatedAt:        level.UpdatedAt,
	})
	return err
}

func (r *StockLevelRepository) UpdateQuantities(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID, onHand, reserved domain.Quantity) error {
	return r.queries.UpdateStockQuantities(ctx, sqlc.UpdateStockQuantitiesParams{
		TenantID:         tenantID,
		PartID:           partID.UUID(),
		WarehouseID:      warehouseID.UUID(),
		QuantityOnHand:   DecimalToNumeric(onHand.Value()),
		QuantityReserved: DecimalToNumeric(reserved.Value()),
		LastMovementAt:   TimeToPgTimestamptz(time.Now().UTC()),
		LocationCode:     "DEFAULT",
	})
}

func (r *StockLevelRepository) Reserve(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID, qty domain.Quantity) error {
	return r.queries.ReserveStock(ctx, sqlc.ReserveStockParams{
		TenantID:         tenantID,
		PartID:           partID.UUID(),
		WarehouseID:      warehouseID.UUID(),
		QuantityReserved: DecimalToNumeric(qty.Value()),
		LastMovementAt:   TimeToPgTimestamptz(time.Now().UTC()),
		LocationCode:     "DEFAULT",
	})
}

func (r *StockLevelRepository) Release(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID, qty domain.Quantity) error {
	return r.queries.ReleaseStock(ctx, sqlc.ReleaseStockParams{
		TenantID:         tenantID,
		PartID:           partID.UUID(),
		WarehouseID:      warehouseID.UUID(),
		QuantityReserved: DecimalToNumeric(qty.Value()),
		LastMovementAt:   TimeToPgTimestamptz(time.Now().UTC()),
		LocationCode:     "DEFAULT",
	})
}

func (r *StockLevelRepository) List(ctx context.Context, tenantID string, filter interfaces.StockLevelFilter, pag shared.PageRequest) (*shared.PageResponse[domain.StockLevel], error) {
	var partID, warehouseID *uuid.UUID
	var locationCode *string
	if filter.PartID != nil {
		id := filter.PartID.UUID()
		partID = &id
	}
	if filter.WarehouseID != nil {
		id := filter.WarehouseID.UUID()
		warehouseID = &id
	}
	if filter.LocationCode != nil {
		loc := filter.LocationCode.String()
		locationCode = &loc
	}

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

	var partIDVal uuid.UUID
	if partID != nil {
		partIDVal = *partID
	}
	var warehouseIDVal uuid.UUID
	if warehouseID != nil {
		warehouseIDVal = *warehouseID
	}
	var locationCodeVal string
	if locationCode != nil {
		locationCodeVal = *locationCode
	}

	rows, err := r.queries.ListStockLevels(ctx, sqlc.ListStockLevelsParams{
		Column1: tenantID,
		Column2: partIDVal,
		Column3: warehouseIDVal,
		Column4: locationCodeVal,
		Column5: filter.LowStockOnly,
		Column6: filter.OverstockOnly,
		Column7: filter.ZeroStockOnly,
		Column8: int32(limit),
		Column9: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountStockLevels(ctx, sqlc.CountStockLevelsParams{
		Column1: tenantID,
		Column2: partIDVal,
		Column3: warehouseIDVal,
		Column4: locationCodeVal,
		Column5: filter.LowStockOnly,
		Column6: filter.OverstockOnly,
		Column7: filter.ZeroStockOnly,
	})
	if err != nil {
		return nil, err
	}

	levelPtrs := make([]*domain.StockLevel, len(rows))
	for i, row := range rows {
		levelPtrs[i], _ = r.rowToStockLevelWithDetails(row)
	}
	levels := make([]domain.StockLevel, len(levelPtrs))
	for i, p := range levelPtrs {
		levels[i] = *p
	}

	hasMore := len(levels) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.StockLevel]{
		Data:       levels,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *StockLevelRepository) GetLowStock(ctx context.Context, tenantID string, pag shared.PageRequest) (*shared.PageResponse[domain.StockLevel], error) {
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

	rows, err := r.queries.GetLowStockLevels(ctx, sqlc.GetLowStockLevelsParams{
		Column1: tenantID,
		Column2: int32(limit),
		Column3: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountLowStockLevels(ctx, tenantID)
	if err != nil {
		return nil, err
	}

	levelPtrs := make([]*domain.StockLevel, len(rows))
	for i, row := range rows {
		levelPtrs[i], _ = r.rowToStockLevelFromLowStock(row)
	}
	levels := make([]domain.StockLevel, len(levelPtrs))
	for i, p := range levelPtrs {
		levels[i] = *p
	}

	hasMore := len(levels) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.StockLevel]{
		Data:       levels,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *StockLevelRepository) GetStockValuation(ctx context.Context, tenantID string, warehouseID *domain.WarehouseID) (decimal.Decimal, error) {
	var whID uuid.UUID
	if warehouseID != nil {
		whID = warehouseID.UUID()
	}
	result, err := r.queries.GetStockValuation(ctx, sqlc.GetStockValuationParams{
		Column1: tenantID,
		Column2: whID,
	})
	if err != nil {
		return decimal.Zero, err
	}
	return NumericToDecimal(result.(pgtype.Numeric)), nil
}

func (r *StockLevelRepository) GetStockSummary(ctx context.Context, tenantID string) (interfaces.StockSummary, error) {
	row, err := r.queries.GetStockSummary(ctx, tenantID)
	if err != nil {
		return interfaces.StockSummary{}, err
	}
	totalValue, ok := row.TotalValue.(pgtype.Numeric)
	if !ok {
		totalValue = pgtype.Numeric{Valid: false}
	}
	return interfaces.StockSummary{
		TotalParts:      row.TotalParts,
		TotalValue:      NumericToDecimal(totalValue),
		LowStockCount:   row.LowStockCount,
		OverstockCount:  row.OverstockCount,
		ZeroStockCount:  row.ZeroStockCount,
		TotalWarehouses: int(row.TotalWarehouses),
	}, nil
}

func (r *StockLevelRepository) rowToStockLevel(row sqlc.InventoryStockLevel) (*domain.StockLevel, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockLevel{
		ID:               PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true}),
		TenantID:         row.TenantID,
		PartID:           domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:      domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		LocationCode:     locCode,
		QuantityOnHand:   MustNewQuantity(NumericToDecimal(row.QuantityOnHand)),
		QuantityReserved: MustNewQuantity(NumericToDecimal(row.QuantityReserved)),
		MinLevel:         MustNewQuantity(NumericToDecimal(row.MinLevel)),
		MaxLevel:         MustNewQuantity(NumericToDecimal(row.MaxLevel)),
		LastCountedAt:    PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.LastCountedAt.Time, Valid: row.LastCountedAt.Valid}),
		LastMovementAt:   PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.LastMovementAt.Time, Valid: row.LastMovementAt.Valid}),
		CreatedAt:        row.CreatedAt,
		UpdatedAt:        row.UpdatedAt,
	}, nil
}

func (r *StockLevelRepository) rowToStockLevelWithDetails(row sqlc.ListStockLevelsRow) (*domain.StockLevel, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	qtyOnHand := MustNewQuantity(NumericToDecimal(row.QuantityOnHand))
	qtyReserved := MustNewQuantity(NumericToDecimal(row.QuantityReserved))
	minLevel := MustNewQuantity(NumericToDecimal(row.MinLevel))
	maxLevel := MustNewQuantity(NumericToDecimal(row.MaxLevel))
	return &domain.StockLevel{
		ID:               PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true}),
		TenantID:         row.TenantID,
		PartID:           domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:      domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		LocationCode:     locCode,
		QuantityOnHand:   qtyOnHand,
		QuantityReserved: qtyReserved,
		MinLevel:         minLevel,
		MaxLevel:         maxLevel,
		LastCountedAt:    PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.LastCountedAt.Time, Valid: row.LastCountedAt.Valid}),
		LastMovementAt:   PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.LastMovementAt.Time, Valid: row.LastMovementAt.Valid}),
		CreatedAt:        row.CreatedAt,
		UpdatedAt:        row.UpdatedAt,
	}, nil
}

func (r *StockLevelRepository) rowToStockLevelFromLowStock(row sqlc.GetLowStockLevelsRow) (*domain.StockLevel, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	qtyOnHand := MustNewQuantity(NumericToDecimal(row.QuantityOnHand))
	qtyReserved := MustNewQuantity(NumericToDecimal(row.QuantityReserved))
	minLevel := MustNewQuantity(NumericToDecimal(row.MinLevel))
	maxLevel := MustNewQuantity(NumericToDecimal(row.MaxLevel))
	return &domain.StockLevel{
		ID:               PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true}),
		TenantID:         row.TenantID,
		PartID:           domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:      domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		LocationCode:     locCode,
		QuantityOnHand:   qtyOnHand,
		QuantityReserved: qtyReserved,
		MinLevel:         minLevel,
		MaxLevel:         maxLevel,
		LastCountedAt:    PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.LastCountedAt.Time, Valid: row.LastCountedAt.Valid}),
		LastMovementAt:   PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.LastMovementAt.Time, Valid: row.LastMovementAt.Valid}),
		CreatedAt:        row.CreatedAt,
		UpdatedAt:        row.UpdatedAt,
	}, nil
}
