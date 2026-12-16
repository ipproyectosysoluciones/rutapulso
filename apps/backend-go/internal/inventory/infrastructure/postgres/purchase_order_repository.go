package postgres

import (
	"context"
	"encoding/json"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/infrastructure/sqlc"
)

type DBTX interface {
	Exec(context.Context, string, ...interface{}) (pgconn.CommandTag, error)
	Query(context.Context, string, ...interface{}) (pgx.Rows, error)
	QueryRow(context.Context, string, ...interface{}) pgx.Row
	Begin(context.Context) (pgx.Tx, error)
}

type PurchaseOrderRepository struct {
	db      DBTX
	queries *sqlc.Queries
}

func NewPurchaseOrderRepository(db DBTX) *PurchaseOrderRepository {
	return &PurchaseOrderRepository{
		db:      db,
		queries: sqlc.New(db),
	}
}

func (r *PurchaseOrderRepository) Create(ctx context.Context, po *domain.PurchaseOrder) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	qtx := sqlc.New(tx)

	_, err = qtx.CreatePurchaseOrder(ctx, sqlc.CreatePurchaseOrderParams{
		ID:            po.ID.UUID(),
		TenantID:      po.TenantID,
		SupplierID:    po.SupplierID.UUID(),
		SupplierName:  po.SupplierName,
		Status:        string(po.Status),
		OrderNumber:   po.OrderNumber,
		OrderDate:     po.OrderDate,
		ExpectedDate:  NullTimeToPgTimestamptz(po.ExpectedDate),
		Currency:      po.Currency,
		ExchangeRate:  DecimalToNumeric(po.ExchangeRate),
		SubTotal:      DecimalToNumeric(po.SubTotal),
		TaxTotal:      DecimalToNumeric(po.TaxTotal),
		DiscountTotal: DecimalToNumeric(po.DiscountTotal),
		GrandTotal:    DecimalToNumeric(po.GrandTotal),
		Terms:         pgtype.Text{String: po.Terms, Valid: po.Terms != ""},
		Notes:         pgtype.Text{String: po.Notes, Valid: po.Notes != ""},
		RequestedBy:   po.RequestedBy,
		ApprovedBy:    pgtype.Text{String: *po.ApprovedBy, Valid: po.ApprovedBy != nil},
		ApprovedAt:    NullTimeToPgTimestamptz(po.ApprovedAt),
		CreatedAt:     po.CreatedAt,
		UpdatedAt:     po.UpdatedAt,
		CreatedBy:     po.CreatedBy,
		UpdatedBy:     po.UpdatedBy,
	})
	if err != nil {
		return err
	}

	for _, line := range po.Lines {
		_, err = qtx.CreatePurchaseOrderLine(ctx, sqlc.CreatePurchaseOrderLineParams{
			ID:                   line.ID,
			PurchaseOrderID:      po.ID.UUID(),
			PartID:               line.PartID.UUID(),
			SupplierPartNumber:   pgtype.Text{String: line.SupplierPartNumber.String(), Valid: line.SupplierPartNumber.String() != ""},
			Description:          pgtype.Text{String: line.Description, Valid: line.Description != ""},
			QuantityOrdered:      DecimalToNumeric(line.QuantityOrdered.Value()),
			QuantityReceived:     DecimalToNumeric(line.QuantityReceived.Value()),
			QuantityInvoiced:     DecimalToNumeric(line.QuantityInvoiced.Value()),
			UnitCost:             DecimalToNumeric(line.UnitCost.Value()),
			TotalCost:            DecimalToNumeric(line.TotalCost),
			TaxRate:              DecimalToNumeric(line.TaxRate),
			TaxAmount:            DecimalToNumeric(line.TaxAmount),
			ExpectedDate:         NullTimeToPgTimestamptz(line.ExpectedDate),
			ReceivedDate:         NullTimeToPgTimestamptz(line.ReceivedDate),
			WarehouseID:          line.WarehouseID.UUID(),
			LocationCode:         line.LocationCode.String(),
			Notes:                pgtype.Text{String: line.Notes, Valid: line.Notes != ""},
		})
		if err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}

func (r *PurchaseOrderRepository) GetByID(ctx context.Context, id domain.PurchaseOrderID) (*domain.PurchaseOrder, error) {
	row, err := r.queries.GetPurchaseOrderWithLines(ctx, sqlc.GetPurchaseOrderWithLinesParams{
		ID:       id.UUID(),
		TenantID: "",
	})
	if err != nil {
		return nil, err
	}
	return r.rowToPurchaseOrderFromWithLines(row)
}

