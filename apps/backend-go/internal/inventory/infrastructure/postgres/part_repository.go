package postgres

import (
	"context"
	"database/sql"
	"encoding/json"

	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
)

type PartRepository struct {
	db      *sqlc.Queries
	conn    *sql.DB
	queries *sqlc.Queries
}

func NewPartRepository(db *sqlc.Queries, conn *sql.DB) *PartRepository {
	return &PartRepository{
		db:      db,
		conn:    conn,
		queries: db,
	}
}

func (r *PartRepository) Create(ctx context.Context, part *domain.Part) error {
	crossRefs, _ := json.Marshal(part.CrossReferences)
	compatVehicles, _ := json.Marshal(part.CompatibleVehicles)
	attachments, _ := json.Marshal(part.Attachments)
	metadata, _ := json.Marshal(part.Metadata)

	_, err := r.queries.CreatePart(ctx, sqlc.CreatePartParams{
		ID:                 part.ID.UUID(),
		TenantID:           part.TenantID,
		PartNumber:         part.PartNumber.String(),
		Name:               part.Name,
		Description:        NullStringToPgText(&part.Description),
		Category:           string(part.Category),
		Status:             string(part.Status),
		UnitOfMeasure:      part.UnitOfMeasure,
		UnitCost:           DecimalToNumeric(part.UnitCost.Value()),
		StandardCost:       DecimalToNumeric(part.StandardCost.Value()),
		ListPrice:          DecimalToNumeric(part.ListPrice.Value()),
		Weight:             NullNumeric(part.Weight),
		Length:             NullNumeric(part.Dimensions.Length),
		Width:              NullNumeric(part.Dimensions.Width),
		Height:             NullNumeric(part.Dimensions.Height),
		DimensionUnit:      pgtype.Text{String: part.Dimensions.Unit, Valid: true},
		MinOrderQty:        DecimalToNumeric(part.MinOrderQty.Value()),
		MaxOrderQty:        DecimalToNumeric(part.MaxOrderQty.Value()),
		ReorderPoint:       DecimalToNumeric(part.ReorderPoint.Value()),
		ReorderQty:         DecimalToNumeric(part.ReorderQty.Value()),
		LeadTimeDays:       int32(part.LeadTimeDays),
		ShelfLifeDays:      pgtype.Int4{Int32: int32(*part.ShelfLifeDays), Valid: part.ShelfLifeDays != nil},
		HazmatClass:        NullStringToPgText(part.HazmatClass),
		CrossReferences:    crossRefs,
		CompatibleVehicles: compatVehicles,
		Attachments:        attachments,
		Metadata:           metadata,
		CreatedAt:          part.CreatedAt,
		UpdatedAt:          part.UpdatedAt,
		CreatedBy:          part.CreatedBy,
		UpdatedBy:          part.UpdatedBy,
	})
	return err
}

func (r *PartRepository) GetByID(ctx context.Context, id domain.PartID) (*domain.Part, error) {
	row, err := r.queries.GetPartByID(ctx, sqlc.GetPartByIDParams{
		ID:       id.UUID(),
		TenantID: "",
	})
	if err != nil {
		return nil, err
	}
	return r.rowToPart(row)
}

func (r *PartRepository) GetByPartNumber(ctx context.Context, tenantID string, partNumber domain.PartNumber) (*domain.Part, error) {
	row, err := r.queries.GetPartByNumber(ctx, sqlc.GetPartByNumberParams{
		TenantID:   tenantID,
		PartNumber: partNumber.String(),
	})
	if err != nil {
		return nil, err
	}
	return r.rowToPart(row)
}

