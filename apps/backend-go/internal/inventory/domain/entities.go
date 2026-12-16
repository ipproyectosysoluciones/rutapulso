package domain

import (
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

// PartStatus estado de una parte
type PartStatus string

const (
	PartStatusActive       PartStatus = "active"
	PartStatusDiscontinued PartStatus = "discontinued"
	PartStatusObsolete     PartStatus = "obsolete"
	PartStatusPending      PartStatus = "pending"
)

// PartCategory categoría de parte
type PartCategory string

const (
	PartCategoryConsumable   PartCategory = "consumable"
	PartCategoryRepairable   PartCategory = "repairable"
	PartCategoryRotating     PartCategory = "rotating"
	PartCategoryTool         PartCategory = "tool"
	PartCategorySafety       PartCategory = "safety"
	PartCategoryFluid        PartCategory = "fluid"
	PartCategoryElectrical   PartCategory = "electrical"
	PartCategoryMechanical   PartCategory = "mechanical"
	PartCategoryBody         PartCategory = "body"
	PartCategoryAccessory    PartCategory = "accessory"
)

// Part representa una parte/repuesto en el catálogo
type Part struct {
	ID                 PartID
	TenantID           string
	PartNumber         PartNumber
	Name               string
	Description        string
	Category           PartCategory
	Status             PartStatus
	UnitOfMeasure      string
	UnitCost           UnitCost
	StandardCost       UnitCost
	ListPrice          UnitCost
	Weight             decimal.Decimal
	Dimensions         *Dimensions
	MinOrderQty        Quantity
	MaxOrderQty        Quantity
	ReorderPoint       Quantity
	ReorderQty         Quantity
	LeadTimeDays       int
	ShelfLifeDays      *int
	HazmatClass        *string
	CrossReferences    []CrossReference
	CompatibleVehicles []VehicleCompatibility
	Attachments        []Attachment
	Metadata           map[string]string
	CreatedAt          time.Time
	UpdatedAt          time.Time
	CreatedBy          string
	UpdatedBy          string
}

type Dimensions struct {
	Length decimal.Decimal `json:"length"`
	Width  decimal.Decimal `json:"width"`
	Height decimal.Decimal `json:"height"`
	Unit   string          `json:"unit"` // mm, cm, in
}

type CrossReference struct {
	PartID          PartID            `json:"part_id"`
	PartNumber      PartNumber        `json:"part_number"`
	SupplierID      SupplierID        `json:"supplier_id"`
	SupplierPartNum SupplierPartNumber `json:"supplier_part_number"`
	RelationType    string            `json:"relation_type"` // equivalent, substitute, upgrade, kit
	Notes           string            `json:"notes"`
}

type VehicleCompatibility struct {
	VehicleType string `json:"vehicle_type"`
	Make        string `json:"make"`
	Model       string `json:"model"`
	YearFrom    int    `json:"year_from"`
	YearTo      int    `json:"year_to"`
	Engine      string `json:"engine"`
	Notes       string `json:"notes"`
}

type Attachment struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	URL         string    `json:"url"`
	Type        string    `json:"type"` // image, pdf, manual, datasheet
	SizeBytes   int64     `json:"size_bytes"`
	UploadedAt  time.Time `json:"uploaded_at"`
	UploadedBy  string    `json:"uploaded_by"`
}

