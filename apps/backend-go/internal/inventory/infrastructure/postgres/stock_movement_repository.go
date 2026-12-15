package postgres

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/infrastructure/sqlc"
)

type StockMovementRepository struct {
	queries *sqlc.Queries
}

func NewStockMovementRepository(queries *sqlc.Queries) *StockMovementRepository {
	return &StockMovementRepository{queries: queries}
}

func (r *StockMovementRepository) Create(ctx context.Context, movement *domain.StockMovement) error {
	_, err := r.queries.CreateStockMovement(ctx, sqlc.CreateStockMovementParams{
		ID:               movement.ID.UUID(),
		TenantID:         movement.TenantID,
		PartID:           movement.PartID.UUID(),
		WarehouseID:      movement.WarehouseID.UUID(),
		FromWarehouseID:  NullUUID(WarehouseIDToUUIDPtr(movement.FromWarehouseID)),
		ToWarehouseID:    NullUUID(WarehouseIDToUUIDPtr(movement.ToWarehouseID)),
		LocationCode:     movement.LocationCode.String(),
		MovementType:     string(movement.MovementType),
		Quantity:         DecimalToNumeric(movement.Quantity.Value()),
		UnitCost:         DecimalToNumeric(movement.UnitCost.Value()),
		ReferenceType:    NullString(&movement.ReferenceType),
		ReferenceID:      NullUUID(movement.ReferenceID),
		ReferenceNumber:  NullString(&movement.ReferenceNumber),
		BatchNumber:      NullString(movement.BatchNumber),
		SerialNumber:     NullString(movement.SerialNumber),
		ExpiryDate:       NullTimeToPgTimestamptz(movement.ExpiryDate),
		Notes:            NullStringToPgText(&movement.Notes),
		PerformedBy:      movement.PerformedBy,
		ApprovedBy:       NullStringToPgText(movement.ApprovedBy),
		ApprovedAt:       NullTimeToPgTimestamptz(movement.ApprovedAt),
		CreatedAt:        movement.CreatedAt,
	})
	return err
}

func (r *StockMovementRepository) GetByID(ctx context.Context, id domain.StockMovementID) (*domain.StockMovement, error) {
	row, err := r.queries.GetStockMovementByID(ctx, sqlc.GetStockMovementByIDParams{
		Column1: id.UUID(),
		Column2: "",
	})
	if err != nil {
		return nil, err
	}
	return r.rowToMovement(row)
}