func (r *PartRepository) Update(ctx context.Context, part *domain.Part) error {
	crossRefs, _ := json.Marshal(part.CrossReferences)
	compatVehicles, _ := json.Marshal(part.CompatibleVehicles)
	attachments, _ := json.Marshal(part.Attachments)
	metadata, _ := json.Marshal(part.Metadata)

	_, err := r.queries.UpdatePart(ctx, sqlc.UpdatePartParams{
		ID:                 part.ID.UUID(),
		TenantID:           part.TenantID,
		Name:               part.Name,
		Description:        NullStringToPgText(&part.Description),
		Category:           string(part.Category),
		Status:             string(part.Status),
		UnitOfMeasure:      part.UnitOfMeasure,
		UnitCost:           DecimalToNumeric(part.UnitCost.Value()),
		StandardCost:       DecimalToNumeric(part.StandardCost.Value()),
		ListPrice:          DecimalToNumeric(part.ListPrice.Value()),
		Weight:             NullNumeric(part.Weight),
		Length:             NullNumeric(part.Dimensions.Length),
		Width:              NullNumeric(part.Dimensions.Width),
		Height:             NullNumeric(part.Dimensions.Height),
		DimensionUnit:      pgtype.Text{String: part.Dimensions.Unit, Valid: true},
		MinOrderQty:        DecimalToNumeric(part.MinOrderQty.Value()),
		MaxOrderQty:        DecimalToNumeric(part.MaxOrderQty.Value()),
		ReorderPoint:       DecimalToNumeric(part.ReorderPoint.Value()),
		ReorderQty:         DecimalToNumeric(part.ReorderQty.Value()),
		LeadTimeDays:       int32(part.LeadTimeDays),
		ShelfLifeDays:      pgtype.Int4{Int32: int32(*part.ShelfLifeDays), Valid: part.ShelfLifeDays != nil},
		HazmatClass:        NullStringToPgText(part.HazmatClass),
		CrossReferences:    crossRefs,
		CompatibleVehicles: compatVehicles,
		Attachments:        attachments,
		Metadata:           metadata,
		UpdatedAt:          part.UpdatedAt,
		UpdatedBy:          part.UpdatedBy,
	})
	return err
}

func (r *PartRepository) Delete(ctx context.Context, id domain.PartID) error {
	return r.queries.DeletePart(ctx, sqlc.DeletePartParams{
		Column1: id.UUID(),
		Column2: "",
	})
}