func (r *PurchaseOrderRepository) GetByNumber(ctx context.Context, tenantID string, number string) (*domain.PurchaseOrder, error) {
	row, err := r.queries.GetPurchaseOrderByNumber(ctx, sqlc.GetPurchaseOrderByNumberParams{
		TenantID:    tenantID,
		OrderNumber: number,
	})
	if err != nil {
		return nil, err
	}
	return r.rowToPurchaseOrder(row)
}

func (r *PurchaseOrderRepository) Update(ctx context.Context, po *domain.PurchaseOrder) error {
	_, err := r.queries.UpdatePurchaseOrder(ctx, sqlc.UpdatePurchaseOrderParams{
		ID:            po.ID.UUID(),
		TenantID:      po.TenantID,
		SupplierID:    po.SupplierID.UUID(),
		SupplierName:  po.SupplierName,
		Status:        string(po.Status),
		ExpectedDate:  NullTimeToPgTimestamptz(po.ExpectedDate),
		Currency:      po.Currency,
		ExchangeRate:  DecimalToNumeric(po.ExchangeRate),
		SubTotal:      DecimalToNumeric(po.SubTotal),
		TaxTotal:      DecimalToNumeric(po.TaxTotal),
		DiscountTotal: DecimalToNumeric(po.DiscountTotal),
		GrandTotal:    DecimalToNumeric(po.GrandTotal),
		Terms:         pgtype.Text{String: po.Terms, Valid: po.Terms != ""},
		Notes:         pgtype.Text{String: po.Notes, Valid: po.Notes != ""},
		ApprovedBy:    pgtype.Text{String: *po.ApprovedBy, Valid: po.ApprovedBy != nil},
		ApprovedAt:    NullTimeToPgTimestamptz(po.ApprovedAt),
		UpdatedAt:     po.UpdatedAt,
		UpdatedBy:     po.UpdatedBy,
	})
	return err
}