func (r *StockMovementRepository) List(ctx context.Context, tenantID string, filter interfaces.StockMovementFilter, pag shared.PageRequest) (*shared.PageResponse[domain.StockMovement], error) {
	var partID, warehouseID *uuid.UUID
	var movementType *string
	if filter.PartID != nil {
		id := filter.PartID.UUID()
		partID = &id
	}
	if filter.WarehouseID != nil {
		id := filter.WarehouseID.UUID()
		warehouseID = &id
	}
	if filter.MovementType != nil {
		mt := string(*filter.MovementType)
		movementType = &mt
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
	var movementTypeVal string
	if movementType != nil {
		movementTypeVal = *movementType
	}

	var fromDate, toDate time.Time
	if filter.FromDate != nil {
		fromDate = *filter.FromDate
	}
	if filter.ToDate != nil {
		toDate = *filter.ToDate
	}

	rows, err := r.queries.ListStockMovements(ctx, sqlc.ListStockMovementsParams{
		Column1: tenantID,
		Column2: partIDVal,
		Column3: warehouseIDVal,
		Column4: movementTypeVal,
		Column5: fromDate,
		Column6: toDate,
		Column7: filter.ReferenceType,
		Column8: filter.PerformedBy,
		Column9: int32(limit),
		Column10: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountStockMovements(ctx, sqlc.CountStockMovementsParams{
		Column1: tenantID,
		Column2: partIDVal,
		Column3: warehouseIDVal,
		Column4: movementTypeVal,
		Column5: fromDate,
		Column6: toDate,
		Column7: filter.ReferenceType,
		Column8: filter.PerformedBy,
	})
	if err != nil {
		return nil, err
	}

	movPtrs := make([]*domain.StockMovement, len(rows))
	for i, row := range rows {
		movPtrs[i], _ = r.rowToMovementWithDetails(row)
	}
	movements := make([]domain.StockMovement, len(movPtrs))
	for i, m := range movPtrs {
		movements[i] = *m
	}

	hasMore := len(movements) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.StockMovement]{
		Data:       movements,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *StockMovementRepository) GetByReference(ctx context.Context, tenantID string, refType string, refID uuid.UUID) ([]*domain.StockMovement, error) {
	rows, err := r.queries.GetStockMovementsByReference(ctx, sqlc.GetStockMovementsByReferenceParams{
		Column1: tenantID,
		Column2: refType,
		Column3: refID,
	})
	if err != nil {
		return nil, err
	}
	movements := make([]*domain.StockMovement, len(rows))
	for i, row := range rows {
		movements[i], _ = r.rowToMovementFromReference(row)
	}
	return movements, nil
}

func (r *StockMovementRepository) GetByPart(ctx context.Context, tenantID string, partID domain.PartID, pag shared.PageRequest) (*shared.PageResponse[domain.StockMovement], error) {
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

	rows, err := r.queries.GetStockMovementsByPart(ctx, sqlc.GetStockMovementsByPartParams{
		Column1: tenantID,
		Column2: partID.UUID(),
		Column3: int32(limit),
		Column4: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountStockMovementsByPart(ctx, sqlc.CountStockMovementsByPartParams{
		Column1: tenantID,
		Column2: partID.UUID(),
	})
	if err != nil {
		return nil, err
	}

	movPtrs := make([]*domain.StockMovement, len(rows))
	for i, row := range rows {
		movPtrs[i], _ = r.rowToMovementFromPart(row)
	}
	movements := make([]domain.StockMovement, len(movPtrs))
	for i, m := range movPtrs {
		movements[i] = *m
	}

	hasMore := len(movements) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.StockMovement]{
		Data:       movements,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *StockMovementRepository) GetByWarehouse(ctx context.Context, tenantID string, warehouseID domain.WarehouseID, pag shared.PageRequest) (*shared.PageResponse[domain.StockMovement], error) {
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

	rows, err := r.queries.GetStockMovementsByWarehouse(ctx, sqlc.GetStockMovementsByWarehouseParams{
		Column1: tenantID,
		Column2: warehouseID.UUID(),
		Column3: int32(limit),
		Column4: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountStockMovementsByWarehouse(ctx, sqlc.CountStockMovementsByWarehouseParams{
		Column1: tenantID,
		Column2: warehouseID.UUID(),
	})
	if err != nil {
		return nil, err
	}

	movPtrs := make([]*domain.StockMovement, len(rows))
	for i, row := range rows {
		movPtrs[i], _ = r.rowToMovementFromWarehouse(row)
	}
	movements := make([]domain.StockMovement, len(movPtrs))
	for i, m := range movPtrs {
		movements[i] = *m
	}

	hasMore := len(movements) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.StockMovement]{
		Data:       movements,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *StockMovementRepository) GetMovementsInPeriod(ctx context.Context, tenantID string, from, to time.Time) ([]*domain.StockMovement, error) {
	rows, err := r.queries.GetStockMovementsInPeriod(ctx, sqlc.GetStockMovementsInPeriodParams{
		Column1: tenantID,
		Column2: from,
		Column3: to,
	})
	if err != nil {
		return nil, err
	}
	movements := make([]*domain.StockMovement, len(rows))
	for i, row := range rows {
		movements[i], _ = r.rowToMovementFromPeriod(row)
	}
	return movements, nil
}

func (r *StockMovementRepository) rowToMovement(row sqlc.InventoryStockMovement) (*domain.StockMovement, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockMovement{
		ID:              domain.StockMovementID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:        row.TenantID,
		PartID:          domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:     domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		FromWarehouseID: PgUUIDToNullWarehouseID(row.FromWarehouseID),
		ToWarehouseID:   PgUUIDToNullWarehouseID(row.ToWarehouseID),
		LocationCode:    locCode,
		MovementType:    domain.MovementType(row.MovementType),
		Quantity:        MustNewQuantity(NumericToDecimal(row.Quantity)),
		UnitCost:        MustNewUnitCost(NumericToDecimal(row.UnitCost)),
		ReferenceType:   row.ReferenceType.String,
		ReferenceID:     PgUUIDToNullUUID(row.ReferenceID),
		ReferenceNumber: row.ReferenceNumber.String,
		BatchNumber:     PgTextToNullString(row.BatchNumber),
		SerialNumber:    PgTextToNullString(row.SerialNumber),
		ExpiryDate:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpiryDate.Time, Valid: row.ExpiryDate.Valid}),
		Notes:           row.Notes.String,
		PerformedBy:     row.PerformedBy,
		ApprovedBy:      PgTextToNullString(row.ApprovedBy),
		ApprovedAt:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:       row.CreatedAt,
	}, nil
}

func (r *StockMovementRepository) rowToMovementWithDetails(row sqlc.ListStockMovementsRow) (*domain.StockMovement, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockMovement{
		ID:              domain.StockMovementID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:        row.TenantID,
		PartID:          domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:     domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		FromWarehouseID: PgUUIDToNullWarehouseID(row.FromWarehouseID),
		ToWarehouseID:   PgUUIDToNullWarehouseID(row.ToWarehouseID),
		LocationCode:    locCode,
		MovementType:    domain.MovementType(row.MovementType),
		Quantity:        MustNewQuantity(NumericToDecimal(row.Quantity)),
		UnitCost:        MustNewUnitCost(NumericToDecimal(row.UnitCost)),
		ReferenceType:   row.ReferenceType.String,
		ReferenceID:     PgUUIDToNullUUID(row.ReferenceID),
		ReferenceNumber: row.ReferenceNumber.String,
		BatchNumber:     PgTextToNullString(row.BatchNumber),
		SerialNumber:    PgTextToNullString(row.SerialNumber),
		ExpiryDate:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpiryDate.Time, Valid: row.ExpiryDate.Valid}),
		Notes:           row.Notes.String,
		PerformedBy:     row.PerformedBy,
		ApprovedBy:      PgTextToNullString(row.ApprovedBy),
		ApprovedAt:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:       row.CreatedAt,
	}, nil
}

func (r *StockMovementRepository) rowToMovementFromReference(row sqlc.GetStockMovementsByReferenceRow) (*domain.StockMovement, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockMovement{
		ID:              domain.StockMovementID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:        row.TenantID,
		PartID:          domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:     domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		FromWarehouseID: PgUUIDToNullWarehouseID(row.FromWarehouseID),
		ToWarehouseID:   PgUUIDToNullWarehouseID(row.ToWarehouseID),
		LocationCode:    locCode,
		MovementType:    domain.MovementType(row.MovementType),
		Quantity:        MustNewQuantity(NumericToDecimal(row.Quantity)),
		UnitCost:        MustNewUnitCost(NumericToDecimal(row.UnitCost)),
		ReferenceType:   row.ReferenceType.String,
		ReferenceID:     PgUUIDToNullUUID(row.ReferenceID),
		ReferenceNumber: row.ReferenceNumber.String,
		BatchNumber:     PgTextToNullString(row.BatchNumber),
		SerialNumber:    PgTextToNullString(row.SerialNumber),
		ExpiryDate:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpiryDate.Time, Valid: row.ExpiryDate.Valid}),
		Notes:           row.Notes.String,
		PerformedBy:     row.PerformedBy,
		ApprovedBy:      PgTextToNullString(row.ApprovedBy),
		ApprovedAt:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:       row.CreatedAt,
	}, nil
}

func (r *StockMovementRepository) rowToMovementFromPart(row sqlc.GetStockMovementsByPartRow) (*domain.StockMovement, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockMovement{
		ID:              domain.StockMovementID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:        row.TenantID,
		PartID:          domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:     domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		FromWarehouseID: PgUUIDToNullWarehouseID(row.FromWarehouseID),
		ToWarehouseID:   PgUUIDToNullWarehouseID(row.ToWarehouseID),
		LocationCode:    locCode,
		MovementType:    domain.MovementType(row.MovementType),
		Quantity:        MustNewQuantity(NumericToDecimal(row.Quantity)),
		UnitCost:        MustNewUnitCost(NumericToDecimal(row.UnitCost)),
		ReferenceType:   row.ReferenceType.String,
		ReferenceID:     PgUUIDToNullUUID(row.ReferenceID),
		ReferenceNumber: row.ReferenceNumber.String,
		BatchNumber:     PgTextToNullString(row.BatchNumber),
		SerialNumber:    PgTextToNullString(row.SerialNumber),
		ExpiryDate:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpiryDate.Time, Valid: row.ExpiryDate.Valid}),
		Notes:           row.Notes.String,
		PerformedBy:     row.PerformedBy,
		ApprovedBy:      PgTextToNullString(row.ApprovedBy),
		ApprovedAt:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:       row.CreatedAt,
	}, nil
}