// NewPart crea una nueva parte con valores por defecto
func NewPart(tenantID string, partNumber PartNumber, name, description string, category PartCategory, uom string, unitCost UnitCost) (*Part, error) {
	if name == "" {
		return nil, errors.New("part name is required")
	}
	if category == "" {
		return nil, errors.New("part category is required")
	}
	if uom == "" {
		return nil, errors.New("unit of measure is required")
	}

	now := time.Now().UTC()
	return &Part{
		ID:              NewPartID(),
		TenantID:        tenantID,
		PartNumber:      partNumber,
		Name:            name,
		Description:     description,
		Category:        category,
		Status:          PartStatusActive,
		UnitOfMeasure:   uom,
		UnitCost:        unitCost,
		StandardCost:    unitCost,
		ListPrice:       unitCost,
		MinOrderQty:     Quantity{value: decimal.NewFromInt(1)},
		MaxOrderQty:     Quantity{value: decimal.NewFromInt(999999)},
		ReorderPoint:    Quantity{value: decimal.NewFromInt(10)},
		ReorderQty:      Quantity{value: decimal.NewFromInt(50)},
		LeadTimeDays:    7,
		CrossReferences: []CrossReference{},
		CompatibleVehicles: []VehicleCompatibility{},
		Attachments:     []Attachment{},
		Metadata:        make(map[string]string),
		CreatedAt:       now,
		UpdatedAt:       now,
	}, nil
}

// UpdateDetails actualiza los detalles de la parte
func (p *Part) UpdateDetails(name, description string, category PartCategory, uom string) error {
	if name == "" {
		return errors.New("part name is required")
	}
	p.Name = name
	p.Description = description
	p.Category = category
	p.UnitOfMeasure = uom
	p.UpdatedAt = time.Now().UTC()
	return nil
}

// UpdateCosts actualiza los costos de la parte
func (p *Part) UpdateCosts(unitCost, standardCost, listPrice UnitCost) {
	p.UnitCost = unitCost
	p.StandardCost = standardCost
	p.ListPrice = listPrice
	p.UpdatedAt = time.Now().UTC()
}

// UpdateInventoryParams actualiza parámetros de inventario
func (p *Part) UpdateInventoryParams(minQty, maxQty, reorderPoint, reorderQty Quantity, leadTimeDays int) error {
	if minQty.value.GreaterThan(maxQty.value) {
		return errors.New("min quantity cannot exceed max quantity")
	}
	p.MinOrderQty = minQty
	p.MaxOrderQty = maxQty
	p.ReorderPoint = reorderPoint
	p.ReorderQty = reorderQty
	p.LeadTimeDays = leadTimeDays
	p.UpdatedAt = time.Now().UTC()
	return nil
}

// SetStatus cambia el estado de la parte
func (p *Part) SetStatus(status PartStatus) {
	p.Status = status
	p.UpdatedAt = time.Now().UTC()
}

// AddCrossReference agrega una referencia cruzada
func (p *Part) AddCrossReference(ref CrossReference) {
	p.CrossReferences = append(p.CrossReferences, ref)
	p.UpdatedAt = time.Now().UTC()
}

// AddVehicleCompatibility agrega compatibilidad con vehículo
func (p *Part) AddVehicleCompatibility(comp VehicleCompatibility) {
	p.CompatibleVehicles = append(p.CompatibleVehicles, comp)
	p.UpdatedAt = time.Now().UTC()
}

// AddAttachment agrega un adjunto
func (p *Part) AddAttachment(att Attachment) {
	p.Attachments = append(p.Attachments, att)
	p.UpdatedAt = time.Now().UTC()
}

// IsActive verifica si la parte está activa
func (p *Part) IsActive() bool {
	return p.Status == PartStatusActive
}

// IsBelowReorderPoint verifica si el stock está por debajo del punto de reorden
func (p *Part) IsBelowReorderPoint(currentStock Quantity) bool {
	return currentStock.value.LessThan(p.ReorderPoint.value)
}

// Warehouse representa un almacén
type Warehouse struct {
	ID          WarehouseID
	TenantID    string
	Code        WarehouseCode
	Name        string
	Description string
	Address     *Address
	Contact     *Contact
	IsDefault   bool
	IsActive    bool
	Timezone    string
	Metadata    map[string]string
	CreatedAt   time.Time
	UpdatedAt   time.Time
	CreatedBy   string
	UpdatedBy   string
}

