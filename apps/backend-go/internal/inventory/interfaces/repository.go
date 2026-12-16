package interfaces

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/shopspring/decimal"
)

// PartRepository define las operaciones para partes
type PartRepository interface {
	Create(ctx context.Context, part *domain.Part) error
	GetByID(ctx context.Context, id domain.PartID) (*domain.Part, error)
	GetByPartNumber(ctx context.Context, tenantID string, partNumber domain.PartNumber) (*domain.Part, error)
	Update(ctx context.Context, part *domain.Part) error
	Delete(ctx context.Context, id domain.PartID) error
	List(ctx context.Context, tenantID string, filter PartFilter, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error)
	Search(ctx context.Context, tenantID string, query string, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error)
	CountByStatus(ctx context.Context, tenantID string) (map[domain.PartStatus]int64, error)
	ExistsByPartNumber(ctx context.Context, tenantID string, partNumber domain.PartNumber) (bool, error)
	GetLowStockParts(ctx context.Context, tenantID string, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error)
	GetPartsByCategory(ctx context.Context, tenantID string, category domain.PartCategory, pag shared.PageRequest) (*shared.PageResponse[domain.Part], error)
}

// PartFilter filtros para búsqueda de partes
type PartFilter struct {
	Category       *domain.PartCategory
	Status         *domain.PartStatus
	WarehouseID    *domain.WarehouseID
	Search         string
	LowStockOnly   bool
	ActiveOnly     bool
}

// WarehouseRepository define las operaciones para almacenes
type WarehouseRepository interface {
	Create(ctx context.Context, warehouse *domain.Warehouse) error
	GetByID(ctx context.Context, id domain.WarehouseID) (*domain.Warehouse, error)
	GetByCode(ctx context.Context, tenantID string, code domain.WarehouseCode) (*domain.Warehouse, error)
	GetDefault(ctx context.Context, tenantID string) (*domain.Warehouse, error)
	Update(ctx context.Context, warehouse *domain.Warehouse) error
	Delete(ctx context.Context, id domain.WarehouseID) error
	List(ctx context.Context, tenantID string, filter WarehouseFilter, pag shared.PageRequest) (*shared.PageResponse[domain.Warehouse], error)
	SetDefault(ctx context.Context, tenantID string, id domain.WarehouseID) error
}

// WarehouseFilter filtros para almacenes
type WarehouseFilter struct {
	ActiveOnly bool
	IsDefault  *bool
}

// StockLevelRepository define las operaciones para niveles de stock
type StockLevelRepository interface {
	Get(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID) (*domain.StockLevel, error)
	GetByLocation(ctx context.Context, tenantID string, warehouseID domain.WarehouseID, locationCode domain.LocationCode) (*domain.StockLevel, error)
	Upsert(ctx context.Context, level *domain.StockLevel) error
	UpdateQuantities(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID, onHand, reserved domain.Quantity) error
	Reserve(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID, qty domain.Quantity) error
	Release(ctx context.Context, tenantID string, partID domain.PartID, warehouseID domain.WarehouseID, qty domain.Quantity) error
	List(ctx context.Context, tenantID string, filter StockLevelFilter, pag shared.PageRequest) (*shared.PageResponse[domain.StockLevel], error)
	GetLowStock(ctx context.Context, tenantID string, pag shared.PageRequest) (*shared.PageResponse[domain.StockLevel], error)
	GetStockValuation(ctx context.Context, tenantID string, warehouseID *domain.WarehouseID) (decimal.Decimal, error)
	GetStockSummary(ctx context.Context, tenantID string) (StockSummary, error)
}

// StockLevelFilter filtros para niveles de stock
type StockLevelFilter struct {
	PartID        *domain.PartID
	WarehouseID   *domain.WarehouseID
	LocationCode  *domain.LocationCode
	LowStockOnly  bool
	OverstockOnly bool
	ZeroStockOnly bool
}

// StockSummary resumen de stock
type StockSummary struct {
	TotalParts       int64
	TotalValue       decimal.Decimal
	LowStockCount    int64
	OverstockCount   int64
	ZeroStockCount   int64
	TotalWarehouses  int
}

// StockMovementRepository define las operaciones para movimientos de stock
type StockMovementRepository interface {
	Create(ctx context.Context, movement *domain.StockMovement) error
	GetByID(ctx context.Context, id domain.StockMovementID) (*domain.StockMovement, error)
	List(ctx context.Context, tenantID string, filter StockMovementFilter, pag shared.PageRequest) (*shared.PageResponse[domain.StockMovement], error)
	GetByReference(ctx context.Context, tenantID string, refType string, refID uuid.UUID) ([]*domain.StockMovement, error)
	GetByPart(ctx context.Context, tenantID string, partID domain.PartID, pag shared.PageRequest) (*shared.PageResponse[domain.StockMovement], error)
	GetByWarehouse(ctx context.Context, tenantID string, warehouseID domain.WarehouseID, pag shared.PageRequest) (*shared.PageResponse[domain.StockMovement], error)
	GetMovementsInPeriod(ctx context.Context, tenantID string, from, to time.Time) ([]*domain.StockMovement, error)
}

// StockMovementFilter filtros para movimientos
type StockMovementFilter struct {
	PartID         *domain.PartID
	WarehouseID    *domain.WarehouseID
	MovementType   *domain.MovementType
	FromDate       *time.Time
	ToDate         *time.Time
	ReferenceType  string
	PerformedBy    string
}

// PurchaseOrderRepository define las operaciones para órdenes de compra
type PurchaseOrderRepository interface {
	Create(ctx context.Context, po *domain.PurchaseOrder) error
	GetByID(ctx context.Context, id domain.PurchaseOrderID) (*domain.PurchaseOrder, error)
	GetByNumber(ctx context.Context, tenantID string, number string) (*domain.PurchaseOrder, error)
	Update(ctx context.Context, po *domain.PurchaseOrder) error
	List(ctx context.Context, tenantID string, filter POFilter, pag shared.PageRequest) (*shared.PageResponse[domain.PurchaseOrder], error)
	GetBySupplier(ctx context.Context, tenantID string, supplierID domain.SupplierID, pag shared.PageRequest) (*shared.PageResponse[domain.PurchaseOrder], error)
	GetPendingReceipt(ctx context.Context, tenantID string, pag shared.PageRequest) (*shared.PageResponse[domain.PurchaseOrder], error)
	GetOverdue(ctx context.Context, tenantID string) ([]*domain.PurchaseOrder, error)
}

// POFilter filtros para órdenes de compra
type POFilter struct {
	Status       *domain.PurchaseOrderStatus
	SupplierID   *domain.SupplierID
	FromDate     *time.Time
	ToDate       *time.Time
	OnlyOverdue  bool
}

// SupplierRepository define las operaciones para proveedores
type SupplierRepository interface {
	Create(ctx context.Context, supplier *domain.Supplier) error
	GetByID(ctx context.Context, id domain.SupplierID) (*domain.Supplier, error)
	GetByCode(ctx context.Context, tenantID string, code string) (*domain.Supplier, error)
	Update(ctx context.Context, supplier *domain.Supplier) error
	Delete(ctx context.Context, id domain.SupplierID) error
	List(ctx context.Context, tenantID string, filter SupplierFilter, pag shared.PageRequest) (*shared.PageResponse[domain.Supplier], error)
	GetPreferred(ctx context.Context, tenantID string) ([]*domain.Supplier, error)
	ExistsByCode(ctx context.Context, tenantID string, code string) (bool, error)
}

// SupplierFilter filtros para proveedores
type SupplierFilter struct {
	ActiveOnly    bool
	PreferredOnly bool
	Search        string
}