func (r *StockMovementRepository) rowToMovementFromWarehouse(row sqlc.GetStockMovementsByWarehouseRow) (*domain.StockMovement, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockMovement{
		ID:              domain.StockMovementID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:        row.TenantID,
		PartID:          domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:     domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		FromWarehouseID: PgUUIDToNullWarehouseID(row.FromWarehouseID),
		ToWarehouseID:   PgUUIDToNullWarehouseID(row.ToWarehouseID),
		LocationCode:    locCode,
		MovementType:    domain.MovementType(row.MovementType),
		Quantity:        MustNewQuantity(NumericToDecimal(row.Quantity)),
		UnitCost:        MustNewUnitCost(NumericToDecimal(row.UnitCost)),
		ReferenceType:   row.ReferenceType.String,
		ReferenceID:     PgUUIDToNullUUID(row.ReferenceID),
		ReferenceNumber: row.ReferenceNumber.String,
		BatchNumber:     PgTextToNullString(row.BatchNumber),
		SerialNumber:    PgTextToNullString(row.SerialNumber),
		ExpiryDate:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpiryDate.Time, Valid: row.ExpiryDate.Valid}),
		Notes:           row.Notes.String,
		PerformedBy:     row.PerformedBy,
		ApprovedBy:      PgTextToNullString(row.ApprovedBy),
		ApprovedAt:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:       row.CreatedAt,
	}, nil
}