type Address struct {
	Street     string `json:"street"`
	City       string `json:"city"`
	State      string `json:"state"`
	PostalCode string `json:"postal_code"`
	Country    string `json:"country"`
}

type Contact struct {
	Name  string `json:"name"`
	Phone string `json:"phone"`
	Email string `json:"email"`
}

// NewWarehouse crea un nuevo almacén
func NewWarehouse(tenantID string, code WarehouseCode, name, description string, address *Address, contact *Contact) (*Warehouse, error) {
	if name == "" {
		return nil, errors.New("warehouse name is required")
	}
	now := time.Now().UTC()
	return &Warehouse{
		ID:          NewWarehouseID(),
		TenantID:    tenantID,
		Code:        code,
		Name:        name,
		Description: description,
		Address:     address,
		Contact:     contact,
		IsDefault:   false,
		IsActive:    true,
		Timezone:    "UTC",
		Metadata:    make(map[string]string),
		CreatedAt:   now,
		UpdatedAt:   now,
	}, nil
}

// UpdateDetails actualiza los detalles del almacén
func (w *Warehouse) UpdateDetails(name, description string, address *Address, contact *Contact) error {
	if name == "" {
		return errors.New("warehouse name is required")
	}
	w.Name = name
	w.Description = description
	w.Address = address
	w.Contact = contact
	w.UpdatedAt = time.Now().UTC()
	return nil
}

// SetDefault marca el almacén como predeterminado
func (w *Warehouse) SetDefault(isDefault bool) {
	w.IsDefault = isDefault
	w.UpdatedAt = time.Now().UTC()
}

// SetActive activa/desactiva el almacén
func (w *Warehouse) SetActive(isActive bool) {
	w.IsActive = isActive
	w.UpdatedAt = time.Now().UTC()
}

// StockLevel representa el nivel de stock de una parte en un almacén
type StockLevel struct {
	ID               uuid.UUID
	TenantID         string
	PartID           PartID
	WarehouseID      WarehouseID
	LocationCode     LocationCode
	QuantityOnHand   Quantity
	QuantityReserved Quantity
	QuantityAvailable Quantity
	LastCountedAt    *time.Time
	LastMovementAt   *time.Time
	MinLevel         Quantity
	MaxLevel         Quantity
	CreatedAt        time.Time
	UpdatedAt        time.Time
}

// AvailableQuantity calcula la cantidad disponible
func (s *StockLevel) AvailableQuantity() Quantity {
	return Quantity{value: s.QuantityOnHand.value.Sub(s.QuantityReserved.value)}
}

// IsLowStock verifica si el stock está bajo
func (s *StockLevel) IsLowStock() bool {
	return s.QuantityOnHand.value.LessThan(s.MinLevel.value)
}

// IsOverstocked verifica si hay exceso de stock
func (s *StockLevel) IsOverstocked() bool {
	return s.MaxLevel.value.GreaterThan(decimal.Zero) && s.QuantityOnHand.value.GreaterThan(s.MaxLevel.value)
}

// Reserve reserva cantidad
func (s *StockLevel) Reserve(qty Quantity) error {
	available := s.AvailableQuantity()
	if available.value.LessThan(qty.value) {
		return errors.New("insufficient available stock to reserve")
	}
	s.QuantityReserved = s.QuantityReserved.Add(qty)
	s.UpdatedAt = time.Now().UTC()
	return nil
}

// Release libera cantidad reservada
func (s *StockLevel) Release(qty Quantity) error {
	if s.QuantityReserved.value.LessThan(qty.value) {
		return errors.New("cannot release more than reserved")
	}
	s.QuantityReserved = Quantity{value: s.QuantityReserved.value.Sub(qty.value)}
	s.UpdatedAt = time.Now().UTC()
	return nil
}

// Adjust ajusta el stock físico
func (s *StockLevel) Adjust(newQty Quantity) error {
	if newQty.value.LessThan(s.QuantityReserved.value) {
		return errors.New("cannot adjust below reserved quantity")
	}
	s.QuantityOnHand = newQty
	s.UpdatedAt = time.Now().UTC()
	return nil
}