func (r *PartRepository) List(ctx context.Context, tenantID string, filter interfaces.PartFilter, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error) {
	var category, status *string
	if filter.Category != nil {
		c := string(*filter.Category)
		category = &c
	}
	if filter.Status != nil {
		s := string(*filter.Status)
		status = &s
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

	rows, err := r.queries.ListParts(ctx, sqlc.ListPartsParams{
		Column1: tenantID,
		Column2: stringFromNullStringPtr(category),
		Column3: stringFromNullStringPtr(status),
		Column4: stringFromNullString(filter.Search),
		Column5: filter.LowStockOnly,
		Column6: filter.ActiveOnly,
		Column7: int32(limit),
		Column8: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountParts(ctx, sqlc.CountPartsParams{
		Column1: tenantID,
		Column2: stringFromNullStringPtr(category),
		Column3: stringFromNullStringPtr(status),
		Column4: stringFromNullString(filter.Search),
		Column5: filter.LowStockOnly,
		Column6: filter.ActiveOnly,
	})
	if err != nil {
		return nil, err
	}

	partPtrs := make([]*domain.Part, len(rows))
	for i, row := range rows {
		partPtrs[i], _ = r.rowToPart(row)
	}
	parts := make([]domain.Part, len(partPtrs))
	for i, p := range partPtrs {
		parts[i] = *p
	}

	hasMore := len(parts) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Part]{
		Data:       parts,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PartRepository) Search(ctx context.Context, tenantID string, query string, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error) {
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

	rows, err := r.queries.SearchParts(ctx, sqlc.SearchPartsParams{
		Column1: tenantID,
		Column2: query,
		Column3: true,
		Column4: int32(limit),
		Column5: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountSearchParts(ctx, sqlc.CountSearchPartsParams{
		Column1: tenantID,
		Column2: query,
		Column3: true,
	})
	if err != nil {
		return nil, err
	}

	partPtrs := make([]*domain.Part, len(rows))
	for i, row := range rows {
		partPtrs[i], _ = r.rowToPart(row)
	}
	parts := make([]domain.Part, len(partPtrs))
	for i, p := range partPtrs {
		parts[i] = *p
	}

	hasMore := len(parts) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Part]{
		Data:       parts,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PartRepository) CountByStatus(ctx context.Context, tenantID string) (map[domain.PartStatus]int64, error) {
	rows, err := r.queries.CountPartsByStatus(ctx, tenantID)
	if err != nil {
		return nil, err
	}
	result := make(map[domain.PartStatus]int64)
	for _, row := range rows {
		result[domain.PartStatus(row.Status)] = row.Count
	}
	return result, nil
}

func (r *PartRepository) ExistsByPartNumber(ctx context.Context, tenantID string, partNumber domain.PartNumber) (bool, error) {
	return r.queries.ExistsPartByNumber(ctx, sqlc.ExistsPartByNumberParams{
		Column1: tenantID,
		Column2: partNumber.String(),
	})
}

func (r *PartRepository) GetLowStockParts(ctx context.Context, tenantID string, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error) {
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

	rows, err := r.queries.GetLowStockParts(ctx, sqlc.GetLowStockPartsParams{
		Column1: tenantID,
		Column2: int32(limit),
		Column3: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountLowStockParts(ctx, tenantID)
	if err != nil {
		return nil, err
	}

	partPtrs := make([]*domain.Part, len(rows))
	for i, row := range rows {
		partPtrs[i], _ = r.rowToPart(row)
	}
	parts := make([]domain.Part, len(partPtrs))
	for i, p := range partPtrs {
		parts[i] = *p
	}

	hasMore := len(parts) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Part]{
		Data:       parts,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PartRepository) GetPartsByCategory(ctx context.Context, tenantID string, category domain.PartCategory, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error) {
	cat := string(category)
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

	rows, err := r.queries.GetPartsByCategory(ctx, sqlc.GetPartsByCategoryParams{
		Column1: tenantID,
		Column2: cat,
		Column3: true,
		Column4: int32(limit),
		Column5: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountPartsByCategory(ctx, sqlc.CountPartsByCategoryParams{
		Column1: tenantID,
		Column2: cat,
		Column3: true,
	})
	if err != nil {
		return nil, err
	}

	partPtrs := make([]*domain.Part, len(rows))
	for i, row := range rows {
		partPtrs[i], _ = r.rowToPart(row)
	}
	parts := make([]domain.Part, len(partPtrs))
	for i, p := range partPtrs {
		parts[i] = *p
	}

	hasMore := len(parts) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.Part]{
		Data:       parts,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PartRepository) rowToPart(row sqlc.InventoryPart) (*domain.Part, error) {
	var crossRefs []domain.CrossReference
	var compatVehicles []domain.VehicleCompatibility
	var attachments []domain.Attachment
	var metadata map[string]string

	if len(row.CrossReferences) > 0 {
		_ = json.Unmarshal(row.CrossReferences, &crossRefs)
	}
	if len(row.CompatibleVehicles) > 0 {
		_ = json.Unmarshal(row.CompatibleVehicles, &compatVehicles)
	}
	if len(row.Attachments) > 0 {
		_ = json.Unmarshal(row.Attachments, &attachments)
	}
	if len(row.Metadata) > 0 {
		_ = json.Unmarshal(row.Metadata, &metadata)
	}

	partNumber, _ := domain.NewPartNumber(row.PartNumber)
	unitCost, _ := domain.NewUnitCost(NumericToDecimal(row.UnitCost))
	standardCost, _ := domain.NewUnitCost(NumericToDecimal(row.StandardCost))
	listPrice, _ := domain.NewUnitCost(NumericToDecimal(row.ListPrice))
	minOrderQty, _ := domain.NewQuantity(NumericToDecimal(row.MinOrderQty))
	maxOrderQty, _ := domain.NewQuantity(NumericToDecimal(row.MaxOrderQty))
	reorderPoint, _ := domain.NewQuantity(NumericToDecimal(row.ReorderPoint))
	reorderQty, _ := domain.NewQuantity(NumericToDecimal(row.ReorderQty))

	dimensions := &domain.Dimensions{
		Length: NumericToDecimal(row.Length),
		Width:  NumericToDecimal(row.Width),
		Height: NumericToDecimal(row.Height),
		Unit:   row.DimensionUnit.String,
	}

	return &domain.Part{
		ID:                 domain.PartID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:           row.TenantID,
		PartNumber:         partNumber,
		Name:               row.Name,
		Description:        row.Description.String,
		Category:           domain.PartCategory(row.Category),
		Status:             domain.PartStatus(row.Status),
		UnitOfMeasure:      row.UnitOfMeasure,
		UnitCost:           unitCost,
		StandardCost:       standardCost,
		ListPrice:          listPrice,
		Weight:             NumericToDecimal(row.Weight),
		Dimensions:         dimensions,
		MinOrderQty:        minOrderQty,
		MaxOrderQty:        maxOrderQty,
		ReorderPoint:       reorderPoint,
		ReorderQty:         reorderQty,
		LeadTimeDays:       int(row.LeadTimeDays),
		ShelfLifeDays:      PgInt4ToNullInt(pgtype.Int4{Int32: row.ShelfLifeDays.Int32, Valid: row.ShelfLifeDays.Valid}),
		HazmatClass:        PgTextToNullString(pgtype.Text{String: row.HazmatClass.String, Valid: row.HazmatClass.Valid}),
		CrossReferences:    crossRefs,
		CompatibleVehicles: compatVehicles,
		Attachments:        attachments,
		Metadata:           metadata,
		CreatedAt:          row.CreatedAt,
		UpdatedAt:          row.UpdatedAt,
		CreatedBy:          row.CreatedBy,
		UpdatedBy:          row.UpdatedBy,
	}, nil
}
