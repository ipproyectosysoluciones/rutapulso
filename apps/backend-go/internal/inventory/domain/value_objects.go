package domain

import (
	"errors"
	"fmt"
	"regexp"
	"strings"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

// PartNumber representa un número de parte normalizado
type PartNumber struct {
	value string
}

var partNumberRegex = regexp.MustCompile(`^[A-Z0-9][A-Z0-9\-_]{2,49}$`)

func NewPartNumber(value string) (PartNumber, error) {
	normalized := strings.ToUpper(strings.TrimSpace(value))
	if !partNumberRegex.MatchString(normalized) {
		return PartNumber{}, fmt.Errorf("invalid part number format: %s", value)
	}
	return PartNumber{value: normalized}, nil
}

func (p PartNumber) String() string { return p.value }
func (p PartNumber) Value() string  { return p.value }

// SupplierPartNumber representa el número de parte del proveedor
type SupplierPartNumber struct {
	value string
}

func NewSupplierPartNumber(value string) (SupplierPartNumber, error) {
	normalized := strings.ToUpper(strings.TrimSpace(value))
	if len(normalized) == 0 || len(normalized) > 100 {
		return SupplierPartNumber{}, fmt.Errorf("supplier part number must be 1-100 characters")
	}
	return SupplierPartNumber{value: normalized}, nil
}

func (s SupplierPartNumber) String() string { return s.value }
func (s SupplierPartNumber) Value() string  { return s.value }

// Quantity representa una cantidad con validación
type Quantity struct {
	value decimal.Decimal
}

func NewQuantity(value decimal.Decimal) (Quantity, error) {
	if value.LessThan(decimal.Zero) {
		return Quantity{}, errors.New("quantity cannot be negative")
	}
	return Quantity{value: value}, nil
}

func NewQuantityFromInt(value int64) Quantity {
	return Quantity{value: decimal.NewFromInt(value)}
}

func (q Quantity) Value() decimal.Decimal { return q.value }
func (q Quantity) IntPart() int64         { return q.value.IntPart() }
func (q Quantity) String() string         { return q.value.String() }

func (q Quantity) Add(other Quantity) Quantity {
	return Quantity{value: q.value.Add(other.value)}
}

func (q Quantity) Sub(other Quantity) (Quantity, error) {
	result := q.value.Sub(other.value)
	if result.LessThan(decimal.Zero) {
		return Quantity{}, errors.New("insufficient quantity")
	}
	return Quantity{value: result}, nil
}

func (q Quantity) Mul(multiplier int64) Quantity {
	return Quantity{value: q.value.Mul(decimal.NewFromInt(multiplier))}
}

// UnitCost representa un costo unitario
type UnitCost struct {
	value decimal.Decimal
}

func NewUnitCost(value decimal.Decimal) (UnitCost, error) {
	if value.LessThan(decimal.Zero) {
		return UnitCost{}, errors.New("unit cost cannot be negative")
	}
	return UnitCost{value: value}, nil
}

func (u UnitCost) Value() decimal.Decimal { return u.value }
func (u UnitCost) String() string         { return u.value.String() }

// TotalCost calcula el costo total para una cantidad
func (u UnitCost) TotalCost(qty Quantity) decimal.Decimal {
	return u.value.Mul(qty.value)
}

// WarehouseCode representa el código de almacén
type WarehouseCode struct {
	value string
}

var warehouseCodeRegex = regexp.MustCompile(`^[A-Z]{2,5}[0-9]{1,3}$`)

func NewWarehouseCode(value string) (WarehouseCode, error) {
	normalized := strings.ToUpper(strings.TrimSpace(value))
	if !warehouseCodeRegex.MatchString(normalized) {
		return WarehouseCode{}, fmt.Errorf("invalid warehouse code format: %s", value)
	}
	return WarehouseCode{value: normalized}, nil
}

func (w WarehouseCode) String() string { return w.value }
func (w WarehouseCode) Value() string  { return w.value }

// LocationCode representa el código de ubicación dentro del almacén
type LocationCode struct {
	value string
}

func NewLocationCode(value string) (LocationCode, error) {
	normalized := strings.ToUpper(strings.TrimSpace(value))
	if len(normalized) == 0 || len(normalized) > 20 {
		return LocationCode{}, fmt.Errorf("location code must be 1-20 characters")
	}
	return LocationCode{value: normalized}, nil
}

func (l LocationCode) String() string { return l.value }
func (l LocationCode) Value() string  { return l.value }

// PartID identifica una parte
type PartID uuid.UUID

func NewPartID() PartID {
	return PartID(uuid.New())
}

func ParsePartID(s string) (PartID, error) {
	id, err := uuid.Parse(s)
	return PartID(id), err
}

func (p PartID) String() string  { return uuid.UUID(p).String() }
func (p PartID) UUID() uuid.UUID { return uuid.UUID(p) }

// WarehouseID identifica un almacén
type WarehouseID uuid.UUID

func NewWarehouseID() WarehouseID {
	return WarehouseID(uuid.New())
}

func ParseWarehouseID(s string) (WarehouseID, error) {
	id, err := uuid.Parse(s)
	return WarehouseID(id), err
}

func (w WarehouseID) String() string  { return uuid.UUID(w).String() }
func (w WarehouseID) UUID() uuid.UUID { return uuid.UUID(w) }

// StockMovementID identifica un movimiento de stock
type StockMovementID uuid.UUID

func NewStockMovementID() StockMovementID {
	return StockMovementID(uuid.New())
}

func ParseStockMovementID(s string) (StockMovementID, error) {
	id, err := uuid.Parse(s)
	return StockMovementID(id), err
}

func (s StockMovementID) String() string  { return uuid.UUID(s).String() }
func (s StockMovementID) UUID() uuid.UUID { return uuid.UUID(s) }

// PurchaseOrderID identifica una orden de compra
type PurchaseOrderID uuid.UUID

func NewPurchaseOrderID() PurchaseOrderID {
	return PurchaseOrderID(uuid.New())
}

func ParsePurchaseOrderID(s string) (PurchaseOrderID, error) {
	id, err := uuid.Parse(s)
	return PurchaseOrderID(id), err
}

func (p PurchaseOrderID) String() string  { return uuid.UUID(p).String() }
func (p PurchaseOrderID) UUID() uuid.UUID { return uuid.UUID(p) }

// SupplierID identifica un proveedor
type SupplierID uuid.UUID

func NewSupplierID() SupplierID {
	return SupplierID(uuid.New())
}

func ParseSupplierID(s string) (SupplierID, error) {
	id, err := uuid.Parse(s)
	return SupplierID(id), err
}

func (s SupplierID) String() string  { return uuid.UUID(s).String() }
func (s SupplierID) UUID() uuid.UUID { return uuid.UUID(s) }