// MovementType tipo de movimiento de stock
type MovementType string

const (
	MovementTypeReceipt        MovementType = "receipt"         // Entrada por compra
	MovementTypeIssue          MovementType = "issue"           // Salida por consumo/OT
	MovementTypeTransferIn     MovementType = "transfer_in"     // Entrada por transferencia
	MovementTypeTransferOut    MovementType = "transfer_out"    // Salida por transferencia
	MovementTypeAdjustment     MovementType = "adjustment"      // Ajuste de inventario
	MovementTypeReturn         MovementType = "return"          // Devolución
	MovementTypeScrap          MovementType = "scrap"           // Baja/Descarte
	MovementTypeCycleCount     MovementType = "cycle_count"     // Conteo cíclico
	MovementTypeInitial        MovementType = "initial"         // Carga inicial
	MovementTypeProductionIn   MovementType = "production_in"   // Entrada por producción
	MovementTypeProductionOut  MovementType = "production_out"  // Salida por producción
)

// StockMovement representa un movimiento de stock
type StockMovement struct {
	ID              StockMovementID
	TenantID        string
	PartID          PartID
	WarehouseID     WarehouseID
	FromWarehouseID *WarehouseID
	ToWarehouseID   *WarehouseID
	LocationCode    LocationCode
	MovementType    MovementType
	Quantity        Quantity
	UnitCost        UnitCost
	ReferenceType   string          // purchase_order, work_order, transfer, adjustment, etc.
	ReferenceID     *uuid.UUID
	ReferenceNumber string
	BatchNumber     *string
	SerialNumber    *string
	ExpiryDate      *time.Time
	Notes           string
	PerformedBy     string
	ApprovedBy      *string
	ApprovedAt      *time.Time
	CreatedAt       time.Time
}

// NewStockMovement crea un nuevo movimiento de stock
func NewStockMovement(
	tenantID string,
	partID PartID,
	warehouseID WarehouseID,
	movementType MovementType,
	quantity Quantity,
	unitCost UnitCost,
	locationCode LocationCode,
	performedBy string,
) *StockMovement {
	now := time.Now().UTC()
	return &StockMovement{
		ID:           NewStockMovementID(),
		TenantID:     tenantID,
		PartID:       partID,
		WarehouseID:  warehouseID,
		LocationCode: locationCode,
		MovementType: movementType,
		Quantity:     quantity,
		UnitCost:     unitCost,
		PerformedBy:  performedBy,
		CreatedAt:    now,
	}
}

// SetReference establece la referencia del movimiento
func (m *StockMovement) SetReference(refType string, refID *uuid.UUID, refNumber string) {
	m.ReferenceType = refType
	m.ReferenceID = refID
	m.ReferenceNumber = refNumber
}

// SetTransferWarehouses establece almacenes de transferencia
func (m *StockMovement) SetTransferWarehouses(from, to *WarehouseID) {
	m.FromWarehouseID = from
	m.ToWarehouseID = to
}

// SetBatchSerial establece lote/serie
func (m *StockMovement) SetBatchSerial(batchNumber *string, serialNumber *string, expiryDate *time.Time) {
	m.BatchNumber = batchNumber
	m.SerialNumber = serialNumber
	m.ExpiryDate = expiryDate
}

// Approve aprueba el movimiento
func (m *StockMovement) Approve(approvedBy string) {
	now := time.Now().UTC()
	m.ApprovedBy = &approvedBy
	m.ApprovedAt = &now
}

// IsTransfer verifica si es una transferencia
func (m *StockMovement) IsTransfer() bool {
	return m.MovementType == MovementTypeTransferIn || m.MovementType == MovementTypeTransferOut
}