func (r *PurchaseOrderRepository) List(ctx context.Context, tenantID string, filter interfaces.POFilter, pag shared.PageRequest) (*shared.PageResponse[domain.PurchaseOrder], error) {
	var supplierID *uuid.UUID
	var status *string
	if filter.SupplierID != nil {
		id := filter.SupplierID.UUID()
		supplierID = &id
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

	var supID uuid.UUID
	if supplierID != nil {
		supID = *supplierID
	}
	var statStr string
	if status != nil {
		statStr = *status
	}

	var fromDate, toDate time.Time
	if filter.FromDate != nil {
		fromDate = *filter.FromDate
	}
	if filter.ToDate != nil {
		toDate = *filter.ToDate
	}

	rows, err := r.queries.ListPurchaseOrders(ctx, sqlc.ListPurchaseOrdersParams{
		Column1: tenantID,
		Column2: statStr,
		Column3: supID,
		Column4: fromDate,
		Column5: toDate,
		Column6: filter.OnlyOverdue,
		Column7: int32(limit),
		Column8: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountPurchaseOrders(ctx, sqlc.CountPurchaseOrdersParams{
		Column1: tenantID,
		Column2: statStr,
		Column3: supID,
		Column4: fromDate,
		Column5: toDate,
		Column6: filter.OnlyOverdue,
	})
	if err != nil {
		return nil, err
	}

	poPtrs := make([]*domain.PurchaseOrder, len(rows))
	for i := range rows {
		var row sqlc.ListPurchaseOrdersRow = rows[i]
		poPtrs[i], _ = r.rowToPurchaseOrderSummary(row)
	}
	pos := make([]domain.PurchaseOrder, len(poPtrs))
	for i, p := range poPtrs {
		pos[i] = *p
	}

	hasMore := len(pos) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.PurchaseOrder]{
		Data:       pos,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PurchaseOrderRepository) GetBySupplier(ctx context.Context, tenantID string, supplierID domain.SupplierID, pag shared.PageRequest) (*shared.PageResponse[domain.PurchaseOrder], error) {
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

	rows, err := r.queries.GetPurchaseOrdersBySupplier(ctx, sqlc.GetPurchaseOrdersBySupplierParams{
		Column1: tenantID,
		Column2: supplierID.UUID(),
		Column3: int32(limit),
		Column4: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountPurchaseOrdersBySupplier(ctx, sqlc.CountPurchaseOrdersBySupplierParams{
		Column1: tenantID,
		Column2: supplierID.UUID(),
	})
	if err != nil {
		return nil, err
	}

	poPtrs := make([]*domain.PurchaseOrder, len(rows))
	for i := range rows {
		var row sqlc.InventoryPurchaseOrder = rows[i]
		poPtrs[i], _ = r.rowToPurchaseOrder(row)
	}
	pos := make([]domain.PurchaseOrder, len(poPtrs))
	for i, p := range poPtrs {
		pos[i] = *p
	}

	hasMore := len(pos) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.PurchaseOrder]{
		Data:       pos,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PurchaseOrderRepository) GetPendingReceipt(ctx context.Context, tenantID string, pag shared.PageRequest) (*shared.PageResponse[domain.PurchaseOrder], error) {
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

	rows, err := r.queries.GetPendingReceiptPurchaseOrders(ctx, sqlc.GetPendingReceiptPurchaseOrdersParams{
		Column1: tenantID,
		Column2: int32(limit),
		Column3: int32(offset),
	})
	if err != nil {
		return nil, err
	}

	total, err := r.queries.CountPendingReceiptPurchaseOrders(ctx, tenantID)
	if err != nil {
		return nil, err
	}

	poPtrs := make([]*domain.PurchaseOrder, len(rows))
	for i := range rows {
		var row sqlc.GetPendingReceiptPurchaseOrdersRow = rows[i]
		poPtrs[i], _ = r.rowToPurchaseOrderSummaryFromPendingReceipt(row)
	}
	pos := make([]domain.PurchaseOrder, len(poPtrs))
	for i, p := range poPtrs {
		pos[i] = *p
	}

	hasMore := len(pos) == limit
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.PurchaseOrder]{
		Data:       pos,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

func (r *PurchaseOrderRepository) GetOverdue(ctx context.Context, tenantID string) ([]*domain.PurchaseOrder, error) {
	rows, err := r.queries.GetOverduePurchaseOrders(ctx, tenantID)
	if err != nil {
		return nil, err
	}
	pos := make([]*domain.PurchaseOrder, len(rows))
	for i := range rows {
		var row sqlc.GetOverduePurchaseOrdersRow = rows[i]
		pos[i], _ = r.rowToPurchaseOrderSummaryFromOverdue(row)
	}
	return pos, nil
}

func (r *PurchaseOrderRepository) rowToPurchaseOrderFromWithLines(row sqlc.GetPurchaseOrderWithLinesRow) (*domain.PurchaseOrder, error) {
	var lines []domain.PurchaseOrderLine
	if row.Lines != nil {
		json.Unmarshal(row.Lines, &lines)
	}
	return &domain.PurchaseOrder{
		ID:            domain.PurchaseOrderID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:      row.TenantID,
		SupplierID:    domain.SupplierID(PgUUIDToUUID(pgtype.UUID{Bytes: row.SupplierID, Valid: true})),
		SupplierName:  row.SupplierName,
		Status:        domain.PurchaseOrderStatus(row.Status),
		OrderNumber:   row.OrderNumber,
		OrderDate:     row.OrderDate,
		ExpectedDate:  PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpectedDate.Time, Valid: row.ExpectedDate.Valid}),
		Currency:      row.Currency,
		ExchangeRate:  NumericToDecimal(row.ExchangeRate),
		SubTotal:      NumericToDecimal(row.SubTotal),
		TaxTotal:      NumericToDecimal(row.TaxTotal),
		DiscountTotal: NumericToDecimal(row.DiscountTotal),
		GrandTotal:    NumericToDecimal(row.GrandTotal),
		Terms:         row.Terms.String,
		Notes:         row.Notes.String,
		Lines:         lines,
		RequestedBy:   row.RequestedBy,
		ApprovedBy:    PgTextToNullString(pgtype.Text{String: row.ApprovedBy.String, Valid: row.ApprovedBy.Valid}),
		ApprovedAt:    PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:     row.CreatedAt,
		UpdatedAt:     row.UpdatedAt,
		CreatedBy:     row.CreatedBy,
		UpdatedBy:     row.UpdatedBy,
	}, nil
}

func (r *PurchaseOrderRepository) rowToPurchaseOrder(row sqlc.InventoryPurchaseOrder) (*domain.PurchaseOrder, error) {
	return &domain.PurchaseOrder{
		ID:            domain.PurchaseOrderID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:      row.TenantID,
		SupplierID:    domain.SupplierID(PgUUIDToUUID(pgtype.UUID{Bytes: row.SupplierID, Valid: true})),
		SupplierName:  row.SupplierName,
		Status:        domain.PurchaseOrderStatus(row.Status),
		OrderNumber:   row.OrderNumber,
		OrderDate:     row.OrderDate,
		ExpectedDate:  PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpectedDate.Time, Valid: row.ExpectedDate.Valid}),
		Currency:      row.Currency,
		ExchangeRate:  NumericToDecimal(row.ExchangeRate),
		SubTotal:      NumericToDecimal(row.SubTotal),
		TaxTotal:      NumericToDecimal(row.TaxTotal),
		DiscountTotal: NumericToDecimal(row.DiscountTotal),
		GrandTotal:    NumericToDecimal(row.GrandTotal),
		Terms:         row.Terms.String,
		Notes:         row.Notes.String,
		Lines:         nil,
		RequestedBy:   row.RequestedBy,
		ApprovedBy:    PgTextToNullString(pgtype.Text{String: row.ApprovedBy.String, Valid: row.ApprovedBy.Valid}),
		ApprovedAt:    PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ApprovedAt.Time, Valid: row.ApprovedAt.Valid}),
		CreatedAt:     row.CreatedAt,
		UpdatedAt:     row.UpdatedAt,
		CreatedBy:     row.CreatedBy,
		UpdatedBy:     row.UpdatedBy,
	}, nil
}