func (r *StockMovementRepository) rowToMovementFromPeriod(row sqlc.GetStockMovementsInPeriodRow) (*domain.StockMovement, error) {
	locCode, _ := domain.NewLocationCode(row.LocationCode)
	return &domain.StockMovement{
		ID:              domain.StockMovementID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:        row.TenantID,
		PartID:          domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.PartID, Valid: true})),
		WarehouseID:     domain.WarehouseID(PgUUIDToUUID(pgtype.UUID{Bytes: row.WarehouseID, Valid: true})),
		FromWarehouseID: PgUUIDToNullWarehouseID(row.FromWarehouseID),
		ToWarehouseID:   PgUUIDToNullWarehouseID(row.ToWarehouseID),
		LocationCode:    locCode,
		MovementType:    domain.MovementType(row.MovementType),
		Quantity:        MustNewQuantity(NumericToDecimal(row.Quantity)),
		UnitCost:        MustNewUnitCost(NumericToDecimal(row.UnitCost)),
		ReferenceType:   row.ReferenceType.String,
		ReferenceID:     PgUUIDToNullUUID(row.ReferenceID),
		ReferenceNumber: row.ReferenceNumber.String,
		BatchNumber:     PgTextToNullString(row.BatchNumber),
		SerialNumber:    PgTextToNullString(row.SerialNumber),
		ExpiryDate:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpiryDate.Time, Valid: row.ExpiryDate.Valid}),
		Notes:           row.Notes.String,
		PerformedBy:     row.PerformedBy,
		ApprovedBy:      PgTextToNullString(row.ApprovedBy),
		ApprovedAt:      PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:       row.CreatedAt,
	}, nil
}