// IsInbound verifica si es entrada de stock
func (m *StockMovement) IsInbound() bool {
	inboundTypes := []MovementType{
		MovementTypeReceipt,
		MovementTypeTransferIn,
		MovementTypeReturn,
		MovementTypeProductionIn,
		MovementTypeInitial,
	}
	for _, t := range inboundTypes {
		if m.MovementType == t {
			return true
		}
	}
	return false
}

// IsOutbound verifica si es salida de stock
func (m *StockMovement) IsOutbound() bool {
	outboundTypes := []MovementType{
		MovementTypeIssue,
		MovementTypeTransferOut,
		MovementTypeScrap,
		MovementTypeProductionOut,
	}
	for _, t := range outboundTypes {
		if m.MovementType == t {
			return true
		}
	}
	return false
}

// PurchaseOrderStatus estado de orden de compra
type PurchaseOrderStatus string

const (
	POStatusDraft        PurchaseOrderStatus = "draft"
	POStatusPending      PurchaseOrderStatus = "pending_approval"
	POStatusApproved     PurchaseOrderStatus = "approved"
	POStatusOrdered      PurchaseOrderStatus = "ordered"
	POStatusPartial      PurchaseOrderStatus = "partially_received"
	POStatusReceived     PurchaseOrderStatus = "received"
	POStatusClosed       PurchaseOrderStatus = "closed"
	POStatusCancelled    PurchaseOrderStatus = "cancelled"
)

// PurchaseOrderLine línea de orden de compra
type PurchaseOrderLine struct {
	ID                   uuid.UUID
	PartID               PartID
	SupplierPartNumber   SupplierPartNumber
	Description          string
	QuantityOrdered      Quantity
	QuantityReceived     Quantity
	QuantityInvoiced     Quantity
	UnitCost             UnitCost
	TotalCost            decimal.Decimal
	TaxRate              decimal.Decimal
	TaxAmount            decimal.Decimal
	ExpectedDate         *time.Time
	ReceivedDate         *time.Time
	WarehouseID          WarehouseID
	LocationCode         LocationCode
	Notes                string
}

// PurchaseOrder orden de compra
type PurchaseOrder struct {
	ID              PurchaseOrderID
	TenantID        string
	SupplierID      SupplierID
	SupplierName    string
	Status          PurchaseOrderStatus
	OrderNumber     string
	OrderDate       time.Time
	ExpectedDate    *time.Time
	Currency        string
	ExchangeRate    decimal.Decimal
	SubTotal        decimal.Decimal
	TaxTotal        decimal.Decimal
	DiscountTotal   decimal.Decimal
	GrandTotal      decimal.Decimal
	Lines           []PurchaseOrderLine
	Terms           string
	Notes           string
	RequestedBy     string
	ApprovedBy      *string
	ApprovedAt      *time.Time
	CreatedAt       time.Time
	UpdatedAt       time.Time
	CreatedBy       string
	UpdatedBy       string
}