func (r *PurchaseOrderRepository) rowToPurchaseOrderSummary(row sqlc.ListPurchaseOrdersRow) (*domain.PurchaseOrder, error) {
	return &domain.PurchaseOrder{
		ID:           domain.PurchaseOrderID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:     row.TenantID,
		SupplierID:   domain.SupplierID(PgUUIDToUUID(pgtype.UUID{Bytes: row.SupplierID, Valid: true})),
		SupplierName: row.SupplierName,
		Status:       domain.PurchaseOrderStatus(row.Status),
		OrderNumber:  row.OrderNumber,
		OrderDate:    row.OrderDate,
		ExpectedDate: PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpectedDate.Time, Valid: row.ExpectedDate.Valid}),
		Currency:     row.Currency,
		GrandTotal:   NumericToDecimal(row.GrandTotal),
		CreatedAt:    row.CreatedAt,
		UpdatedAt:    row.UpdatedAt,
	}, nil
}

func (r *PurchaseOrderRepository) rowToPurchaseOrderSummaryFromPendingReceipt(row sqlc.GetPendingReceiptPurchaseOrdersRow) (*domain.PurchaseOrder, error) {
	return &domain.PurchaseOrder{
		ID:           domain.PurchaseOrderID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:     row.TenantID,
		SupplierID:   domain.SupplierID(PgUUIDToUUID(pgtype.UUID{Bytes: row.SupplierID, Valid: true})),
		SupplierName: row.SupplierName,
		Status:       domain.PurchaseOrderStatus(row.Status),
		OrderNumber:  row.OrderNumber,
		OrderDate:    row.OrderDate,
		ExpectedDate: PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpectedDate.Time, Valid: row.ExpectedDate.Valid}),
		Currency:     row.Currency,
		GrandTotal:   NumericToDecimal(row.GrandTotal),
		CreatedAt:    row.CreatedAt,
		UpdatedAt:    row.UpdatedAt,
	}, nil
}

func (r *PurchaseOrderRepository) rowToPurchaseOrderSummaryFromOverdue(row sqlc.GetOverduePurchaseOrdersRow) (*domain.PurchaseOrder, error) {
	return &domain.PurchaseOrder{
		ID:           domain.PurchaseOrderID(PgUUIDToUUID(pgtype.UUID{Bytes: row.ID, Valid: true})),
		TenantID:     row.TenantID,
		SupplierID:   domain.SupplierID(PgUUIDToUUID(pgtype.UUID{Bytes: row.SupplierID, Valid: true})),
		SupplierName: row.SupplierName,
		Status:       domain.PurchaseOrderStatus(row.Status),
		OrderNumber:  row.OrderNumber,
		OrderDate:    row.OrderDate,
		ExpectedDate: PgTimestamptzToNullTime(pgtype.Timestamptz{Time: row.ExpectedDate.Time, Valid: row.ExpectedDate.Valid}),
		Currency:     row.Currency,
		GrandTotal:   NumericToDecimal(row.GrandTotal),
		CreatedAt:    row.CreatedAt,
		UpdatedAt:    row.UpdatedAt,
	}, nil
}