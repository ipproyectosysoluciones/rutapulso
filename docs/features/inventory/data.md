---
title: Inventory — Data Model
owner: inventory-team
sources:
  - apps/backend-go/internal/inventory/infrastructure/postgres/
  - apps/backend-go/internal/inventory/domain/
  - apps/backend-go/internal/inventory/infrastructure/sqlc/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Inventory — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ PART : owns
    TENANT ||--o{ SUPPLIER : owns
    TENANT ||--o{ WAREHOUSE : owns
    TENANT ||--o{ STOCK_LEVEL : owns
    TENANT ||--o{ STOCK_MOVEMENT : owns
    TENANT ||--o{ PURCHASE_ORDER : owns
    TENANT ||--o{ PO_LINE : owns
    TENANT ||--o{ CYCLE_COUNT : owns
    TENANT ||--o{ CYCLE_COUNT_LINE : owns
    
    PART ||--o{ STOCK_LEVEL : has
    PART ||--o{ STOCK_MOVEMENT : moves
    PART ||--o{ PO_LINE : includes
    SUPPLIER ||--o{ PART : supplies
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    WAREHOUSE ||--o{ STOCK_LEVEL : stores
    WAREHOUSE ||--o{ STOCK_MOVEMENT : sources/destinations
    PURCHASE_ORDER ||--o{ PO_LINE : contains
    CYCLE_COUNT ||--o{ CYCLE_COUNT_LINE : contains
    
    PART {
        uuid id PK
        uuid tenant_id FK
        string part_number UK "OEM + Cross-ref"
        string description
        string category "ENGINE|TRANSMISSION|BRAKES|SUSPENSION|ELECTRICAL|FILTERS|FLUIDS|BODY|TIRES|ACCESSORIES"
        uuid unit_of_measure_id FK
        jsonb applicability "vehicle_types, models, years"
        string criticality "CRITICAL|HIGH|NORMAL|LOW"
        decimal standard_cost
        decimal list_price
        integer min_stock
        integer max_stock
        integer reorder_point
        integer reorder_quantity
        integer lead_time_days
        boolean track_by_lot
        boolean track_by_serial
        boolean has_expiry
        integer shelf_life_days
        string barcode
        string qr_code
        jsonb cross_references "OEM, competitor numbers"
        jsonb kits "component parts"
        timestamp created_at
        timestamp updated_at
    }
    
    SUPPLIER {
        uuid id PK
        uuid tenant_id FK
        string code
        string name
        string contact_name
        string email
        string phone
        string address
        string city
        string country
        string tax_id
        string payment_terms "NET30|NET60|COD|PREPAID"
        decimal discount_pct
        integer lead_time_days
        integer min_order_qty
        string rating "A|B|C|D"
        boolean active
        jsonb certifications "ISO, OEM approved"
        timestamp created_at
        timestamp updated_at
    }
    
    WAREHOUSE {
        uuid id PK
        uuid tenant_id FK
        string code
        string name
        string type "CENTRAL|WORKSHOP|REGIONAL|CONSIGNMENT|TRANSIT"
        geometry position
        string address
        string city
        string country
        string manager_id FK
        boolean active
        jsonb operating_hours
        timestamp created_at
        timestamp updated_at
    }
    
    STOCK_LEVEL {
        uuid id PK
        uuid tenant_id FK
        uuid part_id FK
        uuid warehouse_id FK
        integer physical_qty
        integer reserved_qty
        integer available_qty "physical - reserved"
        integer in_transit_qty
        integer consignment_qty
        decimal avg_cost
        decimal last_cost
        timestamp last_movement_at
        timestamp created_at
        timestamp updated_at
    }
    
    STOCK_MOVEMENT {
        uuid id PK
        uuid tenant_id FK
        uuid part_id FK
        uuid warehouse_id FK
        uuid from_warehouse_id FK
        uuid to_warehouse_id FK
        string movement_type "RECEIPT|ISSUE|TRANSFER_IN|TRANSFER_OUT|ADJUSTMENT_IN|ADJUSTMENT_OUT|RETURN|SCRAP|CYCLE_COUNT"
        integer quantity
        decimal unit_cost
        decimal total_cost
        uuid reference_id FK "PO, WO, Transfer, Adjustment"
        string reference_type "PURCHASE_ORDER|WORK_ORDER|TRANSFER|ADJUSTMENT|CYCLE_COUNT"
        string lot_number
        string serial_number
        timestamp expiry_date
        timestamp movement_time
        uuid created_by FK
        string notes
        timestamp created_at
    }
    
    PURCHASE_ORDER {
        uuid id PK
        uuid tenant_id FK
        string po_number UK
        uuid supplier_id FK
        uuid warehouse_id FK
        date order_date
        date expected_date
        string status "DRAFT|SUBMITTED|APPROVED|PARTIAL_RECEIVED|RECEIVED|CLOSED|CANCELLED"
        string priority "LOW|NORMAL|HIGH|URGENT"
        decimal subtotal
        decimal tax_amount
        decimal total_amount
        string currency
        decimal exchange_rate
        uuid approved_by FK
        timestamp approved_at
        jsonb notes
        timestamp created_at
        timestamp updated_at
    }
    
    PO_LINE {
        uuid id PK
        uuid tenant_id FK
        uuid po_id FK
        uuid part_id FK
        integer quantity_ordered
        integer quantity_received
        integer quantity_invoiced
        decimal unit_price
        decimal discount_pct
        decimal line_total
        string status "PENDING|PARTIAL|RECEIVED|CLOSED|CANCELLED"
        date expected_date
        jsonb delivery_schedule "date, qty"
        timestamp created_at
        timestamp updated_at
    }
    
    CYCLE_COUNT {
        uuid id PK
        uuid tenant_id FK
        uuid warehouse_id FK
        string count_type "FULL|CYCLE_A|CYCLE_B|CYCLE_C|SPOT"
        string status "PLANNED|IN_PROGRESS|COMPLETED|CANCELLED"
        date scheduled_date
        date completed_date
        uuid created_by FK
        uuid approved_by FK
        timestamp approved_at
        jsonb variance_summary "total_lines, variances, value"
        timestamp created_at
        timestamp updated_at
    }
    
    CYCLE_COUNT_LINE {
        uuid id PK
        uuid tenant_id FK
        uuid cycle_count_id FK
        uuid part_id FK
        uuid warehouse_id FK
        integer system_qty
        integer counted_qty
        integer variance_qty
        decimal variance_value
        string variance_reason
        string status "MATCHED|VARIANCE|INVESTIGATING|RESOLVED"
        uuid counted_by FK
        timestamp counted_at
        timestamp created_at
    }
```

## Data Dictionary

### Part (Repuesto)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `part_number` | VARCHAR(50) | Part number (OEM + Cross-ref) | Unique per tenant | - | User/API |
| `description` | VARCHAR(200) | Description | Text | - | User/API |
| `category` | VARCHAR(30) | Category | ENGINE, TRANSMISSION, BRAKES, SUSPENSION, ELECTRICAL, FILTERS, FLUIDS, BODY, TIRES, ACCESSORIES | - | User/API |
| `unit_of_measure_id` | UUID | UoM | FK → units_of_measure | - | User/API |
| `applicability` | JSONB | Applicable vehicles | {vehicle_types[], models[], years[]} | - | User/API |
| `criticality` | VARCHAR(20) | Criticality | CRITICAL, HIGH, NORMAL, LOW | - | User/API |
| `standard_cost` | DECIMAL(12,4) | Standard cost | >= 0 | currency | System |
| `list_price` | DECIMAL(12,2) | List price | >= 0 | currency | User/API |
| `min_stock` | INTEGER | Minimum stock | >= 0 | units | User/API |
| `max_stock` | INTEGER | Maximum stock | >= min_stock | units | User/API |
| `reorder_point` | INTEGER | Reorder point | >= 0 | units | User/API |
| `reorder_quantity` | INTEGER | Reorder quantity | > 0 | units | User/API |
| `lead_time_days` | INTEGER | Lead time | >= 0 | days | User/API |
| `track_by_lot` | BOOLEAN | Lot tracking | true/false | - | User/API |
| `track_by_serial` | BOOLEAN | Serial tracking | true/false | - | User/API |
| `has_expiry` | BOOLEAN | Has expiry | true/false | - | User/API |
| `shelf_life_days` | INTEGER | Shelf life | >= 0 | days | User/API |
| `barcode` | VARCHAR(50) | Barcode | Unique | - | User/API |
| `qr_code` | VARCHAR(100) | QR code | - | - | User/API |
| `cross_references` | JSONB | Cross-refs | {oem, competitor_numbers[]} | - | User/API |
| `kits` | JSONB | Kit components | {part_id: qty} | - | User/API |

### Supplier (Proveedor)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(30) | Internal code | Unique per tenant | - | User/API |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `contact_name` | VARCHAR(100) | Contact name | Text | - | User/API |
| `email` | VARCHAR(100) | Email | Valid email | - | User/API |
| `phone` | VARCHAR(30) | Phone | Text | - | User/API |
| `address` | TEXT | Address | Text | - | User/API |
| `city` | VARCHAR(50) | City | Text | - | User/API |
| `country` | CHAR(2) | Country | CO, CL, MX, AR | - | User/API |
| `tax_id` | VARCHAR(30) | Tax ID | NIT, RUT, RFC, CUIT | - | User/API |
| `payment_terms` | VARCHAR(20) | Payment terms | NET30, NET60, COD, PREPAID | - | User/API |
| `discount_pct` | DECIMAL(5,2) | Discount % | 0-100 | % | User/API |
| `lead_time_days` | INTEGER | Lead time | >= 0 | days | User/API |
| `min_order_qty` | INTEGER | MOQ | >= 0 | units | User/API |
| `rating` | VARCHAR(10) | Rating | A, B, C, D | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `certifications` | JSONB | Certifications | ["ISO 9001", "OEM Approved"] | - | User/API |

### Warehouse (Almacén)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `code` | VARCHAR(20) | Code | Unique per tenant | - | User/API |
| `name` | VARCHAR(100) | Name | Text | - | User/API |
| `type` | VARCHAR(20) | Type | CENTRAL, WORKSHOP, REGIONAL, CONSIGNMENT, TRANSIT | - | User/API |
| `position` | GEOGRAPHY(POINT) | GPS position | POINT(lon lat) | - | User/API |
| `address` | TEXT | Address | Text | - | User/API |
| `city` | VARCHAR(50) | City | Text | - | User/API |
| `country` | CHAR(2) | Country | CO, CL, MX, AR | - | User/API |
| `manager_id` | UUID | Manager | FK → users | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `operating_hours` | JSONB | Hours | {mon-fri: "08:00-18:00", sat: "08:00-12:00"} | - | User/API |

### StockLevel (Stock por Almacén)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `part_id` | UUID | Part | FK → parts | - | System |
| `warehouse_id` | UUID | Warehouse | FK → warehouses | - | System |
| `physical_qty` | INTEGER | Physical quantity | >= 0 | units | System |
| `reserved_qty` | INTEGER | Reserved (PO, WO) | >= 0 | units | System |
| `available_qty` | INTEGER | Available | physical - reserved | units | System |
| `in_transit_qty` | INTEGER | In transit | >= 0 | units | System |
| `consignment_qty` | INTEGER | Consignment | >= 0 | units | System |
| `avg_cost` | DECIMAL(12,4) | Average cost | >= 0 | currency/unit | System |
| `last_cost` | DECIMAL(12,4) | Last purchase cost | >= 0 | currency/unit | System |
| `last_movement_at` | TIMESTAMPTZ | Last movement | ISO 8601 UTC | - | System |

### StockMovement (Movimiento de Stock)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `part_id` | UUID | Part | FK → parts | - | System |
| `warehouse_id` | UUID | Warehouse | FK → warehouses | - | System |
| `from_warehouse_id` | UUID | Origin warehouse | FK → warehouses (nullable) | - | System |
| `to_warehouse_id` | UUID | Dest warehouse | FK → warehouses (nullable) | - | System |
| `movement_type` | VARCHAR(30) | Movement type | RECEIPT, ISSUE, TRANSFER_IN, TRANSFER_OUT, ADJUSTMENT_IN, ADJUSTMENT_OUT, RETURN, SCRAP, CYCLE_COUNT | - | System |
| `quantity` | INTEGER | Quantity | != 0 | units | System |
| `unit_cost` | DECIMAL(12,4) | Unit cost | >= 0 | currency/unit | System |
| `total_cost` | DECIMAL(12,2) | Total cost | quantity * unit_cost | currency | System |
| `reference_id` | UUID | Reference doc | FK → PO, WO, Transfer, Adjustment | - | System |
| `reference_type` | VARCHAR(30) | Reference type | PURCHASE_ORDER, WORK_ORDER, TRANSFER, ADJUSTMENT, CYCLE_COUNT | - | System |
| `lot_number` | VARCHAR(50) | Lot number | Text | - | System |
| `serial_number` | VARCHAR(50) | Serial number | Text | - | System |
| `expiry_date` | TIMESTAMPTZ | Expiry | Future date | - | System |
| `movement_time` | TIMESTAMPTZ | Movement time | ISO 8601 UTC | - | System |
| `created_by` | UUID | Created by | FK → users | - | System |
| `notes` | TEXT | Notes | Text | - | System |

### PurchaseOrder (Orden de Compra)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `po_number` | VARCHAR(30) | PO number | Unique per tenant | - | User/API |
| `supplier_id` | UUID | Supplier | FK → suppliers | - | User/API |
| `warehouse_id` | UUID | Destination warehouse | FK → warehouses | - | User/API |
| `order_date` | DATE | Order date | Date | - | User/API |
| `expected_date` | DATE | Expected delivery | Date | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, SUBMITTED, APPROVED, PARTIAL_RECEIVED, RECEIVED, CLOSED, CANCELLED | - | System/User |
| `priority` | VARCHAR(10) | Priority | LOW, NORMAL, HIGH, URGENT | - | User/API |
| `subtotal` | DECIMAL(12,2) | Subtotal | >= 0 | currency | System |
| `tax_amount` | DECIMAL(12,2) | Tax | >= 0 | currency | System |
| `total_amount` | DECIMAL(12,2) | Total | subtotal + tax | currency | System |
| `currency` | CHAR(3) | Currency | COP, MXN, CLP, ARS, USD | - | User/API |
| `exchange_rate` | DECIMAL(10,6) | Exchange rate | 1.0 for local | - | System |
| `approved_by` | UUID | Approver | FK → users | - | System |
| `approved_at` | TIMESTAMPTZ | Approval time | ISO 8601 UTC | - | System |

### POLine (Línea de OC)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `po_id` | UUID | Purchase Order | FK → purchase_orders | - | System |
| `part_id` | UUID | Part | FK → parts | - | System |
| `quantity_ordered` | INTEGER | Ordered qty | > 0 | units | User/API |
| `quantity_received` | INTEGER | Received qty | 0 to ordered | units | System |
| `quantity_invoiced` | INTEGER | Invoiced qty | 0 to received | units | System |
| `unit_price` | DECIMAL(12,4) | Unit price | >= 0 | currency/unit | User/API |
| `discount_pct` | DECIMAL(5,2) | Discount % | 0-100 | % | User/API |
| `line_total` | DECIMAL(12,2) | Line total | qty * unit_price * (1-discount) | currency | System |
| `status` | VARCHAR(20) | Status | PENDING, PARTIAL, RECEIVED, CLOSED, CANCELLED | - | System |
| `expected_date` | DATE | Expected delivery | Date | - | User/API |
| `delivery_schedule` | JSONB | Schedule | [{"date": "2026-01-20", "qty": 50}] | - | User/API |

### CycleCount (Conteo Cíclico)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `warehouse_id` | UUID | Warehouse | FK → warehouses | - | User/API |
| `count_type` | VARCHAR(20) | Count type | FULL, CYCLE_A, CYCLE_B, CYCLE_C, SPOT | - | User/API |
| `status` | VARCHAR(20) | Status | PLANNED, IN_PROGRESS, COMPLETED, CANCELLED | - | System |
| `scheduled_date` | DATE | Scheduled date | Date | - | User/API |
| `completed_date` | DATE | Completed date | Date | - | System |
| `created_by` | UUID | Created by | FK → users | - | System |
| `approved_by` | UUID | Approved by | FK → users | - | System |
| `approved_at` | TIMESTAMPTZ | Approval time | ISO 8601 UTC | - | System |
| `variance_summary` | JSONB | Summary | {total_lines, variances_count, variance_value} | - | System |

### CycleCountLine (Línea de Conteo)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `cycle_count_id` | UUID | Cycle count | FK → cycle_counts | - | System |
| `part_id` | UUID | Part | FK → parts | - | System |
| `warehouse_id` | UUID | Warehouse | FK → warehouses | - | System |
| `system_qty` | INTEGER | System quantity | >= 0 | units | System |
| `counted_qty` | INTEGER | Counted quantity | >= 0 | units | User |
| `variance_qty` | INTEGER | Variance | counted - system | units | System |
| `variance_value` | DECIMAL(12,2) | Variance value | variance * cost | currency | System |
| `variance_reason` | VARCHAR(100) | Reason | Text | - | User |
| `status` | VARCHAR(20) | Status | MATCHED, VARIANCE, INVESTIGATING, RESOLVED | - | System |
| `counted_by` | UUID | Counted by | FK → users | - | System |
| `counted_at` | TIMESTAMPTZ | Counted time | ISO 8601 UTC | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `PartNumber` | string | Unique per tenant, alphanumeric + dash |
| `SKU` | string | Alphanumeric, unique per tenant |
| `Quantity` | integer | > 0 for orders, != 0 for movements |
| `UnitCost` | decimal(12,4) | >= 0, 4 decimals |
| `TotalCost` | decimal(12,2) | = quantity * unit_cost * (1 - discount) |
| `ReorderPoint` | integer | >= 0, calculated: (avg_daily_usage * lead_time) + safety_stock |
| `EconomicOrderQty` | integer | sqrt(2 * annual_demand * order_cost / holding_cost) |
| `LotNumber` | string | Alphanumeric, required if track_by_lot |
| `SerialNumber` | string | Required if track_by_serial |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `StockReceived` | {part_id, warehouse_id, qty, po_id, lot, expiry, cost, timestamp} | PO receipt |
| `StockConsumed` | {part_id, warehouse_id, qty, wo_id, timestamp} | WO issue |
| `StockTransferred` | {part_id, from_wh, to_wh, qty, transfer_id, timestamp} | Inter-warehouse transfer |
| `StockAdjusted` | {part_id, warehouse_id, old_qty, new_qty, reason, timestamp} | Manual adjustment |
| `ReorderTriggered` | {part_id, warehouse_id, current_qty, reorder_point, timestamp} | Available <= reorder_point |
| `SupplierEvaluated` | {supplier_id, rating, on_time_pct, quality_pct, timestamp} | Quarterly eval |
| `CycleCountCompleted` | {cycle_count_id, warehouse_id, total_lines, variances, timestamp} | Count completed |
| `InventoryVarianceDetected` | {cycle_line_id, part_id, variance_qty, variance_value, timestamp} | Count variance |

## Recommended Indexes (PostgreSQL)

```sql
-- Part
CREATE INDEX idx_parts_tenant_category ON parts (tenant_id, category);
CREATE INDEX idx_parts_tenant_criticality ON parts (tenant_id, criticality);
CREATE INDEX idx_parts_tenant_part_number ON parts (tenant_id, part_number);
CREATE INDEX idx_parts_tenant_cross_ref ON parts USING GIN (cross_references);

-- Supplier
CREATE INDEX idx_suppliers_tenant_active ON suppliers (tenant_id, active);
CREATE INDEX idx_suppliers_tenant_country ON suppliers (tenant_id, country);

-- Warehouse
CREATE INDEX idx_warehouses_tenant_type ON warehouses (tenant_id, type);
CREATE INDEX idx_warehouses_tenant_active ON warehouses (tenant_id, active);

-- StockLevel
CREATE INDEX idx_stock_levels_tenant_part_wh ON stock_levels (tenant_id, part_id, warehouse_id);
CREATE INDEX idx_stock_levels_tenant_available ON stock_levels (tenant_id, available_qty) WHERE available_qty <= reorder_point;
CREATE INDEX idx_stock_levels_tenant_wh ON stock_levels (tenant_id, warehouse_id);

-- StockMovement
CREATE INDEX idx_stock_movements_tenant_part_time ON stock_movements (tenant_id, part_id, movement_time DESC);
CREATE INDEX idx_stock_movements_tenant_wh_time ON stock_movements (tenant_id, warehouse_id, movement_time DESC);
CREATE INDEX idx_stock_movements_tenant_type_time ON stock_movements (tenant_id, movement_type, movement_time DESC);
CREATE INDEX idx_stock_movements_tenant_ref ON stock_movements (tenant_id, reference_type, reference_id);

-- PurchaseOrder
CREATE INDEX idx_purchase_orders_tenant_supplier ON purchase_orders (tenant_id, supplier_id);
CREATE INDEX idx_purchase_orders_tenant_status ON purchase_orders (tenant_id, status);
CREATE INDEX idx_purchase_orders_tenant_date ON purchase_orders (tenant_id, order_date DESC);

-- POLine
CREATE INDEX idx_po_lines_po ON po_lines (po_id);
CREATE INDEX idx_po_lines_part ON po_lines (part_id);

-- CycleCount
CREATE INDEX idx_cycle_counts_tenant_wh_status ON cycle_counts (tenant_id, warehouse_id, status);
CREATE INDEX idx_cycle_counts_tenant_date ON cycle_counts (tenant_id, scheduled_date);

-- CycleCountLine
CREATE INDEX idx_cycle_count_lines_cc ON cycle_count_lines (cycle_count_id);
CREATE INDEX idx_cycle_count_lines_part ON cycle_count_lines (part_id);
CREATE INDEX idx_cycle_count_lines_status ON cycle_count_lines (status);
```

## Business Rules (Invariants)

1. **Stock non-negative**: `physical_qty >= 0` always
2. **Available = Physical - Reserved**: Computed field, never negative
3. **Reservation on PO**: When PO approved, reserve `quantity_ordered - quantity_received`
4. **Reservation on WO**: When WO created, reserve required parts
5. **Release reservation**: On PO receipt / WO completion / cancellation
5. **Cost methods**: Weighted average cost (moving average) for `avg_cost`
6. **Lot/Serial tracking**: If `track_by_lot` → lot_number required on receipt/issue
7. **Serial tracking**: If `track_by_serial` → serial_number required per unit
8. **Expiry management**: FIFO/FEFO enforced for `has_expiry` parts
9. **Cycle count ABC**: A items monthly, B quarterly, C semi-annual
10. **Variance tolerance**: ±1% for A items, ±2% for B, ±5% for C
11. **Three-way matching**: PO + Receipt + Invoice must match before payment
12. **Kit explosion**: On issue, explode kit components proportionally

## Code Generation

- **Go:** `sqlc` generates models + queries from SQL → `apps/backend-go/internal/inventory/infrastructure/sqlc/`
- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/inventory/`
- **Zod Schemas:** For API validation → `packages/schemas/src/inventory/`