// NewPurchaseOrder crea una nueva orden de compra
func NewPurchaseOrder(tenantID string, supplierID SupplierID, supplierName string, requestedBy string) *PurchaseOrder {
	now := time.Now().UTC()
	return &PurchaseOrder{
		ID:           NewPurchaseOrderID(),
		TenantID:     tenantID,
		SupplierID:   supplierID,
		SupplierName: supplierName,
		Status:       POStatusDraft,
		OrderNumber:  generatePONumber(),
		OrderDate:    now,
		Currency:     "USD",
		ExchangeRate: decimal.NewFromInt(1),
		Lines:        []PurchaseOrderLine{},
		Terms:        "Net 30",
		RequestedBy:  requestedBy,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
}

func generatePONumber() string {
	return "PO-" + time.Now().Format("20060102") + "-" + uuid.New().String()[:8]
}

// AddLine agrega una línea a la orden de compra
func (po *PurchaseOrder) AddLine(line PurchaseOrderLine) {
	line.ID = uuid.New()
	po.Lines = append(po.Lines, line)
	po.RecalculateTotals()
	po.UpdatedAt = time.Now().UTC()
}

// RecalculateTotals recalcula totales
func (po *PurchaseOrder) RecalculateTotals() {
	subTotal := decimal.Zero
	taxTotal := decimal.Zero
	discountTotal := decimal.Zero

	for i := range po.Lines {
		line := &po.Lines[i]
		line.TotalCost = line.UnitCost.value.Mul(line.QuantityOrdered.value)
		line.TaxAmount = line.TotalCost.Mul(line.TaxRate)
		subTotal = subTotal.Add(line.TotalCost)
		taxTotal = taxTotal.Add(line.TaxAmount)
	}

	po.SubTotal = subTotal
	po.TaxTotal = taxTotal
	po.GrandTotal = subTotal.Add(taxTotal).Sub(discountTotal)
}

// UpdateStatus actualiza el estado
func (po *PurchaseOrder) UpdateStatus(status PurchaseOrderStatus) {
	po.Status = status
	po.UpdatedAt = time.Now().UTC()
	if status == POStatusApproved {
		now := time.Now().UTC()
		po.ApprovedAt = &now
	}
}

// CanReceive verifica si se puede recibir
func (po *PurchaseOrder) CanReceive() bool {
	return po.Status == POStatusOrdered || po.Status == POStatusPartial
}

// IsComplete verifica si la orden está completa
func (po *PurchaseOrder) IsComplete() bool {
	for _, line := range po.Lines {
		if line.QuantityReceived.value.LessThan(line.QuantityOrdered.value) {
			return false
		}
	}
	return true
}

// Supplier proveedor
type Supplier struct {
	ID             SupplierID
	TenantID       string
	Code           string
	Name           string
	LegalName      string
	TaxID          string
	Address        *Address
	Contact        *Contact
	PaymentTerms   string
	Currency       string
	LeadTimeDays   int
	MinOrderAmount decimal.Decimal
	Rating         decimal.Decimal // 0-5
	IsActive       bool
	IsPreferred    bool
	Certifications []string
	Metadata       map[string]string
	CreatedAt      time.Time
	UpdatedAt      time.Time
	CreatedBy      string
	UpdatedBy      string
}

// NewSupplier crea un nuevo proveedor
func NewSupplier(tenantID, code, name, legalName, taxID string, address *Address, contact *Contact) (*Supplier, error) {
	if name == "" {
		return nil, errors.New("supplier name is required")
	}
	now := time.Now().UTC()
	return &Supplier{
		ID:             NewSupplierID(),
		TenantID:       tenantID,
		Code:           strings.ToUpper(code),
		Name:           name,
		LegalName:      legalName,
		TaxID:          taxID,
		Address:        address,
		Contact:        contact,
		PaymentTerms:   "Net 30",
		Currency:       "USD",
		LeadTimeDays:   7,
		MinOrderAmount: decimal.Zero,
		Rating:         decimal.NewFromInt(3),
		IsActive:       true,
		IsPreferred:    false,
		Certifications: []string{},
		Metadata:       make(map[string]string),
		CreatedAt:      now,
		UpdatedAt:      now,
	}, nil
}

// UpdateDetails actualiza detalles del proveedor
func (s *Supplier) UpdateDetails(name, legalName, taxID string, address *Address, contact *Contact) error {
	if name == "" {
		return errors.New("supplier name is required")
	}
	s.Name = name
	s.LegalName = legalName
	s.TaxID = taxID
	s.Address = address
	s.Contact = contact
	s.UpdatedAt = time.Now().UTC()
	return nil
}

// SetActive activa/desactiva proveedor
func (s *Supplier) SetActive(active bool) {
	s.IsActive = active
	s.UpdatedAt = time.Now().UTC()
}

// SetPreferred marca como preferido
func (s *Supplier) SetPreferred(preferred bool) {
	s.IsPreferred = preferred
	s.UpdatedAt = time.Now().UTC()
}